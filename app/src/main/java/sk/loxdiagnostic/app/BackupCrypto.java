package sk.loxdiagnostic.app;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

public final class BackupCrypto {
 private static final int MAX=3*1024*1024, ITER=310000;
 private static final byte[] AAD="LOXDIAG-BACKUP-v1".getBytes(StandardCharsets.US_ASCII);
 private static byte[] derive(String password,byte[] salt)throws Exception{
  if(password==null||password.length()<12||password.length()>256)throw new IllegalArgumentException("passphrase length");
  char[] chars=password.toCharArray();PBEKeySpec spec=new PBEKeySpec(chars,salt,ITER,256);
  try{return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();}
  finally{spec.clearPassword();Arrays.fill(chars,'\0');}
 }
 private static byte[] crypt(int mode,byte[] input,String password,byte[] salt,byte[] nonce)throws Exception{
  byte[] key=derive(password,salt);try{Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(mode,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,nonce));c.updateAAD(AAD);return c.doFinal(input);}finally{Arrays.fill(key,(byte)0);}
 }
 public static String seal(String raw,String password)throws Exception{
  if(raw==null||raw.length()>MAX)throw new IllegalArgumentException("size");byte[] input=raw.getBytes(StandardCharsets.UTF_8);if(input.length>MAX)throw new IllegalArgumentException("size");
  SecureRandom random=new SecureRandom();byte[] salt=new byte[16],nonce=new byte[12];random.nextBytes(salt);random.nextBytes(nonce);Base64.Encoder enc=Base64.getEncoder();
  try{return "v1:"+enc.encodeToString(salt)+":"+enc.encodeToString(nonce)+":"+enc.encodeToString(crypt(Cipher.ENCRYPT_MODE,input,password,salt,nonce));}
  finally{Arrays.fill(input,(byte)0);}
 }
 public static String open(String envelope,String password)throws Exception{
  if(envelope==null||envelope.length()>5*1024*1024)throw new IllegalArgumentException("size");String[] parts=envelope.split(":",-1);if(parts.length!=4||!"v1".equals(parts[0]))throw new IllegalArgumentException("version");
  Base64.Decoder dec=Base64.getDecoder();byte[] salt=dec.decode(parts[1]),nonce=dec.decode(parts[2]),cipher=dec.decode(parts[3]);if(salt.length!=16||nonce.length!=12||cipher.length<16||cipher.length>MAX+16)throw new IllegalArgumentException("parameters");
  byte[] plain=crypt(Cipher.DECRYPT_MODE,cipher,password,salt,nonce);try{return new String(plain,StandardCharsets.UTF_8);}finally{Arrays.fill(plain,(byte)0);}
 }
}
