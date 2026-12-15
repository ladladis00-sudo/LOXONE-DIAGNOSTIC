/* Incident-window evidence. No network, raw messages, control commands or causal scores. */
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./communication'):root.LoxCommunication,typeof module==='object'&&module.exports?require('./history'):root.LoxHistory);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxOutage=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,H){
  'use strict';
  const MINUTE=60000,DAY=86400000,MAX_EVENTS=16000;
  const validId=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
  const arr=x=>Array.isArray(x)?x:[];
  const types={
    'restart-power':'Hlásený reštart po prerušení napájania',
    'restart-memory':'Hlásený reštart pre nedostatok pamäte',
    'restart-script':'Hlásený reštart pre problém skriptu PicoC',
    'restart-update':'Hlásený reštart po aktualizácii',
    'restart-config':'Hlásený reštart po zmene nastavení',
    restart:'Hlásenie reštartu Miniservera',
    'program-start':'Spustenie programu',
    'program-change':'Prenos alebo načítanie programu',
    'quido-cycle':'Pravidelná obnova UDP socketu Quido (údržba skriptu)',
    'quido-start':'Spustenie skriptu QuidoUDP',
    'quido-frame':'Hlásená chyba rámca SPINEL',
    'quido-stream-error':'Hlásená chyba UDP streamu Quido',
    watchdog:'Textová indikácia watchdog resetu',
    'plc-stop':'Textová indikácia zastaveného PLC',
    sd:'Textová indikácia problému SD karty',
    communication:'Komunikačné hlásenie',
    status:'Systémové varovné hlásenie',
    'cpu-high':'Vzorka CPU nad pracovným prahom 85 %',
    'scan-fault':'Hlásené poruchové stavy v uloženej kontrole',
    'extension-fault':'Hlásená nedostupnosť rozšírenia v uloženej kontrole',
    'api-unverified':'API bez overenej odpovede',
    'api-response':'Overená odpoveď API',
    'api-auth':'API vyžaduje oprávnenie',
    'api-boundary':'Hranica zaznamenanej monitorovacej relácie',
    'api-identity':'Pozorovaná iná identita; relácia bola prerušená',
    intervention:'Používateľ uvádza opätovné zapnutie napájania'
  };
  const protocols=['Loxone Link','Tree','Air','KNX/EIB','1-Wire','Modbus TCP','Modbus RTU','Modbus','Virtual HTTP','Papouch Quido'];
  const quidoTypes=['quido-cycle','quido-start','quido-frame','quido-stream-error'];
  const frequentTypes=['communication','status','api-response','api-unverified','api-auth','cpu-high',...quidoTypes];
  const powerScopes={unknown:'Neviem presne','miniserver-only':'Iba Miniserver','quido-only':'Iba Quido','miniserver-quido':'Miniserver aj Quido',shared:'Spoločný zdroj / viac zariadení'};
  const failure=/\b(?:timeout|timed out|offline|no response|connection (?:lost|failed)|error|failed|failure|nicht erreichbar|keine antwort|chyba|nekomunikuje|nedostupn)/i;
  const cleared=/\b(?:QUITTED|CLEARED|ACKNOWLEDGED|RESOLVED|recovered|reconnected|restored|no errors?|without errors?|0 errors?|kein(?:e|en)? fehler|bez ch[ýy]b|not (?:offline|damaged|defective|worn|full|stopped)|offline\s*[:=]\s*(?:0|false)|watchdog (?:not triggered|disabled)|restart disabled)\b/i;
  const patterns=[
    ['restart-memory',/(?:miniserveru došla paměť a byl restartován|miniserver.{0,60}(?:ran out of memory|out of memory).{0,50}(?:restart|reboot))/i],
    ['restart-script',/(?:miniserver byl restartován kvůli problému s jedním z vašich skriptů PicoC|miniserver.{0,80}(?:restart|reboot).{0,80}PicoC)/i],
    ['restart-power',/(?:miniserver byl restartován po výpadku proudu|miniserver bol reštartovaný po výpadku (?:prúdu|napájania)|miniserver.{0,60}(?:restart|reboot).{0,80}(?:power (?:cut|failure|loss)|stromausfall))/i],
    ['restart-update',/(?:miniserver byl restartován po úspěšné aktualizaci|miniserver.{0,60}(?:restart|reboot).{0,80}(?:firmware (?:upgrade|update)|successful(?:ly)? upgrad))/i],
    ['restart-config',/(?:systém byl restartován z důvodu změny nastavení|miniserver.{0,60}(?:restart|reboot).{0,80}(?:config(?:uration)? change|settings change))/i],
    ['restart',/^(?:PRG Reboot \d+(?:\.\d+){1,4})\s*$|\b(?:reboot loxone miniserver|neustart des systems|miniserver restart)\b|(?:miniserver byl (?:ručně )?restartován|miniserver bol reštartovaný)|(?:Restart systému|Reštart systému)\s*,[^,\r\n]{0,160},\s*Miniserver\b/i],
    ['quido-cycle',/^SPINEL\s*-\s*Automatic socket restart\b/i],
    ['quido-start',/^Running QuidoUDP in (?:ReadInputs|WriteRelays) mode\s*$/i],
    ['quido-frame',/^SPINEL(?:\s*-\s*|\s+)DATA ERROR\b/i],
    ['quido-stream-error',/^SPINEL(?:\s*-\s*|\s+)STREAM (?:READ|CREATE|OPEN|WRITE) ERROR\b/i],
    ['program-start',/^(?:PRG Start \d+(?:\.\d+){1,4}|PRG start program)\s*$/i],
    ['program-change',/^(?:Program send:|Loading sps_new\.zip\b)/i],
    ['watchdog',/\bwatchdog\s+(?:reset|timeout|restart|triggered)\b/i],
    ['plc-stop',/\b(?:PLC (?:is )?(?:stopped|halted)|SPS (?:ist )?gestoppt)\b/i],
    ['sd',/\bSD (?:card|Karte).{0,40}(?:defective|damaged|worn|write error|full)|SD karta je (?:vadná|poškodená|plná)/i]
  ];
  function wall(value){
    if(typeof value!=='string')return null;
    const m=/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
    if(!m)return null;
    const [,year,month,day,hour,minute,second='00']=m;
    const text=year+'-'+month+'-'+day+' '+hour+':'+minute+':'+second;
    const t=C.wallTimestamp(text+';');
    return t===null?null:{text,t};
  }
  function offset(value){
    if(value===null||value===''||value===undefined)return null;
    if(typeof value==='number')return Number.isInteger(value)&&Math.abs(value)<=840?value:NaN;
    const m=/^([+-])(\d{2}):(\d{2})$/.exec(value);
    if(!m||+m[2]>14||+m[3]>59||(+m[2]===14&&+m[3]!==0))return NaN;
    return (m[1]==='-'?-1:1)*(Number(m[2])*60+Number(m[3]));
  }
  function draft(x={}){
    const start=wall(x.start),end=wall(x.end),zone=offset(x.offset),intervention=x.intervention?wall(x.intervention):null;
    if(!start||!end||end.t<=start.t||end.t-start.t>7*DAY)throw Error('Zadajte platné obdobie, najviac 7 dní.');
    if(x.alternatePreviousDay===true&&end.t-start.t>DAY)throw Error('Pri neistom dni vyberte obdobie najviac 24 hodín.');
    if(Number.isNaN(zone))throw Error('Pásmo zadajte ako +01:00, +02:00 alebo +00:00.');
    if(x.intervention&&(!intervention||intervention.t<start.t||intervention.t>end.t))throw Error('Čas zapnutia musí patriť do zvoleného obdobia.');
    const choice=(value,values)=>values.includes(value)?value:'unknown';
    const powerCycle=choice(x.powerCycle,['yes','no','unknown']);
    return {start:start.text,end:end.text,offset:zone,intervention:intervention?.text||null,
      scope:choice(x.scope,['all','partial','unknown']),app:choice(x.app,['worked','failed','not-tried','unknown']),
      powerCycle,powerScope:powerCycle==='yes'?choice(x.powerScope,Object.keys(powerScopes)):'unknown',recovered:choice(x.recovered,['yes','no','unknown']),quido:choice(x.quido,['yes','no','unknown']),alternatePreviousDay:x.alternatePreviousDay===true};
  }
  function protocol(body){
    for(const [name,re] of [['Loxone Link',/\b(?:loxone link|link extension)\b/i],['Tree',/\btree (?:device|extension|bus)\b/i],['Air',/\bair (?:device|base|extension|channel)\b/i],['KNX/EIB',/\b(?:KNX|EIB)\b/i],['1-Wire',/\b(?:1[- ]?wire|DS2438|DS18B20|DS18S20|DS1822)\b/i],['Modbus TCP',/\bmodbus[ _-]*tcp\b/i],['Modbus RTU',/\bmodbus[ _-]*rtu\b/i],['Modbus',/\bmodbus\b/i],['Virtual HTTP',/\bVirtualHttpIn\b/i]])if(re.test(body))return name;
    return null;
  }
  function index(raw){
    if(typeof raw!=='string'||raw.length>8*1024*1024||raw.includes('\0')||/^\s*[<{]/.test(raw)||new TextEncoder().encode(raw).length>8*1024*1024)throw Error('Incident vyžaduje textový log, najviac 8 MiB.');
    const lines=raw.split(/\r\n|\n|\r/);if(lines.length>200000)throw Error('Log môže mať najviac 200 000 riadkov.');
    const clock={wall:{min:null,max:null,records:0,backward:0},zoned:{min:null,max:null,records:0,backward:0}},previous={wall:null,zoned:null};
    // Separate bounded rings preserve rare system clues despite a communication flood.
    const important=[],other=[];let importantCount=0,otherCount=0,untimed=0;
    for(let i=0;i<lines.length;i++){
      const line=lines[i].slice(0,3000),z=C.timestamp(line),w=z===null?C.wallTimestamp(line):null;
      const kind=z!==null?'zoned':w!==null?'wall':null,t=z??w;
      if(!kind){if(line.trim())untimed++;continue;}
      const b=clock[kind];b.records++;b.min=b.min===null?t:Math.min(b.min,t);b.max=b.max===null?t:Math.max(b.max,t);
      if(previous[kind]!==null&&t<previous[kind])b.backward++;previous[kind]=t;
      let body=kind==='wall'?line.slice(line.indexOf(';')+1).trim():line.replace(/^\s*\[?\d{4}-\d{2}-\d{2}[T ].*?(?:Z|[+-]\d{2}:\d{2})\]?\s*/, '');
      const status=/^(Information|Info|Warning|Important|Critical)\s+(\d{1,6})\b(?:\s+(QUITTED|CLEARED|ACKNOWLEDGED|RESOLVED))?\s*,\s*/i.exec(body);
      if(status?.[3]||cleared.test(body))continue;
      const message=status?body.slice(status[0].length):body;
      let type=patterns.find(([,re])=>re.test(message))?.[0]||null,p=null;
      if(!type){p=protocol(message);if(p&&(failure.test(message)||/\b(?:Nevrací žádné hodnoty|Nevracia žiadne hodnoty|Returns no values|Liefert keine Werte)\b/i.test(message)))type='communication';}
      if(!type&&status&&/^(Warning|Important|Critical)$/i.test(status[1]))type='status';
      if(!type)continue;
      const event={clock:kind,t,line:i+1,type,protocol:quidoTypes.includes(type)?'Papouch Quido':p,code:status?Number(status[2]):null};
      if(frequentTypes.includes(type)){other[otherCount%MAX_EVENTS]=event;otherCount++;}
      else{important[importantCount%4000]=event;importantCount++;}
    }
    const chronological=(ring,count,cap)=>count<=cap?ring:ring.slice(count%cap).concat(ring.slice(0,count%cap));
    return {schema:1,clock,untimed,lines:lines.length,dropped:Math.max(0,otherCount-MAX_EVENTS)+Math.max(0,importantCount-4000),events:chronological(important,importantCount,4000).concat(chronological(other,otherCount,MAX_EVENTS)).sort((a,b)=>a.line-b.line)};
  }
  function verified(scan,device,now){
    const t=C.timestamp(String(scan?.timestamp||'')+' ');
    return validId(device)&&scan?.device===device&&t!==null&&t>=0&&t<=now&&arr(scan.checks).filter(c=>c?.key==='identity').length===1&&arr(scan.checks).some(c=>c?.key==='identity'&&c.status==='ok');
  }
  function model(input={},now=Date.now()){
    const form=draft(input.draft),start=wall(form.start).t,end=wall(form.end).t,zone=form.offset;
    const data=input.index||null,current=verified(input.scan,input.device,now),boundLog=!!data&&current&&input.logDevice===input.device;
    const recorded=current&&(!data||boundLog),counts={},events=[],contextStart=start-15*MINUTE,contextEnd=end+15*MINUTE;
    let nearbyRestart=null;
    const stamp=t=>new Date(t).toISOString().slice(0,19).replace('T',' ');
    const add=(e,at)=>{
      if(at<contextStart||at>contextEnd)return;
      const during=at>=start&&at<=end;
      const phase=form.powerCycle==='yes'&&form.intervention&&at>=wall(form.intervention).t?'after-intervention':at<start?'before':at>end?'after':'incident';
      events.push({wall:stamp(at),source:e.source||'log',type:e.type,protocol:protocols.includes(e.protocol)?e.protocol:null,line:Number.isInteger(e.line)?e.line:null,phase});
      if(during)counts[e.type]=(counts[e.type]||0)+1;
    };
    if(data)for(const e of arr(data.events)){
      if(!Object.hasOwn(types,e.type)||!Number.isFinite(e.t))continue;
      const at=e.clock==='wall'?e.t:e.clock==='zoned'&&zone!==null?e.t+zone*MINUTE:null;
      if(at===null)continue;
      add(e,at);
      // Outside-window context only. It never increments incident counts or implies a cause.
      if((e.type==='restart'||e.type.startsWith('restart-'))&&at>contextEnd&&at<=end+360*MINUTE&&(!nearbyRestart||at<nearbyRestart.t))nearbyRestart={t:at,wall:stamp(at),type:e.type,line:Number.isInteger(e.line)?e.line:null};
    }
    if(nearbyRestart){const {t,...safe}=nearbyRestart;nearbyRestart={...safe,minutesAfterEnd:Math.round((t-end)/MINUTE)};}
    let historySamples=0,cpuSamples=0,bgSamples=0;
    if(recorded&&zone!==null){
      for(const s of H.comparableScans(input.history,input.device,now)){
        const t=Date.parse(s.timestamp)+zone*MINUTE;if(t<start||t>end)continue;historySamples++;
        const checks=H.unique(s.checks),cpu=checks.get('/jdev/sys/cpu'),m=cpu?.status==='ok'?String(cpu.value).match(/^(\d{1,3}(?:[.,]\d+)?)\s*%$/):null;
        if(m&&Number(m[1].replace(',','.'))<=100){cpuSamples++;if(Number(m[1].replace(',','.'))>=85)add({source:'scan',type:'cpu-high'},t);}
        if(checks.get('/jdev/sps/state')?.status==='fault')add({source:'scan',type:'plc-stop'},t);
        if([...checks.values()].some(c=>String(c.key).startsWith('extension:')&&c.status==='fault'))add({source:'scan',type:'extension-fault'},t);
        if([...checks.values()].some(c=>c.key!=='identity'&&c.status==='fault'))add({source:'scan',type:'scan-fault'},t);
      }
      if(input.background?.device===input.device){
        const seen=new Set(),duplicates=new Set(),bgRows=arr(input.background.rows).slice(0,5000);
        for(const row of bgRows){const key=row?.session+':'+row?.t;if(seen.has(key))duplicates.add(key);seen.add(key);}
        for(const row of bgRows){
          if(!/^[a-f0-9]{32}$/.test(row?.session||'')||!Number.isSafeInteger(row?.t)||row.t<0||row.t>now||duplicates.has(row.session+':'+row.t))continue;
          const type={response:'api-response',unverified:'api-unverified',auth:'api-auth',start:'api-boundary',stop:'api-boundary','identity-mismatch':'api-identity'}[row.state];
          const t=row.t+zone*MINUTE;if(!type||t<start||t>end)continue;bgSamples++;add({source:'background',type},t);
        }
      }
    }
    if(form.powerCycle==='yes'&&form.intervention)add({source:'user',type:'intervention'},wall(form.intervention).t);
    events.sort((a,b)=>a.wall.localeCompare(b.wall)||(a.line||0)-(b.line||0));
    const clockDomains=data?['wall',...(zone!==null?['zoned']:[])]:[];
    const spans=clockDomains.map(kind=>{const c=data.clock[kind],shift=kind==='zoned'?zone*MINUTE:0;return c?.records?{min:c.min+shift,max:c.max+shift}:null;}).filter(Boolean);
    const overlap=spans.some(c=>c.max>=start&&c.min<=end),bounds=spans.some(c=>c.min<=start&&c.max>=end);
    const clockWarning=!!data&&Object.values(data.clock).some(c=>c.backward>0);
    const directions=[],addDirection=(id,title,evidence,next)=>directions.push({id,title,evidence,next});
    const inside=events.filter(e=>e.wall>=form.start&&e.wall<=form.end),beforeIntervention=inside.filter(e=>e.phase!=='after-intervention');
    const has=(...k)=>beforeIntervention.some(e=>k.includes(e.type));
    if(has('restart-memory','restart-script','watchdog','plc-stop','cpu-high'))addDirection('runtime','Preveriť beh programu a zaťaženie','V zvolenom období sú zaznamenané súvisiace systémové indikácie.','Porovnajte čas, System Status, úlohy a skripty v Configu. Jednotlivá vzorka CPU neurčuje príčinu.');
    if(has('communication','extension-fault'))addDirection('bus','Preveriť komunikáciu vstupov a rozšírení','V období incidentu sú zaznamenané komunikačné alebo Extension hlásenia.','V Configu overte dotknutý Extension, Link, Tree, Air alebo KNX. Spoločná vetva a napájanie vyžadujú osobitné overenie.');
    if(form.quido==='yes'||has('quido-frame','quido-stream-error'))addDirection('quido','Preveriť ovládanie cez Papouch Quido',has('quido-frame','quido-stream-error')?'V období pred zásahom je zaznamenaná chyba SPINEL alebo UDP streamu. Neurčuje, či zlyhal skript, sieť alebo zariadenie.':'Používateľ uvádza tlačidlá alebo svetlá pripojené cez Quido; ide o údaj o zapojení, nie meranie poruchy.','V Config LiveView porovnajte vstup Quido, reakciu programu a povel relé. Pri ďalšom výpadku zachovajte stav PicoC a komunikácie; odpoveď API sama nepotvrdzuje beh týchto skriptov.');
    if(has('sd'))addDirection('storage','Preveriť SD dôkazy','V období je rozpoznaná textová SD indikácia.','Overte presné hlásenie a stav zálohy. Z tohto záznamu neodhadujeme životnosť SD karty.');
    if(has('program-change','restart-config','restart-update'))addDirection('change','Porovnať servis a zmeny programu','V období je zaznamenaný prenos alebo načítanie programu, prípadne zmena nastavení či aktualizácia. Samotný prenos nepotvrdzuje zmenu programu.','Overte, či išlo o plánovaný zásah a porovnajte konfigurácie.');
    if(form.scope==='all'&&form.app==='failed')addDirection('control-path','Preveriť spoločnú cestu riadenia','Používateľ uvádza nefunkčné tlačidlá aj ovládanie cez aplikáciu; nejde o zaznamenané meranie.','Pri opakovaní oddelene overte odpoveď API, beh PLC a výstupnú vetvu. V Config LiveView porovnajte vstup, program a výstup; spoločné napájanie nech overí technik.');
    if(!directions.length)addDirection('insufficient','Doplniť dôkazy z času výpadku','Dostupné údaje zatiaľ nevysvetľujú nefunkčné tlačidlá.','Načítajte zachovaný def.log a porovnajte System Status v Configu. Dnešný funkčný stav nevysvetľuje včerajší incident.');
    const notes=[];
    if(form.powerCycle==='yes'&&form.recovered==='yes')notes.push('Používateľ uvádza zotavenie po vypnutí napájania. Obnovenie po zásahu samo neurčuje pôvodnú príčinu.');
    if(form.powerScope==='miniserver-quido')notes.push('Používateľ uvádza vypnutie Miniservera aj Quida. Spoločný zásah nerozlišuje problém Miniservera, Quida alebo ich komunikácie.');
    if(form.powerScope==='shared')notes.push('Používateľ uvádza vypnutie spoločného zdroja alebo viacerých zariadení. Presný rozsah zásahu nie je určený; nepredpokladáme, ktoré zariadenia sa reštartovali.');
    if(inside.some(e=>e.type==='quido-cycle'))notes.push('Pravidelná obnova UDP socketu Quido nie je reštart Miniservera ani dôkaz poruchy. Chýbajúci záznam neurčuje trvanie výpadku.');
    if(nearbyRestart)notes.push('Neskorší reštart '+nearbyRestart.wall+' je mimo zvoleného obdobia a jeho 15-minútového kontextu. Nie je započítaný do udalostí incidentu ani priradený k príčine.');
    if(inside.some(e=>e.type==='restart-power'&&e.phase==='after-intervention'))notes.push('Hlásenie o prerušení napájania nasleduje po uvedenom zásahu. Nepovažujeme ho za dôkaz, že napájanie spôsobilo pôvodné zamrznutie.');
    if(!data)notes.push('Systémový log nie je načítaný.');
    else if(!overlap)notes.push('Rozpoznané časy logu nepokrývajú zvolený interval.');
    else if(!bounds)notes.push('Časový rozsah logu pokrýva iba časť obdobia.');
    if(data&&bounds)notes.push('Časové hranice logu zahŕňajú obdobie; nepreukazujú súvislý záznam ani absenciu výpadku.');
    if(data&&!boundLog)notes.push('Log nie je priradený k overenej inštalácii. História a Black Box sa s ním nespájajú.');
    if(zone===null)notes.push('Pásmo Miniservera nie je potvrdené. Log sa porovnáva podľa jeho hodín; telefónna história sa časovo nepriraďuje.');
    if(clockWarning)notes.push('V logu je posun hodín dozadu; poradie časov treba overiť.');
    if(data?.dropped)notes.push('Index udalostí bol skrátený; v tomto období môžu chýbať staršie udalosti.');
    if(data?.untimed)notes.push(data.untimed+' neprázdnych riadkov nemá rozpoznaný čas a nie je priradených k incidentu.');
    if(data?.clock.zoned.records&&zone===null)notes.push('Log obsahuje aj časy so zónou. Na ich zaradenie do miestneho obdobia potvrďte pásmo Miniservera.');
    if(form.scope==='all')notes.push('Hlásený rozsah sú všetky tlačidlá. Spoločný beh programu, komunikácia a napájanie sú smery kontroly, nie potvrdené príčiny.');
    if(form.app==='worked')notes.push('Používateľ uvádza funkčné ovládanie z aplikácie. V Config LiveView porovnajte fyzický vstup s reakciou programu.');
    if(form.app==='failed')notes.push('Používateľ uvádza nefunkčné ovládanie z aplikácie. Nie je tým potvrdené, či zlyhalo spojenie s API, beh programu alebo vykonanie povelu na výstupe.');
    const groups=new Map();
    for(const e of events){
      const frequent=frequentTypes.includes(e.type);
      const key=frequent?[e.wall.slice(0,16),e.type,e.protocol,e.source,e.phase].join('|'):[e.wall,e.type,e.source,e.line].join('|');
      const old=groups.get(key);
      if(old){old.count++;old.lastLine=e.line||old.lastLine;}else groups.set(key,{...e,count:1,lastLine:e.line});
    }
    const all=[...groups.values()],important=e=>!frequentTypes.includes(e.type);
    const timeline=all.length<=160?all:[...all.filter(important).slice(-80),...all.filter(e=>!important(e)).slice(-80)].sort((a,b)=>a.wall.localeCompare(b.wall));
    const headline=has('restart-memory')?'Log uvádza reštart pre nedostatok pamäte.':has('restart-script')?'Log uvádza problém skriptu PicoC.':has('plc-stop')?'Záznamy v období hlásia zastavené PLC.':has('watchdog')?'V logu je textová indikácia watchdog resetu.':has('quido-frame','quido-stream-error')?'V období sú chyby komunikácie Quido.':has('communication','extension-fault')?'V období sú komunikačné hlásenia.':has('cpu-high')?'Uložené vzorky CPU sú zvýšené.':inside.some(e=>e.phase==='after-intervention'&&e.type.startsWith('restart'))?'Zachytený je reštart po uvedenom zásahu.':has('restart','restart-power','restart-config','restart-update')?'V období je hlásený reštart Miniservera.':'Chýbajú dôkazy vysvetľujúce nefunkčné tlačidlá.';
    return {schema:1,source:'outage-investigation',createdAt:new Date(now).toISOString(),form,headline,conclusion:'Príčina pôvodného výpadku zatiaľ nie je potvrdená.',coverage:{logLoaded:!!data,logBound:boundLog,logOverlap:overlap,logBoundsContainWindow:bounds,clockWarning,eventsDropped:data?.dropped||0,untimedLines:data?.untimed||0,historySamples,cpuSamples,backgroundSamples:bgSamples,timezoneConfirmed:zone!==null},counts,directions,notes,timeline,timelineTotal:all.length,nearbyRestart,notice:'Rozpoznané textové a uložené pozorovania; počty riadkov nie sú počty výpadkov. Žiadne automatické opravy.'};
  }
  function report(m){
    // All model fields are built from fixed labels, enums, numbers and normalized times.
    return {schema:1,source:'outage-investigation',createdAt:m.createdAt,form:draft(m.form),headline:m.headline,conclusion:m.conclusion,coverage:m.coverage,counts:m.counts,directions:m.directions,notes:m.notes,timeline:m.timeline,timelineTotal:m.timelineTotal,nearbyRestart:m.nearbyRestart,notice:m.notice};
  }
  function alternatives(input,now=Date.now()){
    const form=draft(input.draft),out=[model({...input,draft:form},now)];
    if(form.alternatePreviousDay){
      const previous=value=>new Date(wall(value).t-DAY).toISOString().slice(0,19).replace('T',' ');
      const other={...form,start:previous(form.start),end:previous(form.end),intervention:form.intervention?previous(form.intervention):null,alternatePreviousDay:false};
      out.push(model({...input,draft:other},now));
    }
    return out;
  }
  function reportAlternatives(models){
    if(models.length===1)return report(models[0]);
    return {schema:1,source:'outage-alternative-dates',datesAreAlternatives:true,reports:models.slice(0,2).map(report),notice:'Dva možné dátumy toho istého hláseného incidentu. Záznamy sa nezlučujú a počet nálezov neurčuje správny dátum ani príčinu.'};
  }
  return {types,powerScopes,wall,offset,draft,index,model,report,alternatives,reportAlternatives};
});
