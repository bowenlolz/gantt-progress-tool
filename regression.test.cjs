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
const p = new Function(core + validation + csv + '\nreturn {convertCal,sample,blank,sanitize,compute,plannedAt,d2n,fmt,validateImport,parseCsvTasks,tasksFromRows,makeBaseline,reschedApply,warns:()=>importWarn,set: st=>{S=st;M=compute(S)}};')();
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
// ---- 限制條件、截止日、自由浮時 ----
{const s2=p.sample(),T=s2.tasks,iso=d=>new Date(d*864e5).toISOString().slice(0,10);
  let m0=p.compute(s2);const k=11,es0=m0.C[k].es;                       // 2.3.2 推進作業
  assert.equal(m0.C[13].ff,13);assert.equal(m0.C[13].float,38);          // 自由浮時 ≤ 總浮時
  m0.C.forEach(c=>{if(!c.summary){assert.ok(c.ff>=0&&c.ff<=Math.max(0,c.float));assert.ok(c.float<0||c.ls>=c.es)}});
  T[k].con={type:'SNET',date:iso(es0+30)};let m1=p.compute(s2);assert.ok(m1.C[k].es>=es0+30);assert.equal(m1.C[k].conBreak,false);
  T[k].con={type:'MSO',date:iso(es0-60)};m1=p.compute(s2);assert.equal(m1.C[k].conBreak,true);assert.ok(m1.C[k].es<es0);
  T[k].con={type:'FNLT',date:iso(es0)};m1=p.compute(s2);assert.ok(m1.C[k].conLate>0);assert.ok(m1.C[k].float<0);assert.equal(m1.C[k].es,es0);
  delete T[k].con;T[k].dl=iso(es0);m1=p.compute(s2);assert.ok(m1.C[k].dlLate>0);assert.equal(m1.pe,m0.pe);assert.ok(m1.conWarn.length>=1);
  assert.equal(p.sanitize(JSON.parse(JSON.stringify(s2))).tasks[k].dl,iso(es0));}
// ---- 重排未完成工項：同一資料日期重複執行結果不變 ----
{const s3=p.sample();let m=p.compute(s3);const pe0=m.pe;
  const r1=p.reschedApply(s3,m);assert.ok(r1.ext>0);m=p.compute(s3);const pe1=m.pe,snap=JSON.stringify(s3.tasks);assert.ok(pe1>pe0);
  const r2=p.reschedApply(s3,m);assert.deepEqual(r2,{moved:0,ext:0,skip:0});assert.equal(JSON.stringify(s3.tasks),snap);
  assert.equal(p.compute(p.sanitize(JSON.parse(JSON.stringify(s3)))).pe,pe1);}
// ---- 匯入容錯：分隔符號、標題別名、民國日期、工期與延遲上限、重複前置 ----
{const a1=p.parseCsvTasks('項次;工作項目;開始;完成\n1;假設工程;115/3/2;115/3/31\n2;管線埋設;115.4.1;115.6.30','a.csv');
  assert.equal(a1.tasks.length,2);assert.equal(a1.tasks[0].start,'2026-03-02');assert.equal(a1.tasks[0].dur,30);assert.equal(a1.tasks[1].start,'2026-04-01');
  const a2=p.parseCsvTasks('Name\tDuration\tStart\nDesign\t30\t03/04/2026','b.csv');assert.equal(a2.tasks[0].start,'2026-03-04');
  assert.throws(()=>p.parseCsvTasks('設計,30,2026/3/2\n施工,60,2026/4/1','c.csv'),/找不到工項名稱/);
  const big=p.blank();big.tasks=[{id:1,name:'A',level:0,start:'2026-03-02',dur:1e9,preds:[]},{id:2,name:'B',level:0,start:'2026-03-02',dur:5,preds:[{id:1,type:'FS',lag:1e9},{id:1,type:'FS',lag:3},{id:1,type:'SS',lag:0}]}];
  const sb=p.sanitize(big);assert.equal(sb.tasks[0].dur,36500);assert.equal(sb.tasks[1].preds.length,2);assert.equal(sb.tasks[1].preds[0].lag,36500);
  const far=p.blank();far.tasks[0].start='9999-01-01';assert.throws(()=>p.validateImport(far),/日期無效/);}
