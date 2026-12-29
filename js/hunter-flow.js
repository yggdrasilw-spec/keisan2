// Choose the subtraction kind first, then a clearly named practice course.
(function () {
  document.addEventListener('DOMContentLoaded', function () {
    var home=document.getElementById('home');
    var course=home.querySelector('.hunter-course-panel'), departure=home.querySelector('.hunter-departure-panel');
    var menu=document.createElement('dialog');menu.id='hunter-menu';menu.className='hunter-menu';
    menu.innerHTML='<div class="page-head"><h2>メニュー</h2><button type="button" class="bkbtn">とじる ✕</button></div>';
    document.body.appendChild(menu);menu.querySelector('button').onclick=function(){menu.close();};
    ['.hunter-navigation','.hunter-raid-details','.hunter-shop-link'].forEach(function(selector){var el=home.querySelector(selector);if(el)menu.appendChild(el);});
    menu.addEventListener('click',function(e){if(e.target===menu)menu.close();});
    var menuButton=document.createElement('button');menuButton.className='hunter-collection-link';menuButton.textContent='☰ メニュー';menuButton.onclick=function(){menu.showModal();};home.querySelector('.hunter-heading').appendChild(menuButton);
    var activity=document.createElement('section');activity.className='hunter-activity-panel';activity.hidden=true;
    activity.setAttribute('aria-labelledby','hunter-activity-title');
    activity.innerHTML='<div class="page-head"><button type="button" class="bkbtn" id="hunter-course-back">← もどる</button><div><h2 id="hunter-activity-title">れんしゅうを えらぼう</h2><p id="hunter-activity-course"></p></div></div><div class="hunter-practice-cards"></div><div class="hunter-extra-heading">さらに ちょうせん</div>';
    course.after(activity);departure.hidden=true;
    function openCourses(focus){course.hidden=false;activity.hidden=true;if(focus)home.querySelector('.mc.msel').focus();}
    function openPractice(focus){
      course.hidden=true;activity.hidden=false;
      document.getElementById('hunter-activity-course').textContent=document.getElementById('hunter-selected-course').textContent;
      var total=buildP(gSt.mode).length,weak=filtP(gSt.mode,'weak').length;
      document.getElementById('hunter-course-20').querySelector('small').textContent=total<20?'このコースは '+total+'もん':'20もん チャレンジ';
      document.getElementById('hunter-course-all').querySelector('small').textContent=total+'もん ぜんぶ チャレンジ';
      var weakButton=document.getElementById('hunter-course-weak');weakButton.querySelector('small').textContent=weak?weak+'もん（まだ・にがて）':'にがてな もんだいは ないよ';weakButton.disabled=!weak;
      document.getElementById('hunter-course-kotsu').hidden=gSt.mode!=='no'&&gSt.mode!=='borrow';
      if(focus)document.getElementById('hunter-course-back').focus();
    }
    [['kotsu','💡','こまかくわけて','ひく数・ひかれる数ごとに れんしゅう'],['20','🎯','20もん',''],['all','📚','ぜんぶ',''],['weak','💪','にがて','']].forEach(function(item){
      var button=document.createElement('button');button.type='button';button.id='hunter-course-'+item[0];button.className='hunter-practice-card';
      button.innerHTML='<span class="hunter-practice-icon">'+item[1]+'</span><span><strong>'+item[2]+'</strong><small>'+item[3]+'</small></span><b aria-hidden="true">›</b>';
      button.onclick=function(){
        if(item[0]==='kotsu'){showKotsuHome(gSt.mode);return;}
        // A child's explicit course choice replaces a previous distributed lesson cap.
        hunterQuestionLimit=null;hunterPresetTimeLimit=0;window.__hunterPresetPending=false;
        selFilt(item[0]==='weak'?'weak':'all');start(item[0]==='20'?20:'all');
      };activity.querySelector('.hunter-practice-cards').appendChild(button);
    });
    document.getElementById('hunter-course-back').onclick=function(){openCourses(true);};
    var oldSelMode=selMode;selMode=function(mode){oldSelMode(mode);openPractice(true);};
    var oldShow=show;show=function(screen){if(screen!=='home')menu.close();var result=oldShow(screen);if(screen==='home')openCourses(false);return result;};
    document.querySelector('#kotsu-home .bkbtn').onclick=function(){show('home');openPractice(true);};
    var oldStartSession=startSession;startSession=function(ps,limit,borrowRound){
      oldStartSession(ps,limit,borrowRound);
      if(!sess.borrowRound)document.getElementById('res-back').onclick=function(){show('home');openPractice(true);};
    };
    var oldEndSess=endSess;endSess=function(){var result=oldEndSess();if(home.classList.contains('on'))openPractice(true);return result;};
    var challenges=document.getElementById('hunter-challenge-launch');
    if(challenges)activity.appendChild(challenges);
    departure.querySelector('h2').textContent='れんしゅうを えらぼう';
    var teacher=document.getElementById('hunter-teacher-presets'),teacherDetails=document.createElement('details');teacherDetails.className='hunter-teacher-settings';
    teacherDetails.innerHTML='<summary>先生用：出題設定・配布URL</summary><p>児童に配る練習の設定です。コース画面では、児童が選んだ問題数で始まります。</p>';
    document.getElementById('settings').appendChild(teacherDetails);teacherDetails.appendChild(teacher);
    // Group long settings pages into a desktop workspace, with natural phone scrolling.
    ['settings','advanced-settings'].forEach(function(id){
      var screen=document.getElementById(id),body=document.createElement('div');body.className='hunter-settings-body';
      Array.from(screen.children).forEach(function(child){if(!child.classList.contains('page-head'))body.appendChild(child);});screen.appendChild(body);
    });
    var advanced=document.querySelector('#advanced-settings .hunter-settings-body'),group;
    Array.from(advanced.children).forEach(function(child){
      if(!group || (child.style.fontSize==='13px' && child.style.fontWeight==='800') || child.classList.contains('learning-settings')){
        group=document.createElement('section');group.className='hunter-settings-section';advanced.appendChild(group);
      }
      group.appendChild(child);
    });
    var sections=Array.from(advanced.querySelectorAll(':scope > .hunter-settings-section'));
    var tabs=document.createElement('nav');tabs.className='hunter-settings-tabs';tabs.setAttribute('aria-label','せっていの しゅるい');advanced.prepend(tabs);
    sections.forEach(function(section,index){
      var button=document.createElement('button');button.type='button';
      var heading=section.querySelector('h2,h3') || section.firstElementChild;
      button.textContent=heading.textContent.trim();
      button.setAttribute('aria-pressed',String(index===0));section.hidden=index!==0;
      button.onclick=function(){sections.forEach(function(other,i){other.hidden=i!==index;tabs.children[i].setAttribute('aria-pressed',String(i===index));});};
      tabs.appendChild(button);
    });
  });
})();
