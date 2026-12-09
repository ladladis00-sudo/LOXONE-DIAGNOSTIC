package sk.loxdiagnostic.app;
import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.net.*;
import android.os.*;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;

/** User-initiated, notification-visible, bounded LAN availability observer. No credentials. */
public final class BackgroundWatch extends Service {
 private static final String CHANNEL="lox_watch",START="sk.loxdiagnostic.WATCH_START",STOP="sk.loxdiagnostic.WATCH_STOP";
 private static final int NOTICE=810;
 private static volatile boolean running=false;
 private static volatile String current="",message="Monitorovanie nie je aktívne.";
 private final ScheduledExecutorService executor=Executors.newSingleThreadScheduledExecutor();
 private volatile boolean ending=false;
 private long started,networkHandle,previous=-1,previousWall=-1;private boolean sessionOpen=false;private int hours,port,misses;private String ip,id,session;private Store store;
 public static boolean active(){return running;}
 public static String state(){try{return new JSONObject().put("running",running).put("device",current).put("message",message).toString();}catch(Exception e){return "{}";}}
 public static Intent intent(Context c,String ip,int port,String id,long network,int hours){return new Intent(c,BackgroundWatch.class).setAction(START).putExtra("ip",ip).putExtra("port",port).putExtra("id",id).putExtra("network",network).putExtra("hours",hours);}
 public static void stop(Context c){c.stopService(new Intent(c,BackgroundWatch.class));}
 @Override public IBinder onBind(Intent i){return null;}
 @Override public int onStartCommand(Intent i,int flags,int startId){
  if(i==null||!START.equals(i.getAction())){if(i!=null&&STOP.equals(i.getAction()))finish("Sledovanie zastavené.");else stopSelf();return START_NOT_STICKY;}
  if(running||ending)return START_NOT_STICKY;
  ip=i.getStringExtra("ip");port=i.getIntExtra("port",0);id=i.getStringExtra("id");hours=i.getIntExtra("hours",0);networkHandle=i.getLongExtra("network",-1);
  if(!BackgroundPolicy.target(ip,port,id,hours)||networkHandle<0){stopSelf();return START_NOT_STICKY;}
  try{NotificationManager manager=getSystemService(NotificationManager.class);manager.createNotificationChannel(new NotificationChannel(CHANNEL,"LOXONE diagnostický monitoring",NotificationManager.IMPORTANCE_LOW));if(!manager.areNotificationsEnabled()||manager.getNotificationChannel(CHANNEL).getImportance()==NotificationManager.IMPORTANCE_NONE){finish("Povoľte notifikácie Black Box.");return START_NOT_STICKY;}message="Overujem vybraný Miniserver.";
   if(Build.VERSION.SDK_INT>=29)startForeground(NOTICE,notification(),ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE);else startForeground(NOTICE,notification());
   store=new Store(this);running=true;current=id;started=SystemClock.elapsedRealtime();session=UUID.randomUUID().toString().replace("-","");
   executor.execute(()->{try{Sample first=probe();if(!"response".equals(first.kind)){finish("Prvá odpoveď nepotvrdila identitu; monitoring nezačal.");return;}record("start",null);sample(first);schedule();}catch(Exception e){finish("Monitoring sa nepodarilo spustiť.");}});
  }catch(Exception e){finish("Android nepovolil spustenie monitorovacej služby.");}
  return START_NOT_STICKY;
 }
 private Notification notification(){
  PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,BackgroundWatch.class).setAction(STOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  return new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_menu_info_details).setContentTitle("LOXONE · Black Box").setContentText(message).setStyle(new Notification.BigTextStyle().bigText(message)).setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true).addAction(new Notification.Action.Builder(null,"Zastaviť",stop).build()).build();
 }
 private synchronized void notice(String text){if(ending)return;message=text;if(running){try{getSystemService(NotificationManager.class).notify(NOTICE,notification());}catch(Exception ignored){}}}
 private Network network(){ConnectivityManager cm=getSystemService(ConnectivityManager.class);if(cm==null)return null;for(Network n:cm.getAllNetworks()){if(n.getNetworkHandle()!=networkHandle)continue;NetworkCapabilities cap=cm.getNetworkCapabilities(n);LinkProperties lp=cm.getLinkProperties(n);if(cap==null||lp==null||cap.hasTransport(NetworkCapabilities.TRANSPORT_VPN)||!(cap.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)||cap.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)))return null;for(LinkAddress a:lp.getLinkAddresses())if(LanDiscovery.sameSubnet(a.getAddress().getHostAddress(),ip,a.getPrefixLength()))return n;}return null;}
 private static final class Sample{final String kind;final Integer latency;Sample(String k,Integer l){kind=k;latency=l;}}
 private Sample probe(){
  Network n=network();if(n==null)return new Sample("route-lost",null);HttpURLConnection c=null;long start=SystemClock.elapsedRealtime();
  try{c=(HttpURLConnection)n.openConnection(new URL("http://"+ip+":"+port+"/jdev/cfg/api"),java.net.Proxy.NO_PROXY);c.setInstanceFollowRedirects(false);c.setConnectTimeout(2500);c.setReadTimeout(2500);c.setRequestMethod("GET");c.setRequestProperty("Accept","application/json");c.setRequestProperty("Connection","close");
   int status=c.getResponseCode();if(status==401||status==403)return new Sample("auth",null);if(status!=200)return new Sample("unverified",null);
   ByteArrayOutputStream out=new ByteArrayOutputStream();try(InputStream in=c.getInputStream()){byte[] bytes=new byte[4096];for(int count;(count=in.read(bytes))!=-1;){if(out.size()+count>65536||SystemClock.elapsedRealtime()-start>6000)return new Sample("unverified",null);out.write(bytes,0,count);}}
   JSONObject ll=new JSONObject(out.toString("UTF-8")).optJSONObject("LL");if(ll==null||!DiagnosticPolicy.isApiControl(ll.optString("control")))return new Sample("unverified",null);
   String code=ll.optString("Code",ll.optString("code"));if("401".equals(code)||"403".equals(code))return new Sample("auth",null);if(!"200".equals(code))return new Sample("unverified",null);
   Object value=ll.opt("value");String serial=value instanceof JSONObject?((JSONObject)value).optString("snr"):DiagnosticPolicy.field(String.valueOf(value),"snr");String fw=value instanceof JSONObject?((JSONObject)value).optString("version"):DiagnosticPolicy.field(String.valueOf(value),"version");
   if(!DiagnosticPolicy.identity(fw,serial))return new Sample("unverified",null);byte[] hash=MessageDigest.getInstance("SHA-256").digest(DiagnosticPolicy.serial(serial).getBytes(StandardCharsets.UTF_8));StringBuilder hex=new StringBuilder();for(byte v:hash)hex.append(String.format(Locale.ROOT,"%02x",v&255));
   if(network()==null)return new Sample("route-lost",null);return hex.toString().equals(id)?new Sample("response",(int)Math.min(60000,SystemClock.elapsedRealtime()-start)):new Sample("identity-mismatch",null);
  }catch(Exception e){return new Sample("unverified",null);}finally{if(c!=null)c.disconnect();}
 }
 private synchronized void record(String kind,Integer latency){if(store==null||ending)return;store.add(id,session,kind,latency);if("start".equals(kind))sessionOpen=true;else if("stop".equals(kind))sessionOpen=false;}
 private synchronized void splitSession(){if(ending)return;record("stop",null);session=UUID.randomUUID().toString().replace("-","");record("start",null);misses=0;}
 private void sample(Sample s){if(ending)return;if("route-lost".equals(s.kind)){finish("Lokálna sieť sa zmenila alebo odpojila. Sledovanie ukončené.");return;}record(s.kind,s.latency);previous=SystemClock.elapsedRealtime();previousWall=System.currentTimeMillis();
  if("identity-mismatch".equals(s.kind)){finish("Odpovedalo iné zariadenie; sledovanie ukončené.");return;}
  if("response".equals(s.kind)){notice(misses>=3?"Odpoveď opäť pozorovaná po "+misses+" neoverených kontrolách.":"API odpovedá · "+s.latency+" ms");misses=0;}else{misses++;notice(misses>=3?"Preverte spojenie: "+misses+" neoverených kontrol. Nie potvrdený výpadok napájania.":"Odpoveď neoverená · "+misses+" kontrol.");}}
 private void schedule(){if(!ending)executor.schedule(()->{if(ending)return;try{NotificationManager manager=getSystemService(NotificationManager.class);NotificationChannel channel=manager.getNotificationChannel(CHANNEL);if(!manager.areNotificationsEnabled()||channel==null||channel.getImportance()==NotificationManager.IMPORTANCE_NONE){finish("Notifikácie Black Box boli vypnuté; sledovanie ukončené.");return;}long now=SystemClock.elapsedRealtime();if(BackgroundPolicy.expired(started,now,hours)){finish("Čas sledovania uplynul.");return;}if(BackgroundPolicy.gap(previous,now)||BackgroundPolicy.clockChanged(previous,now,previousWall,System.currentTimeMillis()))splitSession();if(!ending)sample(probe());schedule();}catch(Exception e){finish("Lokálny záznam sa nepodarilo uložiť.");}},BackgroundPolicy.INTERVAL,TimeUnit.MILLISECONDS);}
 private synchronized void finish(String text){if(ending)return;ending=true;message=text;executor.shutdownNow();if(store!=null){if(sessionOpen){try{store.add(id,session,"stop",null);}catch(Exception ignored){}}sessionOpen=false;try{store.close();}catch(Exception ignored){}store=null;}stopForeground(STOP_FOREGROUND_REMOVE);current="";running=false;stopSelf();}
 @Override public void onDestroy(){finish("Monitorovanie ukončené.");super.onDestroy();}
 public static String list(Context c){try(Store s=new Store(c)){return s.devices().toString();}catch(Exception e){return "[]";}}
 public static String report(Context c,String id){if(id==null||!id.matches("[a-f0-9]{64}"))return "{}";try(Store s=new Store(c)){return s.report(id).toString();}catch(Exception e){return "{}";}}
 public static boolean erase(Context c){if(running)return false;try(Store s=new Store(c)){s.getWritableDatabase().delete("observations",null,null);return true;}catch(Exception e){return false;}}
 private static final class Store extends SQLiteOpenHelper{
  Store(Context c){super(c,"lox-background-watch.db",null,1);}
  @Override public void onCreate(SQLiteDatabase d){d.execSQL("CREATE TABLE observations (rowid INTEGER PRIMARY KEY, device TEXT NOT NULL, session TEXT NOT NULL, t INTEGER NOT NULL, state TEXT NOT NULL, latency INTEGER)");d.execSQL("CREATE INDEX watch_device ON observations(device,rowid)");}
  @Override public void onUpgrade(SQLiteDatabase d,int old,int next){}
  void add(String device,String session,String state,Integer latency){SQLiteDatabase d=getWritableDatabase();ContentValues v=new ContentValues();v.put("device",device);v.put("session",session);v.put("t",System.currentTimeMillis());v.put("state",state);if(latency==null)v.putNull("latency");else v.put("latency",latency);d.beginTransaction();try{d.insertOrThrow("observations",null,v);d.execSQL("DELETE FROM observations WHERE t < ?",new Object[]{System.currentTimeMillis()-30L*86400000});d.execSQL("DELETE FROM observations WHERE rowid IN (SELECT rowid FROM observations ORDER BY rowid DESC LIMIT -1 OFFSET 10000)");d.setTransactionSuccessful();}finally{d.endTransaction();}}
  JSONArray devices()throws JSONException{JSONArray a=new JSONArray();try(Cursor c=getReadableDatabase().rawQuery("SELECT device,COUNT(*),MAX(t) FROM observations WHERE t>=? GROUP BY device ORDER BY MAX(t) DESC LIMIT 50",new String[]{Long.toString(System.currentTimeMillis()-30L*86400000)})){while(c.moveToNext())a.put(new JSONObject().put("device",c.getString(0)).put("count",c.getInt(1)).put("last",c.getLong(2)));}return a;}
  JSONObject report(String device)throws JSONException{ArrayList<JSONObject> rows=new ArrayList<>();try(Cursor c=getReadableDatabase().rawQuery("SELECT session,t,state,latency FROM observations WHERE device=? AND t>=? ORDER BY rowid DESC LIMIT 5000",new String[]{device,Long.toString(System.currentTimeMillis()-30L*86400000)})){while(c.moveToNext())rows.add(new JSONObject().put("session",c.getString(0)).put("t",c.getLong(1)).put("state",c.getString(2)).put("latency",c.isNull(3)?JSONObject.NULL:c.getInt(3)));}Collections.reverse(rows);return new JSONObject().put("schema",1).put("source","manual-local-agent-export").put("origin","android-background-watch").put("device",device).put("observations",new JSONArray(rows));}
 }
}
