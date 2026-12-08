package sk.loxdiagnostic.app;
import java.net.URI;
public final class SessionPolicy {
 public enum Phase { DISCONNECTED, RESOLVING, VERIFIED, AUTHENTICATING, CONNECTED, CLOSED, ERROR }
 public static boolean canTransition(Phase a,Phase b){
  if(b==Phase.ERROR||b==Phase.CLOSED)return true;
  switch(a){case DISCONNECTED:case CLOSED:case ERROR:return b==Phase.RESOLVING;case RESOLVING:return b==Phase.VERIFIED;case VERIFIED:return b==Phase.AUTHENTICATING;case AUTHENTICATING:return b==Phase.CONNECTED;default:return false;}
 }
 public static boolean tlsLive(URI origin,String version){
  if(origin==null||!"https".equalsIgnoreCase(origin.getScheme())||RemotePolicy.httpsOrigin(origin.toString())==null||!DiagnosticPolicy.version(version))return false;
  try{String[] a=version.split("\\.");int major=Integer.parseInt(a[0]),minor=Integer.parseInt(a[1]);return major>11||major==11&&minor>=2;}catch(Exception e){return false;}
 }
 public static boolean tokenValid(String token,long validUntil,long nowUnix){return token!=null&&token.length()<=10000&&token.matches("[A-Za-z0-9._~-]+")&&validUntil>nowUnix-1230768000L&&validUntil<nowUnix-1230768000L+86400L*35;}
}