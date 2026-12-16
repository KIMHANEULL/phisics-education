/* 오프닝·엔딩 영상 (data/assets.js 의 video 슬롯)
 * - SL.video.run(kind, mut): 상태를 바꾸는 일(mut)을 먼저 하고 저장한 뒤, 다음 화면을 그리기 "전에" 영상을 무대 가득 재생한다.
 *   끝나거나 건너뛰면 그때 다음 화면을 그린다. 재생 상태는 저장하지 않는다 → 재생 중 새로고침하면 영상 없이 다음 화면에서 이어진다.
 * - 영상을 쓰지 않는 경우(설정 useVideo 가 꺼짐, 경로가 비었음, 인터넷 주소)에는 지금까지와 똑같이 SL.go(mut) 로 넘어간다.
 * - 파일이 없거나 깨졌거나 재생이 막히면 조용히 건너뛴다(게임은 멈추지 않는다).
 * - 재생 중: 게임 배경음악·효과음은 페이드아웃(SL.audio.hush), 영상 소리만. 게임이 「소리 꺼짐」이면 영상도 음소거.
 * - 건너뛰기: 오른쪽 위 버튼, Space / Enter / Esc. 시작 뒤 0.5초 안의 입력과 누르고 있는 키는 받지 않는다(앞 화면에서 넘어온 연타).
 *   받지 않은 입력이 이어지는 동안에는 계속 받지 않는다(마지막으로 무시한 입력 뒤 0.3초가 지나야 건너뛸 수 있다).
 *   끝난 뒤 0.8초 동안은 Space / Enter 와 화면(#screen)의 클릭·탭을 모두 삼키고, 삼킨 입력이 이어지면 그만큼 더 삼킨다
 *   (건너뛴 그 연타·두 번 탭이 다음 화면의 버튼이나 대화의 [건너뛰기]까지 누르지 않게).
 *   영상의 [건너뛰기]는 오른쪽 아래에 둔다 — 대화 화면의 [건너뛰기](오른쪽 위)와 겹치지 않게. */
