const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.HUNTER_BROWSER?{executablePath:process.env.HUNTER_BROWSER}:{channel:'msedge'})});try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
 await page.goto('http://127.0.0.1:8874/hikizan_hunter.html');
 await page.evaluate(()=>{document.getElementById('start-screen').remove();sfxOn=false;voiceOn=false;getFx=()=>false;learningPrefs.recite='off';learningPrefs.battle='off';});
 const finishPractice=()=>page.evaluate(()=>{if(sess._countingDown)document.getElementById('hunter-countdown-skip').click();const p=sess.queue[sess.idx];chk(p.ans,null,p);endSess();});
 for(const [width,height] of [[1366,768],[960,540],[390,844],[360,640]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>show('home'));
  assert(await page.locator('.hunter-course-panel').isVisible());assert(!await page.locator('.hunter-activity-panel').isVisible());assert(!await page.locator('.hunter-departure-panel').isVisible());
  await page.screenshot({path:`tests/flow-course-${width}.png`});
  for(const [id,mode,total] of [['cn','no',36],['ct','ten',9],['cc','borrow',45],['cm','mix',81]]){
   await page.locator('#'+id).click();assert(await page.locator('.hunter-activity-panel').isVisible());assert(!await page.locator('.hunter-course-panel').isVisible());
   assert.equal(await page.locator('#hunter-course-kotsu').isVisible(),mode==='no'||mode==='borrow');
   assert((await page.locator('#hunter-course-all small').innerText()).includes(String(total)));
   const dims=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight}));assert(dims.w<=width);if(width>=960)assert(dims.h<=height,JSON.stringify({width,height,dims}));
   await page.locator('#hunter-course-20').click();assert.equal(await page.evaluate(()=>sess.queue.length),Math.min(20,total));
   if(width===1366&&mode==='no'){
    await page.evaluate(()=>endSess());assert(await page.locator('.hunter-activity-panel').isVisible());await page.locator('#hunter-course-20').click();
    await finishPractice();await page.locator('#res-again').click();assert.equal(await page.evaluate(()=>sess.queue.length),20);
   }
   await finishPractice();await page.locator('#res-back').click();assert(await page.locator('.hunter-activity-panel').isVisible());
   await page.locator('#hunter-course-all').click();assert.equal(await page.evaluate(()=>sess.queue.length),total);
   await finishPractice();await page.locator('#res-back').click();
   await page.locator('#hunter-course-back').click();assert(await page.locator('.hunter-course-panel').isVisible());
  }
  await page.locator('#cn').click();await page.screenshot({path:`tests/flow-activity-${width}.png`});
  await page.locator('#hunter-course-kotsu').click();assert(await page.locator('#num-grid').isVisible());await page.locator('#kotsu-home .bkbtn').click();assert(await page.locator('.hunter-activity-panel').isVisible());
  await page.locator('#hunter-challenge-launch').click();assert(await page.locator('.mode-shinsoku').isDisabled());await page.keyboard.press('Escape');
 }
 await page.evaluate(()=>{show('home');gD={};buildP('no').forEach((p,i)=>{gD[gk('no',p)]={att:1,cor:i?1:0,last:{ok:i>0,el:100}};});selMode('no');});
 const weak=await page.evaluate(()=>filtP('no','weak').length);assert.equal(weak,1);await page.locator('#hunter-course-weak').click();assert.equal(await page.evaluate(()=>sess.queue.length),weak);assert.equal(await page.evaluate(()=>gSt.filt),'weak');
 await page.evaluate(()=>{endSess();const p=buildP('no')[0];gD[gk('no',p)].last={ok:true,el:100};show('home');selMode('no');});assert(await page.locator('#hunter-course-weak').isDisabled());
 await page.evaluate(()=>{endSess();show('home');selMode('no');hunterQuestionLimit=10;hunterPresetTimeLimit=5;});await page.locator('#hunter-course-20').click();assert.equal(await page.evaluate(()=>sess.queue.length),20);assert.equal(await page.evaluate(()=>hunterPresetTimeLimit),0);
 assert.equal(await page.locator('#home #hunter-teacher-presets').count(),0);assert.equal(await page.locator('#settings #hunter-teacher-presets').count(),1);
 await page.goto('http://127.0.0.1:8874/hikizan_hunter.html?preset=1&mode=borrow&count=20&time=5&answer=calc');
 await page.evaluate(()=>{document.getElementById('start-screen')?.click();});await page.waitForFunction(()=>document.getElementById('practice').classList.contains('on'));
 assert.equal(await page.evaluate(()=>sess.queue.length),20);assert.equal(await page.evaluate(()=>gSt.mode),'borrow');assert.equal(await page.evaluate(()=>hunterPresetTimeLimit),5);
 assert.deepEqual(errors,[]);console.log('PASS: visible course entries, 4 sizes × 4 modes, counts, back navigation, kotsu, weak, challenge locks, teacher separation and distributed preset');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
