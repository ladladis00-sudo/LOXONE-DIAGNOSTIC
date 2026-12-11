(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxOneWire=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const known={10:'DS18S20',22:'DS1822',28:'DS18B20',26:'DS2438',18:'DS1963S','01':'DS1990'};
const marker=/\b(?:1[- ]?wire|DS2438|DS18B20|DS18S20|DS1822|DS1963S|DS1990)\b/i;
const chipRe=/\b(?:DS2438|DS18B20|DS18S20|DS1822|DS1963S|DS1990)\b/i;
function crc(bytes){let crc=0;for(let byte of bytes){for(let i=0;i<8;i++){const bit=(crc^byte)&1;crc>>>=1;if(bit)crc^=0x8c;byte>>>=1;}}return crc;}
function rom(v){if(typeof v!=='string')return null;const s=v.trim().replace(/[-: ]/g,'').toUpperCase();if(!/^[A-F0-9]{16}$/.test(s))return null;const bytes=s.match(/../g).map(x=>parseInt(x,16));const options=[bytes,[...bytes].reverse()].filter(b=>known[b[0].toString(16).padStart(2,'0')]&&crc(b.slice(0,7))===b[7]);if(options.length!==1)return null;return {id:options[0].map(x=>x.toString(16).padStart(2,'0')).join(''),chip:known[options[0][0].toString(16).padStart(2,'0')]};}
function records(input){const rows=[];const queue=[input];let visited=0;while(queue.length&&visited<15000){const x=queue.pop();visited++;if(!x||typeof x!=='object')continue;if(Array.isArray(x)){for(const y of x.slice(0,15000))queue.push(y);continue;}const row=Object.create(null);for(const [k,v] of Object.entries(x).slice(0,100)){if(typeof v==='string'||typeof v==='number')row[k.toLowerCase()]=String(v).slice(0,500);else if(v&&typeof v==='object')queue.push(v);}if(Object.keys(row).length)rows.push(row);}return rows;}
function inspect(rows){const ids=new Map(),candidates=[],seen=new Set();let explicit=0,ambiguous=0;
 for(const raw of rows.slice(0,15000)){const r=Object.create(null);for(const [k,v] of Object.entries(raw))if(typeof v==='string'||typeof v==='number')r[k.toLowerCase()]=String(v).slice(0,500);
 const type=[r.type,r.devicetype,r.model,r.chip,r.family,r.protocol,r.interface,r.bus,r.name,r.label].filter(Boolean).join(' ');
 if(!marker.test(type))continue;
 const chip=type.match(chipRe)?.[0].toUpperCase()||'1-Wire';const label=(r.name||r.label||r.title||r.description||chip).slice(0,160);
 const isExtension=/extension/i.test(type)&&!chipRe.test(type);
 if(isExtension)continue;
 const values=['rom','romid','romcode','onewireid','1wireid','serial','serialnumber'].filter(k=>r[k]).map(k=>rom(r[k])).filter(Boolean);const distinct=[...new Map(values.map(x=>[x.id,x])).values()];
 if(distinct.length===1&&(chip==='1-Wire'||distinct[0].chip===chip)){const id=distinct[0];explicit++;if(!ids.has(id.id))ids.set(id.id,{chip:id.chip,labels:new Set()});ids.get(id.id).labels.add(label);}
 else if(distinct.length>1||distinct.length===1)ambiguous++;
 const key=chip+'\u0000'+label;if(!seen.has(key)&&candidates.length<200){seen.add(key);candidates.push({chip,label});}
 }
 return {physicalObserved:ids.size||null,explicitRows:explicit,ambiguous,candidates,devices:[...ids.values()].map(x=>({chip:x.chip,labels:[...x.labels].slice(0,12)}))};
}
return {crc,rom,records,inspect};
});