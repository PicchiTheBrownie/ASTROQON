(function(){
  const btn=document.createElement('button');
  btn.id='ai-fab';
  btn.type='button';
  btn.setAttribute('aria-label','Open AI Mission Assistant');
  btn.innerHTML='<span class="ai-dot"></span><span>Assistant</span>';

  const panel=document.createElement('aside');
  panel.id='ai-panel';
  panel.hidden=true;
  panel.innerHTML=`
    <div class="ai-head">
      <div class="ai-brand">
        <div class="ai-ava" aria-hidden="true">
          <svg viewBox="0 0 28 28" fill="none">
            <circle cx="14" cy="14" r="5.5" stroke="currentColor" stroke-width="1.5"/>
            <ellipse cx="14" cy="14" rx="11.5" ry="4.5" transform="rotate(-30 14 14)" stroke="currentColor" stroke-width="1.4"/>
            <circle cx="22.5" cy="9" r="1.7" fill="currentColor"/>
          </svg>
          <span class="ai-ava-dot"></span>
        </div>
        <div>
          <b>ASTROQON Assistant</b>
          <small id="ai-mode">Live Gemini AI &middot; active telemetry</small>
        </div>
      </div>
      <button type="button" id="ai-close" aria-label="Close assistant">&times;</button>
    </div>
    <div class="ai-chips">
      <button type="button" data-q="What should I do right now?">What to do?</button>
      <button type="button" data-q="Why wait for fresh radar?">Why wait?</button>
      <button type="button" data-q="Explain Pc and odds">Explain Pc</button>
      <button type="button" data-q="Check fuel status">Fuel status</button>
      <button type="button" data-q="Radar and deadline timing">Timing</button>
    </div>
    <div id="ai-log" class="ai-log">
      <div class="ai-msg bot">Hello operator. I read your live alert data (<b>CDM-2026-884</b> or whichever alert is active). Ask about <b>Pc</b>, <b>fuel</b>, <b>radar timing</b>, <b>uncertainty</b>, or <b>next checks</b>.</div>
    </div>
    <form id="ai-form" class="ai-form">
      <input id="ai-input" type="text" placeholder="Ask anything about this alert…" autocomplete="off">
      <button type="submit" class="ai-send" aria-label="Send message">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>
      </button>
    </form>
  `;

  document.body.append(btn,panel);

  const log=$('#ai-log');
  const addMsg=(text,who)=>{
    const div=document.createElement('div');
    div.className='ai-msg '+who;
    div.innerHTML=text;
    log.appendChild(div);
    log.scrollTop=log.scrollHeight;
    return div;
  };

  const formatReply=s=>esc(String(s||''))
    .replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')
    .replace(/`([^`]+)`/g,'<code>$1</code>')
    .replace(/\n/g,'<br>');

  function buildContext(){
    const a=cur(),d=decide(a,db.cfg,Date.now());
    const fuelPct=num(a.fuelPct)!=null?num(a.fuelPct):num(a.full)>0&&num(a.fuel)!=null?Math.round((num(a.fuel)/num(a.full))*100):null;
    return {
      alertId:a.id,
      intruder:a.intruder||'Unknown',
      altitudeKm:a.alt||'540',
      relativeSpeedKms:a.vel||'7.5',
      missDistanceM:a.miss||'missing',
      uncertaintyM:a.sigma||'missing',
      pc:a.pc||'missing',
      odds:d.odds||null,
      trackingQuality:a.quality||'unknown',
      fuelRemainingPct:fuelPct,
      nextFreshRadarUtc:a.next||'none',
      burnDeadlineUtc:a.deadline||'missing',
      tcaUtc:a.tca||'missing',
      radarMarginMinutes:d.radarMarginMin,
      riskLevel:d.risk,
      recommendation:d.rec,
      reasons:d.why,
      warnings:d.warn,
      nextChecks:d.checks,
      thresholds:db.cfg,
      historyCount:db.history.length
    };
  }

  let busy=false;
  async function askAI(q){
    if(busy)return;
    busy=true;
    addMsg(esc(q),'user');
    const waitEl=addMsg('<span class="ai-typing" aria-label="Thinking"><i></i><i></i><i></i></span>','bot');
    const mode=$('#ai-mode');
    try{
      const r=await fetch('/api/assistant',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({question:q,context:buildContext()})
      });
      if(!r.ok)throw new Error('fallback');
      const data=await r.json();
      if(!data.reply)throw new Error('empty');
      waitEl.innerHTML=formatReply(data.reply);
      if(mode)mode.textContent='Live Gemini AI · active telemetry';
    }catch(err){
      waitEl.innerHTML=answer(q);
      if(mode)mode.textContent='Local rule-based mode · API offline';
    }finally{
      log.scrollTop=log.scrollHeight;
      busy=false;
    }
  }

  function answer(raw){
    const q=raw.toLowerCase();
    const a=cur(),d=decide(a,db.cfg,Date.now());
    const fuelPct=num(a.fuelPct)!=null?num(a.fuelPct):num(a.full)>0&&num(a.fuel)!=null?Math.round((num(a.fuel)/num(a.full))*100):null;
    const ov=num(a.miss)!=null&&num(a.sigma)>0&&num(a.miss)<=num(a.sigma);

    if(/hello|hi|hey|salam|assalam/.test(q)){
      return `Hi! Active alert is <b>${esc(a.id)}</b> (${esc(d.risk)} risk). Current recommendation: <b>${esc(d.rec)}</b>.`;
    }
    if(/what.*do|recommend|action|decision|next|check/.test(q)){
      return `Recommended action for <b>${esc(a.id)}</b>: <b class="${d.cls}">${esc(d.rec)}</b>.<br>Next checks:<br>• ${d.checks.map(esc).join('<br>• ')}`;
    }
    if(/why.*wait|wait|radar.*why|overlap|uncertain|sigma|650|420/.test(q)){
      return `Miss distance is <b>${esc(a.miss||'N/A')} m</b> with uncertainty <b>±${esc(a.sigma||'N/A')} m</b>.${ov?' Because the error margin is wider than the gap, the two paths still overlap.':''}${d.radarMarginMin!=null&&d.radarMarginMin>=0?` Fresh radar arrives <b>${Math.floor(d.radarMarginMin/60)} h ${d.radarMarginMin%60} min</b> before the upload deadline, so waiting avoids an unnecessary burn.`:''}`;
    }
    if(/\bpc\b|prob|odds|chance|risk|1e-4|10-4/.test(q)){
      return `Collision probability (<b>Pc</b>) is <b>${esc(a.pc||'N/A')}</b>${d.odds?` (${esc(d.odds)})`:''}. Risk level: <b class="${d.cls}">${esc(d.risk)}</b>. Action threshold is <b>${esc(db.cfg.hi)}</b> (NASA 1-in-10,000 guideline); monitor threshold is <b>${esc(db.cfg.lo)}</b>. Pc is always entered from the CDM, never guessed from miss distance alone.`;
    }
    if(/fuel|burn|propellant|life|75/.test(q)){
      if(fuelPct!=null){
        const used=100-fuelPct;
        return `Fuel remaining: <b>${fuelPct}%</b> (${used}% used).${used>=75?' <span class="red">Low fuel alert active (≥75% used).</span>':''} ${esc(d.feas)}`;
      }
      return esc(d.feas);
    }
    if(/time|radar|deadline|tca|countdown|when|update/.test(q)){
      return `<b>Timing for ${esc(a.id)} (UTC):</b><br>• Fresh radar: ${a.next?when(a.next)+' ('+fmtCd(a.next)+')':'Not scheduled'}<br>• Burn deadline: ${a.deadline?when(a.deadline)+' ('+fmtCd(a.deadline)+')':'Not set'}<br>• TCA: ${a.tca?when(a.tca)+' ('+fmtCd(a.tca)+')':'Not set'}`;
    }
    if(/debris|intruder|sl-16|speed|7\.5|bangladesh|location|map|earth|orbit/.test(q)){
      return `Satellite: <b>Meghna-Sat 1</b> (LEO ${esc(a.alt||'540')} km, speed ~${esc(a.vel||'7.5')} km/s). Intruder: <b>${esc(a.intruder||'Unknown')}</b>. Ground point: <b>${a.lat&&a.lon?esc(a.lat)+'°N, '+esc(a.lon)+'°E':'N/A'}</b>.`;
    }
    if(/history|record|past|log/.test(q)){
      return `There are <b>${db.history.length}</b> logged records in the <b>History</b> tab. You can search, expand, edit operator notes, or log new analyses from <b>Analyze</b>.`;
    }
    if(/limit|ai|claude|real|live|telescope/.test(q)){
      return `Honest limits: ASTROQON does <b>not</b> calculate Pc, propagate orbits, connect to live radar, or control telescopes/spacecraft. I am a local rule-based assistant reading your live alert inputs (not an external LLM).`;
    }
    if(/sound|beep|audio/.test(q)){
      return `Click the <b>Sound</b> button below the 3D Earth on the Overview page to toggle the proximity beep cue. It beeps faster when miss distance gets smaller.`;
    }
    return `For <b>${esc(a.id)}</b>, the active verdict is <b class="${d.cls}">${esc(d.rec)}</b>. Try asking about <b>Pc</b>, <b>fuel</b>, <b>why wait</b>, <b>timing</b>, <b>debris</b>, <b>history</b>, or <b>limits</b>.`;
  }

  const isMobile=()=>window.innerWidth<=920||window.matchMedia('(pointer: coarse)').matches;

  function syncViewport(){
    if(!panel.hidden&&isMobile()&&window.visualViewport){
      const vv=window.visualViewport;
      const kb=Math.max(0,window.innerHeight-vv.height-vv.offsetTop);
      if(kb>80){
        panel.style.bottom=(kb+10)+'px';
        panel.style.maxHeight=Math.max(180,vv.height-28)+'px';
        return;
      }
    }
    panel.style.bottom='';
    panel.style.maxHeight='';
  }

  if(window.visualViewport){
    window.visualViewport.addEventListener('resize',syncViewport);
    window.visualViewport.addEventListener('scroll',syncViewport);
  }

  btn.onclick=()=>{
    panel.hidden=!panel.hidden;
    if(!panel.hidden){
      syncViewport();
      if(!isMobile())$('#ai-input').focus();
    }else{
      $('#ai-input').blur();
      panel.style.bottom='';
      panel.style.maxHeight='';
    }
  };
  $('#ai-close').onclick=()=>{
    panel.hidden=true;
    $('#ai-input').blur();
    panel.style.bottom='';
    panel.style.maxHeight='';
  };
  panel.addEventListener('click',e=>{
    const chip=e.target.closest('[data-q]');
    if(!chip)return;
    askAI(chip.dataset.q);
  });
  $('#ai-form').onsubmit=e=>{
    e.preventDefault();
    const inp=$('#ai-input'),q=inp.value.trim();
    if(!q)return;
    inp.value='';
    if(isMobile())inp.blur();
    askAI(q);
  };
})();
