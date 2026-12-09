package sk.loxdiagnostic.app;
public final class RestorePolicyTest{
 public static void main(String[] args){if(!RestorePolicy.allowed("profiles",0,20,true)||!RestorePolicy.allowed("jobs",0,30,true)||RestorePolicy.allowed("history",0,1,true)||RestorePolicy.allowed("smart-events",0,1,true)||RestorePolicy.allowed("profiles",1,1,true)||RestorePolicy.allowed("profiles",0,21,true)||RestorePolicy.allowed("sd",0,1,false)||RestorePolicy.allowed(null,0,1,true))throw new AssertionError("restore scope");}
}
