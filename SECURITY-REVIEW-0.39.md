# Targeted engineering review 0.39 (not independent audit)
Scope: app-layer code and existing controls, not penetration testing or verified hardware support.
- WSS: platform TLS validation, no redirect/proxy/fallback, same target identity before authentication, short-lived JWT, fixed commands, network/target guard, expiry and timeout, bounded parsed payload/state queue. On a lost connection token revocation may be impossible; short-lived token is not a guarantee of deletion. No secrets in callback messages.
- Legacy Gen.1: experimental, explicit session opt-in, trusted local key pairing. CBC/PKCS1 protocol is not TLS and lacks modern authenticated encryption guarantees. VPN preferred; review and physical test before release.
- Local HTTP Basic remains unencrypted inside trusted LAN, consent and minimal-rights account required. No cloud Basic over public HTTP.
- WebView asset-only bridge, no file/network loading, safe textContent rendering. Native file picker user initiated. Do not treat an untrusted imported file as verified device identity.
- CSV formula-prefix mitigation; verify report contents before sharing. Local profiles/scan history contain private data and are not backed up by Android.
- Remaining risks: independent security review, full native concurrency model, actual server protocol and adversarial large-frame tests (OkHttp may allocate before app bounds), dependency scan incl OkHttp/Kotlin, VPN route and TLS trust tests, Android storage and physical UI. No claim of passing penetration testing.
