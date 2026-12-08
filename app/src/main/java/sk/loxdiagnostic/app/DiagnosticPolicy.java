package sk.loxdiagnostic.app;
import java.util.*;
import java.util.regex.*;
public final class DiagnosticPolicy {
 public static final List<String> PATHS=Collections.unmodifiableList(Arrays.asList("/jdev/sys/cpu","/jdev/sys/heap","/jdev/sys/numtasks","/jdev/sys/watchdog"));
 public static String field(String raw,String key){Matcher m=Pattern.compile("[\"']"+Pattern.quote(key)+"[\"']\\s*:\\s*[\"']([^\"']{1,100})[\"']").matcher(raw==null?"":raw);return m.find()?m.group(1):"";}
 public static boolean version(String s){return s!=null&&s.matches("[0-9]+(?:\\.[0-9]+){1,4}");}
 public static String serial(String s){return s==null?"":s.replace(":","").toUpperCase(Locale.ROOT);}
 public static boolean identity(String version,String serial){return version(version)&&serial(serial).matches("[0-9A-F]{12}");}
 public static boolean isApiControl(String s){return s!=null&&s.matches("/?(?:j?dev/)?cfg/api");}
 public static String classify(int http,String code){if(http==401||http==403||"401".equals(code)||"403".equals(code))return "auth";if(http==404||"404".equals(code))return "unsupported";if(http>=500&&http<600||code.matches("5[0-9]{2}"))return "service-error";if(http!=200||!"200".equals(code))return "unverified";return "ok";}
}
