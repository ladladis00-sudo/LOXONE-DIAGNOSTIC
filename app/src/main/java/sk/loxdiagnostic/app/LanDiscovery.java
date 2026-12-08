package sk.loxdiagnostic.app;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.*;
/** LAN-only discovery. Broadcast response is a hint, not proof of identity. */
public final class LanDiscovery {
 private static final Pattern REPLY=Pattern.compile("^\\[?LoxLIVE:\\s*(.*?)\\s+(\\d{1,3}(?:\\.\\d{1,3}){3}):(\\d{1,5})\\s+([0-9A-Fa-f]{12})\\s+([0-9]+(?:\\.[0-9]+){1,4})(?:\\s|\\]|$)");
 public static final class Candidate {
 public final String ip,name,serial,version;public final int port;
 Candidate(String ip,int port,String name,String serial,String version){this.ip=ip;this.port=port;this.name=name;this.serial=serial;this.version=version;}
 }
 public static long ipv4(String s){if(s==null)return -1;String[] a=s.split("\\.",-1);if(a.length!=4)return -1;long n=0;for(String p:a){if(!p.matches("0|[1-9][0-9]{0,2}"))return -1;int v=Integer.parseInt(p);if(v>255)return -1;n=(n<<8)|v;}return n;}
 public static String ip(long n){return ((n>>24)&255)+"."+((n>>16)&255)+"."+((n>>8)&255)+"."+(n&255);}
 public static boolean privateIP(String s){long n=ipv4(s);return n>=0&&((n>>>24)==10||(n>>>20)==0xac1||(n>>>16)==0xc0a8);}
 static long mask(int prefix){return prefix==0?0:(0xffffffffL<<(32-prefix))&0xffffffffL;}
 public static boolean sameSubnet(String a,String b,int prefix){return prefix>=1&&prefix<=32&&privateIP(a)&&privateIP(b)&&(ipv4(a)&mask(prefix))==(ipv4(b)&mask(prefix));}
 public static List<String> fallbackHosts(String local,int prefix){List<String> r=new ArrayList<>();if(!privateIP(local)||prefix<1||prefix>30)return r;int scanPrefix=Math.max(24,prefix);long n=ipv4(local),network=n&mask(scanPrefix),end=network|(~mask(scanPrefix)&0xffffffffL);for(long i=network+1;i<end;i++)if(i!=n&&privateIP(ip(i)))r.add(ip(i));return r;}
 public static Candidate parse(String raw,String source){if(raw==null||raw.length()>2048||!privateIP(source))return null;Matcher m=REPLY.matcher(raw.replace("\u0000","").trim());if(!m.find()||!source.equals(m.group(2)))return null;int port=Integer.parseInt(m.group(3));if(port<1||port>65535)return null;return new Candidate(source,port,m.group(1).trim(),m.group(4).toUpperCase(Locale.ROOT),m.group(5));}
 public static List<Candidate> discover(DatagramSocket socket,String local,int prefix,int durationMs)throws java.io.IOException{
 Map<String,Candidate> results=new LinkedHashMap<>();if(!privateIP(local)||prefix<1||prefix>30)return new ArrayList<>();long network=ipv4(local)&mask(prefix),broadcast=network|(~mask(prefix)&0xffffffffL);socket.setBroadcast(true);socket.setSoTimeout(250);byte[] probe={0};socket.send(new DatagramPacket(probe,1,InetAddress.getByName(ip(broadcast)),7070));long stop=System.nanoTime()+durationMs*1000000L;
 while(System.nanoTime()<stop&&!Thread.currentThread().isInterrupted()){byte[] b=new byte[2048];DatagramPacket p=new DatagramPacket(b,b.length);try{socket.receive(p);}catch(SocketTimeoutException e){continue;}String src=p.getAddress().getHostAddress();if(!sameSubnet(local,src,prefix))continue;Candidate c=parse(new String(p.getData(),0,p.getLength(),StandardCharsets.UTF_8),src);if(c!=null)results.put(c.ip+":"+c.port,c);if(results.size()>=32)break;}
 return new ArrayList<>(results.values());
 }
}
