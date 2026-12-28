// Run: node --test tests/decision.test.js
const test=require('node:test'),assert=require('node:assert'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({});
for(const f of ['data','decision'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/core',f+'.js'),'utf8'),ctx);
const cfg={hi:1e-4,lo:1e-6,stale:6,lead:60},now=Date.parse('2026-12-28T12:00Z');
const base={miss:'500',pc:'0.001',sigma:'650',quality:'good',last:'2026-12-28T11:00',next:'',deadline:'2026-12-28T20:00',fuel:'5',need:'1'};
const run=o=>ctx.decide({...base,...o},cfg,now).rec;
const M='MONITOR ONLY',W='PREP & WAIT FOR FRESH RADAR',B='IMMEDIATE AVOIDANCE BURN';
const cases=[['low Pc, good data',{pc:'1e-8'},M],['low Pc, stale data',{pc:'1e-8',last:'2026-12-27T01:00'},W],['elevated Pc',{pc:'1e-5'},W],['high Pc, good data',{},B],['high Pc, weak data, update in time',{quality:'degraded',next:'2026-12-28T14:00'},W],['high Pc, weak data, update too late',{quality:'degraded',next:'2026-12-28T19:30'},B],['high Pc, miss inside uncertainty, update in time',{miss:'420',sigma:'650',next:'2026-12-28T17:00',deadline:'2026-12-29T02:00'},W],['missing Pc',{pc:''},W],['not enough fuel',{fuel:'0.5'},W],['deadline passed',{deadline:'2026-12-28T10:00'},W],['Starter Pack CDM-2026-884',{miss:'420',pc:'0.00085',sigma:'650',quality:'degraded',last:'',next:'2026-12-28T17:00',deadline:'2026-12-29T02:00',fuelPct:'18',fuel:'',need:''},W]];
for(const [name,input,want] of cases)test(name,()=>assert.strictEqual(run(input),want));
test('Starter Pack outputs odds, margin, and 5 logic steps',()=>{const d=ctx.decide({...base,miss:'420',pc:'0.00085',sigma:'650',quality:'degraded',last:'',next:'2026-12-28T17:00',deadline:'2026-12-29T02:00',fuelPct:'18',fuel:'',need:''},cfg,now);assert.strictEqual(d.rec,W);assert.strictEqual(d.steps.length,5);assert.strictEqual(d.radarMarginMin,540);assert.ok(d.odds.includes('1,176'));assert.ok(d.checks.some(c=>c.includes('fresh radar')));});
