package sk.loxdiagnostic.app;
import java.util.Locale;
public final class ScanIntegrity{
 private ScanIntegrity(){}
 /** Canonicalization is only for detecting duplicate rows; existing stored identity keys are unchanged. */
 public static String serialGroup(String value){String raw=value==null?"":value.trim();String candidate=raw.replace(":","").replace("-","");return candidate.matches("(?i)[0-9a-f]{6,32}")?candidate.toUpperCase(Locale.ROOT):raw;}
}
