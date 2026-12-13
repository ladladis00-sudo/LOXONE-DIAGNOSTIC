package sk.loxdiagnostic.app;
public class ServicePolicyTest{
 public static void main(String[] args){
  if(ServicePolicy.paths("tasks",124).size()!=4||!ServicePolicy.paths("tasks",128).isEmpty()||!ServicePolicy.allowed("/dev/fslist/")||!ServicePolicy.allowed("/stats/statistics.json"))throw new AssertionError("bounded reads");
  if(!ServicePolicy.allowed("/dev/fslist/log/archive/")||!ServicePolicy.allowed("/stats/statisticdata.xml/12345678-1234-1234-1234567890123456/20260228")||ServicePolicy.allowed("/stats/statisticdata.xml/12345678-1234-1234-1234567890123456/20260230"))throw new AssertionError("directory and period");
  if(ServicePolicy.paths("system",0).size()!=7||!ServicePolicy.allowed("/dev/sys/ints")||!ServicePolicy.allowed("/dev/cfg/versiondate")||ServicePolicy.allowed("/dev/sys/ints/1"))throw new AssertionError("system reads");
  for(String p:new String[]{"/dev/sys/reboot","/dev/sys/sdtest","/dev/fsdel/foo","/dev/fsget/foo","/dev/fslist//","/dev/fslist/../","/dev/fslist/log/../","/dev/fslist/log/%2e%2e/","/dev/fslist/log//","/dev/fslist/private/","/dev/sps/log/ip","/dev/cfg/ip/1","/jdev/task128/name"})if(ServicePolicy.allowed(p))throw new AssertionError(p);
 }
}
