// Battle observes accepted learning events; it never changes scoring or timing.
(function () {
  'use strict';
  var state=null, root, left, right, hp, name, caption, skip, result, finalePanel;
  var animation=null, raf=0, syncRaf=0, finishTimer=0, preludeTimer=0, pending=null, unavailable=false;
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function mode(){return ['normal','quiet','off'].indexOf(learningPrefs.battle)>=0?learningPrefs.battle:'normal';}
  function quiet(){return mode()==='quiet'||reduced.matches;}
  function practiceOn(){return document.getElementById('practice').classList.contains('on');}
  function active(){return state&&state.session===sess&&practiceOn();}
  function endless(){return sess.hunterChallenge==='mugen';}
  function speed(){return sess.hunterChallenge==='shinsoku'||sess.hunterChallenge==='super';}
  function training(){return sessMode.indexOf('kotsu')===0;}
  function choose(slot){
    var def=endless()?HunterBattleRoster.encounter(gSt.mode,slot||0):HunterBattleRoster.resolve(sess,sessMode,gSt.mode,kSt);
    return def?[def.key,def.name,def.place]:null;
  }
  function stage(){
    var total=typeof getUnlockedAchievementCount==='function'?getUnlockedAchievementCount().totalOn:0;
    var index=0;ACH_STAGES.forEach(function(s,i){if(total>=s.min)index=i;});return index+1;
  }
  function begin(){
    if(!sess||!Array.isArray(sess.queue)||!sess.queue.length)return;
    if(state&&state.session===sess)return;
    cancel(true);
    var enemy=choose(0);if(!enemy)return;
    state={session:sess,total:sess.queue.length,progress:0,streak:0,kills:0,stage:stage(),seen:new Set(),
      enemy:enemy,enemySlot:0,hp:100,outcome:'',ended:false};
    if(result)result.hidden=true;
  }
  function infiniteSlot(n){var cycle=Math.floor(n/20),within=n%20;return cycle*4+Math.floor(within/5);}
  function update(){
    if(!state)return;
    name.textContent=state.enemy[1];hp.style.width=state.hp+'%';
    caption.textContent=state.outcome==='win'?(training()?'幻獣がうなずいた！':'幻獣ときずなを結んだ！'):state.outcome==='retreat'?'探索を終えよう':
      endless()?'撃破 '+state.kills+'体':state.streak>=5?'きずなの光':state.streak>=3?'光の結晶':'Lv.'+state.stage+' ハンター';
    root.dataset.enemy=state.enemy[0];root.dataset.stage=state.stage;
    root.dataset.hp=state.hp;root.dataset.kills=state.kills;
    root.dataset.action=animation?animation.type:'idle';
  }
  function advanceEnemy(){
    if(!endless())return;
    var slot=infiniteSlot(state.progress);
    if(slot!==state.enemySlot){state.enemySlot=slot;state.enemy=choose(slot);state.hp=100;}
  }
  function question(){begin();if(!state)return;advanceEnemy();sync();update();}
  function prepare(){begin();if(state&&mode()!=='off'){HunterBattleArt.sheet('hero',state.stage);HunterBattleArt.sheet(state.enemy[0],1);}}
  function answer(ok){
    begin();if(!state||state.ended||state.seen.has(sess.idx))return;
    state.seen.add(sess.idx);state.streak=ok?state.streak+1:0;
    // A terminal miss in a record challenge is not a completed question.
    if(ok||(!endless()&&!speed())){
      state.progress++;
      if(endless()){
        var inEnemy=(state.progress-1)%5+1;state.hp=100-inEnemy*20;
        if(inEnemy===5)state.kills++;
      }else{state.hp=Math.max(0,100*(1-state.progress/state.total));}
    }
    react(ok?state.streak>=5?'clone':state.streak>=3?'throw':'slash':'hurt');update();
  }
  function miss(){if(!active()||state.ended)return;state.streak=0;react('hurt');update();}
  function answerDelay(){return root&&!root.hidden&&!quiet()&&animation?Math.max(0,animation.start+animation.duration-performance.now())+180:0;}
  function react(type){
    if(pending)return;
    if(!root||root.hidden){animation=null;return;}
    animation={type:type,start:performance.now(),duration:quiet()?230:type==='clone'?1100:850};
    update();startDraw();
  }
  function blockers(){var staticHint=document.getElementById('hint-static-box'),soroban=document.getElementById('hint-soroban-box');return hintVisible||recitationActive()||document.hidden||(staticHint&&!staticHint.hidden)||(soroban&&soroban.style.display==='block');}
  function intersects(a,b){return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;}
  function sync(){
    if(!root)return;
    var practice=document.getElementById('practice'),panel=document.querySelector('.practice-answer-panel');
    practice.classList.remove('battle-layout');practice.style.removeProperty('--battle-offset');
    var ready=state&&active()&&mode()!=='off'&&HunterBattleArt.sheet('hero',state.stage)&&HunterBattleArt.sheet(state.enemy[0],1);
    var allowed=!!ready&&!unavailable&&active()&&mode()!=='off'&&!blockers()&&innerWidth>=960&&innerHeight>=540&&innerWidth/innerHeight>4/3;
    if(allowed){
      var base=panel.getBoundingClientRect(),offset=Math.round(innerWidth/2-(base.left+base.width/2));
      var wing=innerWidth>=1500&&innerHeight>=850?256:192,margin=wing===256?28:12;
      var central={left:base.left+offset,right:base.right+offset,top:base.top,bottom:base.bottom};
      allowed=central.left>=wing+margin+18&&central.right<=innerWidth-wing-margin-18&&base.bottom<=innerHeight-20;
      if(allowed){
        practice.style.setProperty('--battle-offset',offset+'px');practice.classList.add('battle-layout');
        // Verify every visible learning control against both side zones.
        var zones=[{left:margin,right:margin+wing,top:innerHeight-64-(wing===256?326:252),bottom:innerHeight-64},
          {left:innerWidth-margin-wing,right:innerWidth-margin,top:innerHeight-64-(wing===256?326:252),bottom:innerHeight-64}];
        allowed=Array.from(practice.querySelectorAll('#pcard,#agrid,#calcgrid,#hw-area,.practice-hint-panel')).every(function(el){
          var r=el.getBoundingClientRect();return !r.width||!r.height||zones.every(function(z){return !intersects(r,z);});
        });
      }
    }
    if(!allowed){practice.classList.remove('battle-layout');practice.style.removeProperty('--battle-offset');}
    var wasHidden=root.hidden;root.hidden=!allowed;
    if(!allowed){
      animation=null;stopDraw();if(pending)complete();
    }else{
      var width=innerWidth>=1500&&innerHeight>=850?256:192;
      [left,right].forEach(function(canvas){if(canvas.width!==width){canvas.width=width;canvas.height=width*9/8;}});
      if(wasHidden)animation=null;
      update();draw(performance.now());if(!quiet()||animation)startDraw();
    }
  }
  function scheduleSync(){if(!syncRaf)syncRaf=requestAnimationFrame(function(){syncRaf=0;safe(sync);});}
  function stopDraw(){if(raf)cancelAnimationFrame(raf);raf=0;}
  function startDraw(){if(!raf&&!root.hidden)raf=requestAnimationFrame(tick);}
  function tick(now){raf=0;safe(function(){if(root.hidden)return;draw(now);if(!quiet()||animation)startDraw();});}
  function scenery(c,place){
    var r=HunterBattleArt.rect,p=HunterBattleArt.poly;
    c.clearRect(0,0,96,108);
    // Scenery stays in each wing; there is no full-screen background.
    if(place==='stars'){
      p(c,'#cbd5dd',[[0,96],[18,77],[37,85],[56,69],[77,82],[96,76],[96,100]]);
      [14,33,65,84].forEach(function(x,i){HunterBattleArt.star(c,x,24+i%2*18,'#bdc5df');});
      p(c,'#a8b4c6',[[4,59],[15,55],[24,59],[18,68],[10,66]]);
      p(c,'#a8b4c6',[[73,54],[83,50],[93,54],[87,62],[78,60]]);
      r(c,'#dde1ee',8,57,11,2);r(c,'#dde1ee',78,52,10,2);
    }else if(place==='forest'){
      // Ancient broadleaf trees, roots and luminous moss frame the clearing.
      [5,80].forEach(function(x,i){
        r(c,'#879880',x,30,9,69);r(c,'#bdc6a0',x+2,35,3,58);
        p(c,'#879880',[[x+4,92],[x-5,99],[x+19,99],[x+9,89]]);
        p(c,i?'#91b2a1':'#759988',[[x-16,35],[x-11,22],[x,22],[x+5,12],[x+18,18],[x+25,31],[x+21,43],[x-9,45]]);
        p(c,'#adc8aa',[[x-10,30],[x-5,23],[x+5,24],[x+13,19],[x+19,29],[x+8,34]]);
      });
      p(c,'#acbda2',[[0,97],[12,86],[25,89],[32,95],[61,93],[80,84],[96,93],[96,100]]);
      [12,26,76,86].forEach(function(x,i){r(c,'#a2d6bd',x,94-i%2*5,3,2);});
    }else if(place==='sea'){
      p(c,'#cadbdc',[[0,64],[22,60],[45,64],[70,59],[96,63],[96,99],[0,99]]);
      [68,79,90].forEach(function(y){for(var x=4;x<96;x+=25)r(c,'#9dbfc4',x,y+(x%3),14,2);});
      p(c,'#a5b8af',[[0,99],[0,91],[11,83],[24,92],[28,99]]);p(c,'#a5b8af',[[73,99],[82,88],[96,83],[96,99]]);
    }else if(place==='mountain'){
      p(c,'#b4c2c2',[[0,97],[9,65],[25,76],[39,44],[60,76],[74,56],[96,83],[96,100]]);
      p(c,'#dde2d7',[[30,58],[39,44],[49,60],[41,57],[36,62]]);
      [[8,86],[80,82]].forEach(function(v){p(c,'#94bac7',[[v[0],v[1]+12],[v[0]-4,v[1]],[v[0]+2,v[1]-10],[v[0]+7,v[1]],[v[0]+5,v[1]+12]]);r(c,'#d6ede5',v[0],v[1]-5,2,12);});
    }else{
      p(c,'#bec6bc',[[0,96],[11,65],[22,75],[32,55],[48,82],[66,66],[82,79],[96,69],[96,100]]);
      p(c,'#e1e1cd',[[26,65],[32,55],[40,68],[33,65],[30,70]]);
    }
    r(c,'#78836c',0,99,96,2);r(c,'#b4b299',0,101,96,5);r(c,'#d6cab0',0,106,96,2);
    for(var j=0;j<8;j++)r(c,'#939c7a',j*13+2,96-j%3,3,3+j%3);
  }
  function effect(c,type,t,target){
    var art=HunterBattleArt, col=state.stage>=3?'#95dfff':'#f4d684';
    if(type==='smoke'){
      for(var i=0;i<8;i++){
        var x=23+(i*17)%53,y=83-Math.round(t*26)-(i%3)*8,s=6+Math.round(t*10);
        c.globalAlpha=1-t*.8;art.rect(c,i%2?'#b1b7b0':'#e0e1d1',x,y,s,s);art.rect(c,'#c9cec4',x+2,y-3,s-2,3);
      }c.globalAlpha=1;return;
    }
    if(t>.8)return;
    if(type==='throw'){
      for(var n=0;n<3;n++)art.star(c,54+Math.round(t*22)-n*8,54+n*8,col);
    }else if(type==='slash'||type==='clone'||type==='win'){
      art.poly(c,col,[[34,37],[55,49],[73,77],[66,73],[49,50]]);
      art.poly(c,'#fcf6da',[[39,42],[53,51],[66,68],[63,64]]);
      if(type==='clone')art.poly(c,'#97c4d2',[[29,68],[52,59],[73,42],[61,58],[34,73]]);
    }else if(type==='hurt'&&target){
      art.poly(c,'#ddba7b',[[42,55],[47,46],[49,55],[58,56],[49,59],[47,67],[44,59],[36,57]]);
    }
  }
  function draw(now){
    if(!state||!left||!right)return;
    var type=animation?animation.type:'idle',t=animation?Math.min(1,(now-animation.start)/animation.duration):0;
    if(animation&&t>=1){
      animation=null;if(pending){complete();return;}type='idle';update();
    }
    var frame=type==='idle'?(quiet()?0:Math.floor(now/280)%4):Math.min(3,Math.floor(t*4));
    [left,right].forEach(function(canvas,i){
      var c=canvas.getContext('2d');if(!c)throw new Error('Battle canvas unavailable');
      c.imageSmoothingEnabled=false;c.save();c.scale(canvas.width/96,canvas.width/96);scenery(c,state.enemy[2]);c.restore();
      // Integer 2x/3x (3x/4x on large screens) at the CSS display boundary.
      var hero=i===0,pose=type;
      if(type==='hurt')pose=hero?'hurt':'slash';
      else if(type==='win'){
        pose=t<.22?(hero?'slash':'hurt'):hero?'win':training()?'bow':'defeat';
        frame=t<.22?Math.min(3,Math.floor(t/.22*4)):Math.min(3,Math.floor((t-.22)/.45*4));
      }
      else if(type==='retreat')pose=hero?'smoke':'idle';
      else if(!hero)pose=type==='idle'?'idle':state.hp===0?'defeat':'hurt';
      var kind=hero?'hero':state.enemy[0];
      var scale=canvas.width===256?(hero?3:4):(hero?2:3);
      var x=Math.round((canvas.width-64*scale)/2),y=Math.round(canvas.width*99/96-58*scale);
      if(hero&&speed()&&type!=='idle'&&type!=='win'&&type!=='retreat'&&!quiet()){
        c.globalAlpha=.25;HunterBattleArt.draw(c,kind,state.stage,pose,frame,x-5*scale,y,scale,false);c.globalAlpha=1;
      }
      if(hero&&type==='clone'&&!quiet()){
        c.globalAlpha=.3;HunterBattleArt.draw(c,kind,state.stage,'slash',frame,x-8*scale,y-2*scale,scale,false);
        c.globalAlpha=.45;HunterBattleArt.draw(c,kind,state.stage,'slash',frame,x+8*scale,y-scale,scale,false);c.globalAlpha=1;
      }
      if(hero&&state.stage>=3&&!quiet()&&type==='idle'){
        for(var j=0;j<5;j++)HunterBattleArt.rect(c,state.stage===4?'#dcc27f':'#a1c6c5',x+(14+j*8)*scale,y+(50-Math.floor((now/160+j*9)%42))*scale,scale,scale);
      }
      // Bounding boxes normalize wings, horns and tails inside a 64px cell.
      c.save();
      if(!hero&&type==='win'&&!training()&&t>.3){c.globalAlpha=Math.max(0,1-(t-.3)/.65);}
      HunterBattleArt.draw(c,kind,state.stage,pose,frame,x,y,scale,!hero);c.restore();
      if(!hero&&type==='win'&&!training()){
        for(var light=0;light<7;light++)HunterBattleArt.star(c,x+(10+light*7)*scale,y+(48-t*34-light%3*8)*scale,'#ffe6a0');
      }
      c.save();c.scale(canvas.width/96,canvas.width/96);
      if(type==='retreat'&&hero)effect(c,'smoke',t,true);
      else if(type!=='idle'&&(type!=='win'||t<.25))effect(c,type,t,hero);
      c.restore();
    });
  }
  function complete(){
    if(!pending)return;
    var p=pending;pending=null;clearTimeout(finishTimer);clearTimeout(preludeTimer);finishTimer=0;animation=null;
    skip.hidden=true;root.classList.remove('is-finishing');root.setAttribute('aria-hidden','true');stopDraw();
    if(p.session===sess&&practiceOn()){state.ended=true;p.done();}
  }
  function finish(completed,done){
    begin();if(!state||state.ended)return false;if(pending)return true;
    var record=endless()||speed();
    state.outcome=completed&&!endless()?'win':record?'retreat':'';
    if(completed&&!endless())state.hp=0;
    if(result){result.hidden=!record;result.textContent='出会いを達成した幻獣：'+(endless()?state.kills:completed?1:0)+'体';}
    sync();update();
    if(!state.outcome||root.hidden){state.ended=true;return false;}
    var lead=completed?0:answerDelay();pending={session:sess,done:done};
    finalePanel.querySelector('strong').textContent=state.outcome==='win'?(training()?'修行達成！':'コースクリア！'):'探索おわり！';
    finalePanel.querySelector('span').textContent=state.outcome==='win'?state.enemy[1]+'と きずなを むすんだ！':'ここまで よく がんばったね！';
    root.classList.add('is-finishing');root.removeAttribute('aria-hidden');
    function finale(){if(!pending)return;animation={type:state.outcome,start:performance.now(),duration:quiet()?350:1400};startDraw();}
    if(lead)preludeTimer=setTimeout(finale,lead);else finale();
    skip.hidden=false;skip.textContent='結果へ進む ›';
    // Watchdog also resolves when requestAnimationFrame is throttled.
    finishTimer=setTimeout(complete,lead+(quiet()?400:1550));update();startDraw();return true;
  }
  function cancel(reset){
    clearTimeout(finishTimer);clearTimeout(preludeTimer);finishTimer=0;pending=null;animation=null;stopDraw();
    if(root){root.hidden=true;root.classList.remove('is-finishing');root.setAttribute('aria-hidden','true');}if(skip)skip.hidden=true;
    var p=document.getElementById('practice');if(p){p.classList.remove('battle-layout');p.style.removeProperty('--battle-offset');}
    if(reset)state=null;
  }
  function leave(){cancel(true);}
  function safe(fn){try{return fn();}catch(e){unavailable=true;var p=pending;cancel(false);console.warn('Battle decoration disabled:',e);if(p&&p.session===sess&&practiceOn()){state.ended=true;p.done();}return false;}}
  function init(){
    root=document.createElement('div');root.id='hunter-battle';root.hidden=true;root.setAttribute('aria-hidden','true');
    root.innerHTML='<div class="battle-wing battle-wing-left"><canvas width="96" height="108"></canvas><div class="battle-caption"></div></div><div class="battle-wing battle-wing-right"><div class="battle-enemy-info"><span></span><small>探索の進みぐあい</small><div class="battle-hp"><span></span></div></div><canvas width="96" height="108"></canvas></div>';
    finalePanel=document.createElement('div');finalePanel.className='battle-finale';finalePanel.setAttribute('role','status');finalePanel.innerHTML='<strong></strong><span></span>';root.appendChild(finalePanel);
    document.body.appendChild(root);left=root.querySelector('.battle-wing-left canvas');right=root.querySelector('.battle-wing-right canvas');
    name=root.querySelector('.battle-enemy-info>span');hp=root.querySelector('.battle-hp span');caption=root.querySelector('.battle-caption');
    skip=document.createElement('button');skip.type='button';skip.id='battle-skip';skip.hidden=true;skip.onclick=complete;document.body.appendChild(skip);
    result=document.createElement('p');result.id='battle-result';result.hidden=true;document.getElementById('rs2').after(result);
    var settings=document.createElement('fieldset');settings.id='battle-settings';settings.className='learning-settings';
    settings.innerHTML='<legend>ハンターのバトル演出</legend><label>動きかた <select id="battle-mode"><option value="normal">通常</option><option value="quiet">ひかえめ</option><option value="off">オフ</option></select></label><p>横長で、両端に余白がある画面に表示します。ヒントを開いている間はお休みします。</p>';
    (document.querySelector('#settings .hunter-settings-body')||document.getElementById('settings')).appendChild(settings);
    var select=settings.querySelector('select');select.value=mode();select.onchange=function(){learningPrefs.battle=select.value;saveLearningPrefs();sync();};
    var oldShow=show;
    show=function(screen){
      var value=oldShow(screen);
      if(!practiceOn())leave();else scheduleSync();
      if(screen==='settings')select.value=mode();
      return value;
    };
    var oldQuestion=showP;
    showP=function(){if(sess._countingDown)return;var value=oldQuestion();if(practiceOn()&&!sess._sessionEnding)safe(question);return value;};
    window.addEventListener('resize',scheduleSync);document.addEventListener('visibilitychange',scheduleSync);
    window.addEventListener('hunter-battle-art-ready',scheduleSync);
    reduced.addEventListener('change',scheduleSync);
    // Watch only the controls that can hide battle; never replay hidden events.
    var observer=new MutationObserver(scheduleSync);
    ['hint-box','hint-soroban-box','hint-static-box','recitation-overlay'].forEach(function(id){var el=document.getElementById(id);if(el)observer.observe(el,{attributes:true,attributeFilter:['style','hidden','class']});});
    new ResizeObserver(scheduleSync).observe(document.querySelector('.practice-answer-panel'));
  }
  window.HunterBattle={
    prepare:function(){safe(prepare);},
    question:function(){safe(question);},answer:function(ok){safe(function(){answer(ok);});},miss:function(){safe(miss);},
    finish:function(completed,done){return safe(function(){return finish(completed,done);});},leave:function(){safe(leave);},
    answerDelay:answerDelay,sync:function(){safe(sync);},snapshot:function(){return state?{hp:state.hp,progress:state.progress,streak:state.streak,kills:state.kills,stage:state.stage,enemy:state.enemy.slice(),outcome:state.outcome,ended:state.ended,visible:!!root&&!root.hidden,action:animation?animation.type:'idle',finishing:!!pending}:null;}
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){safe(init);});else safe(init);
})();
