package sk.loxdiagnostic.app;
public final class LogTransferTest{
 public static void main(String[] args){
  LogTransfer x=new LogTransfer();String raw="a".repeat(LogTransfer.CHUNK-1)+"\uD83D\uDE00"+"b".repeat(2200000);String id=x.begin(raw,1000);
  if(x.take("wrong",0,1001)!=null||x.take(id,1,1001)!=null)throw new AssertionError("ticket/order");
  StringBuilder out=new StringBuilder();while(out.length()<raw.length()){String part=x.take(id,out.length(),1002);if(part==null||part.isEmpty()||part.length()>LogTransfer.CHUNK||Character.isHighSurrogate(part.charAt(part.length()-1)))throw new AssertionError("chunk");out.append(part);}
  if(!raw.contentEquals(out)||x.take(id,0,1003)!=null)throw new AssertionError("complete");
  String expired=x.begin("abc",1000);if(x.take(expired,0,121001)!=null)throw new AssertionError("expiry");
  String newer=x.begin("new",2000);x.discard(expired);if(!"new".equals(x.take(newer,0,2001)))throw new AssertionError("stale discard");
 }
}
