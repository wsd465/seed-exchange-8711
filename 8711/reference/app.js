'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const root=$('#app'), load=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path+' '+r.status);return r.json()};
const input=name=>'../'+folder+'/'+name;
const say=t=>$('#notice').textContent=t, error=t=>$('#error').textContent=t;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(id,t,primary=false)=>`<button id="${id}" class="${primary?'primary':''}">${t}</button>`;
const opts=a=>a.map(([v,t])=>`<option value="${v}">${esc(t)}</option>`).join('');
const round=n=>Math.round(n*1000)/1000, clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const ink='var(--ink)',wash='var(--wash)';
function svg(id,desc){return `<svg class="graphic" role="img" aria-label="${esc(desc)}" id="${id}"></svg>`}
function paint(id,w,h,body){let el=$('#'+id);el.setAttribute('viewBox','0 0 '+w+' '+h);el.innerHTML=body}
function text(x,y,t,anchor='start',cls=''){return `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(t)}</text>`}
function line(x,y,u,v,color='#d3dce7',width=1){return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${width}"/>`}
function rect(x,y,w,h,c,r=5){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`}
function stats(labels){return '<div class="stats">'+labels.map(([id,t])=>`<div class="stat"><small>${t}</small><b id="${id}">—</b></div>`).join('')+'</div>'}
function set(id,v){$('#'+id).textContent=v}
const clone=v=>JSON.parse(JSON.stringify(v));
function saveFile(name,body,type='text/csv;charset=utf-8'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
function attach(id,fn,event='click'){$('#'+id).addEventListener(event,fn)}
function start(){error('');say('');reset();render()}
function safe(fn){try{error('');fn()}catch(e){error(e.message)}}
window.addEventListener('resize',()=>{if(window.ready)draw()});
async function boot(){
 await init();start();attach('reset',start);
 window.lab={reset:start,state:inspect,act:(key,value)=>{error('');say('');act(key,value);render();return inspect()},draw};
 window.ready=true;
}
window.addEventListener("DOMContentLoaded",()=>boot().catch(e=>{error(e.message);console.error(e)}));


let posts,zone,chosen,only,opened,reply,expanded,drafts;
const key=location.search?'seed-review':'seed-exchange.drafts.v1',find=id=>posts.find(p=>p.id===id);
async function init(){
 posts=await load(input('topics.json'));
 root.innerHTML=`<div class="cols"><section class="panel"><div class="between"><h2>交换广场</h2><small id="count"></small></div>
 <div id="zones" class="row"></div><div id="list" class="stack"></div></section>
 <aside><section class="panel"><div class="between"><h2>对照栏 <span id="slots" class="pill"></span></h2><label><input id="diff" type="checkbox"> 只看差异</label></div><div id="board"></div></section>
 <section class="panel" id="thread"></section></aside></div>`;
 drafts=JSON.parse(localStorage.getItem(key)||'{}');
 attach('diff',e=>{act('diff',e.target.checked);render() },'change');
 root.onclick=e=>{
  const b=e.target.closest('[data-do]');if(!b)return;
  say('');act(b.dataset.do,b.dataset.id);render();
  if(['open','reply'].includes(b.dataset.do))$('#thread').scrollIntoView({block:'nearest'});
  if(b.dataset.do==='reply')$('#draft').focus();
 };
}
function reset(){if(location.search){drafts={};localStorage.removeItem(key)}zone='全部';chosen=[];only=false;opened=posts[0].id;reply='主帖';expanded=false}
function act(op,v){
 if(op==='zone')zone=v;
 if(op==='add'){
  if(!find(v))throw Error('未知主题编号');
  if(chosen.includes(v))return;
  if(chosen.length===3){say('对照栏已满，最多 3 项。请先移除一项。');return}
  chosen.push(v);
 }
 if(op==='remove')chosen=chosen.filter(id=>id!==v);
 if(op==='diff')only=v;
 if(op==='open'){opened=v;reply='主帖';expanded=false}
 if(op==='expand'){expanded=!expanded;if(!expanded)reply='主帖'}
 if(op==='reply')reply=v;
 if(op==='save'){
  const body=v??$('#draft').value;
  drafts[opened+'/'+reply]=body;const stored=JSON.parse(localStorage.getItem(key)||'{}');stored[opened+'/'+reply]=body;localStorage.setItem(key,JSON.stringify(stored));say('草稿已保存至本机 · '+opened+' / '+reply);
 }
 if(op==='clear'){delete drafts[opened+'/'+reply];const stored=JSON.parse(localStorage.getItem(key)||'{}');delete stored[opened+'/'+reply];localStorage.setItem(key,JSON.stringify(stored));say('已清除此处草稿')}
}
const action=(op,v,label,on=false)=>`<button data-do="${op}" data-id="${v}" aria-pressed="${on}">${label}</button>`;
function flower(p){
 return `<svg class="flower" viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" rx="18" fill="${p.tint}"/><path d="M30 50Q32 37 27 23M30 42Q11 43 11 28Q25 28 30 42M31 36Q34 21 51 20Q50 35 31 36" fill="#387653" stroke="#265941" stroke-width="2"/>${Array.from({length:p.petals},(_,j)=>`<ellipse cx="26" cy="13" rx="5" ry="8" fill="${p.color}" transform="rotate(${360*j/p.petals} 26 20)"/>`).join('')}<circle cx="26" cy="20" r="5" fill="#ffc553"/></svg>`
}
function render(){
 const shown=posts.filter(p=>zone==='全部'||zone===p.zone);
 set('count',shown.length+' 个主题');set('slots',chosen.length+' / 3');$('#diff').checked=only;
 $('#zones').innerHTML=['全部',...new Set(posts.map(p=>p.zone))].map(z=>action('zone',z,z,z===zone)).join('');
 $('#list').innerHTML=shown.map(p=>`<article class="post stack ${opened===p.id?'active':''}"><div class="row">${flower(p)}<div class="fit"><small>${p.id}　${p.zone}</small><h3>${p.title}</h3></div><b>${p.replies} 回复</b></div><p>${p.body}</p><div class="between"><span class="sub small">${p.place} · ${p.when}</span><div class="row">${action('open',p.id,'讨论',opened===p.id)}${chosen.includes(p.id)?action('remove',p.id,'移出对照',true):action('add',p.id,'＋ 对照')}</div></div></article>`).join('');
 const fields=[['zone','分区'],['replies','回复'],['place','交接'],['when','时段']].filter(([k])=>!only||chosen.length<2||new Set(chosen.map(id=>find(id)[k])).size>1);
 $('#board').innerHTML=chosen.length?`<div class="compare">${chosen.map(id=>`<article class="stack"><small>${id}</small><h3>${find(id).title}</h3>${fields.map(([k,t])=>`<p>${t} <b>${find(id)[k]}</b></p>`).join('')}${action('remove',id,'移除')}</article>`).join('')}</div>`:'<p class="empty">从左侧或上方选帖，比较分区、回复和交接安排。</p>';
 const p=find(opened);
 $('#thread').innerHTML=`<small>讨论节选　/　${opened}</small><h2>${p.title}</h2><p>叶子　${p.question}</p>${action('expand','',expanded?'收起跟帖':'展开嵌套讨论',expanded)}
 ${expanded?`<div class="reply stack"><p>楼主　${p.answer}</p><div class="reply stack"><p>叶子　好，我会带上周转箱。</p>${action('reply','跟帖 2','回复叶子')}</div></div>`:''}
 <div class="between">${action('reply','主帖','回复主帖')}<small>草稿 · ${reply}</small></div>
 <textarea aria-label="回复草稿" id="draft" rows="3" maxlength="500" placeholder="写点交换细节…">${esc(drafts[opened+'/'+reply]||'')}</textarea><div class="row">${action('save','','保存草稿',true)}${action('clear','','清除')}</div>`;
 $('#draft').oninput=e=>{drafts[opened+'/'+reply]=e.target.value};
 $('#thread [data-do=save]').onclick=e=>{e.stopPropagation();act('save',$('#draft').value)};
}
function draw(){}
function inspect(){return {ids:chosen.join(','),zone,only,opened,expanded,reply,draft:drafts[opened+'/'+reply]||'',full:$('#notice').textContent.includes('已满')}}
