/* Documented semicolon-delimited def.log timestamps and bounded status summaries.
   No assumed timezone, no raw message, UUID, path, IP or account in output. */
(function(root){'use strict';
function wallTime(line){const m=String(line||'').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?\s*;/);if(!m)return null;const [,y,mo,d,h,mi,s,f='']=m,Y=+y,M=+mo,D=+d;if(Y<1970||Y>9999||M<1||M>12||D<1||D>new Date(Date.UTC(Y,M,0)).getUTCDate()||+h>23||+mi>59||+s>59)return null;return y+'-'+mo+'-'+d+' '+h+':'+mi+':'+s+(f?'.'+f.padEnd(3,'0'):'');}
const known=[
 ['restart','system','Reštart Miniservera',/^PRG Reboot \d+(?:\.\d+){1,4}\s*$|\b(?:reboot loxone miniserver|neustart des systems|miniserver restart)\b|(?:Restart systému|Reštart systému)\s*,[^,\r\n]{0,160},\s*Miniserver\b/i],
 ['quido-cycle','communication','Pravidelná obnova UDP socketu Quido (údržba skriptu)',/^SPINEL\s*-\s*Automatic socket restart\b/i],
 ['quido-start','communication','Spustenie skriptu QuidoUDP',/^Running QuidoUDP in (?:ReadInputs|WriteRelays) mode\s*$/i],
 ['quido-frame','communication','Hlásená chyba rámca SPINEL',/^SPINEL(?:\s*-\s*|\s+)DATA ERROR\b/i],
 ['quido-stream-error','communication','Hlásená chyba UDP streamu Quido',/^SPINEL(?:\s*-\s*|\s+)STREAM (?:READ|CREATE|OPEN|WRITE) ERROR\b/i],
 ['program-start','system','Spustenie programu',/^(?:PRG Start \d+(?:\.\d+){1,4}|PRG start program)\s*$/i],
 ['program-change','system','Prenos alebo načítanie programu',/^(?:Program send:|Loading sps_new\.zip\b)/i],
 ['internet','network','Hlásená nedostupnosť internetu',/\b(?:keine internetverbindung|no internet connection)\b/i],
 ['remote-register','network','Chyba registrácie Remote Connect',/\bremote connect register error\b/i],
 ['insecure','security','Hlásené nezabezpečené prihlásenie',/\b(?:unsichere zugangsdaten|insecure (?:user|admin|credentials))\b/i],
 ['shade','shading','Hlásená prekážka alebo blokovanie pohonu',/\b(?:obstacle detected|motor blocked)\b/i],
 ['valve','heating','Hlásený problém ventilu',/\b(?:valve stuck|no valve detected|mechanical defect)\b/i],
 ['ventilation','ventilation','Hlásenie ventilácie',/\b(?:filter change due|ventilation error)\b/i]
];
function analyze(raw,options={}){const max=options.full===true?8*1024*1024:524288,maxLines=options.full===true?200000:20000;if(typeof raw!=='string'||raw.length>max)throw Error('Nepovolená veľkosť logu.');const lines=raw.split(/\r\n|\n|\r/);if(lines.length>maxLines)throw Error('Maximálne '+maxLines+' riadkov.');const events=[],counts={},messages={},groupDays=new Map();let wallCount=0,unclassified=0,backward=0,last=null,first=null,recognized=0,acknowledged=0;const severity={},days=new Map();for(let i=0;i<lines.length;i++){const line=lines[i].slice(0,3000),t=wallTime(line);if(!t)continue;wallCount++;if(first===null)first=t;if(last&&t.slice(0,19)<last.slice(0,19))backward++;last=t;const body=line.slice(line.indexOf(';')+1).trim();const status=body.match(/^(Information|Info|Warning|Important|Critical)\s+(\d{1,6})\b(?:\s+(QUITTED|CLEARED|ACKNOWLEDGED|RESOLVED))?\s*,/i);const rule=known.find(x=>x[3].test(body));if(!status&&!rule){unclassified++;continue;}const code=status?Number(status[2]):null,level=status?status[1].toLowerCase():'event',ack=!!status?.[3],type=rule?.[0]||'status-message',category=rule?.[1]||'system',label=rule?.[2]||'Systémové hlásenie';recognized++;if(ack)acknowledged++;else severity[level]=(severity[level]||0)+1;const day=t.slice(0,10),d=days.get(day)||{day,reported:0,acknowledged:0,warnings:0};if(ack)d.acknowledged++;else{d.reported++;if(['warning','important','critical'].includes(level))d.warnings++;}days.set(day,d);const key=type+(code===null?'':':'+code);counts[key]=(counts[key]||0)+1;const group=messages[key]||{type,category,label,code,count:0,reported:0,acknowledged:0,warnings:0,reportDays:0,daysCapped:false,firstReport:null,lastReport:null};group.count++;if(ack)group.acknowledged++;else{group.reported++;if(['warning','important','critical'].includes(level))group.warnings++;if(group.firstReport===null)group.firstReport=t;group.lastReport=t;if(!groupDays.has(key))groupDays.set(key,new Set());const dates=groupDays.get(key);if(!dates.has(day)){if(dates.size<366){dates.add(day);group.reportDays=dates.size;}else group.daysCapped=true;}}messages[key]=group;events.push({line:i+1,wall:t,type,category,label,level,code,ack});if(events.length>1000)events.shift();}return {wallCount,unclassified,backward,first,last,recognized,acknowledged,severity,days:[...days.values()].sort((a,b)=>b.day.localeCompare(a.day)).slice(0,31),groups:Object.values(messages).sort((a,b)=>b.count-a.count).slice(0,100),events:events.reverse(),note:'Čas podľa hodín Miniservera, bez známeho časového pásma. Zmeny času a reštarty môžu ovplyvniť poradie; historické hlásenie nie je aktuálna porucha. Potvrdenie hlásenia nie je dôkaz opravy.'};}
// Separate ephemeral diagnostic excerpts. Never include these in analyze(), reports or history.
function excerpts(raw){const groups=new Map();if(typeof raw!=='string'||raw.length>8*1024*1024)return groups;const lines=raw.split(/\r\n|\n|\r/);if(lines.length>200000)return groups;for(let i=0;i<lines.length;i++){const line=lines[i].slice(0,3000),t=wallTime(line);if(!t)continue;const body=line.slice(line.indexOf(';')+1).trim(),m=/^(Information|Info|Warning|Important|Critical)\s+(\d{1,6})\b(?:\s+(QUITTED|CLEARED|ACKNOWLEDGED|RESOLVED))?\s*,/i.exec(body);if(!m||m[3])continue;const code=Number(m[2]);if(!groups.has(code)){if(groups.size>=100)continue;groups.set(code,[]);}const a=groups.get(code);const item={line:i+1,wall:t,level:m[1],text:body.slice(0,1000)};if(a.length<3)a.push(item);else a[2]=item;}return groups;}
// Field-observed 1045 format: local input labels and object UUID stay in transient memory only.
function source1045(raw){
 const out={total:0,unmatched:0,overflow:0,groups:[],sharedWindows:[],windowOverflow:0,clock:{first:null,anchor:null,backward:0},periods:{h24:0,d7:0,d30:0,prev24:0},assignedPeriods:{h24:0,d7:0,d30:0,prev24:0}};if(typeof raw!=='string'||raw.length>8*1024*1024)return out;
 const lines=raw.split(/\r\n|\n|\r/);if(lines.length>200000)return out;const map=new Map(),windows=new Map();
 // UTC is used only as a numerical representation of the unzoned wall clock, never as the claimed timezone.
 const scalar=t=>Date.parse(t.replace(' ','T')+'Z');let min=Infinity,max=-Infinity,previous=null;
 for(const rawLine of lines){const t=wallTime(rawLine.slice(0,3000));if(!t)continue;const ms=scalar(t);if(!Number.isFinite(ms))continue;if(previous!==null&&ms<previous)out.clock.backward++;previous=ms;if(ms<min){min=ms;out.clock.first=t;}if(ms>max){max=ms;out.clock.anchor=t;}}
 const day=86400000;
 function bump(target,t){const age=max-scalar(t);if(!Number.isFinite(age)||age<0)return;if(age<day)target.h24++;else if(age<2*day)target.prev24++;if(age<7*day)target.d7++;if(age<30*day)target.d30++;}
 for(let i=0;i<lines.length;i++){
  const line=lines[i].slice(0,3000),t=wallTime(line);if(!t)continue;
  const body=line.slice(line.indexOf(';')+1).trim();if(!/^(?:Information|Info|Warning|Important|Critical)\s+1045\s*,/i.test(body))continue;
  out.total++;bump(out.periods,t);
  const m=/^(?:Information|Info|Warning|Important|Critical)\s+1045\s*,\s*(.{1,200}?)\s+-\s+(?:Nevrací žádné hodnoty|Nevracia žiadne hodnoty|Liefert keine Werte|Returns no values|Provides no values)(?:\s+\([^)]{0,160}\))?\s*,\s*[^,]{1,160},\s*(DS2438|DS18B20|DS18S20|DS1822)\b[^,\r\n]{0,150}\(\s*([^,\r\n]{0,160}),\s*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{16})\s*\)\s*$/i.exec(body);
  if(!m){out.unmatched++;continue;}
  const name=m[1].trim(),chip=m[2].toUpperCase(),room=m[3].trim(),uuid=m[4].toLowerCase(),key=uuid+'\u0000'+name;
  if(!map.has(key)){if(map.size>=200){out.overflow++;continue;}map.set(key,{name,chip,room,count:0,first:t,last:t,hours:Array(24).fill(0),periods:{h24:0,d7:0,d30:0,prev24:0}});}
  const g=map.get(key);g.count++;bump(g.periods,t);bump(out.assignedPeriods,t);g.last=t;g.hours[Number(t.slice(11,13))]++;
  const minute=Number(t.slice(14,16)),bucket=t.slice(0,13)+':'+String(Math.floor(minute/5)*5).padStart(2,'0');
  if(!windows.has(bucket)&&windows.size>=10000){out.windowOverflow++;continue;}const w=windows.get(bucket)||{wall:bucket,keys:new Set(),count:0};w.keys.add(key);w.count++;windows.set(bucket,w);
 }
 out.groups=[...map.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));out.sharedWindows=[...windows.values()].filter(w=>w.keys.size>1).map(w=>({wall:w.wall,inputs:w.keys.size,count:w.count})).sort((a,b)=>b.inputs-a.inputs||b.count-a.count||b.wall.localeCompare(a.wall)).slice(0,30);return out;
}
function sourcePeriodSummary(s){if(!s||!s.clock?.anchor)return null;return {schema:1,source:'onewire-1045-period-summary',clock:s.clock,total:s.total,assigned:s.groups.reduce((n,g)=>n+g.count,0),unassigned:s.unmatched+s.overflow,periods:s.periods,assignedPeriods:s.assignedPeriods,inputs:s.groups.map((g,i)=>({alias:'Vstup '+(i+1),chip:g.chip,total:g.count,periods:g.periods})),notice:'Relative to maximum timestamp in supplied log, unzoned wall clock; counts of records, not incidents, uptime or proof of recovery. No input names, raw messages or IDs.'};}
const api={wallTime,analyze,excerpts,source1045,sourcePeriodSummary};if(typeof module!=='undefined')module.exports=api;else root.LoxDefLog=api;})(typeof globalThis!=='undefined'?globalThis:this);
