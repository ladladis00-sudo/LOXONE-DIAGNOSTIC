# LOXONE DIAGNOSTIC 0.30 Alpha — beta gate

## Required before paid distribution

- Physical Android tests on Gen.1 and Gen.2; repeat LAN discovery, login, config, CPU/heap, status XML, log and sensor state query; test offline and wrong credentials.
- Remote: TLS trust and destination identity tests; VPN route isolation; independent review and real firmware verification of legacy RSA/AES-CBC token flow. Experimental legacy disabled by default; do not enable publicly as production security.
- Implement authenticated WebSocket transport, event filtering, lifecycle and resource limits; decoder alone is not live telemetry. No direct competing Modbus sessions.
- Verify energy units, signs and metering boundaries; manual AC balance is not automatic Huawei diagnosis.
- Full SK/CS/EN/DE translation (navigation only today), accessibility, phone/tablet/TV focus and screen layout, reduced motion.
- Check Android PDF print output and privacy of report contents. User consent and appropriate retention/deletion controls.
- Security review of native bridge, external addresses, cryptography, network behavior, storage and exported files. Remove test-only capabilities from production or clearly gate them.
- Legal/trademark review, privacy policy, Google Play Data Safety, signing, release packaging and billing. No PRO entitlement or payments implemented.

## Automated checks

Use Actions: JS tests, Java policy/crypto fixture tests, offline Chrome integration and Android debug assembly. Passing these is not physical validation or a security audit. No private customer data in repository.

## 0.40 checkpoint
Implemented experimental TLS-only WSS client, state mapping and energy diagram, session hardening, report CSV, light theme and partial localized controls. Unit and browser fixtures are not real server evidence. Gen.1 WSS, verified remote cipher, independent review, full translations, actual SD wear trends, full .Loxone/TechReport parsing, billing and device testing remain open. No production release approval.
