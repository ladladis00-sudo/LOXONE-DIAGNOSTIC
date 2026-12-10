"""Capture the actual offline app at several viewport sizes. No real device data."""
from pathlib import Path
import shutil, subprocess, tempfile
root=Path(__file__).resolve().parents[1]
chrome=next((x for n in ('google-chrome','google-chrome-stable','chromium','chromium-browser') if (x:=shutil.which(n))),None)
if not chrome: raise SystemExit('Chrome required')
html=(root/'app/src/main/assets/index.html').read_text(encoding='utf-8')
out=root/'ui-preview';out.mkdir(exist_ok=True)
scenes={
 'phone-system-rc':(390,844,"tab('tasks');document.getElementById('rcSystem').scrollIntoView({block:'start'});"),
 'phone-field-rc':(390,844,"tab('report');document.getElementById('rcField').scrollIntoView({block:'start'});"),
 'phone-protocol-center':(390,844,"tab('communication');document.getElementById('svc996Paste').value='AIR timeout\\nAIR timeout\\nLINK retry\\nMODBUS CRC error';document.getElementById('svc996Import').click();document.getElementById('svc997Protocols').scrollIntoView({block:'start'});"),
 'phone-home':(390,844,""),
 'phone-home-demo':(390,844,"window.receiveHealth([{key:'identity',name:'DEMO identity',status:'ok',value:'Synthetic'},{key:'/jdev/sys/cpu',name:'CPU',status:'ok',value:'24%'},{key:'/jdev/sys/heap',name:'Heap',status:'ok',value:'430/1000 kB'},{key:'extensions',name:'Extensions',status:'unverified',value:'DEMO'}],'DEMO fixture','a'.repeat(64),12);tab('overview');document.getElementById('heroTitle').textContent='DEMO · syntetické dáta';"),
 'phone-energy':(390,844,"tab('energy');for(const [id,v] of [['energyPv','3.8'],['energyLoad','2.4'],['energyGrid','-0.4'],['energyBattery','-1'],['energySoc','70']])document.getElementById(id).value=v;document.getElementById('energyCheck').click();document.getElementById('energyBalance').closest('.panel').querySelectorAll('h2,p,.energy-inputs,.actions').forEach(x=>{if(!x.closest('#energyBalance'))x.style.display='none'});document.querySelector('#energy > .panel').style.display='none';window.scrollTo(0,0);"),
 'phone-live':(390,844,"tab('sensors');window.receiveLiveStatus('streaming','DEMO · syntetické stavy',true);window.receiveLiveInventory([{uuid:'fixture',name:'DEMO · teplota',state:'value',type:'InfoOnlyAnalog',ambiguous:false}]);document.getElementById('proLiveSelect').value='fixture';document.getElementById('proLiveSelect').dispatchEvent(new Event('change'));const now=Date.now();for(let i=0;i<24;i++)window.receiveLiveValues([{uuid:'fixture',value:22+Math.sin(i/4)*1.5,receivedAt:now-23000+i*1000}]);tab('sensors');const graph=document.getElementById('proLiveGraph'),panel=graph.closest('.pro-shell'),section=document.getElementById('sensors'),head=section.querySelector('.studio-modulehead');if(!graph.querySelector('svg')||!panel)throw Error('Live graph fixture missing');head.after(panel);for(const child of section.children)if(child!==head&&child!==panel)child.style.display='none';document.documentElement.style.scrollBehavior='auto';window.scrollTo(0,0);"),
 'phone-diff':(390,844,"load(demo,'DEMO');const changed=JSON.parse(JSON.stringify(demo));changed.controls.a.name='DEMO · zmenený názov';changed.controls.new={name:'DEMO · nový senzor',type:'InfoOnlyAnalog'};delete changed.controls.f;compare(JSON.stringify(changed));tab('compare');window.scrollTo(0,0);"),
 'phone-topology':(390,844,"window.receiveHealth([{key:'identity',name:'DEMO identity',status:'ok',value:'Synthetic'},{key:'ext1',name:'Extension: DEMO Link',status:'ok',value:'Synthetic'},{key:'ext2',name:'Extension: DEMO Tree',status:'unverified',value:'Unknown'}],'DEMO fixture','a'.repeat(64),12);tab('communication');const panel=document.getElementById('proTopology').closest('.pro-shell'),section=document.getElementById('communication'),head=section.querySelector('.studio-modulehead');head.after(panel);for(const child of section.children)if(child!==head&&child!==panel)child.style.display='none';window.scrollTo(0,0);"),
 'phone-log':(390,844,"logAnalyze('2026-12-09T08:00:00Z Tree device timeout\\n2026-12-09T08:01:00Z Modbus TCP timeout\\nAir device offline','DEMO synthetic log');tab('communication');window.scrollTo(0,0);"),
 'phone-service':(390,844,"load(demo,'DEMO');document.getElementById('reportReference').value='DEMO-230';document.getElementById('reportInstallation').value='DEMO installation';document.getElementById('reportChecklist').checked=true;document.getElementById('serviceCheck-backup').value='done';document.getElementById('reportGenerate').click();tab('report');const section=document.getElementById('report'),head=section.querySelector('.studio-modulehead'),doc=document.getElementById('reportDocument');for(const child of section.children)if(child!==head&&child!==doc)child.style.display='none';window.scrollTo(0,0);"),
 'phone-smart':(390,844,"window.receiveHealth([{key:'identity',name:'DEMO identity',status:'ok',value:'Synthetic'},{key:'extension:fixture',name:'Extension: DEMO Tree',status:'fault',value:'DEMO hlásenie offline'},{key:'/jdev/sys/cpu',name:'CPU',status:'ok',value:'91%'},{key:'configuration',name:'DEMO export',status:'auth',value:'Protected'}],'DEMO fixture','a'.repeat(64),15);window.receiveLog('ok','DEMO synthetic log','2026-12-09T08:00:00Z Modbus TCP timeout','a'.repeat(64));tab('triage');window.scrollTo(0,0);"),
 'phone-blackbox':(390,844,"document.getElementById('smartRecordEvents').checked=true;window.receiveHealth([{key:'identity',name:'DEMO identity',status:'ok',value:'Synthetic'},{key:'extension:fixture',name:'Extension: DEMO',status:'fault',value:'DEMO'}],'DEMO fixture','a'.repeat(64),15);window.receiveLiveStatus('streaming','DEMO fixture',true,'a'.repeat(64));window.receiveLiveStatus('closed','DEMO fixture',false);tab('history');window.scrollTo(0,0);"),
 'phone-light':(390,844,"setTheme(true);"),
 'tablet-home':(1024,768,""),
 'tv-home':(1920,1080,"")
}
with tempfile.TemporaryDirectory() as tmp:
 for name,(w,h,action) in scenes.items():
  p=Path(tmp)/f'{name}.html'
  expected={'phone-energy':'energy','phone-live':'sensors','phone-diff':'compare','phone-topology':'communication','phone-log':'communication','phone-protocol-center':'communication','phone-system-rc':'tasks','phone-field-rc':'report','phone-service':'report','phone-smart':'triage','phone-blackbox':'history'}.get(name,'overview')
  fixture="(()=>{try{"+action+";const active=document.querySelector('.section:not([hidden])');if(!active||active.id!=="+repr(expected)+")throw Error('wrong active module');document.documentElement.dataset.previewStatus='ok';}catch(e){document.documentElement.dataset.previewStatus='error';document.documentElement.dataset.previewError=String(e);}})();"
  p.write_text(html.replace('</body></html>','<script>'+fixture+'</script></body></html>'),encoding='utf-8')
  path=out/f'{name}.png'
  args=[chrome,'--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--no-first-run',f'--user-data-dir={Path(tmp)/name}',f'--window-size={w},{h}','--force-device-scale-factor=1','--virtual-time-budget=1200',f'--screenshot={path}',p.as_uri()]
  validation=[x for x in args if not x.startswith('--screenshot=') and not x.startswith('--user-data-dir=')]
  validation.insert(-1,f'--user-data-dir={Path(tmp)/(name+"-verify")}')
  validation.insert(-1,'--dump-dom')
  check=subprocess.run(validation,capture_output=True,timeout=60)
  if check.returncode or b'data-preview-status="ok"' not in check.stdout: raise SystemExit('Preview fixture not applied: '+name+' '+check.stdout.decode(errors='replace')[:500])
  run=subprocess.run(args,capture_output=True,timeout=60)
  if run.returncode or not path.exists() or path.stat().st_size<12000: raise SystemExit('Screenshot failed: '+name+' exit='+str(run.returncode)+' size='+str(path.stat().st_size if path.exists() else 0)+' stderr='+run.stderr.decode(errors='replace')[-1000:])
  print(name,path.stat().st_size)
