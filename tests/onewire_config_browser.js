// Runs inside browser_smoke.py against the generated application and real DOMParser.
(()=>{
  const raw=/*CONFIG_XML_FIXTURE*/,C=LoxWireConfig,check=(ok,message)=>{if(!ok)throw Error('Config XML: '+message);},get=id=>document.getElementById(id);
  const p=C.parse(raw);
  check(p.serverCount===1&&p.unscopedExtensions===0,'Extension scoped to one Config Miniserver');
  const multi=C.parse(raw.replace('</ControlList>','<C Type="LoxLIVE"/></ControlList>'));
  check(C.compare(multi,{entries:[]},true).status==='unsupported-scope','multi-Miniserver project cannot be compared to one live inventory');
  check(C.parse('\uFEFF'+raw).channelCount===6,'UTF-8 BOM accepted');
  check(p.deviceCount===3&&p.channelCount===6&&p.romVerified===2&&p.unverifiedRoms===1,'devices, channels, placeholder ROM');
  check(p.extensions[0].devices[0].chip==='DS2438'&&p.extensions[0].devices[0].channels.length===4,'decimal family 38 is DS2438, with four channels');
  check(p.extensions[0].devices[1].chip==='DS18B20','decimal family 40 is DS18B20');
  check(p.extensions[0].devices[0].pollRaw==='60'&&p.extensions[0].devices[0].intervalSeconds===null,'Poll without a unit is not converted to seconds');
  check(!JSON.stringify(p).includes('26010203040506e1')&&!JSON.stringify(p).includes('SYNTHETIC_IGNORED'),'ROM, credentials and Extension serial not retained');
  const badFamily=C.parse(raw.replace('FamC="38"','FamC="40"'));
  check(badFamily.conflictingRoms===1&&badFamily.romVerified===1,'family conflict cannot count as a validated ROM');
  check(C.parse(raw.replace('FamC="38"','FamC="bad"')).conflictingRoms===1,'invalid explicit family is not ignored');
  const repeated=C.parse(raw.replace('280102030405069e','26010203040506e1').replace('FamC="40"','FamC="38"'));
  check(repeated.duplicateRoms===1&&repeated.romVerified===1,'duplicated configured ROM is counted once');
  check(C.parse(raw.replace('26010203040506e1','e106050403020126')).romVerified===2,'known reversed ROM format validates by CRC');
  for(const xml of ['<ControlList><C></ControlList>','<html/>','<!DOCTYPE ControlList SYSTEM "file:///private"><ControlList/>','<ControlList>'+('<x>'.repeat(66))+('</x>'.repeat(66))+'</ControlList>','<ControlList>'+('<x/>'.repeat(30001))+'</ControlList>']){
    let refused=false;try{C.parse(xml);}catch(e){refused=true;}check(refused,'malformed, external entity or excessive complexity refused');
  }
  const orphan=C.parse('<ControlList><C Type="Lox1wireDevice" ROMID="26010203040506e1"/></ControlList>');
  check(orphan.unscopedDevices===1&&orphan.deviceCount===0&&orphan.romVerified===0,'device outside an Extension is not silently assigned');
  check(C.compare(orphan,{entries:[]},true).status==='unsupported-scope','unscoped device cannot enter a live comparison');
  let foreignRefused=false;try{C.parse('<ControlList><C xmlns="urn:foreign" Type="LoxLIVE"/></ControlList>');}catch(e){foreignRefused=true;}
  check(foreignRefused,'nested foreign namespace cannot impersonate Config objects');
  const noFamily=C.parse('<ControlList Version="156"><C Type="Comm1wire"><C Type="Lox1wireDevice" ROMID="26010203040506e1"><C Type="Lox1wireAsensor" Title="Legacy channel"/></C></C></ControlList>');
  check(noFamily.extensions[0].devices[0].chip==='DS2438','legacy project without FamC uses CRC-valid ROM');

  tab('tasks');document.querySelector('[data-rc-group=onewire]').click();rc16Mode('inventory');
  get('wireConfigPanel').open=true;window.rc10ClearInventory();
  get('wireConfigText').value=raw;get('wireConfigRead').click();
  check(!get('wireConfigExport').disabled&&get('wireConfigText').value===''&&get('wireConfigConfirm').disabled,'offline import, raw discarded, comparison disabled without inventory');
  check(get('wireConfigResult').textContent.includes('DS2438')&&!get('wireConfigResult').textContent.includes('26010203040506e1'),'local UI renders chip without raw ROM');
  const device='a'.repeat(64),ip=get('ip').value.trim(),port=Number(get('port').value);
  window.receiveHealth([{key:'identity',name:'Synthetic identity',status:'ok',value:'Synthetic'}],'Config fixture',device,1,ip,port);
  window.rc9RenderInventory([{path:'/dev/sps/enumin',status:'ok',document:JSON.stringify({inputs:[{type:'DS2438',name:'DEMO temperature'}]})}],{device,ip,port});
  check(!get('wireConfigConfirm').disabled&&!get('wireConfigConfirm').checked,'same-installation confirmation still required');
  get('wireConfigConfirm').click();
  check(get('wireConfigResult').textContent.includes('zhody: 1')&&get('wireConfigResult').textContent.includes('nerozpoznané: 5'),'comparison uses channel labels, not sensor count');
  get('ip').value='192.0.2.1';get('ip').dispatchEvent(new Event('input'));
  check(!get('wireConfigConfirm').checked&&get('wireConfigConfirm').disabled&&!get('wireConfigResult').textContent.includes('zhody: 1'),'destination edit invalidates comparison');
  get('ip').value=ip;get('ip').dispatchEvent(new Event('input'));
  get('wireConfigText').value='<broken>';get('wireConfigRead').click();
  check(get('wireConfigExport').disabled&&get('wireConfigResult').children.length===0,'failed import clears previous project');
  get('wireConfigText').value=raw;get('wireConfigRead').click();get('wireConfigClear').click();
  check(get('wireConfigExport').disabled&&get('wireConfigResult').children.length===0,'clear removes session snapshot');
  let picks=0,ticket=null,exported=null;
  window.NativeDiagnostic={pickWireConfig(value){check(/^\d+$/.test(value),'dedicated native file ticket');ticket=value;picks++;},saveReport(text){exported=text;}};
  try{
    get('wireConfigPick').click();window.receiveWireConfig(ticket,raw);
    check(!get('wireConfigExport').disabled,'native file callback loads Config snapshot');
    get('wireConfigExport').click();
    check(exported&&!exported.includes('DEMO')&&!exported.includes('26010203040506e1')&&!exported.includes('SYNTHETIC_IGNORED'),'UI export excludes names, ROM, credentials and serials');
    get('wireConfigPick').click();window.receiveWireConfig(ticket,null);get('wireConfigPick').click();
    check(picks===3,'cancel allows another native selection');
    const oldTicket=ticket;
    get('wireConfigClear').click();window.receiveWireConfig(oldTicket,raw);
    check(get('wireConfigExport').disabled,'late native callback cannot restore cleared import');
    get('wireConfigPick').click();window.receiveWireConfig(oldTicket,raw);
    check(get('wireConfigExport').disabled,'old callback cannot overwrite a newer pending selection');
    window.receiveWireConfig(ticket,raw);check(!get('wireConfigExport').disabled,'current selection still loads after stale callback');
    get('wireConfigClear').click();
  }finally{delete window.NativeDiagnostic;}
  check(document.documentElement.scrollWidth<=innerWidth+2,'responsive inventory width');
  get('wireConfigPanel').open=false;tab('overview');
})();
