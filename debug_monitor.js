(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxDebug=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const names=['MODBUS','RS485','RS232','KNX','DALI','DMX','TREE','AIR','LINK','CAN','UDP','TCP','SYSTEM'];
function classify(raw){const text=String(raw).slice(0,8192);const hits=names.filter(n=>new RegExp('(?:^|[^A-Z0-9])'+n+'(?:[^A-Z0-9]|$)','i').test(text));return hits.length===1?hits[0]:hits.length>1?'MULTI':'UNKNOWN';}
function indicator(raw){const text=String(raw);if(/\b(?:timeout|crc|error|failed|offline|fehler|exception|watchdog)\b/i.test(text))return 'review';if(/\b(?:warning|warnung|retry)\b/i.test(text))return 'notice';return 'info';}
function row(raw,source){const s=String(raw);const i=s.indexOf('\t');const time=source==='udp'&&i>0?Number(s.slice(0,i)):null;const text=(source==='udp'&&i>0?s.slice(i+1):s).slice(0,8192);return {time:Number.isFinite(time)?time:null,text,protocol:classify(text),indicator:indicator(text),source};}
function filter(rows,protocol,level,query){const q=String(query||'').trim().toLowerCase();return rows.filter(r=>(protocol==='all'||r.protocol===protocol)&&(level==='all'||r.indicator===level)&&(!q||r.text.toLowerCase().includes(q)));}
function counts(rows){const out={};for(const r of rows)out[r.protocol]=(out[r.protocol]||0)+1;return out;}
function importText(text){return String(text).slice(0,512*1024).split(/\r?\n/).filter(x=>x.trim()).slice(-1000).map(x=>row(x,'import'));}
return {names,classify,indicator,row,filter,counts,importText};
});