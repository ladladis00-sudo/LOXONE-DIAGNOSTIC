# RC32–RC40 integrated test candidate
- RC32: scoped CPU stability and discrete history, missing/duplicate/future observations rejected.
- RC33: 1045 assigned/unassigned records, chip groups, 24-hour comparison only with adequate wall-clock span and no detected rollback; shared windows are not causes.
- RC34: compare high and other CPU samples near explicitly zoned log events; PLC status remains separate.
- RC35: prioritized read-only service steps and aggregate JSON export.
- RC36: bounded input, separate sample sources, skip unchanged rendering, cache local native archive briefly; no benchmark claim.
- RC37: responsive service panel and focus styling, not app-wide redesign.
- RC38: TV snapshot and stored native Black Box response/episode observations; no new background execution mode or physical DPAD/Doze validation.
- RC39: targeted evidence scope, duplicate/time guards and allowlisted aggregate fields; not an independent security audit.
- RC40: integrated test candidate version 1.0.0-rc40 (1039), synthetic tests and browser assertions, CI pending.
- No new network commands, hardware writes, cloud uploads or production certification. Actual physical inventory, Gen.1/Gen.2, TV, security audit, signing and runtime gates remain open.

CI follow-up: RC31 build #141 succeeded, emulator #31 reached KVM selection (on) but exited because lox_test AVD was not found. RC40 sets explicit Android user and AVD directories, records both AVD listings and fails clearly if the emulator cannot see the generated profile. Runtime validation pending.
