package sk.loxdiagnostic.app;
import java.io.*;
import java.nio.charset.StandardCharsets;
public final class DiagnosticBody {
 public static final int LOG_WINDOW=512*1024,MAX_TRANSFER=8*1024*1024,MAX_LINES=20000;
 public static final class TooLarge extends IOException {public TooLarge(){super("bounded diagnostic response exceeded");}}
 public static final class Log {public final String text;public final int bytes;public final boolean partial;Log(String t,int b,boolean p){text=t;bytes=b;partial=p;}}
 public static String xml(byte[] bytes){if(bytes.length>=2){int a=bytes[0]&255,b=bytes[1]&255;if(a==255&&b==254)return stripBom(new String(bytes,StandardCharsets.UTF_16LE));if(a==254&&b==255)return stripBom(new String(bytes,StandardCharsets.UTF_16BE));if(a==0&&b==60)return new String(bytes,StandardCharsets.UTF_16BE);if(a==60&&b==0)return new String(bytes,StandardCharsets.UTF_16LE);}String header=new String(bytes,0,Math.min(bytes.length,256),StandardCharsets.ISO_8859_1);java.util.regex.Matcher m=java.util.regex.Pattern.compile("(?i)^\\s*<\\?xml[^>]{0,180}\\bencoding\\s*=\\s*[\"'](ISO-8859-1|windows-1252)[\"']").matcher(header);if(m.find())return new String(bytes,java.nio.charset.Charset.forName(m.group(1)));return stripBom(new String(bytes,StandardCharsets.UTF_8));}
 public static String stripBom(String s){return s!=null&&s.startsWith("\uFEFF")?s.substring(1):s==null?"":s;}
 public static Log completeLog(InputStream input)throws IOException{
  long start=System.nanoTime();try(InputStream in=input;ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[8192];for(int n;(n=in.read(b))!=-1;){if(n==0)continue;if(n>MAX_TRANSFER-out.size()||System.nanoTime()-start>20_000_000_000L)throw new TooLarge();out.write(b,0,n);}byte[] raw=out.toByteArray();return new Log(stripBom(new String(raw,StandardCharsets.UTF_8)),raw.length,false);}
 }
 public static Log log(InputStream input,int window,int limit)throws IOException{
  if(window<=0||limit<window||limit>MAX_TRANSFER)throw new IllegalArgumentException("limits");
  byte[] ring=new byte[window],b=new byte[8192];ByteArrayOutputStream prefix=new ByteArrayOutputStream();boolean binary=false;int total=0,pos=0;long start=System.nanoTime();
  try(InputStream in=input){for(int n;(n=in.read(b))!=-1;){if(n==0)continue;if(n>limit-total||System.nanoTime()-start>20_000_000_000L)throw new TooLarge();if(prefix.size()<4096)prefix.write(b,0,Math.min(n,4096-prefix.size()));for(int i=0;i<n;i++){if(b[i]==0)binary=true;ring[pos]=b[i];pos=(pos+1)%window;}total+=n;}}
  int len=Math.min(total,window),off=total>=window?pos:0;byte[] out=new byte[len];for(int i=0;i<len;i++)out[i]=ring[(off+i)%window];
  boolean partial=total>window;String startText=stripBom(prefix.toString(StandardCharsets.UTF_8.name())).trim();if(binary||(partial&&(startText.startsWith("<")||startText.startsWith("{"))))return new Log("",total,true);int first=0;if(partial){while(first<len&&out[first]!='\n'&&out[first]!='\r')first++;while(first<len&&(out[first]=='\n'||out[first]=='\r'))first++;}
  String text=stripBom(new String(out,first,len-first,StandardCharsets.UTF_8));
  String[] lines=text.split("\\r\\n|\\n|\\r",-1);if(lines.length>MAX_LINES){text=String.join("\n",java.util.Arrays.copyOfRange(lines,lines.length-MAX_LINES,lines.length));partial=true;}
  return new Log(text,total,partial);
 }
}
