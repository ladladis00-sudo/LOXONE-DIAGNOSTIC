(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxDebug=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const names=['MODBUS','RS485','RS232','KNX','DALI','DMX','TREE','AIR','LINK','CAN','UDP','TCP','SYSTEM'];
function classify(raw){const text=String(raw).slice(0,8192);const hits=names.filter(n=>new RegExp('(?:^|[^A-Z0-9])'+n+'(?:[^A-Z0-9]|$)','i').test(text));return hits.length===1?hits[0]:hits.length>1?'MULTI':'UNKNOWN';}
function indicator(raw){const text=String(raw);if(/\b(?:timeout|crc|error|failed|offline|fehler|exception|watchdog)\b/i.test(text))return 'review';if(/\b(?:warning|warnung|retry)\b/i.test(text))return 'notice';return 'info';}
function row(raw,source){const s=String(raw);const i=s.indexOf('\t');const time=source==='udp'&&i>0?Number(s.slice(0,i)):null;const text=(source==='udp'&&i>0?s.slice(i+1):s).slice(0,8192);return {time:Number.isFinite(time)?time:null,text,protocol:classify(text),indicator:indicator(text),source};}
function filter(rows,protocol,level,query){const q=String(query||'').trim().toLowerCase();return rows.filter(r=>(protocol==='all'||r.protocol===protocol)&&(level==='all'||r.indicator===level)&&(!q||r.text.toLowerCase().includes(q)));}
function counts(rows){const out={};for(const r of rows)out[r.protocol]=(out[r.protocol]||0)+1;return out;}
function importText(text){return String(text).slice(0,512*1024).split(/\r?\n/).filter(x=>x.trim()).slice(-1000).map(x=>row(x,'import'));}
// Time means phone receipt time, never event time supplied by the device.
function profile(rows){
 const byProtocol={},byIndicator={review:0,notice:0,info:0},types={timeout:0,crc:0,offline:0,exception:0,watchdog:0,error:0,retry:0,other:0};
 for(const r of rows){const p=r.protocol;const entry=byProtocol[p]||(byProtocol[p]={total:0,review:0,notice:0,info:0});entry.total++;entry[r.indicator]++;byIndicator[r.indicator]++;
  const found=Object.keys(types).filter(k=>k!=='other'&&new RegExp('(?:^|[^a-z0-9])'+k+'(?:[^a-z0-9]|$)','i').test(r.text));for(const k of found.length?found:['other'])types[k]++;
 }
 const times=rows.filter(r=>r.source==='udp'&&Number.isSafeInteger(r.time)&&r.time>0&&r.time<=8640000000000000).map(r=>r.time);
 return {total:rows.length,byProtocol,byIndicator,types,first:times.length?Math.min(...times):null,last:times.length?Math.max(...times):null};
}
function timeline(rows){
 const timed=rows.filter(r=>r.source==='udp'&&Number.isSafeInteger(r.time)&&r.time>0&&r.time<=8640000000000000);
 if(!timed.length)return [];
 const min=Math.min(...timed.map(r=>r.time)),max=Math.max(...timed.map(r=>r.time));
 const size=Math.max(1000,Math.ceil((max-min+1)/12/1000)*1000),n=Math.min(12,Math.floor((max-min)/size)+1);
 const bins=Array.from({length:n},(_,i)=>({start:min+i*size,end:min+(i+1)*size,total:0,review:0,notice:0}));
 for(const r of timed){const b=bins[Math.min(n-1,Math.floor((r.time-min)/size))];b.total++;if(r.indicator==='review')b.review++;if(r.indicator==='notice')b.notice++;}
 return bins;
}
function repeats(rows){
 const map=new Map();for(const r of rows){const text=r.text.trim();if(!text)continue;const key=r.protocol+'\u0000'+text;let g=map.get(key);if(!g){g={protocol:r.protocol,indicator:r.indicator,text,count:0,first:null,last:null};map.set(key,g);}g.count++;if(r.source==='udp'&&Number.isSafeInteger(r.time)&&r.time>0&&r.time<=8640000000000000){g.first=g.first===null?r.time:Math.min(g.first,r.time);g.last=g.last===null?r.time:Math.max(g.last,r.time);}}
 return [...map.values()].filter(g=>g.count>1).sort((a,b)=>b.count-a.count).slice(0,30);
}
// Count distinct protocol indications observed near each other in phone receipt time.
function correlate(rows){
 const buckets=new Map();for(const r of rows){if(r.source!=='udp'||r.indicator!=='review'||!Number.isSafeInteger(r.time)||r.time<=0||r.time>8640000000000000||!names.includes(r.protocol))continue;const start=Math.floor(r.time/10000)*10000;let set=buckets.get(start);if(!set){set=new Set();buckets.set(start,set);}set.add(r.protocol);}
 return [...buckets.entries()].filter(([,s])=>s.size>1).sort((a,b)=>a[0]-b[0]).slice(-30).map(([start,s])=>({start,protocols:[...s].sort()}));
}
return {names,classify,indicator,row,filter,counts,importText,profile,timeline,repeats,correlate};
});