package sk.loxdiagnostic.app;
import java.net.*;
import java.util.Locale;
/** Explicit remote destinations only. Never downgrade TLS or use a redirect for credentials. */
public final class RemotePolicy {
 public static String cloudSerial(String raw){
  if(raw==null||raw.length()>512)return null;String s=raw.trim();
  if(s.matches("(?i)[0-9a-f]{12}"))return s.toUpperCase(Locale.ROOT);
  if(!s.contains("://"))s="https://"+s;
  try{URI u=new URI(s);String h=u.getHost();if(h==null||(!h.equalsIgnoreCase("dns.loxonecloud.com")&&!h.equalsIgnoreCase("connect.loxonecloud.com"))||u.getRawUserInfo()!=null||u.getRawQuery()!=null||u.getRawFragment()!=null||u.getPort()!=-1||!u.getScheme().matches("(?i)https?"))return null;
   String p=u.getRawPath();return p!=null&&p.matches("(?i)/[0-9a-f]{12}/?")?p.replace("/","").toUpperCase(Locale.ROOT):null;
  }catch(Exception e){return null;}
 }
 public static URI httpsOrigin(String raw){
  if(raw==null||raw.length()>512)return null;try{URI u=new URI(raw.trim());String h=u.getHost();int p=u.getPort();
   if(!"https".equalsIgnoreCase(u.getScheme())||h==null||h.length()>253||!h.matches("(?i)[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?")||!h.contains(".")||h.matches("[0-9.]+")||h.equalsIgnoreCase("dns.loxonecloud.com")||h.equalsIgnoreCase("connect.loxonecloud.com")||u.getRawUserInfo()!=null||u.getRawQuery()!=null||u.getRawFragment()!=null||p==0||p>65535||!(u.getRawPath()==null||u.getRawPath().isEmpty()||u.getRawPath().equals("/")))return null;
   return new URI("https",null,h.toLowerCase(Locale.ROOT),p,null,null,null);
  }catch(Exception e){return null;}
 }
 public static URI cloudTls(String ipPort,String serial){
  if(serial==null||!serial.matches("[0-9A-F]{12}")||ipPort==null)return null;int at=ipPort.lastIndexOf(':');if(at<1)return null;String ip=ipPort.substring(0,at),port=ipPort.substring(at+1);
  if(!ip.matches("[0-9]+(?:\\.[0-9]+){3}")||!port.matches("[0-9]{1,5}"))return null;
  try{for(String s:ip.split("\\."))if(Integer.parseInt(s)>255||s.length()>3)return null;int p=Integer.parseInt(port);if(p<1||p>65535)return null;return httpsOrigin("https://"+ip.replace('.','-')+"."+serial.toLowerCase(Locale.ROOT)+".dyndns.loxonecloud.com:"+p);}catch(Exception e){return null;}
 }
 public static String cloudCode(int c){switch(c){case 403:return "Cloud DNS nie je povolené alebo zariadenie nie je registrované.";case 405:return "Miniserver nehlási adresu do Cloud DNS.";case 409:return "Loxone zablokovalo externý prístup pre nebezpečné heslo.";case 412:return "Cloud DNS hlási zatvorený port.";case 404:return "Zariadenie alebo relay sa nenašiel.";case 481:case 482:case 504:return "Vzdialené spojenie Loxone nie je dostupné.";case 483:return "Miniserver hlási plánovaný reštart.";default:return "Cloud DNS: stav "+c+".";}
 }
}