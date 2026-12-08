/* Conservative local text-log triage. No raw lines, IPs, serials or credentials in results. */
(function(root){
'use strict';
const LIMIT=512*1024, MAX_LINES=20000;
const rules=[
 {id:'timeout',label:'Časový limit / bez odpovede',pattern:/\b(?:timeout|timed\s*out|no\s+response|no\s+reply|zeitüberschreitung|keine antwort|bez odpovede|bez odezvy)\b/i,advice:'Overte dostupnosť zariadenia, intervaly dopytovania a konfiguráciu komunikácie v Loxone Config. Neotvárajte paralelné spojenie bez overenia podpory.'},
 {id:'crc',label:'CRC / kontrolný súčet',pattern:/\b(?:crc|checksum|prüfsumme|kontrolný súčet)\s*(?:error|failed|failure|mismatch|invalid|fehler|chyba|nesúhlas)|\b(?:bad|invalid|incorrect)\s+(?:crc|checksum)\b/i,advice:'Pri sériovej zbernici nechajte odborníka skontrolovať kabeláž, zakončenie a parametre komunikácie. CRC nie je typická chyba Modbus TCP.'},
 {id:'exception',label:'Výnimka protokolu',pattern:/\b(?:exception(?:\s+code)?\s*[:=]?\s*(?:0x[0-9a-f]+|\d+)|illegal\s+(?:data\s+address|function|data\s+value)|ungültige\s+adresse)\b/i,advice:'Porovnajte funkčný kód, register a dátový typ s dokumentáciou konkrétneho zariadenia.'},
 {id:'offline',label:'Nedostupnosť spojenia',pattern:/\b(?:offline|disconnected|connection\s+(?:refused|lost|failed|reset)|not\s+reachable|unreachable|nicht erreichbar|nedostupn[ýé]|odpojen[ýé])\b/i,advice:'Overte napájanie, sieť a stav zariadenia v Configu. Záznam môže opisovať už ukončený výpadok.'},
 {id:'error',label:'Všeobecná chybová indikácia',pattern:/\b(?:error|failure|failed|fehler|chyba|porucha|selhal)\b/i,advice:'Otvorte príslušný riadok v pôvodnom logu a overte kontext. Bez ďalších údajov nemožno určiť príčinu.'}
];
const protocols=[
 ['Modbus TCP',/\bmodbus[\s_-]*tcp\b/i],['Modbus RTU',/\bmodbus[\s_-]*rtu\b/i],['Modbus',/\bmodbus\b/i],
 ['Loxone Link',/\b(?:loxone\s+link|link\s+extension)\b/i],['Tree',/\b(?:loxone\s+tree|tree\s+(?:device|extension|bus))\b/i],['Air',/\b(?:loxone\s+air|air\s+(?:device|base|extension))\b/i]
];
function analyze(raw){
 if(typeof raw!=='string')throw Error('Očakáva sa textový log.');
 if(raw.length>LIMIT)throw Error('Log je príliš veľký (max. 512 KiB / 524288 znakov).');
 if(raw.indexOf('\0')>=0||/^\s*[<{]/.test(raw))throw Error('Očakáva sa obyčajný textový log, nie XML, JSON alebo binárny súbor.');
 const lines=raw.split(/\r\n|\n|\r/);if(lines.length>MAX_LINES)throw Error('Maximálne 20 000 riadkov; vyberte kratší úsek logu.');
 const groups=new Map();let matched=0,protocolLines=0;
 for(let i=0;i<lines.length;i++){
  const line=lines[i].slice(0,2000);
  const p=protocols.find(([,re])=>re.test(line));if(!p)continue;protocolLines++;
  if(/\b(?:no\s+(?:errors?|failures?|timeouts?|crc\s+errors?)|without\s+errors?|0\s+errors?|errors?\s*[:=]\s*0|kein(?:e|en)?\s+fehler|bez\s+ch[ýy]b|recovered|reconnected|restored|resolved|online again)\b/i.test(line))continue;
  const r=rules.find(x=>x.pattern.test(line));if(!r)continue;matched++;
  const key=p[0]+'|'+r.id;const g=groups.get(key)||{protocol:p[0],rule:r.id,label:r.label,advice:r.advice,count:0,lines:[]};
  g.count++;if(g.lines.length<12)g.lines.push(i+1);groups.set(key,g);
 }
 return {source:'text-log',lineCount:lines.length,protocolLines,matched,groups:[...groups.values()].sort((a,b)=>b.count-a.count),note:'Historické textové indikácie. Nejde o potvrdené aktuálne poruchy ani počet unikátnych incidentov. Nulový počet nezaručuje bezchybnú komunikáciu.'};
}
const api={analyze};if(typeof module!=='undefined')module.exports=api;else root.LoxCommunication=api;
})(typeof globalThis!=='undefined'?globalThis:this);
