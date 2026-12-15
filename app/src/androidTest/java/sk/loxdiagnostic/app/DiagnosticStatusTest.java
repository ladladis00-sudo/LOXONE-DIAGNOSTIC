package sk.loxdiagnostic.app;

import org.json.JSONArray;
import org.json.JSONObject;
import java.lang.reflect.Method;

public class DiagnosticStatusTest extends junit.framework.TestCase {
 private JSONArray parse(String xml)throws Exception{
  Method method=MainActivity.class.getDeclaredMethod("parseDevices",String.class);
  method.setAccessible(true);
  return (JSONArray)method.invoke(null,xml);
 }
 public void testUnusedKnxCannotBeAssumedButOtherOfflineDevicesStayFaults()throws Exception{
  JSONArray rows=parse("<Status><Miniserver><Extension Name=\"KNX/EIB\" Online=\"False\" Version=\"0.0.0.0\" Serial=\"12:34:56:78:9A:01\"/><Extension Name=\"DEMO Relay\" Online=\"0\" Version=\"0.0.0.0\" Serial=\"12:34:56:78:9A:02\"/></Miniserver></Status>");
  assertEquals(2,rows.length());JSONObject knx=rows.getJSONObject(0),relay=rows.getJSONObject(1);
  assertEquals("review",knx.getString("status"));assertEquals("offline",knx.getString("reportedState"));
  assertEquals("knx",knx.getString("interfaceFamily"));assertEquals("0.0.0.0",knx.getString("reportedVersion"));
  assertFalse(knx.getString("value").contains("Link"));assertFalse(knx.getString("value").contains("Firmvér"));
  assertEquals("fault",relay.getString("status"));assertFalse(relay.has("interfaceFamily"));
 }
 public void testDuplicateKnxIdentityRemainsAmbiguous()throws Exception{
  JSONArray rows=parse("<Status><Miniserver><Extension Name=\"KNX/EIB A\" Online=\"False\" Serial=\"12:34:56:78:9A:01\"/><Extension Name=\"KNX/EIB B\" Online=\"True\" Serial=\"123456789a01\"/></Miniserver></Status>");
  assertEquals(2,rows.length());for(int i=0;i<rows.length();i++){JSONObject row=rows.getJSONObject(i);assertEquals("unverified",row.getString("status"));assertTrue(row.getBoolean("identityAmbiguous"));assertFalse(row.has("key"));}
 }
 public void testNestedLinkAirAndExplicitSerialRecordsExcludeInputs()throws Exception{
  JSONArray rows=parse("<Status><Miniserver><Extension Name=\"DEMO KNX\" Online=\"0\"/><Link><Extension Name=\"DEMO Base\" Serial=\"11223344\" Online=\"1\"><Air><Device Name=\"DEMO Sensor\" Serial=\"11223345\" Online=\"0\"/></Air></Extension><LegacyModule Name=\"DEMO Relay\" Serial=\"11223346\" Online=\"1\"/></Link><Inputs><Device Name=\"DEMO input\" Serial=\"11223347\" Online=\"1\"/></Inputs></Miniserver></Status>");
  assertEquals(4,rows.length());assertEquals("DEMO Base",rows.getJSONObject(2).getString("parentName"));assertEquals("Air",rows.getJSONObject(2).getString("bus"));assertEquals("fault",rows.getJSONObject(2).getString("status"));
 }
 private JSONArray collect(final java.util.Map<String,JSONObject> responses,final java.util.List<String> calls)throws Exception{
  Class<?> reader=Class.forName("sk.loxdiagnostic.app.MainActivity$StatusRead"),credentials=Class.forName("sk.loxdiagnostic.app.MainActivity$Credentials");
  Object proxy=java.lang.reflect.Proxy.newProxyInstance(reader.getClassLoader(),new Class<?>[]{reader},(p,m,a)->{String path=(String)a[0];calls.add(path);return responses.get(path);});
  Method method=MainActivity.class.getDeclaredMethod("checksForExtensions",JSONArray.class,reader,credentials);method.setAccessible(true);JSONArray checks=new JSONArray();java.util.concurrent.atomic.AtomicReference<MainActivity> activity=new java.util.concurrent.atomic.AtomicReference<>();androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().runOnMainSync(()->activity.set(new MainActivity()));method.invoke(activity.get(),checks,proxy,null);return checks;
 }
 public void testPartialFirstResponseDoesNotStopRicherSourceAndPlcRead()throws Exception{
  java.util.Map<String,JSONObject> responses=new java.util.HashMap<>();java.util.List<String> calls=new java.util.ArrayList<>();
  responses.put("/status",new JSONObject().put("http",200).put("body","<Status><Miniserver><Extension Name=\"DEMO A\" Serial=\"12:34:56:78\" Online=\"1\"/></Miniserver></Status>"));
  responses.put("/data/status",new JSONObject().put("http",200).put("body","<Status><Miniserver><Link><Extension Name=\"DEMO A\" Serial=\"12345678\" Online=\"1\"/><Extension Name=\"DEMO B\" Serial=\"12345679\" Online=\"0\"/></Link></Miniserver></Status>"));
  responses.put("/dev/sps/enumdev",new JSONObject().put("http",200).put("body","<LL control=\"dev/sps/enumdev\" Code=\"200\" n1=\"DEMO PLC\" u1=\"11111111-2222-3333-4444444444444444\"/>"));
  JSONArray rows=collect(responses,calls);assertEquals(3,calls.size());assertEquals(4,rows.length());assertEquals(2,rows.getJSONObject(1).getJSONArray("sources").length());assertEquals(1,rows.getJSONObject(3).getJSONArray("inventoryRows").length());
  responses.get("/data/status").put("body","<Status><Miniserver><Extension Name=\"DEMO A\" Serial=\"12345678\" Online=\"0\"/></Miniserver></Status>");rows=collect(responses,new java.util.ArrayList<>());assertTrue(rows.getJSONObject(1).getBoolean("observationConflict"));assertEquals("unverified",rows.getJSONObject(1).getString("status"));
 }
 public void testAuthenticationStopsFurtherInventoryRequests()throws Exception{
  java.util.Map<String,JSONObject> responses=new java.util.HashMap<>();java.util.List<String> calls=new java.util.ArrayList<>();responses.put("/status",new JSONObject().put("http",401));JSONArray rows=collect(responses,calls);assertEquals(1,calls.size());assertEquals("auth",rows.getJSONObject(0).getString("status"));
 }
 public void testPlcEnumerationBindingAndDuplicates()throws Exception{
  Method method=MainActivity.class.getDeclaredMethod("parsePlcDevices",String.class);method.setAccessible(true);JSONArray rows=(JSONArray)method.invoke(null,"<LL control=\"dev/sps/enumdev\" Code=\"200\" n1=\"DEMO A\" u1=\"11111111-2222-3333-4444444444444444\" n2=\"DEMO B\" u2=\"11111111-2222-3333-4444444444444444\"/>");assertEquals(2,rows.length());for(int i=0;i<2;i++)assertTrue(rows.getJSONObject(i).getBoolean("identityAmbiguous"));
  try{method.invoke(null,"<LL control=\"dev/sps/enumin\" Code=\"200\"/>");fail("foreign endpoint accepted");}catch(java.lang.reflect.InvocationTargetException expected){}
 }
}
