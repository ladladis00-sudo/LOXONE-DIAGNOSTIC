/* QDIAG input bridge 1.0. Independent replacement for the INPUT PicoC block.
   Preserve the existing packed-byte outputs and binary decoders. Do not put
   this in the relay/output block. Set both addresses before deployment.
   No relay instructions, replay of missed presses, or forced zero outputs.
   See QUIDO-RECOVERY.md. Host tests do not certify a Miniserver firmware. */
char *qd_listen = "/dev/udp/SET_QUIDO_IP/10001";
char *qd_write = "/dev/udp/SET_QUIDO_IP/10002";
/* Optional plain-text mirror to the phone receiver, e.g. /dev/udp/PHONE/7777.
   Empty by default. Keep in a trusted LAN; no authentication is provided. */
char *qd_telemetry = "";
int qd_bridge = 1;
int qd_inputs = -1;
int qd_poll_seconds = 10;
int qd_verify_seconds = 60;
int qd_reply_seconds = 3;
int qd_log_seconds = 60;
int qd_apply_pause_msec = 25;

STREAM *qd_stream = NULL;
char qd_frame[64]; char qd_chunk[64]; char qd_values[13]; char qd_seen[13];
char qd_text[512];
int qd_used=0,qd_need=0,qd_phase=0,qd_reason=0,qd_cfg=0,qd_address=-1,qd_wait=0,qd_ack=-1;
int qd_signature=191,qd_attempt=0,qd_deadline=0,qd_next=0,qd_backoff=1;
int qd_next_poll=0,qd_next_verify=0,qd_bytes=0,qd_run_id=0,qd_clock=0;
int qd_last_input=-1,qd_last_log=0,qd_seq=0,qd_faulted=0,qd_ever_open=0;
int qd_rx=0,qd_input=0,qd_notify=0,qd_writes=0,qd_bad=0,qd_ignored=0;
int qd_timeout=0,qd_openerr=0,qd_writeerr=0,qd_reconnect=0,qd_recovered=0;

