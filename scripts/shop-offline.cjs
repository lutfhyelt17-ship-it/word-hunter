const fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const artifacts=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'wh-test-')); console.log('Artifacts',artifacts);
const root='/word-hunter/upgrade/';
const errors=[];
const srv=http.createServer((req,res)=>{
 if(!req.url.startsWith(root)){res.writeHead(404);return res.end()}
 const file=req.url.split('?')[0].slice(root.length)||'index.html',f=path.resolve('dist',file);
 if(!f.startsWith(path.resolve('dist')+'/')||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 const type={js:'text/javascript',webmanifest:'application/manifest+json',css:'text/css',webp:'image/webp',svg:'image/svg+xml',html:'text/html',png:'image/png',woff2:'font/woff2',woff:'font/woff'}[file.split('.').at(-1)];
 res.setHeader('Content-Type',type||'application/octet-stream');res.end(fs.readFileSync(f))
});
(async()=>{
const b=await chromium.launch({executablePath:process.env.WH_BROWSER,args:['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage']});
try{
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});p.setDefaultTimeout(90000);
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log('ERROR',m.text())}});
p.on('response',r=>{if(r.status()>=400)console.log('Bad response',r.url())});
await p.addInitScript(()=>{if(!localStorage['wordhunter:progress'])localStorage.setItem('wordhunter:progress',JSON.stringify({v:1,data:{coins:150,unlocked:1,levels:{1:{huntCleared:true}}}}))});
const click=sel=>p.locator(sel).first().click(),snap=async n=>{await p.waitForTimeout(350);await p.screenshot({path:artifacts+'/'+n+'.png'})},data=()=>p.evaluate(()=>JSON.parse(localStorage['wordhunter:progress']).data);
await p.goto('http://127.0.0.1:'+srv.address().port+root);
await p.waitForSelector('[data-act=shop]');await snap('base4');
console.log('SW',await p.evaluate(()=>Promise.race([navigator.serviceWorker.ready.then(s=>s.scope),new Promise(r=>setTimeout(()=>r('no worker'),12000))])));
await click('[data-act=shop]');await snap('shop4');
await click('[data-item=cap]');await click('#no');assert.equal((await data()).coins,150);
for(const id of ['cap','jade','bag','ray','trail','hint']){
 await click('[data-item='+id+']');await click('#buy');console.log(id,(await data()).coins)
}
assert.equal((await data()).coins,15);
await click('[data-item=jade]');await click('[data-item=jade]');assert.equal((await data()).coins,15);
await click('[data-tab=backup]');
const dl=p.waitForEvent('download');await click('#export');const saved=await dl;await saved.saveAs(artifacts+'/save4.json');
p.on('dialog',d=>d.accept());await click('[data-tab=shop]');await click('[data-item=jade]');await click('[data-tab=backup]');
await p.setInputFiles('#savefile',artifacts+'/save4.json');await p.waitForFunction(()=>document.querySelector('.camp [role=status]').textContent.includes('dipulihkan'));assert.equal((await data()).rewards.worn.length,6);
await click('#undoSave');assert.equal((await data()).rewards.worn.length,5);await click('[data-tab=shop]');await click('[data-item=jade]');
console.log('backup passed');
await p.context().setOffline(true);await p.reload();await p.waitForSelector('[data-act=shop]');await snap('offline4');console.log('offline',await data().then(x=>x.coins));
await click('[data-act=training]');await click('[data-mode="3"]');await click('#letterHint');console.log('hint',await p.locator('.qnote').innerText());await click('#qback');await click('#qback');
await p.setViewportSize({width:1024,height:768});
await click('[data-act=shop]');await snap('wardrobe');await click('#leave');
await click('[data-act=settings]');await p.check('[data-set=quick]');await click('.settings-overlay .btn-close');
await click('[data-act=time]');const ready=async()=>p.waitForSelector('.choice-panel:not(.disabled) .choice-btn');
await ready();await p.waitForTimeout(1700);await snap('equipped');
const state=()=>p.evaluate(()=>{const s=__WH__.game.scene.getScene('ArenaScene');return [s.session.current.id,s.session.state().timeLeft,s.session.state().score]});
await click('.hud-pause');let paused=await state();await p.waitForTimeout(1300);assert.equal((await state())[1],paused[1]);await click('[data-action=resume]');await p.waitForTimeout(1400);console.log('resumed',paused,await state());
for(let i=0;i<5;i++){await ready();let [id]=await state();await click('.choice-btn[data-id="'+id+'"]');await p.waitForTimeout(480);await ready();console.log('correct',i,await state())}
await click('.hud-pause');await click('[data-action=menu]');await click('[data-act=daily]');await snap('daily4');await click('[data-claim=right]');assert.equal((await data()).coins,25);await click('[data-tab=awards]');await snap('badges4');console.log('errors',errors);assert.equal(errors.length,0);
}finally{srv.close();await b.close()}})()
