package sk.loxdiagnostic.app;
import android.app.Activity;
import android.net.*;
import android.content.Intent;
import android.os.Bundle;
import android.webkit.*;
import android.print.PrintManager;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

public class MainActivity extends Activity {
 private static final String PAGE="file:///android_asset/index.html";
 private static final int IMPORT=100,COMPARE=101,EXPORT=102,LOG=103,AGENT_IMPORT=104,BACKUP_IMPORT=105,WIRE_CONFIG_IMPORT=106,MAX_LOG=512*1024,MAX_FILE=15*1024*1024;
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private WebView web;
 private String pendingWireConfigTicket;
 private volatile DebugReceiver debugReceiver;
 private volatile long debugEpoch,debugSession;
 private volatile String debugState="Prijímač vypnutý.",debugAddress="";
 private volatile boolean debugActive=false;
 private synchronized void stopDebug(String reason){
  debugEpoch++;debugActive=false;DebugReceiver r=debugReceiver;if(r!=null)r.close();debugState=reason;
 }
 private synchronized void startDebug(String ip,int port,int listen){
  if(debugActive)return;
  debugSession++;debugReceiver=null;debugAddress="";
  if(!foreground||listen<1024||listen>65535||!LanDiscovery.privateIP(ip)||port<1||port>65535){debugState="Neplatný lokálny cieľ alebo port.";return;}
  final long epoch=++debugEpoch;debugReceiver=null;debugAddress="";debugActive=true;debugState="Overujem Miniserver…";
  new Thread(()->{
   DebugReceiver receiver=null;DatagramSocket socket=null;String finish="Relácia ukončená.";
   try{
    Lan l=lan();if(l==null||!LanDiscovery.sameSubnet(l.ip,ip,l.prefix)||identity(l,ip,port,2500)==null)throw new IOException("identity");
    synchronized(MainActivity.this){if(epoch!=debugEpoch||!foreground)return;}
    socket=new DatagramSocket(null);l.network.bindSocket(socket);socket.bind(new InetSocketAddress(InetAddress.getByName(l.ip),listen));socket.setSoTimeout(350);
    receiver=new DebugReceiver(socket,InetAddress.getByName(ip));
    synchronized(MainActivity.this){if(epoch!=debugEpoch||!foreground)return;debugReceiver=receiver;debugAddress=l.ip+":"+listen;debugState="Počúvam UDP. Nastavte cieľ v Configu.";}
    long end=android.os.SystemClock.elapsedRealtime()+10*60*1000L;
    while(epoch==debugEpoch&&foreground&&android.os.SystemClock.elapsedRealtime()<end&&receiver.accepted()<DebugReceiver.MAX_TOTAL){
     Lan current=lan();if(current==null||!l.network.equals(current.network)||!l.ip.equals(current.ip)){finish="Sieť sa zmenila; príjem zastavený.";break;}
     receiver.readOnce();
    }
    if(receiver.accepted()>=DebugReceiver.MAX_TOTAL)finish="Dosiahnutý limit 5000 paketov.";
   }catch(Exception e){finish="Príjem nedostupný: overte LAN, Miniserver a voľný UDP port.";}
   finally{if(receiver!=null)receiver.close();else if(socket!=null)socket.close();synchronized(MainActivity.this){if(epoch==debugEpoch){debugActive=false;debugState=finish;}}}
  },"lox-debug-receiver").start();
 }
 private synchronized String debugPoll(){
  try{JSONObject out=new JSONObject();DebugReceiver r=debugReceiver;out.put("session",debugSession);out.put("active",debugActive);out.put("status",debugState);out.put("address",debugAddress);out.put("accepted",r==null?0:r.accepted());out.put("dropped",r==null?0:r.dropped());out.put("rows",new JSONArray(r==null?Collections.emptyList():r.drain()));return out.toString();}catch(Exception e){return "{}";}
 }
 private String pendingReport;
 private volatile RemoteTarget remoteTarget;
 private volatile String remoteVersion="";
 private final java.util.concurrent.atomic.AtomicLong remoteEpoch=new java.util.concurrent.atomic.AtomicLong();
 private volatile LiveSocket liveSession;
 private volatile LiveRetry liveRetry;
 private final android.os.Handler liveHandler=new android.os.Handler(android.os.Looper.getMainLooper());
 private static final class LiveRetry{final RemoteTarget target;final Network network;final long generation,started;int used;LiveRetry(RemoteTarget t,Network n,long g){target=t;network=n;generation=g;started=android.os.SystemClock.elapsedRealtime();}}
 private boolean retryRoute(LiveRetry plan){ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);return plan!=null&&liveRetry==plan&&foreground&&remoteTarget==plan.target&&credentialGeneration==plan.generation&&cm!=null&&plan.network.equals(cm.getActiveNetwork());}
 private void cancelLiveRetry(){LiveRetry plan=liveRetry;liveRetry=null;liveHandler.removeCallbacksAndMessages(null);if(plan!=null&&liveSession==null)liveStatus("closed","Opätovné pripájanie zastavené.",false);}
 private void stopLiveSession(){cancelLiveRetry();LiveSocket s=liveSession;if(s!=null)s.stop();}
 private volatile boolean legacyExperiment=false;
 private static final class RemoteTarget {final URI origin;final Network vpn;final String serial;final java.security.PublicKey legacyKey;RemoteTarget(URI u,Network n,String s){this(u,n,s,null);}RemoteTarget(URI u,Network n,String s,java.security.PublicKey k){origin=u;vpn=n;serial=s;legacyKey=k;}}
 private final java.util.concurrent.atomic.AtomicBoolean monitoring=new java.util.concurrent.atomic.AtomicBoolean(false);
 private volatile boolean foreground=false;
 private CredentialVault credentialVault;
 private volatile SmartWatch smartWatch;
 private final android.os.Handler smartHandler=new android.os.Handler(android.os.Looper.getMainLooper());
 private static final class SmartWatch {final Network network;final String ip,device;final int port,limit,interval;final boolean keepScreen;int count;SmartWatch(Network n,String a,int p,String d,int limit,int interval,boolean keepScreen){network=n;ip=a;port=p;device=d;this.limit=limit;this.interval=interval;this.keepScreen=keepScreen;}}
 private void smartWatchState(boolean active,String message){js("window.receiveSmartWatchState&&window.receiveSmartWatchState("+active+","+JSONObject.quote(message)+")");}
 private void stopSmartWatch(String message){SmartWatch w=smartWatch;smartWatch=null;if(w!=null&&w.keepScreen)getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);smartHandler.removeCallbacksAndMessages(null);smartWatchState(false,message);}
 private void startSmartWatch(String ip,int port,String expected,int hours,boolean keepScreen){int limit=StationPolicy.limit(hours),interval=StationPolicy.interval(hours);if(BackgroundWatch.active()||limit==0||!foreground||liveSession!=null||monitoring.get()||smartWatch!=null||expected==null||!expected.matches("[a-f0-9]{64}")){smartWatchState(false,"Sledovanie vyžaduje overený lokálny cieľ a voľnú aplikáciu.");return;}Lan l=lan();if(l==null||!LanDiscovery.sameSubnet(l.ip,ip,l.prefix)||port<1||port>65535){smartWatchState(false,"Lokálna sieť neoverená.");return;}SmartWatch w=new SmartWatch(l.network,ip,port,expected,limit,interval,keepScreen);smartWatch=w;if(keepScreen)getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);smartWatchState(true,"Sledovanie v popredí · najviac "+limit+" kontrol po "+(interval/1000)+" sekundách.");pollSmartWatch(w);}
 private void pollSmartWatch(SmartWatch w){if(smartWatch!=w)return;if(!foreground||liveSession!=null||monitoring.get()||w.count>=w.limit){stopSmartWatch("Sledovanie ukončené.");return;}worker.execute(()->{if(smartWatch!=w||!foreground)return;boolean ok=false,changed=false;long latency=-1;try{Lan l=lan();if(l==null||!w.network.equals(l.network))changed=true;else{JSONObject id=identity(l,w.ip,w.port,2500);if(id!=null){if(!w.device.equals(localId(id.optString("serial"))))changed=true;else{ok=true;latency=id.optLong("latency",-1);}}}}catch(Exception ignored){}final boolean same=!changed,success=ok;final long measured=latency;runOnUiThread(()->{if(smartWatch!=w||!foreground)return;if(!same){stopSmartWatch("Sieť alebo identita sa zmenila; sledovanie zastavené.");return;}w.count++;js("window.receiveSmartWatchSample&&window.receiveSmartWatchSample("+success+","+JSONObject.quote(w.device)+","+measured+","+w.count+","+w.limit+")");if(w.count>=w.limit)stopSmartWatch(w.limit+" kontrol dokončených.");else smartHandler.postDelayed(()->pollSmartWatch(w),w.interval);});});}

 private volatile LanLogin lanLogin;
 private volatile long credentialGeneration=0;
 private static final class LanLogin {final Network network;final String ip,serial,user,pass;final int port;final long expires;LanLogin(Network n,String i,int p,String s,String u,String secret){network=n;ip=i;port=p;serial=s;user=u;pass=secret;expires=android.os.SystemClock.elapsedRealtime()+30*60*1000L;}}
 private String vaultId(RemoteTarget t){try{String scope=t==null?null:LoginPolicy.scope(t.origin,t.serial,t.vpn!=null,t.legacyKey!=null);return scope==null?null:localId(scope);}catch(Exception e){return null;}}
 private synchronized boolean saveCredentialIfCurrent(long generation,String id,String user,String pass){return generation==credentialGeneration&&credentialVault.save(id,user,pass);}
 private synchronized boolean forgetCredentials(){credentialGeneration++;lanLogin=null;return credentialVault.clear();}
 private void rememberLan(LanLogin value){lanLogin=value;new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(()->{if(lanLogin==value)lanLogin=null;},30*60*1000L);}
 private boolean tryCachedLocal(String ip,int port,int mode,int taskIndex,String sensorUuid,String cancel){LanLogin c=lanLogin;Lan l=lan();if(c==null)return false;if(l==null||!LoginPolicy.validLocal(c.expires,android.os.SystemClock.elapsedRealtime(),c.network.equals(l.network),c.ip.equals(ip)&&c.port==port,true)){lanLogin=null;return false;}runLocalLogin(ip,port,mode,taskIndex,sensorUuid,cancel,c.user,c.pass,true,c);return true;}
 private void credentialNotice(String message){js("window.receiveCredentialNotice&&window.receiveCredentialNotice("+JSONObject.quote(message)+")");}
 private void runLocalLogin(String ip,int port,int mode,int taskIndex,String sensorUuid,String cancel,String u,String p,boolean remember,LanLogin cached){
  final long generation=credentialGeneration;
  if(mode==2&&(!foreground||!monitoring.compareAndSet(false,true))){js(cancel);return;}
  worker.execute(()->{try{
   Lan l=lan();if(!foreground||l==null||generation!=credentialGeneration)throw new IOException();
   JSONObject id=identity(l,ip,port,2500);if(id==null)throw new IOException();String serial=id.optString("serial");
   if(cached!=null&&!LoginPolicy.validLocal(cached.expires,android.os.SystemClock.elapsedRealtime(),l.network.equals(cached.network),cached.ip.equals(ip)&&cached.port==port,serial.equals(cached.serial))){lanLogin=null;throw new IOException();}
   Credentials c=new Credentials(u,p);c.boundNetwork=l.network;c.boundIp=ip;c.boundPort=port;c.boundSerial=serial;c.generation=generation;
   if(mode==2)monitorLocal(ip,port,c);else if(mode==4)readSensorLocal(ip,port,sensorUuid,c);else if(mode==3)readTask(ip,port,taskIndex,c);else if(mode==1)readSystemLog(ip,port,c);else inspectLocal(ip,port,c);
   if(c.rejected||c.invalidBinding){lanLogin=null;credentialNotice("Prístup alebo identita sa zmenili. Zadajte nové prihlasovacie údaje.");}else if(remember&&c.accepted&&generation==credentialGeneration&&foreground){rememberLan(new LanLogin(l.network,ip,port,serial,u,p));credentialNotice("Lokálne prihlásenie zapamätané na 30 minút v pamäti aplikácie.");}
  }catch(Exception e){if(cached!=null)lanLogin=null;if(mode==2)monitoring.set(false);js(cancel);credentialNotice("Sieť alebo identitu sa nepodarilo overiť. Prihláste sa znova.");}});
 }
 private void remoteLogin(RemoteTarget target,String u,String p,boolean remember,boolean reused){final long generation=credentialGeneration;worker.execute(()->{if(!foreground||remoteTarget!=target||generation!=credentialGeneration){js("window.remoteCancelled()");return;}Credentials c=new Credentials(u,p);remoteScan(target,c);String key=vaultId(target);if(generation!=credentialGeneration)return;if(c.rejected){if(reused)credentialVault.remove(key);credentialNotice("Prístup odmietnutý. Zadajte nové prihlasovacie údaje.");}else if(remember&&c.accepted&&remoteTarget==target&&key!=null){credentialNotice(saveCredentialIfCurrent(generation,key,u,p)?"HTTPS prihlásenie uložené v Android Keystore.":"Prihlásenie sa nepodarilo bezpečne uložiť.");}});}

 private static final class Credentials {final String user,pass;boolean rejected,attempted,accepted,unsupportedChallenge,invalidBinding;Network boundNetwork;String boundIp,boundSerial;int boundPort;long generation;Credentials(String u,String p){user=u;pass=p;}}
 @Override public void onCreate(Bundle state){
  super.onCreate(state);credentialVault=new CredentialVault(this);web=new WebView(this);web.setBackgroundColor(0xff0d141c);
  web.setFocusable(true);web.setFocusableInTouchMode(true);
  if(android.os.Build.VERSION.SDK_INT>=28)web.getSettings().setSafeBrowsingEnabled(true);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setBlockNetworkLoads(true);s.setDomStorageEnabled(false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return !PAGE.equals(r.getUrl().toString());}
   @Override public boolean shouldOverrideUrlLoading(WebView w,String url){return !PAGE.equals(url);}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){if(PAGE.equals(r.getUrl().toString()))return null;return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));}
  });
  web.setWebChromeClient(new WebChromeClient());
  web.addJavascriptInterface(new Bridge(),"NativeDiagnostic");
  android.widget.FrameLayout root=new android.widget.FrameLayout(this);root.setBackgroundColor(0xff0d141c);
  root.addView(web,new android.widget.FrameLayout.LayoutParams(-1,-1));
  getWindow().setSoftInputMode(android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
  if(android.os.Build.VERSION.SDK_INT>=30){
   getWindow().setDecorFitsSystemWindows(false);
   getWindow().setNavigationBarColor(0xff08131c);getWindow().setStatusBarColor(0xff08131c);
   getWindow().setNavigationBarContrastEnforced(false);
   android.view.WindowInsetsController bars=getWindow().getInsetsController();
   if(bars!=null)bars.setSystemBarsAppearance(0,android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
   root.setOnApplyWindowInsetsListener((v,insets)->{
    android.graphics.Insets a=insets.getInsets(android.view.WindowInsets.Type.systemBars()|android.view.WindowInsets.Type.displayCutout()|android.view.WindowInsets.Type.ime());
    v.setPadding(a.left,a.top,a.right,a.bottom);return android.view.WindowInsets.CONSUMED;
   });
  }else{getWindow().setStatusBarColor(0xff0d141c);getWindow().setNavigationBarColor(0xff0d141c);}
  setContentView(root);root.requestApplyInsets();web.loadUrl(PAGE);
 }
 private void js(String code){runOnUiThread(()->{if(!isFinishing()&&web!=null)web.evaluateJavascript(code,null);});}
 private void error(String msg){js("window.receiveError("+JSONObject.quote(msg)+")");}
 private void result(boolean ok,String msg){js("window.receiveProbe("+ok+","+JSONObject.quote(msg)+")");}
 private static byte[] readBytes(InputStream in,int max)throws IOException{try(InputStream input=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[8192];int n;long start=System.nanoTime();while((n=input.read(b))!=-1){if(out.size()+n>max||System.nanoTime()-start>20000000000L)throw new DiagnosticBody.TooLarge();out.write(b,0,n);}return out.toByteArray();}}
 private static String read(InputStream in,int max)throws IOException{return new String(readBytes(in,max),StandardCharsets.UTF_8);}
 private static String readStatusXml(InputStream in,int max)throws IOException{return DiagnosticBody.xml(readBytes(in,max));}
 private JSONObject localEnvelope(String raw){try{JSONObject ll=new JSONObject(raw).optJSONObject("LL");if(ll!=null)return ll;}catch(Exception ignored){}return serviceXmlEnvelope(raw);}
 private JSONObject serviceXmlEnvelope(String raw){
  if(raw==null||!raw.trim().startsWith("<")||(raw.toLowerCase(java.util.Locale.ROOT).contains("<!doctype")||raw.toLowerCase(java.util.Locale.ROOT).contains("<!entity")))return null;
  try{
   org.xmlpull.v1.XmlPullParser parser=android.util.Xml.newPullParser();parser.setFeature(org.xmlpull.v1.XmlPullParser.FEATURE_PROCESS_DOCDECL,false);parser.setInput(new java.io.StringReader(raw));
   JSONObject result=null;boolean root=false;
   for(int event=parser.getEventType();event!=org.xmlpull.v1.XmlPullParser.END_DOCUMENT;event=parser.next()){
    if(event==org.xmlpull.v1.XmlPullParser.START_TAG){if(root||parser.getDepth()!=1||!"LL".equals(parser.getName()))return null;root=true;result=new JSONObject();for(String key:new String[]{"control","value","Code","code"}){String v=parser.getAttributeValue(null,key);if(v!=null)result.put(key,v);}}
   }
   return result!=null&&result.has("control")&&(result.has("Code")||result.has("code"))?result:null;
  }catch(Exception e){return null;}
 }
 private final java.util.concurrent.atomic.AtomicBoolean serviceReading=new java.util.concurrent.atomic.AtomicBoolean(false);
 private void serviceResult(String group,JSONArray rows,String note){js("window.receiveServiceRC&&window.receiveServiceRC("+JSONObject.quote(group)+","+rows.toString()+","+JSONObject.quote(note)+")");}
 private void readService(String ip,int port,String group,int start,String expected,String directory,String period){
  if(!serviceReading.compareAndSet(false,true)){serviceResult(group,new JSONArray(),"Iné servisné čítanie prebieha.");return;}
  worker.execute(()->{
   JSONArray rows=new JSONArray();String note="Dokončené. Stav HTTP 200 sám nepotvrdzuje význam dát.";
   try{
    if(!foreground||liveSession!=null||monitoring.get()||expected==null||!expected.matches("[a-f0-9]{64}"))throw new IOException();
    List<String> paths=ServicePolicy.paths(group,start,directory,period);Lan initial=lan();if(paths.isEmpty()||initial==null||!LanDiscovery.sameSubnet(initial.ip,ip,initial.prefix))throw new IOException();
    JSONObject first=identity(initial,ip,port,2000);if(first==null||!expected.equals(localId(first.optString("serial"))))throw new IOException();
    String serial=first.optString("serial");long gen=credentialGeneration;Credentials c=null;LanLogin cached=lanLogin;
    if(cached!=null&&LoginPolicy.validLocal(cached.expires,android.os.SystemClock.elapsedRealtime(),initial.network.equals(cached.network),cached.ip.equals(ip)&&cached.port==port,serial.equals(cached.serial))){c=new Credentials(cached.user,cached.pass);c.boundNetwork=initial.network;c.boundIp=ip;c.boundPort=port;c.boundSerial=serial;c.generation=gen;}
    for(String path:paths){
     Lan current=lan();if(!foreground||liveSession!=null||monitoring.get()||current==null||!initial.network.equals(current.network)||credentialGeneration!=gen)throw new IOException();
     JSONObject id=identity(current,ip,port,2000);if(id==null||!serial.equals(id.optString("serial")))throw new IOException();
     JSONObject row=new JSONObject();row.put("path",path);String status="unverified",body="",enumDocument="";
     try{
      JSONObject response=http(current,ip,port,path,2500,128*1024,c);int code=response.optInt("http");row.put("http",code);
      if(code==401||code==403)status="auth";else if(code==404)status="unsupported";else if(code>=500)status="service-error";else if(code==200){
       String raw=response.optString("body");JSONObject ll=null;try{ll=new JSONObject(raw).optJSONObject("LL");}catch(Exception ignored){}if(ll==null)ll=serviceXmlEnvelope(raw);
       if(ll!=null){String state=DiagnosticPolicy.classify(code,ll.optString("Code",ll.optString("code")));String actual=ll.optString("control").replaceFirst("^/","").replaceFirst("^jdev/","dev/"),wanted=path.substring(1).replaceFirst("^jdev/","dev/");status="ok".equals(state)&&!wanted.equals(actual)?"unverified":state;if("ok".equals(status)){body=ll.optString("value");if(path.equals("/dev/sps/enumin")||path.equals("/dev/sps/enumdev")||path.equals("/dev/sps/enumout"))enumDocument=raw;}}
       else if(ServicePolicy.document(path)&&!raw.trim().isEmpty()&&!raw.toLowerCase(java.util.Locale.ROOT).contains("<!doctype")){status="raw";body=raw;}
      }
     }catch(Exception e){status="unverified";}
     row.put("status",status);if(!body.isEmpty()){row.put("truncated",body.length()>12000);row.put("value",body.substring(0,Math.min(body.length(),12000)));if(ServicePolicy.document(path))row.put("document",body);}if(!enumDocument.isEmpty())row.put("document",enumDocument);rows.put(row);
     if("auth".equals(status)||c!=null&&(c.rejected||c.invalidBinding)){note="Chránený prístup. Použite lokálne prihlásenie v Pripojení; ďalšie požiadavky zastavené.";if(c!=null&&(c.rejected||c.invalidBinding))lanLogin=null;break;}
    }
    Lan finalLan=lan();JSONObject last=finalLan==null||!initial.network.equals(finalLan.network)?null:identity(finalLan,ip,port,2000);if(!foreground||liveSession!=null||monitoring.get()||credentialGeneration!=gen||last==null||!serial.equals(last.optString("serial")))throw new IOException();
   }catch(Exception e){rows=new JSONArray();note="Sieť, identita alebo relácia sa nedajú overiť. Výsledok nezobrazený.";}
   finally{serviceReading.set(false);serviceResult(group,rows,note);}
  });
 }
 private void sensorBatchResult(String ticket,JSONArray rows,String note){js("window.receiveRC13Batch&&window.receiveRC13Batch("+JSONObject.quote(ticket)+","+rows.toString()+","+JSONObject.quote(note)+")");}
 private void readSensorBatch(String ip,int port,String expected,String ticket,String rawIds){
  if(!serviceReading.compareAndSet(false,true)){sensorBatchResult(ticket,new JSONArray(),"Iné servisné čítanie prebieha.");return;}
  worker.execute(()->{
   JSONArray rows=new JSONArray();String note="Čítanie dokončené. Čas odpovede API nie je čas fyzického merania.";
   try{
    if(!foreground||liveSession!=null||monitoring.get()||expected==null||!expected.matches("[a-f0-9]{64}")||rawIds==null||rawIds.length()>1500)throw new IOException();
    JSONArray input=new JSONArray(rawIds);if(input.length()<1||input.length()>12)throw new IOException();LinkedHashSet<String> ids=new LinkedHashSet<>();
    for(int i=0;i<input.length();i++){String id=input.getString(i);if(!DiagnosticPolicy.sensorId(id)||!ids.add(id.toLowerCase(Locale.ROOT)))throw new IOException();}
    Lan initial=lan();if(initial==null||!LanDiscovery.sameSubnet(initial.ip,ip,initial.prefix))throw new IOException();JSONObject first=identity(initial,ip,port,2000);if(first==null||!expected.equals(localId(first.optString("serial"))))throw new IOException();
    String serial=first.optString("serial");long gen=credentialGeneration;Credentials c=null;LanLogin cached=lanLogin;
    if(cached!=null&&LoginPolicy.validLocal(cached.expires,android.os.SystemClock.elapsedRealtime(),initial.network.equals(cached.network),cached.ip.equals(ip)&&cached.port==port,serial.equals(cached.serial))){c=new Credentials(cached.user,cached.pass);c.boundNetwork=initial.network;c.boundIp=ip;c.boundPort=port;c.boundSerial=serial;c.generation=gen;}
    JSONObject config=http(initial,ip,port,"/data/LoxAPP3.json",4000,MAX_FILE,c);
    if(config.optInt("http")!=200||c!=null&&(c.rejected||c.invalidBinding)){if(c!=null&&(c.rejected||c.invalidBinding))lanLogin=null;note="Projekt nie je dostupný. Prihláste sa v Pripojení a povoľte dočasné zapamätanie na 30 minút.";sensorBatchResult(ticket,rows,note);return;}
    JSONObject controls=new JSONObject(config.optString("body")).optJSONObject("controls");if(controls==null)throw new IOException();
    Map<String,JSONObject> permitted=new HashMap<>();Set<String> duplicate=new HashSet<>(),seenIds=new HashSet<>();Iterator<String> keys=controls.keys();while(keys.hasNext()){String k=keys.next(),lower=k.toLowerCase(Locale.ROOT);if(!ids.contains(lower))continue;if(!seenIds.add(lower))duplicate.add(lower);JSONObject x=controls.optJSONObject(k);if(x==null||!k.equalsIgnoreCase(x.optString("uuidAction"))||!Arrays.asList("InfoOnlyAnalog","InfoOnlyDigital").contains(x.optString("type")))continue;if(permitted.put(lower,x)!=null)duplicate.add(lower);}
    for(String id:ids){
     Lan current=lan();if(!foreground||current==null||!initial.network.equals(current.network)||credentialGeneration!=gen||liveSession!=null||monitoring.get())throw new IOException();JSONObject verified=identity(current,ip,port,2000);if(verified==null||!serial.equals(verified.optString("serial")))throw new IOException();
     JSONObject row=new JSONObject();row.put("id",id);String state="unverified";
     if(permitted.containsKey(id)&&!duplicate.contains(id)){try{JSONObject r=http(current,ip,port,"/jdev/sps/io/"+id+"/state",2500,65536,c);int status=r.optInt("http");JSONObject ll=status==200?localEnvelope(r.optString("body")):null;state=DiagnosticPolicy.classify(status,ll==null?"":ll.optString("Code",ll.optString("code")));if("ok".equals(state)){String actual=ll.optString("control").replaceFirst("^/","").replaceFirst("^jdev/","dev/"),wanted="dev/sps/io/"+id;Object v=ll.opt("value");if((!actual.equalsIgnoreCase(wanted)&&!actual.equalsIgnoreCase(wanted+"/state"))||!(v instanceof String||v instanceof Number||v instanceof Boolean)||String.valueOf(v).trim().isEmpty()||String.valueOf(v).length()>160)state="unverified";else row.put("value",String.valueOf(v));}}catch(Exception e){state="unverified";}}
     row.put("status",state);row.put("timestamp",System.currentTimeMillis());rows.put(row);
     if("auth".equals(state)||c!=null&&(c.rejected||c.invalidBinding)){if(c!=null&&(c.rejected||c.invalidBinding))lanLogin=null;note="Prístup odmietnutý; ďalšie čítania zastavené.";break;}Thread.sleep(250);
    }
    Lan finalLan=lan();JSONObject last=finalLan==null||!initial.network.equals(finalLan.network)?null:identity(finalLan,ip,port,2000);if(!foreground||credentialGeneration!=gen||last==null||!serial.equals(last.optString("serial")))throw new IOException();
   }catch(Exception e){rows=new JSONArray();note="Čítanie sa nepodarilo bezpečne dokončiť. Overte sieť, identitu a oprávnenia.";}
   finally{serviceReading.set(false);}
   sensorBatchResult(ticket,rows,note);
  });
 }
 private class Bridge {
  @JavascriptInterface public String readWireBaseline(){return getSharedPreferences("wire_service_baseline",MODE_PRIVATE).getString("summary","");}
  @JavascriptInterface public boolean clearWireBaseline(){return getSharedPreferences("wire_service_baseline",MODE_PRIVATE).edit().remove("summary").commit();}
  @JavascriptInterface public boolean saveWireBaseline(String raw){
   if(raw==null||raw.length()>1800)return false;try{JSONObject in=new JSONObject(raw),out=new JSONObject();if(in.optInt("schema")!=1||!in.optString("device").matches("[a-f0-9]{64}"))return false;
   out.put("schema",1);out.put("device",in.optString("device"));long captured=in.getLong("captured");if(captured<=0)return false;out.put("captured",captured);
   for(String k:new String[]{"first","anchor"}){String v=in.getString(k);if(!v.matches("[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2}(?:[.][0-9]{3})?"))return false;out.put(k,v);}
   for(String k:new String[]{"total","assigned","inputs","backward","overflow"}){Object v=in.get(k);if(!(v instanceof Number))return false;double n=((Number)v).doubleValue();if(!Double.isFinite(n)||n<0||n>200000||n!=Math.floor(n))return false;out.put(k,(int)n);}
   if(out.getInt("assigned")>out.getInt("total")||out.getInt("inputs")>out.getInt("assigned")||out.getInt("inputs")>200)return false;
   return getSharedPreferences("wire_service_baseline",MODE_PRIVATE).edit().putString("summary",out.toString()).commit();
   }catch(Exception e){return false;}
  }
  @JavascriptInterface public void readSensorBatchRC13(String ip,int port,String expected,String ticket,String ids){if(ticket==null||!ticket.matches("[0-9]{1,20}"))return;runOnUiThread(()->readSensorBatch(ip,port,expected,ticket,ids));}
  @JavascriptInterface public void readServiceRC(String ip,int port,String group,int start,String expected,String directory,String period){if(ServicePolicy.paths(group,start,directory,period).isEmpty()){serviceResult(group,new JSONArray(),"Neplatný parameter servisného čítania.");return;}runOnUiThread(()->readService(ip,port,group,start,expected,directory,period));}
  @JavascriptInterface public void saveServiceDocument(String document){if(document!=null&&document.length()<=131072)saveDocument(document,"text/plain","loxone-service-response.txt");}
  @JavascriptInterface public void startDebugReceiver(String ip,int port,int listen){runOnUiThread(()->startDebug(ip,port,listen));}
  @JavascriptInterface public void stopDebugReceiver(){runOnUiThread(()->stopDebug("Príjem zastavený."));}
  @JavascriptInterface public String pollDebugReceiver(){return debugPoll();}
  @JavascriptInterface public String takeLogChunk(String ticket,int offset){return logTransfer.take(ticket,offset,android.os.SystemClock.elapsedRealtime());}
  @JavascriptInterface public void discardLogTransfer(String ticket){logTransfer.discard(ticket);}
  @JavascriptInterface public void pickFile(String kind){runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("*/*");i.addCategory(Intent.CATEGORY_OPENABLE);try{startActivityForResult(i,"compare".equals(kind)?COMPARE:"log".equals(kind)?LOG:IMPORT);}catch(Exception e){error("Výber súboru nie je dostupný. Vložte JSON text.");}});}
  @JavascriptInterface public void pickDiagnosticImport(String kind){if(!"agent".equals(kind)&&!"backup".equals(kind))return;runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);try{startActivityForResult(i,"agent".equals(kind)?AGENT_IMPORT:BACKUP_IMPORT);}catch(Exception e){error("Výber súboru nie je dostupný. Použite vloženie textu.");}});}
  @JavascriptInterface public void pickWireConfig(String ticket){
   if(ticket==null||!ticket.matches("[0-9]{1,16}"))return;
   runOnUiThread(()->{
    if(pendingWireConfigTicket!=null)return;
    pendingWireConfigTicket=ticket;
    Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("*/*");i.addCategory(Intent.CATEGORY_OPENABLE);
    try{startActivityForResult(i,WIRE_CONFIG_IMPORT);}catch(Exception e){pendingWireConfigTicket=null;wireConfigResult(ticket,null);}
   });
  }
  @JavascriptInterface public String sealLocalBackup(String raw,String password){try{return BackupCrypto.seal(raw,password);}catch(Exception e){return null;}}
  @JavascriptInterface public String openLocalBackup(String envelope,String password){try{return BackupCrypto.open(envelope,password);}catch(Exception e){return null;}}
  @JavascriptInterface public void saveEncryptedBackup(String envelope){if(envelope==null||envelope.length()>5*1024*1024)return;saveDocument(envelope,"application/json","lox-local-backup-encrypted.json");}
  @JavascriptInterface public void saveCsv(String csv){saveDocument(csv,"text/csv","lox-diagnostic-report.csv");}
  @JavascriptInterface public void saveReport(String report){saveDocument(report,"application/json","lox-diagnostic-report.json");}
  private void saveDocument(String report,String mime,String filename){runOnUiThread(()->{if(report==null||report.length()>MAX_FILE){error("Report je príliš veľký.");return;}pendingReport=report;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.setType(mime);i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_TITLE,filename);try{startActivityForResult(i,EXPORT);}catch(Exception e){pendingReport=null;error("Export súboru nie je dostupný.");}});}
  @JavascriptInterface public void printReport(){runOnUiThread(()->{try{PrintManager pm=(PrintManager)getSystemService(PRINT_SERVICE);pm.print("Loxone Diagnostic",web.createPrintDocumentAdapter("Loxone Diagnostic"),null);}catch(Exception e){error("Tlač nie je dostupná.");}});}
  @JavascriptInterface public String uiPreference(String key){if(!Arrays.asList("language","theme","diagnostic-mode").contains(key))return "";return getSharedPreferences("ui_settings",MODE_PRIVATE).getString(key,"language".equals(key)?Locale.getDefault().getLanguage():"diagnostic-mode".equals(key)?"owner":"dark");}
  @JavascriptInterface public void setUiPreference(String key,String value){boolean ok="language".equals(key)&&Arrays.asList("sk","cs","en","de").contains(value)||"theme".equals(key)&&Arrays.asList("dark","light").contains(value)||"diagnostic-mode".equals(key)&&Arrays.asList("owner","tech").contains(value);if(ok)getSharedPreferences("ui_settings",MODE_PRIVATE).edit().putString(key,value).apply();}
  @JavascriptInterface public boolean historyEnabled(){return getSharedPreferences("diagnostic_history",MODE_PRIVATE).getBoolean("enabled",true);}
  @JavascriptInterface public void setHistoryEnabled(boolean enabled){getSharedPreferences("diagnostic_history",MODE_PRIVATE).edit().putBoolean("enabled",enabled).apply();}
  @JavascriptInterface public String readHistory(){return getSharedPreferences("diagnostic_history",MODE_PRIVATE).getString("scans","[]");}
  @JavascriptInterface public boolean writeHistory(String value){
   if(value==null||value.length()>600000)return false;
   try{JSONArray a=new JSONArray(value);if(a.length()>40)return false;return getSharedPreferences("diagnostic_history",MODE_PRIVATE).edit().putString("scans",value).commit();}catch(JSONException e){return false;}
  }
  @JavascriptInterface public void resolveRemote(String mode,String address,int port){if(liveSession!=null){remoteResult("blocked","Najskôr ukončite WSS reláciu.",false,new JSONArray());return;}long epoch=remoteEpoch.incrementAndGet();worker.execute(()->resolveRemoteTarget(mode,address,port,epoch));}
  @JavascriptInterface public void startLive(){runOnUiThread(()->promptLive());}
  @JavascriptInterface public void startLiveRetry(boolean enabled){runOnUiThread(()->promptLive(enabled));}
  @JavascriptInterface public void stopLive(){runOnUiThread(()->stopLiveSession());}
  @JavascriptInterface public void loginRemote(){runOnUiThread(()->promptRemote());}
  @JavascriptInterface public void clearRemoteTarget(){remoteEpoch.incrementAndGet();remoteTarget=null;remoteVersion="";runOnUiThread(()->stopLiveSession());}
  @JavascriptInterface public void allowLegacyExperiment(boolean enabled){legacyExperiment=enabled;clearRemoteTarget();}
  @JavascriptInterface public void forgetLegacyPairings(){worker.execute(()->{legacyExperiment=false;remoteTarget=null;boolean ok=getSharedPreferences("legacy_pairing",MODE_PRIVATE).edit().clear().commit();pairFeedback(ok,ok?"Všetky lokálne párovania odstránené.":"Párovania sa nepodarilo odstrániť.");});}
  @JavascriptInterface public void pairLegacy(String ip,int port){worker.execute(()->pairLegacyLocal(ip,port));}
  @JavascriptInterface public String readEnergyPresets(){return getSharedPreferences("diagnostic_energy_presets",MODE_PRIVATE).getString("presets","[]");}
  @JavascriptInterface public boolean writeEnergyPresets(String raw){
   if(raw==null||raw.length()>50000)return false;
   try{JSONArray a=new JSONArray(raw);if(a.length()>20)return false;JSONArray clean=new JSONArray();java.util.HashSet<String> ids=new java.util.HashSet<>();
    for(int i=0;i<a.length();i++){JSONObject p=a.getJSONObject(i),m=p.getJSONObject("map"),out=new JSONObject();String id=p.getString("device");if(!id.matches("[a-f0-9]{64}")||!ids.add(id)||m.length()<1||m.length()>7)return false;java.util.HashSet<String> uuids=new java.util.HashSet<>();java.util.Iterator<String> it=m.keys();
     while(it.hasNext()){String k=it.next();if(!Arrays.asList("pv","load","grid","battery","soc","dailyPv","dailyLoad").contains(k))return false;JSONObject v=m.getJSONObject(k);String uuid=v.getString("uuid"),unit=v.getString("unit");int sign=v.getInt("sign");boolean unitOk="soc".equals(k)?"%".equals(unit):k.startsWith("daily")?"kWh".equals(unit):("W".equals(unit)||"kW".equals(unit));if(!uuid.matches("[a-fA-F0-9-]{16,64}")||!uuids.add(uuid)||!unitOk||(sign!=1&&sign!=-1))return false;JSONObject item=new JSONObject();item.put("uuid",uuid);item.put("unit",unit);item.put("sign",sign);out.put(k,item);}
     JSONObject row=new JSONObject();row.put("device",id);row.put("map",out);clean.put(row);}
    return getSharedPreferences("diagnostic_energy_presets",MODE_PRIVATE).edit().putString("presets",clean.toString()).commit();
   }catch(JSONException e){return false;}
  }
  private String categoryPref(String k){switch(k){case "history":return "diagnostic_history";case "energy":return "diagnostic_energy_archive";case "presets":return "diagnostic_energy_presets";case "channels":return "diagnostic_channel_presets";case "smart-events":return "diagnostic_smart_events";case "sd":return "diagnostic_sd_archive";case "jobs":return "diagnostic_service_jobs";case "profiles":return "diagnostic_profiles";default:return null;}}
  private String categoryKey(String k){switch(k){case "history":return "scans";case "energy":return "readings";case "presets":return "presets";case "channels":return "rows";case "smart-events":return "events";case "sd":return "observations";case "jobs":return "jobs";case "profiles":return "profiles";default:return null;}}
  @JavascriptInterface public String localStorageCounts(){JSONObject out=new JSONObject();for(String k:Arrays.asList("history","energy","presets","channels","sd","jobs","profiles","smart-events")){try{out.put(k,new JSONArray(getSharedPreferences(categoryPref(k),MODE_PRIVATE).getString(categoryKey(k),"[]")).length());}catch(Exception ignored){}}return out.toString();}
  @JavascriptInterface public synchronized String restoreEmptyCategory(String k,String raw){try{if(raw==null||raw.length()>180000)return "invalid";String pref=categoryPref(k),key=categoryKey(k);if(pref==null||key==null)return "invalid";JSONArray rows=new JSONArray(raw),existing=new JSONArray(getSharedPreferences(pref,MODE_PRIVATE).getString(key,"[]"));boolean idle=foreground&&liveSession==null&&liveRetry==null&&smartWatch==null&&!monitoring.get();if(!RestorePolicy.allowed(k,existing.length(),rows.length(),idle))return existing.length()>0?"occupied":"blocked";boolean ok=false;switch(k){case "profiles":ok=writeProfiles(raw);break;case "presets":ok=writeEnergyPresets(raw);break;case "channels":ok=writeChannelPresets(raw);break;case "sd":ok=writeSdArchive(raw);break;case "jobs":for(int i=0;i<rows.length();i++){JSONObject row=rows.getJSONObject(i);row.put("device","");row.put("before","");row.put("after","");}ok=writeServiceJobs(rows.toString());break;default:return "blocked";}return ok?"restored":"invalid";}catch(Exception e){return "invalid";}}
  @JavascriptInterface public boolean eraseLocalCategory(String k){String p=categoryPref(k),key=categoryKey(k);if(p==null||key==null||liveSession!=null||liveRetry!=null||smartWatch!=null||monitoring.get())return false;return getSharedPreferences(p,MODE_PRIVATE).edit().remove(key).commit();}
  @JavascriptInterface public String readWorkspace(){return getSharedPreferences("ui_settings",MODE_PRIVATE).getString("workspace","{}");}
  @JavascriptInterface public boolean writeWorkspace(String raw){if(raw==null||raw.length()>3000)return false;try{JSONObject x=new JSONObject(raw),out=new JSONObject();for(String k:Arrays.asList("favorites","recent")){JSONArray a=x.getJSONArray(k);int max="favorites".equals(k)?9:5;if(a.length()>max||("favorites".equals(k)&&a.length()==0))return false;JSONArray clean=new JSONArray();java.util.HashSet<String> seen=new java.util.HashSet<>();for(int i=0;i<a.length();i++){String v=a.getString(i);if(!Arrays.asList("sensors","communication","energy","triage","sd","history","monitor","audit","report","inventory","profiles","remote","tasks","compare","connection","service23").contains(v)||!seen.add(v))return false;clean.put(v);}out.put(k,clean);}return getSharedPreferences("ui_settings",MODE_PRIVATE).edit().putString("workspace",out.toString()).commit();}catch(JSONException e){return false;}}
  @JavascriptInterface public String readSdArchive(){return getSharedPreferences("diagnostic_sd_archive",MODE_PRIVATE).getString("observations","[]");}
  @JavascriptInterface public boolean writeSdArchive(String raw){
   if(raw==null||raw.length()>50000)return false;
   try{JSONArray a=new JSONArray(raw);if(a.length()>120)return false;JSONArray clean=new JSONArray();long now=System.currentTimeMillis();
    for(int i=0;i<a.length();i++){JSONObject p=a.getJSONObject(i);String site=p.getString("site").trim();long t=p.getLong("t");double usage=p.getDouble("usage");int flags=p.getInt("flags");
     if(site.isEmpty()||site.length()>80||t<0||t>now+60000||!Double.isFinite(usage)||usage<0||usage>100||flags<0||flags>4)return false;
     JSONObject j=new JSONObject();j.put("site",site);j.put("t",t);j.put("usage",usage);j.put("flags",flags);clean.put(j);}
    return getSharedPreferences("diagnostic_sd_archive",MODE_PRIVATE).edit().putString("observations",clean.toString()).commit();
   }catch(JSONException e){return false;}
  }
  @JavascriptInterface public String readEnergyArchive(){return getSharedPreferences("diagnostic_energy_archive",MODE_PRIVATE).getString("readings","[]");}
  @JavascriptInterface public boolean writeEnergyArchive(String raw){
   if(raw==null||raw.length()>65000)return false;
   try{JSONArray a=new JSONArray(raw);if(a.length()>180)return false;JSONArray clean=new JSONArray();long now=System.currentTimeMillis();
    for(int i=0;i<a.length();i++){JSONObject p=a.getJSONObject(i);String id=p.getString("device"),role=p.getString("role"),uuid=p.getString("uuid");int sign=p.getInt("sign");long t=p.getLong("t");double v=p.getDouble("v");
     if(!id.matches("[a-f0-9]{64}")||!("dailyPv".equals(role)||"dailyLoad".equals(role))||!uuid.matches("[a-fA-F0-9-]{16,64}")||(sign!=1&&sign!=-1)||t<0||t>now+60000||!Double.isFinite(v)||v<0||v>1e12)return false;
     JSONObject j=new JSONObject();j.put("device",id);j.put("role",role);j.put("uuid",uuid);j.put("sign",sign);j.put("t",t);j.put("v",v);clean.put(j);}
    return getSharedPreferences("diagnostic_energy_archive",MODE_PRIVATE).edit().putString("readings",clean.toString()).commit();
   }catch(JSONException e){return false;}
  }
  @JavascriptInterface public int savedLoginCount(){return credentialVault.count();}
  @JavascriptInterface public boolean forgetSavedLogins(){return forgetCredentials();}
  @JavascriptInterface public String readServiceJobs(){return getSharedPreferences("diagnostic_service_jobs",MODE_PRIVATE).getString("jobs","[]");}
  @JavascriptInterface public boolean writeServiceJobs(String raw){
   if(raw==null||raw.length()>180000)return false;
   try{JSONArray a=new JSONArray(raw);if(a.length()>30)return false;JSONArray clean=new JSONArray();long now=System.currentTimeMillis();java.util.HashSet<String> ids=new java.util.HashSet<>();
    for(int i=0;i<a.length();i++){JSONObject p=a.getJSONObject(i);String ref=p.optString("reference","").trim(),name=p.optString("installation","").trim(),device=p.optString("device",""),before=p.optString("before",""),after=p.optString("after",""),findings=p.optString("findings",""),status=p.optString("status","open");long stamp=p.optLong("timestamp",-1);
     if(ref.isEmpty()||ref.length()>80||name.isEmpty()||name.length()>120||stamp<0||stamp>now+60000||findings.length()>1000||!Arrays.asList("open","working","closed").contains(status)||(!device.isEmpty()&&!device.matches("[a-f0-9]{64}")))return false;
     JSONArray key=new JSONArray();key.put(ref);key.put(name);key.put(device);if(!ids.add(key.toString()))return false;
     if(device.isEmpty()&&(!before.isEmpty()||!after.isEmpty()))return false;
     long bt=-1,at=-1;try{if(!before.isEmpty())bt=java.time.Instant.parse(before).toEpochMilli();if(!after.isEmpty())at=java.time.Instant.parse(after).toEpochMilli();}catch(Exception e){return false;}if(bt>now+60000||at>now+60000||(!after.isEmpty()&&(before.isEmpty()||at<=bt))||before.length()>40||after.length()>40)return false;
     JSONArray checklist=p.optJSONArray("checklist"),out=new JSONArray();java.util.HashSet<String> seen=new java.util.HashSet<>();if(checklist!=null){if(checklist.length()>7)return false;for(int z=0;z<checklist.length();z++){JSONObject item=checklist.getJSONObject(z);String id=item.getString("id"),state=item.getString("state");if(!Arrays.asList("backup","identity","network","logs","storage","comparison","handover").contains(id)||!Arrays.asList("pending","done","na").contains(state)||!seen.add(id))return false;JSONObject q=new JSONObject();q.put("id",id);q.put("state",state);out.put(q);}}
     JSONObject j=new JSONObject();j.put("reference",ref);j.put("installation",name);j.put("timestamp",stamp);j.put("status",status);j.put("device",device);j.put("before",before);j.put("after",after);j.put("findings",findings);j.put("checklist",out);clean.put(j);}
    return getSharedPreferences("diagnostic_service_jobs",MODE_PRIVATE).edit().putString("jobs",clean.toString()).commit();
   }catch(JSONException e){return false;}
  }
  @JavascriptInterface public String readChannelPresets(){return getSharedPreferences("diagnostic_channel_presets",MODE_PRIVATE).getString("rows","[]");}
  @JavascriptInterface public boolean writeChannelPresets(String raw){if(raw==null||raw.length()>24000)return false;try{JSONArray a=new JSONArray(raw),clean=new JSONArray();if(a.length()>20)return false;java.util.HashSet<String> seen=new java.util.HashSet<>();for(int i=0;i<a.length();i++){JSONObject x=a.getJSONObject(i);String id=x.getString("device");JSONArray ch=x.getJSONArray("channels"),out=new JSONArray();if(!id.matches("[a-f0-9]{64}")||!seen.add(id)||ch.length()!=6)return false;boolean any=false;for(int k=0;k<6;k++){String v=ch.getString(k);if(!v.isEmpty()&&!v.matches("[a-fA-F0-9-]{16,64}"))return false;any|=!v.isEmpty();out.put(v);}if(!any)return false;JSONObject row=new JSONObject();row.put("device",id);row.put("channels",out);clean.put(row);}return getSharedPreferences("diagnostic_channel_presets",MODE_PRIVATE).edit().putString("rows",clean.toString()).commit();}catch(Exception e){return false;}}
  private boolean currentSignalTarget(String device){try{return foreground&&liveSession!=null&&remoteTarget!=null&&remoteTarget.serial!=null&&device!=null&&device.matches("[a-f0-9]{64}")&&device.equals(localId(remoteTarget.serial));}catch(Exception e){return false;}}
  @JavascriptInterface public String readDeviceSignalPreset(String device){if(!currentSignalTarget(device))return "[]";return getSharedPreferences("diagnostic_signal_presets",MODE_PRIVATE).getString(device,"[]");}
  @JavascriptInterface public synchronized boolean writeDeviceSignalPreset(String device,String raw){if(!currentSignalTarget(device)||raw==null||raw.length()>18000)return false;try{JSONArray a=new JSONArray(raw),clean=new JSONArray();if(a.length()<1||a.length()>12)return false;Set<String> ids=new HashSet<>();android.content.SharedPreferences pref=getSharedPreferences("diagnostic_signal_presets",MODE_PRIVATE);if(!pref.contains(device)&&pref.getAll().size()>=20)return false;for(int i=0;i<a.length();i++){JSONObject x=a.getJSONObject(i),out=new JSONObject(),sig=x.getJSONObject("signature"),s=new JSONObject();String id=x.getString("uuid"),kind=x.getString("kind"),label=x.getString("label").trim();if(!DiagnosticPolicy.sensorId(id)||!ids.add(id)||!Arrays.asList("online","battery","signal").contains(kind)||label.isEmpty()||label.length()>80)return false;for(String k:Arrays.asList("name","state","type")){String v=sig.getString(k);if(v.length()>("name".equals(k)?160:80))return false;s.put(k,v);}out.put("uuid",id);out.put("kind",kind);out.put("label",label);out.put("signature",s);clean.put(out);}return pref.edit().putString(device,clean.toString()).commit();}catch(Exception e){return false;}}
  @JavascriptInterface public synchronized boolean eraseDeviceSignalPresets(){return getSharedPreferences("diagnostic_signal_presets",MODE_PRIVATE).edit().clear().commit();}
  @JavascriptInterface public String backgroundWatchState(){return BackgroundWatch.state();}
  @JavascriptInterface public String backgroundWatchDevices(){return BackgroundWatch.list(MainActivity.this);}
  @JavascriptInterface public String backgroundWatchReport(String id){return BackgroundWatch.report(MainActivity.this,id);}
  @JavascriptInterface public boolean eraseBackgroundWatch(){return BackgroundWatch.erase(MainActivity.this);}
  @JavascriptInterface public void stopBackgroundWatch(){runOnUiThread(()->BackgroundWatch.stop(MainActivity.this));}
  @JavascriptInterface public void startBackgroundWatch(String ip,int port,String device,int hours){runOnUiThread(()->{if(!foreground||liveSession!=null||liveRetry!=null||smartWatch!=null||monitoring.get()||BackgroundWatch.active()||!BackgroundPolicy.target(ip,port,device,hours)){js("window.backgroundWatchNotice&&window.backgroundWatchNotice(\"Sledovanie nemožno spustiť; dokončite ostatné kontroly.\")");return;}if(android.os.Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},810);js("window.backgroundWatchNotice&&window.backgroundWatchNotice(\"Povoľte notifikácie a potom spustite sledovanie znova.\")");return;}Lan l=lan();if(l==null||!LanDiscovery.sameSubnet(l.ip,ip,l.prefix)){js("window.backgroundWatchNotice&&window.backgroundWatchNotice(\"Lokálna sieť neoverená.\")");return;}try{startForegroundService(BackgroundWatch.intent(MainActivity.this,ip,port,device,l.network.getNetworkHandle(),hours));}catch(Exception e){js("window.backgroundWatchNotice&&window.backgroundWatchNotice(\"Android nepovolil spustenie služby.\")");}});}
  @JavascriptInterface public void startSmartWatch(String ip,int port,String device){runOnUiThread(()->MainActivity.this.startSmartWatch(ip,port,device,1,false));}
  @JavascriptInterface public void startStationWatch(String ip,int port,String device,int hours,boolean keepScreen){runOnUiThread(()->MainActivity.this.startSmartWatch(ip,port,device,hours,keepScreen));}
  @JavascriptInterface public void stopSmartWatch(){runOnUiThread(()->MainActivity.this.stopSmartWatch("Sledovanie zastavené používateľom."));}
  @JavascriptInterface public boolean smartEventsEnabled(){return getSharedPreferences("diagnostic_smart_events",MODE_PRIVATE).getBoolean("enabled",false);}
  @JavascriptInterface public void setSmartEventsEnabled(boolean enabled){getSharedPreferences("diagnostic_smart_events",MODE_PRIVATE).edit().putBoolean("enabled",enabled).apply();}
  @JavascriptInterface public String readSmartEvents(){return getSharedPreferences("diagnostic_smart_events",MODE_PRIVATE).getString("events","[]");}
  @JavascriptInterface public boolean writeSmartEvents(String raw){if(raw==null||raw.length()>200000)return false;try{JSONArray a=new JSONArray(raw),clean=new JSONArray();if(a.length()>600)return false;long now=System.currentTimeMillis();for(int i=0;i<a.length();i++){JSONObject x=a.getJSONObject(i),out=new JSONObject();String kind=x.getString("kind"),device=x.getString("device");long t=x.getLong("t");int count=x.getInt("count");if(!Arrays.asList("scan-ok","scan-unknown","scan-reported","wss-start","wss-stop","wss-error","log-read","log-unavailable","watch-ok","watch-unknown","watch-start","watch-stop").contains(kind)||(!device.isEmpty()&&!device.matches("[a-f0-9]{64}"))||t<0||t>now+60000||count<0||count>20000)return false;out.put("kind",kind);out.put("device",device);out.put("t",t);out.put("count",count);if(x.has("latency")){long v=x.getLong("latency");if(v<0||v>60000)return false;out.put("latency",v);}clean.put(out);}return getSharedPreferences("diagnostic_smart_events",MODE_PRIVATE).edit().putString("events",clean.toString()).commit();}catch(Exception e){return false;}}
  @JavascriptInterface public String readLastProfile(){return getSharedPreferences("ui_settings",MODE_PRIVATE).getString("last_profile","");}
  @JavascriptInterface public boolean writeLastProfile(String raw){if(raw==null||raw.length()>1500)return false;try{if(!raw.isEmpty()){JSONArray a=new JSONArray(raw);if(a.length()!=4)return false;JSONArray profiles=new JSONArray(readProfiles());boolean found=false;for(int i=0;i<profiles.length();i++){JSONObject p=profiles.getJSONObject(i);if(p.optString("mode").equals(a.getString(0))&&p.optString("address").equals(a.getString(1))&&p.optInt("port")==a.getInt(2)&&p.optString("name").equals(a.getString(3)))found=true;}if(!found)return false;}return getSharedPreferences("ui_settings",MODE_PRIVATE).edit().putString("last_profile",raw).commit();}catch(Exception e){return false;}}
  @JavascriptInterface public boolean forgetCurrentLogin(){if(liveSession!=null||monitoring.get())return false;String id=vaultId(remoteTarget);if(id==null)return false;synchronized(MainActivity.this){credentialGeneration++;credentialVault.remove(id);}return true;}
  @JavascriptInterface public String readProfiles(){return getSharedPreferences("diagnostic_profiles",MODE_PRIVATE).getString("profiles","[]");}
  @JavascriptInterface public boolean writeProfiles(String raw){if(raw==null||raw.length()>18000)return false;try{JSONArray a=new JSONArray(raw);if(a.length()>20)return false;JSONArray clean=new JSONArray();for(int i=0;i<a.length();i++){JSONObject p=a.getJSONObject(i);String name=p.optString("name"),mode=p.optString("mode"),address=p.optString("address");int port=p.optInt("port",80);if(name.isEmpty()||name.length()>80||address.length()>512||port<1||port>65535)return false;
    boolean valid=("lan".equals(mode)||"vpn".equals(mode))?LanDiscovery.privateIP(address):"cloud".equals(mode)?RemotePolicy.cloudSerial(address)!=null:"https".equals(mode)&&RemotePolicy.httpsOrigin(address)!=null;if(!valid)return false;JSONObject x=new JSONObject();x.put("name",name);x.put("mode",mode);x.put("address",address);x.put("port",port);clean.put(x);}return getSharedPreferences("diagnostic_profiles",MODE_PRIVATE).edit().putString("profiles",clean.toString()).commit();}catch(Exception e){return false;}}
  @JavascriptInterface public void discover(){worker.execute(()->discoverLocal());}
  @JavascriptInterface public void inspect(String ip,int port){runOnUiThread(()->{if(liveSession!=null){js("window.authCancelled()");return;}if(!tryCachedLocal(ip,port,0,0,null,"window.authCancelled()"))worker.execute(()->inspectLocal(ip,port,null));});}
  @JavascriptInterface public void fetchLog(String ip,int port){runOnUiThread(()->{if(liveSession!=null){js("window.logCancelled()");return;}if(!tryCachedLocal(ip,port,1,0,null,"window.logCancelled()"))worker.execute(()->readSystemLog(ip,port,null));});}
  @JavascriptInterface public void fetchSmartLog(String ip,int port,String expected){worker.execute(()->{try{if(!foreground||liveSession!=null||expected==null||!expected.matches("[a-f0-9]{64}"))throw new IOException();Lan l=lan();JSONObject id=identity(l,ip,port,2500);if(id==null||!expected.equals(localId(id.optString("serial"))))throw new IOException();LanLogin cached=lanLogin;Credentials c=null;if(cached!=null&&LoginPolicy.validLocal(cached.expires,android.os.SystemClock.elapsedRealtime(),l.network.equals(cached.network),cached.ip.equals(ip)&&cached.port==port,cached.serial.equals(id.optString("serial")))){c=new Credentials(cached.user,cached.pass);c.boundNetwork=l.network;c.boundIp=ip;c.boundPort=port;c.boundSerial=cached.serial;c.generation=credentialGeneration;}readSystemLog(ip,port,c,expected);if(c!=null&&(c.rejected||c.invalidBinding))lanLogin=null;}catch(Exception e){logResult("error","Log preskočený: identita alebo sieť sa zmenila.","");}});}
  @JavascriptInterface public void fetchRemoteDiagnosticLog(){runOnUiThread(()->promptRemoteLog());}
  @JavascriptInterface public void authenticateLog(String ip,int port){promptCredentials(ip,port,1);}
  @JavascriptInterface public void authenticate(String ip,int port){promptCredentials(ip,port,0);}
  @JavascriptInterface public void monitor(String ip,int port){promptCredentials(ip,port,2);}
  @JavascriptInterface public void stopMonitor(){monitoring.set(false);}
  @JavascriptInterface public void inspectTask(String ip,int port,int index){if(index<0||index>127){js("window.taskCancelled()");return;}promptCredentials(ip,port,3,index);}
  @JavascriptInterface public void readSensor(String ip,int port,String uuid){if(!DiagnosticPolicy.sensorId(uuid)){js("window.sensorCancelled()");return;}promptCredentials(ip,port,4,0,uuid);}
  private void promptCredentials(String ip,int port,int mode){promptCredentials(ip,port,mode,0);}
  private void promptCredentials(String ip,int port,int mode,int taskIndex){promptCredentials(ip,port,mode,taskIndex,null);}
  private void promptCredentials(String ip,int port,int mode,int taskIndex,String sensorUuid){runOnUiThread(()->{
   if(liveSession!=null){js(mode==4?"window.sensorCancelled()":mode==3?"window.taskCancelled()":mode==2?"window.monitorCancelled()":mode==1?"window.logCancelled()":"window.authCancelled()");return;}
   boolean log=mode==1;String cancel=mode==4?"window.sensorCancelled()":mode==3?"window.taskCancelled()":mode==2?"window.monitorCancelled()":log?"window.logCancelled()":"window.authCancelled()";
   Lan l=lan();if(l==null||!LanDiscovery.sameSubnet(l.ip,ip,l.prefix)||port<1||port>65535){js(cancel);error("Neplatná lokálna adresa.");return;}
   if(tryCachedLocal(ip,port,mode,taskIndex,sensorUuid,cancel))return;
   android.widget.LinearLayout panel=new android.widget.LinearLayout(MainActivity.this);panel.setOrientation(1);panel.setPadding(40,8,40,8);
   android.widget.EditText user=new android.widget.EditText(MainActivity.this);user.setHint("Používateľ");user.setSingleLine(true);user.setInputType(1|128);panel.addView(user);
   android.widget.EditText pass=new android.widget.EditText(MainActivity.this);pass.setHint("Heslo");pass.setSingleLine(true);pass.setInputType(129);panel.addView(pass);android.widget.CheckBox remember=new android.widget.CheckBox(MainActivity.this);remember.setText("Zapamätať na 30 minút v tejto sieti (iba pamäť)");panel.addView(remember);
   android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(MainActivity.this).setTitle(mode==4?"Čítanie vybraného senzora":mode==3?"Čítanie systémovej úlohy "+taskIndex:mode==2?"Meranie výkonu – 12 vzoriek":"Rozšírená diagnostika").setMessage((mode==2?"Meranie opakuje čítanie CPU a heap v popredí, s odstupom najmenej 10 sekúnd, najviac 12 vzoriek. Heslo sa drží iba počas merania. ":"")+"Len pre vlastnú dôveryhodnú sieť. HTTP Basic neposkytuje šifrovanie hesla pri prenose. Použite účet s minimálnymi právami. Heslo možno dočasne zapamätať len v pamäti aplikácie. HTTP je nešifrované; nepoužívajte mimo dôveryhodnej siete. Cieľ: "+ip+":"+port).setView(panel).setNegativeButton("Zrušiť",(a,b)->js(cancel)).setOnCancelListener(a->js(cancel)).setPositiveButton("Rozumiem, prihlásiť",(a,b)->{
    String u=user.getText().toString(),p=pass.getText().toString();pass.setText("");user.setText("");if(u.isEmpty()||u.contains(":")||p.isEmpty()||u.length()>256||p.length()>256){js(cancel);return;}
    runLocalLogin(ip,port,mode,taskIndex,sensorUuid,cancel,u,p,remember.isChecked(),null);
   }).create();
   dialog.setOnShowListener(x->{if(dialog.getWindow()!=null){dialog.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);dialog.getWindow().setSoftInputMode(android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);}});
   dialog.show();
  });}
  @JavascriptInterface public void probe(String ip){worker.execute(()->{try{Lan l=lan();if(l==null)throw new IOException();JSONObject id=identity(l,ip,80,4000);if(id==null)throw new IOException();result(true,"API odpovedá (200).\nVerzia: "+id.optString("version")+"\nOdozva: "+id.optLong("latency")+" ms\nOverená dostupnosť, nie stav hardvéru.");}catch(Exception e){result(false,"Miniserver sa nepodarilo overiť. Skontrolujte lokálnu IP a port 80.");}});}
 }
 private void pairFeedback(boolean ok,String message){js("window.receivePair("+ok+","+JSONObject.quote(message)+")");}
 private void pairLegacyLocal(String ip,int port){
  try{Lan l=lan();if(l==null||!LanDiscovery.sameSubnet(l.ip,ip,l.prefix)||port<1||port>65535)throw new IOException();
   JSONObject id=identity(l,ip,port,2500);if(id==null)throw new IOException();String serial=id.optString("serial");
   JSONObject r=request(l,ip,port,"/jdev/sys/getPublicKey",3500,65536,null);if(r.optInt("http")==404)r=request(l,ip,port,"/jdev/cfg/getPublicKey",3500,65536,null);if(r.optInt("http")!=200)throw new IOException();
   String raw=r.optString("body").trim();if(raw.startsWith("{")){JSONObject ll=new JSONObject(raw).optJSONObject("LL");if(ll==null||!"200".equals(ll.optString("Code",ll.optString("code"))))throw new IOException();raw=ll.optString("value");}
   java.security.PublicKey key=LegacyCrypto.publicKey(raw);String saved=java.util.Base64.getEncoder().encodeToString(key.getEncoded()),fp=LegacyCrypto.fingerprint(key);
   String previous=getSharedPreferences("legacy_pairing",MODE_PRIVATE).getString(serial,null);
   runOnUiThread(()->{if(isFinishing()||!foreground){pairFeedback(false,"Párovanie zrušené.");return;}
    new android.app.AlertDialog.Builder(this).setTitle(previous!=null&&!previous.equals(saved)?"Verejný kľúč sa zmenil":"Spárovať vlastný Miniserver")
     .setMessage("Potvrďte iba v dôveryhodnej domácej sieti a pre vlastný Miniserver. Lokálna IP: "+ip+"; sériové číslo: "+serial+"; SHA-256: "+fp+"\nUloží sa iba verejný kľúč, nie heslo. Ak sa kľúč nečakane zmenil, párovanie zrušte a overte príčinu.")
     .setNegativeButton("Zrušiť",(a,b)->pairFeedback(false,"Párovanie zrušené.")).setOnCancelListener(a->pairFeedback(false,"Párovanie zrušené."))
     .setPositiveButton("Potvrdiť kľúč",(a,b)->{boolean ok=getSharedPreferences("legacy_pairing",MODE_PRIVATE).edit().putString(serial,saved).commit();remoteTarget=null;pairFeedback(ok,ok?"Verejný kľúč uložený iba v tomto zariadení. Teraz overte Cloud DNS adresu.":"Kľúč sa nepodarilo uložiť.");}).show();
   });
  }catch(Exception e){pairFeedback(false,"Kľúč sa nepodarilo bezpečne získať. Vyberte vlastný lokálny Miniserver a skúste znova. Podporovaný je RSA kľúč najmenej 2048 bitov.");}
 }
 private JSONObject legacyEncrypted(RemoteTarget target,String cmd)throws Exception{
  if(!legacyExperiment||target==null||target.legacyKey==null||RemotePolicy.publicLegacyOrigin(target.origin.getHost()+":"+target.origin.getPort())==null)throw new IOException("Legacy target unavailable");
  LegacyCrypto.Envelope envelope=LegacyCrypto.encrypt(target.legacyKey,cmd);
  try{HttpURLConnection con=(HttpURLConnection)new URL(target.origin.toString()+envelope.path).openConnection(java.net.Proxy.NO_PROXY);
   try{con.setInstanceFollowRedirects(false);con.setConnectTimeout(5000);con.setReadTimeout(5000);con.setRequestMethod("GET");con.setRequestProperty("Connection","close");
    if(con.getResponseCode()!=200)throw new IOException("Encrypted request rejected");
    String raw=read(con.getInputStream(),262144);
    JSONObject ll=new JSONObject(envelope.decrypt(raw)).optJSONObject("LL");if(ll==null)throw new IOException("Encrypted response invalid");return ll;
   }finally{con.disconnect();}
  }finally{envelope.clear();}
 }
 private static JSONObject legacyValue(JSONObject ll)throws Exception{
  if(!"200".equals(ll.optString("Code",ll.optString("code"))))throw new IOException("Encrypted request rejected");
  Object value=ll.opt("value");return value instanceof JSONObject?(JSONObject)value:new JSONObject(String.valueOf(value));
 }
 private static String clientUuid(){String s=java.util.UUID.randomUUID().toString();return s.substring(0,23)+s.substring(24);}
 private void legacyScan(RemoteTarget target,Credentials c){
  JSONArray checks=new JSONArray();String token=null,user=null;String note="Šifrovaná diagnostika ukončená.";boolean verified=false;
  try{JSONObject id=remoteIdentity(target);verified=true;JSONObject identityCheck=makeCheck("Identita API","ok","Spárovaný kľúč · firmvér "+id.optString("version")+" · "+id.optLong("latency")+" ms");identityCheck.put("key","identity");checks.put(identityCheck);
   user=LegacyCrypto.component(c.user);
   JSONObject challenge=legacyValue(legacyEncrypted(target,"jdev/sys/getkey2/"+user));
   String hash=LegacyCrypto.passwordHash(c.user,c.pass,challenge.optString("salt"),challenge.optString("key"),challenge.optString("hashAlg"));
   JSONObject grant=legacyValue(legacyEncrypted(target,"jdev/sys/getjwt/"+hash+"/"+user+"/2/"+clientUuid()+"/LoxDiagnostic"));
   token=grant.optString("token");if(token.length()>10000||!token.matches("[A-Za-z0-9._~-]+")){token=null;throw new IOException();}
   for(String path:DiagnosticPolicy.PATHS){JSONObject row=makeCheck(path,"unverified","Bez overeného údaja");row.put("key",path);
    try{JSONObject ll=legacyEncrypted(target,path.substring(1)+"?autht="+LegacyCrypto.component(token)+"&user="+user);String code=ll.optString("Code",ll.optString("code"));String state=DiagnosticPolicy.classify(200,code);
     if("ok".equals(state)&&!path.substring(1).replaceFirst("^jdev/","dev/").equals(ll.optString("control").replaceFirst("^/","").replaceFirst("^jdev/","dev/")))state="unverified";
     String val=ll.optString("value");if("ok".equals(state)){if(path.equals("/jdev/sps/state")){state=DiagnosticPolicy.plcStatus(val);val=DiagnosticPolicy.plcDescription(val);}row.put("value",val.substring(0,Math.min(500,val.length())));}else row.put("value","API "+code);row.put("status",state);checks.put(row);if("auth".equals(state))break;
    }catch(Exception e){checks.put(row);break;}
   }
   note="Šifrované príkazy Loxone (Gen. 1), jednorazová tokenová diagnostika. Nie TLS. Chýbajúce údaje nie sú porucha.";
  }catch(Exception e){note="Experimentálne šifrované prihlásenie alebo čítanie neprešlo. Žiadny prechod na verejné HTTP Basic. Overte firmware, účet a kľúč.";}
  finally{if(token!=null&&user!=null){try{JSONObject end=legacyEncrypted(target,"jdev/sys/killtoken/"+LegacyCrypto.component(token)+"/"+user);if(!"200".equals(end.optString("Code",end.optString("code"))))note+=" Ukončenie krátkodobého tokenu nebolo potvrdené.";}catch(Exception e){note+=" Ukončenie krátkodobého tokenu nebolo potvrdené.";}}}
  String device="";try{if(verified&&remoteTarget==target){remoteIdentity(target);device=localId(target.serial);}else verified=false;}catch(Exception e){verified=false;}if(verified)completeRemoteChecks(checks);else{remoteTarget=null;checks=new JSONArray();}remoteResult(verified?"done":"blocked",note,verified,checks,device);
 }
 private static void completeRemoteChecks(JSONArray checks){try{Set<String> seen=new HashSet<>();for(int i=0;i<checks.length();i++)seen.add(checks.getJSONObject(i).optString("key"));for(String path:DiagnosticPolicy.PATHS)if(!seen.contains(path)){JSONObject row=makeCheck(path,"unverified","Kontrola nebola vykonaná.");row.put("key",path);checks.put(row);}}catch(JSONException ignored){}}
 private void remoteResult(String state,String message,boolean ready,JSONArray checks){remoteResult(state,message,ready,checks,"");}
 private void remoteResult(String state,String message,boolean ready,JSONArray checks,String device){
  js("window.receiveRemote("+JSONObject.quote(state)+","+JSONObject.quote(message)+","+ready+","+checks.toString()+","+JSONObject.quote(device)+")");
 }
 private JSONObject remoteRequest(RemoteTarget target,String path,Credentials c,int max)throws Exception{
  if(target==null||(!path.equals("/jdev/cfg/api")&&!DiagnosticPolicy.PATHS.contains(path)&&!path.equals("/status")&&!path.equals("/data/status")&&!path.equals("/dev/fsget/log/def.log")))throw new IOException("Read-only paths");
  URL u=target.origin.resolve(path).toURL();HttpURLConnection con;
  if(target.vpn!=null){ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);NetworkCapabilities nc=cm.getNetworkCapabilities(target.vpn);LinkProperties lp=cm.getLinkProperties(target.vpn);if(nc==null||!nc.hasTransport(NetworkCapabilities.TRANSPORT_VPN)||lp==null||!vpnRoute(lp,u.getHost()))throw new IOException("VPN unavailable");con=(HttpURLConnection)target.vpn.openConnection(u,java.net.Proxy.NO_PROXY);}
  else{if(!"https".equalsIgnoreCase(u.getProtocol()))throw new IOException("TLS required");con=(HttpURLConnection)u.openConnection(java.net.Proxy.NO_PROXY);}
  try{con.setInstanceFollowRedirects(false);con.setConnectTimeout(5000);con.setReadTimeout(5000);con.setRequestMethod("GET");con.setRequestProperty("Accept",path.equals("/dev/fsget/log/def.log")?"text/plain, application/octet-stream":path.equals("/status")||path.equals("/data/status")||(ServicePolicy.allowed(path)&&!DiagnosticPolicy.taskPath(path))?"application/xml, text/xml, application/json, */*":"application/json");con.setRequestProperty("Connection","close");
   if(c!=null)con.setRequestProperty("Authorization","Basic "+android.util.Base64.encodeToString((c.user+":"+c.pass).getBytes(StandardCharsets.UTF_8),android.util.Base64.NO_WRAP));
   JSONObject r=new JSONObject();int code=con.getResponseCode();r.put("http",code);String challenge=con.getHeaderField("WWW-Authenticate");if(challenge!=null)r.put("challenge",challenge);if(code==200){if(path.equals("/dev/fsget/log/def.log")){DiagnosticBody.Log log=DiagnosticBody.completeLog(con.getInputStream());r.put("body",log.text);r.put("bytes",log.bytes);r.put("partial",log.partial);}else r.put("body",path.equals("/status")||path.equals("/data/status")?readStatusXml(con.getInputStream(),max):read(con.getInputStream(),max));}return r;
  }finally{con.disconnect();}
 }
 private static boolean vpnRoute(LinkProperties lp,String host){
  if(!LanDiscovery.privateIP(host))return false;try{InetAddress ip=InetAddress.getByName(host);for(RouteInfo r:lp.getRoutes())if(r.matches(ip))return true;}catch(Exception ignored){}return false;
 }
 private RemoteTarget vpnTarget(String host,int port)throws Exception{
  if(!LanDiscovery.privateIP(host)||port<1||port>65535)throw new IOException("Private IPv4 required");
  ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);Network n=cm.getActiveNetwork();NetworkCapabilities nc=n==null?null:cm.getNetworkCapabilities(n);LinkProperties lp=n==null?null:cm.getLinkProperties(n);
  if(nc==null||!nc.hasTransport(NetworkCapabilities.TRANSPORT_VPN)||lp==null||!vpnRoute(lp,host))throw new IOException("Active VPN route required");
  return new RemoteTarget(new URI("http",null,host,port,null,null,null),n,null);
 }
 private JSONObject cloudRequest(String url)throws Exception{
  javax.net.ssl.HttpsURLConnection c=(javax.net.ssl.HttpsURLConnection)new URL(url).openConnection(java.net.Proxy.NO_PROXY);
  try{c.setInstanceFollowRedirects(false);c.setConnectTimeout(5000);c.setReadTimeout(5000);c.setRequestProperty("Accept","application/json");int status=c.getResponseCode();JSONObject r=new JSONObject();r.put("http",status);if(status==200){String body=read(c.getInputStream(),65536);try{r.put("json",new JSONObject(body));}catch(JSONException ignored){}}return r;}finally{c.disconnect();}
 }
 private RemoteTarget cloudTarget(String serial)throws Exception{
  JSONObject first=new JSONObject();try{first=cloudRequest("https://connect.loxonecloud.com/getip?snr="+serial);}catch(IOException ignored){}JSONObject j=first.optJSONObject("json");URI u=j==null?null:RemotePolicy.httpsOrigin(j.optString("url"));
  if(u!=null&&u.getHost().endsWith(".loxonecloud.com"))return new RemoteTarget(u,null,serial);
  // Legacy resolver, still documented for Cloud DNS/older firmware. No credentials sent.
  JSONObject legacy=new JSONObject();try{legacy=cloudRequest("https://connect.loxonecloud.com/?getip&snr="+serial+"&json=true");}catch(IOException ignored){}j=legacy.optJSONObject("json");
  if(j==null||!j.has("Code")){legacy=cloudRequest("https://dns.loxonecloud.com/?getip&snr="+serial+"&json=true");j=legacy.optJSONObject("json");}
  if(j==null)throw new IOException(RemotePolicy.cloudCode(legacy.optInt("http")));
  int code=j.optInt("Code",j.optInt("code",legacy.optInt("http")));if(code!=200)throw new IOException(RemotePolicy.cloudCode(code));
  u=RemotePolicy.cloudTls(j.optString("IPHTTPS"),serial);
  if(u==null||"false".equalsIgnoreCase(j.optString("PortOpenHTTPS"))||"0".equals(j.optString("PortOpenHTTPS"))){
   String portState=j.optString("PortOpen");String hint=("true".equalsIgnoreCase(portState)||"1".equals(portState))?"Cloud DNS hlási otvorený HTTP port. ":"false".equalsIgnoreCase(portState)||"0".equals(portState)?"Cloud DNS hlási zatvorený HTTP port. ":"";
   String pinned=getSharedPreferences("legacy_pairing",MODE_PRIVATE).getString(serial,null);
   URI publicOrigin=RemotePolicy.publicLegacyOrigin(j.optString("IP"));
   if(legacyExperiment&&pinned!=null&&publicOrigin!=null&&!("false".equalsIgnoreCase(portState)||"0".equals(portState)))return new RemoteTarget(publicOrigin,null,serial,LegacyCrypto.publicKey(pinned));
   throw new IOException(hint+"Bez HTTPS. Odporúčaná je VPN. Experimentálny Gen. 1 vyžaduje lokálne párovanie a výslovné povolenie v tejto relácii.");
  }
  return new RemoteTarget(u,null,serial);
 }
 private JSONObject remoteIdentity(RemoteTarget target)throws Exception{
  long start=System.nanoTime();JSONObject ll;
  if(target.legacyKey!=null){ll=legacyEncrypted(target,"jdev/cfg/api");}else{JSONObject response=remoteRequest(target,"/jdev/cfg/api",null,65536);if(response.optInt("http")!=200)throw new IOException("API nedostupné");ll=new JSONObject(response.optString("body")).optJSONObject("LL");}if(ll==null||!"200".equals(ll.optString("Code",ll.optString("code")))||!DiagnosticPolicy.isApiControl(ll.optString("control")))throw new IOException("API nerozpoznané");
  Object v=ll.opt("value");String version=v instanceof JSONObject?((JSONObject)v).optString("version"):DiagnosticPolicy.field(String.valueOf(v),"version");String serial=v instanceof JSONObject?((JSONObject)v).optString("snr"):DiagnosticPolicy.field(String.valueOf(v),"snr");serial=DiagnosticPolicy.serial(serial);
  if(!DiagnosticPolicy.identity(version,serial)||(target.serial!=null&&!target.serial.equals(serial)))throw new IOException("Identita Miniservera sa nezhoduje.");
  JSONObject id=new JSONObject();id.put("version",version);id.put("serial",serial);id.put("latency",(System.nanoTime()-start)/1000000);return id;
 }
 private void resolveRemoteTarget(String mode,String address,int port,long epoch){
  if(epoch!=remoteEpoch.get())return;remoteTarget=null;remoteVersion="";try{RemoteTarget target;
   if("cloud".equals(mode)){String serial=RemotePolicy.cloudSerial(address);if(serial==null)throw new IOException("Zadajte platnú Cloud DNS adresu alebo sériové číslo.");target=cloudTarget(serial);}
   else if("vpn".equals(mode))target=vpnTarget(address==null?"":address.trim(),port);
   else if("https".equals(mode)){URI u=RemotePolicy.httpsOrigin(address);if(u==null)throw new IOException("Zadajte https://hostname:port bez ďalšej cesty.");target=new RemoteTarget(u,null,null);}
   else throw new IOException("Neznámy režim.");
   JSONObject id=remoteIdentity(target);if(epoch!=remoteEpoch.get())return;remoteTarget=new RemoteTarget(target.origin,target.vpn,id.optString("serial"),target.legacyKey);remoteVersion=id.optString("version");
   remoteResult("verified","API overené · firmvér "+id.optString("version")+" · "+id.optLong("latency")+" ms · "+(target.legacyKey!=null?"Gen. 1 · šifrovaný príkaz so spárovaným kľúčom":target.vpn==null?"HTTPS s overením certifikátu":"aktívna VPN (HTTP v tuneli)")+".",true,new JSONArray());
  }catch(javax.net.ssl.SSLException e){remoteResult("blocked","TLS certifikát alebo spojenie sa nepodarilo overiť. Bezpečnostnú kontrolu neobchádzame.",false,new JSONArray());}
  catch(Exception e){String msg=e instanceof IOException?e.getMessage():null;remoteResult("blocked",msg!=null&&msg.length()<240&&!msg.contains("http://")&&!msg.contains("https://")?msg:"Externé pripojenie sa nepodarilo overiť.",false,new JSONArray());}
 }
 private void liveStatus(String phase,String message,boolean active){js("window.receiveLiveStatus("+JSONObject.quote(phase)+","+JSONObject.quote(message)+","+active+")");}
 private void promptLive(){promptLive(false);}
 private void promptLive(boolean reconnect){
  RemoteTarget target=remoteTarget;if(!foreground||liveSession!=null||liveRetry!=null||smartWatch!=null||monitoring.get()||target==null||target.vpn!=null||target.legacyKey!=null||!SessionPolicy.tlsLive(target.origin,remoteVersion)){liveStatus("error","Najskôr overte HTTPS adresu v karte Vzdialene. WSS je experimentálne a vyžaduje TLS a FW 11.2+.",false);return;}
  String key=vaultId(target);String[] saved=credentialVault.read(key);if(saved!=null){LiveRetry plan=null;if(reconnect){ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);Network n=cm==null?null:cm.getActiveNetwork();if(n!=null){plan=new LiveRetry(target,n,credentialGeneration);liveRetry=plan;}}startLiveWith(target,saved[0],saved[1],false,true,plan);return;}
  android.widget.LinearLayout panel=new android.widget.LinearLayout(this);panel.setOrientation(1);panel.setPadding(40,8,40,8);
  android.widget.EditText user=new android.widget.EditText(this);user.setHint("Používateľ");user.setSingleLine(true);panel.addView(user);
  android.widget.EditText pass=new android.widget.EditText(this);pass.setHint("Heslo");pass.setInputType(129);pass.setSingleLine(true);panel.addView(pass);android.widget.CheckBox remember=new android.widget.CheckBox(this);remember.setText("Zapamätať HTTPS prihlásenie na tomto zariadení");panel.addView(remember);
  android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(this).setTitle("Experimentálne WSS meranie").setMessage("Cieľ: "+target.origin+"\nTLS certifikát musí byť platný. Relácia najviac 10 minút v popredí, iba čítanie. Použite účet s minimálnymi právami.").setView(panel).setNegativeButton("Zrušiť",(a,b)->liveStatus("closed","Zrušené.",false)).setOnCancelListener(a->liveStatus("closed","Zrušené.",false)).setPositiveButton("Pripojiť",(a,b)->{
   String u=user.getText().toString(),p=pass.getText().toString();user.setText("");pass.setText("");if(!foreground||remoteTarget!=target||u.isEmpty()||u.contains(":")||p.isEmpty()||u.length()>256||p.length()>256){liveStatus("closed","Pripojenie zrušené.",false);return;}
   startLiveWith(target,u,p,remember.isChecked(),false,null);
  }).create();dialog.setOnShowListener(x->{if(dialog.getWindow()!=null)dialog.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);});dialog.show();
 }
 private void startLiveWith(RemoteTarget target,String u,String p,boolean remember,boolean reused,LiveRetry plan){
  if(!foreground||remoteTarget!=target||liveSession!=null||plan!=null&&!retryRoute(plan)){cancelLiveRetry();liveStatus("closed","Pripojenie zrušené.",false);return;}
  final String key=vaultId(target);final long generation=credentialGeneration;final String[] pending=remember?new String[]{u,p}:new String[2];
  try{ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);Network initial=cm==null?null:cm.getActiveNetwork();if(initial==null)throw new IOException();
   final LiveSocket[] ref=new LiveSocket[1];long budget=plan==null?ReconnectPolicy.BUDGET_MS:ReconnectPolicy.BUDGET_MS-(android.os.SystemClock.elapsedRealtime()-plan.started);
   LiveSocket s=new LiveSocket(target.origin,target.serial,u,p,()->foreground&&generation==credentialGeneration&&initial.equals(cm.getActiveNetwork())&&remoteTarget==target,new LiveSocket.Sink(){
    public void status(String phase,String msg,boolean active){runOnUiThread(()->{
     if(liveSession!=ref[0])return;
     if(generation==credentialGeneration){if(active&&"authenticated".equals(phase)&&pending[0]!=null&&key!=null)credentialNotice(saveCredentialIfCurrent(generation,key,pending[0],pending[1])?"HTTPS prihlásenie bezpečne uložené.":"Prihlásenie sa nepodarilo bezpečne uložiť.");if(!active&&"auth-error".equals(phase)&&reused){credentialVault.remove(key);credentialNotice("Uložené prihlásenie bolo odmietnuté; zadajte nové údaje.");}}
     if(!active||"authenticated".equals(phase)){pending[0]=null;pending[1]=null;}
     if(active&&"streaming".equals(phase)){try{js("window.receiveLiveStatus("+JSONObject.quote(phase)+","+JSONObject.quote(msg)+",true,"+JSONObject.quote(localId(target.serial))+")");}catch(Exception e){liveStatus(phase,msg,true);}return;}
     if(active){liveStatus(phase,msg,true);return;}
     liveSession=null;liveStatus(phase,msg,false);
     long delay=plan==null?0:ReconnectPolicy.delay(plan.used,android.os.SystemClock.elapsedRealtime()-plan.started,retryRoute(plan),foreground,key!=null,"transport-loss".equals(phase));
     if(delay<=0){if(liveRetry==plan){liveRetry=null;liveHandler.removeCallbacksAndMessages(null);}return;}
     plan.used++;liveStatus("reconnecting","Opätovné pripojenie "+plan.used+"/2 o "+delay/1000+" s. Staré údaje nie sú živé.",true);
     liveHandler.postDelayed(()->{if(!retryRoute(plan)||liveSession!=null||android.os.SystemClock.elapsedRealtime()-plan.started>=ReconnectPolicy.BUDGET_MS){cancelLiveRetry();return;}String[] saved=credentialVault.read(key);if(saved==null){cancelLiveRetry();return;}startLiveWith(target,saved[0],saved[1],false,true,plan);},delay);
    });}
    public void inventory(JSONArray rows){runOnUiThread(()->{if(liveSession==ref[0])js("window.receiveLiveInventory("+rows.toString()+")");});}
    public void values(JSONArray rows){runOnUiThread(()->{if(liveSession==ref[0])js("window.receiveLiveValues("+rows.toString()+")");});}
   },budget);ref[0]=s;liveSession=s;s.start();
  }catch(Exception e){liveSession=null;cancelLiveRetry();liveStatus("error","WSS sa nepodarilo spustiť.",false);}
 }
 private void promptRemote(){
  if(liveSession!=null){js("window.remoteCancelled()");return;}RemoteTarget target=remoteTarget;if(target==null||(target.legacyKey!=null&&!legacyExperiment)){remoteResult("blocked","Najskôr overte externé pripojenie.",false,new JSONArray());return;}
  String key=vaultId(target);String[] saved=credentialVault.read(key);if(saved!=null){remoteLogin(target,saved[0],saved[1],false,true);return;}
  android.widget.LinearLayout panel=new android.widget.LinearLayout(this);panel.setOrientation(1);panel.setPadding(40,8,40,8);
  android.widget.EditText user=new android.widget.EditText(this);user.setHint("Používateľ");user.setSingleLine(true);panel.addView(user);
  android.widget.EditText pass=new android.widget.EditText(this);pass.setHint("Heslo");pass.setInputType(129);pass.setSingleLine(true);panel.addView(pass);android.widget.CheckBox remember=new android.widget.CheckBox(this);remember.setText("Zapamätať HTTPS prihlásenie na tomto zariadení");remember.setEnabled(key!=null);if(key!=null)panel.addView(remember);
  android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(this).setTitle("Vzdialená diagnostika").setMessage("Cieľ: "+target.origin+"\n"+(target.legacyKey!=null?"Experimentálne šifrované príkazy Loxone so spárovaným kľúčom. Nie je to TLS; pre najvyššiu bezpečnosť použite VPN.":target.vpn==null?"HTTPS – certifikát musí byť platný.":"HTTP cez aktívnu používateľskú VPN. Overte, že VPN smeruje do vašej domácej siete.")+" Voliteľné šifrované uloženie je dostupné len pre overené HTTPS. Použite účet s minimálnymi právami.").setView(panel).setNegativeButton("Zrušiť",(a,b)->js("window.remoteCancelled()")).setOnCancelListener(a->js("window.remoteCancelled()")).setPositiveButton("Prihlásiť",(a,b)->{String u=user.getText().toString(),p=pass.getText().toString();pass.setText("");user.setText("");if(u.isEmpty()||u.contains(":")||p.isEmpty()||u.length()>256||p.length()>256){js("window.remoteCancelled()");return;}remoteLogin(target,u,p,remember.isChecked()&&key!=null,false);}).create();
  dialog.setOnShowListener(x->{if(dialog.getWindow()!=null)dialog.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);});dialog.show();
 }
 private JSONObject remoteDiagnosticRead(RemoteTarget target,Credentials c,String path,int max)throws Exception{
  if(!foreground||remoteTarget!=target||target.legacyKey!=null)throw new IOException("Session changed");
  remoteIdentity(target);
  JSONObject r=remoteRequest(target,path,null,max);
  if(r.optInt("http")==401&&c!=null&&!c.rejected){
   if(!DiagnosticPolicy.basicChallenge(r.optString("challenge"))){c.unsupportedChallenge=true;return r;}
   if(!foreground||remoteTarget!=target)throw new IOException("Session changed");
   remoteIdentity(target);if(!foreground||remoteTarget!=target)throw new IOException("Session changed");c.attempted=true;r=remoteRequest(target,path,c,max);
   String code=apiCode(r.optString("body"));
   if(r.optInt("http")==401||r.optInt("http")==403||"401".equals(code)||"403".equals(code))c.rejected=true;
   else if(r.optInt("http")==200&&(code.isEmpty()||"200".equals(code)))c.accepted=true;
  }
  if(!foreground||remoteTarget!=target)throw new IOException("Session changed");remoteIdentity(target);return r;
 }
 private void readRemoteSystemLog(RemoteTarget target,Credentials c){
  try{JSONObject r=remoteDiagnosticRead(target,c,"/dev/fsget/log/def.log",MAX_LOG);int status=r.optInt("http");String body=DiagnosticBody.stripBom(r.optString("body")),trimmed=body.trim(),code=apiCode(body);
   if(status==401||status==403||"401".equals(code)||"403".equals(code)){logResult("auth","Vzdialený log chránený (HTTP "+status+(code.isEmpty()?"":" / API "+code)+"). Overte oprávnenia a podporu autentifikácie.","");return;}
   if(status!=200||(!code.isEmpty()&&!"200".equals(code))){logResult("error","Vzdialený log nedostupný (HTTP "+status+(code.isEmpty()?"":" / API "+code)+").","");return;}
   if(trimmed.isEmpty()||trimmed.startsWith("<")||trimmed.startsWith("{")||trimmed.indexOf(0)>=0){logResult("unknown","Vzdialený log: HTTP 200, ale bez použiteľného textu. Použite export z Configu.","");return;}
   String note="Načítaný celý prenesený vzdialený log · "+r.optInt("bytes")+" B.";
   logResult("ok",note+" Zdroj HTTPS/VPN; historické indikácie.",body,localId(target.serial));
  }catch(Exception e){logResult("error","Vzdialený log: "+diagnosticError(e)+".","");}
 }
 private void promptRemoteLog(){
  final RemoteTarget target=remoteTarget;
  if(!foreground||liveSession!=null||smartWatch!=null||monitoring.get()||target==null||target.serial==null||target.legacyKey!=null){logResult("error","Najskôr overte HTTPS alebo VPN profil; ukončite aktívne meranie. Verejný HTTP Gen.1 log nie je podporovaný.","");return;}
  final long generation=credentialGeneration;
  String key=vaultId(target);String[] saved=key==null?null:credentialVault.read(key);
  if(saved!=null){worker.execute(()->{if(generation!=credentialGeneration||remoteTarget!=target){logResult("error","Profil alebo prihlásenie sa zmenilo.","");return;}Credentials c=new Credentials(saved[0],saved[1]);readRemoteSystemLog(target,c);if(c.rejected&&generation==credentialGeneration){credentialVault.remove(key);credentialNotice("Uložené HTTPS prihlásenie odmietnuté.");}});return;}
  android.widget.LinearLayout panel=new android.widget.LinearLayout(this);panel.setOrientation(1);panel.setPadding(40,8,40,8);
  android.widget.EditText user=new android.widget.EditText(this);user.setHint("Používateľ");user.setSingleLine(true);panel.addView(user);
  android.widget.EditText pass=new android.widget.EditText(this);pass.setHint("Heslo");pass.setInputType(129);pass.setSingleLine(true);panel.addView(pass);
  android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(this).setTitle("Vzdialený systémový log").setMessage("Overený cieľ: "+target.origin+"\\n"+(target.vpn==null?"HTTPS.":"HTTP cez aktívnu používateľskú VPN.")+" Použite účet s potrebnými právami; heslo sa pre tento log neukladá.").setView(panel).setNegativeButton("Zrušiť",(a,b)->js("window.logCancelled()")).setOnCancelListener(a->js("window.logCancelled()")).setPositiveButton("Načítať",(a,b)->{String u=user.getText().toString(),p=pass.getText().toString();pass.setText("");user.setText("");if(u.isEmpty()||u.contains(":")||p.isEmpty()||u.length()>256||p.length()>256){js("window.logCancelled()");return;}worker.execute(()->{if(generation!=credentialGeneration||remoteTarget!=target){logResult("error","Profil alebo prihlásenie sa zmenilo.","");return;}readRemoteSystemLog(target,new Credentials(u,p));});}).create();
  dialog.setOnShowListener(x->{if(dialog.getWindow()!=null)dialog.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);});dialog.show();
 }
 private void remoteScan(RemoteTarget target,Credentials c){
  if(target.legacyKey!=null){legacyScan(target,c);return;}
  JSONArray checks=new JSONArray();try{JSONObject id=remoteIdentity(target);JSONObject identityCheck=makeCheck("Identita API","ok","Firmvér "+id.optString("version")+" · "+id.optLong("latency")+" ms");identityCheck.put("key","identity");checks.put(identityCheck);
   for(String path:DiagnosticPolicy.PATHS){
    JSONObject row=makeCheck(path,"unverified","Bez overeného údaja");row.put("key",path);
    try{JSONObject r=remoteRequest(target,path,null,65536);
     if(r.optInt("http")==401&&!c.rejected&&DiagnosticPolicy.basicChallenge(r.optString("challenge"))){c.attempted=true;r=remoteRequest(target,path,c,65536);}
     int status=r.optInt("http");JSONObject ll=status==200?localEnvelope(r.optString("body")):null;String code=ll==null?"":ll.optString("Code",ll.optString("code"));String state=DiagnosticPolicy.classify(status,code);
     if(c.attempted&&"auth".equals(state))c.rejected=true;
     if("ok".equals(state)&&!path.substring(1).replaceFirst("^jdev/","dev/").equals(ll.optString("control").replaceFirst("^/","").replaceFirst("^jdev/","dev/")))state="unverified";
     String val=ll==null?"":ll.optString("value");if("ok".equals(state)){c.accepted|=c.attempted;if(path.equals("/jdev/sps/state")){state=DiagnosticPolicy.plcStatus(val);val=DiagnosticPolicy.plcDescription(val);}row.put("value",val.substring(0,Math.min(500,val.length())));}else row.put("value","HTTP "+status+(code.isEmpty()?"":" / API "+code));row.put("status",state);
    }catch(Exception e){row.put("value","Odpoveď nedostupná alebo nerozpoznaná.");}checks.put(row);
    if(c.rejected)break;
   }
   if(!c.rejected)checksForExtensions(checks,path->remoteDiagnosticRead(target,c,path,1024*1024),c);
   completeRemoteChecks(checks);if(remoteTarget!=target)throw new IOException("Target changed");remoteIdentity(target);
   remoteResult("done","Vzdialená jednorazová diagnostika · "+DiagnosticPolicy.authMessage(c.attempted,c.accepted,c.rejected,c.unsupportedChallenge),true,checks,localId(id.optString("serial")));
  }catch(Exception e){remoteTarget=null;remoteResult("blocked","Spojenie alebo identita sa zmenili. Znova overte adresu.",false,new JSONArray());}
 }
 private static final class Lan{Network network;String ip;int prefix;Lan(Network n,String i,int p){network=n;ip=i;prefix=p;}}
 private Lan lan(){
  ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);if(cm==null)return null;
  Network active=cm.getActiveNetwork();List<Network> ns=new ArrayList<>(Arrays.asList(cm.getAllNetworks()));if(active!=null){ns.remove(active);ns.add(0,active);}
  for(Network n:ns){NetworkCapabilities nc=cm.getNetworkCapabilities(n);LinkProperties lp=cm.getLinkProperties(n);
   if(nc==null||lp==null||nc.hasTransport(NetworkCapabilities.TRANSPORT_VPN)||!(nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)||nc.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)))continue;
   for(LinkAddress a:lp.getLinkAddresses()){String ip=a.getAddress().getHostAddress();if(LanDiscovery.privateIP(ip)&&a.getPrefixLength()>=1&&a.getPrefixLength()<=30)return new Lan(n,ip,a.getPrefixLength());}
  }return null;
 }
 private JSONObject http(Lan l,String ip,int port,String path,int timeout,int max)throws Exception{return http(l,ip,port,path,timeout,max,null);}
 private JSONObject http(Lan l,String ip,int port,String path,int timeout,int max,Credentials credentials)throws Exception{
  JSONObject first=request(l,ip,port,path,timeout,max,null);
  if(credentials!=null&&!credentials.rejected&&first.optInt("http")==401){
   if(!DiagnosticPolicy.basicChallenge(first.optString("challenge"))){credentials.unsupportedChallenge=true;return first;}
   credentials.attempted=true;
   JSONObject authenticated=request(l,ip,port,path,timeout,max,credentials);
   if(authenticated.optInt("http")==401||authenticated.optInt("http")==403)credentials.rejected=true;
   else if(authenticated.optInt("http")==200){try{JSONObject ll=new JSONObject(authenticated.optString("body")).optJSONObject("LL");if(ll!=null){String code=ll.optString("Code",ll.optString("code"));if("401".equals(code)||"403".equals(code))credentials.rejected=true;else if("200".equals(code))credentials.accepted=true;}else credentials.accepted=true;}catch(JSONException ignored){if(path.equals("/status")||path.equals("/data/status")||path.equals("/dev/fsget/log/def.log"))credentials.accepted=true;}}
   return authenticated;
  }
  return first;
 }
 private JSONObject request(Lan l,String ip,int port,String path,int timeout,int max,Credentials credentials)throws Exception{
  if(l==null||!LanDiscovery.sameSubnet(l.ip,ip,l.prefix)||port<1||port>65535)throw new IOException("Outside selected LAN");
  if(!path.equals("/jdev/cfg/api")&&!path.equals("/jdev/sys/getPublicKey")&&!path.equals("/jdev/cfg/getPublicKey")&&!path.equals("/data/LoxAPP3.json")&&!path.equals("/status")&&!path.equals("/data/status")&&!path.equals("/dev/fsget/log/def.log")&&!DiagnosticPolicy.PATHS.contains(path)&&!ServicePolicy.allowed(path)&&!DiagnosticPolicy.taskPath(path)&&!DiagnosticPolicy.sensorPath(path))throw new IOException("Path not allowed");
  if(credentials!=null&&credentials.boundNetwork!=null){try{if(credentials.invalidBinding||!foreground||credentials.generation!=credentialGeneration||!credentials.boundNetwork.equals(l.network)||!ip.equals(credentials.boundIp)||port!=credentials.boundPort)throw new IOException("Session changed");JSONObject id=identity(l,ip,port,2000);if(id==null||!credentials.boundSerial.equals(id.optString("serial")))throw new IOException("Identity changed");}catch(Exception e){credentials.invalidBinding=true;throw e;}}
  HttpURLConnection c=(HttpURLConnection)l.network.openConnection(new URL("http://"+ip+":"+port+path),java.net.Proxy.NO_PROXY);
  try{c.setInstanceFollowRedirects(false);c.setConnectTimeout(timeout);c.setReadTimeout(timeout);c.setRequestMethod("GET");c.setRequestProperty("Accept",path.equals("/dev/fsget/log/def.log")?"text/plain, application/octet-stream":path.equals("/status")||path.equals("/data/status")?"application/xml, text/xml, */*":"application/json");c.setRequestProperty("Connection","close");if(credentials!=null)c.setRequestProperty("Authorization","Basic "+android.util.Base64.encodeToString((credentials.user+":"+credentials.pass).getBytes(StandardCharsets.UTF_8),android.util.Base64.NO_WRAP));int status=c.getResponseCode();JSONObject r=new JSONObject();r.put("http",status);String challenge=c.getHeaderField("WWW-Authenticate");if(challenge!=null)r.put("challenge",challenge);if(status==200){if(path.equals("/dev/fsget/log/def.log")){DiagnosticBody.Log log=DiagnosticBody.completeLog(c.getInputStream());r.put("body",log.text);r.put("bytes",log.bytes);r.put("partial",log.partial);}else r.put("body",path.equals("/status")||path.equals("/data/status")||(ServicePolicy.allowed(path)&&!DiagnosticPolicy.taskPath(path))?readStatusXml(c.getInputStream(),max):read(c.getInputStream(),max));}return r;}finally{c.disconnect();}
 }
 private JSONObject identity(Lan l,String ip,int port,int timeout)throws Exception{
  long start=System.nanoTime();JSONObject response=http(l,ip,port,"/jdev/cfg/api",timeout,65536);if(response.optInt("http")!=200)return null;
  JSONObject ll=localEnvelope(response.optString("body"));if(ll==null||!"200".equals(ll.optString("Code",ll.optString("code")))||!DiagnosticPolicy.isApiControl(ll.optString("control")))return null;
  Object v=ll.opt("value");String version=v instanceof JSONObject?((JSONObject)v).optString("version"):DiagnosticPolicy.field(String.valueOf(v),"version");String serial=v instanceof JSONObject?((JSONObject)v).optString("snr"):DiagnosticPolicy.field(String.valueOf(v),"snr");if(!DiagnosticPolicy.identity(version,serial))return null;
  JSONObject r=new JSONObject();r.put("ip",ip);r.put("port",port);r.put("version",version);r.put("serial",DiagnosticPolicy.serial(serial));r.put("latency",(System.nanoTime()-start)/1000000);return r;
 }
 private void discovered(JSONArray items,String msg){js("window.receiveDiscovery("+items.toString()+","+JSONObject.quote(msg)+")");}
 private void discoverLocal(){
  JSONArray found=new JSONArray();Lan l=lan();if(l==null){discovered(found,"Pripojte sa k domácej Wi-Fi alebo Ethernetu (IPv4).");return;}String note="";
  try(DatagramSocket s=new DatagramSocket(null)){s.setReuseAddress(true);l.network.bindSocket(s);s.bind(new InetSocketAddress(7071));for(LanDiscovery.Candidate c:LanDiscovery.discover(s,l.ip,l.prefix,3000)){try{JSONObject id=identity(l,c.ip,c.port,1200);if(id!=null&&c.serial.equals(id.optString("serial"))){id.put("name",c.name);id.put("source","UDP + API");found.put(id);}}catch(Exception ignored){}}}catch(Exception e){note="UDP vyhľadávanie nebolo dostupné. ";}
  if(found.length()==0&&!Thread.currentThread().isInterrupted()){
   js("window.discoveryProgress("+JSONObject.quote("Kontrolujem port 80 v lokálnom rozsahu (najviac 253 adries)…")+")");
   ExecutorService pool=Executors.newFixedThreadPool(12);CompletionService<JSONObject> cs=new ExecutorCompletionService<>(pool);List<String> hosts=LanDiscovery.fallbackHosts(l.ip,l.prefix);
   try{for(String host:hosts)cs.submit(()->{try{return identity(l,host,80,600);}catch(Exception e){return null;}});long until=System.nanoTime()+30_000_000_000L;for(int i=0;i<hosts.size();i++){long remain=until-System.nanoTime();if(remain<=0)break;Future<JSONObject> f=cs.poll(remain,TimeUnit.NANOSECONDS);if(f==null)break;JSONObject id=f.get();if(id!=null){id.put("name","Miniserver");id.put("source","HTTP API");found.put(id);}}}catch(Exception ignored){}finally{pool.shutdownNow();}
   note+="Záložné vyhľadávanie portu 80. ";
  }discovered(found,note+(found.length()>0?"Overené zariadenia: "+found.length():"Nenašiel sa overený Miniserver. Skontrolujte VLAN, izoláciu klientov alebo port; skúste ručnú IP."));
 }
 private void logResult(String status,String message,String body){logResult(status,message,body,"");}
 private final LogTransfer logTransfer=new LogTransfer();
 private final android.os.Handler logTransferHandler=new android.os.Handler(android.os.Looper.getMainLooper());
 private void logResult(String status,String message,String body,String device){logTransfer.clear();if("ok".equals(status)&&body.length()>LogTransfer.CHUNK){String ticket=logTransfer.begin(body,android.os.SystemClock.elapsedRealtime());logTransferHandler.postDelayed(()->logTransfer.discard(ticket),120000);js("window.receiveLogBuffer("+JSONObject.quote(ticket)+","+JSONObject.quote(message)+","+body.length()+","+JSONObject.quote(device)+")");return;}js("window.receiveLog("+JSONObject.quote(status)+","+JSONObject.quote(message)+","+JSONObject.quote(body)+","+JSONObject.quote(device)+")");}
 private void readSystemLog(String ip,int port,Credentials credentials){readSystemLog(ip,port,credentials,null);}
 private String diagnosticError(Exception e){
  if(e instanceof DiagnosticBody.TooLarge)return "prekročený bezpečnostný limit veľkosti alebo času prenosu";
  if(e instanceof java.net.SocketTimeoutException)return "časový limit odpovede";
  if(e instanceof java.net.ConnectException)return "spojenie odmietnuté alebo nedostupné";
  if(e instanceof org.xmlpull.v1.XmlPullParserException)return "neplatný XML formát";
  if(e instanceof IOException&&Arrays.asList("Identity changed","Unverified identity","Session changed","Outside selected LAN").contains(e.getMessage()))return "identita alebo lokálna sieť neoverená";
  return "odpoveď nedostupná alebo nerozpoznaná";
 }
 private String apiCode(String body){
  String raw=DiagnosticBody.stripBom(body).trim();try{
   if(raw.startsWith("{")){JSONObject ll=new JSONObject(raw).optJSONObject("LL");String code=ll==null?"":ll.optString("Code",ll.optString("code"));return code.matches("[1-5][0-9]{2}")?code:"";}
   if(raw.startsWith("<")&&!raw.toUpperCase(Locale.ROOT).contains("<!DOCTYPE")&&!raw.toUpperCase(Locale.ROOT).contains("<!ENTITY")){
    org.xmlpull.v1.XmlPullParser p=android.util.Xml.newPullParser();p.setFeature(org.xmlpull.v1.XmlPullParser.FEATURE_PROCESS_DOCDECL,false);p.setInput(new StringReader(raw));for(int e=p.next();e!=org.xmlpull.v1.XmlPullParser.END_DOCUMENT;e=p.next())if(e==org.xmlpull.v1.XmlPullParser.START_TAG){String code="LL".equalsIgnoreCase(p.getName())?attribute(p,"Code"):"";return code.matches("[1-5][0-9]{2}")?code:"";}
   }
  }catch(Exception ignored){}return "";
 }
 private void readSystemLog(String ip,int port,Credentials credentials,String expected){
  Lan l=lan();String stage="overenie identity";try{
   JSONObject id=identity(l,ip,port,2500);if(id==null||(expected!=null&&!expected.equals(localId(id.optString("serial")))))throw new IOException("Unverified identity");
   stage="GET /dev/fsget/log/def.log";
   JSONObject r=http(l,ip,port,"/dev/fsget/log/def.log",8000,MAX_LOG,credentials);
   int status=r.optInt("http");String body=DiagnosticBody.stripBom(r.optString("body")),trimmed=body.trim(),code=apiCode(body);
   if(status==401||status==403||"401".equals(code)||"403".equals(code)){logResult("auth","Log chránený (HTTP "+status+(code.isEmpty()?"":" / API "+code)+"). Použite Načítať s prihlásením; ak účet nemá potrebné práva alebo firmvér nepodporuje HTTP Basic, použite export z Configu.","");return;}
   if(status!=200||(!code.isEmpty()&&!"200".equals(code))){logResult("error","Log nedostupný (HTTP "+status+(code.isEmpty()?"":" / API "+code)+"). Neznamená to poruchu Modbus.","");return;}
   if(trimmed.isEmpty()){logResult("unknown","Prázdny alebo neúplný log – žiadne hodnotenie porúch.","");return;}
   if(trimmed.startsWith("<")||trimmed.startsWith("{")||trimmed.indexOf(0)>=0){logResult("unknown","HTTP 200, ale odpoveď nie je rozpoznaný textový log"+(code.isEmpty()?"":" (API "+code+")")+". Použite export z Configu.","");return;}
   stage="opätovné overenie identity";Lan finalLan=lan();if(!foreground||finalLan==null||!l.network.equals(finalLan.network))throw new IOException("Session changed");JSONObject after=identity(finalLan,ip,port,2500);if(after==null||!id.optString("serial").equals(after.optString("serial")))throw new IOException("Identity changed");
   String note="Načítaný celý prenesený systémový log, "+r.optInt("bytes")+" B.";
   logResult("ok",note+" Historické indikácie, nie živý stav zbernice.",body,localId(id.optString("serial")));
  }catch(Exception e){logResult("error","Log: "+stage+" – "+diagnosticError(e)+". Pri veľkom súbore použite kratší export z Configu.","");}
 }
 private JSONObject monitorValue(Lan l,String ip,int port,String path,Credentials c)throws Exception{
  JSONObject r=http(l,ip,port,path,2000,65536,c);
  int status=r.optInt("http");JSONObject ll=status==200?localEnvelope(r.optString("body")):null;
  String code=ll==null?"":ll.optString("Code",ll.optString("code"));String state=DiagnosticPolicy.classify(status,code);
  if("ok".equals(state)&&!path.substring(1).replaceFirst("^jdev/","dev/").equals(ll.optString("control").replaceFirst("^/","").replaceFirst("^jdev/","dev/")))state="unverified";
  JSONObject result=new JSONObject();result.put("status",state);if("ok".equals(state)){String v=ll.optString("value");result.put("value",v.substring(0,Math.min(v.length(),100)));}return result;
 }
 private void readSensorLocal(String ip,int port,String uuid,Credentials c){
  JSONObject row=new JSONObject();String note="";try{Lan l=lan();if(l==null||!DiagnosticPolicy.sensorId(uuid)||identity(l,ip,port,2000)==null)throw new IOException();
   JSONObject config=http(l,ip,port,"/data/LoxAPP3.json",4000,MAX_FILE,c);
   if(config.optInt("http")!=200||c.rejected)throw new IOException("Configuration unavailable");
   JSONObject controls=new JSONObject(config.optString("body")).optJSONObject("controls"),control=controls==null?null:controls.optJSONObject(uuid);
   if(control==null||!uuid.equalsIgnoreCase(control.optString("uuidAction"))||!Arrays.asList("InfoOnlyAnalog","InfoOnlyDigital").contains(control.optString("type")))throw new IOException("Not a verified read-only sensor");
   JSONObject r=http(l,ip,port,"/jdev/sps/io/"+uuid+"/state",2500,65536,c);int status=r.optInt("http");JSONObject ll=status==200?localEnvelope(r.optString("body")):null;
   String state=DiagnosticPolicy.classify(status,ll==null?"":ll.optString("Code",ll.optString("code")));
   if("ok".equals(state)){String actual=ll.optString("control").replaceFirst("^/","").replaceFirst("^jdev/","dev/");String expected="dev/sps/io/"+uuid;if(!actual.equalsIgnoreCase(expected)&&!actual.equalsIgnoreCase(expected+"/state"))state="unverified";}
   row.put("name",control.optString("name","Senzor"));row.put("type",control.optString("type"));row.put("status",state);row.put("timestamp",System.currentTimeMillis());
   if("ok".equals(state)){String v=ll.optString("value");row.put("value",v.substring(0,Math.min(v.length(),160)));}
   note="Jednorazové čítanie vstupného stavu cez API. Formát, jednotka a význam závisia od bloku a firmvéru.";
  }catch(Exception e){note="Senzor sa nepodarilo overiť alebo čítať. Overte prístup a podporu firmvéru.";}
  js("window.receiveSensor("+row.toString()+","+JSONObject.quote(note)+")");
 }
 private void readTask(String ip,int port,int index,Credentials c){
  JSONArray rows=new JSONArray();String message="";try{Lan l=lan();if(index<0||index>127||l==null||identity(l,ip,port,2000)==null)throw new IOException();
   for(String field:DiagnosticPolicy.TASK_FIELDS){JSONObject v=new JSONObject();try{if(c.rejected){v.put("status","auth");}else v=monitorValue(l,ip,port,"/jdev/task"+index+"/"+field,c);}catch(Exception e){v.put("status","unverified");}
    v.put("field",field);rows.put(v);}
   message=DiagnosticPolicy.authMessage(c.attempted,c.accepted,c.rejected,c.unsupportedChallenge);
  }catch(Exception e){message="Miniserver alebo úloha sa nepodarili overiť.";}
  js("window.receiveTask("+index+","+rows.toString()+","+JSONObject.quote(message)+")");
 }
 private void monitorLocal(String ip,int port,Credentials c){
  String message="Meranie dokončené.";int samples=0;try{
   Lan initial=lan();if(initial==null||!monitoring.get()||!foreground)throw new IOException();
   JSONObject first=identity(initial,ip,port,2000);if(first==null)throw new IOException();
   String serial=first.optString("serial");
   for(int i=0;i<12&&monitoring.get()&&foreground;i++){
    Lan l=lan();if(l==null||!l.network.equals(initial.network)){message="Sieť sa zmenila; meranie ukončené.";break;}
    JSONObject id=identity(l,ip,port,2000);if(id==null||!serial.equals(id.optString("serial"))){message="Identita alebo dostupnosť Miniservera sa zmenila; meranie ukončené.";break;}
    if(!monitoring.get()||!foreground)break;
    JSONObject sample=new JSONObject();sample.put("timestamp",System.currentTimeMillis());sample.put("latency",id.optLong("latency"));sample.put("device",localId(serial));
    for(String path:new String[]{"/jdev/sys/cpu","/jdev/sys/heap"}){
     if(!monitoring.get()||!foreground||c.rejected)break;
     String name=path.endsWith("cpu")?"cpu":"heap";
     try{sample.put(name,monitorValue(l,ip,port,path,c));}catch(Exception e){JSONObject missing=new JSONObject();missing.put("status","unverified");sample.put(name,missing);}
    }
    js("window.monitorSample("+sample.toString()+")");samples++;
    if(c.rejected){message="Prístup odmietnutý; ďalšie prihlasovanie zastavené.";break;}
    if(c.unsupportedChallenge&&!c.accepted){message="Podporované prihlásenie nebolo potvrdené; meranie ukončené.";break;}
    if(i==11)break;
    for(int tick=0;tick<40&&monitoring.get()&&foreground;tick++)Thread.sleep(250);
   }
   if(!monitoring.get()||!foreground)message="Meranie zastavené.";
  }catch(InterruptedException e){Thread.currentThread().interrupt();message="Meranie zastavené.";}catch(Exception e){message="Meranie ukončené: Miniserver alebo sieť nedostupná.";}
  finally{monitoring.set(false);js("window.monitorFinished("+JSONObject.quote(message+" Vzorky: "+samples+"/12.")+")");}
 }
 private void inspectLocal(String ip,int port,Credentials credentials){
  JSONArray checks=new JSONArray();Lan l=lan();
  try{JSONObject id=identity(l,ip,port,2500);if(id==null)throw new IOException("Identity not verified");
   JSONObject ok=new JSONObject();ok.put("key","identity");ok.put("name","Identita API");ok.put("status","ok");ok.put("value","Firmvér "+id.optString("version")+", odozva "+id.optLong("latency")+" ms");checks.put(ok);
   for(String path:DiagnosticPolicy.PATHS){JSONObject check=new JSONObject();check.put("key",path);check.put("name",path.substring(path.lastIndexOf('/')+1));
    try{if(!foreground||lan()==null||!l.network.equals(lan().network))throw new IOException("Session changed");JSONObject r=http(l,ip,port,path,2000,65536,credentials);int status=r.optInt("http");JSONObject ll=status==200?localEnvelope(r.optString("body")):null;
    String code=ll==null?"":ll.optString("Code",ll.optString("code"));String state=DiagnosticPolicy.classify(status,code);if("ok".equals(state)&&!path.substring(1).replaceFirst("^jdev/","dev/").equals(ll.optString("control").replaceFirst("^/","").replaceFirst("^jdev/","dev/")))state="unverified";
    String value=ll==null?"":ll.optString("value","");
    if(path.equals("/jdev/sys/cpu"))check.put("name","Zaťaženie procesora (CPU)");
    if(path.equals("/jdev/sys/heap"))check.put("name","Využitie pamäte (heap)");
    if(path.equals("/jdev/sys/numtasks"))check.put("name","Počet systémových úloh");
    if(path.equals("/jdev/sys/ints"))check.put("name","Systémové prerušenia");
    if(path.equals("/jdev/sps/status"))check.put("name","Frekvencia PLC");
    if(path.equals("/jdev/sys/date"))check.put("name","Dátum Miniservera");
    if(path.equals("/jdev/sys/time"))check.put("name","Čas Miniservera");
    if("ok".equals(state)&&path.equals("/jdev/sps/state")){check.put("name","Stav PLC");state=DiagnosticPolicy.plcStatus(value);check.put("value",DiagnosticPolicy.plcDescription(value)+" (kód "+value.substring(0,Math.min(20,value.length()))+")");}
    else check.put("value","ok".equals(state)?value.substring(0,Math.min(500,value.length())):"HTTP "+status+(code.isEmpty()?"":" / API "+code));
    check.put("status",state);
    }catch(Exception e){check.put("status","unverified");check.put("value","Odpoveď nedostupná alebo nerozpoznaná.");}checks.put(check);
   }
   checksForExtensions(checks,l,ip,port,credentials);
   String configNote=" Konfigurácia zatiaľ nenačítaná.",pendingConfiguration=null;
   JSONObject config=makeCheck("Konfigurácia LoxAPP3.json","unverified","Export nebol načítaný.");config.put("key","configuration");
   try{JSONObject r=http(l,ip,port,"/data/LoxAPP3.json",4000,MAX_FILE,credentials);int status=r.optInt("http");
    if(status==200){String body=r.optString("body");JSONObject doc=new JSONObject(body);if(doc.optJSONObject("controls")!=null){pendingConfiguration=body;configNote=" Konfigurácia načítaná.";config.put("status","ok");config.put("value","Načítaná vizualizácia: "+doc.optJSONObject("controls").length()+" hlavných objektov. Výsledok nájdete v Audite.");}else{JSONObject ll=doc.optJSONObject("LL");if(ll!=null)config.put("status",DiagnosticPolicy.classify(status,ll.optString("Code",ll.optString("code"))));}}
    else{config.put("status",DiagnosticPolicy.classify(status,""));config.put("value","HTTP "+status+" – môžete použiť manuálny import.");}
   }catch(Exception ignored){}
   checks.put(config);Lan finalLan=lan();if(!foreground||finalLan==null||!l.network.equals(finalLan.network))throw new IOException("Session changed");JSONObject after=identity(finalLan,ip,port,2500);if(after==null||!id.optString("serial").equals(after.optString("serial"))||credentials!=null&&credentials.invalidBinding)throw new IOException("Identity changed");
   if(pendingConfiguration!=null)js("window.receiveFile('base',"+JSONObject.quote(pendingConfiguration)+","+JSONObject.quote(localId(id.optString("serial")))+")");
   js("window.receiveHealth("+checks.toString()+","+JSONObject.quote("Iba čítanie. Hodnoty bez overených jednotiek sa nehodnotia ako porucha."+configNote+(credentials!=null?" "+DiagnosticPolicy.authMessage(credentials.attempted,credentials.accepted,credentials.rejected,credentials.unsupportedChallenge):""))+","+JSONObject.quote(localId(id.optString("serial")))+","+id.optLong("latency")+","+JSONObject.quote(ip)+","+port+")");
  }catch(Exception e){js("window.receiveHealth([],"+JSONObject.quote("Miniserver sa nepodarilo overiť. Stav hardvéru neznámy.")+")");}
 }
 private interface StatusRead {JSONObject get(String path)throws Exception;}
 private void checksForExtensions(JSONArray checks,Lan l,String ip,int port,Credentials credentials)throws JSONException{checksForExtensions(checks,path->http(l,ip,port,path,5000,1024*1024,credentials),credentials);}
 private String responseKind(String raw){String s=DiagnosticBody.stripBom(raw).trim();if(s.isEmpty())return "prázdna odpoveď";if(s.startsWith("{")||s.startsWith("["))return "JSON";if(s.toLowerCase(Locale.ROOT).startsWith("<!doctype html")||s.toLowerCase(Locale.ROOT).startsWith("<html"))return "HTML";if(s.startsWith("<")){try{if(s.toUpperCase(Locale.ROOT).contains("<!DOCTYPE")||s.toUpperCase(Locale.ROOT).contains("<!ENTITY"))return "nepovolený XML";org.xmlpull.v1.XmlPullParser p=android.util.Xml.newPullParser();p.setFeature(org.xmlpull.v1.XmlPullParser.FEATURE_PROCESS_DOCDECL,false);p.setInput(new StringReader(s));for(int e=p.next();e!=org.xmlpull.v1.XmlPullParser.END_DOCUMENT;e=p.next())if(e==org.xmlpull.v1.XmlPullParser.START_TAG)return "Status".equalsIgnoreCase(p.getName())?"XML Status":"LL".equalsIgnoreCase(p.getName())?"XML LL":"iný XML koreň";}catch(Exception ignored){return "neplatný XML";}}return "text alebo iný formát";}
 private String unwrapStatus(String raw)throws Exception{String body=DiagnosticBody.stripBom(raw).trim();if(!"XML LL".equals(responseKind(body)))return body;org.xmlpull.v1.XmlPullParser p=android.util.Xml.newPullParser();p.setFeature(org.xmlpull.v1.XmlPullParser.FEATURE_PROCESS_DOCDECL,false);p.setInput(new StringReader(body));for(int e=p.next();e!=org.xmlpull.v1.XmlPullParser.END_DOCUMENT;e=p.next())if(e==org.xmlpull.v1.XmlPullParser.START_TAG){String control=attribute(p,"control").replaceFirst("^/","");if(!Arrays.asList("status","data/status").contains(control)||!"200".equals(attribute(p,"Code")))throw new IOException("Unexpected status wrapper");String value=null;for(int i=0;i<p.getAttributeCount();i++)if("value".equalsIgnoreCase(p.getAttributeName(i)))value=p.getAttributeValue(i);if(value==null||value.length()>1024*1024||!"XML Status".equals(responseKind(value)))throw new IOException("Unexpected status wrapper");return value;}throw new IOException("Unexpected status wrapper");}
 private void checksForExtensions(JSONArray checks,StatusRead readStatus,Credentials credentials)throws JSONException{
  StringBuilder attempts=new StringBuilder();String finalStatus="unverified";boolean stopped=false;String[] paths={"/status","/data/status"};JSONArray combined=new JSONArray(),sources=new JSONArray();Map<String,JSONObject> byId=new LinkedHashMap<>();
  for(String path:paths){try{
    JSONObject r=readStatus.get(path);int status=r.optInt("http");String body=DiagnosticBody.stripBom(r.optString("body")),code=apiCode(body);
    if(attempts.length()>0)attempts.append(" | ");attempts.append(path).append(": HTTP ").append(status);if(!code.isEmpty())attempts.append(" / API ").append(code);if(status==200)attempts.append(" · ").append(responseKind(body));
    if(status==401||status==403||"401".equals(code)||"403".equals(code)){finalStatus="auth";sources.put(new JSONObject().put("path",path).put("status","auth").put("count",0));stopped=true;break;}
    if(status!=200||(!code.isEmpty()&&!"200".equals(code))){finalStatus=DiagnosticPolicy.classify(status,code);sources.put(new JSONObject().put("path",path).put("status",finalStatus).put("count",0));if(credentials!=null&&credentials.rejected){stopped=true;break;}continue;}
    JSONArray devices=parseDevices(unwrapStatus(body));sources.put(new JSONObject().put("path",path).put("status","ok").put("count",devices.length()));if(devices.length()==0){attempts.append(" · bez rozpoznaných zariadení");continue;}
    for(int i=0;i<devices.length();i++){JSONObject item=devices.getJSONObject(i);String id=item.optString("inventoryId");JSONObject prior=id.isEmpty()?null:byId.get(id);if(prior==null){item.put("sources",new JSONArray().put(path));combined.put(item);if(!id.isEmpty())byId.put(id,item);}else{prior.getJSONArray("sources").put(path);if(!prior.optString("reportedState").equals(item.optString("reportedState"))&&!"unknown".equals(prior.optString("reportedState"))&&!"unknown".equals(item.optString("reportedState"))){prior.put("status","unverified");prior.put("observationConflict",true);prior.put("value","Stavové zdroje sa nezhodujú. Zopakujte kontrolu.");}else if("unknown".equals(prior.optString("reportedState"))&&!"unknown".equals(item.optString("reportedState"))){for(String field:new String[]{"status","value","reportedState"})prior.put(field,item.opt(field));}for(String field:new String[]{"deviceType","reportedVersion","parentName","bus"})if(prior.optString(field).isEmpty())prior.put(field,item.optString(field));}}
   }catch(Exception e){if(attempts.length()>0)attempts.append(" · ");attempts.append(diagnosticError(e));finalStatus="unverified";sources.put(new JSONObject().put("path",path).put("status","unverified").put("count",0));if(credentials!=null&&(credentials.rejected||credentials.invalidBinding)){stopped=true;break;}}
  }
  for(String path:paths){boolean found=false;for(int i=0;i<sources.length();i++)if(path.equals(sources.getJSONObject(i).optString("path")))found=true;if(!found)sources.put(new JSONObject().put("path",path).put("status",stopped?"not-read":finalStatus).put("count",0));}
  JSONObject row=makeCheck("Extensions",combined.length()>0?"ok":finalStatus,attempts.toString()+" · "+combined.length()+" rozpoznaných záznamov. Rozsah API nemusí pokrývať všetky Air, Tree a 1-Wire zariadenia.");row.put("key","extensions");row.put("inventorySources",sources);checks.put(row);for(int i=0;i<combined.length();i++)checks.put(combined.getJSONObject(i));
  if(!stopped&&(credentials==null||!credentials.rejected&&!credentials.invalidBinding)){JSONObject plc=makeCheck("PLC zoznam zariadení","unverified","Zoznam neoverený.");plc.put("key","device-enumeration");try{JSONObject r=readStatus.get("/dev/sps/enumdev");String code=apiCode(r.optString("body"));String state=DiagnosticPolicy.classify(r.optInt("http"),code);plc.put("status",state);if("ok".equals(state)){JSONArray items=parsePlcDevices(r.optString("body"));plc.put("inventoryRows",items);plc.put("value",items.length()+" položiek PLC inventára. Zápis v zozname nepotvrdzuje online stav.");if(items.length()==0)plc.put("status","unverified");}else plc.put("value","HTTP "+r.optInt("http")+" / API "+code);}catch(Exception e){plc.put("status","unverified");}checks.put(plc);}
 }
 private static String localId(String serial)throws Exception{
  byte[] hash=java.security.MessageDigest.getInstance("SHA-256").digest(serial.getBytes(StandardCharsets.UTF_8));StringBuilder out=new StringBuilder();for(byte b:hash)out.append(String.format(Locale.ROOT,"%02x",b&255));return out.toString();
 }
 private static JSONObject makeCheck(String name,String status,String value)throws JSONException{JSONObject x=new JSONObject();x.put("name",name);x.put("status",status);x.put("value",value);return x;}
 private static JSONArray parseDevices(String xml)throws Exception{
  xml=DiagnosticBody.stripBom(xml);if(xml.toUpperCase(Locale.ROOT).contains("<!DOCTYPE")||xml.toUpperCase(Locale.ROOT).contains("<!ENTITY"))throw new IOException("DTD forbidden");
  if(xml.length()>1024*1024)throw new IOException("Too large");org.xmlpull.v1.XmlPullParser p=android.util.Xml.newPullParser();p.setFeature(org.xmlpull.v1.XmlPullParser.FEATURE_PROCESS_DOCDECL,false);p.setInput(new StringReader(xml));JSONArray a=new JSONArray();Map<String,List<JSONObject>> serialRows=new HashMap<>();boolean statusRoot=false,server=false,seenServer=false;Map<Integer,String> parentNames=new HashMap<>(),buses=new HashMap<>();int nodes=0,blockedDepth=0;
  for(int event=p.next();event!=org.xmlpull.v1.XmlPullParser.END_DOCUMENT;event=p.next()){
   if(event==org.xmlpull.v1.XmlPullParser.END_TAG&&p.getDepth()==2&&"Miniserver".equalsIgnoreCase(p.getName())){server=false;continue;}
   if(event!=org.xmlpull.v1.XmlPullParser.START_TAG)continue;
   if(++nodes>15000||p.getDepth()>32||p.getAttributeCount()>100||p.getNamespace()!=null&&!p.getNamespace().isEmpty())throw new IOException("Unsupported structure");parentNames.keySet().removeIf(d->d>=p.getDepth());buses.keySet().removeIf(d->d>=p.getDepth());if(blockedDepth>0&&p.getDepth()<=blockedDepth)blockedDepth=0;String tag=p.getName().toLowerCase(Locale.ROOT);if(Arrays.asList("inputs","outputs","input","output","controls","control").contains(tag))blockedDepth=p.getDepth();
   if(p.getDepth()==1){if(!"Status".equalsIgnoreCase(p.getName()))throw new IOException("Unexpected root");statusRoot=true;}
   if(statusRoot&&"Miniserver".equalsIgnoreCase(p.getName())){if(p.getDepth()!=2||seenServer)throw new IOException("Multiple Miniservers");server=true;seenServer=true;}
   if(server&&Arrays.asList("link","air","tree","onewire","1wire").contains(tag))buses.put(p.getDepth(),p.getName());
   if(server&&p.getDepth()>2&&blockedDepth==0&&("extension".equals(tag)||!attribute(p,"Serial").isEmpty()&&(!attribute(p,"Online").isEmpty()||Arrays.asList("device","airdevice","treedevice","onewiredevice").contains(tag)))){
    if(a.length()>=300)throw new IOException("Too many devices");
    String name=attribute(p,"Name"),online=attribute(p,"Online"),v=attribute(p,"Version"),s=DiagnosticPolicy.deviceStatus(online,name);
    JSONObject item=makeCheck("Extension: "+(name.isEmpty()?"bez názvu":name),s,DiagnosticPolicy.deviceDescription(online,name,v));
    String parent="",bus="";for(int d=2;d<p.getDepth();d++){if(parentNames.containsKey(d))parent=parentNames.get(d);if(buses.containsKey(d))bus=buses.get(d);}item.put("deviceKind","extension".equals(tag)?"extension":"device");item.put("deviceType",attribute(p,"Type"));item.put("reportedVersion",v);item.put("parentName",parent);item.put("bus",bus);item.put("reportedState","ok".equals(DiagnosticPolicy.deviceStatus(online))?"online":"fault".equals(DiagnosticPolicy.deviceStatus(online))?"offline":"unknown");parentNames.put(p.getDepth(),name);
    if(DiagnosticPolicy.knxInterface(name)){item.put("interfaceFamily","knx");item.put("reportedState","ok".equals(DiagnosticPolicy.deviceStatus(online))?"online":"fault".equals(DiagnosticPolicy.deviceStatus(online))?"offline":"unknown");item.put("reportedVersion",v);}
    String serial=attribute(p,"Serial");if(!serial.isEmpty()){item.put("key","extension:"+localId(serial));item.put("inventoryId",localId(ScanIntegrity.serialGroup(serial)));serialRows.computeIfAbsent(ScanIntegrity.serialGroup(serial),k->new ArrayList<>()).add(item);}a.put(item);
   }
  }if(!statusRoot||!seenServer)throw new IOException("No Miniserver");for(List<JSONObject> group:serialRows.values())if(group.size()>1)for(JSONObject item:group){item.remove("key");item.remove("inventoryId");item.put("identityAmbiguous",true);item.put("status","unverified");item.put("value","Duplicitná identita v XML; stav konkrétneho zariadenia neoverený.");}return a;
 }
 private static JSONArray parsePlcDevices(String raw)throws Exception{
  raw=DiagnosticBody.stripBom(raw).trim();if(raw.length()>1024*1024||raw.toUpperCase(Locale.ROOT).contains("<!DOCTYPE")||raw.toUpperCase(Locale.ROOT).contains("<!ENTITY"))throw new IOException("Invalid enumeration");JSONObject ll=null;
  if(raw.startsWith("{"))ll=new JSONObject(raw).optJSONObject("LL");else{org.xmlpull.v1.XmlPullParser p=android.util.Xml.newPullParser();p.setFeature(org.xmlpull.v1.XmlPullParser.FEATURE_PROCESS_DOCDECL,false);p.setInput(new StringReader(raw));for(int e=p.next();e!=org.xmlpull.v1.XmlPullParser.END_DOCUMENT;e=p.next())if(e==org.xmlpull.v1.XmlPullParser.START_TAG){if(p.getDepth()!=1||!"LL".equalsIgnoreCase(p.getName())||p.getAttributeCount()>5000)throw new IOException("Invalid enumeration");ll=new JSONObject();for(int i=0;i<p.getAttributeCount();i++)ll.put(p.getAttributeName(i),p.getAttributeValue(i));}}
  if(ll==null||!"dev/sps/enumdev".equals(ll.optString("control").replaceFirst("^/",""))||!"200".equals(ll.optString("Code",ll.optString("code"))))throw new IOException("Unbound enumeration");JSONArray out=new JSONArray();Map<String,List<JSONObject>> seen=new HashMap<>();Iterator<String> keys=ll.keys();while(keys.hasNext()){String k=keys.next();if(!k.matches("n[1-9][0-9]{0,3}"))continue;String name=ll.optString(k).trim(),uuid=ll.optString("u"+k.substring(1)).toLowerCase(Locale.ROOT);if(name.isEmpty()||!uuid.matches("[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{16}"))continue;if(out.length()>=300)throw new IOException("Too many devices");JSONObject item=new JSONObject().put("name",name.substring(0,Math.min(160,name.length()))).put("id",localId(uuid));seen.computeIfAbsent(uuid,k2->new ArrayList<>()).add(item);out.put(item);}for(List<JSONObject> group:seen.values())if(group.size()>1)for(JSONObject item:group)item.put("identityAmbiguous",true);return out;
 }
 private static String attribute(org.xmlpull.v1.XmlPullParser p,String key){for(int i=0;i<p.getAttributeCount();i++)if(key.equalsIgnoreCase(p.getAttributeName(i))){String s=p.getAttributeValue(i);return s.substring(0,Math.min(s.length(),160));}return "";}
 private void wireConfigResult(String ticket,String raw){
  if(ticket!=null)js("window.receiveWireConfig&&window.receiveWireConfig("+JSONObject.quote(ticket)+","+(raw==null?"null":JSONObject.quote(raw))+")");
 }
 @Override protected void onActivityResult(int request,int status,Intent data){
  super.onActivityResult(request,status,data);
  final String wireTicket=request==WIRE_CONFIG_IMPORT?pendingWireConfigTicket:null;
  if(request==WIRE_CONFIG_IMPORT)pendingWireConfigTicket=null;
  if(status!=RESULT_OK||data==null||data.getData()==null){if(request==EXPORT)pendingReport=null;if(request==WIRE_CONFIG_IMPORT)wireConfigResult(wireTicket,null);return;}final android.net.Uri uri=data.getData();
  if(request==IMPORT||request==COMPARE||request==LOG){worker.execute(()->{try{InputStream in=getContentResolver().openInputStream(uri);if(in==null)throw new IOException();String text=request==LOG?DiagnosticBody.completeLog(in).text:read(in,MAX_FILE);if(request==LOG)logResult("ok","Manuálne importovaný log.",text);else js("window.receiveFile("+JSONObject.quote(request==COMPARE?"compare":"base")+","+JSONObject.quote(text)+")");}catch(Exception e){if(request==LOG)logResult("error","Nepodarilo sa načítať log (max. 8 MiB alebo časový limit).","");else error("Nepodarilo sa načítať súbor.");}});}
  else if(request==WIRE_CONFIG_IMPORT&&wireTicket!=null){worker.execute(()->{try(InputStream in=getContentResolver().openInputStream(uri)){if(in==null)throw new IOException();wireConfigResult(wireTicket,read(in,2*1024*1024));}catch(Exception e){wireConfigResult(wireTicket,null);}});}
  else if(request==AGENT_IMPORT||request==BACKUP_IMPORT){worker.execute(()->{try(InputStream in=getContentResolver().openInputStream(uri)){if(in==null)throw new IOException();String raw=read(in,request==AGENT_IMPORT?1500000:5*1024*1024);js("window.receiveDiagnosticImport&&window.receiveDiagnosticImport("+JSONObject.quote(request==AGENT_IMPORT?"agent":"backup")+","+JSONObject.quote(raw)+")");}catch(Exception e){error("Diagnostický import sa nepodarilo načítať.");}});}
  else if(request==EXPORT){String text=pendingReport;pendingReport=null;if(text==null)return;worker.execute(()->{try(OutputStream out=getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException();out.write(text.getBytes(StandardCharsets.UTF_8));runOnUiThread(()->android.widget.Toast.makeText(this,"Report uložený",android.widget.Toast.LENGTH_SHORT).show());}catch(Exception e){error("Export sa nepodaril.");}});}
 }
 @Override protected void onResume(){super.onResume();foreground=true;}
 @Override protected void onPause(){foreground=false;if(debugActive)stopDebug("Aplikácia prešla na pozadie; príjem zastavený.");cancelLiveRetry();if(smartWatch!=null)stopSmartWatch("Aplikácia prešla na pozadie; sledovanie zastavené.");monitoring.set(false);LiveSocket s=liveSession;if(s!=null)s.stop();super.onPause();}
 @Override protected void onDestroy(){stopDebug("Príjem ukončený.");logTransfer.clear();logTransferHandler.removeCallbacksAndMessages(null);cancelLiveRetry();smartWatch=null;smartHandler.removeCallbacksAndMessages(null);lanLogin=null;monitoring.set(false);LiveSocket s=liveSession;if(s!=null)s.stop();worker.shutdownNow();if(web!=null){web.removeJavascriptInterface("NativeDiagnostic");web.destroy();web=null;}super.onDestroy();}
}
