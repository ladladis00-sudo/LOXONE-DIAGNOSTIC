# 1.0 RC9 — 1-Wire inventory
- Hardware Doctor shortcut and two documented read-only PLC enumeration endpoints, through existing identity-bound native service.
- Structured JSON/XML candidate inventory. Distinct explicitly labelled 64-bit ROM identifiers with valid Dallas CRC and known family count as observed IDs only; inputs without ROM remain candidates. UUIDs are not physical serials. Total physical count remains unknown; no bus scan, polling or writes.
- Separate historical log input count, no raw identifiers in inventory summary. Synthetic tests only; actual firmware response shapes need validation. RC8 build #127 successful.
Sources: https://www.loxone.com/enen/kb/web-services/ ; https://www.loxone.com/enen/kb/1-wire-extension/
