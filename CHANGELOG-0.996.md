# 0.996 Alpha — Mobile Service Toolbox
- Dashboard: dedicated service toolbox, responsive shortcut cards, existing 16 modules retained.
- Android passive UDP receiver: explicit start, private LAN and API identity check, bound local network/socket and source IPv4, 10 minutes / 5000 packets, capped packet and queue sizes, stop on pause and network change. UDP payload source is not authenticated. No outgoing debug commands.
- Protocol Center: receive counts, text-only heuristic labels, search, severity-like indicators, auto-scroll, bounded console, manual text import, counts-only export. Unknown and multiple matches remain explicit.
- Config activation: set destination IP/port and duration manually using Diagnostics > Debug Information. Default UDP 7777. No public activation command verified. Binary debug formats, live protocol-specific counters, physical topology, automatic SD test, firmware operations, full file browser and PLC editing are not implemented.
- New tests cover text classification and passive receiver queue/sender policy. Real hardware and CI build must pass independently. No production claim.
- Official reference: https://www.loxone.com/enen/kb/loxone-monitor/
