const test=require('node:test'),a=require('node:assert/strict'),D=require('../deflog');
test('realistic semicolon timestamp without timezone stays wall time',()=>{a.equal(D.wallTime('2021-02-19 21:54:37.967;Program started: x'),'2021-02-19 21:54:37.967');a.equal(D.wallTime('2021-02-30 21:54:37.967;x'),null);a.equal(D.wallTime('2021-02-19T21:54:37Z;x'),null);});
test('status and acknowledgement are separate historical events; private text never exported',()=>{const r=D.analyze('2021-02-19 21:54:37.967;Warning 503, Loxone Miniserver - Neustart des Systems, admins, PRIVATE\n2021-02-19 21:55:37.968;Warning 503 QUITTED, PRIVATE\n2021-02-19 21:56:37.969;Remote Connect Register Error -1\n2021-02-19 21:57:37.970;unknown PRIVATE');a.equal(r.wallCount,4);a.equal(r.events.length,3);a.equal(r.events[1].ack,true);a.equal(r.events[2].category,'system');a.equal(r.unclassified,1);a.ok(!JSON.stringify(r).includes('PRIVATE'));});
test('clock jump is counted without manufacturing UTC',()=>{const r=D.analyze('2021-02-19 21:54:37.967;PRG Start 11.1.9.3\n2009-01-01 01:00:24.460;PRG start program');a.equal(r.backward,1);a.ok(!Object.hasOwn(r.events[0],'t'));});
test('field-observed reboot, Czech status and Quido formats are classified independently',()=>{
 const raw=require('node:fs').readFileSync(require('node:path').join(__dirname,'../fixtures/quido-outage.synthetic.log'),'utf8'),r=D.analyze(raw);
 a.equal(r.events.filter(x=>x.type==='restart').length,2);a.equal(r.events.filter(x=>x.type==='quido-cycle').length,4);
 a.equal(r.events.filter(x=>x.type==='quido-frame').length,1);a.equal(r.events.filter(x=>x.type==='quido-start').length,2);
 a.ok(!JSON.stringify(r).includes('SYNTHETIC'));a.equal(D.analyze('2026-01-02 23:01:00;Warning 503, Unknown').events[0].type,'status-message');
 a.equal(D.analyze('2026-01-02 23:01:00;Air device software reset').recognized,0);
});
