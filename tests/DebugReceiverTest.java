package sk.loxdiagnostic.app;
import java.net.*;
public final class DebugReceiverTest {
 public static void main(String[] args)throws Exception{
  InetAddress ip=InetAddress.getByName("127.0.0.1"),other=InetAddress.getByName("127.0.0.2");
  try(DebugReceiver r=new DebugReceiver(new DatagramSocket(null),ip)){
   byte[] b="CAN ok".getBytes(java.nio.charset.StandardCharsets.UTF_8);
   if(r.accept(other,b,b.length,1)||r.accept(ip,new byte[8193],8193,1))throw new AssertionError("source or limit");
   for(int i=0;i<301;i++)if(!r.accept(ip,b,b.length,i))throw new AssertionError("accepted");
   if(r.dropped()!=1||r.drain().size()!=300||r.accepted()!=301||!r.drain().isEmpty())throw new AssertionError("queue");
   for(int i=301;i<5000;i++)if(!r.accept(ip,b,b.length,i))throw new AssertionError("limit early");
   if(r.accept(ip,b,b.length,1))throw new AssertionError("limit");
   r.close();if(r.accept(ip,b,b.length,1))throw new AssertionError("closed");
  }
  try(DebugReceiver r=new DebugReceiver(new DatagramSocket(null),ip)){
   byte[] invalid={(byte)0xff,0};if(!r.accept(ip,invalid,invalid.length,1)||!r.drain().get(0).contains("binárny"))throw new AssertionError("binary packet label");
  }
 }
}
