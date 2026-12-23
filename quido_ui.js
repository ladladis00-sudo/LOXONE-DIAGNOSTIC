(function(){
'use strict';
const $=id=>document.getElementById(id),Q=LoxQuido;
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
let data=null,source='import',sourceIdentity='',debugData=null;
const panel=node('section');panel.id='quidoPanel';panel.hidden=true;panel.setAttribute('aria-labelledby','quidoHeading');
panel.innerHTML=`<div class="quido-heading"><h2 id="quidoHeading">Quido: spojenie a tlačidlá</h2><p>V ktorom kroku skončil skript podľa posledného záznamu.</p></div>
<div class="quido-actions"><button id="quidoFetch" class="primary">Načítať log z Miniservera</button><button id="quidoAuth">Prihlásiť a načítať</button></div>
<p id="quidoStatus" role="status">Načítajte log alebo vložte jeho text.</p>
<details class="quido-import"><summary>Ďalšie zdroje záznamov</summary><label for="quidoPaste">Textový log s riadkami QDIAG/1</label><textarea id="quidoPaste" rows="5" maxlength="8388608" spellcheck="false"></textarea><div class="quido-actions"><button id="quidoAnalyze">Vyhodnotiť text</button><label class="quido-file">Otvoriť súbor<input id="quidoFile" type="file" accept=".txt,.log,text/plain"></label><button id="quidoUseDebug">Použiť diagnostický príjem</button></div><p>Pôvodný text zostáva iba v tejto relácii. Súhrn obsahuje len časy a číselné počítadlá.</p></details>
<label for="quidoBridge">Vstupný mostík</label><select id="quidoBridge" disabled></select>
<div id="quidoResult" class="quido-result" aria-live="polite"></div><button id="quidoExport" disabled>Exportovať súhrn</button>
<details><summary>Priebeh obnovy a počítadlá</summary><div id="quidoTimeline"></div></details>
<details><summary>Ako zistiť, kde stojí tlačidlo</summary><ol><li>Pri stlačení overte kontrolku príslušného vstupu Quida. Kontrolky Ethernetu ju nenahrádzajú.</li><li>Obnovte log po jednom pomalom stlačení a uvoľnení. Porovnajte počet notifikácií a zápisov výstupov skriptu.</li><li>Ak správy aj zápisy pribúdajú, preverujte dekodér a následnú logiku v skúške vstupu. Počítadlá nerozlišujú konkrétne tlačidlo od ostatných vstupov.</li></ol><button id="quidoSignal">Otvoriť skúšku vstupu</button><button id="quidoDebug">Otvoriť diagnostický príjem</button></details>
<details><summary>Opravený skript a hranice merania</summary><p>Po nasadení vstupného skriptu QDIAG/1 sa overuje potvrdenie vypnutia, zapnutia, nastavenie notifikácií a prijatie vstupných dát. Pri strate odpovedí sa opakuje obnova s odstupom najviac 30 sekúnd medzi cyklami.</p><p>Nové počítadlá vyžadujú aktualizovaný vstupný mostík. Voliteľný priamy príjem v mobile vyžaduje nastavený cieľ odosielania v tomto skripte; binárne správy Loxone Monitora sa tu nedekódujú. Pôvodný výstupný program relé ostáva samostatný. Túto opravu najprv overte pre svoj Miniserver, firmvér a existujúce dekodéry.</p><p>Tento nástroj číta záznamy. Nevykonáva priamy sieťový test Quida ani nenahráva PLC program. Doručenie UDP alebo zápis skriptu nepotvrdzuje zopnutie svetla. Stratené krátke stlačenie sa spätne neobnoví.</p></details>`;
$('communication').append(panel);
const launch=node('button','Quido: spojenie a tlačidlá');launch.id='quidoLaunch';launch.onclick=()=>window.openQuidoDiagnostics();$('communication').prepend(launch);
function value(root,label,text){const row=node('div',undefined,'quido-value');row.append(node('span',label),node('b',text));root.append(row);}
function draw(){
 const list=Q.bridges(data),selected=Number($('quidoBridge').value),current=list.find(x=>x.id===selected)||list[0];
 const choices=$('quidoBridge');choices.replaceChildren();choices.disabled=!list.length;
 for(const b of list){const option=node('option','Mostík '+b.id);option.value=b.id;choices.append(option);}if(current)choices.value=current.id;
 const root=$('quidoResult');root.replaceChildren();const state=current||Q.assessment(null);
 root.dataset.state=state.status;root.append(node('h3',state.title),node('p',state.detail));
 $('quidoExport').disabled=!data?.records.length;const history=$('quidoTimeline');history.replaceChildren();
 if(!current){if(data?.legacy)root.append(node('p','Log obsahuje staršie hlásenia SPINEL. Chýbajú v ňom počítadlá opraveného skriptu.'));return;}
 const r=current.latest;root.append(node('p',({'device-log':'Načítaný log Miniservera','passive-udp':'Prijatý UDP text · pôvod paketu nie je autentifikovaný',import:'Vložený textový log'})[source]+' · riadok '+r.line+(r.clock?' · čas v logu '+r.clock:''),'quido-source'));
 root.append(node('p','Ide o stav pri vzniku záznamu, nie o aktuálne živé meranie.','quido-source'));
 const readings=node('div',undefined,'quido-readings');
 value(readings,'Notifikácie',r.cfg===1?'Nastavenie potvrdené':'Nepotvrdené');
 value(readings,'Prijaté vstupné správy',r.input);
 value(readings,'Z toho notifikácie zmien',r.notify);
 value(readings,'Zápisy výstupov skriptu',r.writes);
 value(readings,'Vek vstupných dát pri zázname',r.age<0?'Ešte neprijaté':r.age+' s');
 value(readings,'Dokončené obnovy',r.recovered);
 value(readings,'Následná logika a svetlo','Nemerané');root.append(readings);
 if(current.delta)root.append(node('p','Od predchádzajúceho porovnateľného záznamu: '+current.delta.notify+' notifikácií, '+current.delta.writes+' zápisov.'));
 if(current.note)root.append(node('p',current.note));
 const counters=node('div',undefined,'quido-readings');
 for(const [k,label] of [['rx','Prijaté zodpovedajúce rámce'],['bad','Odmietnuté chybné rámce'],['ignored','Ignorované dáta / bajty'],['timeout','Vypršané čakania'],['openerr','Chyby otvorenia socketu'],['writeerr','Chyby odosielania'],['reconnect','Opätovné otvorenia socketu']])value(counters,label,r[k]);
 history.append(counters,node('p','Počítadlá sú kumulatívne od štartu programu. Nejde o počet samostatných výpadkov.'));
 if(r.reason===5)history.append(node('p','Chýbajúca odpoveď nerozlíši poruchu napájania, powerline, IP nastavenia či zariadenia.'));
 if(r.ack>0)history.append(node('p','Potvrdenie Spinel ACK: '+r.ack+' (odmietnutá požiadavka).'));
 for(const item of (data.records||[]).filter(x=>x.b===r.b).slice(-12).reverse()){
  const row=node('div',undefined,'quido-event');row.append(node('b',Q.phases[item.phase]),node('small',(item.clock||'Bez rozpoznaného času')+' · sekvencia '+item.seq+' · '+Q.reasons[item.reason]));history.append(row);
 }
 if(data.malformed)history.append(node('p',data.malformed+' riadkov QDIAG sa nepodarilo overiť.'));
}
function reset(){data=null;sourceIdentity='';draw();}
window.quidoResetLog=reset;
window.quidoObserveDebugRows=(rows,mode)=>{try{debugData=mode==='udp'?Q.analyze(rows.map(r=>r.text).join('\n')):null;if(source==='passive-udp'){data=debugData;draw();}}catch{debugData=null;}};
window.quidoObserveLog=(raw,identity='')=>{data=Q.analyze(raw);sourceIdentity=identity;source=identity?'device-log':'import';$('quidoStatus').textContent=data.records.length?'Záznamy skriptu boli načítané.':'Log neobsahuje overiteľné riadky QDIAG/1.';draw();};
function imported(raw){reset();try{source='import';window.quidoObserveLog(raw);}catch(e){$('quidoStatus').textContent=e.message;}}
window.openQuidoDiagnostics=()=>{tab('communication');panel.hidden=false;$('communication').classList.add('quido-mode');draw();window.scrollTo(0,0);};
$('quidoAnalyze').onclick=()=>imported($('quidoPaste').value);
$('quidoUseDebug').onclick=()=>{source='passive-udp';sourceIdentity='';data=debugData;$('quidoStatus').textContent=data?.records.length?'Použitá vzorka diagnostického príjmu. Ďalšie prijaté správy ju obnovia.':'Najskôr spustite diagnostický príjem a prijmite správy QDIAG/1.';draw();};
$('quidoFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;reset();try{if(f.size>8*1024*1024)throw Error('Maximálne 8 MiB.');imported(await f.text());}catch(err){$('quidoStatus').textContent=err.message;}e.target.value='';};
$('quidoBridge').onchange=draw;
for(const [id,button] of [['quidoFetch','logFetch'],['quidoAuth','logAuth']])$(id).onclick=()=>{reset();$(button).click();$('quidoStatus').textContent=$('logStatus').textContent;};
$('quidoSignal').onclick=()=>{if(window.ownerOpenTool)window.ownerOpenTool('signal');else window.openSignalCheck();};
$('quidoDebug').onclick=()=>{if(window.ownerOpenTool)window.ownerOpenTool('debug');else{tab('communication');window.rc5Topic?.('debug');}};
$('quidoExport').onclick=()=>{if(!data?.records.length)return;const raw=JSON.stringify(Q.report(data,{source}),null,2);if(nativeAvailable())NativeDiagnostic.saveReport(raw);else{const a=node('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='quido-diagnostika.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}};
for(const id of ['ip','port','v250Profile'])$(id).addEventListener(id==='v250Profile'?'change':'input',()=>{debugData=null;reset();});
const oldReceive=window.receiveLog;window.receiveLog=(status,...args)=>{oldReceive(status,...args);if(status!=='ok'){$('quidoStatus').textContent=args[0]||'Log sa nepodarilo načítať.';draw();}};
const oldHealth=window.receiveHealth;window.receiveHealth=(...args)=>{oldHealth(...args);if(sourceIdentity&&sourceIdentity!==args[2])reset();};
const oldTab=tab;tab=function(id){panel.hidden=true;$('communication').classList.remove('quido-mode');oldTab(id);};
draw();
})();
