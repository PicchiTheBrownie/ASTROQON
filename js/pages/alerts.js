PAGE.alerts={title:'Alert Center',
show(){app.innerHTML=`<section class="p"><div class="scroll"><table><tr><th>Alert</th><th>Recommendation</th><th></th></tr>${db.alerts.map((x,i)=>{const r=decide(x,db.cfg,Date.now());return`<tr><td>${esc(x.id)}${i===db.active?' (active)':''}</td><td class="${r.cls}">${r.rec}</td><td><button data-open="${i}">Open</button>${db.alerts.length>1?`<button data-del="${i}">Delete</button>`:''}</td></tr>`}).join('')}</table></div><button id="new">Create alert</button></section>`},
click(b){const s=b.dataset;
 if(s.open!=null){db.active=+s.open;save();location.hash='analysis'}
 if(s.del!=null){if(b.textContent!=='Confirm delete'){b.textContent='Confirm delete';return}db.alerts.splice(+s.del,1);db.active=0;save();render()}
 if(b.id==='new'){db.alerts.push({...BASE,id:'ALERT-'+Date.now().toString().slice(-6),sigma:''});db.active=db.alerts.length-1;save();location.hash='analysis'}}};
