// Installation-specific KNX context and meaningful readings; synthetic data only.
(()=>{
 const get=id=>document.getElementById(id),check=(ok,m)=>{if(!ok)throw Error('Owner KNX: '+m);},storageKey='lox-hardware-usage-v1',previous=localStorage.getItem(storageKey),device='f'.repeat(64),other='1'.repeat(64),ip=get('ip').value,port=Number(get('port').value);
 const rows=[{key:'identity',name:'DEMO identity',status:'ok',value:'Synthetic'},{key:'/jdev/sps/state',name:'Stav PLC',status:'ok',value:'PLC beží'},{key:'/jdev/sys/cpu',name:'CPU',status:'ok',value:'24 %'},{key:'/jdev/sys/heap',name:'Heap',status:'ok',value:'420/1000 kB'},{key:'/jdev/sys/numtasks',status:'ok',value:'12'},{key:'/jdev/sps/status',status:'ok',value:'Running 83/sec'},{key:'/jdev/sys/ints',status:'ok',value:'0'},{key:'extensions',name:'Extensions',status:'ok',value:'Synthetic list'},{key:'extension:'+'2'.repeat(64),name:'Extension: KNX/EIB',status:'fault',value:'Miniserver hlási offline. Overte Link. Firmvér: 0.0.0.0'}];
 const send=d=>window.receiveHealth(rows,'Synthetic KNX observation',d,17,ip,port);
 try{
  localStorage.removeItem(storageKey);window.ownerNavigate('home');send(device);
  check(get('ownerTitle').textContent==='Overte používanie KNX/EIB'&&!get('ownerKnxContext').hidden,'unconfirmed KNX is a context question, not a house fault');
  check(lastHealth.checks.at(-1).status==='review'&&lastHealth.checks.at(-1).reportedState==='offline','normalization retains reported evidence for all diagnostic modules');
  check(!get('ownerFindings').textContent.includes('Link')&&!get('ownerFindings').textContent.includes('0.0.0.0'),'no wrong Link advice or placeholder firmware in the finding');
  check(get('ownerValues').getBoundingClientRect().height>0&&get('ownerValues').textContent.includes('24 %')&&get('ownerValues').textContent.includes('17 ms'),'key readings are visible without expanding technical details');
  check(get('ownerCheckRows').textContent.includes('12 úloh')&&get('ownerCheckRows').textContent.includes('83 cyklov/s')&&get('ownerCheckRows').textContent.includes('420 / 1000 kB'),'the check list shows actual readings');
  check(!get('ownerCheckRows').textContent.includes('Podľa odpovede v poriadku'),'readable data is not labelled healthy hardware');
  const at=lastHealth.timestamp,historyBefore=JSON.stringify(scans);get('ownerKnxUsage').value='unused';get('ownerKnxUsage').dispatchEvent(new Event('change'));
  check(lastHealth.timestamp===at&&lastHealth.checks.at(-1).reportedState==='offline','context edits never create a new measurement or remove the offline observation');
  check(JSON.stringify(scans)===historyBefore&&lastHealth.checks.at(-1).knxUsage==='unused','current assessment updates while saved scan history stays unchanged');
  check(get('ownerState').dataset.state==='observed'&&get('ownerCheckRows').textContent.includes('Nepoužívané rozhranie'),'unused interface does not become an active fault');
  get('ownerKnxUsage').value='used';get('ownerKnxUsage').dispatchEvent(new Event('change'));send(device);
  check(get('ownerState').dataset.state==='fault'&&lastHealth.checks.at(-1).status==='fault','a used KNX bus keeps the reported loss of connection');
  send(other);check(get('ownerKnxUsage').value==='unknown'&&get('ownerState').dataset.state==='review','usage never leaks to another installation');
  send(device);check(get('ownerKnxUsage').value==='used','saved usage returns only for the matching installation');
  const setItem=Storage.prototype.setItem;try{Storage.prototype.setItem=function(){throw Error('Synthetic storage failure');};get('ownerKnxUsage').value='unused';get('ownerKnxUsage').dispatchEvent(new Event('change'));check(get('ownerKnxStatus').textContent.includes('nepodarilo')&&get('ownerKnxUsage').value==='used','failed storage cannot silently suppress a used-bus fault');}finally{Storage.prototype.setItem=setItem;}
  check(document.documentElement.scrollWidth<=innerWidth+2,'readings and context fit '+innerWidth);
 }finally{if(previous===null)localStorage.removeItem(storageKey);else localStorage.setItem(storageKey,previous);window.ownerNavigate('home');}
})();
