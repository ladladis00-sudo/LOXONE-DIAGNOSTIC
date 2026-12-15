(()=>{
  const get=id=>document.getElementById(id),check=(v,m)=>{if(!v)throw Error('Outage UI: '+m);};
  const device='a'.repeat(64),ip=get('ip').value.trim(),port=Number(get('port').value);
  window.receiveHealth([{key:'identity',name:'Synthetic identity',status:'ok',value:'Synthetic'},{key:'/jdev/sys/cpu',name:'CPU',status:'ok',value:'99%'}],'Synthetic current state',device,1,ip,port);
  get('outageHome').click();
  check(!get('outageWorkspace').hidden&&get('triage').classList.contains('outage-mode'),'home shortcut opens investigation');
  check(get('outagePowerScope').disabled,'intervention scope starts disabled without a reported power cycle');
  const fields={outageStart:'2026-12-12T19:50:00',outageEnd:'2026-12-12T20:10:00',outageScope:'all',outagePower:'yes',outagePowerScope:'miniserver-quido',outageRecovered:'yes',outageOffset:'+01:00'};
  for(const [id,value] of Object.entries(fields)){get(id).value=value;get(id).dispatchEvent(new Event('input'));}
  get('outageIntervention').value='2026-12-12T20:05:00';
  clearLog();get('outageAnalyze').click();
  check(!get('outageExport').disabled&&get('outageResult').textContent.includes('Chýbajú dôkazy'),'no fabricated cause without log');
  check(!get('outageResult').textContent.includes('Uložené vzorky CPU sú zvýšené'),'today high CPU not blamed for yesterday');
  const raw=[
    '2026-12-12 19:49:00;ordinary',
    '2026-12-12 19:55:00;Important 123, Loxone Link extension timeout PRIVATE_DEVICE 192.0.2.77',
    '2026-12-12 20:01:00;Warning 503, Miniserveru došla paměť a byl restartován!',
    '2026-12-12 20:05:08;Warning 503, Váš Miniserver byl restartován po výpadku proudu!',
    '2026-12-12 20:05:10;PRG Start 15.3.12.13',
    '2026-12-12 20:11:00;ordinary'
  ].join('\n');
  logAnalyze(raw,'Synthetic outage log',device);get('outageAnalyze').click();
  check(get('outageResult').textContent.includes('Log uvádza reštart pre nedostatok pamäte'),'specific evidence headline');
  check(get('outageResult').querySelector('[data-phase=after-intervention]'),'post-intervention events distinguished');
  check(get('outageResult').textContent.includes('Nepovažujeme ho za dôkaz'),'manual power cycle not treated as original cause');
  check(get('outageResult').textContent.includes('Miniserver aj Quido')&&get('outageResult').textContent.includes('Spoločný zásah nerozlišuje'),'joint intervention is visible and does not isolate a cause');
  check(!get('outageResult').textContent.includes('PRIVATE_DEVICE'),'raw names not rendered');
  let report=null;window.NativeDiagnostic={saveReport(raw){report=JSON.parse(raw);}};
  try{get('outageExport').click();}finally{delete window.NativeDiagnostic;}
  check(report?.source==='outage-investigation'&&report.counts['restart-memory']===1,'export contains incident evidence');
  check(report.form.powerScope==='miniserver-quido','service report preserves explicitly reported power scope');
  check(!JSON.stringify(report).includes(device)&&!JSON.stringify(report).includes('PRIVATE_DEVICE')&&!JSON.stringify(report).includes('192.0.2.77'),'export excludes identifiers and raw messages');
  get('outageAlternate').checked=true;get('outageAlternate').dispatchEvent(new Event('input'));get('outageAnalyze').click();
  check(get('outageResult').querySelectorAll('.outage-candidates button').length===2,'uncertain day has two separate candidate views');
  get('outageResult').querySelectorAll('.outage-candidates button')[1].click();
  check(!get('outageResult').textContent.includes('Log uvádza reštart pre nedostatok pamäte.'),'previous day does not inherit later-day evidence');
  window.NativeDiagnostic={saveReport(raw){report=JSON.parse(raw);}};
  try{get('outageExport').click();}finally{delete window.NativeDiagnostic;}
  check(report.datesAreAlternatives===true&&report.reports.length===2,'alternate date report preserves separate windows');
  get('outageAlternate').checked=false;get('outageAlternate').dispatchEvent(new Event('input'));get('outageAnalyze').click();
  get('outageSave').click();check(get('outageSaved').options.length>1,'local period can be saved');
  get('outageStart').value='2026-12-12T19:59:00';get('outageStart').dispatchEvent(new Event('input'));get('outagePowerScope').value='miniserver-only';get('outagePowerScope').dispatchEvent(new Event('input'));get('outageSaved').value='0';get('outageRestore').click();
  check(get('outageStart').value.startsWith('2026-12-12T19:50')&&get('outagePowerScope').value==='miniserver-quido'&&get('outageExport').disabled,'saved period restores parameters and intervention scope and requires fresh analysis');
  get('outagePower').value='no';get('outagePower').dispatchEvent(new Event('input'));get('outageAnalyze').click();
  check(get('outagePowerScope').disabled&&get('outagePowerScope').value==='unknown'&&get('outageIntervention').value==='','removing the power cycle clears its scope and timestamp');
  check(!get('outageResult').textContent.includes('Spoločný zásah nerozlišuje'),'cleared joint intervention does not survive in findings');
  get('outagePower').value='yes';get('outagePower').dispatchEvent(new Event('input'));
  check(!get('outagePowerScope').disabled&&get('outagePowerScope').value==='unknown','re-enabling power cycle requires an explicit new scope');
  get('outageAnalyze').click();get('ip').value='192.0.2.2';get('ip').dispatchEvent(new Event('input'));
  check(get('outageExport').disabled,'destination edit invalidates report');
  get('ip').value=ip;get('ip').dispatchEvent(new Event('input'));
  get('outageStart').value='2026-12-14T20:00:00';get('outageAnalyze').click();
  check(get('outageStatus').textContent.includes('platné obdobie')&&get('outageExport').disabled,'invalid period does not export stale result');
  get('outageStart').value=fields.outageStart;get('outageAnalyze').click();
  const quidoFields={outageStart:'2026-01-02T21:00:00',outageEnd:'2026-01-02T22:30:00',outageIntervention:'',outageQuido:'yes',outageApp:'failed'};
  for(const [id,value] of Object.entries(quidoFields)){get(id).value=value;get(id).dispatchEvent(new Event('input'));}
  logAnalyze('2026-01-02 21:15:00;SPINEL - Automatic socket restart - fix for slowdown?\n2026-01-02 23:01:26;PRG Reboot 15.3.12.13','Synthetic Quido log',device);get('outageAnalyze').click();
  check(get('outageIncludeRestart')&&get('outageResult').textContent.includes('Neskorší reštart mimo obdobia'),'later real reboot is offered outside the selected window');
  check(get('outageResult').textContent.includes('údržba skriptu')&&get('outageResult').textContent.includes('Preveriť ovládanie cez Papouch Quido'),'maintenance and user-confirmed Quido path stay distinct');
  get('outageStart').value='2025-12-26T22:30:00';get('outageStart').dispatchEvent(new Event('input'));get('outageAnalyze').click();
  check(get('outageIncludeRestart').disabled,'extending a maximum-length window is blocked before changing its fields');
  get('outageStart').value=quidoFields.outageStart;get('outageStart').dispatchEvent(new Event('input'));get('outageAnalyze').click();
  get('outageIncludeRestart').click();
  check(get('outageEnd').value.startsWith('2026-01-02T23:11:26')&&!get('outageIncludeRestart'),'explicit action extends window to include the reboot');
  check(get('outageIntervention').value==='','real reboot never fills an unconfirmed manual power-on time');
  window.NativeDiagnostic={saveReport(raw){report=JSON.parse(raw);}};
  try{get('outageExport').click();}finally{delete window.NativeDiagnostic;}
  check(report.counts.restart===1&&report.counts['quido-cycle']===1&&report.form.quido==='yes','service report separates reboot and maintenance counts');
  check(document.documentElement.scrollWidth<=innerWidth+2,'investigation layout fits viewport '+innerWidth);
  get('outageBack').click();check(get('outageWorkspace').hidden&&!get('triage').classList.contains('outage-mode'),'normal recommendations remain accessible');
  get('rc24FinderOpen').click();get('rc24Query').value='tlačidlá';get('rc24Query').dispatchEvent(new Event('input'));
  check(get('rc24Results').querySelector('[data-tool=outage]'),'tool finder discovers button outage workflow');
  get('rc24Results').querySelector('[data-tool=outage]').click();check(!get('outageWorkspace').hidden,'finder opens incident workspace');
  tab('overview');check(get('outageWorkspace').hidden,'leaving workspace resets navigation mode');
})();