(function () {
  var SL = window.SL, h = SL.h;
  var V = { active: false, kind: null };
  var SKIP_AFTER = 500, SKIP_QUIET = 300, BLOCK_AFTER = 800, START_LIMIT = 5000;
  var cur = null, blockUntil = 0;

  /* 쓸 영상의 경로. 쓰지 않으면 '' */
  V.src = function (kind) {
    var on = true;
    try { on = SL.store.getConfig().useVideo !== false; } catch (e) { on = true; }
    if (!on) return '';
    var a = window.SL_ASSETS, g = a && typeof a === 'object' ? a.video : null, p = g && typeof g === 'object' ? g[kind] : '';
    if (typeof p !== 'string') return '';
    p = p.trim();
    if (!p || /^(https?:)?\/\//i.test(p)) return ''; // 인터넷 주소는 쓰지 않는다(오프라인 전용)
    return p;
  };

  function finish(why) {
    var c = cur;
    if (!c) return;
    cur = null; V.active = false; V.kind = null; V.last = why;
    clearTimeout(c.timer);
    try { c.video.pause(); c.video.removeAttribute('src'); c.video.load(); } catch (e) { /* 무시 */ }
    blockUntil = performance.now() + BLOCK_AFTER;
    SL.audio.hush(false);
    if (why !== 'abort') {
      // 한 장면도 나오지 못하고 끝났으면(파일 없음·깨짐·재생 막힘) 영상이 없을 때와 똑같이 와이프 전환으로 넘어간다
      if (!c.played && SL.go(function () {})) { /* SL.go 가 저장하고 다시 그린다 */ }
      else { try { SL.render(); } catch (e) { console.error(e); } }
      SL.ui.guard(); // 영상이 끝난 순간의 연타가 다음 화면의 주 버튼을 누르지 않게
    }
    c.box.classList.add('out');
    setTimeout(function () { if (c.box.parentNode) c.box.parentNode.removeChild(c.box); }, why === 'abort' ? 0 : 320);
  }
  function canSkip() { return !!cur && performance.now() >= cur.okAt; }
  /* 아직 받을 수 없는 때의 입력은 버리고, 그 연타가 잦아들 때까지 기다린다 */
  V.skip = function () {
    if (!cur) return;
    if (canSkip()) finish('skip');
    else cur.okAt = Math.max(cur.okAt, performance.now() + SKIP_QUIET);
  };
  /* 이 창이 물러날 때(다른 창이 이어받음): 화면을 다시 그리지 않고 영상만 치운다 */
  V.abort = function () { finish('abort'); };

  /* 받아들였으면 true */
  V.run = function (kind, mut) {
    var src = V.src(kind);
    if (!src) return SL.go(mut); // 영상 없음: 지금까지의 흐름 그대로
    if (V.active || SL.busy()) return false;
    var video = h('video', { playsinline: '', preload: 'auto', 'data-video': kind, tabindex: '-1' });
    var skip = h('button.btn.ghost.cine-skip', { type: 'button', 'data-act': 'video-skip', 'aria-label': '영상 건너뛰기' }, '건너뛰기 ▶▶');
    var box = h('div#cine', { 'data-kind': kind }, video, skip);
    cur = { box: box, video: video, okAt: performance.now() + SKIP_AFTER, timer: null, played: false };
    V.active = true; V.kind = kind; V.last = null;
    try { mut(); SL.save(); } catch (e) { console.error(e); }
    SL.fx.clear();
    SL.ui.closeModal(); SL.ui.toggleTeacher(false);
    SL.audio.hush(true);
    video.muted = !!SL.audio.muted;
    video.addEventListener('ended', function () { finish('ended'); });
    video.addEventListener('error', function () { finish('error'); }); // 파일 없음·깨진 파일
    video.addEventListener('playing', function () { if (cur && cur.video === video) { clearTimeout(cur.timer); cur.played = true; box.classList.add('on'); } });
    skip.addEventListener('click', function () { V.skip(); });
    document.getElementById('stage').appendChild(box);
    cur.timer = setTimeout(function () { if (cur && cur.video === video) finish('timeout'); }, START_LIMIT); // 끝내 시작하지 못하면 넘어간다
    video.src = src; // 재생 직전에만 읽기 시작한다
    try {
      var p = video.play();
      if (p && p.then) p.then(null, function () { if (cur && cur.video === video) finish('blocked'); });
    } catch (e) { finish('blocked'); }
    return true;
  };

  /* 재생 중의 키 입력은 여기서 모두 가로챈다(아래 화면의 주 버튼·교사 메뉴로 가지 않게) */
  function onKey(e) {
    var go = e.key === ' ' || e.key === 'Enter' || e.key === 'Escape';
    if (V.active) {
      e.stopPropagation();
      if (e.key === 'f' || e.key === 'F') { if (e.type === 'keydown' && !e.repeat) SL.ui.fullscreen(); return; }
      if (e.key !== 'F11' && e.key !== 'F5' && e.key !== 'F12') e.preventDefault();
      if (e.type === 'keydown' && go && !e.repeat) V.skip();
      return;
    }
    // 방금 끝났다: 같은 연타의 Space / Enter 를 삼킨다
    if (go && e.key !== 'Escape' && performance.now() < blockUntil) {
      e.stopPropagation(); e.preventDefault();
      if (e.type === 'keydown') blockUntil = performance.now() + BLOCK_AFTER;
    }
  }
  /* 방금 끝났다: 화면의 클릭·탭도 삼킨다(누를 때마다 막는 시간이 늘어난다). 교사 메뉴·모달은 막지 않는다 */
  function onTap(e) {
    if (V.active || performance.now() >= blockUntil) return;
    var t = e.target;
    if (!t || !t.closest || !t.closest('#screen')) return;
    e.stopPropagation(); e.preventDefault();
    if (e.type === 'pointerdown') blockUntil = performance.now() + BLOCK_AFTER;
  }
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'].forEach(function (ev) {
    document.addEventListener(ev, onTap, { capture: true, passive: false });
  });
  V.blocking = function () { return !V.active && performance.now() < blockUntil; };
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('keyup', onKey, true);

  SL.video = V;
})();
