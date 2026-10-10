const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.HUNTER_BROWSER?{executablePath:process.env.HUNTER_BROWSER}:{channel:'msedge'})});
 try {
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',r=>r.abort());
  await page.goto(`http://127.0.0.1:${process.env.QA_PORT||8874}/hikizan_hunter.html`);
  await page.evaluate(()=>{document.getElementById('start-screen').remove();sfxOn=false;voiceOn=false;learningPrefs.recite='off';learningPrefs.battle='off';setFx('fx_wipe',false);setFx('fx_medal',false);setFx('fx_evolution',false);});
  const start=()=>page.evaluate(()=>{show('home');gSt.mode='no';gSt.filt='all';startSession([{a:5,b:2,ans:3}],1);});
  await start();
  assert.equal(await page.locator('#countdown-num').innerText(),'3');
  assert.deepEqual(await page.evaluate(()=>({time:sess.startTime,timer:tIv,counting:sess._countingDown,inert:document.getElementById('practice').inert})),{time:0,timer:null,counting:true,inert:true});
  await page.evaluate(()=>{showP();setAnswerMode('calc');chk(3,null,sess.queue[0]);});
  assert.equal(await page.evaluate(()=>sess.results.length),0);
  assert.equal(await page.evaluate(()=>sess.startTime),0);
  await page.waitForFunction(()=>document.getElementById('countdown-num').textContent==='2');
  await page.waitForFunction(()=>document.getElementById('countdown-num').textContent==='1');
  await page.waitForFunction(()=>document.getElementById('countdown-num').textContent==='探索開始！');
  assert.equal(await page.evaluate(()=>sess.startTime),0);
  await page.waitForFunction(()=>!sess._countingDown);
  assert(await page.evaluate(()=>sess.startTime>0 && !document.getElementById('practice').inert));
  await page.evaluate(()=>endSess());
  await start();await page.locator('#hunter-countdown-cancel').click();
  assert(!await page.locator('#countdown-overlay').isVisible());
  await page.waitForTimeout(3900);
  assert.equal(await page.evaluate(()=>sess.startTime),0);
  assert(!await page.locator('#practice').isVisible());
  // Replacement sessions never receive the abandoned countdown's callback.
  await start();await start();await page.locator('#hunter-countdown-skip').click();
  assert(await page.evaluate(()=>sess.startTime>0));
  await page.evaluate(()=>{setFx('fx_perfect',true);chk(3,null,sess.queue[0]);clearNextQuestionTimer();sess.idx++;showP();});
  assert(await page.locator('#hunter-perfect-overlay').isVisible());
  assert(!await page.locator('#perfect-overlay').isVisible());
  assert.equal(await page.evaluate(()=>document.getElementById('result').inert),true);
  for(const [width,height] of [[1280,720],[390,844],[360,640],[844,390]]){
   await page.setViewportSize({width,height});
   const geometry=await page.locator('.hunter-perfect-title').boundingBox();
   assert(geometry.x>=0&&geometry.x+geometry.width<=width);
   const button=await page.locator('#hunter-perfect-continue').boundingBox();assert(button.y+button.height<=height);
   await page.screenshot({path:`tests/hunter-perfect-${width}.png`});
  }
  let awardCalls=0;await page.exposeFunction('recordAward',()=>awardCalls++);
  await page.evaluate(()=>showPerfectEffect(()=>window.recordAward()));
  await page.locator('#hunter-perfect-continue').click();await page.waitForTimeout(50);assert.equal(awardCalls,1);
  await page.evaluate(()=>showPerfectEffect(()=>window.recordAward()));await page.waitForFunction(()=>document.getElementById('hunter-perfect-overlay').hidden);await page.waitForTimeout(50);assert.equal(awardCalls,2);
  await page.evaluate(()=>showPerfectEffect(()=>window.recordAward()));await page.evaluate(()=>show('home'));await page.waitForTimeout(3900);assert.equal(awardCalls,2);
  // All correct so far is not a completed clear; a rounded 100% is not perfect either.
  await start();await page.locator('#hunter-countdown-skip').click();
  await page.evaluate(()=>{sess.queue.push({a:6,b:2,ans:4});chk(3,null,sess.queue[0]);clearNextQuestionTimer();endSess();});
  assert(!await page.locator('#hunter-perfect-overlay').isVisible());
  await start();await page.locator('#hunter-countdown-skip').click();
  await page.evaluate(()=>{sess.queue=Array.from({length:201},()=>({a:5,b:2,ans:3}));sess.results=sess.queue.map((p,i)=>({p,ok:i>0,el:100}));finish();});
  assert(!await page.locator('#hunter-perfect-overlay').isVisible());
  await start();await page.locator('#hunter-countdown-skip').click();
  await page.evaluate(()=>{setFx('fx_perfect',false);chk(3,null,sess.queue[0]);clearNextQuestionTimer();sess.idx++;showP();});
  assert(!await page.locator('#hunter-perfect-overlay').isVisible());
  await page.evaluate(()=>{show('home');kSt.kind='no';kSt.axis='top';kSt.num=5;kSt.filt='all';kStart();});
  assert(await page.locator('#countdown-overlay').isVisible());await page.locator('#hunter-countdown-skip').click();assert(await page.evaluate(()=>sessMode.startsWith('kotsu')&&sess.startTime>0));
  // Challenge metadata and its 2-second clock begin after departure, not during it.
  await page.evaluate(()=>{show('home');hunterChallengeAccess=()=>({open:true});startHunterChallenge('shinsoku');});
  await page.waitForTimeout(2300);assert.equal(await page.evaluate(()=>sess.results.length),0);assert.equal(await page.evaluate(()=>sess.startTime),0);
  await page.locator('#hunter-countdown-skip').click();assert.equal(await page.evaluate(()=>sess.hunterChallenge),'shinsoku');assert(await page.evaluate(()=>sess.startTime>0&&!sess._sessionEnding));
  await page.evaluate(()=>{setFx('fx_perfect',true);sess.queue=[sess.queue[0]];const p=sess.queue[0];chk(p.ans,null,p);clearNextQuestionTimer();sess.idx++;showP();});
  assert(await page.locator('#hunter-perfect-overlay').isVisible());await page.locator('#hunter-perfect-continue').click();
  await page.evaluate(()=>{show('home');startHunterChallenge('shinsoku');});await page.keyboard.press('Escape');await start();await page.locator('#hunter-countdown-skip').click();
  assert.equal(await page.evaluate(()=>sessMode),'normal');assert.equal(await page.evaluate(()=>!!sess.hunterChallenge),false);
  await page.emulateMedia({reducedMotion:'reduce'});await start();assert(await page.locator('#countdown-overlay').evaluate(el=>el.classList.contains('hunter-scene-quiet')));
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:'tests/hunter-countdown-390.png'});
  await page.locator('#hunter-countdown-cancel').click();
  assert.deepEqual(errors,[]);
  console.log('PASS: departure timing, cancellation, restart, answer guard, four sizes, perfect callbacks, partial/wrong clears, FX settings, kotsu, timed challenge and reduced motion');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
