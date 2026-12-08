import sk.loxdiagnostic.app.*;
import java.net.URI;
public class SessionPolicyTest {static void check(boolean b){if(!b)throw new AssertionError();}
 public static void main(String[] args)throws Exception{check(SessionPolicy.tlsLive(new URI("https://example.com"),"15.3.12.13"));check(!SessionPolicy.tlsLive(new URI("http://example.com"),"15.3.12.13"));check(!SessionPolicy.tlsLive(new URI("https://example.com"),"11.1"));check(!SessionPolicy.canTransition(SessionPolicy.Phase.DISCONNECTED,SessionPolicy.Phase.CONNECTED));check(SessionPolicy.canTransition(SessionPolicy.Phase.VERIFIED,SessionPolicy.Phase.AUTHENTICATING));check(SessionPolicy.tokenValid("a.b.c",1001,1230769000L));check(!SessionPolicy.tokenValid("a.b.c",999,1230769000L));System.out.println("Session policy tests passed");}
}