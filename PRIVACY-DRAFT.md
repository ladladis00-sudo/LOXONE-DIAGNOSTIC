# Privacy notice — draft for review (0.950 test build)

This document describes intended behavior of the current test build; the final notice must identify the actual publisher, contact details, legal basis, applicable jurisdictions, and any production services. Do not publish this draft as a final legal policy.

LOXONE DIAGNOSTIC is an independent, unofficial diagnostic utility. It does not operate a developer-hosted diagnostic cloud in this build. It reads supported Miniserver endpoints only after user-directed selection. It does not change automation outputs or programs.

## Data and purposes
- Installation profiles contain user-entered addresses and labels. Scans, logs, project imports, device names, sensor observations, service jobs, and diagnostic presets may reveal details about the installation and its occupants.
- Device identity hashes are pseudonymous, not anonymous. Local background samples contain hash, session, time, response category and latency. They do not contain passwords.
- Optional remembered HTTPS credentials use Android Keystore-protected storage. LAN credentials may remain in memory for the bounded session. Local HTTP Basic is not encrypted; use only a trusted network. No certificate bypass or public HTTP Basic fallback.
- The Cloud DNS lookup sends the relevant serial to Loxone's official resolver when selected. The user's Miniserver, HTTPS service or VPN receives the requests needed for the chosen connection. Platform and third-party services have their own policies.
- Logs and diagnostic files stay in local processing unless the user chooses export, print or share. Reports may contain sensitive details. Redacted summaries omit names, raw messages, addresses and serials but timestamps and counts may still be sensitive.
- No analytics or advertising SDK is intentionally integrated in this build. Production data-safety declarations must be verified against the final dependency and network audit.

## Storage and deletion
Android private app storage holds profiles, selected history, presets, service jobs and background archive. Background archive is bounded to 10,000 rows, 30 days displayed, older data pruned on the next write. Exported files remain where the user saves them. Deletion controls are available per category; device signal presets and background archive have separate deletion controls. Android app-data removal deletes local app storage but not previously exported files. Encrypted exports use a user-chosen passphrase; do not lose it.

## Permissions
Internet and network state are used to identify and contact the selected device. The connected-device foreground service and notifications support explicit background monitoring; the service is stoppable and may be interrupted by Android. No automatic boot start. Network-state permission supports the connected-device service declaration. File operations use Android's document picker. No continuous location tracking.

## Before distribution
Confirm publisher and contact, legal review, data retention and rights procedures, privacy policy hosting, Google Play Data Safety and foreground-service declarations, final dependency review, and all runtime permissions on supported Android versions.