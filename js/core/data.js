const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KEY='orbitguard-v2';
const BASE={id:'CDM-2026-884',miss:'',pc:'',sigma:'650',quality:'unknown',last:'',next:'',deadline:'',fuel:'',need:'',notes:''};
const relUtc=h=>new Date(Date.now()+h*36e5).toISOString().slice(0,16);
const starterPack=()=>({id:'CDM-2026-884',intruder:'SL-16 DEB (~0.4 m, uncontrollable)',tca:relUtc(26),miss:'420',pc:'0.00085',sigma:'650',quality:'degraded',last:'',next:relUtc(5),deadline:relUtc(14),fuelPct:'18',fuel:'',need:'',full:'',vel:'7.5',alt:'540',lat:'22.3',lon:'90.4',missionTask:'Coastal flood-mapping pass over southern Bangladesh (in 18 h)',notes:'One avoidance burn reduces total mission life by ~2 months. Starter Pack common case.'});
const sampleData=()=>{
 const sp=starterPack();
 const safe={id:'DEMO-SAFE-101',intruder:'COSMOS 2251 DEB (~0.15 m)',tca:relUtc(32),miss:'2450',pc:'0.0000004',sigma:'180',quality:'good',last:relUtc(-0.8),next:relUtc(8),deadline:relUtc(20),fuelPct:'18',fuel:'4.5',need:'0.8',full:'25',vel:'7.4',alt:'540',lat:'23.8',lon:'90.4',missionTask:'Routine imaging over Dhaka',notes:'Sample low-risk alert: Pc below 1e-6 with fresh, good tracking.'};
 const burn={id:'DEMO-BURN-209',intruder:'FENGYUN 1C DEB (~0.6 m)',tca:relUtc(11),miss:'185',pc:'0.0019',sigma:'140',quality:'good',last:relUtc(-0.5),next:'',deadline:relUtc(4),fuelPct:'18',fuel:'4.5',need:'1.1',full:'25',vel:'7.8',alt:'540',lat:'21.4',lon:'91.9',missionTask:'Bay of Bengal cyclone-watch pass',notes:'Sample critical alert: high Pc, good data, no fresh radar before deadline, sufficient fuel.'};
 const hist=[
  {at:new Date(Date.now()-18*36e5).toISOString(),input:{...sp,pc:'0.00012',miss:'980',sigma:'950'},rec:'PREP & WAIT FOR FRESH RADAR',why:['Initial screening Pc 0.00012 exceeded action threshold 0.0001.','Position uncertainty ±950 m overlapped predicted miss 980 m.'],note:'Early screening CDM-2026-884 update #1.'},
  {at:new Date(Date.now()-12*36e5).toISOString(),input:{...sp,pc:'0.00028',miss:'740',sigma:'820'},rec:'PREP & WAIT FOR FRESH RADAR',why:['Pc rose to 0.00028 as uncertainty tightened slightly.','Waiting for higher-quality radar pass before deadline.'],note:'CDM-2026-884 update #2.'},
  {at:new Date(Date.now()-6*36e5).toISOString(),input:{...sp,pc:'0.00051',miss:'560',sigma:'710'},rec:'PREP & WAIT FOR FRESH RADAR',why:['Pc rose to 0.00051; miss distance remains inside ±710 m uncertainty.','Flight dynamics alerted to prepare contingency burn plan.'],note:'CDM-2026-884 update #3.'},
  {at:new Date(Date.now()-2*36e5).toISOString(),input:{...sp},rec:'PREP & WAIT FOR FRESH RADAR',why:['Pc 0.00085 (~1 in 1,176) is above 0.0001 action threshold.','Fresh radar arrives 9 h before burn upload deadline.'],note:'Starter Pack CDM-2026-884 loaded.'},
  {at:new Date(Date.now()-28*36e5).toISOString(),input:{...safe},rec:'MONITOR ONLY',why:['Pc 4e-7 is below monitor threshold 1e-6.','Tracking quality is good and fresh.'],note:'Closed sample alert — no maneuver needed.'}
 ];
 return{alerts:[sp,safe,burn],active:0,history:hist,cfg:{hi:1e-4,lo:1e-6,stale:6,lead:60}};
};
let db=sampleData(),saved=true;
try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&r.alerts&&r.alerts.length)db=r}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){saved=false}};
const cur=()=>db.alerts[db.active]||db.alerts[0];
const num=v=>v===''||v==null||!isFinite(+v)?null:+v;
const time=v=>v?Date.parse(v+'Z'):null; // every entered time is UTC
const show=(v,u='')=>v===''||v==null?'Awaiting data':esc(v)+u;
const when=v=>v?esc(v.replace('T',' '))+' UTC':'Awaiting data';
