/* Run: node regression.test.cjs (no dependencies). Tests the production inline JS. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const cut = (a,b) => html.slice(html.indexOf(a), html.indexOf(b));
const js = cut('<script>','</script>').slice(8);
new Function(js); // syntax check
const core = cut('let HH=54;', 'function predText');
const validation = cut('let importWarn=[];', 'function parseMspXml');
const csv = cut('function parseCsvRows', '$("fOpen").addEventListener');
const p = new Function(core + validation + csv + '\nreturn {sample,blank,sanitize,compute,plannedAt,d2n,fmt,validateImport,parseCsvTasks,makeBaseline,warns:()=>importWarn,set: st=>{S=st;M=compute(S)}};')();
const sample = p.compute(p.sample());
assert.equal(p.fmt(sample.ps),'2026/3/2');
assert.equal(p.fmt(sample.pe-1),'2027/8/27');
assert.equal(sample.durTotal,449);
assert.equal(sample.calendarDays,544);
assert.equal(sample.critN,7);
assert.equal(sample.actualNow.toFixed(2),'21.90');
assert.equal(p.plannedAt(sample,sample.sd).toFixed(2),'26.01');
for (const date of ['2027-01-01','2027-01-15']) {
  const st=p.blank();
  Object.assign(st.tasks[0],{start:date,dur:0});
  const m=p.compute(st);
  assert.equal(m.pe,p.d2n(date)+1);
  assert.equal(m.durTotal,0);
  assert.equal(m.calendarDays,0);
  assert.equal(p.plannedAt(m,p.d2n(date)-1),0);
  assert.equal(p.plannedAt(m,p.d2n(date)),100);
  p.set(st);
  assert.deepEqual(p.makeBaseline('test').curve,[[p.d2n(date)-1,0],[p.d2n(date),100]]);
}
const st=p.blank();
Object.assign(st.tasks[0],{start:'2027-01-01',dur:3});
st.tasks.push({id:2,name:'竣工',level:0,start:'2027-01-01',dur:0,weight:0,pct:0,preds:[{id:1,type:'FS',lag:0}]});
const m=p.compute(st);
// 接在工項完成之後的收尾里程碑落在前置完成當天，完工日不會多一天
assert.equal(p.fmt(m.pe-1),'2027/1/3');
assert.equal(p.fmt(m.C[1].es),'2027/1/3');
assert.equal(m.durTotal,3);
assert.equal(m.C[1].dur,0);
st.nextId=100;
assert.equal(p.sanitize(st).nextId,100);
st.baseline={tasks:{150:{es:1,ef:2,dur:1}},curve:[]};
assert.equal(p.sanitize(st).nextId,151);
assert.ok(Number.isNaN(p.d2n('2026-02-31')));
assert.ok(Number.isNaN(p.d2n('2027-02-29')));
assert.ok(Number.isFinite(p.d2n('2028-02-29')));
const bad=p.blank();bad.tasks[0].start='2026-02-31';
// 月曆上不存在的日期：改成當月最後一天並留下提醒；看不懂的日期仍拒絕
assert.equal(p.validateImport(bad).tasks[0].start,'2026-02-28');
assert.equal(p.warns().length,1);assert.match(p.warns()[0],/2026-02-31 不存在，已改為 2026\/2\/28/);
const csvFix=p.parseCsvTasks('工項,開始日期,完成日期\n測試,2026/2/20,2026/2/31','test.csv');
assert.equal(csvFix.tasks[0].dur,9);assert.equal(p.warns().length,2);
const garbage=p.blank();garbage.tasks[0].start='abc';
assert.throws(()=>p.validateImport(garbage),/日期無效/);
assert.throws(()=>p.parseCsvTasks('工項,開始日期,完成日期\n測試,2026/13/5,2026/3/2','test.csv'),/日期無效/);
const duplicate=p.blank();duplicate.tasks.push({...duplicate.tasks[0]});
assert.throws(()=>p.validateImport(duplicate),/ID 重複/);
const cycle=p.blank();cycle.tasks[0].preds=[{id:2,type:'FS',lag:0}];cycle.tasks.push({...cycle.tasks[0],id:2,preds:[{id:1,type:'FS',lag:0}]});
assert.throws(()=>p.validateImport(cycle),/循環/);
const store = cut('let pid=null,plist=[];', 'function addProject');
const storageTest = new Function('let fail=false;const localStorage={getItem:()=>null,setItem:()=>{if(fail)throw Error("QuotaExceeded")},removeItem:()=>{}};const KEY="test";let S={name:"test"},sharePreview=false,undo=[];'+store+';pid="p1";plist=[{id:pid}];return {ok:persist(),failure:(fail=true,persist()),state:saveState};')();
assert.equal(storageTest.ok,true);
assert.equal(storageTest.failure,false);
assert.equal(storageTest.state.ok,false);
console.log('PASS: syntax, sample, milestone boundaries, baseline, date validation, duplicate ID, cycles and storage failures');
