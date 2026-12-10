package sk.loxdiagnostic.app;

import java.net.*;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.nio.charset.StandardCharsets;

/** Passive UDP only. No outgoing packets or Miniserver configuration changes. */
final class DebugReceiver implements AutoCloseable {
 static final int CAPACITY=300, MAX_PACKET=8192, MAX_TOTAL=5000;
 private final DatagramSocket socket;
 private final InetAddress source;
 private final ArrayDeque<String> queue=new ArrayDeque<>();
 private int accepted, dropped;
 private boolean closed;
 DebugReceiver(DatagramSocket socket, InetAddress source){this.socket=socket;this.source=source;}
 synchronized boolean accept(InetAddress sender,byte[] data,int length,long now){
  if(closed||!source.equals(sender)||length<1||length>MAX_PACKET||length>data.length)return false;
  if(accepted>=MAX_TOTAL)return false;
  String body;
  try{body=StandardCharsets.UTF_8.newDecoder().onMalformedInput(java.nio.charset.CodingErrorAction.REPORT).onUnmappableCharacter(java.nio.charset.CodingErrorAction.REPORT).decode(java.nio.ByteBuffer.wrap(data,0,length)).toString();}
  catch(java.nio.charset.CharacterCodingException e){body="[Nepodporovaný binárny alebo neplatný UTF-8 paket: "+length+" B]";}
  if(body.indexOf('\0')>=0)body="[Nepodporovaný binárny paket: "+length+" B]";
  StringBuilder clean=new StringBuilder();
  for(int i=0;i<body.length();i++){char c=body.charAt(i);if(c=='\r'||c=='\n'||c=='\t'||!Character.isISOControl(c))clean.append(c);}
  if(queue.size()>=CAPACITY){queue.removeFirst();dropped++;}
  queue.addLast(now+"\t"+clean);accepted++;return true;
 }
 synchronized List<String> drain(){List<String> out=new ArrayList<>(queue);queue.clear();return out;}
 synchronized int accepted(){return accepted;}
 synchronized int dropped(){return dropped;}
 void readOnce()throws java.io.IOException{
  byte[] data=new byte[MAX_PACKET+1]; DatagramPacket packet=new DatagramPacket(data,data.length);
  try{socket.receive(packet);accept(packet.getAddress(),data,packet.getLength(),System.currentTimeMillis());}catch(SocketTimeoutException ignored){}
 }
 @Override public synchronized void close(){closed=true;socket.close();}
}
