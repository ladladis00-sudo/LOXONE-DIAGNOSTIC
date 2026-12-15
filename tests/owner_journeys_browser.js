// Owner journeys, synthetic observations only. Runs against the real generated UI.
(()=>{
 const get=id=>document.getElementById(id),check=(ok,m)=>{if(!ok)throw Error('Owner journey: '+m);},ip=get('ip').value,port=Number(get('port').value),device='e'.repeat(64);
 const nav=id=>get('ownerNav').querySelector('[data-owner-nav='+id+']').click();
 window.ownerNavigate('home');
 check([...get('ownerNav').children].every(b=>!b.hidden)&&getComputedStyle(get('studioBottom')).display==='none','one visible primary navigation');
 window.receiveHealth([{key:'identity',status:'ok',value:'SYNTHETIC'},{key:'/jdev/sps/state',name:'Program',status:'ok',value:'Beží'},{key:'/jdev/sys/cpu',name:'CPU',status:'ok',value:'98 %'},{key:'/jdev/sys/heap',name:'Pamäť',status:'ok',value:'42 %'},{key:'extensions',status:'ok'},{key:'extension:synthetic',name:'Extension: DEMO module',status:'fault',value:'Miniserver hlási offline.'}],'Synthetic observation',device,17,ip,port);
 check(get('ownerFindings').textContent.includes('DEMO module')&&get('ownerFindings').textContent.includes('98 %'),'result names the actual fault and explains the CPU observation');
 check(get('ownerValues').textContent.includes('17 ms'),'measured latency reaches the owner result');
 check(get('sessionTitle').textContent.includes('Miniserver odpovedal'),'API check does not require an active WSS session');
 get('ownerFindings').querySelector('button').click();check(!get('communication').hidden&&get('ownerToolTitle').textContent==='Zariadenia'&&!get('deviceWorkspace').hidden,'finding opens its relevant tool: '+get('ownerToolTitle').textContent+'; section='+document.querySelector('.section:not([hidden])')?.id+'; errors='+window.__smokeErrors.join(';'));
 get('ownerToolBack').click();check(!document.querySelector('[data-owner-page=home]').hidden&&get('ownerFindings').textContent.includes('DEMO module'),'return preserves the result');
 nav('problem');get('ownerPast').click();check(!get('outageWorkspace').hidden&&get('ownerToolTitle').textContent.includes('minulý výpadok'),'past incident has a direct route');
 check(!!(get('outageReadLog').compareDocumentPosition(get('outageAnalyze'))&Node.DOCUMENT_POSITION_FOLLOWING),'log acquisition comes before analysis in reading order');
 const chosenStart=get('outageStart').value;get('outageReadLog').click();check(get('ownerToolTitle').textContent==='Systémový log'&&get('ownerToolBack').textContent.includes('vyšetrenie'),'log acquisition retains its investigation return path');
 get('ownerToolBack').click();check(!get('outageWorkspace').hidden&&get('outageStart').value===chosenStart,'return from log resumes the same investigation period');
 get('ownerToolBack').click();check(!document.querySelector('[data-owner-page=problem]').hidden,'return to the problem chooser');
 get('ownerCapturePanel').open=true;get('ownerManual').click();check(!document.querySelector('[data-owner-page=records]').hidden&&get('ownerRecords').querySelector('details'),'saving a symptom opens its own history');
 nav('tools');get('ownerToolSearch').value='Quido';get('ownerToolSearch').dispatchEvent(new Event('input'));
 check(!!get('ownerToolList').querySelector('[data-owner-tool=signal]')&&!!get('ownerToolList').querySelector('[data-owner-tool=logs]'),'Quido search finds the relevant workflows');
 get('ownerToolList').querySelector('[data-owner-tool=signal]').click();check(!get('signalWorkspace').hidden&&get('ownerToolTitle').textContent.includes('tlačidla'),'directory opens one signal workflow');
 get('ownerToolBack').click();check(get('ownerToolSearch').value==='Quido','directory retains search context');
 window.receiveLiveStatus('closed','Synthetic closed session',false);window.ownerOpenTool('live');
 check(!get('ownerLiveGate').hidden&&get('rc90Pins').getBoundingClientRect().height===0,'unavailable live view explains setup instead of displaying empty controls');
 get('ownerLiveSingle').click();check(document.body.dataset.ownerTool==='sensors'&&get('ownerLiveGate').getBoundingClientRect().height===0,'Gen 1 has a direct single-reading alternative');
 nav('home');get('ip').value='192.0.2.23';get('ip').dispatchEvent(new Event('input'));check(!get('ownerFindings').children.length&&!get('sessionTitle').textContent.includes('odpovedal'),'changing target clears both result and connection context');
 get('ip').value=ip;get('ip').dispatchEvent(new Event('input'));
 for(const name of ['home','problem','records','tools']){nav(name);check([...document.querySelectorAll('[data-owner-page]')].filter(s=>!s.hidden).length===1,'one working page at a time');check(document.documentElement.scrollWidth<=innerWidth+2,'no horizontal scrolling at '+innerWidth);}
 nav('home');
})();
