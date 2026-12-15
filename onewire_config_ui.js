(function(){
  'use strict';
  const $=id=>document.getElementById(id),C=window.LoxWireConfig;
  let project=null,binding=null,epoch=0,nativePending=false;
  function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
  function inventory(){return window.rc16InventoryEvidence?.()||null;}
  function target(){return inventory()?JSON.stringify([lastHealth.device,$('ip').value.trim(),Number($('port').value)]):null;}
  function reset(){epoch++;nativePending=false;project=null;binding=null;$('wireConfigText').value='';$('wireConfigFile').value='';$('wireConfigConfirm').checked=false;draw();}
  function draw(){
    const active=target();
    if(binding!==active){binding=null;$('wireConfigConfirm').checked=false;}
    $('wireConfigConfirm').disabled=!project||project.serverCount!==1||project.unscopedExtensions>0||project.unscopedDevices>0||!active;
    $('wireConfigExport').disabled=!project;
    const out=$('wireConfigResult');out.replaceChildren();
    if(!project)return;
    const grid=node('div');grid.className='rc7-comparegrid';
    for(const [title,value] of [['Extensiony v projekte',project.extensions.length],['Zariadenia v projekte',project.deviceCount],['Vstupné kanály v projekte',project.channelCount],['ROM s platným CRC',project.romVerified]]){
      const cell=node('div');cell.className='rc7-comparecell';cell.append(node('small',title),node('strong',String(value)));grid.append(cell);
    }
    out.append(grid,node('p','Uložená konfigurácia neurčuje aktuálny počet pripojených čidiel ani ich online stav. Jeden DS2438 môže mať viac vstupných kanálov.'));
    if(project.unverifiedRoms||project.conflictingRoms||project.duplicateRoms||project.unscopedDevices)out.append(node('p','Na preverenie v projekte: ROM bez overeného CRC '+project.unverifiedRoms+', nesúlad rodiny '+project.conflictingRoms+', opakované ROM '+project.duplicateRoms+', zariadenia mimo rozpoznaného Extensionu '+project.unscopedDevices+'. Nie je to dôkaz hardvérovej poruchy.'));
    if(!project.extensions.length)out.append(node('p','V podporovanej štruktúre projektu sa nenašiel 1-Wire Extension. Iné formáty nie sú vylúčené.'));
    for(const ext of project.extensions){
      const details=node('details');details.append(node('summary',ext.label+' · '+ext.devices.length+' zariadení'));
      for(const d of ext.devices){
        const row=node('div');row.className='rc-row';
        row.append(node('b',d.label),node('p',d.chip+' · '+d.channels.length+' vstupných kanálov · ROM: '+({valid:'platné CRC',unverified:'neoverený',conflict:'nesúlad rodiny'})[d.romState]));
        if(d.channels.length)row.append(node('p',d.channels.map(c=>c.label).join(' · ')));
        if(d.pollRaw!==null)row.append(node('small','Interval v exporte: '+d.pollRaw+' (Poll). Jednotka v súbore chýba; overte sekundy vo vlastnostiach senzora v Configu.'));
        details.append(row);
      }
      out.append(details);
    }
    const comparison=C.compare(project,inventory(),!!binding&&binding===active);
    const text={
      'unsupported-scope':'Porovnanie vyžaduje projekt s jedným rozpoznaným Miniserverom a priradenými Extensionmi aj zariadeniami. Tento projekt možno iba prezerať.',
      'no-inventory':'Na porovnanie načítajte inventár z overeného Miniservera. Projekt možno prezerať aj offline.',
      unconfirmed:'Pred porovnaním potvrďte, že uložený projekt patrí práve načítanej inštalácii.'
    };
    if(comparison.status==='label-comparison')out.append(node('p','Porovnanie názvov vstupov · zhody: '+comparison.matchedLabels+' · v odpovediach nerozpoznané: '+comparison.notRecognizedLabels+' · nejednoznačné: '+comparison.ambiguousLabels+'.'),node('small',comparison.notice));
    else out.append(node('p',text[comparison.status]||'Porovnanie nie je dostupné.'));
  }
  function load(raw){
    project=null;binding=null;$('wireConfigConfirm').checked=false;$('wireConfigText').value='';
    try{project=C.parse(raw);$('wireConfigStatus').textContent='Projekt načítaný lokálne. Údaje sú iba v tejto relácii.';}
    catch(e){$('wireConfigStatus').textContent=e.message;}
    draw();
  }
  $('wireConfigRead').onclick=()=>{epoch++;nativePending=false;load($('wireConfigText').value);};
  $('wireConfigClear').onclick=()=>{reset();$('wireConfigStatus').textContent='Import vymazaný.';};
  $('wireConfigPick').onclick=()=>{
    if(nativeAvailable()&&typeof NativeDiagnostic.pickWireConfig==='function'){
      if(nativePending)return;
      epoch++;nativePending=true;NativeDiagnostic.pickWireConfig(String(epoch));
    }else $('wireConfigFile').click();
  };
  $('wireConfigFile').onchange=async()=>{
    const file=$('wireConfigFile').files[0],ticket=++epoch;nativePending=false;
    if(!file)return;
    if(file.size>C.MAX_BYTES){reset();$('wireConfigStatus').textContent='Projekt môže mať najviac 2 MiB.';return;}
    try{const raw=await file.text();if(ticket===epoch)load(raw);}
    catch(e){if(ticket===epoch){reset();$('wireConfigStatus').textContent='Súbor sa nepodarilo načítať.';}}
    finally{if(ticket===epoch)$('wireConfigFile').value='';}
  };
  window.receiveWireConfig=(ticket,raw)=>{
    if(!nativePending||ticket!==String(epoch))return;
    nativePending=false;
    if(typeof raw==='string')load(raw);
    else $('wireConfigStatus').textContent='Výber súboru bol zrušený alebo súbor nie je čitateľný (max. 2 MiB).';
  };
  $('wireConfigConfirm').onchange=()=>{binding=$('wireConfigConfirm').checked?target():null;draw();};
  $('wireConfigExport').onclick=()=>{
    draw();if(!project)return;
    const raw=JSON.stringify(C.summary(project,C.compare(project,inventory(),!!binding&&binding===target())),null,2);
    if(nativeAvailable())NativeDiagnostic.saveReport(raw);
    else{const a=node('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='lox-onewire-config-summary.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
  };
  for(const name of ['rc9RenderInventory','rc10ClearInventory','receiveHealth']){
    const previous=window[name];window[name]=(...args)=>{const result=previous(...args);draw();return result;};
  }
  for(const id of ['ip','port'])$(id).addEventListener('input',()=>{binding=null;$('wireConfigConfirm').checked=false;draw();});
  draw();
})();
