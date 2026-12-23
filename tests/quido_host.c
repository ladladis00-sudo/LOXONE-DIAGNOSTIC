/* Host fault-injection adapter, never opens a real socket. The production
 * PicoC source is inserted at QDIAG_SOURCE by test_quido_recovery.py. */
#include <assert.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct {int reader,closed,telemetry;} STREAM;
static STREAM streams[4096]; static int stream_count,closed_count;
static unsigned char queue[8192],outgoing[512],peer[13];
static int queued,outsize,link_up=1,notifications,mask_bytes=13,mask_first=15;
static int open_read_fail,open_write_fail,short_write,read_fail,fragment=64;
static int drop_enable_request,drop_enable_ack,drop_all,write_calls,flush_calls,telemetry_calls;
static int instruction_count[256],outputs[16],output_calls;
static long long milliseconds=100000000;
static long long last_first_output=-100000,output_gap;
static char last_log[1024];
static int getcurrenttime(void){return (int)(milliseconds/1000);}
static void sleep(int ms){milliseconds+=ms;}
static void qd_abort(void){assert(!"invalid test configuration");}
static void capture_log(char *format,...){va_list ap;va_start(ap,format);vsnprintf(last_log,sizeof(last_log),format,ap);va_end(ap);}
static void setoutputtext(int index,char *text){assert(index==0);assert(strlen(text)<512);assert(!strcmp(text,last_log));}
static void setoutput(int index,int value){assert(index>=0&&index<13);assert(value>=0&&value<=255);if(index==0){output_gap=milliseconds-last_first_output;last_first_output=milliseconds;}outputs[index]=value;output_calls++;}
static STREAM *stream_create(char *path,int read,int append){
 (void)append;assert(strstr(path,"/dev/udp/")==path);
 if(read&&open_read_fail){open_read_fail--;return NULL;}
 if(!read&&open_write_fail){open_write_fail--;return NULL;}
 assert(stream_count<4096);STREAM *s=&streams[stream_count++];s->reader=read;s->closed=0;s->telemetry=strstr(path,"/7777")!=NULL;return s;
}
static void stream_close(STREAM *s){assert(s&&!s->closed);s->closed=1;closed_count++;if(s->reader)queued=0;}
static int stream_write(STREAM *s,char *p,int n){assert(!s->closed&&!s->reader);write_calls++;assert(n<=(s->telemetry?511:32));memcpy(outgoing,p,n);outsize=n;if(short_write){short_write--;return n-1;}return n;}
static void frame(int address,int sig,int ack,unsigned char *data,int n){
 unsigned char p[80];int sum=0;assert(n<=64);p[0]=42;p[1]=97;p[2]=0;p[3]=n+5;p[4]=address;p[5]=sig;p[6]=ack;
 for(int i=0;i<n;i++){p[7+i]=data[i];}
 for(int i=0;i<n+7;i++){sum=(sum+p[i])&255;}
 p[n+7]=255-sum;p[n+8]=13;assert(queued+n+9<=8192);memcpy(queue+queued,p,n+9);queued+=n+9;
}
static void stream_flush(STREAM *s){
 assert(!s->closed&&!s->reader);flush_calls++;if(s->telemetry){assert(outsize>8&&!memcmp(outgoing,"QDIAG/1 ",8));telemetry_calls++;return;}int sig=outgoing[5],inst=outgoing[6];instruction_count[inst]++;
 assert(inst==16||inst==17||inst==49); /* No relay/pulse/configuration instructions. */
 assert(outsize==outgoing[3]+4);int sum=0;for(int i=0;i<outsize-2;i++)sum=(sum+outgoing[i])&255;assert(outgoing[outsize-2]==255-sum);
 if(!link_up||drop_all)return;
 if(inst==16){
  if(outgoing[7]==0){notifications=0;frame(49,sig,0,NULL,0);return;}
  if(drop_enable_request){drop_enable_request--;return;}
  if(notifications){frame(49,sig,3,NULL,0);return;}
  notifications=1;
  if(drop_enable_ack){drop_enable_ack--;return;}
  frame(49,sig,0,NULL,0);return;
 }
 if(inst==17){unsigned char data[14];data[0]=notifications?97:0;data[1]=notifications?mask_first:0;for(int i=2;i<=mask_bytes;i++)data[i]=notifications?255:0;frame(49,sig,0,data,mask_bytes+1);return;}
 frame(49,sig,0,peer,mask_bytes);
}
static int stream_read(STREAM *s,char *p,int count,int timeout){
 assert(!s->closed&&s->reader);
 if(read_fail){read_fail--;return -1;}
 if(!queued){milliseconds+=timeout;return 0;}
 int n=queued;if(n>count)n=count;if(n>fragment)n=fragment;
 memcpy(p,queue,n);memmove(queue,queue+n,queued-n);queued-=n;return n;
}
#define printf capture_log
#define exit() qd_abort()
/* QDIAG_SOURCE */
#undef printf
#undef exit
static void advance(int seconds){long long until=milliseconds+(long long)seconds*1000;int guard=0;while(milliseconds<until){qd_step();sleep(10);assert(++guard<100000);}}
static void ready(void){advance(8);assert(qd_phase==5||qd_phase==6);assert(qd_cfg==1&&notifications);assert(qd_input>0);}
int main(int argc,char **argv){
 assert(argc==2);char *which=argv[1];peer[12]=2; /* Value 2 must initialize too. */
 if(!strcmp(which,"drop-enable-request"))drop_enable_request=1;
 if(!strcmp(which,"drop-enable-ack"))drop_enable_ack=1;
 if(!strcmp(which,"fragmented"))fragment=1;
 if(!strcmp(which,"open-failure"))open_read_fail=2;
 if(!strcmp(which,"write-failure"))open_write_fail=2;
 if(!strcmp(which,"short-write"))short_write=2;
 if(!strcmp(which,"text-telemetry"))qd_telemetry="/dev/udp/TEST_RECEIVER/7777";
 if(!strcmp(which,"ten-inputs")){qd_inputs=10;mask_bytes=2;mask_first=3;peer[1]=2;}
 qd_start();
 if(!strcmp(which,"outage")){
  ready();int calls=output_calls;link_up=0;advance(65);assert(qd_cfg==0);assert(output_calls==calls&&outputs[0]==2);
  link_up=1;advance(45);assert(qd_cfg==1&&qd_recovered>0);assert(output_calls==calls);
  peer[12]=3;frame(49,1,13,peer,13);advance(1);assert(outputs[0]==3);
  peer[12]=2;frame(49,1,13,peer,13);advance(1);assert(outputs[0]==2&&qd_notify==2);
 }else if(!strcmp(which,"quido-reboot")){
  ready();notifications=0;advance(100);assert(notifications&&qd_cfg==1&&qd_recovered>0);
 }else if(!strcmp(which,"malformed")){
  ready();int calls=output_calls,reconnects=qd_reconnect;
  int bad[]={42,0,42,97,255,255,42,97,0,4};for(unsigned int i=0;i<sizeof(bad)/sizeof(bad[0]);i++)qd_feed(bad[i]);
  unsigned char wrong[13]={0};frame(49,1,13,wrong,13);queue[queued-2]^=1;advance(1);
  frame(49,1,13,wrong,1);advance(1);frame(50,1,13,wrong,13);advance(1);
  assert(output_calls==calls&&qd_bad>=3&&qd_ignored>=2&&qd_reconnect==reconnects);
  peer[12]=3;frame(49,1,13,peer,13);advance(1);assert(outputs[0]==3);
 }else if(!strcmp(which,"coalesced-click")){
  ready();peer[12]=3;frame(49,1,13,peer,13);peer[12]=2;frame(49,1,13,peer,13);advance(1);assert(qd_notify==2&&outputs[0]==2&&output_gap>=25);
 }else if(!strcmp(which,"truncated")){
  ready();qd_feed(42);qd_feed(97);qd_feed(0);qd_feed(18);qd_feed(49);advance(25);assert(qd_cfg==1&&qd_input>=2);
 }else if(!strcmp(which,"read-failure")){
  ready();read_fail=1;advance(10);assert(qd_cfg==1&&qd_recovered>0);
 }else if(!strcmp(which,"clock-rollback")){
  ready();milliseconds-=3600000;advance(10);assert(qd_cfg==1&&qd_recovered>0);
 }else if(!strcmp(which,"silent-peer")){
  drop_all=1;advance(180);assert(!qd_cfg&&qd_input==0&&output_calls==0);assert(write_calls<35);
 }else if(!strcmp(which,"legacy-relay-ack")){
  drop_all=1;advance(1);frame(49,188,0,NULL,0);frame(49,186,0,NULL,0);frame(49,187,0,NULL,0);advance(1);assert(qd_phase==1&&qd_cfg==0&&qd_ignored>=3);
 }else if(!strcmp(which,"delayed-ack")){
  drop_all=1;advance(1);int sig=qd_signature;advance(4);assert(qd_signature!=sig);frame(49,sig,0,NULL,0);advance(1);assert(qd_phase==1&&qd_cfg==0);
 }else{
  advance(40);assert(qd_cfg==1&&notifications&&qd_input>0&&outputs[0]==2);
  assert(strstr(last_log,"QDIAG/1 b=1 run=")&&strstr(last_log," cfg=1 "));
 }
 if(!strcmp(which,"text-telemetry")){assert(telemetry_calls>=2);puts(last_log);}
 if(qd_stream!=NULL){stream_close(qd_stream);qd_stream=NULL;}
 assert(closed_count==stream_count);
 puts(which);return 0;
}
