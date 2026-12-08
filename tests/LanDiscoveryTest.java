import sk.loxdiagnostic.app.*;
public class LanDiscoveryTest {
 static int count=0;static void check(boolean b){count++;if(!b)throw new AssertionError("check "+count);}
 public static void main(String[] args){
  var c=LanDiscovery.parse("[LoxLIVE: Demo Home 192.168.10.61:8080 504F00000000 15.3.12.13 Prog:2026 Type:0]","192.168.10.61");
  check(c!=null&&c.port==8080&&c.version.equals("15.3.12.13"));
  check(LanDiscovery.parse("[LoxLIVE: Demo 192.168.10.61:80 504F00000000 15.3.12.13]","192.168.10.62")==null);
  check(LanDiscovery.parse("[LoxLIVE: Demo 8.8.8.8:80 504F00000000 15.3.12.13]","8.8.8.8")==null);
  check(LanDiscovery.parse("[LoxLIVE: Demo 192.168.10.61:99999 504F00000000 15.3.12.13]","192.168.10.61")==null);
  check(LanDiscovery.fallbackHosts("192.168.10.61",24).size()==253);
  check(LanDiscovery.fallbackHosts("192.168.10.61",16).size()==253);
  check(LanDiscovery.fallbackHosts("192.168.10.61",26).size()==61);
  check(LanDiscovery.sameSubnet("192.168.10.61","192.168.10.10",26));
  check(!LanDiscovery.sameSubnet("192.168.10.61","192.168.10.70",26));
  check(DiagnosticPolicy.identity("15.3.12.13","50:4F:00:00:00:00"));
  check(!DiagnosticPolicy.identity("15.3.12.13","nonsense"));
  check(DiagnosticPolicy.field("{'snr':'50:4F:00:00:00:00','version':'15.3.12.13'}","version").equals("15.3.12.13"));
  check(DiagnosticPolicy.isApiControl("dev/cfg/api")&&!DiagnosticPolicy.isApiControl("dev/cfg/apiKey"));
  check(DiagnosticPolicy.classify(200,"401").equals("auth"));
  check(DiagnosticPolicy.classify(404,"").equals("unsupported"));
  check(DiagnosticPolicy.classify(200,"200").equals("ok"));
  check(DiagnosticPolicy.classify(200,"").equals("unverified"));
  check(DiagnosticPolicy.classify(503,"").equals("service-error"));
  check(DiagnosticPolicy.PATHS.stream().noneMatch(p->p.contains("reboot")||p.contains("sdtest")));
  check(DiagnosticPolicy.plcStatus("7").equals("fault"));
  check(DiagnosticPolicy.plcStatus("5").equals("ok"));
  check(DiagnosticPolicy.plcStatus("8").equals("review"));
  check(DiagnosticPolicy.plcStatus("0").equals("unverified"));
  check(DiagnosticPolicy.plcStatus("unknown").equals("unverified"));
  check(DiagnosticPolicy.deviceStatus("False").equals("fault"));
  check(DiagnosticPolicy.deviceStatus("1").equals("ok"));
  check(DiagnosticPolicy.deviceStatus("").equals("unverified"));
  check(DiagnosticPolicy.basicChallenge("Basic realm=\"Miniserver\""));
  check(DiagnosticPolicy.basicChallenge("basic"));
  check(!DiagnosticPolicy.basicChallenge("Digest realm=\"Basic\""));
  check(!DiagnosticPolicy.basicChallenge(""));
  check(DiagnosticPolicy.authMessage(false,false,false,true).contains("neposlalo"));
  check(DiagnosticPolicy.authMessage(true,false,true,false).contains("odmietnuté"));
  check(DiagnosticPolicy.taskPath("/jdev/task0/name"));
  check(DiagnosticPolicy.taskPath("/jdev/task127/stack"));
  check(!DiagnosticPolicy.taskPath("/jdev/task128/state"));
  check(!DiagnosticPolicy.taskPath("/jdev/task0/reboot"));
  check(!DiagnosticPolicy.taskPath("/jdev/task0/name/extra"));
  check(!DiagnosticPolicy.taskPath("/jdev/task00/name"));
  check("504F00000000".equals(RemotePolicy.cloudSerial("dns.loxonecloud.com/504f00000000")));
  check("504F00000000".equals(RemotePolicy.cloudSerial("https://connect.loxonecloud.com/504F00000000")));
  check(RemotePolicy.cloudSerial("https://dns.loxonecloud.com.evil.example/504F00000000")==null);
  check(RemotePolicy.cloudSerial("https://dns.loxonecloud.com/504F00000000?x=1")==null);
  check(RemotePolicy.httpsOrigin("https://example.com:8443")!=null);
  check(RemotePolicy.httpsOrigin("http://example.com")==null);
  check(RemotePolicy.httpsOrigin("https://user:pass@example.com")==null);
  check(RemotePolicy.httpsOrigin("https://example.com/redirect")==null);
  check(RemotePolicy.cloudTls("203.0.113.1:443","504F00000000").getHost().equals("203-0-113-1.504f00000000.dyndns.loxonecloud.com"));
  check(RemotePolicy.cloudTls("203.0.113.1:99999","504F00000000")==null);
  System.out.println(count+" Java checks passed");
 }
}
