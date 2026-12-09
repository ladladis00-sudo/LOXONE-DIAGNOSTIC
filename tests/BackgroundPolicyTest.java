package sk.loxdiagnostic.app;
public final class BackgroundPolicyTest{
 public static void main(String[] args){String id="a".repeat(64);if(!BackgroundPolicy.target("192.168.1.1",80,id,24)||BackgroundPolicy.target("8.8.8.8",80,id,24)||BackgroundPolicy.target("192.168.1.1",0,id,24)||BackgroundPolicy.target("192.168.1.1",80,id,48)||BackgroundPolicy.target("192.168.1.1",80,"bad",4))throw new AssertionError("target");if(!BackgroundPolicy.expired(100,14400100,4)||BackgroundPolicy.expired(100,1000,4)||!BackgroundPolicy.gap(100,150101)||BackgroundPolicy.gap(100,60100))throw new AssertionError("time");}
}
