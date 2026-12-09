package sk.loxdiagnostic.app;
public final class StationPolicy {
 private StationPolicy(){}
 public static int interval(int hours){return hours==1?30000:hours==4||hours==8?60000:0;}
 public static int limit(int hours){int ms=interval(hours);return ms==0?0:hours*3600000/ms;}
}
