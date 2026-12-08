package sk.loxdiagnostic.app;
import java.nio.*;
import java.util.*;
public final class ValueFrames {
 public static final int LIMIT=4*1024*1024;
 public static final class Header {public final int type,size;public final boolean estimated;Header(int t,int s,boolean e){type=t;size=s;estimated=e;}}
 public static Header header(byte[] b){if(b.length!=8||b[0]!=3||(b[1]&255)>7||(b[2]&254)!=0||b[3]!=0)throw new IllegalArgumentException("Invalid header");long size=Integer.toUnsignedLong(ByteBuffer.wrap(b,4,4).order(ByteOrder.LITTLE_ENDIAN).getInt());if(size>LIMIT)throw new IllegalArgumentException("Payload limit");return new Header(b[1]&255,(int)size,(b[2]&1)!=0);}
 public static final class Value {public final String id;public final double value;Value(String i,double v){id=i;value=v;}}
 public static List<Value> values(byte[] b){if(b.length>LIMIT||b.length%24!=0)throw new IllegalArgumentException("Invalid value table");ByteBuffer d=ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN);List<Value> out=new ArrayList<>();while(d.remaining()>0){String id=String.format(Locale.ROOT,"%08x-%04x-%04x-",d.getInt(),d.getShort()&65535,d.getShort()&65535);StringBuilder s=new StringBuilder(id);for(int i=0;i<8;i++)s.append(String.format(Locale.ROOT,"%02x",d.get()&255));double v=d.getDouble();out.add(new Value(s.toString(),v));}return out;}
}