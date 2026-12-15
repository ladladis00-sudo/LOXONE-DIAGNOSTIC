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
}
