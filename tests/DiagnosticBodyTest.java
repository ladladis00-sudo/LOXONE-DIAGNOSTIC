package sk.loxdiagnostic.app;
import java.io.*;
import java.nio.charset.StandardCharsets;
public final class DiagnosticBodyTest{
 public static void main(String[] args)throws Exception{
  DiagnosticBody.Log a=read("first\nsecond\nlast",12,100);if(!a.partial||!a.text.equals("last")&&!a.text.equals("second\nlast"))throw new AssertionError(a.text);
  if(!DiagnosticBody.xml("<Status/>".getBytes(StandardCharsets.UTF_16LE)).equals("<Status/>")||!DiagnosticBody.xml("<Status/>".getBytes(StandardCharsets.UTF_16)).equals("<Status/>"))throw new AssertionError("XML UTF16");
  DiagnosticBody.Log b=read("\uFEFFabc\nxyz",64,100);if(b.partial||!b.text.equals("abc\nxyz"))throw new AssertionError("BOM");
  try{read("abcdefghijklmnop",4,10);throw new AssertionError("limit");}catch(DiagnosticBody.TooLarge expected){}
  DiagnosticBody.Log html=read("<html>\n"+"x\n".repeat(20),12,100);if(!html.text.isEmpty())throw new AssertionError("truncated markup");
  DiagnosticBody.Log whole=DiagnosticBody.completeLog(new ByteArrayInputStream(("early\n"+"x".repeat(2019188)+"\nlast").getBytes(StandardCharsets.UTF_8)));if(whole.partial||!whole.text.startsWith("early")||!whole.text.endsWith("last")||whole.bytes<=2000000)throw new AssertionError("complete log");
  String many="x\n".repeat(22000);DiagnosticBody.Log c=read(many,100000,100000);if(!c.partial||c.text.split("\\n",-1).length>20000)throw new AssertionError("line cap");
 }
 static DiagnosticBody.Log read(String s,int w,int max)throws Exception{return DiagnosticBody.log(new ByteArrayInputStream(s.getBytes(StandardCharsets.UTF_8)),w,max);}
}
