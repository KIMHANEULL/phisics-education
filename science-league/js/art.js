/* 그림 슬롯(data/assets.js) · 캐릭터 움직임(리그) · 코어(보석) · 「연출 줄이기」
 * - 그림이 지정되어 있고 실제로 읽혔을 때만 그 그림을 쓴다. 비었거나 읽지 못하면 기본 그림.
 * - 캐릭터 그림 자체는 건드리지 않는다: 위치·크기·기울임·그림자·투명도만 움직인다(색 필터 없음).
 */
(function () {
  var SL = window.SL, h = SL.h;
  var art = {};
  var POSES = ['happy', 'surprised', 'sad', 'think', 'cheer', 'side', 'back'];
  var MOODS = POSES.concat(['idle', 'talk']);
  var CORE_STATES = ['intact', 'cracked', 'shard', 'lit'];
  art.POSES = POSES;

  /* ── 그림 슬롯 읽기 ── */
  var loaded = {}; // 경로 → true(읽힘) | false(실패). 아직 읽는 중이면 없음
  function cfg() { var a = window.SL_ASSETS; return a && typeof a === 'object' ? a : {}; }
  function clean(p) {
    p = typeof p === 'string' ? p.trim() : '';
    if (!p) return '';
    if (/^(https?:)?\/\//i.test(p)) { // 외부 주소는 요청하지 않는다(오프라인 전용)
      if (loaded[p] !== false) { loaded[p] = false; console.warn('[SCIENCE LEAGUE] 인터넷 주소의 그림은 쓰지 않습니다 — 기본 그림을 씁니다: ' + p); }
      return '';
    }
    return p;
  }
  function slot(group, key, sub) {
    var g = cfg()[group], v = g && typeof g === 'object' ? g[key] : '';
    if (sub != null) v = v && typeof v === 'object' ? v[sub] : '';
    return clean(v);
  }
  /* 읽힌 그림의 경로(없으면 null) */
  art.get = function (group, key, sub) { var p = slot(group, key, sub); return p && loaded[p] === true ? p : null; };
  art.pose = function (charId, pose) { return art.get('poses', charId, pose); };
  art.story = function (key) { return key ? art.get('story', key) : null; };
  art.rot = function () {
    var r = (cfg().core || {}).rot, out = [];
    if (Array.isArray(r)) r.forEach(function (p) { p = clean(p); if (p && loaded[p] === true) out.push(p); });
    return out.length >= 2 ? out : [];
  };
  function preload(p) {
    if (!p || p in loaded) return;
    var im = new Image();
    loaded[p] = null;
    im.onload = function () { loaded[p] = true; later(); };
    im.onerror = function () { loaded[p] = false; console.warn('[SCIENCE LEAGUE] 그림을 불러오지 못해 기본 그림을 씁니다: ' + p); };
    im.src = p;
  }
  var refreshT = null;
  function later() { clearTimeout(refreshT); refreshT = setTimeout(art.refresh, 40); }
  /* data/assets.js 를 (다시) 읽는다 */
  art.load = function () {
    var a = cfg();
    Object.keys(a.poses && typeof a.poses === 'object' ? a.poses : {}).forEach(function (id) {
      var o = a.poses[id];
      if (o && typeof o === 'object') POSES.forEach(function (k) { preload(clean(o[k])); });
    });
    var c = a.core && typeof a.core === 'object' ? a.core : {};
    CORE_STATES.forEach(function (k) { preload(clean(c[k])); });
    if (Array.isArray(c.rot)) c.rot.forEach(function (p) { preload(clean(p)); });
    var s = a.story && typeof a.story === 'object' ? a.story : {};
    Object.keys(s).forEach(function (k) { preload(clean(s[k])); });
  };
  /* 그림이 읽힌 뒤: 이미 화면에 있는 캐릭터·코어·배경을 새 그림으로 바꾼다(화면을 다시 그리지는 않는다) */
  art.refresh = function () {
    [].forEach.call(document.querySelectorAll('.rig'), function (el) {
      setImg(el, srcOf(el.getAttribute('data-char'), el.getAttribute('data-pose')), true);
      el.classList.toggle('has-art', !!art.pose(el.getAttribute('data-char'), el.getAttribute('data-pose')));
    });
    [].forEach.call(document.querySelectorAll('.corefx'), function (el) {
      var box = document.createElement('div');
      box.innerHTML = art.core(el.getAttribute('data-core'), el.getAttribute('data-cls') || '');
      if (box.firstChild) el.parentNode.replaceChild(box.firstChild, el);
    });
    gemStyle();
    if (SL.scenes && SL.scenes.refresh) SL.scenes.refresh();
  };

  /* ── 캐릭터 리그 ──
   * <span.rig data-char data-pose> <i.rig-sh/> <span.rig-tilt> <span.rig-move> <span.rig-body> <img.char> …
   *   rig-sh   바닥 그림자(뛰어오르면 작고 옅어진다)     rig-tilt  몸을 살짝 트는 3D 기울임(±12° 안)
   *   rig-move 상황별 동작(점프·고개 숙임·흔들림…)       rig-body  숨쉬기 + 포즈가 바뀔 때의 스쿼시 */
  var chars = function () { return window.SL_STORY.characters; };
  function srcOf(charId, pose) {
    var c = chars()[charId];
    return (POSES.indexOf(pose) >= 0 && art.pose(charId, pose)) || (c ? c.img : '');
  }
  var seen = {}; // key → 마지막 포즈(화면을 다시 그려도 같은 포즈면 등장 동작을 되풀이하지 않는다)
  art.forget = function (prefix) { Object.keys(seen).forEach(function (k) { if (!prefix || k.indexOf(prefix) === 0) delete seen[k]; }); };
  art.rig = function (charId, cls, pose, key) {
    var c = chars()[charId] || { img: '', name: '' };
    pose = MOODS.indexOf(pose) >= 0 ? pose : 'idle';
    var from = key && seen[key] ? seen[key] : (key ? 'idle' : pose);
    var img = h('img.char', { src: srcOf(charId, from), alt: c.name, draggable: 'false' });
    img.onerror = function () { if (c.img && img.getAttribute('src') !== c.img) img.src = c.img; };
    var ids = Object.keys(chars()), n = Math.max(0, ids.indexOf(charId));
    var el = h('span.rig.quiet', { class: cls || '', 'data-char': charId, 'data-pose': from, style: '--ph:' + (-n * 0.9).toFixed(1) + 's' },
      h('i.rig-sh'), h('span.rig-tilt', h('span.rig-move', h('span.rig-body', img))));
    if (art.pose(charId, from)) el.classList.add('has-art'); // 그 포즈의 그림이 따로 있다(옆모습은 진행 방향에 맞춰 뒤집는다)
    if (key) seen[key] = pose;
    if (from !== pose) art.setPose(el, pose);
    return el;
  };
  function setImg(el, src, instant) {
    var body = el.querySelector('.rig-body');
    if (!body || !src) return;
    [].forEach.call(body.querySelectorAll('img.out'), function (o) { o.remove(); });
    var cur = body.querySelector('img.char');
    if (!cur) return;
    cur.classList.remove('in');
    if (cur.getAttribute('src') === src) return;
    if (instant) { cur.src = src; return; }
    // 교차 페이드: 새 그림이 떠오르는 동안 앞 그림이 사라진다(0.2초)
    var next = cur.cloneNode(false);
    next.className = 'char in'; next.src = src; next.onerror = cur.onerror;
    cur.classList.add('out');
    body.appendChild(next);
    setTimeout(function () { if (cur.parentNode) cur.remove(); next.classList.remove('in'); }, 230);
  }
  /* 포즈 바꾸기. target: .rig 또는 그것을 품은 요소. opts: {quiet, dir:'l'|'r', ms, then} */
  art.setPose = function (target, pose, opts) {
    opts = opts || {};
    var el = target && target.classList && target.classList.contains('rig') ? target : (target && target.querySelector ? target.querySelector('.rig') : null);
    if (!el) return;
    pose = MOODS.indexOf(pose) >= 0 ? pose : 'idle';
    clearTimeout(el._poseT);
    if (opts.dir) el.setAttribute('data-dir', opts.dir); else el.removeAttribute('data-dir');
    var prev = el.getAttribute('data-pose');
    if (prev !== pose) {
      el.setAttribute('data-pose', pose);
      el.classList.toggle('quiet', !!opts.quiet);
      var body = el.querySelector('.rig-body');
      if (body && !opts.quiet) { // 짧은 스쿼시(0.22초)로 포즈 전환을 잇는다
        body.classList.remove('swap'); void body.offsetWidth; body.classList.add('swap');
        setTimeout(function () { body.classList.remove('swap'); }, 260);
      }
      setImg(el, srcOf(el.getAttribute('data-char'), pose), !!opts.quiet);
      el.classList.toggle('has-art', !!art.pose(el.getAttribute('data-char'), pose));
    }
    if (opts.ms) el._poseT = setTimeout(function () { art.setPose(el, opts.then || 'idle'); }, opts.ms);
  };

  /* ── 코어(보석) ── */
  var PTS = '0,-200 120,-70 80,150 0,220 -90,140 -120,-60';
  function crystal(state) {
    var lit = state === 'lit';
    var s = '<svg class="core-svg" viewBox="-170 -250 340 500" xmlns="http://www.w3.org/2000/svg"><defs>' +
      '<linearGradient id="cx-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ecfeff"/><stop offset=".5" stop-color="#67e8f9"/><stop offset="1" stop-color="#a855f7"/></linearGradient>' +
      '<linearGradient id="cx-l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf0"/><stop offset=".45" stop-color="#fde68a"/><stop offset="1" stop-color="#67e8f9"/></linearGradient>' +
      '<radialGradient id="cx-f"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff7c2" stop-opacity=".85"/><stop offset="1" stop-color="#fde047" stop-opacity="0"/></radialGradient></defs>' +
      '<polygon points="' + PTS + '" fill="url(#' + (lit ? 'cx-l' : 'cx-g') + ')" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>' +
      '<polygon class="cx-f1" points="0,-200 120,-70 10,-30" fill="#fff" opacity=".55"/><polygon class="cx-f2" points="0,-200 -120,-60 10,-30" fill="#a5f3fc" opacity=".5"/>' +
      '<polygon class="cx-f3" points="10,-30 120,-70 80,150 0,220" fill="' + (lit ? '#fbbf24' : '#c084fc') + '" opacity=".35"/><polygon class="cx-f4" points="10,-30 -120,-60 -90,140 0,220" fill="#38bdf8" opacity=".3"/>';
    if (state === 'cracked') s += '<path d="M-10,-200 l30,90 l-50,60 l60,80 l-40,70 l20,120" fill="none" stroke="#12062e" stroke-width="10" stroke-linejoin="round"/><path d="M20,-110 l70,30 M-30,-50 l-70,40 M30,30 l60,50" stroke="#12062e" stroke-width="7"/>' +
      '<path class="cx-seam" d="M-10,-200 l30,90 l-50,60 l60,80 l-40,70 l20,120" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>';
    if (lit) s += '<ellipse class="cx-flame" cx="6" cy="10" rx="74" ry="130" fill="url(#cx-f)"/>';
    return s + '</svg>';
  }
  function shardSvg() {
    return '<svg class="core-svg" viewBox="-40 -60 80 120" xmlns="http://www.w3.org/2000/svg"><polygon points="0,-46 22,-8 12,40 -14,34 -24,-6" fill="#67e8f9" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>' +
      '<polygon points="0,-46 22,-8 2,-2" fill="#fff" opacity=".7"/><polygon points="2,-2 22,-8 12,40" fill="#a855f7" opacity=".55"/></svg>';
  }
  function attr(s) { return SL.esc(s); }
  /* 코어 한 개의 HTML. state: intact | cracked | shard | lit. 그림이 있으면 그 그림, 없으면 기본 결정 */
  art.core = function (state, cls) {
    if (CORE_STATES.indexOf(state) < 0) state = 'intact';
    var pic = art.get('core', state), rot = (state === 'intact' || state === 'lit') ? art.rot() : [], inner;
    if (rot.length) {
      inner = '<span class="core-rotset">' + rot.map(function (p, i) { return '<img class="core-img' + (i === 0 ? ' on' : '') + '" src="' + attr(p) + '" alt="" draggable="false">'; }).join('') + '</span>';
      startRot();
    } else if (pic) inner = '<img class="core-img on" src="' + attr(pic) + '" alt="" draggable="false">';
    else inner = state === 'shard' ? shardSvg() : crystal(state);
    return '<div class="corefx st-' + state + (pic || rot.length ? ' has-img' : '') + (cls ? ' ' + attr(cls) : '') + '" data-core="' + state + '" data-cls="' + attr(cls || '') + '">' +
      '<i class="core-glow"></i><i class="core-ring"></i><div class="core-float"><div class="core-body">' + inner + '</div></div></div>';
  };
  /* 회전 프레임: 그림을 순서대로 넘긴다(한 바퀴 = 프레임 수 × 0.22초) */
  var rotTimer = null, rotI = 0;
  function startRot() {
    if (rotTimer) return;
    rotTimer = setInterval(function () {
      var sets = document.querySelectorAll('.core-rotset');
      if (!sets.length) return;
      rotI++;
      [].forEach.call(sets, function (s) {
        var im = s.children, n = im.length;
        for (var i = 0; i < n; i++) im[i].classList.toggle('on', i === rotI % n);
      });
    }, 220);
  }
  /* 에너지 조각 아이콘(.gem): 그림이 있으면 그 그림으로 */
  function gemStyle() {
    var p = art.get('core', 'shard'), el = document.getElementById('sl-gem-style');
    if (!p) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('style'); el.id = 'sl-gem-style'; document.head.appendChild(el); }
    el.textContent = '.gem{background:url("' + p.replace(/["\\\n]/g, '') + '") center/contain no-repeat !important;transform:none !important;border:0 !important;border-radius:0 !important;box-shadow:none !important;width:.9em !important;height:.9em !important;vertical-align:-.08em !important}';
  }

  /* ── 「연출 줄이기」: 입자·화면 흔들림·3D 기울임·카메라 이동을 끈다(느린 전자칠판 PC 용) ── */
  var LOW_KEY = 'sl.lowfx.v1';
  art.low = false;
  try { art.low = localStorage.getItem(LOW_KEY) === '1'; } catch (e) { art.low = false; }
  function paintLow() { var st = document.getElementById('stage'); if (st) st.classList.toggle('lowfx', art.low); }
  art.setLow = function (on) {
    art.low = !!on;
    try { localStorage.setItem(LOW_KEY, art.low ? '1' : '0'); } catch (e) { /* 저장하지 못해도 이번 실행에는 적용된다 */ }
    paintLow();
    if (SL.scenes && SL.scenes.refresh) SL.scenes.refresh();
  };
  paintLow();

  SL.art = art;
  art.load();
})();
