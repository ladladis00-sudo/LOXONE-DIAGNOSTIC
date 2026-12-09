package sk.loxdiagnostic.app;
import java.net.URI;
public final class LoginPolicy {
 private LoginPolicy(){}
 public static String scope(URI origin,String serial,boolean vpn,boolean legacy){if(origin==null||serial==null||serial.isEmpty()||vpn||legacy||!"https".equalsIgnoreCase(origin.getScheme())||origin.getHost()==null||origin.getUserInfo()!=null||origin.getQuery()!=null||origin.getFragment()!=null)return null;return "https-login-v1|"+origin.toString()+"|"+serial;}
 public static boolean validLocal(long expires,long now,boolean sameNetwork,boolean sameEndpoint,boolean sameIdentity){return expires>now&&sameNetwork&&sameEndpoint&&sameIdentity;}
 public static boolean credentialRejected(String code,int step){return (step==2||step==3)&&("401".equals(code)||"403".equals(code));}
}
