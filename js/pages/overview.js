PAGE.overview={
  title:'Overview',
  show(a,d){
    const full$=num(a.full);
    const fuelPct=num(a.fuelPct)!=null?Math.max(0,Math.min(100,num(a.fuelPct))):full$>0&&num(a.fuel)!=null?Math.round((num(a.fuel)/full$)*100):null;
    const fCol=fuelPct==null?'#9ca3af':fuelPct<=20?'#fb7185':fuelPct<=45?'#fbbf24':'#34d399';
    const ov=num(a.miss)!=null&&num(a.sigma)>0&&num(a.miss)<=num(a.sigma);
    const marginTxt=d.radarMarginMin==null?'Unknown':d.radarMarginMin>=0?`${Math.floor(d.radarMarginMin/60)} h ${d.radarMarginMin%60} min`:'After deadline';
    const ageTxt=a.last?((Date.now()-time(a.last))/36e5).toFixed(1)+' h old':'Unknown';

    let summary='Enter orbital numbers in Analyze Alert to generate a clear risk assessment and recommended action.';
    if(d.rec==='PREP & WAIT FOR FRESH RADAR'&&num(a.pc)!=null){
      summary=`${a.intruder?esc(a.intruder):'Debris'} may pass within ${esc(a.miss||'?')} m of Meghna-Sat 1${ov?`, inside our ±${esc(a.sigma)} m uncertainty bubble`:''}. Wait for the fresh radar pass before burning limited fuel.`;
    }else if(d.rec==='MONITOR ONLY'){
      summary='Collision probability is low and tracking data is fresh. Keep watching with no thruster maneuver needed.';
    }else if(d.rec==='IMMEDIATE AVOIDANCE BURN'){
      summary='Collision probability is critical with reliable data (or no fresh radar in time). Coordinate an avoidance burn with flight dynamics.';
    }

    const pts=db.history.filter(h=>h.input.id===a.id&&num(h.input.pc)>0).slice(0,12).reverse();
    const xy=pts.map((h,i)=>[8+i*144/Math.max(1,pts.length-1),38-(Math.max(-8,Math.log10(h.input.pc))+8)*4.5]);
    const spark=pts.length
      ?`<svg class="spark-svg" viewBox="0 0 160 44" aria-label="Pc trend sparkline"><defs><linearGradient id="spg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#38bdf8"/><stop offset="62%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#fb7185"/></linearGradient></defs><polyline points="${xy.join(' ')}" fill="none" stroke="url(#spg)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${xy[xy.length-1][0]}" cy="${xy[xy.length-1][1]}" r="3.5" fill="#fb7185" stroke="#070d1e" stroke-width="1.5"/></svg>`
      :'<small>No trend data</small>';

    const tlItems=[
      {cls:'now',title:'Alert Received',sub:esc(a.id),time:'Now'},
      a.next?{cls:'warn',title:'Fresh Radar Pass',sub:'Shrinks uncertainty',time:`<span data-cd="next">${fmtCd(a.next)}</span>`}:null,
      a.deadline?{cls:'crit',title:'Burn Upload Deadline',sub:'Final command cutoff',time:`<span data-cd="deadline">${fmtCd(a.deadline)}</span>`}:null,
      a.missionTask?{cls:'',title:'Flood-Mapping Pass',sub:'Southern Bangladesh',time:'in 18 h'}:null,
      a.tca?{cls:'crit',title:'Closest Approach',sub:'Minimum separation (TCA)',time:`<span data-cd="tca">${fmtCd(a.tca)}</span>`}:null
    ].filter(Boolean);

    app.innerHTML=`
      <section class="dash-hero">
        <div class="dh-copy">
          <div class="dh-pill"><span class="dot ${d.cls}"></span><span>${esc(a.id)} &middot; ${esc(d.risk)} Risk</span></div>
          <h1 class="dh-title">Protect<br><span>Meghna-Sat 1</span><em class="dh-spark" aria-hidden="true">&#10022;</em></h1>
          <p class="dh-desc">${summary}</p>
          <div class="dh-btns">
            <a href="#common"><button type="button" class="primary">View Logic &rarr;</button></a>
            <button type="button" class="dh-ghost" data-play>&#9654; <span class="play-lbl">${playing?'Pause orbit':'Play orbit'}</span></button>
            <button type="button" class="dh-icon-btn" id="cam" title="Reset camera">Reset</button>
            <button type="button" class="dh-icon-btn" id="snd" title="Proximity sound">${beeper?'Mute':'Sound'}</button>
            <button type="button" class="dh-icon-btn" id="cpBrief" title="Copy shift briefing">Copy brief</button>
          </div>
          ${num(a.pc)==null?`<div style="margin-top:10px"><button type="button" id="quickSp">Load Starter Pack CDM-2026-884</button></div>`:''}
        </div>

        <div class="dh-globe">
          <canvas id="gl"></canvas>
        </div>

        <aside class="dh-float">
          <div class="dhf-head">
            <span class="dhf-orb"></span>
            <div><b>${esc((a.intruder||'SL-16 DEB').split('(')[0].trim())}</b><small>Intruder object</small></div>
          </div>
          <div class="kf"><span>Miss gap</span><b>${a.miss?esc(a.miss)+' m':'N/A'}</b></div>
          <div class="kf"><span>Uncertainty</span><b class="${ov?'red':'ok'}">${a.sigma?'±'+esc(a.sigma)+' m':'N/A'}</b></div>
          <div class="kf"><span>Speed</span><b>${esc(a.vel||'7.5')} km/s</b></div>
          <div class="kf"><span>Altitude</span><b>${esc(a.alt||'540')} km</b></div>
          <div class="kf"><span>Radar age</span><b>${ageTxt}</b></div>
          <div class="kf"><span>Radar margin</span><b>${marginTxt}</b></div>
          <a href="#common" class="dhf-link">View details &rarr;</a>
        </aside>
      </section>

      <section class="stat-bar" aria-label="Key orbital statistics">
        <div class="sb-cell">
          <span class="sb-ico"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.5"/><path d="M6.5 17.5L17.5 6.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="6.5" cy="17.5" r="1.8" fill="currentColor"/><circle cx="17.5" cy="6.5" r="1.8" fill="currentColor"/></svg></span>
          <div><b>${a.miss?esc(a.miss)+' m':'N/A'}</b><small>Miss distance</small></div>
        </div>
        <div class="sb-cell">
          <span class="sb-ico"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7.5" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2.5"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span>
          <div><b>${a.sigma?'±'+esc(a.sigma)+' m':'N/A'}</b><small>Uncertainty</small></div>
        </div>
        <div class="sb-cell">
          <span class="sb-ico"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3l8 15.5a1.2 1.2 0 01-1.05 1.8H5.05A1.2 1.2 0 014 18.5L12 3z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 9.5v4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16.4" r="1.1" fill="currentColor"/></svg></span>
          <div><b>${d.odds?d.odds.replace('~',''):'N/A'}</b><small>Impact odds (Pc ${esc(a.pc||'N/A')})</small></div>
        </div>
        <div class="sb-cell">
          <span class="sb-ico"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2c3.2 4.2 6.2 7.4 6.2 10.6a6.2 6.2 0 11-12.4 0c0-3.2 3-6.4 6.2-10.6z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.6 15.4a2.8 2.8 0 003.8 1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
          <div><b style="color:${fCol}">${fuelPct!=null?fuelPct+'%':'N/A'}</b><small>Fuel remaining</small></div>
        </div>
        <div class="sb-spark">${spark}</div>
      </section>

      <section class="p pipeline-card" aria-label="Input to decision flow">
        <div class="bc-head" style="margin-bottom:10px">
          <span>Alert Translation Pipeline &middot; ${esc(a.id)}</span>
          <a href="#common" class="bc-link">Open full proof &rarr;</a>
        </div>
        <div class="pipe-grid">
          <div class="pipe-box">
            <small class="pipe-step">1 &middot; Raw Input</small>
            <div class="pipe-kv">
              <span>Miss distance</span><b>${a.miss?esc(a.miss)+' m':'N/A'}</b>
              <span>Uncertainty</span><b>${a.sigma?'±'+esc(a.sigma)+' m':'N/A'}</b>
              <span>Pc (odds)</span><b>${a.pc?esc(a.pc):'N/A'}</b>
              <span>Fuel left</span><b style="color:${fCol}">${fuelPct!=null?fuelPct+'%':'N/A'}</b>
              <span>Fresh radar</span><b data-cd="next">${fmtCd(a.next)}</b>
              <span>Burn deadline</span><b data-cd="deadline">${fmtCd(a.deadline)}</b>
            </div>
          </div>
          <div class="pipe-arrow" aria-hidden="true">&rarr;</div>
          <div class="pipe-box">
            <small class="pipe-step">2 &middot; Decision Logic</small>
            <ul class="pipe-list">
              ${d.steps.map(s=>`<li><span class="dot ${s.status}"></span><span><b>${esc(s.label.replace(/^\d+\.\s*/,''))}:</b> ${esc(s.value)}</span></li>`).join('')}
            </ul>
          </div>
          <div class="pipe-arrow" aria-hidden="true">&rarr;</div>
          <div class="pipe-box">
            <small class="pipe-step">3 &middot; Final Recommendation</small>
            <div class="rec ${d.cls}" style="margin:6px 0 8px;font-size:13.5px;padding:9px 12px">${d.rec}</div>
            <div class="pipe-opts">
              <span class="${d.rec==='MONITOR ONLY'?'on ok':''}">Monitor Only</span>
              <span class="${d.rec==='PREP & WAIT FOR FRESH RADAR'?'on am':''}">Prep &amp; Wait</span>
              <span class="${d.rec==='IMMEDIATE AVOIDANCE BURN'?'on red':''}">Avoidance Burn</span>
            </div>
            <small style="display:block;margin-top:8px">${d.checks.length} next checks listed below &darr;</small>
          </div>
        </div>
      </section>

      <section class="bento-3">
        <div class="bcard">
          <div class="bc-head"><span>Conjunction Scan</span><b class="${ov?'red':'ok'}">${ov?'Overlap':'Clear'}</b></div>
          <div class="scan-split">
            ${conjunctionRadar(a)}
            <div class="scan-side">
              ${riskArc(d)}
              <div class="rec ${d.cls}" style="margin:0;font-size:12px;padding:8px 10px"><small>Action</small>${d.rec}</div>
            </div>
          </div>
        </div>

        <div class="bcard">
          <div class="bc-head"><span>Mission Timeline</span><a href="#common" class="bc-link">View logic &rarr;</a></div>
          <div class="vtl">
            ${tlItems.map(x=>`<div class="vtl-item ${x.cls}"><span class="vtl-dot"></span><div class="vtl-txt"><b>${x.title}</b><small>${x.sub}</small></div><span class="vtl-time">${x.time}</span></div>`).join('')}
          </div>
        </div>

        <div class="bcard">
          <div class="bc-head"><span>Quick Tools</span><a href="#analysis" class="bc-link">Open &rarr;</a></div>
          <div class="qgrid">
            <a href="#common" class="qtile">
              <span class="qt-ico"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3l7.5 3.2v5.4c0 4.5-3.1 8.1-7.5 9.4-4.4-1.3-7.5-4.9-7.5-9.4V6.2L12 3z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8.8 12.2l2.2 2.2 4.4-4.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
              <span>CDM-884<br>Logic</span>
            </a>
            <a href="#analysis" class="qtile">
              <span class="qt-ico"><svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.5"/><path d="M6.5 14.5l3.2-3.6 3.1 2.5 4.7-5.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17.5" cy="8" r="1.6" fill="currentColor"/></svg></span>
              <span>Analyze<br>Alert</span>
            </a>
            <a href="#simulation" class="qtile">
              <span class="qt-ico"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="5" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-28 12 12)" stroke="currentColor" stroke-width="1.5"/><circle cx="19.5" cy="8.2" r="1.8" fill="currentColor"/></svg></span>
              <span>Orbit<br>Simulator</span>
            </a>
            <a href="#history" class="qtile">
              <span class="qt-ico"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.5"/><path d="M12 7.2V12l3.4 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg></span>
              <span>Alert<br>History</span>
            </a>
          </div>
        </div>
      </section>

      <section class="p" style="margin-top:14px">
        <div class="bc-head" style="margin-bottom:10px"><span>Decision Logic Path (5 Checks)</span><b class="${d.cls}">${d.rec}</b></div>
        ${flowSteps(d)}
        <div class="two" style="margin-top:10px">
          <div>${pcScale(a,db.cfg)}</div>
          <div>${uncGauge(a)}</div>
        </div>
      </section>

      <section class="two" style="margin-top:14px">
        <div class="p">
          <h2>Why This Recommendation</h2>
          ${list(d.why)}
          <h3>Data Warnings</h3>
          ${list(d.warn)}
          <h3>Maneuver Feasibility</h3>
          <p>${esc(d.feas)}</p>
        </div>

        <div class="p">
          <h2>Next Checks (Interactive)</h2>
          ${checkList(d.checks)}
          <h3>Scheduled Mission Impact</h3>
          <p>${a.missionTask?esc(a.missionTask):'No scheduled mission task recorded.'}</p>
          <h3>What Could Change This</h3>
          <p>${esc(d.change)}</p>
        </div>
      </section>

      <section class="ed-cta-banner">
        <div>
          <b>Monitor. Verify. Protect.</b>
          <small>Meghna-Sat 1 decision-support workspace &middot; every command requires human approval.</small>
        </div>
        <a href="#common"><button type="button" class="primary">Open Full Logic &rarr;</button></a>
      </section>
    `;

    $('#cam').onclick=()=>{rot=3.14;tilt=.34;zoom=1;globe()};
    $('#cpBrief').onclick=()=>window.copyBriefing?.($('#cpBrief'));
    $('#snd').onclick=()=>{
      if(beeper){stop();$('#snd').textContent='Sound';return}
      if(num(cur().miss)==null)return;
      audio=audio||new AudioContext();audio.resume();beep();
      $('#snd').textContent='Mute';
    };
    globe();
  },
  click(b){
    if(b.id!=='quickSp')return;
    const sp=starterPack(),i=db.alerts.findIndex(x=>x.id==='CDM-2026-884');
    if(i>=0){db.alerts[i]=sp;db.active=i}else{db.alerts.unshift(sp);db.active=0}
    save();render();
  }
};
