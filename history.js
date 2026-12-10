/* Local scan history. No network, no credentials. */
(function(root){
'use strict';
const status=new Set(['ok','fault','review','auth','unsupported','unverified','service-error']);
const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
function cleanScan(s){
 if(!s||typeof s!=='object'||!(/^[a-f0-9]{64}$/).test(s.device||'')||!Number.isFinite(Date.parse(s.timestamp))||!Array.isArray(s.checks)||!s.checks.length)return null;
 const checks=s.checks.slice(0,310).filter(c=>c&&status.has(c.status)).map(c=>({key:str(c.key,100),name:str(c.name,160),status:c.status,value:str(c.value,500)}));
 const identity=checks.filter(c=>c.key==='identity');if(identity.length!==1||identity[0].status!=='ok')return null;
 return {device:s.device,timestamp:new Date(s.timestamp).toISOString(),latency:Number.isFinite(s.latency)&&s.latency>=0?s.latency:null,checks,note:str(s.note,500)};
}
function read(raw){try{const a=typeof raw==='string'?JSON.parse(raw):raw;return Array.isArray(a)?a.map(cleanScan).filter(Boolean).slice(0,40):[]}catch{return []}}
function comparableScans(history,device,now=Date.now()){if(!/^[a-f0-9]{64}$/.test(device||''))return [];const entries=new Map();for(const raw of Array.isArray(history)?history.slice(0,40):[]){if(raw?.device!==device)continue;const t=Date.parse(raw.timestamp);if(!Number.isFinite(t)||t<0||t>now)continue;if(entries.has(t)){entries.set(t,null);continue;}const clean=cleanScan(raw);entries.set(t,clean?{...clean,source:raw.source}:null);}return [...entries.values()].filter(Boolean).sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp));}
function append(history,scan){const s=cleanScan(scan);const list=read(history);if(!s)return list;const next=[s,...list].slice(0,40);while(JSON.stringify(next).length>550000&&next.length>1)next.pop();return next;}
function summary(s){const c=s.checks||[];return {fault:c.filter(x=>x.status==='fault').length,ok:c.filter(x=>x.status==='ok').length,unknown:c.filter(x=>['auth','unsupported','unverified','service-error'].includes(x.status)).length,review:c.filter(x=>x.status==='review').length};}
function unique(checks){const m=new Map(),dupes=new Set();for(const c of checks){if(!c.key)continue;if(m.has(c.key))dupes.add(c.key);m.set(c.key,c);}for(const key of dupes)m.delete(key);return m;}
function compare(previous,current){if(!previous||!current||previous.device!==current.device)return [];const a=unique(previous.checks),b=unique(current.checks),out=[];for(const [k,c] of b){const p=a.get(k);if(!p||p.status===c.status)continue;out.push({name:c.name,from:p.status,to:c.status,kind:c.status==='fault'?'fault':p.status==='fault'&&c.status==='ok'?'recovered':'changed'});}return out;}
function advice(c){if(c.status==='auth')return 'Údaj je chránený. Použite účet s potrebnými právami; nevyhodnocujte ako poruchu.';
 if(c.status==='unsupported')return 'Rozhranie nemusí byť podporované týmto firmvérom.';
 if(c.status==='service-error')return 'Miniserver alebo služba vrátili chybu. Overte stav systému a skúste znova.';
 if(c.status==='unverified')return 'Výsledok sa nepodarilo overiť. Neznamená to poruchu ani bezchybný stav.';
 if(c.status==='fault'&&c.key==='/jdev/sps/state')return 'Skontrolujte System Status a projekt v Loxone Config. Nereštartujte bez zistenia príčiny.';
 if(c.status==='fault'&&c.name.startsWith('Extension:'))return 'Skontrolujte stav rozšírenia v Configu, napájanie a Loxone Link. Pri elektrických prácach využite odborníka.';
 if(c.status==='review')return 'Prechodný alebo neštandardný stav; zopakujte kontrolu po dokončení zmeny.';
 return '';}
function sdReport(raw){
 const s=typeof raw==='string'?raw.slice(0,20000):'';
 // Official output identifies occupied capacity as usage. Accept only an explicit numeric percentage or usage attribute in the documented percent unit.
 const m=s.match(/\busage["']?\s*[:=]\s*["']?\s*(\d{1,3}(?:[.,]\d+)?)(?![\d.,])\s*%?/i);
 const v=m?Number(m[1].replace(',','.')):NaN;const usage=Number.isFinite(v)&&v>=0&&v<=100?v:null;
 const flags=[];
 for(const [re,label] of [[/\b(?:SD card )?(?:high write load|write load high)\b/i,'Vysoká záťaž zápisov'],[/\bwrite cycles almost exhausted\b/i,'Zápisové cykly takmer vyčerpané'],[/\bwrite cycles exhausted\b/i,'Zápisové cykly vyčerpané'],[/\bSD card (?:worn|damaged|defective)\b/i,'Hlásené opotrebenie alebo poškodenie']]){
 // Only recognize a standalone message/field, not a quoted explanation or negated prose.
 if(s.split(/\r?\n/).some(line=>{const x=line.trim();return !/\b(no|not|false|none|without)\b/i.test(x)&&x.length<100&&re.test(x);}))flags.push(label);
 }
 return {usage,flags,level:usage===null?'unknown':usage>95?'urgent':usage>80?'high':usage>60?'review':'capacity-only'};
}
function series(history,device){if(!device)return [];return read(history).filter(s=>s.device===device).sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp)).map(s=>{const c=s.checks.find(c=>c.key==='/jdev/sys/cpu'&&c.status==='ok'),m=c?.value.trim().match(/^(\d+(?:[.,]\d+)?)\s*%$/),v=m?Number(m[1].replace(',','.')):NaN;return {timestamp:Date.parse(s.timestamp),cpu:Number.isFinite(v)&&v>=0&&v<=100?v:null,latency:s.latency,...summary(s)};});}
const api={read,append,summary,compare,advice,sdReport,series,comparableScans,unique};if(typeof module!=='undefined')module.exports=api;else root.LoxHistory=api;
})(typeof globalThis!=='undefined'?globalThis:this);
