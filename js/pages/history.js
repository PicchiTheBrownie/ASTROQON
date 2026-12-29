PAGE.history={
  title:'History',
  show(){
    app.innerHTML=`
      <div class="page-head">
        <div>
          <h1>Alert History</h1>
          <p>Review logged alerts, search past decisions, and update shift notes.</p>
        </div>
      </div>
      <section class="p">
        <div class="tab3d-box">
          <canvas id="tab3dHistory"></canvas>
          <div class="tab3d-cap">
            <span><b>3D Alert Constellation</b> &middot; ${db.history.length} logged events</span>
            <small>Green: Monitor &middot; Amber: Wait &middot; Red: Burn</small>
          </div>
        </div>
        <label style="max-width:420px;margin-bottom:12px">Search by alert ID, recommendation, or note
          <input id="q" placeholder="e.g. CDM-2026-884 or MONITOR">
        </label>
        <div id="h"></div>
      </section>
    `;
    this.list('');
    window.TAB3D?.mountConstellation($('#tab3dHistory'),db.history);
  },
  list(q){
    const r=db.history.map((h,i)=>[h,i]).filter(([h])=>(h.input.id+' '+h.rec+' '+(h.note||'')).toLowerCase().includes(q.toLowerCase()));
    $('#h').innerHTML=r.length
      ?r.map(([h,i])=>`<details><summary>${esc(h.input.id)} &mdash; ${esc(h.rec)} <small>(${esc(h.at.slice(0,16).replace('T',' '))} UTC)</small></summary>${list(FIELDS.slice(1,-1).map(([k,n])=>n+': '+(h.input[k]||'—')))}${list(h.why)}<label>Operator note<textarea data-note="${i}" rows="2">${esc(h.note)}</textarea></label><button type="button" class="danger" data-hdel="${i}" style="margin-top:8px">Delete record</button></details>`).join('')
      :'<p><small>No matching records.</small></p>';
  },
  input(t){
    if(t.id==='q')this.list(t.value);
    if(t.dataset.note!=null){db.history[t.dataset.note].note=t.value;save()}
  },
  click(b){
    if(b.dataset.hdel==null)return;
    if(b.textContent!=='Confirm delete'){b.textContent='Confirm delete';return}
    db.history.splice(+b.dataset.hdel,1);save();this.list($('#q').value);
    window.TAB3D?.mountConstellation($('#tab3dHistory'),db.history);
  }
};
