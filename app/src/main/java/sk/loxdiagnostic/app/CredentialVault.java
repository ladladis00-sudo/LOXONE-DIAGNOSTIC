package sk.loxdiagnostic.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import java.security.KeyStore;
import java.nio.charset.StandardCharsets;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

/** Native-only opt-in HTTPS credential storage. No plaintext fallback. */
final class CredentialVault {
 private static final String ALIAS="lox_diagnostic_https_v1", PREF="diagnostic_https_vault";
 private final SharedPreferences prefs;
 CredentialVault(Context c){prefs=c.getSharedPreferences(PREF,Context.MODE_PRIVATE);}
 private SecretKey key(boolean create)throws Exception{
  KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
  if(ks.containsAlias(ALIAS))return (SecretKey)ks.getKey(ALIAS,null);
  if(!create)return null;
  KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
  gen.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setRandomizedEncryptionRequired(true).setKeySize(256).build());
  return gen.generateKey();
 }
 synchronized boolean save(String id,String u,String p){
  if(id==null||!id.matches("[a-f0-9]{64}")||u==null||p==null||u.isEmpty()||u.contains(":")||p.isEmpty()||u.length()>256||p.length()>256)return false;
  try{if(!prefs.contains(id)&&prefs.getAll().size()>=20)return false;Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key(true));c.updateAAD(id.getBytes(StandardCharsets.UTF_8));JSONObject plain=new JSONObject();plain.put("u",u);plain.put("p",p);byte[] encrypted=c.doFinal(plain.toString().getBytes(StandardCharsets.UTF_8));return prefs.edit().putString(id,android.util.Base64.encodeToString(c.getIV(),2)+":"+android.util.Base64.encodeToString(encrypted,2)).commit();}catch(Exception e){return false;}
 }
 synchronized String[] read(String id){
  if(id==null)return null;try{String v=prefs.getString(id,null);if(v==null)return null;String[] a=v.split(":",-1);if(a.length!=2||v.length()>6000)throw new Exception();SecretKey k=key(false);if(k==null)throw new Exception();Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,k,new GCMParameterSpec(128,android.util.Base64.decode(a[0],2)));c.updateAAD(id.getBytes(StandardCharsets.UTF_8));JSONObject x=new JSONObject(new String(c.doFinal(android.util.Base64.decode(a[1],2)),StandardCharsets.UTF_8));String u=x.getString("u"),p=x.getString("p");if(u.isEmpty()||u.contains(":")||p.isEmpty()||u.length()>256||p.length()>256)throw new Exception();return new String[]{u,p};}catch(Exception e){remove(id);return null;}
 }
 synchronized void remove(String id){if(id!=null)prefs.edit().remove(id).commit();}
 synchronized int count(){return prefs.getAll().size();}
 synchronized boolean clear(){boolean ok=prefs.edit().clear().commit();try{KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);ks.deleteEntry(ALIAS);}catch(Exception e){return false;}return ok;}
}
