package sk.loxdiagnostic.app;
import java.util.*;
import java.util.regex.*;
public final class DiagnosticPolicy {
 public static final List<String> PATHS=Collections.unmodifiableList(Arrays.asList("/jdev/sys/cpu","/jdev/sys/heap","/jdev/sys/numtasks","/jdev/sps/state","/jdev/sps/status","/jdev/sys/ints","/jdev/sys/date","/jdev/sys/time"));
 public static String field(String raw,String key){Matcher m=Pattern.compile("[\"']"+Pattern.quote(key)+"[\"']\\s*:\\s*[\"']([^\"']{1,100})[\"']").matcher(raw==null?"":raw);return m.find()?m.group(1):"";}
 public static boolean version(String s){return s!=null&&s.matches("[0-9]+(?:\\.[0-9]+){1,4}");}
 public static String serial(String s){return s==null?"":s.replace(":","").toUpperCase(Locale.ROOT);}
 public static boolean identity(String version,String serial){return version(version)&&serial(serial).matches("[0-9A-F]{12}");}
 public static boolean isApiControl(String s){return s!=null&&s.matches("/?(?:j?dev/)?cfg/api");}
 public static String plcStatus(String raw){switch(raw==null?"":raw.trim()){case "5":return "ok";case "7":return "fault";case "1":case "2":case "3":case "4":case "6":case "8":return "review";default:return "unverified";}}
 public static String plcDescription(String raw){switch(raw==null?"":raw.trim()){case "0":return "Bez stavu";case "1":return "PLC sa spúšťa";case "2":return "Program načítaný";case "3":return "PLC spustené";case "4":return "Loxone Link spustený";case "5":return "PLC beží";case "6":return "Prebieha zmena programu";case "7":return "PLC hlási chybu. Skontrolujte stav systému v Loxone Config.";case "8":return "Prebieha aktualizácia. Neprerušujte napájanie.";default:return "Neznámy stav PLC";}}
 public static String deviceStatus(String raw){String v=raw==null?"":raw.trim().toLowerCase(Locale.ROOT);if(v.equals("1")||v.equals("true"))return "ok";if(v.equals("0")||v.equals("false"))return "fault";return "unverified";}
 public static boolean knxInterface(String name){return name!=null&&Pattern.compile("(?i)\\b(?:KNX|EIB)\\b").matcher(name).find();}
 public static String deviceStatus(String raw,String name){String s=deviceStatus(raw);return knxInterface(name)&&"fault".equals(s)?"review":s;}
 public static String deviceDescription(String raw,String name,String version){
  String s=deviceStatus(raw),value=knxInterface(name)?("fault".equals(s)?"Miniserver hlási KNX/EIB bez spojenia. Najskôr potvrďte, či sa táto zbernica používa.":"ok".equals(s)?"Miniserver hlási KNX/EIB online.":"Stav KNX/EIB neoverený."):("fault".equals(s)?"Miniserver hlási offline. Overte napájanie a pripojenie zariadenia.":"ok".equals(s)?"Miniserver hlási online.":"Stav online neznámy.");
  return value+(version==null||version.isEmpty()||version.matches("0(?:\\.0)+")?"":" Firmvér: "+version);
 }
 public static boolean basicChallenge(String value){return value!=null&&value.trim().matches("(?is)^Basic(?:\\s.*)?$");}
 public static String authMessage(boolean attempted,boolean accepted,boolean rejected,boolean unsupported){
  if(rejected)return accepted?"Niektoré chránené údaje boli načítané, ďalší prístup bol odmietnutý. Overte oprávnenia. Ďalšie pokusy zastavené.":"Prihlásenie bolo odmietnuté. Skontrolujte údaje a oprávnenia; ďalšie pokusy zastavené.";
  if(accepted)return "Miniserver prijal lokálne HTTP prihlásenie aspoň pre jednu požiadavku. Prístup k ďalším údajom závisí od oprávnení.";
  if(unsupported)return "Miniserver neponúkol podporovanú HTTP Basic výzvu. Heslo sa pre túto požiadavku neposlalo; potrebná môže byť iná autentifikácia.";
  if(attempted)return "Prihlásenie sa nepodarilo potvrdiť.";
  return "Prihlásenie nebolo potrebné alebo zatiaľ nebolo overené.";
 }
 public static final List<String> TASK_FIELDS=Collections.unmodifiableList(Arrays.asList("name","priority","stack","contextswitches","waittimeout","state"));
 public static boolean taskPath(String path){if(path==null)return false;Matcher m=Pattern.compile("^/jdev/task(0|[1-9][0-9]{0,2})/(name|priority|stack|contextswitches|waittimeout|state)$").matcher(path);return m.matches()&&Integer.parseInt(m.group(1))<=127;}
 public static boolean sensorId(String id){return id!=null&&id.matches("(?i)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{16}");}
 public static boolean sensorPath(String path){if(path==null||!path.startsWith("/jdev/sps/io/")||!path.endsWith("/state"))return false;return sensorId(path.substring("/jdev/sps/io/".length(),path.length()-"/state".length()));}
 public static String classify(int http,String code){if(http==401||http==403||"401".equals(code)||"403".equals(code))return "auth";if(http==404||"404".equals(code))return "unsupported";if(http>=500&&http<600||code.matches("5[0-9]{2}"))return "service-error";if(http!=200||!"200".equals(code))return "unverified";return "ok";}
}
