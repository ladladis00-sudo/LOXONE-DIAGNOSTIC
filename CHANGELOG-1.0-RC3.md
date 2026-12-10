# 1.0 RC3 — Statistics Lab
- Historical XML from the verified System Explorer session, or explicit local pasted XML. DTD/entity declarations rejected; bounded XML length and element count; only leaf rows with attributes offered.
- Explicit row tag, timestamp attribute, numeric value attribute, decimal separator and timestamp mode. No automatic mapping or units; unknown shapes remain raw. Conflicting duplicate times excluded and reported, zeros retained unless explicitly hidden.
- Interactive time-axis point/line/bar chart, sample range, zero filter, individual sample inspection, min/max/arithmetic mean and table; large charts keep representative extrema. CSV exports selected normalized numeric data after consent.
- Local timestamp label is not UTC; no time-weighted averages, energy integration, V2 decoding or automatic control selection.
- Previous RC2 build #117 published; #118 failed Maven Central HTTP 429. Gradle retries only rate-limit failures up to three attempts.
- Synthetic unit/browser/preview tests added. Hardware sample compatibility and production release remain open.
Source: https://www.loxone.com/enen/kb/statistics/ .
