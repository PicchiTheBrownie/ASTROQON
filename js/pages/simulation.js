PAGE.simulation={
  title:'Simulator',
  preset:'sp',
  show(a){
    if(!sim){this.preset='sp'}
    sim=sim||{...starterPack(),...a,miss:a.miss||'420',pc:a.pc||'0.00085',sigma:a.sigma||'650',fuelPct:a.fuelPct||'18',alt:a.alt||'540',quality:a.pc?a.quality:'degraded'};
    const playing=window.SIM3D?SIM3D.isPlaying():true;
    const burnOn=window.SIM3D?SIM3D.isBurnPreview():false;
    const p=this.preset;
    app.innerHTML=`
      <div class="page-head">
        <div>
          <h1>3D Mission Simulator</h1>
          <p>Drag Earth to orbit, slide parameters below, and watch Meghna-Sat 1 respond live in 3D.</p>
        </div>
        <button type="button" id="rs">Reset</button>
      </div>

      <div class="preset-row" style="margin-bottom:14px">
        <button type="button" class="${p==='sp'?'primary':''}" data-pre="sp">Starter Pack CDM-2026-884</button>
        <button type="button" class="${p==='mon'?'primary':''}" data-pre="mon">Monitor Only</button>
        <button type="button" class="${p==='burn'?'primary':''}" data-pre="burn">Immediate Burn</button>
        <button type="button" class="${p==='late'?'primary':''}" data-pre="late">Deadline Passed</button>
      </div>

      <section class="sim3d-card">
        <div class="sim3d-hud-top">
          <div class="sim3d-status" id="sim3dBadge"></div>
          <div class="sim3d-cams">
            <button type="button" data-cam="global" class="on">Global</button>
            <button type="button" data-cam="closeup">Close-Up</button>
            <button type="button" data-cam="polar">Polar</button>
            <button type="button" data-cam="bd">Bangladesh</button>
            <button type="button" id="simBurnBtn" class="sim-burn-btn ${burnOn?'on':''}">Preview Burn Δv</button>
          </div>
        </div>

        <div class="sim3d-stage">
          <canvas id="simGl"></canvas>
        </div>

        <div class="sim3d-hud-bot">
          <div class="sim3d-play">
            <button type="button" id="simPlayBtn" class="primary">${playing?'Pause':'Play'}</button>
            <select id="simSpd" aria-label="Simulation speed">
              <option value="1">1&times;</option>
              <option value="2">2&times;</option>
              <option value="5">5&times;</option>
            </select>
          </div>
          <div class="sim3d-scrub">
            <span id="simTcaRead" class="sim3d-tca">T−3.0 h</span>
            <input type="range" id="simScrub" min="-3.14" max="3.14" step="0.01" value="-0.35" aria-label="Time to closest approach">
          </div>
          <div class="sim3d-note">Illustrative 3D trajectory &middot; Pc is read from CDM</div>
        </div>
      </section>

      <div class="two" style="margin-top:14px">
        <form class="p" id="s">
          <h2>Live 3D Controls</h2>
          <label style="margin-bottom:12px">Collision probability (Pc) <b id="lblPc"></b>
            <input type="range" id="pr" min="-8" max="-2" step="0.05" value="${Math.log10(+sim.pc||1e-8)}">
          </label>
          <label style="margin-bottom:12px">Miss distance (m) <b id="lblMiss"></b>
            <input type="range" id="mr" min="0" max="5000" step="10" value="${esc(sim.miss)}">
          </label>
          <label style="margin-bottom:12px">Uncertainty bubble (±m) <b id="lblSig"></b>
            <input type="range" id="sr" min="50" max="2000" step="10" value="${esc(sim.sigma||'650')}">
          </label>
          <label style="margin-bottom:16px">Orbit altitude (km) <b id="lblAlt"></b>
            <input type="range" id="ar" min="250" max="2500" step="10" value="${esc(sim.alt||'540')}">
          </label>
          <h2>All Parameters</h2>
          ${form(sim)}
        </form>
        <section class="p" id="out"></section>
      </div>
    `;
    this.out();
  },
  syncLabels(){
    const pc=$('#lblPc'),m=$('#lblMiss'),s=$('#lblSig'),al=$('#lblAlt');
    if(pc)pc.textContent=sim.pc||'—';
    if(m)m.textContent=(sim.miss||'0')+' m';
    if(s)s.textContent='±'+(sim.sigma||'650')+' m';
    if(al)al.textContent=(sim.alt||'540')+' km';
  },
  out(){
    this.syncLabels();
    const er=validate(sim);
    if(er.length){
      $('#out').innerHTML=`<p class="red">${esc(er.join(' '))}</p>`;
      return;
    }
    const d=decide(sim,db.cfg,Date.now());
    const overlap=num(sim.miss)!=null&&num(sim.sigma)!=null&&num(sim.miss)<=num(sim.sigma);
    const badge=$('#sim3dBadge');
    if(badge){
      badge.innerHTML=`<span class="dot ${d.cls}"></span><b>${d.rec}</b><span class="sim3d-ov ${overlap?'ov':'cl'}">${overlap?'Bubble Overlap':'Clear'}</span>`;
    }
    $('#out').innerHTML=`<h2>Simulated Output</h2>${pcScale(sim,db.cfg)}${uncGauge(sim)}${full(d,'SIMULATED: ')}`;
    const cv=$('#simGl');
    if(cv&&window.SIM3D){
      SIM3D.mount(cv,{...sim,cls:d.cls});
    }
  },
  input(t){
    if(t.id==='simScrub'){
      window.SIM3D?.setPlaying(false);
      const pb=$('#simPlayBtn');if(pb)pb.textContent='Play';
      window.SIM3D?.setPhase(t.value);
      return;
    }
    if(t.id==='simSpd'){
      window.SIM3D?.setSpeed(t.value);
      return;
    }
    const f=$('#s');if(!f)return;
    if(t.id==='pr')f.elements.pc.value=(10**t.value).toExponential(2);
    if(t.id==='mr')f.elements.miss.value=t.value;
    if(t.id==='sr')f.elements.sigma.value=t.value;
    if(t.id==='ar')f.elements.alt.value=t.value;
    this.preset=null;
    document.querySelectorAll('[data-pre]').forEach(x=>x.classList.remove('primary'));
    sim=read(f);this.out();
  },
  click(b){
    if(b.id==='rs'){sim=null;this.preset='sp';window.SIM3D?.destroy();render();return}
    if(b.id==='simPlayBtn'){
      const on=window.SIM3D?.setPlaying(!SIM3D.isPlaying());
      b.textContent=on?'Pause':'Play';
      return;
    }
    if(b.id==='simBurnBtn'){
      const on=window.SIM3D?.toggleBurn();
      b.classList.toggle('on',!!on);
      return;
    }
    if(b.dataset.cam){
      document.querySelectorAll('[data-cam]').forEach(x=>x.classList.toggle('on',x===b));
      window.SIM3D?.setCamera(b.dataset.cam);
      return;
    }
    const p=b.dataset.pre;if(!p)return;
    this.preset=p;
    const sp=starterPack();
    if(p==='sp')sim=sp;
    if(p==='mon')sim={...sp,miss:'2200',sigma:'150',pc:'0.0000005',quality:'good',last:relUtc(-0.2),next:''};
    if(p==='burn')sim={...sp,miss:'420',sigma:'150',pc:'0.00085',quality:'good',last:relUtc(-0.2),next:'',fuel:'5',need:'1'};
    if(p==='late')sim={...sp,deadline:relUtc(-1),next:relUtc(1)};
    render();
  }
};
