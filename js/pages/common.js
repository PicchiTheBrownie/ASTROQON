PAGE.common={
  title:'CDM-2026-884',
  show(){
    const a=db.alerts.find(x=>x.id==='CDM-2026-884')||BASE;
    const c=db.cfg,now=Date.now(),d=decide(a,c,now);
    const rows=(t,r)=>`<div class="scroll"><table><tr>${t.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(l=>`<tr>${l.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
    const v=(x,u='')=>x===''||x==null?'<span class="am">Missing</span>':esc(x)+u;
    const fuelDisp=a.fuelPct!==''&&a.fuelPct!=null?esc(a.fuelPct)+'%'+(a.fuel?' ('+esc(a.fuel)+' kg)':''):v(a.fuel,' kg');

    app.innerHTML=`
      <div class="page-head">
        <div>
          <h1>Common Case: CDM-2026-884</h1>
          <p>Input &rarr; Decision Logic &rarr; Final Recommendation &amp; Next Checks for Meghna-Sat 1.</p>
        </div>
        <div class="preset-row" style="margin:0">
          <button type="button" id="loadSp" class="primary">Reset to Starter Pack</button>
          <button type="button" id="whatLow">Test: Fresh radar Pc 5e-7</button>
          <button type="button" id="whatHigh">Test: Fresh radar Pc 8.5e-4</button>
        </div>
      </div>

      <div class="stack">
        <section class="p">
          <h2><span class="step-tag">STEP 1 OF 3</span>Input Data</h2>
          ${missionTimeline(a)}
          ${rows(['Parameter','Value'],[
            ['Protected satellite','Meghna-Sat 1 ('+(a.alt?esc(a.alt)+' km':'540 km')+' LEO)'],
            ['Intruder object',v(a.intruder)],
            ['Time to closest approach (TCA)',a.tca?when(a.tca)+' ('+left(a.tca)+')':'<span class="am">Missing</span>'],
            ['Miss distance',v(a.miss,' m')],
            ['Position uncertainty',v(a.sigma,' m (±)')],
            ['Collision probability (Pc)',a.pc?esc(a.pc)+(d.odds?' &middot; '+d.odds:''):'<span class="am">Missing</span>'],
            ['Remaining fuel',fuelDisp],
            ['Next fresh radar update',a.next?when(a.next)+' ('+left(a.next)+')':'<span class="am">None scheduled</span>'],
            ['Burn upload deadline',a.deadline?when(a.deadline)+' ('+left(a.deadline)+')':'<span class="am">Missing</span>'],
            ['Scheduled mission task',v(a.missionTask)]
          ])}
        </section>

        <section class="p">
          <h2><span class="step-tag">STEP 2 OF 3</span>Decision Logic</h2>
          <div class="tab3d-box tall">
            <canvas id="tab3dCommon"></canvas>
            <div class="tab3d-cap">
              <span><b>3D Encounter View</b> &middot; Miss ${esc(a.miss||'—')} m vs &plusmn;${esc(a.sigma||'—')} m bubble</span>
              <small>Illustrative crossing geometry</small>
            </div>
          </div>
          <div class="visual-row">
            ${conjunctionRadar(a)}
            <div class="visual-stack">
              ${pcScale(a,c)}
              ${uncGauge(a)}
            </div>
          </div>
          ${flowSteps(d)}
          <small>Action threshold 1e-4 follows NASA&rsquo;s 1-in-10,000 guideline. Monitor threshold 1e-6, 6 h stale age, and 60 min lead margin are editable team assumptions in Settings.</small>
        </section>

        <section class="p">
          <h2><span class="step-tag">STEP 3 OF 3</span>Final Recommendation &amp; Next Checks</h2>
          ${actionStrip(d)}
          <h3>Why</h3>${list(d.why)}
          <h3>Data Warnings</h3>${list(d.warn)}
          <h3>Next Checks (Tick off during shift)</h3>${checkList(d.checks)}
        </section>
      </div>
    `;
    window.TAB3D?.mountConjunction($('#tab3dCommon'),a,d);
  },
  click(b){
    const save884=sp=>{
      const i=db.alerts.findIndex(x=>x.id==='CDM-2026-884');
      if(i>=0){db.alerts[i]=sp;db.active=i}else{db.alerts.unshift(sp);db.active=0}
      save();render();
    };
    if(b.id==='loadSp')save884(starterPack());
    if(b.id==='whatLow')save884({...starterPack(),miss:'1800',sigma:'180',pc:'0.0000005',quality:'good',last:relUtc(-0.2),next:'',notes:'Fresh radar lowered Pc below 1e-6.'});
    if(b.id==='whatHigh')save884({...starterPack(),sigma:'180',pc:'0.00085',quality:'good',last:relUtc(-0.2),next:'',notes:'Fresh radar confirmed high Pc with good tracking.'});
  }
};
