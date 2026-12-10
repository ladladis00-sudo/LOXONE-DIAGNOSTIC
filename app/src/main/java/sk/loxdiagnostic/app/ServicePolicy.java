package sk.loxdiagnostic.app;
import java.util.*;
/** Exact, bounded read-only allowlist. No arbitrary URLs, writes, tests or file downloads. */
final class ServicePolicy {
 static List<String> paths(String group,int start){
  if("network".equals(group))return Arrays.asList("/dev/cfg/mac","/dev/cfg/version","/dev/cfg/ip","/dev/cfg/mask","/dev/cfg/gateway","/dev/cfg/dns1","/dev/cfg/dns2","/dev/cfg/dhcp","/dev/sys/check");
  if("devices".equals(group))return Arrays.asList("/dev/sps/enumdev","/dev/sps/enumin","/dev/sps/enumout");
  if("files".equals(group))return Collections.singletonList("/dev/fslist/");
  if("statistics".equals(group))return Collections.singletonList("/stats/statistics.json");
  if("tasks".equals(group)&&start>=0&&start<=127){List<String> a=new ArrayList<>();for(int i=start;i<Math.min(128,start+8);i++)a.add("/jdev/task"+i+"/name");return a;}
  return Collections.emptyList();
 }
 static boolean allowed(String path){if(path==null)return false;for(String g:Arrays.asList("network","devices","files","statistics"))if(paths(g,0).contains(path))return true;return path.matches("/jdev/task(0|[1-9][0-9]{0,2})/name")&&DiagnosticPolicy.taskPath(path);}
 static boolean document(String path){return path.equals("/stats/statistics.json")||path.equals("/dev/fslist/")||path.startsWith("/dev/sps/enum");}
}
