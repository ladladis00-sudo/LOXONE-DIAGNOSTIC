# 1.0 RC16 — combined RC14, RC15 and RC16
- RC14: explicitly save one aggregate baseline in Android private preferences (verified installation hash, counts, times only); delete/replace controls. Compare same installation with newer non-overlapping 24-hour windows and minimum log time span. Warn about clock jumps and assignment gaps. Export excludes identity. No claim of repair or complete log coverage.
- RC15: rule-based on-device diagnostic assistant uses matching log, available inventory, CPU snapshot and batch read coverage. Suggestions with explanations and navigation, not causal inference or automatic fixes.
- RC16: five focused 1-Wire workspace tabs (inventory, values, messages, service, assistant), direct home shortcut, contextual help, responsive mobile and large-screen controls, bounded input selection scroll.
- Synthetic unit and browser regression tests. RC13 #132 passed. RC16 CI and actual device validation pending. No new remote commands or network writes.
