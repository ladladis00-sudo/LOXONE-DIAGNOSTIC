# 0.250 Alpha — integrated development checkpoint
Baseline 0.231 build 72. This is a combined milestone, not 19 separately completed releases.

Implemented:
- Connection Center on dashboard: remembered selection of existing non-secret profile; explicit one-tap LAN scan or remote identity recheck then diagnostic/WSS login. Existing HTTPS vault reused only for matching identity and origin. No automatic connection on application launch.
- Current verified HTTPS account removal, with confirmation; regular global forget remains available.
- Live channel sets: six slot IDs saved locally for a verified WSS identity, revalidated on explicit load; no credentials or sampled values in presets.
- Energy analytics: averages of last-observed daily counter readings for current/previous periods, coverage, CSV paired reading export. Missing days stay missing; not actual daily totals.
- Explicit export of selected local record categories; does not read credential vault, legacy pairings or tokens. May contain private data in notes/records; no import/restore yet.
- Stale energy screen refresh without additional network requests, graph clear/focus corrections, partial new control translations, compact profile UI.
- 0.250 versioned APK, browser/Java/JS test pipeline and existing screenshots.

Remaining: actual device login/Keystore tests, firmware and long-session validation, automatic bounded reconnect (manual retry only), real additional bus enumeration and vendor formats, full translation, backup restore, independent security/dependency review and production signing/billing. No new Miniserver control endpoints. Build/release status must be checked in CI.
