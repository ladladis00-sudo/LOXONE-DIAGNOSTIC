# 1.0 RC13 — Sensor value snapshot
- Select up to 12 informational controls from the same verified local project; explicit 1-Wire labels and same-installation historical label matches prioritized. Other informational controls require explicit selection.
- Native code revalidates Miniserver identity, current LoxAPP3.json, exact read-only control UUID/type and network before bounded sequential state reads. No write operations, direct bus access or continuous polling. Stop at authentication denial.
- Distinguish zero, missing, protected, unsupported and unread values. Response timestamp is not physical sample timestamp. No inferred units, device health or physical sensor identity.
- Status-only anonymous export; local screen values remain transient. Contextual help and synthetic tests added.
- RC12 #131 passed; RC13 build and physical device acceptance pending.
