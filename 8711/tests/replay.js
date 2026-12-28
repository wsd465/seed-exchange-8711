'use strict';
const $=id=>document.getElementById(id);
let scripts,reference,wrong,api,lastRun,custom;
const grab=async n=>(await fetch(n)).json();
const output=(id,t)=>$(id).textContent=t;
function run(steps,expected){
 api.reset();let records=[],first=null,prev=api.state();
 for(const {id,op,value} of steps){
  const actual=api.act(op,value);
  if(op==='reverse')actual.drift=Math.max(Math.abs(prev.anchorX-actual.anchorX),Math.abs(prev.anchorY-actual.anchorY));
  const changed=Object.keys(actual).filter(k=>actual[k]!==prev[k]);
  const checks=Object.entries(expected[id]).map(([field,target])=>{
   const value=actual[field],delta=typeof value==='number'&&typeof target==='number'?Number((value-target).toFixed(6)):value===target?0:'不一致';
   if(delta!==0&&!first)first={id,field,value,target};
   return {field,target,value,delta};
  });
  records.push({id,op,value,changed,checks,actual});prev=actual;
 }
 return {records,first};
}
function replay(){
 const name=$('type').value,steps=custom||scripts[name],target=$('fault').checked?wrong:reference;
 const a=run(steps,target),b=run(steps,target);
 const stable=JSON.stringify(a)===JSON.stringify(b);
 lastRun={...a,stable};window.result=lastRun;
 output('result',a.first?'首次偏差 '+a.first.id+' / '+a.first.field:stable?'两轮一致 · 全部通过':'两轮实测不一致');
 $('events').replaceChildren();
 a.records.forEach((r,i)=>{
  const button=document.createElement('button');button.textContent=r.id+'　'+r.op+'　'+(r.value??'')+'　'+(r.checks.every(x=>x.delta===0)?'✓':'×');
  button.onclick=()=>{run(steps.slice(0,i+1),target);show(r)};
  $('events').append(button);
 });
 show(a.first?a.records.find(r=>r.id===a.first.id):a.records.at(-1));
}
function show(r){
 output('detail',r.id+' · '+r.op+'　变化字段 '+(r.changed.join('、')||'无')+'\n\n'+r.checks.map(c=>c.field+'　判据 '+c.target+'　实得 '+c.value+'　差值 '+c.delta).join('\n')+'\n\n'+JSON.stringify(r.actual,null,2))
}
async function init(){
 const f=$('preview');f.src='../reference/?review=1';
 await new Promise((resolve,reject)=>{const begin=Date.now(),h=setInterval(()=>{if(f.contentWindow.ready){clearInterval(h);resolve()}else if(Date.now()-begin>12000){clearInterval(h);reject(Error('未载入参考页'))}},50)});
 api=f.contentWindow.lab;
 scripts={baseline:await grab('../'+folder+'/baseline.json'),variation:await grab('../'+folder+'/variation.json')};
 reference=await grab('expected.json');wrong=await grab('fault.json');
 $('type').onchange=()=>{custom=null;$('file').value='';replay()};
 $('run').onclick=replay;$('fault').onchange=replay;
 $('file').onchange=async e=>{
  try{
   const s=JSON.parse(await e.target.files[0].text());
   if(!Array.isArray(s)||!s.length||!s.every(({id,op,value})=>Object.hasOwn(reference,id)&&Object.values(scripts).flat().some(r=>r.id===id&&r.op===op&&typeof value===typeof r.value)))throw Error('事件编号、字段类型或操作不匹配');
   custom=s;replay();
  }catch(err){custom=null;output('result','导入失败 · '+err.message)}
 };
 replay();window.ready=true;
}
init().catch(e=>output('result',e.message));
