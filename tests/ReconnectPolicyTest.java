package sk.loxdiagnostic.app;
public final class ReconnectPolicyTest{
 public static void main(String[] args){
  if(ReconnectPolicy.delay(0,0,true,true,true,true)!=5000||ReconnectPolicy.delay(1,10000,true,true,true,true)!=15000||ReconnectPolicy.delay(2,0,true,true,true,true)!=0)throw new AssertionError("bounded delay");
  if(ReconnectPolicy.delay(0,590000,true,true,true,true)!=0||ReconnectPolicy.delay(0,0,false,true,true,true)!=0||ReconnectPolicy.delay(0,0,true,false,true,true)!=0||ReconnectPolicy.delay(0,0,true,true,false,true)!=0||ReconnectPolicy.delay(0,0,true,true,true,false)!=0)throw new AssertionError("retry guard");
 }
}
