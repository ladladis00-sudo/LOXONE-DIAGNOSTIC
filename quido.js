/* QDIAG/1 is an observation from a script, not proof of physical output state.
   Retains allowlisted numbers only. Never persist raw customer logs. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxQuido=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const fields='b run seq phase reason cfg rx input notify writes bad ignored timeout openerr writeerr reconnect recovered age wait ack'.split(' ');
const counters='rx input notify writes bad ignored timeout openerr writeerr reconnect recovered'.split(' ');
const phases=['Čakanie na obnovenie','Potvrdenie vypnutia notifikácií','Potvrdenie zapnutia notifikácií','Overenie nastavenia notifikácií','Prvé vstupné dáta','Príjem a kontrola spojenia','Odpoveď na kontrolné čítanie'];
const reasons=['Bez hlásenej chyby','Štart skriptu','Príjmový socket sa neotvoril','Odoslanie požiadavky zlyhalo','Čítanie socketu zlyhalo','Vypršalo čakanie na odpoveď','Quido odmietlo požiadavku','Notifikácie alebo ich maska nie sú potvrdené','Hodiny Miniservera sa posunuli dozadu'];
function parseLine(line,index=1){
 const match=String(line).slice(0,2048).match(/(?:^|[;\s'\"])QDIAG\/1 ((?:[a-z]+=-?\d+(?: |$|(?=\\n|['\"])))+)/);
 if(!match)return null;
 const pairs=match[1].trim().split(/ +/),out={};
 for(const pair of pairs){const m=pair.match(/^([a-z]+)=(-?\d+)$/);if(!m||!fields.includes(m[1])||Object.hasOwn(out,m[1]))return null;const n=Number(m[2]);if(!Number.isSafeInteger(n)||n>2147483647||n<(m[1]==='age'||m[1]==='ack'?-1:0))return null;out[m[1]]=n;}
 if(fields.some(k=>!Object.hasOwn(out,k))||out.b<1||out.b>32||out.seq<1||out.phase>6||out.wait>6||out.reason>8||out.cfg>1||out.ack>6)return null;
 const clock=String(line).match(/^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})?)(?=;|\s|$)/);
 return {...out,line:index,clock:clock?clock[1]:null};
}
function analyze(raw){
 if(typeof raw!=='string'||raw.length>8*1024*1024||raw.includes('\0'))throw Error('Vložte textový log do 8 MiB.');
 const lines=raw.split(/\r\n|\n|\r/);if(lines.length>200000)throw Error('Vyberte najviac 200 000 riadkov.');
 const records=[];let malformed=0,legacy=0;
 for(let i=0;i<lines.length;i++){
  if(lines[i].includes('QDIAG/1 ')){const r=parseLine(lines[i],i+1);if(r){records.push(r);if(records.length>1000)records.shift();}else malformed++;}
  else if(/\bSPINEL\b|\bQuidoUDP\b/.test(lines[i]))legacy++;
 }
 return {schema:1,source:'script-log',records,malformed,legacy,lineCount:lines.length};
}
function assessment(r){
 if(!r)return {title:'Chýbajú záznamy opraveného skriptu',detail:'Načítajte log so správami QDIAG/1. Starší log neobsahuje tieto počítadlá.',status:'unknown'};
 if(r.phase===0)return {title:reasons[r.reason],detail:'Posledný čakaný krok: '+phases[r.wait]+'. Skript bude skúšať obnovu s odstupom.',status:'review'};
 if(r.cfg!==1)return {title:phases[r.phase],detail:'Skript ešte nepotvrdil zapnutie notifikácií aj vstupné dáta.',status:'pending'};
 if(r.phase!==5)return {title:phases[r.phase],detail:'Nastavenie je potvrdené; v tomto zázname ešte prebieha čítanie.',status:'pending'};
 return {title:'Skript v poslednom zázname prijímal dáta',detail:'Potvrdené notifikácie a prijaté vstupné dáta. Reakcia následnej logiky a svetla tým nie je zmeraná.',status:'observed'};
}
function bridges(report){
 const map=new Map();for(const r of report?.records||[]){const pair=map.get(r.b)||[];pair.push(r);if(pair.length>2)pair.shift();map.set(r.b,pair);}
 return [...map.entries()].map(([id,pair])=>{
  const latest=pair[pair.length-1],prev=pair.length>1?pair[0]:null;
  const comparable=!!prev&&latest.run===prev.run&&latest.seq>prev.seq&&counters.every(k=>latest[k]>=prev[k]);
  const delta=comparable?Object.fromEntries(counters.map(k=>[k,latest[k]-prev[k]])):null;
  return {id,latest,delta,...assessment(latest),note:prev&&!comparable?'Počítadlá sa nedajú porovnať: nový beh, neúplné poradie alebo zmenený zdroj.':null};
 });
}
function report(data,options={}){return {schema:1,source:'script-log',transport:['device-log','import','passive-udp'].includes(options.source)?options.source:'unspecified',scope:'Historical QDIAG script observations; not proof of current network, individual buttons, decoder or physical outputs.',bridges:bridges(data),records:(data?.records||[]).slice(-120),malformed:data?.malformed||0,legacy:data?.legacy||0};}
return {analyze,parseLine,bridges,assessment,report,phases,reasons};
});
