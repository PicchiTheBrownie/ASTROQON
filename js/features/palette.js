(function(){
  const overlay=document.createElement('div');
  overlay.id='cmd-overlay';
  overlay.hidden=true;
  overlay.innerHTML=`
    <div id="cmd-box" role="dialog" aria-modal="true" aria-label="Quick command palette">
      <div class="cmd-head">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input id="cmd-in" type="text" placeholder="Jump to a page, alert, or action…" autocomplete="off">
        <kbd>ESC</kbd>
      </div>
      <div id="cmd-list" class="cmd-list"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const actions=()=>{
    const list=[
      {label:'Go to Overview',hint:'Home dashboard',run:()=>{location.hash='overview'}},
      {label:'Go to CDM-2026-884',hint:'Common case proof',run:()=>{location.hash='common'}},
      {label:'Go to Analyze Alert',hint:'Edit orbital inputs',run:()=>{location.hash='analysis'}},
      {label:'Go to Simulator',hint:'What-if sliders',run:()=>{location.hash='simulation'}},
      {label:'Go to Alert History',hint:`${db.history.length} logged records`,run:()=>{location.hash='history'}},
      {label:'Go to Settings',hint:'Decision thresholds',run:()=>{location.hash='settings'}},
      {label:'Load Starter Pack CDM-2026-884',hint:'Reset exact Meghna-Sat 1 values',run:()=>{
        const sp=starterPack(),i=db.alerts.findIndex(x=>x.id==='CDM-2026-884');
        if(i>=0){db.alerts[i]=sp;db.active=i}else{db.alerts.unshift(sp);db.active=0}
        save();render();
      }},
      {label:'Copy Shift Briefing',hint:'Copy alert summary to clipboard',run:()=>window.copyBriefing?.()},
      {label:'Open AI Mission Assistant',hint:'Ask about Pc, fuel, timing',run:()=>{
        const p=$('#ai-panel');if(p){p.hidden=false;$('#ai-input')?.focus()}
      }},
      {label:'Reset Camera View',hint:'Center 3D Earth on Bangladesh',run:()=>{rot=3.14;tilt=.34;zoom=1;globe()}}
    ];
    db.alerts.forEach((a,i)=>list.push({
      label:`Switch alert: ${a.id}`,
      hint:`Pc ${a.pc||'N/A'} · Miss ${a.miss||'N/A'} m`,
      run:()=>{db.active=i;save();location.hash='overview';render()}
    }));
    return list;
  };

  let curItems=[];
  const draw=q=>{
    const term=q.trim().toLowerCase();
    curItems=actions().filter(x=>(x.label+' '+x.hint).toLowerCase().includes(term));
    $('#cmd-list').innerHTML=curItems.length
      ?curItems.map((x,i)=>`<button type="button" class="cmd-item" data-ci="${i}"><span>${esc(x.label)}</span><small>${esc(x.hint)}</small></button>`).join('')
      :'<div class="cmd-empty">No matching commands.</div>';
  };

  const open=()=>{overlay.hidden=false;const inp=$('#cmd-in');inp.value='';draw('');setTimeout(()=>inp.focus(),10)};
  const close=()=>{overlay.hidden=true};

  window.openCmd=open;

  window.copyBriefing=btn=>{
    const a=cur(),d=decide(a,db.cfg,Date.now());
    const fuel=a.fuelPct!==''&&a.fuelPct!=null?a.fuelPct+'%':a.fuel?a.fuel+' kg':'N/A';
    const text=[
      `ORBITGUARD SHIFT BRIEFING — ${a.id}`,
      `Satellite: Meghna-Sat 1 (${a.alt||'540'} km LEO)`,
      `Intruder: ${a.intruder||'N/A'}`,
      `Miss distance: ${a.miss||'N/A'} m (±${a.sigma||'N/A'} m)`,
      `Collision probability (Pc): ${a.pc||'N/A'}${d.odds?' ('+d.odds+')':''}`,
      `Fuel remaining: ${fuel}`,
      `Fresh radar: ${a.next?fmtCd(a.next):'N/A'} | Burn deadline: ${a.deadline?fmtCd(a.deadline):'N/A'}`,
      `Risk level: ${d.risk}`,
      `Recommendation: ${d.rec}`,
      `Next checks: ${d.checks.join(' | ')}`
    ].join('\n');
    const done=()=>{
      if(!btn)return;
      const prev=btn.textContent;btn.textContent='Copied ✓';
      setTimeout(()=>{btn.textContent=prev},1600);
    };
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(done,done);
    else done();
  };

  overlay.addEventListener('click',e=>{
    if(e.target===overlay){close();return}
    const item=e.target.closest('[data-ci]');
    if(item){const fn=curItems[+item.dataset.ci]?.run;close();fn?.()}
  });
  $('#cmd-in').addEventListener('input',e=>draw(e.target.value));
  $('#cmd-in').addEventListener('keydown',e=>{
    if(e.key==='Enter'&&curItems[0]){e.preventDefault();const fn=curItems[0].run;close();fn()}
  });
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();overlay.hidden?open():close()}
    else if(e.key==='Escape'&&!overlay.hidden)close();
  });
})();
