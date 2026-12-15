# Mobile owner workspace

Visual thesis: a calm, readable working surface with large touch targets, a single teal action accent and plain rows instead of a dashboard mosaic.

Content plan: current observation and its age; one primary diagnostic action; a short path for capturing an active problem; independently saved service records; access to detailed tools.

Interaction thesis: a short workspace entrance, clear pressed/focus states, and a restrained progress transition. Respect reduced motion. Show old observations as old, never as live status.

The home workspace reuses existing diagnostic commands and authentication. Explicitly starting a check follows the existing scan/log workflow. Capture records phone time separately from unzoned Miniserver log time. It does not infer a past outage's cause, silently start Black Box, or issue device writes.

Saved records contain fixed symptom labels, timestamps, bounded status/metric summaries and source coverage. They exclude addresses, credentials, raw messages, device names and exported installation identities. Each record is independent; current data is never added to an older incident. Only sources observed during the capture, with matching installation identity, can enter its evidence.

## Behavior

- The mobile workspace is the default home. Advanced mode reveals the existing home tools, with a direct return button.
- The status distinguishes no verified identity, observations older than five minutes, reported faults and partial coverage. Failed or foreign identity clears the mobile measurements. A valid API reply is not proof that physical buttons, scripts or actuators respond.
- **Skontrolovať dom** invokes the existing user-initiated scan/log workflow. It preserves native authentication, target and concurrency guards. It can require the user to select a discovered Miniserver or complete the native login.
- Automatic capture currently uses the local workflow. A selected remote profile opens the existing remote check; it does not reuse an older local scan or imply support for remote log download. Manual observations remain available.
- **Práve niečo nefunguje** opens symptom selection. **Zachytiť stav a uložiť** invokes the same workflow and saves its available bounded results. **Uložiť iba moje pozorovanie** records a manual symptom even offline, without borrowing earlier measurements.
- First-time discovery can bind a capture only after fresh identity verification. Changing an already selected target stops the capture and excludes evidence. Cancelled or expired runs remain labelled; completing the workflow does not imply a successful or complete diagnostic result.
- The source window starts when the user requests capture. Only a matching scan and log loaded during that run can enter its evidence. Log counts describe historical records across the loaded file, not events proven to occur during the phone-time capture.
- Twelve independent canonical summaries are retained in WebView/browser local storage. Storage failure is reported and an immediate export remains available. Removing a record is explicit. They are separate from the existing native scan history and native backup categories.
- Existing incident investigation, 1-Wire workflow, recommendations and Black Box settings remain accessible. Navigating to Black Box does not start it. Its API observations alone do not measure physical button response.

## Validation and release boundary

Synthetic unit and browser tests cover source age/identity, missing and invalid values, manual-only records, source time windows, retention/redaction, existing-workflow integration, discovery, destination changes, cancellation and responsive navigation. This is a local development feature; real Android/Miniserver compatibility and sustained background operation still need field validation.
