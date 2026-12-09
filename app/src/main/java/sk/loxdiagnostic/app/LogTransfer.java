package sk.loxdiagnostic.app;
import java.util.UUID;
/** Single bounded, short-lived memory-only transfer. Never stores raw log on disk. */
public final class LogTransfer {
 public static final int CHUNK=32768,MAX=8*1024*1024;
 private String token,body;private long expires;private int next;
 public synchronized String begin(String text,long now){clear();if(text==null||text.length()>MAX)throw new IllegalArgumentException("log size");token=UUID.randomUUID().toString();body=text;expires=now+120000;return token;}
 public synchronized String take(String id,int offset,long now){if(token==null||!token.equals(id)||body==null||now>expires||offset!=next||offset<0||offset>=body.length())return null;int end=Math.min(body.length(),offset+CHUNK);if(end<body.length()&&Character.isHighSurrogate(body.charAt(end-1)))end--;String chunk=body.substring(offset,end);next=end;if(next==body.length())clear();return chunk;}
 public synchronized void discard(String id){if(token!=null&&token.equals(id))clear();}
 public synchronized void clear(){token=null;body=null;expires=0;next=0;}
}
