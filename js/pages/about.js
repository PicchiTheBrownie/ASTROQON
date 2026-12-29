const REVIEWS_KEY = 'astroqon-reviews';

const TEAM_NAME = 'মহাজাগতিক 18';
const MENTOR = {
  label: 'Mentor, Team 18 · Lead Designer & Developer',
  name: 'SAMIUL ALIM SYIUM'
};

// 36 team members (ordered from last to first, all caps)
const TEAM_MEMBERS = [
  'YEASHNA ZAMAN NEHA',
  'ZARIF',
  'TAZRIYAN TAYEEBA ATIA',
  'TAMANNA AKTER',
  'SNEHA TASNIM',
  'SHAHAD AHMED',
  'SHADIA ISLAM',
  'SAIMA BINTE RASHID',
  'S.M. AHBAR SHALEHEEN',
  'REZOWANA RAHMAN',
  'PROKITY DEY',
  'NAIYARA ISLAM RUP',
  'MUBASSIRA RAWNAK NIDHI',
  'MOTAMMIM HASAN RAAD',
  'MONTASIR RIDOM',
  'MOHONA MAHAZABI',
  'MD.REZWANUL HOQUE',
  'MD. TASFIZZAMAN',
  'MD. SIJAN',
  'MD. AJMAINE JILHAZ JILY',
  'MD JARIF HASNINE',
  'MD FARDIN AHMED',
  'MAHFUZUR RAHMAN MAHIN',
  'IPSITA FARIHA',
  'IBRAHIM HOSSAIN SIAM',
  'HUMAIRA SIDDIQUE RODOSHY',
  'FARJANA ISLAM',
  'ASHRIFA ADHORA ANU',
  'ASHFAQUR RAHMAN PRINCE',
  'ASSADUZZAMAN',
  'ANTOR',
  'ALSABAH AKHTAR',
  'AFIF SHAHRIAR NAFI',
  'AFIF BILAL SIDDIQUE',
  'ABRAR JAHIN',
  'ABDULLAH MAHID'
];

function loadReviews(){
  try{
    const raw = localStorage.getItem(REVIEWS_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      if(Array.isArray(parsed)) return parsed;
    }
  }catch(e){}
  return [
    {
      name: 'Night-Shift Demo Reviewer',
      type: 'review',
      rating: 5,
      text: 'The 3D encounter view makes the ±650 m uncertainty overlap super easy to understand at a glance.',
      at: new Date().toISOString()
    },
    {
      name: 'Astronomy Club Peer',
      type: 'suggestion',
      rating: 4,
      text: 'Add real team member names and school details on this page before final submission!',
      at: new Date().toISOString()
    }
  ];
}

function saveReviews(list){
  try{ localStorage.setItem(REVIEWS_KEY, JSON.stringify(list)); }catch(e){}
}

