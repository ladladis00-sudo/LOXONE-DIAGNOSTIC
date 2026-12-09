package sk.loxdiagnostic.app;
import android.Manifest;
import android.app.NotificationManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.net.*;
import android.os.Build;
import android.os.SystemClock;
import androidx.lifecycle.Lifecycle;
import androidx.test.core.app.ActivityScenario;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.*;
import org.junit.Test;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.function.BooleanSupplier;
import static org.junit.Assert.*;

/** Emulator-only synthetic host; not a physical Miniserver test. */
public final class BackgroundWatchInstrumentedTest {
 private static final String HOST="10.0.2.2";
 private static final int PORT=18888;
 private static final String SERIAL="504F00112233";
 private static String hash(String s)throws Exception{StringBuilder out=new StringBuilder();for(byte b:MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)))out.append(String.format(Locale.ROOT,"%02x",b&255));return out.toString();}
 private static void waitFor(String label,long limit,BooleanSupplier condition){long until=SystemClock.elapsedRealtime()+limit;while(SystemClock.elapsedRealtime()<until){if(condition.getAsBoolean())return;SystemClock.sleep(250);}assertTrue(label+" · "+BackgroundWatch.state(),condition.getAsBoolean());}
 private static long route(Context c){ConnectivityManager cm=c.getSystemService(ConnectivityManager.class);for(Network n:cm.getAllNetworks()){NetworkCapabilities cap=cm.getNetworkCapabilities(n);LinkProperties lp=cm.getLinkProperties(n);if(cap==null||lp==null||cap.hasTransport(NetworkCapabilities.TRANSPORT_VPN)||!(cap.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)||cap.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)))continue;for(LinkAddress a:lp.getLinkAddresses())if(LanDiscovery.sameSubnet(a.getAddress().getHostAddress(),HOST,a.getPrefixLength()))return n.getNetworkHandle();}return -1;}
 private static int count(Context c,String id,String kind){try{JSONArray a=new JSONObject(BackgroundWatch.report(c,id)).getJSONArray("observations");int n=0;for(int i=0;i<a.length();i++)if(kind.equals(a.getJSONObject(i).optString("state")))n++;return n;}catch(Exception e){return 0;}}
 private static String message(){try{return new JSONObject(BackgroundWatch.state()).optString("message");}catch(Exception e){return "";}}
 @Test public void foregroundServiceLifecycleAndIdentity()throws Exception{
  Context c=InstrumentationRegistry.getInstrumentation().getTargetContext();
  if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)InstrumentationRegistry.getInstrumentation().getUiAutomation().grantRuntimePermission(c.getPackageName(),Manifest.permission.POST_NOTIFICATIONS);
  assertTrue("Notification enabled",c.getSystemService(NotificationManager.class).areNotificationsEnabled());
  assertFalse(BackgroundWatch.active());assertTrue(BackgroundWatch.erase(c));String id=hash(SERIAL),wrong=hash("504F00999999");
  try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(MainActivity.class)){
   waitFor("Emulator private LAN route",20000,()->route(c)>=0);
   scenario.onActivity(a->a.startForegroundService(BackgroundWatch.intent(a,HOST,PORT,wrong,route(a),4)));
   waitFor("Wrong identity refused",20000,()->!BackgroundWatch.active()&&message().contains("Prvá odpoveď"));
   assertEquals(0,count(c,wrong,"response"));assertEquals(0,count(c,wrong,"start"));
   // Let the first rejected service instance finish onDestroy before the next start.
   InstrumentationRegistry.getInstrumentation().waitForIdleSync();SystemClock.sleep(600);
   scenario.onActivity(a->a.startForegroundService(BackgroundWatch.intent(a,HOST,PORT,id,route(a),4)));
   waitFor("Verified response archived",20000,()->BackgroundWatch.active()&&count(c,id,"response")>=1);
   assertTrue("Visible notification",java.util.Arrays.stream(c.getSystemService(NotificationManager.class).getActiveNotifications()).anyMatch(n->n.getId()==810));
   scenario.moveToState(Lifecycle.State.CREATED);
   waitFor("Continues after activity stops",85000,()->BackgroundWatch.active()&&count(c,id,"response")>=2);
   BackgroundWatch.stop(c);
   waitFor("Service stops and archive closes",15000,()->!BackgroundWatch.active()&&count(c,id,"stop")>=1);
   assertEquals(1,count(c,id,"start"));
  }finally{BackgroundWatch.stop(c);waitFor("Cleanup",15000,()->!BackgroundWatch.active());}
 }
}
