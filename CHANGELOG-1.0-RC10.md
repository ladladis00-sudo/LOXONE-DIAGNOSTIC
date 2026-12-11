# 1.0 RC10 — 1-Wire Doctor coverage
- Preserve full verified LL enumeration envelope, not only value field; parse candidate n/u/v indexed attributes without assuming the actual enum format.
- Explicit polling fields with units only; unknown/contradictory values remain unknown. 60-second recommendation is advisory, not a mandatory threshold.
- Same-installation exact input-label matching with historical log groups; duplicate label groups remain ambiguous. No physical device identity inferred.
- Five-minute wall-clock co-observations of distinct log input groups, capped to 30 displayed results, no causation inference.
- Redacted JSON summary with aliases, no names/ROMs/UUIDs. Existing read-only network behavior preserved.
- RC9 build #128 succeeded. RC10 tests and actual hardware validation pending.
References: https://www.loxone.com/enen/kb/web-services/ ; https://www.loxone.com/enen/kb/1-wire-extension/
