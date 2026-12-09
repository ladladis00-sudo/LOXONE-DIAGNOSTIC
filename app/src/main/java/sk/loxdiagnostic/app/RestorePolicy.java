package sk.loxdiagnostic.app;
public final class RestorePolicy{
 private RestorePolicy(){}
 public static boolean allowed(String key,int existing,int incoming,boolean idle){
  return idle&&existing==0&&incoming>0&&("profiles".equals(key)&&incoming<=20||"presets".equals(key)&&incoming<=20||"channels".equals(key)&&incoming<=20||"sd".equals(key)&&incoming<=120||"jobs".equals(key)&&incoming<=30);
 }
}
