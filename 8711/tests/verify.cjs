const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const id=8711,root=path.resolve(__dirname,'..'),dir=process.env.PROOF_DIR||fs.mkdtempSync(path.join(os.tmpdir(),'proof-')),port=Number(process.env.PORT||8080),base='http://127.0.0.1:'+port+'/';
const server=cp.spawn('python',['-m','http.server',String(port),'--bind','127.0.0.1','--directory',root],{stdio:'ignore'});
const check=async()=>{
 let browser;const log={},errors=[];
 try{
 browser=await chromium.launch({channel:'chrome'});
 console.log('OS',process.platform,os.release(),'Node',process.version,'Playwright',require('playwright/package.json').version,'Chrome',browser.version(),cp.execFileSync('python',['--version'],{encoding:'utf8'}).trim());
 const p=await browser.newPage({deviceScaleFactor:1,reducedMotion:'no-preference',locale:'zh-CN'});p.setDefaultTimeout(6000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await p.route('**/*',r=>{if(!r.request().url().startsWith(base)){errors.push('external request');return r.abort()}return r.continue()});
 const state=()=>p.evaluate(()=>lab.state()),act=(k,v)=>p.evaluate(([k,v])=>lab.act(k,v),[k,v]),click=s=>p.locator(s).first().click();
 const widths=id===8711||id===11660?[1440,390]:[1366,390];
 async function size(width){await p.setViewportSize({width,height:width===390?844:width===1440?900:768});await p.evaluate(()=>window.lab?.draw())}
 async function snap(name){
  await p.evaluate(()=>document.fonts.ready);
  const layout=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,bad:[...document.querySelectorAll('svg.graphic text')].filter(t=>{const a=t.getBoundingClientRect(),b=t.ownerSVGElement.getBoundingClientRect();return a.left<b.left-2||a.right>b.right+2||a.top<b.top-2||a.bottom>b.bottom+2}).map(t=>t.textContent)}));
  assert.equal(layout.scroll,layout.width);assert.deepEqual(layout.bad,[]);
  await p.screenshot({path:path.join(dir,name+'.png'),fullPage:true,animations:'disabled'});
 }
 async function drag(s,dx){
  await p.locator(s).first().scrollIntoViewIfNeeded();const b=await p.locator(s).first().boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y,{steps:5});await p.mouse.up();
 }
 for(const width of widths){
  await size(width);
  await p.goto(base+'reference/');await p.waitForFunction(()=>window.ready);
  assert.equal(server.exitCode,null);
  await snap('start-'+width);
   await click('[data-do=add][data-id=P01]');await click('[data-do=zone][data-id=花种]');await click('[data-do=add][data-id=P02]');await click('#diff');
   assert(!(await p.locator('#board').innerText()).includes('交接'));
   await click('[data-do=zone][data-id=全部]');await click('[data-do=add][data-id=P03]');await click('[data-do=add][data-id=P04]');
   assert.equal((await state()).full,true);await click('#board [data-id=P02]');assert.equal((await state()).ids,'P01,P03');
   await click('[data-do=open][data-id=P03]');await click('[data-do=expand]');await click('[data-do=reply][data-id="跟帖 2"]');
   await p.fill('#draft','一盆紫苏');await click('[data-do=save]');await snap('active-'+width);
   await p.reload();await p.waitForFunction(()=>window.ready);await click('[data-do=open][data-id=P03]');await click('[data-do=expand]');await click('[data-do=reply][data-id="跟帖 2"]');assert.equal(await p.inputValue('#draft'),'一盆紫苏');await click('[data-do=clear]');
   console.log(width,'slots=3 fourth=blocked retained=P01,P03 nestedDraft=restored');
 }
 await size(widths[0]);await p.goto(base+'tests/index.html');await p.waitForFunction(()=>window.ready);
 for(const type of ['baseline','variation']){
  await p.selectOption('#type',type);assert.equal(await p.evaluate(()=>window.result.stable),true);
  await p.setInputFiles('#file',path.join(root,'inputs',type+'.json'));await p.waitForFunction(()=>window.result?.records?.length>0);
  await click('#run');const result=await p.evaluate(()=>window.result);
  assert.equal(result.first,null,JSON.stringify(result.first));assert(result.stable);assert.equal(result.records[0].id[0],type==='variation'?'V':'B');
  log[type]=result;console.log(type,'steps='+result.records.length,'runs=2 stable=true','checks='+result.records.reduce((n,r)=>n+r.checks.length,0));
  await click('#events button');
 }
 await p.selectOption('#type','baseline');const altered=JSON.parse(fs.readFileSync(path.join(root,'inputs','baseline.json'),'utf8'));altered[1].value='P04';
 await p.setInputFiles('#file',{name:'altered.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(altered))});await p.waitForFunction(()=>window.result.first?.id==='B02');console.log('modified input B02 detected');
 await p.selectOption('#type','variation');await p.selectOption('#type','baseline');await click('#fault');const fault=await p.evaluate(()=>window.result.first);assert.equal(fault.id,'B02');log.fault=fault;
 console.log('negative control',fault.id,fault.field,'detected');assert.deepEqual(errors,[]);fs.writeFileSync(path.join(dir,'events.json'),JSON.stringify(log,null,2)+'\n');
 console.log('external requests=0 console errors=0 PASS');
 }finally{if(browser)await browser.close();server.kill()}
};
check().catch(e=>{console.error(e);process.exitCode=1});
