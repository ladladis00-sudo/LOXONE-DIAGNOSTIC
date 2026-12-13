# 1.0 RC31 — test infrastructure stabilization

- RC30 build #140 succeeded; emulator #30 failed at KVM setup, before running Android instrumentation.
- Detect accessible KVM and check emulator acceleration after SDK installation; attempt software emulation if unavailable. No claim that software emulation will succeed on every runner.
- Use explicit emulator port and serial, bounded boot polling and early emulator exit detection; retain boot and logcat output and report failures explicitly.
- Keep instrumentation failures visible; no success bypass. Increase timeout for slow software execution.
- Version 1.0.0-rc31 (1030); align web and APK labels. Generated embedded HTML is rebuilt by CI.
- No new network operations, automated repairs or new hardware compatibility claims. RC31 CI and field acceptance remain pending.