// ---- 停工／展延、估驗、多組基準線、Excel 列資料匯入 ----
{const s4=p.sample();s4.limit={days:0,date:'2027-08-31'};let m=p.compute(s4);const pe0=m.pe;assert.equal(p.fmt(m.deadline),'2027/8/31');
  s4.ext=[{kind:'ext',days:30,doc:'文號',date:'2026-12-01',note:''}];m=p.compute(s4);assert.equal(p.fmt(m.deadline),'2027/9/30');assert.equal(m.pe,pe0);assert.equal(p.fmt(m.deadline0),'2027/8/31');
  s4.ext.push({kind:'stop',s:'2027-01-04',e:'2027-01-17',days:14});m=p.compute(s4);assert.equal(p.fmt(m.deadline),'2027/10/14');assert.ok(m.pe>pe0);assert.equal(m.stopDays,14);
  const sx=p.sanitize(JSON.parse(JSON.stringify(Object.assign(s4,{ext:s4.ext.concat([{kind:'stop',s:'2027-02-10',e:'2027-02-01'},{kind:'ext',days:0}]),pay:[{date:'2026-09-30',amt:5500000},{date:'2026-06-30',amt:3000000},{date:'bad',amt:1}],price:{total:60000000}}))));
  assert.equal(sx.ext.length,2);assert.equal(sx.pay.length,2);assert.equal(sx.pay[0].date,'2026-06-30');
  const mp=p.compute(sx);assert.equal(mp.pays[1].cum,8500000);assert.ok(Math.abs(mp.pays[1].p-14.1667)<0.001);
  const bl=p.makeBaseline('A');const sb=p.sanitize(JSON.parse(JSON.stringify(Object.assign(p.sample(),{baseline:bl,blList:[bl,{bad:1},bl]}))));assert.equal(sb.blList.length,2);
  const tr=p.tasksFromRows([['某工程'],[],['項次','工作項目','天數','預定開始','預定完成'],['項次','工作項目','天數','預定開始','預定完成'],['1','1 假設工程','20','2026/3/2','2026/3/21'],['2','1.1 圍籬','','115/3/2','115/3/10']],'x.xlsx');
  assert.equal(tr.tasks.length,2);assert.equal(tr.tasks[1].level,1);assert.equal(tr.tasks[1].dur,9);assert.equal(tr.name,'x');}
// v2.3.1：契約工期從工程開始日期起算；基準線日期限制在可表示的年份內
{const s=p.blank();s.cal={on:false,sunday:true,off:[],start:'2026-03-02'};s.limit={days:100,date:''};s.tasks[0].start='2026-03-12';
  assert.equal(p.fmt(p.compute(p.sanitize(s)).deadline),'2026/6/9');
  const b=p.sample();b.baseline={name:'x',ps:20500,pe:5e7,tasks:{1:{es:20500,ef:5e7,dur:1},2:{es:20500,ef:20510,dur:10}},curve:[[20500,0],[5e7,100]]};
  const sb=p.sanitize(b).baseline;assert.deepEqual(Object.keys(sb.tasks),['2']);assert.ok(sb.pe<=p.d2n('2300-12-31')+1);assert.deepEqual(sb.curve,[[20500,0]]);}
// v2.3.1：原封不動重新套用工期設定，各工項日期不得改變（停工紀錄、日曆天工項的延遲、收尾里程碑的後續工項）
{const D=s=>JSON.stringify(p.compute(s).C.map(c=>[c.es,c.ef])),same=s=>{const b=D(s);p.convertCal(s,JSON.parse(JSON.stringify(s.cal)));assert.equal(D(s),b)};
  const a=p.sanitize(p.sample());a.ext=[{kind:'stop',s:'2026-10-05',e:'2026-10-30',days:26,doc:'',date:'',note:''}];same(a);
  const b=p.sanitize(p.sample());b.tasks.filter(t=>t.preds.length).forEach(t=>{t.calDay=true});same(b);
  const c=p.sanitize(p.sample());c.cal.on=false;const t13=c.tasks.find(t=>t.id===13),t14=c.tasks.find(t=>t.id===14);t13.dur=0;t14.preds=[{id:13,type:'FS',lag:-30}];same(c);}
console.log('PASS: syntax, sample, milestone boundaries, baseline, date validation, constraints, float, reschedule, import tolerance, stop/extension, payments, duplicate ID, cycles and storage failures');
