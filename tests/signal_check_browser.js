(()=>{
 const get=id=>document.getElementById(id),check=(v,m)=>{if(!v)throw Error('Signal UI: '+m);};
 const device='e'.repeat(64),ip=get('ip').value,port=Number(get('port').value),input='11111111-2222-3333-4444444444444444',output='55555555-2222-3333-4444444444444444';
 const now=Date.now;let clock=now()+2000,exported=null;const requests=[];
 const health=()=>window.receiveHealth([{key:'identity',status:'ok',value:'Synthetic'},{key:'/jdev/sys/cpu',status:'ok',value:'24 %'}],'Synthetic signal scope',device,12,ip,port);
 const rows=(v,out,status='ok')=>[
  {path:'/dev/sps/enumdev',status:'ok',value:'0'},
  {path:'/dev/sps/enumin',status,document:JSON.stringify({LL:{control:'dev/sps/enumin',Code:'200',value:'1',n1:'PRIVATE_INPUT',u1:input,v1:String(v)}})},
  {path:'/dev/sps/enumout',status:'ok',document:JSON.stringify({LL:{control:'dev/sps/enumout',Code:'200',value:'1',n1:'PRIVATE_OUTPUT',u1:output,v1:String(out)}})}
 ];
 const emit=(v,out,status)=>{clock+=1000;window.receiveServiceRC('devices',rows(v,out,status),'Synthetic I/O response');};
 window.NativeDiagnostic={readServiceRC(...args){requests.push(args);},saveReport(raw){exported=JSON.parse(raw);}};
 try{
  Date.now=()=>clock;health();window.ownerOpenTool('signal');
  check(!get('signalWorkspace').hidden&&get('tasks').classList.contains('signal-mode'),'owner shortcut opens snapshot check');
  check(!get('signalBefore').disabled&&get('signalHeld').disabled,'first read requires a verified target before later phases');
  get('signalBefore').click();check(requests.length===1&&requests[0][2]==='devices'&&requests[0][4]===device,'only existing native devices group is requested');
  window.ownerMode('owner');check(get('ownerCheck').disabled,'other owner checks cannot overlap service read');window.ownerOpenTool('signal');
  emit(0,0);check(get('signalInput').options.length===2,'validated indexed input becomes selectable');
  get('signalInput').value=input;get('signalInput').dispatchEvent(new Event('change'));get('signalOutput').value=output;get('signalOutput').dispatchEvent(new Event('change'));
  check(get('signalHeld').disabled,'a name alone does not confirm physical input mapping');
  get('signalKnowInput').checked=true;get('signalKnowInput').dispatchEvent(new Event('change'));get('signalHeld').click();emit(1,1);
  check(!get('signalReleased').disabled,'held snapshot enables release read');get('signalReleased').click();emit(0,1);
  check(get('signalTitle').textContent.includes('zmenil hodnotu a vrátil'),'observed input return is reported');
  get('signalExport').click();check(exported?.source==='signal-snapshot-check'&&exported.state==='returned'&&exported.outputObservedChanged===true,'service export contains observed pattern and output observation');
  for(const text of ['PRIVATE_INPUT','PRIVATE_OUTPUT',input,output,device,ip])check(!JSON.stringify(exported).includes(text),'redacted export omits '+text);
  get('signalBefore').click();get('ip').value='192.0.2.77';get('ip').dispatchEvent(new Event('input'));
  emit(1,1);check(get('signalExport').disabled&&get('signalInput').options.length===1,'target edits discard pending and previous snapshots');
  get('ip').value=ip;get('ip').dispatchEvent(new Event('input'));health();window.openSignalCheck();
  get('signalBefore').click();emit(0,0,'raw');check(get('signalHeld').disabled&&get('signalCoverage').textContent.includes('neoverený formát'),'unverified envelope cannot become an input response');
  get('signalBefore').click();clock+=1000;window.receiveServiceRC('devices',[{path:'/dev/sps/enumdev',status:'auth'}],'Synthetic protected response');check(get('signalHeld').disabled&&get('signalStatus').textContent.includes('chránený'),'permission failure before input enumeration is explained');
  get('signalBefore').click();get('signalCancel').click();emit(1,1);check(get('signalExport').disabled,'late response after cancellation is not retained');
  get('signalBefore').click();emit(0,0);get('signalInput').value=input;get('signalInput').dispatchEvent(new Event('change'));get('signalKnowInput').checked=true;get('signalKnowInput').dispatchEvent(new Event('change'));
  clock+=300001;window.openSignalCheck();check(get('signalHeld').disabled&&get('signalStatus').textContent.includes('posledných 5 minút'),'expired local verification cannot continue the check');
  get('signalBack').click();check(get('signalWorkspace').hidden&&!get('tasks').classList.contains('signal-mode'),'normal service tools remain available');
  get('rc24FinderOpen').click();get('ownerToolSearch').value='signál';get('ownerToolSearch').dispatchEvent(new Event('input'));const found=get('ownerToolList').querySelector('[data-owner-tool=signal]');check(found,'directory discovers signal check');found.click();
  check(!get('signalWorkspace').hidden,'finder opens the dedicated workflow');
  check(document.documentElement.scrollWidth<=innerWidth+2,'signal workspace fits viewport '+innerWidth);
 }finally{Date.now=now;delete window.NativeDiagnostic;get('ip').value=ip;get('ip').dispatchEvent(new Event('input'));tab('overview');}
})();
