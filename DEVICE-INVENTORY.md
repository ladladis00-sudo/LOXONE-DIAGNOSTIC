# RC93 device workspace

The previous native scan returned after its first nonempty status document and only recognized direct `Miniserver/Extension` children. RC93 collects both documented status paths, traverses nested groups and recognizes Extension nodes and explicit serial/state records outside I/O subtrees. It also reads the documented PLC device enumeration. The existing final identity/network verification still gates publication of the whole scan.

Canonical serial hashes merge observations across status sources. Existing history keys retain their original hashing. Same-source duplicate serials remain ambiguous; conflicting online/offline observations become unverified. Missing serials are never joined by name. An authentication failure stops further inventory requests. Each source reports its own outcome and recognized count, including unsupported/empty responses.

The new owner device workspace has local search, combined state filters, explicit parent groups, reported type, firmware and source details. Home links directly to the list beside its three compact system readings. PLC UUIDs are not hardware serials: PLC entries remain a separate list and do not establish online state. No counts claim full installation coverage. Missing Air, Tree or 1-Wire entries are not classified as offline.

## Config project import

An independent local `.Loxone` XML import lists supported definitions from ControlList schemas observed locally: Miniserver, KNX interface, 1-Wire/DMX/Air Base/Extension modules, Air devices, 1-Wire sensors and DMX definitions. I/O channels are excluded; DMX definitions have their own count. Unsupported serial-bearing types are counted explicitly. This is saved configuration, never a current device observation, and is not automatically bound or merged with the selected installation. Tree project types remain unverified.

The existing bounded Android document picker is reused with separate callback tickets. The source text is discarded after parsing. The session model retains labels, type and hierarchy only; no serial, ROM, UUID, IP, credential fields or raw document. Imports are clearable, session-only and absent from published fixtures and automatic reports. XML has a 2 MiB limit, DTD/entity/namespace rejection and existing depth/node limits.

## Observed versus unverified

On 15 December, the connected Config Device Status view showed four Extensions, two Air devices and seven 1-Wire definitions. One Air device was reported offline; one 1-Wire definition was unlearned. Reception ages were displayed, but old reception alone is not proof of failure. No tests, pairing, wakeup, refresh, writes or live control were activated. Customer labels, identifiers and screenshots are omitted.

Existing local projects independently confirmed the listed ControlList type/channel distinctions. Three direct unauthenticated API reads returned HTTP 401; no credentials were extracted or tried. Consequently actual authenticated enumdev payload shape and complete inventory coverage on this installation remain field-validation requirements. Synthetic XML/LL coverage does not replace that check.

Sources: [documented Web Services](https://www.loxone.com/enen/kb/web-services/), [Device Status](https://www.loxone.com/cscz/kb/status-zarizeni/), [offline diagnostics](https://www.loxone.com/enen/kb/device-offline-diagnostics/). Device enumeration is observation; Config's active discovery, learning, identification and repair commands are not implemented here.

## Validation

JavaScript model/browser tests cover nested status records, I/O exclusion, canonical duplicates, separate PLC inventory, target invalidation, combined filters, source coverage, navigation, project/channel separation, native picker routing, clearing and secret-field exclusion. Native instrumentation tests cover nested Link/Air, partial-first source aggregation, canonical merge, conflicting observations, auth stopping and bound enumeration/duplicates. Android emulator results and physical Miniserver acceptance are separate checks.
