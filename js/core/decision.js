function validate(a){const e=[];
 for(const [k,n] of [['miss','Miss distance'],['sigma','Position uncertainty'],['fuel','Remaining fuel'],['need','Fuel required']])if(a[k]!==''&&!(num(a[k])>=0))e.push(n+' must be zero or more.');
 for(const [k,n,m] of [['lat','Latitude',90],['lon','Longitude',180]])if(a[k]&&!(Math.abs(+a[k])<=m))e.push(n+' must be between -'+m+' and '+m+'.');
 for(const [k,n] of [['vel','Relative speed'],['alt','Altitude'],['full','Fuel capacity']])if(a[k]&&!(+a[k]>=0))e.push(n+' must be zero or more.');
 if(+a.full>0&&+a.fuel>+a.full)e.push('Remaining fuel cannot exceed capacity.');
 if(a.fuelPct!==''&&a.fuelPct!=null&&!(num(a.fuelPct)>=0&&num(a.fuelPct)<=100))e.push('Fuel remaining (%) must be between 0 and 100.');
 if(a.pc!==''&&!(num(a.pc)>=0&&num(a.pc)<=1))e.push('Pc must be between 0 and 1.');return e}

// Decision logic: deterministic, no UI code
function decide(a,c,now){
 const pc=num(a.pc),miss=num(a.miss),sig=num(a.sigma),fuel=num(a.fuel),need=num(a.need),fuelPct=num(a.fuelPct);
 const last=time(a.last),next=time(a.next),dl=time(a.deadline);
 const age=last==null?null:(now-last)/36e5;
 const good=a.quality==='good'&&age!=null&&age>=0&&age<=c.stale;
 const odds=pc>0?'~1 in '+Math.round(1/pc).toLocaleString('en-US'):null;
 const radarMarginMin=next!=null&&dl!=null?Math.round((dl-next)/6e4):null;
 const tcaHours=time(a.tca)!=null?((time(a.tca)-now)/36e5):null;
 const dlHours=dl!=null?((dl-now)/36e5):null;
 const nextHours=next!=null?((next-now)/36e5):null;
 const missing=[['Pc',pc],['miss distance',miss],['position uncertainty',sig],['last radar update',last],['next radar update',next],['burn upload deadline',dl],['remaining fuel',fuel!=null||fuelPct!=null?1:null],['fuel required for maneuver',need]].filter(x=>x[1]==null).map(x=>x[0]);
 const why=[],warn=[];let rec,cls,risk;
 if(age==null)warn.push('Radar data age is unknown.');else if(age<0)warn.push('Last radar update is in the future. Check the time.');else if(age>c.stale)warn.push('Radar data is stale: '+age.toFixed(1)+' h old.');
 if(a.quality!=='good')warn.push('Tracking quality is '+a.quality+'.');
 if(fuelPct!=null&&fuelPct<=20)warn.push(`Fuel remaining is low (${fuelPct}%). Each avoidance burn shortens mission life.`);
 if(a.missionTask)warn.push('Scheduled mission impact: '+a.missionTask+'.');
 if(miss!=null&&sig>0){why.push(`Miss distance is ${(miss/sig).toFixed(2)} × the position uncertainty. This is context only, not a probability.`);if(miss<=sig)warn.push('Miss distance is within the position uncertainty (±'+sig+' m) — predicted paths overlap.')}
 const wait=()=>{rec='PREP & WAIT FOR FRESH RADAR';cls='am'};
 const inTime=next!=null&&dl!=null&&next>now&&next+c.lead*6e4<=dl;
 if(pc==null){risk='Cannot be assessed';wait();why.push('Pc is not available, so this is a provisional holding action. Pc is never inferred from miss distance.')}
 else if(pc<c.lo){risk='Low';why.push(`Pc ${pc} (${odds}) is below the monitor threshold ${c.lo}.`);
  if(good){rec='MONITOR ONLY';cls='ok'}else{wait();why.push('The data is not fresh and good enough to rely on a low Pc.')}}
 else if(pc<c.hi){risk='Elevated';wait();why.push(`Pc ${pc} (${odds}) is between ${c.lo} and ${c.hi}.`)}
 else{risk='Critical';why.push(`Pc ${pc} (${odds}) is at or above the action threshold ${c.hi}.`);
  if(dl!=null&&dl<=now){wait();cls='red';why.push('The upload deadline has passed. Escalate to flight dynamics now.')}
  else if(!good&&inTime){wait();why.push(`Current data is weak and a new radar update arrives ${Math.floor(radarMarginMin/60)} h ${radarMarginMin%60} min before the deadline (exceeds ${c.lead} min margin).`)}
  else if(!good&&dl==null){wait();cls='red';why.push('Data is weak and no deadline is known. Get the deadline and escalate now.')}
  else if(miss!=null&&sig>0&&miss<=sig&&inTime){wait();why.push(`Predicted miss (${miss} m) is inside the position uncertainty (±${sig} m), and fresh radar arrives ${Math.floor(radarMarginMin/60)} h ${radarMarginMin%60} min before the deadline.`)}
  else if(fuel!=null&&need!=null&&fuel<need){wait();cls='red';why.push('A burn is blocked: fuel is below the stated requirement. Escalate to flight dynamics now.')}
  else{rec='IMMEDIATE AVOIDANCE BURN';cls='red';
   if(dl==null)warn.push('Burn upload deadline is not set — verify timing before commanding a burn.');
   if(fuel==null||need==null)warn.push('Burn fuel requirement (kg) is not confirmed — verify fuel feasibility with flight dynamics.');
   why.push(good?'The data is fresh and tracking quality is good.':'No fresh radar update is confirmed to arrive in time.')}}
 const feas=fuel!=null&&need!=null?(fuel<need?'Not feasible: short by '+(need-fuel)+' kg.':`Fuel is sufficient, with ${fuel-need} kg margin. The burn design still needs flight dynamics review.`):fuelPct!=null?`Fuel remaining is ${fuelPct}%. Confirm the exact burn fuel cost (kg) with flight dynamics before commanding a burn.`:'Not established: enter remaining fuel and the required fuel from flight dynamics.';
 const steps=[
  {label:'1. Pc Risk Check',status:pc==null?'am':pc>=c.hi?'red':pc>=c.lo?'am':'ok',value:pc==null?'Missing Pc':`${pc} (${odds})`,detail:pc==null?'Cannot assess risk without Pc.':pc>=c.hi?`At or above action threshold ${c.hi}.`:pc>=c.lo?`Between ${c.lo} and ${c.hi} (Elevated).`:`Below monitor threshold ${c.lo} (Low).`},
  {label:'2. Uncertainty Overlap',status:miss==null||!(sig>0)?'am':miss<=sig?'red':'ok',value:miss==null||!(sig>0)?'Unknown':`${miss} m vs ±${sig} m`,detail:miss==null||!(sig>0)?'Enter miss distance and uncertainty.':miss<=sig?'Paths overlap — uncertainty bubble is wider than miss distance.':'Outside ±1σ band (context only, still use Pc).'},
  {label:'3. Radar Quality & Age',status:good?'ok':'am',value:age==null?`${a.quality} (age unknown)`:`${a.quality} (${age.toFixed(1)} h old)`,detail:good?`Fresh and under ${c.stale} h limit.`:`Weak or stale (limit ${c.stale} h). Fresh pass needed.`},
  {label:'4. Radar Before Deadline',status:inTime?'ok':dl!=null&&dl<=now?'red':'am',value:radarMarginMin==null?'Unknown':radarMarginMin>=0?`${Math.floor(radarMarginMin/60)} h ${radarMarginMin%60} min margin`:'After deadline',detail:dl!=null&&dl<=now?'Burn upload deadline has passed.':inTime?`Fresh radar arrives before deadline minus ${c.lead} min lead.`:`No fresh radar confirmed ≥${c.lead} min before deadline.`},
  {label:'5. Fuel Feasibility',status:fuel!=null&&need!=null?(fuel<need?'red':'ok'):fuelPct!=null&&fuelPct<=20?'am':'am',value:fuel!=null&&need!=null?`${fuel} kg / ${need} kg req`:fuelPct!=null?`${fuelPct}% remaining`:'Unknown',detail:feas}
 ];
 const checks=['Confirm the CDM values against the source message.'];
 if(missing.length)checks.push('Obtain: '+missing.join(', ')+'.');
 if(rec!=='MONITOR ONLY')checks.push('Ask flight dynamics for a maneuver plan (Delta-v, burn time, fuel use).');
 if(a.next&&rec==='PREP & WAIT FOR FRESH RADAR')checks.push('Monitor the next fresh radar update ('+when(a.next)+') and re-run this tool immediately.');
 checks.push('A human operator must approve any command. ORBITGUARD controls no spacecraft.');
 return{rec,cls,risk,odds,radarMarginMin,tcaHours,dlHours,nextHours,steps,why,warn,missing,checks,feas,change:`A new Pc below ${c.lo} or at/above ${c.hi}, fresher tracking, or a changed deadline or fuel figure.`}}
