// Hunter-only departure and perfect-clear scenes. Ninja effects stay separate.
var countdownTimer = null;
var hunterCountdownSession = null;
var hunterPerfectTimer = null;
var hunterPerfectDone = null;
FX_DEFS.forEach(function(def) {
  if (def.key === 'fx_perfect') {
    def.label = '✦ 全問正解エフェクト';
    def.sub = '全問正解時の魔法陣・クリスタルの光';
  }
});

function hunterQuietEffects() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (typeof learningPrefs !== 'undefined' && learningPrefs.battle === 'quiet');
}

function hunterSceneMarkup(title, subtitle) {
  return '<div class="hunter-scene-stars" aria-hidden="true"></div>' +
    '<div class="hunter-scene-ring" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span><span>✧</span></div>' +
    '<div class="hunter-scene-content"><div class="hunter-scene-kicker">ひきざん 幻獣ハンター</div>' +
    '<div class="hunter-scene-crystal" aria-hidden="true"></div>' + title + subtitle + '</div>';
}

var hunterCountdownOverlay = document.createElement('div');
hunterCountdownOverlay.id = 'countdown-overlay';
hunterCountdownOverlay.className = 'hunter-session-scene';
hunterCountdownOverlay.hidden = true;
hunterCountdownOverlay.setAttribute('role', 'dialog');
hunterCountdownOverlay.setAttribute('aria-modal', 'true');
hunterCountdownOverlay.setAttribute('aria-label', '探索のカウントダウン');
hunterCountdownOverlay.innerHTML = hunterSceneMarkup(
  '<div id="countdown-num" class="hunter-countdown-num" role="status" aria-live="polite" aria-atomic="true">3</div>',
  '<p id="countdown-sub">探索の じゅんびを しよう</p>') +
  '<div class="hunter-scene-controls"><button type="button" id="hunter-countdown-skip">すぐ はじめる ›</button>' +
  '<button type="button" id="hunter-countdown-cancel">← やめる</button></div>';
document.body.appendChild(hunterCountdownOverlay);

var hunterPerfectOverlay = document.createElement('div');
hunterPerfectOverlay.id = 'hunter-perfect-overlay';
hunterPerfectOverlay.className = 'hunter-session-scene hunter-perfect-scene';
hunterPerfectOverlay.hidden = true;
hunterPerfectOverlay.setAttribute('role', 'dialog');
hunterPerfectOverlay.setAttribute('aria-modal', 'true');
hunterPerfectOverlay.setAttribute('aria-label', 'ぜんもん せいかい！');
hunterPerfectOverlay.innerHTML = hunterSceneMarkup(
  '<h2 class="hunter-perfect-title" role="status" aria-live="polite"><span>ぜんもん</span><span>せいかい！</span></h2>',
  '<p>探索 大成功！<br><small>きみの力が 幻獣たちに とどいた！</small></p>') +
  '<div class="hunter-perfect-motes" aria-hidden="true">' + Array.from({length:12}, function(_, i) {
    return '<i style="--angle:' + i * 30 + 'deg;--delay:' + i * 45 + 'ms">✦</i>';
  }).join('') + '</div><div class="hunter-scene-controls"><button type="button" id="hunter-perfect-continue">つぎへ ›</button></div>';
document.body.appendChild(hunterPerfectOverlay);

function hideCountdownOverlay() {
  clearTimeout(countdownTimer); countdownTimer = null;
  if (hunterCountdownSession) hunterCountdownSession._countingDown = false;
  hunterCountdownSession = null;
  hunterCountdownOverlay.hidden = true;
  hunterCountdownOverlay.classList.remove('hunter-departure-go');
  document.getElementById('practice').inert = false;
  document.getElementById('hunter-countdown-skip').onclick = null;
}

