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
 private static final int IMPORT=100,COMPARE=101,EXPORT=102,MAX_FILE=15*1024*1024;
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private WebView web;
 private String pendingReport;
 @Override public void onCreate(Bundle state){
  super.onCreate(state);web=new WebView(this);web.setBackgroundColor(0xff0d141c);
  web.setFocusable(true);web.setFocusableInTouchMode(true);
  if(android.os.Build.VERSION.SDK_INT>=28)web.getSettings().setSafeBrowsingEnabled(true);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setBlockNetworkLoads(true);s.setDomStorageEnabled(false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return !PAGE.equals(r.getUrl().toString());}
   @Override public boolean shouldOverrideUrlLoading(WebView w,String url){return !PAGE.equals(url);}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){if(PAGE.equals(r.getUrl().toString()))return null;return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));}
  });
  web.addJavascriptInterface(new Bridge(),"NativeDiagnostic");setContentView(web);web.loadUrl(PAGE);
 }
 private void js(String code){runOnUiThread(()->{if(!isFinishing()&&web!=null)web.evaluateJavascript(code,null);});}
 private void error(String msg){js("window.receiveError("+JSONObject.quote(msg)+")");}
 private void result(boolean ok,String msg){js("window.receiveProbe("+ok+","+JSONObject.quote(msg)+")");}
 private static String read(InputStream in,int max)throws IOException{
  try(InputStream input=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[8192];int n;while((n=input.read(b))!=-1){if(out.size()+n>max)throw new IOException("Odpoveď príliš veľká");out.write(b,0,n);}return out.toString(StandardCharsets.UTF_8.name());}
 }
 private class Bridge {
  @JavascriptInterface public void pickFile(String kind){runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("*/*");i.addCategory(Intent.CATEGORY_OPENABLE);try{startActivityForResult(i,"compare".equals(kind)?COMPARE:IMPORT);}catch(Exception e){error("Výber súboru nie je dostupný. Vložte JSON text.");}});}
  @JavascriptInterface public void saveReport(String report){runOnUiThread(()->{if(report==null||report.length()>MAX_FILE){error("Report je príliš veľký.");return;}pendingReport=report;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_TITLE,"lox-diagnostic-report.json");try{startActivityForResult(i,EXPORT);}catch(Exception e){pendingReport=null;error("Export súboru nie je dostupný.");}});}
  @JavascriptInterface public void printReport(){runOnUiThread(()->{try{PrintManager pm=(PrintManager)getSystemService(PRINT_SERVICE);pm.print("Loxone Diagnostic",web.createPrintDocumentAdapter("Loxone Diagnostic"),null);}catch(Exception e){error("Tlač nie je dostupná.");}});}
  @JavascriptInterface public void discover(){worker.execute(()->discoverLocal());}
  @JavascriptInterface public void inspect(String ip,int port){worker.execute(()->inspectLocal(ip,port));}
  @JavascriptInterface public void probe(String ip){worker.execute(()->{try{Lan l=lan();if(l==null)throw new IOException();JSONObject id=identity(l,ip,80,4000);if(id==null)throw new IOException();result(true,"API odpovedá (200).\nVerzia: "+id.optString("version")+"\nOdozva: "+id.optLong("latency")+" ms\nOverená dostupnosť, nie stav hardvéru.");}catch(Exception e){result(false,"Miniserver sa nepodarilo overiť. Skontrolujte lokálnu IP a port 80.");}});}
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
 private JSONObject http(Lan l,String ip,int port,String path,int timeout,int max)throws Exception{
  if(l==null||!LanDiscovery.sameSubnet(l.ip,ip,l.prefix)||port<1||port>65535)throw new IOException("Outside selected LAN");
  if(!path.equals("/jdev/cfg/api")&&!path.equals("/data/LoxAPP3.json")&&!DiagnosticPolicy.PATHS.contains(path))throw new IOException("Path not allowed");
  HttpURLConnection c=(HttpURLConnection)l.network.openConnection(new URL("http://"+ip+":"+port+path),java.net.Proxy.NO_PROXY);
  try{c.setInstanceFollowRedirects(false);c.setConnectTimeout(timeout);c.setReadTimeout(timeout);c.setRequestMethod("GET");c.setRequestProperty("Accept","application/json");c.setRequestProperty("Connection","close");int status=c.getResponseCode();JSONObject r=new JSONObject();r.put("http",status);if(status==200)r.put("body",read(c.getInputStream(),max));return r;}finally{c.disconnect();}
 }
 private JSONObject identity(Lan l,String ip,int port,int timeout)throws Exception{
  long start=System.nanoTime();JSONObject response=http(l,ip,port,"/jdev/cfg/api",timeout,65536);if(response.optInt("http")!=200)return null;
  JSONObject ll=new JSONObject(response.optString("body")).optJSONObject("LL");if(ll==null||!"200".equals(ll.optString("Code",ll.optString("code")))||!DiagnosticPolicy.isApiControl(ll.optString("control")))return null;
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
 private void inspectLocal(String ip,int port){
  JSONArray checks=new JSONArray();Lan l=lan();
  try{JSONObject id=identity(l,ip,port,2500);if(id==null)throw new IOException("Identity not verified");
   JSONObject ok=new JSONObject();ok.put("name","Identita API");ok.put("status","ok");ok.put("value","Firmvér "+id.optString("version")+", odozva "+id.optLong("latency")+" ms");checks.put(ok);
   for(String path:DiagnosticPolicy.PATHS){JSONObject check=new JSONObject();check.put("name",path.substring(path.lastIndexOf('/')+1));
    try{JSONObject r=http(l,ip,port,path,2000,65536);int status=r.optInt("http");JSONObject ll=null;if(status==200){try{ll=new JSONObject(r.optString("body")).optJSONObject("LL");}catch(Exception ignored){}}
    String code=ll==null?"":ll.optString("Code",ll.optString("code"));String state=DiagnosticPolicy.classify(status,code);if("ok".equals(state)&&!path.substring(1).replaceFirst("^jdev/","dev/").equals(ll.optString("control").replaceFirst("^/","").replaceFirst("^jdev/","dev/")))state="unverified";
    check.put("status",state);String value=ll==null?"":ll.optString("value","");check.put("value","ok".equals(state)?value.substring(0,Math.min(500,value.length())):"HTTP "+status+(code.isEmpty()?"":" / API "+code));
    }catch(Exception e){check.put("status","unverified");check.put("value","Odpoveď nedostupná alebo nerozpoznaná.");}checks.put(check);
   }
   String configNote=" Konfigurácia vyžaduje manuálny import alebo autentifikáciu.";
   try{JSONObject r=http(l,ip,port,"/data/LoxAPP3.json",4000,MAX_FILE);if(r.optInt("http")==200){String body=r.optString("body");JSONObject doc=new JSONObject(body);if(doc.optJSONObject("controls")!=null){js("window.receiveFile('base',"+JSONObject.quote(body)+")");configNote=" Konfigurácia načítaná.";}}}catch(Exception ignored){}
   js("window.receiveHealth("+checks.toString()+","+JSONObject.quote("Iba čítanie. Hodnoty bez overených jednotiek sa nehodnotia ako porucha."+configNote)+")");
  }catch(Exception e){js("window.receiveHealth([],"+JSONObject.quote("Miniserver sa nepodarilo overiť. Stav hardvéru neznámy.")+")");}
 }
 @Override protected void onActivityResult(int request,int status,Intent data){
  super.onActivityResult(request,status,data);if(status!=RESULT_OK||data==null||data.getData()==null){if(request==EXPORT)pendingReport=null;return;}final android.net.Uri uri=data.getData();
  if(request==IMPORT||request==COMPARE){worker.execute(()->{try{InputStream in=getContentResolver().openInputStream(uri);if(in==null)throw new IOException();String text=read(in,MAX_FILE);js("window.receiveFile("+JSONObject.quote(request==COMPARE?"compare":"base")+","+JSONObject.quote(text)+")");}catch(Exception e){error("Nepodarilo sa načítať súbor.");}});}
  else if(request==EXPORT){String text=pendingReport;pendingReport=null;if(text==null)return;worker.execute(()->{try(OutputStream out=getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException();out.write(text.getBytes(StandardCharsets.UTF_8));runOnUiThread(()->android.widget.Toast.makeText(this,"Report uložený",android.widget.Toast.LENGTH_SHORT).show());}catch(Exception e){error("Export sa nepodaril.");}});}
 }
 @Override protected void onDestroy(){worker.shutdownNow();if(web!=null){web.removeJavascriptInterface("NativeDiagnostic");web.destroy();web=null;}super.onDestroy();}
}
