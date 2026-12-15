(()=>{
 const get=id=>document.getElementById(id),check=(v,m)=>{if(!v)throw Error('Owner UI: '+m);},device='d'.repeat(64),ip=get('ip').value,port=Number(get('port').value);
 window.ownerMode('owner');check(!get('ownerWorkspace').hidden&&get('overview').classList.contains('owner-mode'),'mobile workspace is reachable');
 get('ownerCaptureJump').click();check(!document.querySelector('[data-owner-page=problem]').hidden,'problem workflow opens directly from the primary workspace');get('ownerCapturePanel').open=true;
 const checks=[{key:'identity',status:'ok',value:'PRIVATE_SERIAL'},{key:'/jdev/sys/cpu',status:'ok',value:'24 %'},{key:'/jdev/sps/state',status:'ok',value:'PLC beží'},{key:'extensions',status:'auth'}];
 window.receiveHealth(checks,'Synthetic owner observation',device,12,ip,port);
 check(get('ownerTitle').textContent==='Kontrola je neúplná','unknown checks are not a healthy-house verdict');
 check(get('ownerValues').textContent.includes('24 %'),'verified CPU is displayed');
 window.receiveHealth([],'Unverified');check(!get('ownerValues').textContent.includes('24 %'),'failed verification clears previous CPU');
 get('ownerManual').click();check(get('ownerRecords').querySelector('.owner-record'),'manual note is retained offline');
 let exported=null;window.NativeDiagnostic={saveReport(raw){exported=JSON.parse(raw);}};
 try{get('ownerRecords').querySelector('button').click();}finally{delete window.NativeDiagnostic;}
 check(exported?.outcome==='manual'&&!exported.scan.verified&&!exported.log.bound,'offline note never borrows prior scan or log');
 const oldRun=get('smartFull').onclick,oldState=window.smartRunState,oldCancel=get('smartRunCancel').onclick;let state=null;
 window.smartRunState=()=>state;get('smartFull').onclick=()=>{clearLog();state={active:true,phase:'scan',started:Date.now()};};get('smartRunCancel').onclick=()=>{oldCancel();state={...state,active:false,phase:'cancelled'};};
 window.NativeDiagnostic={saveReport(raw){exported=JSON.parse(raw);}};
 try{
  get('ownerCapture').click();check(!get('ownerProgress').hidden&&get('ownerCapture').disabled,'capture starts existing diagnostic workflow once');
  window.receiveHealth(checks,'Synthetic owner capture',device,12,ip,port);
  state={...state,active:false,phase:'done'};
  window.receiveLog('ok','Synthetic owner log','2026-01-03 20:58:05;SPINEL DATA ERROR, invalid CR',device);
  check(get('ownerProgress').hidden&&!get('ownerWorkspace').hidden,'completion returns to mobile home');
  get('ownerRecords').querySelector('button').click();
  check(exported?.outcome==='completed'&&exported.scan.verified&&exported.log.bound,'capture retains newly observed scan and matching log');
  check(!JSON.stringify(exported).includes('PRIVATE_SERIAL')&&!JSON.stringify(exported).includes(device),'capture export has no raw identifiers');
  get('ownerCapture').click();get('ip').value='192.0.2.17';get('ip').dispatchEvent(new Event('input'));
  get('ownerRecords').querySelector('button').click();check(exported.outcome==='target-changed'&&!exported.scan.verified&&!exported.log.bound,'destination change stops capture and excludes evidence');
  state=null;get('ip').value='';get('ip').dispatchEvent(new Event('input'));
  get('ownerCapture').click();get('ip').value=ip;get('ip').dispatchEvent(new Event('input'));
  check(!get('ownerProgress').hidden,'discovery can select the first target before identity verification');
  window.receiveHealth(checks,'Synthetic discovered target',device,12,ip,port);state={...state,active:false,phase:'done'};
  window.receiveLog('ok','Synthetic discovered log','2026-01-03 20:58:05;SPINEL DATA ERROR, invalid CR',device);
  get('ownerRecords').querySelector('button').click();check(exported.outcome==='completed'&&exported.scan.verified,'first verified discovery target is bound to the capture');
  get('ownerCapture').click();window.receiveHealth(checks,'Synthetic cancelled capture',device,12,ip,port);get('ownerStop').click();
  get('ownerRecords').querySelector('button').click();check(exported.outcome==='cancelled'&&exported.scan.verified&&!exported.log.bound,'cancellation retains partial observations and excludes an older log');
 }finally{delete window.NativeDiagnostic;get('smartFull').onclick=oldRun;get('smartRunCancel').onclick=oldCancel;window.smartRunState=oldState;get('ip').value=ip;get('ip').dispatchEvent(new Event('input'));}
 const before=get('ownerRecords').querySelectorAll('.owner-record').length,setItem=Storage.prototype.setItem;
 try{
  Storage.prototype.setItem=function(){throw Error('Synthetic storage failure');};get('ownerManual').click();
  check(get('ownerRecords').querySelectorAll('.owner-record').length===before+1&&get('ownerRecordsStatus').textContent.includes('nepodarilo'),'failed storage retains one visibly unsaved exportable record');
  window.ownerMode('owner');check(get('ownerRecords').querySelectorAll('.owner-record').length===before+1,'unsaved record survives workspace refresh');
 }finally{Storage.prototype.setItem=setItem;}
 const previousProfile=get('v250Profile').value,p={name:'Synthetic remote',mode:'https',address:'https://example.invalid',port:443},option=document.createElement('option');
 profiles.push(p);option.value=profileKey(p);option.textContent=p.name;get('v250Profile').append(option);
 try{
  get('v250Profile').value=option.value;get('v250Profile').dispatchEvent(new Event('change'));window.receiveHealth(checks,'Synthetic local scan while remote profile selected',device,12,ip,port);
  check(!get('ownerValues').textContent.includes('24 %')&&get('ownerCapture').disabled,'remote profile never presents an older local scan as its own evidence');
  check(!get('sessionTitle').textContent.includes('odpovedal'),'connection context does not attribute a local scan to a remote profile');
 }finally{profiles.splice(profiles.indexOf(p),1);option.remove();get('v250Profile').value=previousProfile;get('v250Profile').dispatchEvent(new Event('change'));}
 get('ownerExpert').click();check(!document.querySelector('[data-owner-page=tools]').hidden,'tools have one directory in the same workspace');
 window.ownerNavigate('home');check(!get('ownerWorkspace').hidden,'directory returns to the same home');
 check(document.documentElement.scrollWidth<=innerWidth+2,'mobile workspace fits viewport '+innerWidth);
 if(innerWidth>=768)check(get('ownerWorkspace').getBoundingClientRect().width>=600&&get('ownerWorkspace').getBoundingClientRect().width<=882,'desktop workspace keeps a readable content width');
})();
