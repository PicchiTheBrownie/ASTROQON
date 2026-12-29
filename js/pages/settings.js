PAGE.settings={
  title:'Settings',
  show(){
    app.innerHTML=`
      <div class="page-head">
        <div>
          <h1>Settings</h1>
          <p>Adjust decision thresholds, restore sample data, and review assumptions.</p>
        </div>
      </div>
      <div class="two">
        <form class="p" id="c">
          <h2>Decision Thresholds</h2>
          <p><small>Action Pc 1e-4 follows NASA&rsquo;s 1-in-10,000 guideline. Other values are editable team assumptions.</small></p>
          <div class="form">
            ${[['hi','Action Pc threshold'],['lo','Monitor Pc threshold'],['stale','Radar stale after (hours)'],['lead','Upload lead margin (min)']].map(([k,n])=>`<label>${n}<input name="${k}" type="number" step="any" min="0" required value="${db.cfg[k]}"></label>`).join('')}
          </div>
          <p id="msg"></p>
          <div class="preset-row">
            <button type="submit" class="primary">Save thresholds</button>
            <button type="button" id="resetDemo">Reset sample data</button>
          </div>
        </form>
        <section class="p">
          <h2>Assumptions &amp; Disclosure</h2>
          <div class="tab3d-box">
            <canvas id="tab3dSettings"></canvas>
            <div class="tab3d-cap">
              <span><b>3D Risk Zones</b> &middot; Monitor / Wait / Burn spheres</span>
              <small>Thresholds: ${esc(db.cfg.lo)} &ndash; ${esc(db.cfg.hi)}</small>
            </div>
          </div>
          <ul>
            <li><b>Pc is entered, never calculated</b> from miss distance alone.</li>
            <li>No live radar feed, orbit propagation, or Delta-v maneuver design.</li>
            <li>3D orbital geometry is illustrative only.</li>
            <li>All times are UTC; data is stored locally in your browser.</li>
            <li><b>AI Disclosure:</b> Prototype built with Claude (Anthropic) and refined with AI coding assistance. Optional live chat uses <b>Gemini API</b> via Vercel serverless function (<code>/api/assistant</code>) with automatic local rule-based fallback.</li>
          </ul>
        </section>
      </div>
    `;
    window.TAB3D?.mountThresholds($('#tab3dSettings'));
  },
  click(b){
    if(b.id!=='resetDemo')return;
    db=sampleData();save();render();
    $('#msg').className='ok';
    $('#msg').textContent='Sample data restored.';
  },
  submit(e){
    const c=Object.fromEntries(Object.entries(read(e.target)).map(([k,v])=>[k,+v]));
    if(!(c.lo<c.hi&&c.hi<=1)){
      $('#msg').className='red';
      $('#msg').textContent='Monitor threshold must be below action threshold, both at most 1.';
      return;
    }
    db.cfg=c;save();
    $('#msg').className='ok';
    $('#msg').textContent='Thresholds saved.';
  }
};
