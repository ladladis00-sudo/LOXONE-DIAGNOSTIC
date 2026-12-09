package sk.loxdiagnostic.app;
public final class BackgroundPolicy {
 private BackgroundPolicy(){}
 public static boolean target(String ip,int port,String id,int hours){return LanDiscovery.privateIP(ip)&&port>=1&&port<=65535&&id!=null&&id.matches("[a-f0-9]{64}")&&(hours==4||hours==8||hours==24);}
 public static final long INTERVAL=60000,MAX_GAP=150000;
 public static boolean expired(long start,long now,int hours){return now<start||now-start>=hours*3600000L;}
 public static boolean clockChanged(long previous,long now,long previousWall,long wall){return previous>=0&&previousWall>=0&&Math.abs((wall-previousWall)-(now-previous))>90000;}
 public static boolean gap(long previous,long now){return previous>=0&&(now<previous||now-previous>MAX_GAP);}
}