int qd_byte(char b) { return ((int)b)&255; }
void qd_log() {
 int now=getcurrenttime(); int age=-1;
 if(qd_last_input>=0 && now>=qd_last_input) age=now-qd_last_input;
 qd_seq=qd_seq+1;
 sprintf(qd_text,"QDIAG/1 b=%d run=%d seq=%d phase=%d reason=%d cfg=%d rx=%d input=%d notify=%d writes=%d bad=%d ignored=%d timeout=%d openerr=%d writeerr=%d reconnect=%d recovered=%d age=%d wait=%d ack=%d",qd_bridge,qd_run_id,qd_seq,qd_phase,qd_reason,qd_cfg,qd_rx,qd_input,qd_notify,qd_writes,qd_bad,qd_ignored,qd_timeout,qd_openerr,qd_writeerr,qd_reconnect,qd_recovered,age,qd_wait,qd_ack);
 printf("%s",qd_text);
 /* Reserve Txt1 for the last diagnostic record, also visible in LiveView. */
 setoutputtext(0,qd_text);
 if(qd_telemetry[0]!=0) {
  STREAM *diag=stream_create(qd_telemetry,0,0);
  if(diag!=NULL) { int size=strlen(qd_text); if(stream_write(diag,qd_text,size)==size) stream_flush(diag); stream_close(diag); }
 }
 qd_last_log=now;
}
void qd_fail(int reason) {
 if(qd_stream!=NULL) { stream_close(qd_stream); qd_stream=NULL; }
 qd_used=0; qd_need=0; qd_cfg=0; qd_phase=0; qd_reason=reason;
 qd_faulted=1; qd_next=getcurrenttime()+qd_backoff;
 if(qd_backoff<30) { qd_backoff=qd_backoff*2; if(qd_backoff>30) qd_backoff=30; }
 qd_log();
}
int qd_send(int instruction,char *data,int count) {
 char packet[32]; int n=count+9; int sum=0;
 if(count<0 || count>14) return 0;
 packet[0]=42; packet[1]=97; packet[2]=0; packet[3]=count+5;
 packet[4]=(char)254; packet[5]=(char)qd_signature; packet[6]=(char)instruction;
 for(int i=0;i<count;i=i+1) packet[7+i]=data[i];
 for(int j=0;j<n-2;j=j+1) sum=(sum+qd_byte(packet[j]))&255;
 packet[n-2]=255-sum; packet[n-1]=13;
 STREAM *out=stream_create(qd_write,0,0);
 if(out==NULL) { qd_writeerr=qd_writeerr+1; return 0; }
 int written=stream_write(out,packet,n);
 if(written==n) stream_flush(out);
 stream_close(out);
 if(written!=n) { qd_writeerr=qd_writeerr+1; return 0; }
 return 1;
}
void qd_request(int phase) {
 char data[14]; int count=0; int instruction=16;
 qd_phase=phase; qd_wait=phase; qd_attempt=qd_attempt+1;
 /* Reserve 0xC0..0xEF: do not confuse 0xBC ACK from the existing relay bridge
    or 0xBA/0xBB from the old input bridge with a recovery acknowledgement. */
 qd_signature=qd_signature+1; if(qd_signature>239) qd_signature=192;
 if(phase==1) { data[0]=0; count=1; }
 if(phase==2) {
  data[0]=1; count=1;
  if(qd_inputs>0) {
   int bytes=(qd_inputs+7)/8; int bits=qd_inputs%8;
   for(int i=0;i<bytes;i=i+1) data[1+i]=(char)255;
   if(bits>0) data[1]=(1<<bits)-1;
   count=bytes+1;
  }
 }
 if(phase==3) instruction=17;
 if(phase==4 || phase==6) instruction=49;
 qd_deadline=getcurrenttime()+qd_reply_seconds;
 if(!qd_send(instruction,data,count)) qd_fail(3);
}
void qd_begin(int phase) { qd_attempt=0; qd_request(phase); }
int qd_mask_ok(char *data,int count) {
 if(count<2 || count>14 || qd_byte(data[0])!=97) return 0;
 int bytes=count-1; int first=qd_byte(data[1]);
 if(qd_inputs>0) {
  if(bytes!=(qd_inputs+7)/8) return 0;
  int bits=qd_inputs%8; int required=255;
  if(bits>0) required=(1<<bits)-1;
  if((first&required)!=required) return 0;
 } else {
  if(first==0 || (first&(first+1))!=0) return 0;
 }
 for(int i=2;i<count;i=i+1) if(qd_byte(data[i])!=255) return 0;
 qd_bytes=bytes;
 return 1;
}
void qd_apply(char *data,int count,int notification) {
 /* Each output is one packed byte, LOW inputs in the LAST data byte. */
 int changed=0;
 for(int i=0;i<count;i=i+1) {
  int value=qd_byte(data[count-1-i]);
  if(!qd_seen[i] || qd_byte(qd_values[i])!=value) {
   setoutput(i,value); qd_values[i]=value; qd_seen[i]=1; qd_writes=qd_writes+1; changed=1;
  }
 }
 qd_input=qd_input+1; if(notification) qd_notify=qd_notify+1;
 qd_last_input=getcurrenttime();
 /* Yield between coalesced press/release frames so the PLC can sample them.
    Validate this pause against the actual PLC cycle and required click timing. */
 if(changed) sleep(qd_apply_pause_msec);
}
void qd_accept() {
 int n=qd_used; int sum=0;
 for(int i=0;i<n-2;i=i+1) sum=(sum+qd_byte(qd_frame[i]))&255;
 if(qd_byte(qd_frame[n-1])!=13 || qd_byte(qd_frame[n-2])!=255-sum) { qd_bad=qd_bad+1; return; }
 int address=qd_byte(qd_frame[4]); int signature=qd_byte(qd_frame[5]);
 int ack=qd_byte(qd_frame[6]); int count=n-9;
 if(qd_address>=0 && address!=qd_address) { qd_ignored=qd_ignored+1; return; }
 if(ack==13) {
  if(qd_address<0 || qd_bytes<1 || count!=qd_bytes) { qd_ignored=qd_ignored+1; return; }
  qd_rx=qd_rx+1; qd_apply(&qd_frame[7],count,1); return;
 }
 if(qd_phase==0 || qd_phase==5 || signature!=qd_signature) { qd_ignored=qd_ignored+1; return; }
 if(ack!=0) { qd_ignored=qd_ignored+1; if(ack>=1 && ack<=6) { qd_ack=ack; qd_fail(6); } return; }
 if((qd_phase==1 || qd_phase==2) && count!=0) { qd_bad=qd_bad+1; return; }
 /* PicoC needs an indexed address; array + offset is an invalid operation. */
 if(qd_phase==3 && !qd_mask_ok(&qd_frame[7],count)) { qd_fail(7); return; }
 if((qd_phase==4 || qd_phase==6) && (qd_bytes<1 || count!=qd_bytes)) { qd_bad=qd_bad+1; return; }
 qd_address=address; qd_rx=qd_rx+1; qd_ack=0;
 if(qd_phase==1) { qd_begin(2); return; }
 if(qd_phase==2) { qd_begin(3); return; }
 if(qd_phase==3) { qd_cfg=1; qd_next_verify=getcurrenttime()+qd_verify_seconds; qd_begin(4); return; }
 qd_apply(&qd_frame[7],count,0);
 int starting=qd_phase==4;
 qd_phase=5; qd_reason=0; qd_backoff=1;
 qd_next_poll=getcurrenttime()+qd_poll_seconds;
 if(starting) {
  if(qd_faulted) { qd_recovered=qd_recovered+1; qd_faulted=0; }
  qd_log();
 }
}
void qd_feed(int value) {
 if(qd_used==0 && value!=42) { qd_ignored=qd_ignored+1; return; }
 if(qd_used==1 && value!=97) {
  qd_bad=qd_bad+1; qd_used=0;
  if(value==42) { qd_frame[0]=42; qd_used=1; }
  return;
 }
 qd_frame[qd_used]=value; qd_used=qd_used+1;
 if(qd_used==4) {
  int body=qd_byte(qd_frame[2])*256+qd_byte(qd_frame[3]);
  if(body<5 || body>59) { qd_bad=qd_bad+1; qd_used=0; qd_need=0; return; }
  qd_need=body+4;
 }
 if(qd_need>0 && qd_used==qd_need) { qd_accept(); qd_used=0; qd_need=0; }
}
void qd_tick() {
 int now=getcurrenttime();
 if(now<qd_clock) { qd_clock=now; qd_last_input=-1; qd_fail(8); return; }
 qd_clock=now;
 if(qd_phase==0 && now>=qd_next) {
  qd_stream=stream_create(qd_listen,1,0);
  if(qd_stream==NULL) { qd_openerr=qd_openerr+1; qd_fail(2); return; }
  if(qd_ever_open) qd_reconnect=qd_reconnect+1;
  qd_ever_open=1; qd_address=-1; qd_used=0; qd_need=0; qd_bytes=0;
  qd_begin(1); if(qd_phase!=0) qd_log(); return;
 }
 if(qd_phase!=0 && qd_phase!=5 && now>=qd_deadline) {
  qd_timeout=qd_timeout+1;
  /* Do not combine a partial old response with a later retry. */
  qd_used=0; qd_need=0;
  if(qd_attempt<3) qd_request(qd_phase); else qd_fail(5);
 }
 if(qd_phase==5 && now>=qd_next_verify) qd_begin(3);
 else if(qd_phase==5 && now>=qd_next_poll) qd_begin(6);
 if(now-qd_last_log>=qd_log_seconds) qd_log();
}
void qd_start() {
 qd_run_id=getcurrenttime(); qd_clock=qd_run_id; qd_next=qd_run_id;
 for(int i=0;i<13;i=i+1) qd_seen[i]=0;
 qd_phase=0; qd_reason=1;
 if(qd_bridge<1 || qd_bridge>32 || (qd_inputs!=-1 && (qd_inputs<1 || qd_inputs>100)) || qd_poll_seconds<5 || qd_verify_seconds<30 || qd_reply_seconds<1 || qd_log_seconds<30 || qd_apply_pause_msec<10 || qd_apply_pause_msec>100) {
  printf("QDIAG_CONFIG_ERROR"); exit();
 }
 qd_log();
}
void qd_step() {
 qd_tick();
 if(qd_stream!=NULL) {
  int read=stream_read(qd_stream,qd_chunk,64,100);
  if(read<0 || read>64) qd_fail(4);
  else for(int i=0;i<read;i=i+1) { qd_feed(qd_byte(qd_chunk[i])); if(qd_stream==NULL) break; }
 }
 qd_tick();
}
void qd_run() { qd_start(); while(1) { qd_step(); sleep(10); } }
/* QDIAG_ENTRY */
qd_run();
