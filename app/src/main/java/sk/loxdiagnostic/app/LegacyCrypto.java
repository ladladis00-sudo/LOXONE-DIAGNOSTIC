package sk.loxdiagnostic.app;
import java.net.URLEncoder;
import java.nio.*;
import java.nio.charset.*;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
import java.security.interfaces.RSAPublicKey;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
/** Loxone's documented Gen.1 HTTP application-layer cipher (not TLS/AEAD). */
public final class LegacyCrypto {
 private static final SecureRandom RANDOM=new SecureRandom();
 private LegacyCrypto(){}
 public static String hex(byte[] b){StringBuilder s=new StringBuilder();for(byte x:b)s.append(String.format(Locale.ROOT,"%02x",x&255));return s.toString();}
 public static byte[] unhex(String s){if(s==null||s.length()==0||s.length()>1024||s.length()%2!=0||!s.matches("(?i)[0-9a-f]+"))throw new IllegalArgumentException("Invalid hex");byte[] b=new byte[s.length()/2];for(int i=0;i<b.length;i++)b[i]=(byte)Integer.parseInt(s.substring(i*2,i*2+2),16);return b;}
 public static PublicKey publicKey(String raw)throws Exception{
  if(raw==null||raw.length()>16000)throw new GeneralSecurityException("Key unavailable");
  String pem=raw.replace("-----BEGIN PUBLIC KEY-----","").replace("-----END PUBLIC KEY-----","").replaceAll("\\s","");
  PublicKey k=KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.getDecoder().decode(pem)));
  if(!(k instanceof RSAPublicKey)||((RSAPublicKey)k).getModulus().bitLength()<2048)throw new GeneralSecurityException("RSA key too short");
  return k;
 }
 public static String fingerprint(PublicKey k)throws Exception{return hex(MessageDigest.getInstance("SHA-256").digest(k.getEncoded()));}
 public static String component(String s)throws Exception{return URLEncoder.encode(s,"UTF-8").replace("+","%20");}
 public static String passwordHash(String user,String password,String salt,String key,String algorithm)throws Exception{
  String alg="SHA256".equalsIgnoreCase(algorithm)?"SHA-256":"SHA1".equalsIgnoreCase(algorithm)?"SHA-1":null;
  if(alg==null||salt==null||salt.isEmpty()||salt.length()>512)throw new GeneralSecurityException("Unsupported challenge");
  byte[] digest=MessageDigest.getInstance(alg).digest((password+":"+salt).getBytes(StandardCharsets.UTF_8));
  Mac mac=Mac.getInstance(alg.equals("SHA-256")?"HmacSHA256":"HmacSHA1");mac.init(new SecretKeySpec(unhex(key),mac.getAlgorithm()));return hex(mac.doFinal((user+":"+hex(digest).toUpperCase(Locale.ROOT)).getBytes(StandardCharsets.UTF_8)));
 }
 public static final class Envelope {
  public final String path;private final byte[] key,iv;
  private Envelope(String p,byte[] k,byte[] i){path=p;key=k;iv=i;}
  public String decrypt(String raw)throws Exception{
   if(raw==null||raw.length()>262144)throw new GeneralSecurityException("Ciphertext size");
   byte[] enc=Base64.getDecoder().decode(raw.trim());if(enc.length==0||enc.length%16!=0)throw new GeneralSecurityException("Invalid ciphertext");
   Cipher c=Cipher.getInstance("AES/CBC/NoPadding");c.init(Cipher.DECRYPT_MODE,new SecretKeySpec(key,"AES"),new IvParameterSpec(iv));byte[] plain=c.doFinal(enc);int end=plain.length;while(end>0&&plain[end-1]==0)end--;
   try{return StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(plain,0,end)).toString();}finally{Arrays.fill(plain,(byte)0);}
  }
  public void clear(){Arrays.fill(key,(byte)0);Arrays.fill(iv,(byte)0);}
 }
 public static Envelope encrypt(PublicKey pub,String cmd)throws Exception{
  if(cmd==null||cmd.length()>16000||cmd.indexOf('\0')>=0)throw new GeneralSecurityException("Command size");
  byte[] key=new byte[32],iv=new byte[16],salt=new byte[8];RANDOM.nextBytes(key);RANDOM.nextBytes(iv);RANDOM.nextBytes(salt);
  byte[] plain=("salt/"+hex(salt)+"/"+cmd).getBytes(StandardCharsets.UTF_8);
  byte[] padded=Arrays.copyOf(plain,((plain.length+15)/16)*16);Arrays.fill(plain,(byte)0);
  try{Cipher aes=Cipher.getInstance("AES/CBC/NoPadding");aes.init(Cipher.ENCRYPT_MODE,new SecretKeySpec(key,"AES"),new IvParameterSpec(iv));String enc=Base64.getEncoder().encodeToString(aes.doFinal(padded));
   Cipher rsa=Cipher.getInstance("RSA/ECB/PKCS1Padding");rsa.init(Cipher.ENCRYPT_MODE,pub);String sk=Base64.getEncoder().encodeToString(rsa.doFinal((hex(key)+":"+hex(iv)).getBytes(StandardCharsets.US_ASCII)));
   return new Envelope("/jdev/sys/fenc/"+component(enc)+"?sk="+component(sk),key,iv);
  }catch(Exception e){Arrays.fill(key,(byte)0);Arrays.fill(iv,(byte)0);throw e;}finally{Arrays.fill(padded,(byte)0);}
 }
}