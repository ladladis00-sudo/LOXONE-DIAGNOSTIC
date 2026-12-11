# 1.0 RC11 — Multi-source hardware evidence
- Read existing PLC device/input endpoints and /data/status, preserving identity guard and no write operations.
- Show coverage per endpoint including HTTP code; absent read distinct from no hardware. Recognize explicit 1-Wire Extension status in returned XML, deduplicate serials without exposing them.
- Use only a visualization project loaded from the same verified installation for separate explicit candidate definitions. Never count project UUIDs as physical ROMs.
- Parse nested JSON/XML LL values and expand indexed fields with bounded processing.
- Redacted export includes per-source coverage, extension observations and project counts, not raw names or serials. Total physical sensor count is still unknown without validated full inventory.
- RC10 #129 succeeded and published; RC11 automated and physical tests pending.
Reference: https://www.loxone.com/enen/kb/web-services/
