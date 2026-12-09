package sk.loxdiagnostic.app;
public final class StationPolicyTest {
 public static void main(String[] args){
  if(StationPolicy.limit(1)!=120||StationPolicy.limit(4)!=240||StationPolicy.limit(8)!=480||StationPolicy.interval(8)!=60000||StationPolicy.limit(24)!=0||StationPolicy.limit(-1)!=0)throw new AssertionError("bounded station policy");
 }
}
