const app=$('#app');
const page=()=>PAGE[location.hash.slice(1)]?location.hash.slice(1):'overview';

const NAV_ITEMS=[
  ['overview','Overview','Home','<circle cx="12" cy="12" r="6" fill="currentColor" fill-opacity=".22"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-26 12 12)" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="6" stroke="currentColor" stroke-width="1.5"/><circle cx="19.5" cy="8.2" r="1.7" fill="currentColor"/>'],
  ['common','CDM-2026-884','CDM-884','<path d="M12 3l7.5 3.2v5.4c0 4.5-3.1 8.1-7.5 9.4-4.4-1.3-7.5-4.9-7.5-9.4V6.2L12 3z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8.8 12.2l2.2 2.2 4.4-4.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['analysis','Analyze Alert','Analyze','<rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.4"/><path d="M6.5 14.5l3.2-3.6 3.1 2.5 4.7-5.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17.5" cy="8" r="1.6" fill="currentColor"/>'],
  ['simulation','Simulator','Sim','<path d="M4 8h16M4 16h16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="9.5" cy="8" r="3" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="1.5"/><circle cx="14.5" cy="16" r="3" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="1.5"/>'],
  ['history','History','History','<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.5"/><path d="M12 7v5l3.5 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['settings','Settings','Settings','<path d="M12 3l2.2 1.8 2.8-.2 1.2 2.6 2.5 1.4-.4 2.8 1.2 2.6-2 2-.2 2.8-2.8.4-1.8 2.2-2.7-.8-2.7.8-1.8-2.2-2.8-.4-.2-2.8-2-2 1.2-2.6-.4-2.8 2.5-1.4L7 4.6l2.8.2L12 3z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5"/>'],
  ['about','About Us','About','<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.5"/><path d="M12 10.5v5.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/>']
];

function updateLiveBars(){
  const a=cur(),d=decide(a,db.cfg,Date.now());
  const fuelPct=num(a.fuelPct)!=null?Math.max(0,Math.min(100,num(a.fuelPct))):num(a.full)>0&&num(a.fuel)!=null?Math.round((num(a.fuel)/num(a.full))*100):null;
  const fCol=fuelPct==null?'var(--muted)':fuelPct<=20?'var(--red)':fuelPct<=45?'var(--am)':'var(--ok)';

  const ts=$('#topStatus');
  if(ts){
    ts.innerHTML=`<span class="dot ${d.cls}"></span><span>${esc(d.risk)} Risk</span>`;
  }

  const strip=$('#top');
  if(strip){
    strip.innerHTML=`
      <span class="st-item">Fresh radar <b data-cd="next">${fmtCd(a.next)}</b></span>
      <span class="st-sep"></span>
      <span class="st-item">Burn deadline <b data-cd="deadline">${fmtCd(a.deadline)}</b></span>
      <span class="st-sep"></span>
      <span class="st-item">Fuel <b style="color:${fCol}">${fuelPct!=null?fuelPct+'%':'N/A'}</b></span>
      <span class="st-sep"></span>
      <span class="st-rec ${d.cls}">${d.rec}</span>
    `;
  }
}

function render(){
  window.TAB3D?.destroy();
  const p=page(),a=cur(),d=decide(a,db.cfg,Date.now());
  if(p!=='simulation')window.SIM3D?.destroy();
  app.dataset.page=p;
  const tabs=NAV_ITEMS.filter(([k])=>PAGE[k]);
  const sn=$('#sideNav');
  if(sn){
    sn.innerHTML=tabs.map(([k,label,short,icon])=>`<a href="#${k}" class="${k===p?'on':''}"><span class="nav-ico"><svg viewBox="0 0 24 24" fill="none">${icon}</svg></span><span class="nav-lbl-d">${label}</span><span class="nav-lbl-m">${short}</span></a>`).join('');
  }
  updateLiveBars();
  PAGE[p].show(a,d);
}

app.onsubmit=e=>{e.preventDefault();PAGE[page()].submit?.(e)};
app.onchange=e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.chk){
    let st={};try{st=JSON.parse(localStorage.getItem('astroqon-checks')||'{}')}catch(err){}
    st[t.dataset.chk]=t.checked;
    try{localStorage.setItem('astroqon-checks',JSON.stringify(st))}catch(err){}
  }
};
app.oninput=e=>PAGE[page()].input?.(e.target);
app.onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.z){zoom=Math.max(.6,Math.min(1.8,zoom*b.dataset.z));globe();return}
  if(b.dataset.play!=null){playing=!playing;const t=b.querySelector('.play-lbl');if(t)t.textContent=playing?'Pause orbit':'Play orbit';else b.textContent=playing?'Pause':'Play';return}
  PAGE[page()].click?.(b);
};

onhashchange=()=>{window.scrollTo(0,0);render()};
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a)return;
  const target=a.getAttribute('href').slice(1);
  if(target===page())window.scrollTo(0,0);
});
let _lastW=window.innerWidth;
onresize=()=>{if(window.innerWidth!==_lastW){_lastW=window.innerWidth;globe()}};

setInterval(()=>{
  $('#clock').textContent=new Date().toISOString().slice(11,19)+' UTC';
  const a=cur();
  document.querySelectorAll('[data-cd]').forEach(el=>{
    el.textContent=fmtCd(a[el.dataset.cd]);
  });
},1000);

setInterval(()=>{
  if(playing&&!drag&&$('#gl')){T=(T+.008*speed)%(2*Math.PI);globe()}
},50);

setInterval(()=>{
  if(page()==='overview'&&!drag)render();
},60000);

$('#clock').textContent=new Date().toISOString().slice(11,19)+' UTC';
const cmdBtn=$('#cmdBtn');if(cmdBtn)cmdBtn.onclick=()=>window.openCmd?.();
render();
