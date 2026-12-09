# 0.950 — distribution preparation

## Test delivery
Install the debug APK published by a successful 0.950 CI run. Verify its SHA-256 file. This is a test prerelease, not a paid product; signing keys may vary by CI run. Export local data before replacing an incompatible debug-signed package. Do not distribute raw customer logs.

## Draft store listing (SK)
Name working draft: LOXONE DIAGNOSTIC (independent utility; trademark approval pending).
Short description: Diagnostika inteligentnej inštalácie, história a servisné protokoly.
Description: Overte dostupné údaje Miniservera, analyzujte systémové logy, porovnajte servisné kontroly a sledujte lokálnu dostupnosť v Black Box. Funkcie závisia od firmvéru, oprávnení a sprístupnených projektových stavov. Aplikácia nevykonáva automatické opravy a nenahrádza odbornú diagnostiku. Nejde o oficiálny produkt Loxone.
Do not claim universal device compatibility, guaranteed 24/7 monitoring, automatic physical topology, or certified fault detection.

## Release checklist
- Obtain permission to use branding or select an independent compliant name.
- Confirm publisher identity/contact and final privacy policy; complete Play declarations.
- Decide production application ID and versioning before first commercial release.
- Create owner-controlled signing/upload key; keep secrets outside source control. Configure release signing only through protected CI secrets and verify certificate fingerprints.
- Produce and verify release AAB; run internal/closed testing on Gen.1/Gen.2, Android and TV. Do not treat debug APK as production distribution.
- Verify current Play target API and billing requirements before submission. No payments, entitlement enforcement or developer account setup is active in 0.950.
- Define support, rollback, migration, crash response and license handling. Complete independent security review before commercial distribution.

## Field acceptance
Use FIELD-VALIDATION.md. Record actual firmware, route, response category and test result. Support export is redacted by design. Do not treat missing data as a zero, an unknown endpoint as a broken device, or co-occurrence as proof of cause.