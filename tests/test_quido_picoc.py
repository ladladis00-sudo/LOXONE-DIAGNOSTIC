"""Run the actual bridge in PicoC with fake streams, time and outputs.

Usage: python tests/test_quido_picoc.py /path/to/picoc
No network operations are available in the interpreted test program.
"""
from pathlib import Path
import os
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
source = Path(os.environ.get('QDIAG_SOURCE', root / 'integrations/quido/input_recovery.c')).read_text(encoding='utf-8')
stubs = r'''
typedef int STREAM;
STREAM fake=1;
int fake_time=1000, output_calls=0, output_values[13], close_calls=0;
char diagnostic[512];
int getcurrenttime() { return fake_time; }
STREAM *stream_create(char *address,int flags,int options) { return &fake; }
int stream_write(STREAM *stream,char *data,int count) { return count; }
void stream_flush(STREAM *stream) { }
void stream_close(STREAM *stream) { close_calls=close_calls+1; }
int stream_read(STREAM *stream,char *data,int size,int timeout) { return 0; }
void setoutput(int index,int value) { output_calls=output_calls+1; output_values[index]=value; }
void setoutputtext(int index,char *text) { strcpy(diagnostic,text); }
void sleep(int msec) { }
'''
checks = r'''
void require(int condition,char *message) {
 if(!condition) { printf("FAIL: %s\n",message); exit(1); }
}
void response(int signature,int ack,char *data,int count) {
 char packet[64]; int n=count+9; int sum=0;
 packet[0]=42; packet[1]=97; packet[2]=0; packet[3]=count+5;
 packet[4]=1; packet[5]=signature; packet[6]=ack;
 for(int i=0;i<count;i=i+1) packet[7+i]=data[i];
 for(int j=0;j<n-2;j=j+1) sum=(sum+qd_byte(packet[j]))&255;
 packet[n-2]=255-sum; packet[n-1]=13;
 for(int k=0;k<n;k=k+1) qd_feed(qd_byte(packet[k]));
}
char mask[14]; char values[13];
mask[0]=97; mask[1]=15;
for(int i=2;i<14;i=i+1) mask[i]=255;
for(int i=0;i<13;i=i+1) values[i]=0;
values[12]=2;
qd_start(); qd_tick(); require(qd_phase==1,"disable request");
response(qd_signature,0,values,0); require(qd_phase==2,"disable ACK");
response(qd_signature,0,values,0); require(qd_phase==3,"enable ACK");
response(qd_signature,0,mask,14); require(qd_phase==4 && qd_cfg==1,"mask readback");
response(qd_signature,0,values,13);
require(qd_phase==5 && qd_input==1 && qd_bytes==13,"first snapshot");
require(strstr(diagnostic,"cfg=1")!=NULL,"diagnostic text output");
require(output_calls==13 && output_values[0]==2,"packed byte initialization");
values[12]=3; response(0,13,values,13);
require(qd_notify==1 && output_values[0]==3,"button press notification");
values[12]=2; response(0,13,values,13);
require(qd_notify==2 && output_values[0]==2,"button release notification");
fake_time=fake_time+10; qd_tick(); require(qd_phase==6,"heartbeat request");
for(int retry=0;retry<3;retry=retry+1) { fake_time=fake_time+3; qd_tick(); }
require(qd_phase==0 && qd_cfg==0 && qd_timeout==3,"silent link closes and backs off");
require(output_values[0]==2,"retain outputs during outage");
fake_time=fake_time+1; qd_tick(); require(qd_phase==1 && qd_reconnect==1,"reopen after outage");
response(qd_signature,0,values,0); response(qd_signature,0,values,0);
response(qd_signature,0,mask,14); response(qd_signature,0,values,13);
require(qd_phase==5 && qd_cfg==1 && qd_recovered==1,"automatic recovery");
fake_time=fake_time+60; qd_tick(); require(qd_phase==3,"periodic readback");
mask[0]=0; response(qd_signature,0,mask,14);
require(qd_phase==0 && qd_reason==7,"reject disabled notifications");
printf("\nPASS: PicoC initialization, mask, snapshot, notifications, timeout and recovery\n");
'''
with tempfile.TemporaryDirectory(prefix='quido-picoc-') as tmp:
    script = Path(tmp) / 'test.c'
    # Include only the three required libraries. Script mode imports every
    # platform library, including the real Unix sleep, which must stay mocked.
    headers = '#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n'
    script.write_text(headers + stubs + source.split('/* QDIAG_ENTRY */')[0] + checks + '\nint main() { return 0; }\n', encoding='utf-8')
    run = subprocess.run([sys.argv[1], str(script)], capture_output=True, text=True, timeout=30)
    if run.returncode or 'PASS: PicoC' not in run.stdout:
        print(run.stdout)
        print(run.stderr)
        raise SystemExit(run.returncode or 1)
    print(run.stdout.splitlines()[-1])
