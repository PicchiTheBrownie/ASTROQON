PAGE.simulation={
  title:'Simulator',
  show(a){
    sim=sim||{...starterPack(),...a,miss:a.miss||'420',pc:a.pc||'0.00085',sigma:a.sigma||'650',fuelPct:a.fuelPct||'18',quality:a.pc?a.quality:'degraded'};
    app.innerHTML=`
      <div class="page-head">
        <div>
          <h1>Simulation Lab</h1>
          <p>Test "what-if" scenarios safely. Changes here never overwrite your saved alerts.</p>
        </div>
        <button type="button" id="rs">Reset</button>
      </div>

      <div class="sim">Practice mode — slide <b>Pc</b> or <b>Miss distance</b>, or click a preset below to watch the recommendation switch.</div>

      <div class="preset-row" style="margin-bottom:14px">
        <button type="button" class="primary" data-pre="sp">Starter Pack CDM-2026-884</button>
        <button type="button" data-pre="mon">Monitor Only</button>
        <button type="button" data-pre="burn">Immediate Burn</button>
        <button type="button" data-pre="late">Deadline Passed</button>
      </div>

      <div class="two">
        <form class="p" id="s">
          <h2>Quick Controls</h2>
          <label style="margin-bottom:12px">Collision probability (Pc) slider
            <input type="range" id="pr" min="-8" max="-2" step="0.1" value="${Math.log10(+sim.pc||1e-8)}">
          </label>
          <label style="margin-bottom:16px">Miss distance slider (m)
            <input type="range" id="mr" min="0" max="5000" value="${esc(sim.miss)}">
          </label>
          <h2>All Parameters</h2>
          ${form(sim)}
        </form>
        <section class="p" id="out"></section>
      </div>
    `;
    this.out();
  },
  out(){
    const er=validate(sim);
    $('#out').innerHTML=er.length
      ?`<p class="red">${esc(er.join(' '))}</p>`
      :`<h2>Simulated Output</h2>${pcScale(sim,db.cfg)}${uncGauge(sim)}${full(decide(sim,db.cfg,Date.now()),'SIMULATED: ')}`;
  },
  input(t){
    const f=$('#s');
    if(t.id==='pr')f.elements.pc.value=(10**t.value).toExponential(2);
    if(t.id==='mr')f.elements.miss.value=t.value;
    sim=read(f);this.out();
  },
  click(b){
    if(b.id==='rs'){sim=null;render();return}
    const p=b.dataset.pre;if(!p)return;
    const sp=starterPack();
    if(p==='sp')sim=sp;
    if(p==='mon')sim={...sp,miss:'2200',sigma:'150',pc:'0.0000005',quality:'good',last:relUtc(-0.2),next:''};
    if(p==='burn')sim={...sp,miss:'420',sigma:'150',pc:'0.00085',quality:'good',last:relUtc(-0.2),next:'',fuel:'5',need:'1'};
    if(p==='late')sim={...sp,deadline:relUtc(-1),next:relUtc(1)};
    render();
  }
};
