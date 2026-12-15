/* Local Config XML observations. Never establishes a live device identity. */
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./onewire_inventory'):root.LoxOneWire);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxWireConfig=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(O){
  'use strict';
  const MAX_BYTES=2*1024*1024,MAX_NODES=30000,MAX_DEVICES=640,MAX_CHANNELS=5000;
  const families={1:'DS1990',16:'DS18S20',24:'DS1963S',34:'DS1822',38:'DS2438',40:'DS18B20'};
  const label=(value,fallback)=>typeof value==='string'&&value.trim()?value.trim().slice(0,160):fallback;
  const children=node=>Array.from(node.children||[]);
  const controls=(node,type)=>children(node).filter(c=>c.tagName==='C'&&c.getAttribute('Type')===type);

  function parse(raw,Parser=globalThis.DOMParser){
    if(typeof raw!=='string'||raw.length>MAX_BYTES||new TextEncoder().encode(raw).length>MAX_BYTES)throw Error('Projekt môže mať najviac 2 MiB.');
    if(/<!\s*(?:DOCTYPE|ENTITY)/i.test(raw))throw Error('DTD a XML entity nie sú podporované.');
    if(typeof Parser!=='function')throw Error('XML parser nie je dostupný.');
    const doc=new Parser().parseFromString(raw,'application/xml');
    if(doc.doctype||doc.getElementsByTagName('parsererror').length||doc.documentElement?.tagName!=='ControlList'||doc.documentElement.namespaceURI)throw Error('Očakáva sa platný XML projekt .Loxone (ControlList).');
    const all=doc.getElementsByTagName('*');
    if(all.length>MAX_NODES)throw Error('Projekt obsahuje priveľa objektov.');
    // Validate the entire document before selecting only the 1-Wire subtree.
    const stack=[[doc.documentElement,0]];
    while(stack.length){
      const [node,depth]=stack.pop();
      if(node.namespaceURI)throw Error('XML menné priestory nie sú podporované.');
      if(depth>64||node.attributes.length>100)throw Error('Nepodporovaná zložitosť XML projektu.');
      for(const child of children(node))stack.push([child,depth+1]);
    }
    const serverCount=Array.from(all).filter(n=>n.tagName==='C'&&n.getAttribute('Type')==='LoxLIVE').length;
    const extensions=[],roms=new Map();let deviceCount=0,channelCount=0,unscopedDevices=0,unscopedExtensions=0;
    for(const node of all){
      if(node.tagName!=='C')continue;
      const type=node.getAttribute('Type');
      if(type==='Lox1wireDevice'&&!(node.parentElement?.tagName==='C'&&node.parentElement.getAttribute('Type')==='Comm1wire'))unscopedDevices++;
      if(type!=='Comm1wire')continue;
      if(extensions.length>=32)throw Error('Projekt obsahuje priveľa 1-Wire Extensionov.');
      let owner=node.parentElement;
      while(owner&&!(owner.tagName==='C'&&owner.getAttribute('Type')==='LoxLIVE'))owner=owner.parentElement;
      if(!owner)unscopedExtensions++;
      const devices=[];
      for(const d of controls(node,'Lox1wireDevice')){
        if(++deviceCount>MAX_DEVICES)throw Error('Projekt obsahuje priveľa 1-Wire zariadení.');
        const rawFamily=d.getAttribute('FamC'),family=rawFamily!==null&&/^\d{1,3}$/.test(rawFamily)?Number(rawFamily):null;
        const rom=O.rom(d.getAttribute('ROMID')),declared=family===null?null:families[family]||null;
        const conflict=!!rom&&rawFamily!==null&&(family===null||declared!==rom.chip);
        const romState=conflict?'conflict':rom?'valid':'unverified';
        if(rom&&romState==='valid')roms.set(rom.id,(roms.get(rom.id)||0)+1);
        const channels=children(d).filter(c=>c.tagName==='C'&&['Lox1wireAsensor','Lox1wireDsensor'].includes(c.getAttribute('Type'))).map((c,i)=>({label:label(c.getAttribute('Title'),'Vstup '+(i+1))}));
        channelCount+=channels.length;
        if(channelCount>MAX_CHANNELS)throw Error('Projekt obsahuje priveľa 1-Wire vstupov.');
        // Poll has no unit in the observed exports. Keep it separate from seconds.
        const poll=d.getAttribute('Poll');
        devices.push({label:label(d.getAttribute('Title'),'Zariadenie '+deviceCount),chip:conflict?'Nejednoznačný':rom?.chip||declared||'Neurčený',romState,pollRaw:poll!==null&&/^\d{1,8}(?:\.\d{1,3})?$/.test(poll)?poll:null,intervalSeconds:null,channels});
      }
      extensions.push({label:label(node.getAttribute('Title'),'Extension '+(extensions.length+1)),devices});
    }
    return {source:'local-config-project',schema:1,projectVersion:/^\d{1,6}$/.test(doc.documentElement.getAttribute('Version')||'')?doc.documentElement.getAttribute('Version'):null,serverCount,extensions,deviceCount,channelCount,romVerified:roms.size,duplicateRoms:[...roms.values()].filter(n=>n>1).length,unverifiedRoms:extensions.reduce((n,e)=>n+e.devices.filter(d=>d.romState==='unverified').length,0),conflictingRoms:extensions.reduce((n,e)=>n+e.devices.filter(d=>d.romState==='conflict').length,0),unscopedDevices,unscopedExtensions};
  }

  function compare(config,inventory,confirmed){
    if(!config)return {status:'no-project'};
    if(config.serverCount!==1||config.unscopedExtensions>0||config.unscopedDevices>0)return {status:'unsupported-scope'};
    if(!inventory)return {status:'no-inventory'};
    if(!confirmed)return {status:'unconfirmed'};
    const expected=new Map(),observed=new Map();
    for(const extension of config.extensions)for(const d of extension.devices)for(const c of d.channels)expected.set(c.label,(expected.get(c.label)||0)+1);
    for(const row of inventory.entries||[]){
      const name=typeof row?.name==='string'?row.name.trim():'';
      if(name)observed.set(name,(observed.get(name)||0)+Math.max(1,Number.isSafeInteger(row.rows)?row.rows:1));
    }
    let matchedLabels=0,notRecognizedLabels=0,ambiguousLabels=0;
    for(const [name,n] of expected){
      const found=observed.get(name)||0;
      if(n>1||found>1)ambiguousLabels++;
      else if(found===1)matchedLabels++;
      else notRecognizedLabels++;
    }
    return {status:'label-comparison',matchedLabels,notRecognizedLabels,ambiguousLabels,notice:'Zhoda názvu nie je fyzická identita. Nerozpoznaný vstup nie je dôkaz offline stavu.'};
  }

  function summary(config,comparison){
    return {schema:1,source:'onewire-local-config-comparison',configuredMiniservers:config.serverCount,configuredExtensions:config.extensions.length,configuredDevices:config.deviceCount,configuredInputChannels:config.channelCount,crcValidConfiguredRoms:config.romVerified,duplicateConfiguredRoms:config.duplicateRoms,unverifiedConfiguredRoms:config.unverifiedRoms,conflictingConfiguredRoms:config.conflictingRoms,unscopedDevices:config.unscopedDevices,unscopedExtensions:config.unscopedExtensions,comparison:comparison?.status==='label-comparison'?{status:comparison.status,matchedLabels:comparison.matchedLabels,notRecognizedLabels:comparison.notRecognizedLabels,ambiguousLabels:comparison.ambiguousLabels}:{status:comparison?.status||'unconfirmed'},notice:'Uložená konfigurácia, nie aktuálny stav zbernice. Bez názvov, ROM, UUID, adries a hodnôt. Jednotka Poll neoverená; neprepočítava sa na sekundy.'};
  }
  return {MAX_BYTES,parse,compare,summary};
});