function beginCountdown(done) {
  hideCountdownOverlay();
  hideHunterPerfectEffect();
  if (tIv) { clearInterval(tIv); tIv = null; }
  var session = sess;
  hunterCountdownSession = session;
  session._countingDown = true;
  session.startTime = 0;
  fitEq('? － ? ＝ ？');
  document.getElementById('pctr').textContent = '0/' + session.queue.length;
  document.getElementById('pgbar').style.width = '0%';
  document.getElementById('ptimer').textContent = '0.0 秒';
  document.getElementById('fbl').textContent = '';
  document.getElementById('stk').textContent = '';
  document.getElementById('practice').inert = true;
  hunterCountdownOverlay.classList.toggle('hunter-scene-quiet', hunterQuietEffects());
  hunterCountdownOverlay.hidden = false;
  // Do not let a previous scene wipe cover the departure scene.
  var wipe = document.getElementById('scene-wipe');
  if (wipe) wipe.classList.remove('active');
  var num = document.getElementById('countdown-num');
  var sub = document.getElementById('countdown-sub');
  var skip = document.getElementById('hunter-countdown-skip');
  function launch() {
    if (hunterCountdownSession !== session) return;
    var canStart = sess === session && !session._sessionEnding && document.getElementById('practice').classList.contains('on');
    hideCountdownOverlay();
    if (canStart && done) {
      done();
      var answer = document.querySelector('#practice .abtn, #practice .cbtn, #practice canvas');
      if (answer) answer.focus({preventScroll:true});
    }
  }
  skip.onclick = launch;
  document.getElementById('hunter-countdown-cancel').onclick = function() { endSess(); };
  var step = 3;
  function tick() {
    if (hunterCountdownSession !== session || sess !== session || session._sessionEnding) { hideCountdownOverlay(); return; }
    var go = step === 0;
    num.textContent = go ? '探索開始！' : String(step);
    sub.textContent = go ? '幻獣たちに 会いにいこう！' : '探索の じゅんびを しよう';
    hunterCountdownOverlay.classList.toggle('hunter-departure-go', go);
    num.classList.remove('hunter-number-pop'); void num.offsetWidth; num.classList.add('hunter-number-pop');
    if (sfxOn) playTones(go ? [
      {freq:784,dur:.12,vol:.18,type:'sine'},
      {freq:988,dur:.14,vol:.18,type:'sine',delay:.1},
      {freq:1319,dur:.25,vol:.16,type:'sine',delay:.2}
    ] : [{freq:[523,440,392][step-1],dur:.1,vol:.14,type:'sine'}]);
    countdownTimer = setTimeout(go ? launch : tick, go ? 700 : 1000);
    step--;
  }
  tick();
  skip.focus({preventScroll:true});
}

function hideHunterPerfectEffect() {
  clearTimeout(hunterPerfectTimer); hunterPerfectTimer = null;
  hunterPerfectDone = null;
  hunterPerfectOverlay.hidden = true;
  document.getElementById('result').inert = false;
}

function showPerfectEffect(onDone) {
  hideHunterPerfectEffect();
  if (!hunterEffectEnabled('perfect')) { if (onDone) onDone(); return; }
  var session = sess;
  hunterPerfectDone = onDone;
  hunterPerfectOverlay.classList.toggle('hunter-scene-quiet', hunterQuietEffects());
  hunterPerfectOverlay.hidden = false;
  document.getElementById('result').inert = true;
  var button = document.getElementById('hunter-perfect-continue');
  function complete() {
    var next = hunterPerfectDone;
    var canContinue = sess === session && document.getElementById('result').classList.contains('on');
    hideHunterPerfectEffect();
    if (canContinue) {
      document.getElementById('res-again').focus({preventScroll:true});
      if (next) next();
    }
  }
  button.onclick = complete;
  button.focus({preventScroll:true});
  hunterPerfectTimer = setTimeout(complete, hunterQuietEffects() ? 1800 : 3800);
}

document.addEventListener('visibilitychange', function() {
  if (document.hidden && hunterCountdownSession) endSess();
});

document.addEventListener('keydown', function(event) {
  var scene = !hunterCountdownOverlay.hidden ? hunterCountdownOverlay : !hunterPerfectOverlay.hidden ? hunterPerfectOverlay : null;
  if (!scene) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    if (scene === hunterCountdownOverlay) endSess();
    else document.getElementById('hunter-perfect-continue').click();
  } else if (event.key === 'Tab') {
    var buttons = scene.querySelectorAll('button');
    var current = Array.prototype.indexOf.call(buttons, document.activeElement);
    var next = (current + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
    event.preventDefault(); buttons[next].focus();
  }
});
