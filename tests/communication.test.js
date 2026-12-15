const {test}=require('node:test'),a=require('node:assert/strict'),c=require('../communication.js');
test('recognizes protocol-linked historical indicators',()=>{let r=c.analyze('Modbus TCP timeout\nModbus TCP no response\nModbus RTU CRC error\nModbus exception code 2\nLoxone Link Extension offline');a.equal(r.matched,5);a.equal(r.groups[0].count,2);a.deepEqual(r.groups[0].lines,[1,2]);a.equal(r.groups.find(g=>g.rule==='crc').protocol,'Modbus RTU');});
test('unrelated errors and negative/recovery statements not flagged',()=>{let r=c.analyze('Camera timeout\nModbus no errors\nModbus errors: 0\nModbus reconnected after timeout\nAir conditioning error\nModbus normal');a.equal(r.matched,0);});
test('no raw sensitive line in results',()=>{const r=c.analyze('Modbus TCP timeout user=secret password=secret IP=192.168.10.1');a.equal(r.matched,1);a.ok(!JSON.stringify(r).includes('secret'));a.ok(!JSON.stringify(r).includes('192.168'));});
test('limits and rejects non-text format',()=>{a.throws(()=>c.analyze('x'.repeat(524289)));a.throws(()=>c.analyze('a\n'.repeat(20001)));a.throws(()=>c.analyze('<html>error</html>'));a.throws(()=>c.analyze('a\0b'));});
test('empty result not presented as healthy',()=>{const r=c.analyze('');a.equal(r.matched,0);a.ok(r.note.includes('nezaručuje'));});
test('Quido frame errors are recognized without marking periodic UDP renewal as a fault',()=>{
 const r=c.analyze('2026-01-03 20:58:05;SPINEL DATA ERROR, invalid CR (ending char have to be 0x0D but is 31)\n2026-01-03 21:09:07;SPINEL - Automatic socket restart - fix for slowdown?\n2026-01-03 21:09:08;Running QuidoUDP In WriteRelays mode');
 a.equal(r.matched,1);a.equal(r.groups[0].protocol,'Papouch Quido');a.equal(r.groups[0].rule,'spinel-frame');
 a.equal(c.analyze('SPINEL DATA ERROR resolved').matched,0);
});

test('explicit timezone timestamps and invalid dates',()=>{const r=c.analyze('2026-12-09T08:00:00+01:00 Tree device timeout\n2026-02-31T08:00:00Z Modbus TCP timeout\nAir device offline');a.equal(r.timedCount,1);a.equal(r.unparsedTime,2);a.equal(r.events[0].t,Date.parse('2026-12-09T07:00:00Z'));a.equal(c.timestamp('2026-12-09 08:00:00 no zone'),null);});
test('log comparison counts missing groups as zero',()=>{const a1=c.analyze('Tree device timeout'),b1=c.analyze('Air device offline');a.deepEqual(c.compareGroups(a1,b1).map(x=>x.delta).sort(),[-1,1]);});

test('full protocol periods separate wall and zoned clocks and include KNX',()=>{const r=c.analyze('2026-12-10 00:00:00;ordinary\n2026-12-12 03:00:00;Modbus RTU CRC error\n2026-12-13 00:00:00;KNX offline\n2026-12-13T00:00:00Z Modbus TCP timeout\n2026-12-13 06:00:00;ordinary');a.equal(r.clock.wall.records,4);a.equal(r.clock.zoned.records,1);a.equal(r.groups.find(x=>x.protocol==='Modbus RTU').periods.wall.prev24,1);a.equal(r.groups.find(x=>x.protocol==='KNX/EIB').periods.wall.h24,1);a.equal(r.groups.find(x=>x.protocol==='Modbus TCP').periods.zoned.h24,1);a.equal(r.events[0].t,null);a.ok(Number.isFinite(r.events[0].wall));a.equal(c.wallTimestamp('2026-02-31 00:00:00;bad'),null);});
