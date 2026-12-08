package sk.loxdiagnostic.app;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import okhttp3.*;
import okio.ByteString;
import org.json.*;
/** Experimental TLS-only native read-only value-state session. No arbitrary commands from UI. */
public final class LiveSocket extends WebSocketListener {
 public interface Sink {void status(String phase,String message,boolean active);void inventory(JSONArray rows);void values(JSONArray rows);}
 private final URI origin;private final String serial;private final Sink sink;private final ScheduledExecutorService timer=Executors.newSingleThreadScheduledExecutor();
 private final OkHttpClient client=new OkHttpClient.Builder().followRedirects(false).followSslRedirects(false).connectTimeout(8,TimeUnit.SECONDS).readTimeout(0,TimeUnit.SECONDS).pingInterval(30,TimeUnit.SECONDS).build();
 private String user,password,token;private WebSocket socket;private ValueFrames.Header pending;private int step=0;private boolean finished,stopping;private long start,last;
 private final Map<String,JSONObject> allowed=new LinkedHashMap<>(),updates=new LinkedHashMap<>();
 public LiveSocket(URI o,String s,String u,String p,Sink k){origin=o;serial=s;user=u;password=p;sink=k;if(RemotePolicy.httpsOrigin(o.toString())==null)throw new IllegalArgumentException("TLS required");}
 public synchronized void start(){start=last=System.currentTimeMillis();sink.status("connecting","Nadväzujem overené WSS spojenie…",true);socket=client.newWebSocket(new Request.Builder().url(origin.toString()+"/ws/rfc6455").header("Sec-WebSocket-Protocol","remotecontrol").build(),this);timer.scheduleAtFixedRate(this::tick,1,1,TimeUnit.SECONDS);}
 private void send(String command)throws Exception{if(socket==null||!socket.send(command))throw new Exception("Send failed");}
 @Override public synchronized void onOpen(WebSocket ws,Response response){if(finished||stopping){ws.cancel();return;}socket=ws;try{if(!"remotecontrol".equals(response.header("Sec-WebSocket-Protocol")))throw new Exception();step=1;send("jdev/cfg/api");}catch(Exception e){finish("error","WSS protokol nebol potvrdený.");}}
 private static String code(JSONObject ll){return ll.optString("Code",ll.optString("code"));}
 private static JSONObject value(JSONObject ll)throws Exception{Object v=ll.opt("value");return v instanceof JSONObject?(JSONObject)v:new JSONObject(String.valueOf(v));}
 private static String control(JSONObject ll){return ll.optString("control").replaceFirst("^/","").replaceFirst("^jdev/","dev/");}
 private static boolean command(JSONObject ll,String name){String c=control(ll);return c.equals(name)||c.startsWith(name+"/");}
 private void handleText(String text)throws Exception{
  if(step==4){JSONObject cfg=new JSONObject(text);JSONObject cs=cfg.optJSONObject("controls");if(cs==null)throw new Exception("Structure unavailable");collect(cs,0);JSONArray rows=new JSONArray();for(JSONObject item:allowed.values())rows.put(item);sink.inventory(rows);step=5;send("jdev/sps/enablebinstatusupdate");return;}
  JSONObject ll=new JSONObject(text).optJSONObject("LL");if(ll==null)throw new Exception("Response unavailable");
  if(stopping){finish("closed","Relácia ukončená; zrušenie tokenu "+("200".equals(code(ll))?"potvrdené.":"nepotvrdené."));return;}
  if(!"200".equals(code(ll)))throw new Exception("Request rejected");
  if(step==1){if(!DiagnosticPolicy.isApiControl(ll.optString("control")))throw new Exception();Object raw=ll.opt("value");String sn=raw instanceof JSONObject?((JSONObject)raw).optString("snr"):DiagnosticPolicy.field(String.valueOf(raw),"snr");String fw=raw instanceof JSONObject?((JSONObject)raw).optString("version"):DiagnosticPolicy.field(String.valueOf(raw),"version");if(!serial.equals(DiagnosticPolicy.serial(sn))||!SessionPolicy.tlsLive(origin,fw))throw new Exception("Identity mismatch");step=2;sink.status("authenticating","Overujem identitu a získavam krátkodobý token…",true);send("jdev/sys/getkey2/"+LegacyCrypto.component(user));}
  else if(step==2){if(!command(ll,"dev/sys/getkey2"))throw new Exception();JSONObject ch=value(ll);String hash=LegacyCrypto.passwordHash(user,password,ch.optString("salt"),ch.optString("key"),ch.optString("hashAlg"));password=null;String u=UUID.randomUUID().toString();u=u.substring(0,23)+u.substring(24);step=3;send("jdev/sys/getjwt/"+hash+"/"+LegacyCrypto.component(user)+"/2/"+u+"/LoxDiagnostic");}
  else if(step==3){if(!command(ll,"dev/sys/getjwt"))throw new Exception();JSONObject grant=value(ll);String candidate=grant.optString("token");if(!SessionPolicy.tokenValid(candidate,grant.optLong("validUntil",-1),System.currentTimeMillis()/1000))throw new Exception("Token invalid");token=candidate;step=4;sink.status("authenticated",grant.optBoolean("unsecurePass")?"Token získaný. Miniserver hlási slabé heslo; zmeňte ho.":"Token získaný, načítavam aktuálnu vizualizáciu…",true);send("data/LoxAPP3.json");}
  else if(step==5){if(!command(ll,"dev/sps/enablebinstatusupdate"))throw new Exception();step=6;sink.status("streaming","WSS prijíma numerické stavy. Posledná udalosť nie je čas merania senzora.",true);}
 }
 private void collect(JSONObject cs,int depth)throws Exception{if(depth>32||allowed.size()>=2000)return;Iterator<String> keys=cs.keys();while(keys.hasNext()&&allowed.size()<2000){JSONObject c=cs.optJSONObject(keys.next());if(c==null)continue;JSONObject states=c.optJSONObject("states");if(states!=null){Iterator<String> it=states.keys();while(it.hasNext()&&allowed.size()<2000){String n=it.next(),id=states.optString(n).toLowerCase(Locale.ROOT);if(!DiagnosticPolicy.sensorId(id))continue;JSONObject item=allowed.get(id);if(item!=null){item.put("ambiguous",true);continue;}item=new JSONObject();item.put("uuid",id);item.put("name",cut(c.optString("name","Objekt"),160));item.put("state",cut(n,80));item.put("type",cut(c.optString("type"),80));item.put("ambiguous",false);allowed.put(id,item);}}JSONObject sub=c.optJSONObject("subControls");if(sub!=null)collect(sub,depth+1);}}
 private static String cut(String s,int n){return s.substring(0,Math.min(n,s.length()));}
 @Override public synchronized void onMessage(WebSocket ws,String text){if(finished)return;last=System.currentTimeMillis();try{byte[] b=text.getBytes(StandardCharsets.UTF_8);if(pending==null||pending.type!=0||pending.size!=b.length)throw new Exception("Header mismatch");pending=null;handleText(text);}catch(Exception e){fail();}}
 @Override public synchronized void onMessage(WebSocket ws,ByteString data){if(finished)return;last=System.currentTimeMillis();try{
  byte[] b=data.toByteArray();if(pending==null){ValueFrames.Header h=ValueFrames.header(b);if(h.estimated)return;if(h.type==5){finish("error","Miniserver hlási mimo prevádzky.");return;}if(h.type==6||h.size==0)return;pending=h;return;}
  ValueFrames.Header h=pending;pending=null;if(h.size!=b.length)throw new Exception("Payload mismatch");
  if(h.type==0){handleText(new String(b,StandardCharsets.UTF_8));return;}
  if(h.type==2&&step>=5&&!stopping){for(ValueFrames.Value v:ValueFrames.values(b)){if(!allowed.containsKey(v.id))continue;JSONObject x=new JSONObject();x.put("uuid",v.id);x.put("value",Double.isFinite(v.value)?v.value:JSONObject.NULL);x.put("receivedAt",last);updates.put(v.id,x);}}
 }catch(Exception e){fail();}}
 private synchronized void tick(){if(finished)return;long now=System.currentTimeMillis();try{if(now-start>600000){stop();return;}if(stopping)return;if(now-last>(step<6?20000:90000)){finish("error","WSS odpoveď vypršala.");return;}if(step==6&&(now-start)/1000%30==0)send("keepalive");if(!updates.isEmpty()){JSONArray a=new JSONArray();Iterator<JSONObject> it=updates.values().iterator();while(it.hasNext()){a.put(it.next());it.remove();}sink.values(a);}}catch(Exception e){fail();}}
 public synchronized void stop(){if(finished||stopping)return;stopping=true;password=null;updates.clear();if(token!=null){try{send("jdev/sys/killtoken/"+LegacyCrypto.component(token)+"/"+LegacyCrypto.component(user));timer.schedule(()->finish("closed","Relácia uzavretá; zrušenie tokenu nepotvrdené."),2,TimeUnit.SECONDS);return;}catch(Exception ignored){}}finish("closed","Relácia uzavretá.");}
 private void fail(){finish("error","WSS autentifikácia alebo protokol neprešli. Bez nešifrovaného náhradného spojenia.");}
 @Override public synchronized void onFailure(WebSocket ws,Throwable e,Response r){if(!finished)finish("error","WSS spojenie zlyhalo; certifikát, oprávnenia alebo protokol neboli potvrdené.");}
 @Override public synchronized void onClosed(WebSocket ws,int c,String reason){if(!finished)finish("closed","WSS spojenie uzavreté.");}
 @Override public synchronized void onClosing(WebSocket ws,int c,String reason){if(!finished)finish("closed","Miniserver ukončil spojenie.");}
 private synchronized void finish(String phase,String message){if(finished)return;finished=true;password=null;token=null;user=null;updates.clear();allowed.clear();timer.shutdownNow();if(socket!=null)socket.cancel();client.dispatcher().executorService().shutdown();client.connectionPool().evictAll();sink.status(phase,message,false);}
}