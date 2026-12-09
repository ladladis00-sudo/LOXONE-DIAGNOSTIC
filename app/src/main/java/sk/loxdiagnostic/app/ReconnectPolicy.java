package sk.loxdiagnostic.app;
public final class ReconnectPolicy {
 private ReconnectPolicy(){}
 public static final long BUDGET_MS=600000;
 public static long delay(int used,long elapsed,boolean sameRoute,boolean foreground,boolean saved,boolean transportLoss){
  if(used<0||used>=2||elapsed<0||!sameRoute||!foreground||!saved||!transportLoss)return 0;
  long delay=used==0?5000:15000;return elapsed+delay+20000>=BUDGET_MS?0:delay;
 }
}
