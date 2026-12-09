import sk.loxdiagnostic.app.LoginPolicy;
import java.net.URI;
public class LoginPolicyTest {
 static void check(boolean b){if(!b)throw new AssertionError();}
 public static void main(String[] args)throws Exception{
  URI https=new URI("https://example.test:443"),http=new URI("http://192.168.1.2");
  check(LoginPolicy.scope(https,"a",false,false)!=null);
  check(!LoginPolicy.scope(https,"a",false,false).equals(LoginPolicy.scope(https,"b",false,false)));
  check(LoginPolicy.scope(http,"a",false,false)==null);
  check(LoginPolicy.scope(https,"a",true,false)==null);
  check(LoginPolicy.scope(https,"a",false,true)==null);
  check(LoginPolicy.validLocal(100,99,true,true,true));
  check(!LoginPolicy.validLocal(100,100,true,true,true));
  check(!LoginPolicy.validLocal(100,99,false,true,true));
  check(!LoginPolicy.validLocal(100,99,true,true,false));
  check(!LoginPolicy.validLocal(100,99,true,false,true));
  check(LoginPolicy.credentialRejected("401",3));
  check(!LoginPolicy.credentialRejected("500",3));
  check(!LoginPolicy.credentialRejected("401",5));
  System.out.println("LoginPolicy PASS");
 }
}
