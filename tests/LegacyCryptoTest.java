import sk.loxdiagnostic.app.*;
import java.net.URLDecoder;
import java.security.*;
import java.util.*;
import java.nio.charset.StandardCharsets;
import javax.crypto.*;
import javax.crypto.spec.*;
public class LegacyCryptoTest {
 static void check(boolean b){if(!b)throw new AssertionError();}
 public static void main(String[] args)throws Exception{
  KeyPairGenerator g=KeyPairGenerator.getInstance("RSA");g.initialize(2048);KeyPair p=g.generateKeyPair();
  PublicKey k=LegacyCrypto.publicKey(Base64.getEncoder().encodeToString(p.getPublic().getEncoded()));check(LegacyCrypto.fingerprint(k).length()==64);
  LegacyCrypto.Envelope e=LegacyCrypto.encrypt(k,"jdev/cfg/api");
  String[] parts=e.path.split("\\?sk=",2);
  Cipher rsa=Cipher.getInstance("RSA/ECB/PKCS1Padding");rsa.init(Cipher.DECRYPT_MODE,p.getPrivate());String[] material=new String(rsa.doFinal(Base64.getDecoder().decode(URLDecoder.decode(parts[1],"UTF-8"))),StandardCharsets.US_ASCII).split(":");
  Cipher aes=Cipher.getInstance("AES/CBC/NoPadding");SecretKeySpec key=new SecretKeySpec(LegacyCrypto.unhex(material[0]),"AES");IvParameterSpec iv=new IvParameterSpec(LegacyCrypto.unhex(material[1]));aes.init(Cipher.DECRYPT_MODE,key,iv);
  String cmd=new String(aes.doFinal(Base64.getDecoder().decode(URLDecoder.decode(parts[0].substring("/jdev/sys/fenc/".length()),"UTF-8")))),StandardCharsets.UTF_8).trim();check(cmd.matches("salt/[0-9a-f]{16}/jdev/cfg/api"));
  aes.init(Cipher.ENCRYPT_MODE,key,iv);byte[] plain="{\"LL\":{\"Code\":\"200\"}}".getBytes(StandardCharsets.UTF_8);String response=Base64.getEncoder().encodeToString(aes.doFinal(Arrays.copyOf(plain,((plain.length+15)/16)*16)));check(e.decrypt(response).equals(new String(plain,StandardCharsets.UTF_8)));e.clear();
  check(LegacyCrypto.passwordHash("test","pass","salt","01020304","SHA256").length()==64);
  check(RemotePolicy.publicLegacyOrigin("8.8.8.8:8080")!=null);check(RemotePolicy.publicLegacyOrigin("192.168.1.1:80")==null);check(RemotePolicy.publicLegacyOrigin("127.0.0.1:80")==null);check(RemotePolicy.publicLegacyOrigin("169.254.169.254:80")==null);check(RemotePolicy.publicLegacyOrigin("100.64.1.1:80")==null);
  System.out.println("Legacy crypto roundtrip and target policy passed (synthetic)");
 }
}