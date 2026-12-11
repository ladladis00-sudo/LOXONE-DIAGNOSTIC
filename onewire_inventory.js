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
// Indexed LL attributes are treated as candidate input definitions, not proof of physical hardware.
function expand(rows){const out=[];for(const row of rows.slice(0,15000)){if(out.length>=15000)break;const r=Object.create(null);for(const [k,v] of Object.entries(row))if(typeof v==='string'||typeof v==='number')r[k.toLowerCase()]=String(v).slice(0,500);out.push(r);
 for(const k of Object.keys(r)){const m=/^n([1-9]\d{0,4})$/.exec(k);if(!m||out.length>=15000)continue;const i=m[1];if(!r[k]?.trim())continue;const child={name:r[k],uuid:r['u'+i]||'',value:r['v'+i]||'',type:r['t'+i]||''};if(r['rom'+i])child.rom=r['rom'+i];out.push(child);}
 }return out;}
function polling(row){const values=[];let invalid=false;for(const [key,raw] of Object.entries(row)){const k=key.toLowerCase().replace(/[_-]/g,'');if(!['pollingcycleseconds','pollingintervalseconds','pollingcycle','pollinginterval'].includes(k))continue;const s=String(raw).trim();const m=/^(\d+(?:[.,]\d+)?)\s*(s|sec|seconds|ms|min|minutes)?$/i.exec(s);if(!m||(!m[2]&&!k.endsWith('seconds'))){invalid=true;continue;}const v=Number(m[1].replace(',','.')),u=(m[2]||'s').toLowerCase(),sec=u==='ms'?v/1000:u==='min'||u==='minutes'?v*60:v;if(!Number.isFinite(sec)||sec<=0||sec>604800){invalid=true;continue;}values.push(sec);}
 const distinct=[...new Set(values)];return invalid||distinct.length>1?{seconds:null,status:'ambiguous'}:distinct.length===1?{seconds:distinct[0],status:'explicit'}:{seconds:null,status:'unknown'};}
function diagnostics(rows,history,same){const expanded=expand(rows),base=inspect(expanded),labels=new Map(),historyNames=new Map();
 if(same&&Array.isArray(history?.groups))for(const g of history.groups){const key=String(g.name||'').trim();if(!key)continue;const a=historyNames.get(key)||[];a.push(g);historyNames.set(key,a);}
 for(const raw of expanded){const r=Object.create(null);for(const [k,v] of Object.entries(raw))if(typeof v==='string'||typeof v==='number')r[k.toLowerCase()]=String(v).slice(0,500);const name=(r.name||r.label||r.title||'').trim().slice(0,160);if(!name)continue;const type=[r.type,r.devicetype,r.model,r.chip,r.family,r.protocol,r.interface,r.bus,name].filter(Boolean).join(' ');if(/extension/i.test(type)&&!chipRe.test(type))continue;const marked=marker.test(type),matches=historyNames.get(name)||[];if(!marked&&!matches.length)continue;
 const chip=type.match(chipRe)?.[0].toUpperCase()||'Neurčený';const p=polling(r);const candidate=labels.get(name)||{name,chips:new Set(),intervals:new Set(),invalid:false,rows:0,marked:false};
 candidate.chips.add(chip);if(p.seconds!==null)candidate.intervals.add(p.seconds);if(p.status==='ambiguous')candidate.invalid=true;candidate.rows++;candidate.marked=candidate.marked||marked;labels.set(name,candidate);
 }
 const entries=[...labels.values()].map(x=>{const h=historyNames.get(x.name)||[],interval=x.invalid||x.intervals.size>1?null:x.intervals.size===1?[...x.intervals][0]:null;return {name:x.name,chip:[...x.chips].filter(c=>c!=='Neurčený').join(' / ')||'Neurčený',origin:x.marked?'explicit':'name-match',rows:x.rows,interval,intervalStatus:x.invalid||x.intervals.size>1?'ambiguous':interval===null?'unknown':'explicit',historical:h.length===1?h[0].count:null,historyMatch:h.length===1?'label-only':h.length>1?'ambiguous':'none'};}).sort((a,b)=>(b.historical||0)-(a.historical||0)||a.name.localeCompare(b.name));
 return {...base,entries:entries.slice(0,200),entryCount:entries.length,intervalCount:entries.filter(x=>x.interval!==null).length,matchedLabels:entries.filter(x=>x.historyMatch==='label-only').length,sameLog:!!same};}
function safeSummary(d,source){return {schema:1,source:'onewire-diagnostic-summary',physicalRomLowerBound:d.physicalObserved,observedCandidateLabels:d.entryCount,explicitIntervals:d.intervalCount,matchedHistoricalLabels:d.matchedLabels,sameLog:d.sameLog,coverage:source,inputs:d.entries.map((x,i)=>({alias:'Vstup '+(i+1),chip:x.chip,origin:x.origin,intervalSeconds:x.interval,intervalStatus:x.intervalStatus,historicalReports:x.historical,historyMatch:x.historyMatch})),notice:'Label matches are not verified hardware identity; ROM count is not total physical inventory. No names or serial numbers.'};}
return {crc,rom,records,inspect,expand,polling,diagnostics,safeSummary};
});