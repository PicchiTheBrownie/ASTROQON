PAGE.analysis={
  title:'Analyze Alert',
  show(a,d){
    const tabs=db.alerts.map((x,i)=>`<button type="button" class="alert-chip ${i===db.active?'on':''}" data-pick="${i}">${esc(x.id)}</button>`).join('');
    app.innerHTML=`
      <div class="page-head">
        <div>
          <h1>Analyze Alert</h1>
          <p>Switch alerts, edit orbital numbers, and see the live recommendation update instantly.</p>
        </div>
        <button type="button" id="newAlert">+ New Alert</button>
      </div>

      <div class="alert-tabs">${tabs}${db.alerts.length>1?`<button type="button" class="danger" id="delAlert" style="margin-left:auto">Delete active</button>`:''}</div>

      <div class="two">
        <form class="p" id="f">
          <h2>Alert Inputs</h2>
          ${form(a)}
          <p id="err" class="red" role="alert"></p>
          <div class="preset-row">
            <button type="submit" class="primary">Save &amp; Analyze</button>
            <button type="button" id="log">Record to History</button>
          </div>
        </form>
        <section class="p">
          <h2>Live Output</h2>
          <div class="tab3d-box">
            <canvas id="tab3dAnalysis"></canvas>
            <div class="tab3d-cap">
              <span><b>3D Spacecraft &amp; Fuel Ring</b> &middot; ${esc(a.id)}</span>
              <small>Color reflects fuel &amp; risk status</small>
            </div>
          </div>
          ${pcScale(a,db.cfg)}
          ${uncGauge(a)}
          ${full(d)}
        </section>
      </div>
    `;
    window.TAB3D?.mountSpacecraft($('#tab3dAnalysis'),a,d);
  },
  check(){
    const a=read($('#f')),er=validate(a);
    if(!a.id.trim())er.push('Alert ID is required.');
    $('#err').textContent=er.join(' ');
    return er.length?null:a;
  },
  submit(){
    const a=this.check();
    if(a){db.alerts[db.active]=a;save();render()}
  },
  click(b){
    if(b.dataset.pick!=null){db.active=+b.dataset.pick;save();render();return}
    if(b.id==='newAlert'){
      db.alerts.push({...BASE,id:'ALERT-'+Date.now().toString().slice(-4),sigma:'650'});
      db.active=db.alerts.length-1;save();render();return;
    }
    if(b.id==='delAlert'){
      if(b.textContent!=='Confirm delete'){b.textContent='Confirm delete';return}
      db.alerts.splice(db.active,1);db.active=0;save();render();return;
    }
    if(b.id==='log'){
      const a=this.check();if(!a)return;
      const d=decide(a,db.cfg,Date.now());
      db.alerts[db.active]=a;
      db.history.unshift({at:new Date().toISOString(),input:a,rec:d.rec,why:d.why,note:a.notes||''});
      save();render();
      $('#err').className='ok';
      $('#err').textContent='Recorded to History.';
    }
  }
};
