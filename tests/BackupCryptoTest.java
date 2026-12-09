package sk.loxdiagnostic.app;
public final class BackupCryptoTest {
 public static void main(String[] args)throws Exception{
  String p="a long test passphrase",raw="{\"data\":\"test\"}",a=BackupCrypto.seal(raw,p),b=BackupCrypto.seal(raw,p);
  if(a.equals(b)||a.contains(raw)||!BackupCrypto.open(a,p).equals(raw))throw new AssertionError("round trip");
  reject(a,"wrong passphrase longer than twelve");String[] parts=a.split(":");byte[] c=java.util.Base64.getDecoder().decode(parts[3]);c[0]^=1;parts[3]=java.util.Base64.getEncoder().encodeToString(c);reject(String.join(":",parts),p);
  try{BackupCrypto.seal(raw,"short");throw new AssertionError("short password accepted");}catch(IllegalArgumentException expected){}
 }
 static void reject(String x,String p)throws Exception{boolean failed=false;try{BackupCrypto.open(x,p);}catch(Exception e){failed=true;}if(!failed)throw new AssertionError("tamper or wrong password accepted");}
}
