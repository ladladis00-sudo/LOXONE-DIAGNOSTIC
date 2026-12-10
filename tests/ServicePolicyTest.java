package sk.loxdiagnostic.app;
public class ServicePolicyTest{
 public static void main(String[] args){
  if(ServicePolicy.paths("tasks",124).size()!=4||!ServicePolicy.paths("tasks",128).isEmpty()||!ServicePolicy.allowed("/dev/fslist/")||!ServicePolicy.allowed("/stats/statistics.json"))throw new AssertionError("bounded reads");
  for(String p:new String[]{"/dev/sys/reboot","/dev/sys/sdtest","/dev/fsdel/foo","/dev/fsget/foo","/dev/fslist/../","/dev/sps/log/ip","/dev/cfg/ip/1","/jdev/task128/name"})if(ServicePolicy.allowed(p))throw new AssertionError(p);
 }
}
