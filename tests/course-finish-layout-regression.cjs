const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,channel:'msedge'});try{
 const page=await b.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
 await page.goto(`http://127.0.0.1:${process.env.QA_PORT||8874}/hikizan_hunter.html`);
 await page.evaluate(()=>{document.getElementById('start-screen')?.remove();voiceOn=false;sfxOn=false;getFx=()=>false;learningPrefs.recite='off';learningPrefs.battle='normal';learningPrefs.missExplanation=false;});
 await page.addStyleTag({content:'.hint-dash-circle,.hint-dot{transition:none!important;}'});
 async function start(){await page.evaluate(()=>{show('home');gSt.mode='borrow';sess={queue:[{a:18,b:9,ans:9}],idx:0,results:[],streak:0,startTime:0};sessMode='normal';show('practice');showP();});await page.waitForTimeout(250);}
 for(const [width,height] of [[960,540],[1280,720],[1366,768],[1920,1080],[390,844],[360,800]]){
  await page.setViewportSize({width,height});await start();await page.locator('#hint-btn1').click();
  const pairs=await page.evaluate(()=>buildP('borrow').concat(buildP('ten')));
  for(const problem of pairs){
   await page.evaluate(p=>{clearHunterHintTimers();hintP=p;hintVisible=true;hintStartProblem();hjk1(p.a,p.b,p.a-10);},problem);
   await page.waitForTimeout(170);
   const source=await page.evaluate(()=>({scene:document.getElementById('hint-scene').getBoundingClientRect().toJSON(),rings:hintCircles.map(e=>e.getBoundingClientRect().toJSON())}));
   for(const r of source.rings)assert(r.left>=source.scene.left-1&&r.right<=source.scene.right+1,JSON.stringify({width,problem,r,scene:source.scene}));
   const target=await page.evaluate(p=>{clearHunterHintTimers();const ids=Array.from({length:p.b},(_,i)=>'hdt'+(10-p.b+i));hMoveDashToDots(ids);return ids.map((id,i)=>({dot:document.getElementById(id).getBoundingClientRect().toJSON(),ring:hintCircles[i].getBoundingClientRect().toJSON()}));},problem);
   for(const {dot,ring} of target)assert(Math.abs(dot.left+dot.width/2-ring.left-ring.width/2)<1&&Math.abs(dot.top+dot.height/2-ring.top-ring.height/2)<1,JSON.stringify({width,problem,dot,ring}));
   for(let i=0;i<target.length;i++)for(let j=i+1;j<target.length;j++){const a=target[i].ring,c=target[j].ring;assert(a.right+3<=c.left||c.right+3<=a.left||a.bottom+3<=c.top||c.bottom+3<=a.top,JSON.stringify({width,problem,a,c}));}
  }
  console.log('PASS',width,pairs.length,'problems: source bounds, target centers, >=3px circle gaps');
  await page.evaluate(()=>{clearHunterHintTimers();hintP=sess.queue[0];hintVisible=true;hintStartProblem();hjk1(18,9,8);});await page.waitForTimeout(200);
  if(process.env.QA_SHOTS)await page.screenshot({path:`${process.env.QA_SHOTS}/hunter-hint-after-${width}.png`,fullPage:true});
  await page.locator('#hint-btn1').click();await page.waitForTimeout(100);
  if(width<960)continue;
  await page.waitForFunction(()=>HunterBattle.snapshot()?.visible);
  await page.evaluate(()=>{HunterBattle.answer(true);sess.results=[{p:sess.queue[0],el:1000,ok:true}];sess.idx=1;showP();});const before=Date.now();
  assert(await page.locator('#hunter-battle.is-finishing').isVisible());assert.equal(await page.locator('.battle-finale strong').innerText(),'コースクリア！');assert.match(await page.locator('.battle-finale span').innerText(),/きずな/);
  await page.waitForTimeout(500);if(process.env.QA_SHOTS)await page.screenshot({path:`${process.env.QA_SHOTS}/hunter-clear-after-${width}.png`});
  await page.waitForFunction(()=>document.getElementById('result').classList.contains('on'));assert(Date.now()-before<2000);assert.equal(await page.locator('.is-finishing').count(),0);
  console.log('PASS finish',width,Date.now()-before,'ms');
 }
 await page.setViewportSize({width:1280,height:720});
 async function finishCourse(){
  await page.waitForFunction(()=>HunterBattle.snapshot()?.visible);
  await page.evaluate(()=>{HunterBattle.answer(true);sess.results=[{p:sess.queue[0],el:1000,ok:true}];sess.idx=1;showP();finish();});
 }
 await start();await finishCourse();await page.locator('#battle-skip').click();assert(await page.locator('#result').isVisible());
 assert.equal(await page.locator('.is-finishing').count(),0);
 await start();await finishCourse();await page.evaluate(()=>show('home'));await page.waitForTimeout(1600);
 assert(await page.locator('#home').isVisible());assert.equal(await page.locator('#battle-skip').isVisible(),false);
 await start();await finishCourse();await page.setViewportSize({width:390,height:844});
 await page.waitForFunction(()=>document.getElementById('result').classList.contains('on'));
 assert.equal(await page.locator('.is-finishing').count(),0);
 await page.setViewportSize({width:1280,height:720});await start();
 await page.evaluate(()=>{learningPrefs.battle='quiet';HunterBattle.sync();});await finishCourse();const quietStart=Date.now();
 await page.waitForFunction(()=>document.getElementById('result').classList.contains('on'));assert(Date.now()-quietStart<800);
 await start();await page.evaluate(()=>{learningPrefs.battle='off';HunterBattle.sync();sess.results=[{p:sess.queue[0],el:1000,ok:true}];sess.idx=1;showP();});
 assert(await page.locator('#result').isVisible());assert.equal(await page.locator('.is-finishing').count(),0);
 console.log('PASS: skip, repeated finish, navigation/resize cancellation, quiet and off');
 assert.deepEqual(errors,[]);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
