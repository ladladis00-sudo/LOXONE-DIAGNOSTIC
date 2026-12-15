(function(){
  'use strict';
  const $=id=>document.getElementById(id),O=LoxOutage;
  let result=null,evaluations=[],opened=false;
  const workspace=document.createElement('div');workspace.id='outageWorkspace';workspace.hidden=true;
  workspace.innerHTML=`
    <div class="outage-heading"><div><span class="studio-eyebrow">INCIDENT / HISTÓRIA</span><h2>Vyšetriť výpadok</h2><p>Tlačidlá nereagovali alebo sa systém zotavil až po reštarte.</p></div><button id="outageBack">Ďalšie odporúčania</button></div>
    <div class="outage-layout"><div class="outage-inputs">
      <h3>1. Kedy a čo sa stalo</h3>
      <div class="outage-dates"><label>Od<input id="outageStart" type="datetime-local" step="1"></label><label>Do<input id="outageEnd" type="datetime-local" step="1"></label></div>
      <p class="pro-note">Zadajte čas podľa hodín Miniservera. Neznámy čas môžete ohraničiť celým dňom.</p>
      <button id="outageYesterday">Vybrať včerajší deň</button>
      <label class="outage-alternate"><input id="outageAlternate" type="checkbox"> Nie som si istý dňom — preveriť aj predchádzajúci deň</label>
      <details class="outage-context"><summary id="outageContextSummary">Doplniť rozsah a priebeh výpadku</summary>
      <label for="outageScope">Rozsah tlačidiel</label><select id="outageScope"><option value="unknown">Neviem presne</option><option value="all">Nereagovali všetky</option><option value="partial">Nereagovala iba časť</option></select>
      <label for="outageApp">Ovládanie cez aplikáciu počas výpadku</label><select id="outageApp"><option value="unknown">Neviem</option><option value="worked">Fungovalo</option><option value="failed">Nefungovalo</option><option value="not-tried">Neskúšal som</option></select>
      <label for="outageQuido">Tlačidlá alebo svetlá používajú Papouch Quido</label><select id="outageQuido"><option value="unknown">Neviem</option><option value="yes">Áno</option><option value="no">Nie</option></select>
      <div class="outage-pair"><label>Vypol som napájanie<select id="outagePower"><option value="unknown">Neurčené</option><option value="yes">Áno</option><option value="no">Nie</option></select></label><label>Potom už fungovalo<select id="outageRecovered"><option value="unknown">Neurčené</option><option value="yes">Áno</option><option value="no">Nie</option></select></label></div>
      <label for="outagePowerScope">Čo bolo vypnuté z napájania</label><select id="outagePowerScope" disabled>${Object.entries(O.powerScopes).map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('')}</select>
      <label for="outageIntervention">Napájanie znova zapnuté o (voliteľné)</label><input id="outageIntervention" type="datetime-local" step="1" disabled>
      </details>
      <details class="outage-clock"><summary>Časové pásmo a uložené obdobia</summary><label for="outageOffset">Overené pásmo Miniservera pre skúmané dni</label><input id="outageOffset" maxlength="6" placeholder="napr. +01:00" autocomplete="off"><p class="pro-note">Vyplňte iba overené pásmo. Prázdne pole ponechá log oddelený od času telefónu.</p><div class="actions"><button id="outageSave">Zapamätať obdobie</button></div><label for="outageSaved">Uložené obdobia tejto inštalácie</label><select id="outageSaved"><option value="">Bez výberu</option></select><button id="outageRestore">Použiť uložené obdobie</button></details>
    </div><div class="outage-evidence">
      <h3>2. Načítať záznamy z času výpadku</h3><p class="pro-note">Potrebujeme systémový log, ktorý obsahuje zvolené obdobie. Samotná dnešná kontrola starší výpadok nevysvetlí.</p>
      <div class="outage-tools"><button id="outageReadLog">Načítať systémový log</button><button id="outageImportLog">Importovať uložený log</button><button id="outageScan">Skontrolovať terajší stav</button></div>
      <details class="outage-source-details"><summary>Aké podklady sú k dispozícii</summary><div id="outageSources" class="outage-sources"></div></details>
      <h3>3. Vyhodnotiť obdobie</h3><button id="outageAnalyze" class="primary">Preveriť, čo sa stalo</button><p id="outageStatus" role="status" class="pro-note">Najskôr vyberte obdobie a doplňte log.</p>
      <div id="outageResult" aria-live="polite"><div class="outage-empty"><strong>Čo vieme doložiť z času výpadku?</strong><p>Časová os odlíši udalosti pred zásahom od reštartu, ktorý ste urobili na obnovenie prevádzky.</p></div></div>
      <div class="outage-export"><button id="outageExport" disabled>Uložiť servisný súhrn</button><small>JSON bez názvov zariadení, adries a surových správ.</small></div>
      <details id="outageNext"><summary>Zachytiť ďalší výpadok</summary><p>Black Box vie zaznamenávať odpovede API. Samotná dostupnosť API nepreukazuje, že reagujú tlačidlá.</p><div class="outage-tools"><button id="outageWatch">Nastaviť Black Box</button><button id="outageMonitor">Zmerať CPU a odozvu</button><button id="outageLive">Sledovať dostupné živé stavy</button></div><p class="pro-note">Pri opakovaní, ak je to možné, najprv zachovajte log a stav systému. Fyzické vstupy porovnajte v Config LiveView. Elektrické merania patria technikovi.</p></details>
    </div></div>`;
  const moduleHeading=$('triage').querySelector(':scope > .studio-modulehead');
  if(moduleHeading)moduleHeading.after(workspace);else $('triage').prepend(workspace);
  function n(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
  function device(){return window.rc17LocalIdentity?.()||null;}
  function input(){return O.draft({start:$('outageStart').value,end:$('outageEnd').value,offset:$('outageOffset').value,scope:$('outageScope').value,app:$('outageApp').value,quido:$('outageQuido').value,powerCycle:$('outagePower').value,powerScope:$('outagePowerScope').value,recovered:$('outageRecovered').value,intervention:$('outageIntervention').value,alternatePreviousDay:$('outageAlternate').checked});}
  function powerFields(){
    const disabled=$('outagePower').value!=='yes';
    $('outageIntervention').disabled=disabled;$('outagePowerScope').disabled=disabled;
    if(disabled){$('outageIntervention').value='';$('outagePowerScope').value='unknown';}
  }
  function fill(form){
    for(const [id,key] of [['outageStart','start'],['outageEnd','end'],['outageIntervention','intervention']])$(id).value=(form[key]||'').replace(' ','T');
    for(const [id,key] of [['outageScope','scope'],['outageApp','app'],['outageQuido','quido'],['outagePower','powerCycle'],['outagePowerScope','powerScope'],['outageRecovered','recovered']])$(id).value=form[key]||'unknown';
    const z=form.offset;$('outageOffset').value=z===null||z===undefined?'':(z<0?'-':'+')+String(Math.floor(Math.abs(z)/60)).padStart(2,'0')+':'+String(Math.abs(z)%60).padStart(2,'0');
    powerFields();
    $('outageAlternate').checked=form.alternatePreviousDay===true;
  }
  function yesterday(){
    const date=new Date();date.setDate(date.getDate()-1);
    const day=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
    $('outageStart').value=day+'T00:00:00';$('outageEnd').value=day+'T23:59:59';$('outageIntervention').value='';invalidate();
  }
  function sources(){
    const facts=[];
    if($('outageScope').value==='all')facts.push('Všetky tlačidlá');else if($('outageScope').value==='partial')facts.push('Časť tlačidiel');
    if($('outageApp').value==='failed')facts.push('aplikácia neovládala');else if($('outageApp').value==='worked')facts.push('aplikácia ovládala');
    if($('outageQuido').value==='yes')facts.push('Quido');
    if($('outagePower').value==='yes')facts.push($('outageRecovered').value==='yes'?'po zapnutí fungovalo':'vypnuté napájanie');
    if($('outagePower').value==='yes'&&$('outagePowerScope').value!=='unknown')facts.push('vypnuté: '+O.powerScopes[$('outagePowerScope').value]);
    $('outageContextSummary').textContent=facts.join(' · ')||'Doplniť rozsah a priebeh výpadku';
    const out=$('outageSources');out.replaceChildren();
    const bound=!!device()&&device()===logDevice&&!!outageIndex;
    for(const [title,detail,ok] of [
      ['Systémový log',!outageIndex?'Zatiaľ nenačítaný':bound?'Priradený k overenej inštalácii':'Samostatný alebo nepriradený zdroj',bound],
      ['História a Black Box',device()?'Zlučujú sa iba s overeným časovým pásmom':'Najskôr overte Miniserver',!!device()],
      ['Fyzické stlačenia tlačidiel','Samotný scan ich spätne nepreukáže',false]
    ]){const row=n('div',undefined,'outage-source');row.dataset.available=String(ok);row.append(n('strong',title),n('small',detail));out.append(row);}
  }
  function invalidate(){result=null;evaluations=[];$('outageExport').disabled=true;$('outageResult').replaceChildren(n('p','Vyhodnoťte dôkazy pre zvolené obdobie.','outage-empty'));sources();}
  function cases(){
    try{const raw=localStorage.getItem('lox-outage-periods')||'[]';if(raw.length>100000)return [];return JSON.parse(raw).slice(0,20).flatMap(x=>{
      try{if(!(x.device===''||/^[a-f0-9]{64}$/.test(x.device))||!Number.isFinite(Date.parse(x.createdAt)))return [];return [{device:x.device,createdAt:x.createdAt,form:O.draft(x.form)}];}catch(e){return [];}
    });}catch(e){return [];}
  }
  function saved(){const select=$('outageSaved');select.replaceChildren(n('option','Vyberte uložené obdobie'));select.firstChild.value='';cases().forEach((x,i)=>{if(x.device!==(device()||''))return;const o=n('option',x.form.start+' → '+x.form.end);o.value=String(i);select.append(o);});}
  function draw(model){
    const out=$('outageResult');out.replaceChildren();out.classList.remove('outage-updated');void out.offsetWidth;out.classList.add('outage-updated');
    if(evaluations.length>1){
      const choices=n('div',undefined,'outage-candidates');choices.append(n('p','Dva možné dni toho istého incidentu. Vyberte, ktorý súhrn chcete pozrieť.'));
      for(const candidate of evaluations){const count=Object.entries(candidate.counts).filter(([key])=>key!=='intervention').reduce((n,[,value])=>n+value,0),b=n('button',candidate.form.start.slice(0,10)+' · '+count+' rozpoznaných záznamov');b.setAttribute('aria-pressed',String(candidate===model));b.onclick=()=>{result=candidate;draw(candidate);};choices.append(b);}
      out.append(choices);
    }
    const heading=n('div',undefined,'outage-verdict');heading.append(n('span','3. Zistenia','studio-eyebrow'),n('h3',model.headline),n('p',model.conclusion),n('small','Vyhodnotené '+new Date(model.createdAt).toLocaleString()));out.append(heading);
    const c=model.coverage,coverage=n('p','V období: '+c.historySamples+' uložených kontrol · '+c.cpuSamples+' vzoriek CPU · '+c.backgroundSamples+' záznamov Black Box.','outage-coverage');out.append(coverage);
    if(model.form.powerScope!=='unknown')out.append(n('p','Používateľ uvádza vypnutie: '+O.powerScopes[model.form.powerScope]+'.','outage-coverage'));
    for(const direction of model.directions){const row=n('section',undefined,'outage-direction');row.append(n('h4',direction.title),n('p',direction.evidence),n('p',direction.next));out.append(row);}
    const timeline=n('div',undefined,'outage-timeline');timeline.append(n('h3','Časová os'),n('small',model.form.start+' → '+model.form.end+' · hodiny Miniservera · kontext 15 min pred a po'));
    if(!model.timeline.length)timeline.append(n('p','V dodaných údajoch sa pre tento interval nenašli rozpoznané udalosti. Nie je to dôkaz bezchybnosti.'));
    const phases={before:'Pred obdobím',incident:'Počas obdobia','after-intervention':'Po uvedenom zapnutí napájania',after:'Po období'};
    for(const event of model.timeline){
      const row=n('div',undefined,'outage-event');row.dataset.phase=event.phase;
      const time=n('time',event.wall.slice(11));time.title=event.wall;
      const content=n('div');content.append(n('strong',O.types[event.type]+(event.protocol?' · '+event.protocol:'')+(event.count>1?' · '+event.count+'×':'')),n('small',event.wall.slice(0,10)+' · '+({log:'Log',scan:'Uložená kontrola',background:'Black Box',user:'Údaj používateľa'})[event.source]+' · '+phases[event.phase]+(event.line?' · riadok '+event.line+(event.lastLine!==event.line?'–'+event.lastLine:''):'')));
      row.append(time,content);timeline.append(row);
    }
    if(model.timelineTotal>model.timeline.length)timeline.append(n('small','Zobrazených '+model.timeline.length+' z '+model.timelineTotal+' skupín udalostí; prednosť majú systémové indikácie.'));
    out.append(timeline);
    if(model.nearbyRestart){
      const e=model.nearbyRestart,row=n('section',undefined,'outage-direction');row.append(n('h4','Neskorší reštart mimo obdobia'),n('p',e.wall+' · '+e.minutesAfterEnd+' min po konci obdobia'+(e.line?' · riadok '+e.line:'')),n('p','Tento záznam nie je započítaný do incidentu. Pri približnom čase môžete rozšíriť obdobie; čas ručného zásahu sa tým neurčí.'));
      const end=O.wall(e.wall).t+10*60000,b=n('button','Zahrnúť neskorší reštart');b.id='outageIncludeRestart';b.disabled=end-O.wall(model.form.start).t>(model.form.alternatePreviousDay?1:7)*86400000;b.onclick=()=>{fill({...model.form,end:new Date(end).toISOString().slice(0,19).replace('T',' ')});invalidate();analyze();};row.append(b);if(b.disabled)row.append(n('p','Pre zahrnutie reštartu najskôr skráťte zvolené obdobie.'));out.append(row);
    }
    const notes=n('details');notes.append(n('summary','Pokrytie a hranice záveru ('+model.notes.length+')'));for(const text of model.notes)notes.append(n('p',text));notes.open=!c.logOverlap;out.append(notes);
    $('outageExport').disabled=false;
  }
  function analyze(){
    try{
      const id=device();let background=null;
      if(id&&nativeAvailable()&&typeof NativeDiagnostic.backgroundWatchReport==='function')try{background=JSON.parse(NativeDiagnostic.backgroundWatchReport(id));}catch(e){}
      evaluations=O.alternatives({draft:input(),device:id,scan:lastHealth,index:outageIndex,logDevice,history:scans,background});result=evaluations[0];
      draw(result);sources();$('outageStatus').textContent='Vyhodnotenie používa iba dostupné pozorovania. Časové pásmo sa nedopĺňa automaticky.';
    }catch(e){invalidate();$('outageStatus').textContent=e.message;}
  }
  function open(){tab('triage');opened=true;$('triage').classList.add('outage-mode');workspace.hidden=false;sources();saved();$('triage').scrollTop=0;window.scrollTo(0,0);}
  window.openOutage=open;
  $('outageAnalyze').onclick=analyze;$('outageYesterday').onclick=yesterday;
  $('outageBack').onclick=()=>{opened=false;workspace.hidden=true;$('triage').classList.remove('outage-mode');};
  for(const id of ['outageStart','outageEnd','outageScope','outageApp','outageQuido','outagePower','outagePowerScope','outageRecovered','outageIntervention','outageOffset','outageAlternate'])$(id).addEventListener('input',()=>{
    if(id==='outagePower')powerFields();
    invalidate();
  });
  $('outageSave').onclick=()=>{try{const form=input(),all=cases();all.unshift({device:device()||'',createdAt:new Date().toISOString(),form});localStorage.setItem('lox-outage-periods',JSON.stringify(all.slice(0,20)));saved();$('outageStatus').textContent='Obdobie a odpovede sú uložené lokálne. Log sa týmto nearchivuje.';}catch(e){$('outageStatus').textContent='Obdobie sa nepodarilo uložiť: '+e.message;}};
  $('outageRestore').onclick=()=>{const x=cases()[Number($('outageSaved').value)];if($('outageSaved').value===''||!x||x.device!==(device()||''))return;fill(x.form);invalidate();$('outageStatus').textContent='Obdobie obnovené. Vyhodnoťte ho s dostupnými dôkazmi.';};
  $('outageExport').onclick=()=>{if(!result)return;const raw=JSON.stringify(O.reportAlternatives(evaluations),null,2);if(nativeAvailable())NativeDiagnostic.saveReport(raw);else{const a=n('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='lox-outage-investigation.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}};
  function logs(){tab('communication');window.rc5Topic?.('logs');$('logFetch').scrollIntoView({block:'center'});}
  $('outageReadLog').onclick=()=>{logs();$('logFetch').click();};$('outageImportLog').onclick=()=>{logs();$('logPick').click();};
  $('outageScan').onclick=()=>{tab('connection');window.scrollTo(0,0);};
  $('outageWatch').onclick=()=>{tab('history');window.rc7History?.('watch');$('bgHours').scrollIntoView({block:'center'});};
  $('outageMonitor').onclick=()=>{tab('monitor');window.scrollTo(0,0);};
  $('outageLive').onclick=()=>{tab('sensors');window.rc6Live?.('stream');window.scrollTo(0,0);};
  window.outageChanged=()=>{invalidate();if(opened)saved();};
  const oldTab=tab;tab=function(id){oldTab(id);if(id!=='triage'){opened=false;workspace.hidden=true;$('triage').classList.remove('outage-mode');}};
  const oldHealth=window.receiveHealth;window.receiveHealth=(...args)=>{oldHealth(...args);invalidate();if(opened)saved();};
  for(const id of ['ip','port'])$(id).addEventListener('input',()=>{invalidate();if(opened)saved();});
  for(const id of ['outageHome','outageTriage'])$(id).onclick=open;
  yesterday();sources();
})();
