package sk.loxdiagnostic.app;
import java.util.*;
/** Exact, bounded read-only allowlist. No arbitrary URLs, writes, tests or file downloads. */
final class ServicePolicy {
 static List<String> paths(String group,int start){return paths(group,start,"","");}
 static List<String> paths(String group,int start,String directory,String period){
  if("network".equals(group))return Arrays.asList("/dev/cfg/mac","/dev/cfg/version","/dev/cfg/ip","/dev/cfg/mask","/dev/cfg/gateway","/dev/cfg/dns1","/dev/cfg/dns2","/dev/cfg/dhcp","/dev/sys/check");
  if("system".equals(group))return Arrays.asList("/dev/sps/state","/dev/sps/status","/dev/sys/cpu","/dev/sys/heap","/dev/sys/numtasks","/dev/sys/ints","/dev/cfg/versiondate");
  if("onewire".equals(group))return Arrays.asList("/dev/sps/enumdev","/dev/sps/enumin","/data/status");
  if("devices".equals(group))return Arrays.asList("/dev/sps/enumdev","/dev/sps/enumin","/dev/sps/enumout");
  if("files".equals(group)){if(!directory(directory))return Collections.emptyList();return Collections.singletonList("/dev/fslist/"+(directory.isEmpty()?"":directory+"/"));}
  if("statseries".equals(group)&&DiagnosticPolicy.sensorId(directory)&&period(period))return Collections.singletonList("/stats/statisticdata.xml/"+directory+"/"+period);
  if("statcontrol".equals(group)&&DiagnosticPolicy.sensorId(directory))return Collections.singletonList("/stats/statistics.json/"+directory);
  if("statistics".equals(group))return Collections.singletonList("/stats/statistics.json");
  if("tasks".equals(group)&&start>=0&&start<=127){List<String> a=new ArrayList<>();for(int i=start;i<Math.min(128,start+8);i++)a.add("/jdev/task"+i+"/name");return a;}
  return Collections.emptyList();
 }
 static boolean directory(String value){return value!=null&&(value.isEmpty()||value.length()<=100&&value.matches("(?:log|stats|data)(?:/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,30}){0,3}"));}
 static boolean period(String value){if(value==null||!value.matches("[0-9]{6}(?:[0-9]{2})?"))return false;try{int y=Integer.parseInt(value.substring(0,4)),m=Integer.parseInt(value.substring(4,6));if(y<2009||y>2100)return false;if(value.length()==6)java.time.YearMonth.of(y,m);else java.time.LocalDate.of(y,m,Integer.parseInt(value.substring(6)));return true;}catch(Exception e){return false;}}
 static boolean allowed(String path){if(path==null)return false;
  if(path.startsWith("/dev/fslist/")&&path.endsWith("/")){String tail=path.substring("/dev/fslist/".length());return tail.isEmpty()||tail.length()>1&&directory(tail.substring(0,tail.length()-1));}
  if(path.startsWith("/stats/statisticdata.xml/")){String[] a=path.substring("/stats/statisticdata.xml/".length()).split("/",-1);return a.length==2&&DiagnosticPolicy.sensorId(a[0])&&period(a[1]);}
  if(path.startsWith("/stats/statistics.json/"))return DiagnosticPolicy.sensorId(path.substring("/stats/statistics.json/".length()));
  for(String g:Arrays.asList("network","system","devices","onewire","files","statistics"))if(paths(g,0).contains(path))return true;return path.matches("/jdev/task(0|[1-9][0-9]{0,2})/name")&&DiagnosticPolicy.taskPath(path);}
 static boolean document(String path){return path.equals("/data/status")||path.startsWith("/stats/")||path.startsWith("/dev/fslist/")||path.startsWith("/dev/sps/enum");}
}
