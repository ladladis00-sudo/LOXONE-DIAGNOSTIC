/* Field service analytics: comparable observations only. */
(function(root){'use strict';
const valid=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const arr=x=>Array.isArray(x)?x:[];
const time=x=>Date.parse(x);
const verified=s=>valid(s?.device)&&Number.isFinite(time(s.timestamp))&&arr(s.checks).some(c=>c?.key==='identity'&&c.status==='ok');
function rows(s){const m=new Map(),d=new Set();for(const x of arr(s?.checks).slice(0,310)){if(!x?.key||x.key==='identity')continue;if(m.has(x.key))d.add(x.key);m.set(x.key,x);}for(const k of d)m.delete(k);return m;}
function compare(before,after){if(!verified(before)||!verified(after)||before.device!==after.device||time(before.timestamp)>=time(after.timestamp))return null;
 const a=rows(before),b=rows(after),result={before:before.timestamp,after:after.timestamp,recovered:[],persistent:[],newFault:[],unknown:[],comparable:0};
 for(const k of new Set([...a.keys(),...b.keys()])){const x=a.get(k),y=b.get(k),name=String(y?.name||x?.name||k).slice(0,160);
 if(!x||!y||!['ok','fault'].includes(x.status)||!['ok','fault'].includes(y.status)){if(x?.status==='fault'||y?.status==='fault')result.unknown.push(name);continue;}
 result.comparable++;if(x.status==='fault'&&y.status==='ok')result.recovered.push(name);else if(x.status==='fault'&&y.status==='fault')result.persistent.push(name);else if(x.status==='ok'&&y.status==='fault')result.newFault.push(name);}
 return result;
}
const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?(b[(b.length-1)>>1]+b[b.length>>1])/2:null;};
function value(s,key){if(key==='latency')return Number.isFinite(s.latency)&&s.latency>=0&&s.latency<=60000?s.latency:null;const x=rows(s).get('/jdev/sys/cpu');const m=x?.status==='ok'?String(x.value).trim().match(/^(\d{1,3}(?:[.,]\d+)?)\s*%$/):null;const v=m?Number(m[1].replace(',','.')):NaN;return Number.isFinite(v)&&v>=0&&v<=100?v:null;}
function maintenance(history,device,now=Date.now()){if(!valid(device))return [];const seen=new Set(),a=arr(history).filter(s=>verified(s)&&s.device===device&&time(s.timestamp)<=now&&now-time(s.timestamp)<=30*86400000).sort((a,b)=>time(b.timestamp)-time(a.timestamp)).filter(s=>{const t=time(s.timestamp);if(seen.has(t))return false;seen.add(t);return true;});
 const out=[];for(const key of ['cpu','latency']){const recent=a.slice(0,3).map(s=>value(s,key)),base=a.slice(3).map(s=>value(s,key)).filter(Number.isFinite);if(recent.length!==3||!recent.every(Number.isFinite)||base.length<5)continue;const baseline=median(base),latest=median(recent),delta=latest-baseline;const threshold=key==='cpu'?20:Math.max(50,baseline);out.push({key,baseline,latest,delta,recent:3,baselineCount:base.length,review:recent.every(v=>v-baseline>=threshold),timestamp:a[0].timestamp});}return out;}
function portfolio(history,now=Date.now()){const grouped=new Map();for(const s of arr(history).filter(verified).filter(s=>time(s.timestamp)<=now).sort((a,b)=>time(b.timestamp)-time(a.timestamp))){if(!grouped.has(s.device))grouped.set(s.device,[]);grouped.get(s.device).push(s);}
 return [...grouped].map(([device,a])=>{const s=a[0],r=[...rows(s).values()];return {device,timestamp:s.timestamp,ageMs:now-time(s.timestamp),scans:a.length,reported:r.filter(x=>x.status==='fault').length,unknown:r.filter(x=>!['ok','fault','review'].includes(x.status)).length,review:r.filter(x=>x.status==='review').length,maintenance:maintenance(a,device,now)};}).slice(0,40);}
function protocolEvidence(log){const allowed=new Set(['Modbus TCP','Modbus RTU','Modbus','Loxone Link','Tree','Air']),a=arr(log?.events).filter(x=>allowed.has(x?.protocol)&&Number.isFinite(x.t)&&Number.isInteger(x.line)&&x.line>0&&x.t>=0),groups=new Map();for(const e of a){const key=e.protocol+'|'+Math.floor(e.t/300000);if(!groups.has(key))groups.set(key,{protocol:e.protocol,first:e.t,last:e.t,count:0,lines:[]});const g=groups.get(key);g.first=Math.min(g.first,e.t);g.last=Math.max(g.last,e.t);g.count++;if(g.lines.length<12)g.lines.push(e.line);}return [...groups.values()].sort((a,b)=>b.last-a.last).slice(0,30);}
const api={compare,maintenance,portfolio,protocolEvidence};if(typeof module!=='undefined')module.exports=api;else root.LoxField=api;})(typeof globalThis!=='undefined'?globalThis:this);