PAGE.about = {
  title: 'About',
  filter: 'all',
  rating: 5,
  kind: 'review',
  show(){
    const reviews = loadReviews();
    const onlyRev = reviews.filter(r => r.type === 'review');
    const avg = onlyRev.length
      ? (onlyRev.reduce((s, r) => s + (Number(r.rating) || 0), 0) / onlyRev.length).toFixed(1)
      : '—';

    app.innerHTML = `
      <div class="page-head">
        <div>
          <h1>About ASTROQON</h1>
          <p>Who built this prototype, why it matters for Meghna-Sat 1, and where you can leave a review or suggestion.</p>
        </div>
        <a class="dh-ghost" style="display:inline-flex;align-items:center;padding:8px 14px;border-radius:999px" href="https://github.com/PicchiTheBrownie/ASTROQON" target="_blank" rel="noopener">GitHub Repo &rarr;</a>
      </div>

      <section class="p about-hero">
        <div class="about-mission">
          <span class="step-tag">3RD BSCF ASTRO CAMP-26</span>
          <h2>Track A · Secondary Group Working Prototype</h2>
          <p>ASTROQON turns raw close-approach numbers (miss distance, position uncertainty <code>±650 m</code>, collision probability <code>Pc</code>, fuel, radar timing, and burn deadline) into a clear, explainable action for night-shift operators monitoring <b>Meghna-Sat 1</b>.</p>
          <div class="about-pills">
            <span>HTML / CSS / JS</span>
            <span>Three.js 3D</span>
            <span>Gemini AI + Fallback</span>
            <span>12/12 Unit Tests</span>
          </div>
        </div>
        <div class="about-stats">
          <div class="as-box"><b>${reviews.length}</b><small>Feedback entries</small></div>
          <div class="as-box"><b>${avg}${avg !== '—' ? ' ★' : ''}</b><small>Average rating</small></div>
          <div class="as-box"><b>36</b><small>Team members</small></div>
          <div class="as-box"><b>540 km</b><small>Protected LEO</small></div>
        </div>
      </section>

      <section class="p team-section" style="margin-top:14px">
        <div class="team-header">
          <span class="team-eyebrow">MEET THE TEAM</span>
          <h2 class="team-name">${esc(TEAM_NAME)}</h2>
          <p>3rd BSCF National Astronomy Camp-26 &middot; Secondary Group (Track A)</p>
        </div>

        <div class="mentor-wrap">
          <div class="mentor-card">
            <div class="mentor-info">
              <b>${esc(MENTOR.name)}</b>
              <span class="mentor-badge">${esc(MENTOR.label)}</span>
            </div>
          </div>
        </div>

        <div class="roster-head">
          <span>টিম মেম্বারস <em class="roster-sub">&middot; গবেষণা, আইডিয়া ও সার্বিক সহযোগিতায়</em></span>
          <small>${TEAM_MEMBERS.length} Members</small>
        </div>

        <div class="member-grid">
          ${TEAM_MEMBERS.map((name, i) => `
            <div class="member-chip">
              <span class="m-num">${String(i + 1).padStart(2, '0')}</span>
              <span class="m-name">${esc(name)}</span>
            </div>
          `).join('')}
        </div>
      </section>

      <div class="two" style="margin-top:14px">
        <form class="p" id="revForm">
          <h2>Leave a Review or Suggestion</h2>
          <p><small>Share what you liked or what we should improve before the final showcase.</small></p>

          <div class="rev-kind">
            <button type="button" data-kind="review" class="${this.kind === 'review' ? 'on' : ''}">Review</button>
            <button type="button" data-kind="suggestion" class="${this.kind === 'suggestion' ? 'on' : ''}">Suggestion</button>
          </div>

          <div class="rev-stars" aria-label="Star rating">
            <span>Rating</span>
            <div class="star-row">
              ${[1,2,3,4,5].map(n => `<button type="button" class="star-btn ${n <= this.rating ? 'on' : ''}" data-star="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">&#9733;</button>`).join('')}
            </div>
          </div>

          <label style="margin-top:10px">Your name (optional)
            <input name="name" maxlength="60" placeholder="e.g. Rafi / Judge / Visitor">
          </label>
          <label style="margin-top:10px">Your review or suggestion
            <textarea name="text" rows="3" maxlength="500" required placeholder="Tell us what you think about ASTROQON, the 3D visuals, or features to add…"></textarea>
          </label>
          <p id="revMsg" style="margin:8px 0 6px"></p>
          <button type="submit" id="revSubmit" class="primary">Submit Feedback</button>
          <p style="margin-top:10px"><small>Sent directly to the team via email (FormSubmit) and saved in this browser for instant display.</small></p>
        </form>

        <section class="p">
          <div class="ab-head">
            <h2>Community Feedback</h2>
            <div class="rev-filters">
              <button type="button" data-rf="all" class="${this.filter === 'all' ? 'on' : ''}">All</button>
              <button type="button" data-rf="review" class="${this.filter === 'review' ? 'on' : ''}">Reviews</button>
              <button type="button" data-rf="suggestion" class="${this.filter === 'suggestion' ? 'on' : ''}">Suggestions</button>
            </div>
          </div>
          <div id="revList" class="rev-list"></div>
        </section>
      </div>
    `;
    this.renderList();
  },
  renderList(){
    const box = $('#revList');
    if(!box) return;
    const all = loadReviews();
    const list = this.filter === 'all' ? all : all.filter(r => r.type === this.filter);
    box.innerHTML = list.length
      ? list.map(r => {
          const idx = all.indexOf(r);
          const stars = '★'.repeat(Math.max(1, Math.min(5, Number(r.rating) || 5))) + '☆'.repeat(5 - Math.max(1, Math.min(5, Number(r.rating) || 5)));
          const date = (r.at || '').slice(0, 10);
          return `
            <article class="rev-item">
              <div class="rev-top">
                <div>
                  <b>${esc(r.name || 'Visitor')}</b>
                  <span class="rev-badge ${r.type === 'suggestion' ? 'sug' : 'rev'}">${r.type === 'suggestion' ? 'Suggestion' : 'Review'}</span>
                </div>
                <span class="rev-st">${stars}</span>
              </div>
              <p>${esc(r.text)}</p>
              <div class="rev-foot">
                <small>${esc(date)}</small>
                <button type="button" class="rev-del" data-rdel="${idx}">Remove</button>
              </div>
            </article>
          `;
        }).join('')
      : '<p><small>No entries in this filter yet. Be the first to share feedback!</small></p>';
  },
  async submit(e){
    const name = (e.target.elements.name.value || '').trim() || 'Visitor';
    const text = (e.target.elements.text.value || '').trim();
    const msg = $('#revMsg');
    const btn = $('#revSubmit');
    if(text.length < 3){
      if(msg){ msg.className = 'red'; msg.textContent = 'Please write at least 3 characters.'; }
      return;
    }

    const entry = { name, type: this.kind, rating: this.rating, text, at: new Date().toISOString() };
    if(btn){ btn.disabled = true; btn.textContent = 'Sending…'; }
    if(msg){ msg.className = ''; msg.textContent = 'Sending your feedback…'; }

    let emailed = false;
    try{
      const r = await fetch('https://formsubmit.co/ajax/samiula015@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          _subject: `ASTROQON ${entry.type === 'suggestion' ? 'Suggestion' : 'Review'} (${entry.rating}/5) — ${entry.name}`,
          _template: 'table',
          _captcha: 'false',
          Type: entry.type === 'suggestion' ? 'Suggestion' : 'Review',
          Rating: `${entry.rating} / 5 stars`,
          Name: entry.name,
          Message: entry.text,
          SubmittedAt: entry.at
        })
      });
      emailed = r.ok;
    }catch(err){
      emailed = false;
    }

    const list = loadReviews();
    list.unshift(entry);
    saveReviews(list);
    e.target.reset();
    this.show();
    const m2 = $('#revMsg');
    if(m2){
      m2.className = 'ok';
      m2.textContent = emailed
        ? 'Thank you! Your feedback has been sent directly to the team.'
        : 'Saved locally in this browser (email service unavailable right now).';
    }
  },
  click(b){
    if(b.dataset.kind){
      this.kind = b.dataset.kind;
      document.querySelectorAll('[data-kind]').forEach(x => x.classList.toggle('on', x === b));
      return;
    }
    if(b.dataset.star){
      this.rating = +b.dataset.star;
      document.querySelectorAll('[data-star]').forEach(x => x.classList.toggle('on', +x.dataset.star <= this.rating));
      return;
    }
    if(b.dataset.rf){
      this.filter = b.dataset.rf;
      document.querySelectorAll('[data-rf]').forEach(x => x.classList.toggle('on', x === b));
      this.renderList();
      return;
    }
    if(b.dataset.rdel != null){
      const list = loadReviews();
      list.splice(+b.dataset.rdel, 1);
      saveReviews(list);
      this.show();
    }
  }
};
