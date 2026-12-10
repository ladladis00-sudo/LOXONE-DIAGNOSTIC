# 1.0 RC6 — field feedback
- Energy audit now excludes unrelated lighting duplicates; duplicate detail includes room label; isConfigured=false energy flags are review items, not confirmed failures.
- Energy tabs: project audit, manual balance, WSS; sensor tabs: one-off read, live session, expert lab; responsive mapping controls and prerequisites, SD shortcuts to logs and Explorer.
- Explicit original log excerpts by numeric code (first two and latest non-acknowledged, bounded, transient only); no export, no guessed meaning. Clear on new log. CPU >=85% visibly highlighted as app heuristic with performance monitor shortcut. Metric-specific help.
- Debug receiver no longer reports background interruption if it was never running; port and filters collapsed.
- New synthetic tests and adapted screenshots. RC5 #122 passed; RC6 and actual hardware remain unverified. No new write operations.
