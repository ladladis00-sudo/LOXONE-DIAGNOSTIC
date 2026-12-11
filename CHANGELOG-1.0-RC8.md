# 1.0 RC8 — 1-Wire field evidence
- Recognize Czech/Slovak missing-value text and 1-Wire DS-series tokens in communication analysis.
- Analyze explicit 1045 source format from the full local log, group by input label and object UUID (UUID not returned), count unassigned records and show up to 30 most frequent inputs with 24-hour wall-clock distribution.
- Names stay in transient local UI only; existing report exports unchanged. No inference of physical serial, topology or failure cause. Synthetic examples only in repository.
- RC7 #126 successful. RC8 CI and real hardware validation pending.
Reference: https://www.loxone.com/enen/kb/1-wire-extension/
