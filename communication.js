/* Conservative local text-log triage. No raw lines, IPs, serials or credentials in results. */
(function(root){
'use strict';
const LIMIT=512*1024, MAX_LINES=20000;
const rules=[
 {id:'spinel-frame',label:'Chybný rámec SPINEL',pattern:/\bSPINEL(?:\s*-\s*|\s+)DATA ERROR\b/i,advice:'Skript hlási nesúlad rámca SPINEL. Overte kontext UDP komunikácie Quido a dekodéra; z tejto správy nemožno určiť, či príčina leží v skripte, sieti alebo zariadení.'},
 {id:'no-values',label:'Zdroj neposkytuje hodnoty',pattern:/\b(?:liefert keine werte|(?:delivers?|provides?|returns?) no values|no values (?:received|available)|keine werte empfangen|nedodáva hodnoty|neposkytuje hodnoty|nedodává hodnoty|nevrací žádné hodnoty|nevracia žiadne hodnoty)\b/i,advice:'Overte, ktorý zdroj neposkytuje hodnoty, jeho dostupnosť, interval čítania a časový limit. Nie je to dôkaz príčiny ani fyzickej poruchy.'},
 {id:'timeout',label:'Časový limit / bez odpovede',pattern:/\b(?:timeout|timed\s*out|no\s+response|no\s+reply|zeitüberschreitung|keine antwort|bez odpovede|bez odezvy)\b/i,advice:'Overte dostupnosť zariadenia, intervaly dopytovania a konfiguráciu komunikácie v Loxone Config. Neotvárajte paralelné spojenie bez overenia podpory.'},
 {id:'crc',label:'CRC / kontrolný súčet',pattern:/\b(?:crc|checksum|prüfsumme|kontrolný súčet)\s*(?:error|failed|failure|mismatch|invalid|fehler|chyba|nesúhlas)|\b(?:bad|invalid|incorrect)\s+(?:crc|checksum)\b/i,advice:'Pri sériovej zbernici nechajte odborníka skontrolovať kabeláž, zakončenie a parametre komunikácie. CRC nie je typická chyba Modbus TCP.'},
 {id:'exception',label:'Výnimka protokolu',pattern:/\b(?:exception(?:\s+code)?\s*[:=]?\s*(?:0x[0-9a-f]+|\d+)|illegal\s+(?:data\s+address|function|data\s+value)|ungültige\s+adresse)\b/i,advice:'Porovnajte funkčný kód, register a dátový typ s dokumentáciou konkrétneho zariadenia.'},
 {id:'offline',label:'Nedostupnosť spojenia',pattern:/\b(?:offline|disconnected|connection\s+(?:refused|lost|failed|reset)|not\s+reachable|unreachable|nicht erreichbar|nedostupn[ýé]|odpojen[ýé])\b/i,advice:'Overte napájanie, sieť a stav zariadenia v Configu. Záznam môže opisovať už ukončený výpadok.'},
 {id:'error',label:'Všeobecná chybová indikácia',pattern:/\b(?:error|failure|failed|fehler|chyba|porucha|selhal)\b/i,advice:'Otvorte príslušný riadok v pôvodnom logu a overte kontext. Bez ďalších údajov nemožno určiť príčinu.'}
];
const protocols=[
 ['Papouch Quido',/\b(?:Quido(?:UDP)?|SPINEL)\b/i],
 ['Modbus TCP',/\bmodbus[\s_-]*tcp\b/i],['Modbus RTU',/\bmodbus[\s_-]*rtu\b/i],['Modbus',/\bmodbus\b/i],
 ['1-Wire',/\b(?:1[- ]?wire|DS2438|DS18B20|DS18S20|DS1822)\b/i],['Virtual HTTP',/\b(?:VirtualHttpIn|virtual\s+http\s+input|virtueller\s+http\s+eingang)\b/i],['Loxone Link',/\b(?:loxone\s+link|link\s+extension)\b/i],['Tree',/\b(?:loxone\s+tree|tree\s+(?:device|extension|bus))\b/i],['Air',/\b(?:loxone\s+air|air\s+(?:device|base|extension))\b/i],['KNX/EIB',/\b(?:KNX|EIB)\b/i]
];
// Only accept unambiguous ISO-8601 timestamps with an explicit zone at line start.
function timestamp(line){const m=String(line).match(/^\s*\[?(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})(?=\s|\]|$)/);if(!m)return null;const [,y,mo,d,hh,mm,ss,ms='',zone]=m;if(+mo<1||+mo>12||+d<1||+d>new Date(Date.UTC(+y,+mo,0)).getUTCDate()||+hh>23||+mm>59||+ss>59)return null;if(zone!=='Z'&&(+zone.slice(1,3)>14||+zone.slice(4)>59||(+zone.slice(1,3)===14&&+zone.slice(4)!==0)))return null;const t=Date.parse(y+'-'+mo+'-'+d+'T'+hh+':'+mm+':'+ss+ms+zone);return Number.isFinite(t)?t:null;}
// Represent unzoned wall-clock times numerically without asserting a real timezone.
function wallTimestamp(line){const m=String(line).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(\.\d{1,3})?\s*;/);if(!m)return null;const [,y,mo,d,hh,mm,ss,ms='']=m;if(+y<1970||+mo<1||+mo>12||+d<1||+d>new Date(Date.UTC(+y,+mo,0)).getUTCDate()||+hh>23||+mm>59||+ss>59)return null;const t=Date.parse(y+'-'+mo+'-'+d+'T'+hh+':'+mm+':'+ss+ms+'Z');return Number.isFinite(t)?t:null;}
function clockBounds(lines){const out={zoned:{min:null,max:null,rollback:0,records:0},wall:{min:null,max:null,rollback:0,records:0}},last={zoned:null,wall:null};for(const raw of lines){const line=raw.slice(0,100),z=timestamp(line),w=z===null?wallTimestamp(line):null;for(const [kind,t] of [['zoned',z],['wall',w]]){if(t===null)continue;const b=out[kind];b.records++;if(last[kind]!==null&&t<last[kind])b.rollback++;last[kind]=t;b.min=b.min===null?t:Math.min(b.min,t);b.max=b.max===null?t:Math.max(b.max,t);}}return out;}
function compareGroups(a,b){const map=new Map();for(const [side,r] of [['before',a],['after',b]])for(const x of r?.groups||[]){const key=x.protocol+'|'+x.rule,item=map.get(key)||{protocol:x.protocol,rule:x.rule,label:x.label,before:0,after:0};item[side]=x.count;map.set(key,item);}return [...map.values()].map(x=>({...x,delta:x.after-x.before})).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));}
function analyze(raw,options={}){const limit=options.full===true?8*1024*1024:LIMIT,maxLines=options.full===true?200000:MAX_LINES;
 if(typeof raw!=='string')throw Error('Očakáva sa textový log.');
 if(raw.length>limit)throw Error('Log je príliš veľký pre zvolený režim analýzy.');
 if(raw.indexOf('\0')>=0||/^\s*[<{]/.test(raw))throw Error('Očakáva sa obyčajný textový log, nie XML, JSON alebo binárny súbor.');
 const lines=raw.split(/\r\n|\n|\r/);if(lines.length>maxLines)throw Error('Maximálne '+maxLines+' riadkov; vyberte kratší úsek logu.');
 const groups=new Map(),events=[],clock=clockBounds(lines);let matched=0,protocolLines=0,unparsedTime=0,timedCount=0;
 for(let i=0;i<lines.length;i++){
  const line=lines[i].slice(0,2000);
  const p=protocols.find(([,re])=>re.test(line));if(!p)continue;protocolLines++;
  if(/\b(?:QUITTED|CLEARED|ACKNOWLEDGED|no\s+(?:errors?|failures?|timeouts?|crc\s+errors?)|without\s+errors?|0\s+errors?|errors?\s*[:=]\s*0|kein(?:e|en)?\s+fehler|bez\s+ch[ýy]b|recovered|reconnected|restored|resolved|online again)\b/i.test(line))continue;
  const r=rules.find(x=>x.pattern.test(line));if(!r)continue;matched++;
  const key=p[0]+'|'+r.id;const g=groups.get(key)||{protocol:p[0],rule:r.id,label:r.label,advice:r.advice,count:0,lines:[]};
  g.count++;if(g.lines.length<12)g.lines.push(i+1);const t=timestamp(line),wall=t===null?wallTimestamp(line):null;if(t===null)unparsedTime++;else timedCount++;if(!g.periods)g.periods={zoned:{h24:0,prev24:0,d7:0},wall:{h24:0,prev24:0,d7:0}};for(const [kind,at] of [['zoned',t],['wall',wall]]){if(at===null)continue;const age=clock[kind].max-at,b=g.periods[kind];if(age<86400000)b.h24++;else if(age<172800000)b.prev24++;if(age<604800000)b.d7++;}groups.set(key,g);events.push({t,wall,line:i+1,protocol:p[0],rule:r.id,label:r.label});if(events.length>1000)events.shift();
 }
 return {source:'text-log',lineCount:lines.length,protocolLines,matched,events,unparsedTime,timedCount,clock,groups:[...groups.values()].sort((a,b)=>b.count-a.count),note:'Historické textové indikácie. Nejde o potvrdené aktuálne poruchy ani počet unikátnych incidentov. Nulový počet nezaručuje bezchybnú komunikáciu.'};
}
const api={analyze,timestamp,wallTimestamp,clockBounds,compareGroups};if(typeof module!=='undefined')module.exports=api;else root.LoxCommunication=api;
})(typeof globalThis!=='undefined'?globalThis:this);
