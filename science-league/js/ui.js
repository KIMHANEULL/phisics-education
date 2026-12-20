/* 화면 공통: 스케일, 렌더, HUD, 모달, 효과, 대화창 */
(function () {
  var SL = window.SL, h = SL.h, E = SL.engine;
  var ui = {}, fx = {}, hud = {};
  SL.screens = {};
  var W = 1920, H = 1080, scale = 1;
  var $ = function (id) { return document.getElementById(id); };

  /* ── 1920×1080 스테이지를 창에 맞춰 통째로 확대/축소 ── */
  ui.fit = function () {
    var st = $('stage');
    st.scrollLeft = 0; st.scrollTop = 0;
    scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    st.style.transform = 'translate(' + ((window.innerWidth - W * scale) / 2) + 'px,' + ((window.innerHeight - H * scale) / 2) + 'px) scale(' + scale + ')';
  };
  /* 요소 중심의 스테이지 좌표 */
  ui.pos = function (el) {
    var s = $('stage').getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - s.left) / scale, y: (r.top + r.height / 2 - s.top) / scale, w: r.width / scale, h: r.height / scale };
  };
  ui.fullscreen = function () {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(function () { ui.toast('전체화면을 켤 수 없습니다 (F11 을 눌러 주세요)'); });
    } catch (e) { ui.toast('전체화면을 켤 수 없습니다 (F11 을 눌러 주세요)'); }
  };

  /* ── 타이머 관리: 화면이 바뀌면 전부 정리 ── */
  var timers = [], rafs = [], cleanups = [];
  ui.later = function (fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; };
  ui.every = function (fn, ms) { var id = setInterval(fn, ms); timers.push(id); return id; };
  ui.frame = function (fn) { // fn(ms) 가 false 를 돌려주면 멈춤
    var o = { on: true };
    function loop(t) { if (!o.on) return; if (fn(t) === false) { o.on = false; return; } requestAnimationFrame(loop); }
    requestAnimationFrame(loop); rafs.push(o); return o;
  };
  ui.onCleanup = function (fn) { cleanups.push(fn); };
  /* 진행 중인 판 지키기: 미니게임·맞대결이 달리는 동안(시계가 가는 중, 공이 움직이는 중) 밖에서 온 다시 그리기
   * (교사 메뉴의 점수 ±, 관리 화면의 변경)가 그 판을 끊지 않게 한다. stillSame() 이 true 인 동안은 HUD·교사 메뉴만 새로 그린다. */
  var hold = null;
  ui.hold = function (stillSame) { hold = stillSame; SL.audio.duck(true); }; // 판이 달리는 동안은 배경음악을 살짝 낮춘다
  ui.release = function () { hold = null; SL.audio.duck(false); };
  ui.halt = function () { cleanup(); }; // 이 창이 물러날 때: 타이머·애니메이션을 모두 멈춘다
  function cleanup() {
    hold = null;
    timers.forEach(function (id) { clearTimeout(id); clearInterval(id); }); timers = [];
    rafs.forEach(function (o) { o.on = false; }); rafs = [];
    cleanups.forEach(function (fn) { try { fn(); } catch (e) { /* 정리 중 오류는 무시 */ } }); cleanups = [];
  }

  /* ── 렌더 ── */
  var HUD_SCREENS = { map: 1, mission: 1, clear: 1, bracket: 1, match: 1 };
  SL.screenName = function () { return SL.atTitle ? 'title' : SL.state.screen; };
  SL.themeOf = function () {
    var S = SL.state, name = SL.screenName();
    if (name === 'title' || name === 'setup') return 'hub'; // 네 세계가 금 간 코어를 둘러싼 장면
    if (name === 'prologue' || name === 'ending') return null; // 대화가 장면을 정한다
    if (name === 'map') return 'dark';
    if (name === 'bracket' || name === 'match') return 'arena';
    if (name === 'reveal') return 'mend';
    if (name === 'results') return 'lit';
    var sid = S.cur ? S.cur.stageId : E.stageId();
    if (sid === 'final') return 'arena';
    return window.SL_STORY.stages[sid].theme;
  };
  /* 장면별 배경음악 */
  SL.bgmOf = function () {
    var name = SL.screenName();
    if (name === 'title' || name === 'setup') return 'title';
    if (name === 'prologue' || name === 'reveal') return 'core';
    if (name === 'map') return 'map';
    if (name === 'ending' || name === 'results') return 'ending';
    var th = SL.themeOf();
    if (th === 'arena') return 'final';
    return th || 'core';
  };
  /* 지금 화면이 속한 세계(문제판 테두리·전환 무늬·미션 카드 문양을 그 세계의 모티프로 맞춘다) */
  SL.worldOf = function () {
    var name = SL.screenName(), th = SL.themeOf();
    return (name === 'intro' || name === 'mission' || name === 'clear') && /^(forest|lab|tower|earth)$/.test(th) ? th : 'core';
  };
  function sideRender(name) {
    try { if (HUD_SCREENS[name]) hud.render(); }
    catch (err2) { console.error(err2); $('hud').style.display = 'none'; ui.toast('팀 점수판을 그리지 못했습니다 — 교사 메뉴(T)에서 점수·아이템을 확인해 주세요'); }
    if (teacherOpen) {
      try { renderTeacher(); }
      catch (err3) { console.error(err3); teacherOpen = false; $('teacher').className = ''; $('teacher').innerHTML = ''; ui.toast('교사 메뉴를 그리지 못해 닫았습니다 — 관리 화면(admin.html)을 써 주세요'); }
    }
  }
  SL.render = function () {
    if (SL.video && SL.video.active) return; // 오프닝·엔딩 영상이 도는 동안은 그리지 않는다(끝나면 영상 쪽에서 다시 그린다)
    if (hold) {
      var keep = false;
      try { keep = !SL.atTitle && !!hold(); } catch (e) { keep = false; }
      if (keep) { sideRender(SL.screenName()); return; } // 달리는 판은 그대로 두고 점수판만 새로
    }
    cleanup();
    SL.audio.duck(false);
    var name = SL.screenName(), root = $('screen');
    if (name !== 'mission' && name !== 'match') ui.closeZoom();
    root.innerHTML = ''; root.className = 'scr-' + name;
    $('stage').setAttribute('data-screen', name);
    $('stage').setAttribute('data-world', SL.worldOf());
    var th = SL.themeOf();
    if (th) SL.scenes.set(th);
    SL.audio.bgm(SL.bgmOf());
    hud.onPlate = null;
    try {
      (SL.screens[name] || SL.screens.title)(root);
    } catch (err) {
      // 화면 하나가 깨져도 수업이 멈추지 않게: 오류를 보여 주고 교사 메뉴로 빠져나갈 수 있게 한다
      console.error(err);
      cleanup();
      root.innerHTML = '';
      root.appendChild(crashBox(err));
    }
    // 화면 단계가 바뀐 직후의 연속 터치(더블 탭)가 다음 버튼까지 누르지 않게 잠깐 막는다
    var pb = root.querySelector('[data-primary]');
    var sig = name + '/' + (pb ? pb.getAttribute('data-act') || 'dlg' : '-');
    if (sig !== lastSig) { if (lastSig !== '') switchedAt = performance.now(); lastSig = sig; } // 맨 처음 그릴 때는 막지 않는다
    $('hud').style.display = HUD_SCREENS[name] ? '' : 'none';
    $('gear').style.display = (name === 'title') ? 'none' : '';
    sideRender(name);
    if (SL.tutorial) SL.tutorial.watch(name); // [tutorial hook]
  };
  /* 오류 화면: 교사 메뉴에 기대지 않고 스스로 빠져나갈 수 있는 버튼을 둔다 */
  var crashAt = {}; // 같은 자리에서 오류가 난 횟수([타이틀로]→[이어 하기]로 되돌아온 경우를 알려 주려고)
  function crashBox(err) {
    function act(label, fn, attrs) {
      var b = h('button.btn.blue', Object.assign({ type: 'button', html: label }, attrs || {}));
      b.addEventListener('click', function () {
        try { fn(); SL.state = SL.store.fixState(SL.state); }
        catch (e) { console.error(e); SL.atTitle = true; }
        SL.save(); SL.render();
      });
      return b;
    }
    var S = SL.state, btns = h('div.crash-btns'), key = '', again = false, undoNote = null;
    try { key = E.where(); crashAt[key] = (crashAt[key] || 0) + 1; again = crashAt[key] > 1; } catch (e) { key = ''; }
    // FINAL 에서의 되돌리기는 팀 점수만 바꾸고 화면은 그대로라 이 오류에서 빠져나오지 못한다 → 버튼을 두지 않는다
    var inFinal = !!(S && (S.final || (S.cur && S.cur.stageId === 'final')));
    var last = S && Array.isArray(S.undo) && S.undo.length ? S.undo[S.undo.length - 1] : null;
    if (last && last.full && !inFinal) {
      btns.appendChild(act('↩ 직전 「' + SL.esc(last.label) + '」을(를) 취소합니다', function () { E.undo(); }, { 'data-act': 'crash-undo' }));
      undoNote = h('p', '[↩ …취소합니다]는 그 일을 하기 직전의 화면과 점수로 돌아갑니다(그 뒤에 한 기록·판정은 사라집니다). 나머지 버튼은 점수를 바꾸지 않습니다.');
    }
    if (S && Array.isArray(S.teams) && S.teams.length) {
      btns.appendChild(act('지도로', function () { var s = SL.state; s.cur = null; s.screen = 'map'; s.mapFrom = s.stageIdx; }, { 'data-act': 'crash-map' }));
      if (S.final || S.stageIdx === E.ORDER.length - 1) btns.appendChild(act('대진표로', function () {
        var s = SL.state; s.stageIdx = E.ORDER.length - 1; s.cur = null;
        if (s.final) { s.final.cur = null; s.final.round = null; }
        s.screen = 'bracket';
      }, { 'data-act': 'crash-bracket' }));
    }
    btns.appendChild(act('타이틀로', function () { SL.atTitle = true; }, { 'data-act': 'crash-title' }));
    return h('div.crash', { 'data-crash': '' }, h('h2', '화면을 그리다 문제가 생겼습니다'), h('p', String(err && err.message || err)),
      h('p', '아래 버튼으로 바로 이어갈 수 있습니다.' + (undoNote ? '' : ' 점수는 그대로입니다.')), undoNote,
      again ? h('p', { 'data-crash-again': '' }, '같은 화면에서 오류가 또 났습니다. [타이틀로] → [이어 하기]는 이 화면으로 다시 돌아오기 때문에 풀리지 않습니다. [지도로]' + (inFinal ? '나 [대진표로]' : '') + '를 눌러 이 화면을 벗어나 주세요.') : null,
      btns);
  }
  var adopting = false;
  SL.save = function (opts) {
    var r = SL.store.saveState(SL.state, opts);
    if (r.stale && !adopting) {
      // 관리 화면이 그 사이 더 새로운 상태를 저장했다: 덮어쓰지 않고 그것을 읽어 다시 그린다
      adopting = true;
      setTimeout(function () {
        adopting = false;
        var s = SL.store.loadState();
        if (s) SL.state = s;
        ui.closeModal(); SL.render();
      }, 0);
    }
    return r;
  };
  SL.commit = function () { SL.save(); SL.render(); };
  /* 새 게임: 저장 번호(rev)는 이어 간다 — 새 상태가 "낡은 것"으로 취급되어 버려지지 않게 */
  SL.resetGame = function () {
    // 진행 중이던 게임은 지우기 전에 「새 게임 전 진행」 백업으로 남긴다(관리 화면 [데이터 · 초기화]에서 되살리기)
    if (!SL.store.readonly && !SL.store.backupBeforeNew().ok) ui.toast('저장 공간이 부족해 이전 게임을 백업하지 못했습니다');
    var rev = Math.max(SL.state && SL.state.rev || 0, SL.store.storedRev());
    SL.state = E.newState(); SL.state.rev = rev;
    hud.reset();
  };
  /* 진행 상태 저장이 실패하면 사라지지 않는 경고를 띄운다(다음 저장이 성공하면 사라짐) */
  SL.store.onSaveResult = function (r) {
    var w = $('savewarn');
    if (!w) return;
    // 기본은 hidden 속성으로 숨겨 둔다(css 를 못 읽은 상태에서도 이 경고가 잘못 보이지 않게). 실제로 저장에 실패했을 때만 보인다
    w.className = r.ok ? '' : 'show';
    w.hidden = !!r.ok;
  };
  /* 지금의 화면·미션 위치(타이틀 포함) */
  SL.where = function () { return (SL.atTitle ? 'T|' : 'G|') + E.where(); };
  /* 와이프 전환과 함께 상태 바꾸기.
   * - 요청한 때의 위치를 기억해 두었다가, 실제로 바꾸기 직전에 위치가 달라져 있으면 바꾸지 않는다(다시 그리기만 한다).
   * - 전환 도중에 온 요청은 버린다(같은 버튼·키가 두 번 눌린 것). 대화가 끝났다는 요청(opts.queue)만 하나 기억했다가
   *   전환 뒤에 이어서 한다 — 버리면 그 대화 화면이 멈춘 채 남기 때문. 이것도 위치가 달라졌으면 버린다.
   * 받아들였으면 true, 버렸으면 false */
  var wiping = false, queued = null;
  SL.busy = function () { return wiping; };
  SL.go = function (mut, opts) {
    var at = SL.where();
    if (wiping) {
      if (opts && opts.queue) { queued = { mut: mut, at: at }; return true; }
      return false;
    }
    var w = $('wipe');
    wiping = true;
    SL.audio.sfx('whoosh');
    w.className = 'in';
    setTimeout(function () {
      try { if (SL.where() === at) mut(); SL.save(); SL.render(); }
      finally {
        w.className = 'out';
        setTimeout(function () {
          w.className = ''; wiping = false;
          var q = queued; queued = null;
          if (q && SL.where() === q.at) SL.go(q.mut);
        }, 380);
      }
    }, 380);
    return true;
  };

  /* ── 버튼 ── */
  var lastSig = '', switchedAt = -1e9;
  ui.justSwitched = function () { return performance.now() - switchedAt < 260; };
  /* 다시 그리지 않고 주 버튼을 새로 붙인 곳에서 부른다: 방금 그 순간의 연타(두 번째 Space·더블 탭)가 새 버튼까지 누르지 않게 */
  ui.guard = function () { switchedAt = performance.now(); };
  ui.btn = function (label, cls, fn, attrs) {
    var b = h('button.btn', { type: 'button', class: cls || '', html: label });
    if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] != null && attrs[k] !== false) b.setAttribute(k, attrs[k] === true ? '' : attrs[k]); });
    b.addEventListener('click', function (e) {
      if (b.disabled) return;
      if (ui.justSwitched() && b.closest('#screen')) return;
      if (ui.modalFresh() && b.closest('#overlay')) return; // 모달이 뜬 직후의 연속 터치는 무시
      SL.audio.sfx('click');
      fn && fn(e);
    });
    return b;
  };
  /* 캐릭터 그림(움직이는 리그). pose: idle·talk·happy·sad·think·surprised·cheer·side·back.
   * key 를 주면 화면을 다시 그려도 같은 포즈일 때 등장 동작을 되풀이하지 않는다(js/art.js) */
  ui.charImg = function (charId, cls, pose, key) { return SL.art.rig(charId, cls, pose, key); };

  /* ── 토스트 · 모달 ── */
  var toastTimer = null;
  ui.toast = function (msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg; t.className = 'show';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = ''; }, 2600);
  };
  /* opts: {title, body(노드/문자열), cls, buttons:[{label, cls, fn, keep}]} */
  ui.modal = function (opts) {
    var ov = $('overlay');
    function whereNow() { try { return SL.where(); } catch (e) { return null; } }
    var at = whereNow();
    var box = h('div.modal', { class: opts.cls || '' });
    if (opts.title) box.appendChild(h('div.modal-title', { html: opts.title }));
    if (opts.body) box.appendChild(typeof opts.body === 'string' ? h('div.modal-body', { html: opts.body }) : h('div.modal-body', opts.body));
    var row = h('div.modal-btns');
    (opts.buttons || [{ label: '확인' }]).forEach(function (b) {
      var el = ui.btn(b.label, b.cls || '', function () {
        if (!b.keep) ui.closeModal();
        if (!b.fn) return;
        // 창이 떠 있는 사이 게임이 다른 화면·미션으로 넘어갔으면(관리 화면에서 바꾼 경우 등) 실행하지 않는다
        if (at !== null && whereNow() !== at) { ui.closeModal(); ui.toast('화면이 바뀌어 실행하지 않았습니다'); return; }
        b.fn();
      }, b.attrs);
      if (b.disabled) el.disabled = true;
      row.appendChild(el);
    });
    box.appendChild(row);
    ov.innerHTML = ''; ov.appendChild(box); ov.className = 'show';
    modalAt = performance.now();
    return box;
  };
  var modalAt = -1e9;
  ui.modalFresh = function () { return performance.now() - modalAt < 350; };
  ui.closeModal = function () { var ov = $('overlay'); ov.className = ''; ov.innerHTML = ''; };
  ui.confirm = function (msg, yes, yesLabel) {
    ui.modal({ title: msg, buttons: [{ label: '취소', cls: 'ghost' }, { label: yesLabel || '확인', cls: 'gold', fn: yes, attrs: { 'data-yes': true } }] });
  };

  /* 문제 그림: 누르면 화면 가득 확대, 다시 누르면 닫힘 */
  ui.zoomable = function (box) {
    if (!box) return box;
    box.classList.add('zoomable');
    box.setAttribute('role', 'button'); box.setAttribute('aria-label', '그림 크게 보기');
    box.appendChild(h('span.qimg-hint', '🔍 크게'));
    box.addEventListener('click', function () {
      if (box.classList.contains('broken')) return;
      ui.closeZoom();
      var pic = box.cloneNode(true);
      pic.className = 'zoom-pic';
      var hint = pic.querySelector('.qimg-hint'); if (hint) hint.remove();
      var z = h('div#zoom', { role: 'dialog', 'aria-label': '확대한 그림' }, pic, h('span.zoom-close', '화면을 누르면 닫힙니다 ✕'));
      z.addEventListener('click', ui.closeZoom);
      $('stage').appendChild(z);
      SL.audio.sfx('click');
    });
    return box;
  };
  ui.closeZoom = function () { var z = $('zoom'); if (z) z.remove(); };

  /* ── 화면 효과 ── */
  fx.flash = function (kind) {
    var f = h('div.flash.' + kind);
    $('fx').appendChild(f);
    setTimeout(function () { f.remove(); }, 700);
  };
  fx.shake = function () {
    if (SL.art.low) return; // 연출 줄이기: 화면 흔들림 없음
    var s = $('screen');
    s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake');
    setTimeout(function () { s.classList.remove('shake'); }, 500);
  };
  fx.burst = function (x, y, colors, n) {
    if (SL.art.low) return; // 연출 줄이기: 입자 없음
    var layer = $('fx');
    for (var i = 0; i < (n || 18); i++) {
      var a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 220;
      var p = h('i.spark', { style: 'left:' + x + 'px;top:' + y + 'px;background:' + SL.pick(colors || ['#fff', '#67e8f9', '#fde047']) + ';--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d).toFixed(0) + 'px;--r:' + (Math.random() * 720 - 360).toFixed(0) + 'deg' });
      layer.appendChild(p);
      (function (p) { setTimeout(function () { p.remove(); }, 900); })(p);
    }
  };
  fx.floatText = function (x, y, text, cls) {
    var f = h('div.float', { class: cls || '', style: 'left:' + x + 'px;top:' + y + 'px', text: text });
    $('fx').appendChild(f);
    setTimeout(function () { f.remove(); }, 1500);
  };
  fx.confetti = function (ms) {
    var layer = h('div.confetti');
    var cols = ['#fde047', '#67e8f9', '#f472b6', '#a3e635', '#c084fc', '#fff', '#fb923c'];
    for (var i = 0; i < (SL.art.low ? 0 : 130); i++) {
      layer.appendChild(h('i', { style: 'left:' + (Math.random() * 100).toFixed(1) + '%;background:' + SL.pick(cols) + ';animation-duration:' + (2.4 + Math.random() * 2.6).toFixed(2) + 's;animation-delay:' + (-Math.random() * 4).toFixed(2) + 's;width:' + (10 + Math.random() * 14).toFixed(0) + 'px;height:' + (14 + Math.random() * 18).toFixed(0) + 'px' }));
    }
    $('fx').appendChild(layer);
    if (ms) setTimeout(function () { layer.remove(); }, ms);
    return layer;
  };
  /* 능력·아이템 컷인: 화면을 가로지르는 띠 + 캐릭터 */
  fx.cutin = function (team, title, sub) {
    var c = E.charOf(team);
    var el = h('div.cutin', { style: '--c:' + c.color + ';--d:' + c.dark },
      h('div.cutin-band'),
      ui.charImg(team.char, 'cutin-char', 'cheer'),
      h('div.cutin-text', h('div.cutin-team', team.name), h('div.cutin-title', { html: title }), sub ? h('div.cutin-sub', sub) : null));
    $('fx').appendChild(el);
    setTimeout(function () { el.remove(); }, 1700);
  };
  fx.clear = function () { $('fx').innerHTML = ''; };

  /* ── 팀 HUD ── */
  var shown = {};
  hud.reset = function () { shown = {}; SL.art.forget('hud:'); };
  hud.plate = function (tid) { return document.querySelector('#hud .plate[data-tid="' + tid + '"]'); };
  hud.render = function () {
    var S = SL.state, root = $('hud'), story = window.SL_STORY;
    var ranks = E.ranks(), qc = (S.screen === 'mission' && S.cur && S.cur.q && S.cur.q.cur) || null;
    var pending = [];
    root.innerHTML = '';
    root.className = 'n' + S.teams.length + (qc && qc.phase === 'reveal' ? ' marking' : '');
    S.teams.forEach(function (t) {
      var c = E.charOf(t), ab = c.ability;
      var mark = qc ? qc.marks[t.id] : null;
      if (qc && qc.phase === 'scored' && qc.deltas && qc.deltas[t.id]) mark = qc.deltas[t.id].mark;
      var plate = h('div.plate', { 'data-tid': t.id, class: mark ? 'm-' + mark : '', style: '--c:' + c.color + ';--d:' + c.dark + ';--a:' + c.accent });
      plate.appendChild(h('div.rank.r' + ranks[t.id], String(ranks[t.id])));
      // 표정: 정답 표시 = 기쁨, 오답 = 시무룩, 정답이 막 공개된 때 = 놀람
      var pose = mark === 'o' ? 'happy' : mark === 'x' ? 'sad' : (qc && (qc.phase === 'reveal' || qc.phase === 'timeup') ? 'surprised' : 'idle');
      plate.appendChild(h('div.pimg', ui.charImg(t.char, '', pose, 'hud:' + t.id)));
      var scoreEl = h('b', String(shown[t.id] != null ? shown[t.id] : t.score));
      plate.appendChild(h('div.pinfo', h('div.pname', t.name), h('div.pscore', h('i.gem'), scoreEl)));
      // 능력
      var pips = '';
      for (var i = 0; i < Math.max(t.abilityLeft, 0); i++) pips += '<i></i>';
      var abBtn = h('button.abil', { type: 'button', class: t.abilityLeft > 0 ? '' : 'spent', title: ab.name, 'data-ab': ab.key, html: '<span class="ico">' + ab.icon + '</span><span class="pips">' + (pips || '<em>0</em>') + '</span>' });
      if (qc && E.canAbility(t.id).ok) abBtn.classList.add('can');
      abBtn.addEventListener('click', function (e) { e.stopPropagation(); hud.abilityDialog(t.id); });
      // 아이템(종류별로 묶어서)
      var itemsEl = h('div.items');
      E.ITEM_IDS.forEach(function (id) {
        var n = t.items.filter(function (x) { return x === id; }).length;
        if (!n) return;
        var b = h('button.item', { type: 'button', 'data-item': id, title: story.items[id].name, html: '<span class="ico">' + story.items[id].icon + '</span>' + (n > 1 ? '<em>' + n + '</em>' : '') });
        b.addEventListener('click', function (e) { e.stopPropagation(); hud.itemDialog(t.id, id); });
        itemsEl.appendChild(b);
      });
      plate.appendChild(h('div.pside', abBtn, itemsEl));
      // 선언 표시
      var flags = h('div.flags');
      if (qc && qc.double[t.id]) flags.appendChild(h('span.flag.dbl', '×2'));
      if (qc && qc.bonus[t.id]) flags.appendChild(h('span.flag.bon', '+50'));
      plate.appendChild(flags);
      if (mark) plate.appendChild(h('div.stamp', mark === 'o' ? 'O' : mark === 'x' ? '✕' : '재도전'));
      plate.addEventListener('click', function () { if (hud.onPlate) hud.onPlate(t.id, plate); });
      root.appendChild(plate);
      // 점수 카운트업(판이 모두 놓인 뒤에 시작해야 위치가 맞는다)
      var from = shown[t.id];
      if (from == null) shown[t.id] = t.score;
      else if (from !== t.score) pending.push([t.id, from, t.score, scoreEl, plate]);
    });
    fitHud(root);
    pending.forEach(function (a) { countUp.apply(null, a); });
  };
  // 아이템·점수가 길어 판 내용이 넘치면 #hud 전체를 한 단계씩 줄인다(모든 팀 같은 크기 유지)
  function fitHud(root) {
    var S = SL.state, levels = ['', 'tight', 'tighter'];
    var plates = [].slice.call(root.querySelectorAll('.plate'));
    function fits() {
      return plates.every(function (p) {
        var cs = getComputedStyle(p), gap = parseFloat(cs.columnGap) || 0;
        var tid = p.getAttribute('data-tid'), t = S.teams.filter(function (x) { return String(x.id) === tid; })[0], b = p.querySelector('.pscore b'), keep = b.textContent;
        if (t) b.textContent = String(t.score).length >= keep.length ? String(t.score) : keep;
        var need = p.querySelector('.pimg').offsetWidth + p.querySelector('.pscore').offsetWidth + p.querySelector('.pside').offsetWidth + gap * 2 + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
        b.textContent = keep;
        return need <= p.clientWidth + 1;
      });
    }
    for (var i = 0; i < levels.length; i++) {
      root.classList.remove('tight', 'tighter');
      if (levels[i]) root.classList.add(levels[i]);
      if (fits()) return;
    }
  }
  var counting = {};
  function countUp(tid, from, to, el, plate) {
    var t0 = performance.now(), dur = 900, token = (counting[tid] = {});
    shown[tid] = to;
    var p = ui.pos(plate), diff = to - from;
    fx.floatText(p.x, p.y - 110, SL.signed(diff), diff > 0 ? 'plus' : 'minus');
    if (diff > 0) { SL.audio.sfx('coin'); fx.burst(p.x, p.y - 40, ['#fde047', '#fff', '#67e8f9'], 14); }
    plate.classList.add(diff > 0 ? 'gain' : 'lose');
    var rig = plate.querySelector('.rig'); // 점수를 얻으면 기뻐하고, 잃으면 시무룩해졌다가 제 표정으로 돌아온다
    if (rig) SL.art.setPose(rig, diff > 0 ? 'happy' : 'sad', { ms: 1700, then: rig.getAttribute('data-pose') });
    (function step(now) {
      if (counting[tid] !== token || !el.isConnected) return;
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  hud.abilityDialog = function (tid) {
    var t = E.team(tid), c = E.charOf(t), ab = c.ability, chk = E.canAbility(tid);
    ui.modal({
      cls: 'use-modal', title: '<span class="big-ico">' + ab.icon + '</span> ' + SL.esc(ab.name),
      body: '<p class="who" style="color:' + c.color + '">' + SL.esc(t.name) + ' · ' + SL.esc(c.name) + '</p><p>' + SL.esc(ab.desc) + '</p><p class="when">쓸 수 있는 때: ' + SL.esc(ab.when) + ' · 남은 횟수 <b>' + t.abilityLeft + '</b></p>' +
        (chk.ok ? '' : '<p class="why">' + SL.esc(chk.why) + '</p>'),
      buttons: [{ label: '닫기', cls: 'ghost' }, {
        label: '사용!', cls: 'gold', disabled: !chk.ok, attrs: { 'data-yes': true }, fn: function () {
          var key = E.useAbility(tid);
          if (!key) return;
          SL.audio.sfx('power');
          fx.cutin(t, ab.icon + ' ' + SL.esc(ab.name), key === 'swap' ? '문제가 바뀝니다!' : key === 'double' ? '이번 문제 점수 2배!' : '한 번 더 도전!');
          SL.commit();
        }
      }]
    });
  };
  hud.itemDialog = function (tid, itemId) {
    var t = E.team(tid), c = E.charOf(t), it = window.SL_STORY.items[itemId], chk = E.canItem(tid, itemId);
    var extra = itemId === 'lens' ? '<p class="when">지워진 보기는 화면 전체에 적용됩니다 — 모든 팀에게 보입니다.</p>' : '';
    if (itemId === 'magnet' && chk.ok) extra = '<p class="when">대상: <b>' + SL.esc(E.magnetTarget(tid).name) + '</b></p>';
    ui.modal({
      cls: 'use-modal', title: '<span class="big-ico">' + it.icon + '</span> ' + SL.esc(it.name),
      body: '<p class="who" style="color:' + c.color + '">' + SL.esc(t.name) + '</p><p>' + SL.esc(it.desc) + '</p>' + extra + (chk.ok ? '' : '<p class="why">' + SL.esc(chk.why) + '</p>'),
      buttons: [{ label: '닫기', cls: 'ghost' }, {
        label: '사용!', cls: 'gold', disabled: !chk.ok, attrs: { 'data-yes': true }, fn: function () {
          if (itemId === 'magnet' && E.magnetNeedsAsk(tid)) {
            var target = E.magnetTarget(tid), tc = E.charOf(target);
            ui.modal({
              cls: 'use-modal shield-ask', title: '<span class="big-ico">' + tc.ability.icon + '</span> 방패를 쓸까요?',
              body: '<p class="who" style="color:' + tc.color + '">' + SL.esc(target.name) + '</p><p>' + SL.esc(t.name) + '의 에너지 자석이 조각을 끌어가려 합니다. 암석 방패로 막을까요? (남은 횟수 ' + target.abilityLeft + ')</p>',
              buttons: [
                { label: '쓰지 않는다', cls: 'ghost', attrs: { 'data-no': true }, fn: function () { doItem(tid, itemId, false); } },
                { label: '방패 사용!', cls: 'gold', attrs: { 'data-yes': true }, fn: function () { doItem(tid, itemId, true); } }
              ]
            });
          } else doItem(tid, itemId, false);
        }
      }]
    });
  };
  function doItem(tid, itemId, shield) {
    var t = E.team(tid), it = window.SL_STORY.items[itemId];
    var res = E.useItem(tid, itemId, { shield: shield });
    if (!res) return;
    if (res.blocked) {
      SL.audio.sfx('shield');
      fx.cutin(E.team(res.target), '🛡️ 암석 방패', '에너지 자석을 막아 냈다!');
    } else {
      SL.audio.sfx('item');
      fx.cutin(t, it.icon + ' ' + SL.esc(it.name), itemId === 'magnet' ? E.team(res.target).name + '에게서 조각 ' + res.amount + '개!' : it.desc);
    }
    SL.commit();
  }

  /* ── 대화창(컷신) ──
   * lines: [{speaker, text, scene?, bg?, pose?, sfx?}], opts: {start, onIndex(i), onDone(), cast:[charId...], title, cls, rest}
   *   bg: 컷신 배경 키(scenes.js CUTS · assets.js story) · pose: 말하는 캐릭터의 포즈 · rest: 듣는 캐릭터의 포즈(엔딩: back) */
  SL.dialog = function (root, lines, opts) {
    opts = opts || {};
    var story = window.SL_STORY, idx = SL.clamp(opts.start || 0, 0, Math.max(0, lines.length - 1));
    var typing = false, typeTimer = null, full = '', shownN = 0, done = false, savedIdx = opts.start || 0;
    var rest = opts.rest || 'idle', talker = null;
    // 등장인물(말하는 순서대로). 아르케는 SVG 아바타.
    var cast = opts.cast || [];
    if (!opts.cast) lines.forEach(function (l) { if (l.speaker && cast.indexOf(l.speaker) < 0) cast.push(l.speaker); });
    var actors = h('div.actors.n' + cast.length);
    var actorEl = {};
    cast.forEach(function (id, i) {
      var a = h('div.actor', { 'data-id': id, class: 'pos' + i });
      if (id === 'arche') a.innerHTML = SL.scenes.arche();
      else a.appendChild(ui.charImg(id, '', rest));
      actorEl[id] = a; actors.appendChild(a);
    });
    var nameEl = h('div.dlg-name'), textEl = h('div.dlg-text'), hint = h('div.dlg-next', '▶');
    // 진행 표시(몇 번째 대사인지)는 대화창 안 오른쪽 위에 작게 — 이름표·글·▶ 와 겹치지 않는 자리
    var count = h('div.dlg-count');
    var box = h('div.dlg-box', nameEl, count, textEl, hint);
    var skip = ui.btn('건너뛰기 ▶▶', 'ghost small dlg-skip', function (e) { e.stopPropagation(); finish(); });
    var layer = h('div.dlg', actors, opts.title ? h('div.dlg-title', opts.title) : null, box, skip);
    if (opts.cls) layer.classList.add(opts.cls);
    root.appendChild(layer);

    function show(i) {
      idx = i;
      var l = lines[i];
      if (l.scene) SL.scenes.set(l.scene, l.bg);
      if (l.sfx === 'shatter' && !SL.art.low) {
        // 코어가 깨지는 순간: 금 가는 소리와 함께 0.5초 멈췄다가(장면이 정지) 섬광·흔들림·파편
        SL.audio.sfx('crack');
        ui.later(function () { SL.audio.sfx('shatter'); fx.flash('white'); fx.shake(); }, 520);
      } else if (l.sfx) { SL.audio.sfx(l.sfx); fx.flash('white'); fx.shake(); }
      var sp = l.speaker;
      talker = null;
      Object.keys(actorEl).forEach(function (id) {
        actorEl[id].classList.toggle('on', id === sp);
        if (id === 'arche') return;
        // 말하는 캐릭터는 말하는 리듬(또는 그 대사에 지정한 포즈), 듣는 캐릭터는 rest 포즈
        SL.art.setPose(actorEl[id], id === sp ? (l.pose || 'talk') : rest);
        if (id === sp && !l.pose) talker = actorEl[id];
      });
      layer.classList.toggle('narration', !sp);
      layer.classList.toggle('heroes', l.scene === 'heroes');
      layer.classList.toggle('arche-on', sp === 'arche');
      if (sp) {
        var c = sp === 'arche' ? { name: story.narrator.name, color: '#67e8f9', dark: '#12062e' } : story.characters[sp];
        nameEl.textContent = c.name; nameEl.style.display = '';
        box.style.setProperty('--c', c.color); box.style.setProperty('--d', c.dark || '#12062e');
      } else { nameEl.style.display = 'none'; box.style.setProperty('--c', '#a5b4fc'); }
      count.textContent = (i + 1) + ' / ' + lines.length;
      full = l.text; shownN = 0; typing = true; hint.style.visibility = 'hidden';
      // 긴 대사(3줄 이상)는 글씨를 조금 줄이고, 창은 글 높이만큼 위로 늘어난다(game.css .dlg-box.long)
      box.classList.toggle('long', full.length > 56);
      // 타자 효과 동안 아직 안 나온 글자는 투명하게 자리만 잡아 둔다 — 줄바꿈·창 높이가 타자 중에 흔들리지 않게
      var seen = document.createTextNode(''), ghost = h('span.dlg-ghost', full);
      textEl.textContent = ''; textEl.appendChild(seen); textEl.appendChild(ghost);
      clearInterval(typeTimer);
      typeTimer = setInterval(function () {
        shownN++;
        seen.nodeValue = full.slice(0, shownN); ghost.textContent = full.slice(shownN);
        if (shownN % 3 === 1) SL.audio.sfx('type');
        if (shownN >= full.length) endType();
      }, 30);
      // 그리기만 해서는 저장하지 않는다 — 대사 번호가 실제로 바뀌었을 때만 알린다
      if (opts.onIndex && i !== savedIdx) { savedIdx = i; opts.onIndex(i); }
    }
    function endType() {
      clearInterval(typeTimer); typing = false; textEl.textContent = full; hint.style.visibility = '';
      if (talker) { SL.art.setPose(talker, 'idle', { quiet: true }); talker = null; } // 말이 끝나면 숨 고르기로
    }
    function finish() {
      if (done) return;
      done = true; clearInterval(typeTimer);
      opts.onDone && opts.onDone();
    }
    function advance() {
      if (done) return;
      if (typing) return endType();
      SL.audio.sfx('next');
      if (idx + 1 >= lines.length) return finish();
      show(idx + 1);
    }
    layer.addEventListener('click', advance);
    ui.onCleanup(function () { clearInterval(typeTimer); done = true; });
    layer.setAttribute('data-primary', '');
    if (lines.length) show(idx); else finish();
    return { advance: advance };
  };

  /* ── 교사 퀵 메뉴 ── */
  var teacherOpen = false;
  ui.toggleTeacher = function (force) {
    teacherOpen = force != null ? force : !teacherOpen;
    $('teacher').className = teacherOpen ? 'open' : '';
    if (teacherOpen) renderTeacher(); else $('teacher').innerHTML = '';
  };
  function tbtn(label, fn, cls) {
    var b = h('button.tb', { type: 'button', class: cls || '', html: label });
    b.addEventListener('click', fn);
    return b;
  }
  function renderTeacher() {
    var S = SL.state, story = window.SL_STORY, root = $('teacher');
    var keepScroll = root.firstChild ? root.firstChild.scrollTop : 0;
    root.innerHTML = '';
    var body = h('div.t-body');
    body.appendChild(h('div.t-head', h('b', '교사 메뉴'), h('span', '단축키 T'), tbtn('닫기 ✕', function () { ui.toggleTeacher(false); }, 'close')));

    // 빠른 설정
    body.appendChild(h('div.t-row',
      tbtn(SL.audio.muted ? '🔇 소리 꺼짐' : '🔊 소리 켜짐', function () { SL.audio.unlock(); SL.audio.setMuted(!SL.audio.muted); renderTeacher(); }, 'wide'),
      tbtn('⛶ 전체화면', function () { ui.fullscreen(); }, 'wide')));
    // 연출 줄이기: 입자·화면 흔들림·3D 기울임·카메라 이동을 끈다(느린 전자칠판 PC 용). 이 브라우저에 기억된다
    var lowBtn = tbtn(SL.art.low ? '🎬 연출 줄이기: 켜짐' : '🎬 연출 줄이기: 꺼짐', function () { SL.art.setLow(!SL.art.low); renderTeacher(); }, 'wide' + (SL.art.low ? ' cur' : ''));
    lowBtn.setAttribute('data-act', 'lowfx'); lowBtn.setAttribute('aria-pressed', SL.art.low ? 'true' : 'false');
    lowBtn.title = '입자, 화면 흔들림, 캐릭터의 3D 기울임, 배경 카메라 이동을 끕니다';
    body.appendChild(h('div.t-row', lowBtn));
    var last = S.undo[S.undo.length - 1];
    body.appendChild(h('div.t-row',
      tbtn('↩ 되돌리기' + (last ? ' — 「' + SL.esc(last.label) + '」 직전으로' : ''), function () {
        var pv = E.undoPreview();
        if (!pv) return ui.toast('되돌릴 것이 없습니다');
        var at = SL.where(), depth = SL.state.undo.length;
        ui.modal({
          cls: 'undo-ask', title: '「' + SL.esc(pv.label) + '」 직전으로 돌아갑니다',
          body: '<p>' + (pv.full ? '화면도 그 시점으로 돌아갑니다. ' : '팀의 점수·능력·아이템만 그때 값으로 돌아갑니다(화면과 경기 결과는 그대로). ') +
            (pv.n ? '그 뒤에 한 기록·판정 <b>' + pv.n + '건</b>은 사라집니다.' : '그 뒤에 달라진 기록은 없습니다.') + '</p>' +
            (pv.lost.length ? '<p class="when">사라지는 것: ' + SL.esc(pv.lost.join(' · ')) + '</p>' : '') +
            '<p class="when">되돌리기는 지금 하는 미션 안에서만 됩니다.</p>',
          buttons: [{ label: '취소', cls: 'ghost' }, {
            label: '되돌리기', cls: 'gold', attrs: { 'data-yes': true, 'data-act': 'undo-yes' }, fn: function () {
              // 확인창이 떠 있는 사이 다른 단계로 넘어갔으면 엉뚱한 것을 되돌리지 않는다
              if (SL.where() !== at || SL.state.undo.length !== depth) return ui.toast('그 사이 화면이 바뀌어 되돌리지 않았습니다');
              var label = E.undo();
              if (!label) return ui.toast('되돌릴 것이 없습니다');
              ui.toast('되돌렸습니다: ' + label + ' 직전'); SL.commit();
            }
          }]
        });
      }, 'wide undo' + (last ? '' : ' off'))));

    if (S.teams.length) {
      body.appendChild(h('h4', '점수 · 능력 · 아이템'));
      S.teams.forEach(function (t) {
        var c = E.charOf(t);
        var row = h('div.t-team', { style: '--c:' + c.color, 'data-tid': t.id });
        row.appendChild(h('div.t-name', h('b', t.name), h('span.t-score', '◆ ' + t.score)));
        var sc = h('div.t-btns');
        [-50, -10, 10, 50].forEach(function (d) {
          sc.appendChild(tbtn(SL.signed(d), function () { E.pushUndo('점수 수동 조정'); E.addScore(t.id, d); SL.commit(); }, d > 0 ? 'plus' : 'minus'));
        });
        row.appendChild(sc);
        var ab = h('div.t-btns', h('span.t-label', c.ability.icon + ' 능력 ' + t.abilityLeft));
        ab.appendChild(tbtn('−', function () { E.pushUndo('능력 횟수 조정'); t.abilityLeft = Math.max(0, t.abilityLeft - 1); SL.commit(); }));
        ab.appendChild(tbtn('+', function () { E.pushUndo('능력 횟수 조정'); t.abilityLeft++; SL.commit(); }));
        row.appendChild(ab);
        var its = h('div.t-items');
        E.ITEM_IDS.forEach(function (id) {
          var n = t.items.filter(function (x) { return x === id; }).length;
          its.appendChild(h('div.t-item', { 'data-item': id },
            tbtn('−', function () { if (!n) return; E.pushUndo('아이템 회수'); E.takeItem(t.id, id); SL.commit(); }, n ? '' : 'off'),
            h('span', { title: story.items[id].name, html: story.items[id].icon + '<em>' + n + '</em>' }),
            tbtn('+', function () { E.pushUndo('아이템 지급'); E.giveItem(t.id, id); SL.commit(); })));
        });
        row.appendChild(its);
        body.appendChild(row);
      });

      body.appendChild(h('h4', '진행'));
      var prog = h('div.t-row');
      if (S.screen === 'mission' || S.screen === 'intro') {
        prog.appendChild(tbtn('⏭ 이 미션 건너뛰기', function () {
          var mi = S.cur ? S.cur.mIdx : null;
          ui.toggleTeacher(false);
          SL.go(function () { E.skipMission(mi); });
        }, 'wide'));
      }
      if (S.screen === 'mission' && S.cur && S.cur.mini && S.cur.mini.phase !== 'done') {
        prog.appendChild(tbtn('✎ 결과 직접 입력', function () { S.cur.mini.phase = 'result'; ui.toggleTeacher(false); SL.commit(); }, 'wide'));
      }
      if (S.screen === 'mission' && S.cur) {
        prog.appendChild(tbtn('🏁 스테이지 끝내기', function () {
          ui.confirm('남은 미션을 모두 건너뛰고 이 스테이지를 끝낼까요?', function () { ui.toggleTeacher(false); SL.go(function () { E.clearStage(); }); });
        }, 'wide'));
      }
      if (SL.shop) SL.shop.teacherButtons(prog, tbtn); // [shop hook]
      body.appendChild(prog);
      var jump = h('div.t-row.jump', h('span.t-label', '스테이지 이동'));
      E.ORDER.forEach(function (id) {
        jump.appendChild(tbtn(story.stages[id].no.replace('STAGE ', 'S'), function () {
          ui.confirm(story.stages[id].name + ' 앞으로 이동할까요?<br><small>점수·능력·아이템은 그대로입니다. 지금 하던 미션과 토너먼트 대진·경기 결과는 지워집니다.</small>', function () { ui.toggleTeacher(false); SL.go(function () { E.jumpStage(id); }); });
        }, E.stageId() === id ? 'cur' : ''));
      });
      body.appendChild(jump);

      // 토너먼트 직접 관리
      if (S.final) {
        body.appendChild(h('h4', '토너먼트 — 승자 직접 지정'));
        S.final.order.forEach(function (mid) {
          var m = S.final.matches[mid], row = h('div.t-row.match', { 'data-match': mid }, h('span.t-label', m.name));
          [m.a, m.b].forEach(function (tid) {
            if (tid == null) { row.appendChild(h('span.t-tbd', '미정')); return; }
            row.appendChild(tbtn(SL.esc(E.team(tid).name) + (m.winner === tid ? (m.manual ? ' ✓ 교사 지정' : ' ✓ 승') : ''), function () { E.setMatchWinner(mid, tid); SL.commit(); }, m.winner === tid ? 'cur' : ''));
          });
          row.appendChild(tbtn('지움', function () { E.setMatchWinner(mid, null); SL.commit(); }));
          body.appendChild(row);
        });
      }
    }
    body.appendChild(h('h4', '기타'));
    body.appendChild(h('div.t-row',
      tbtn('🗂 관리 화면 열기 (문제·설정)', function () { window.open('admin.html?c=' + encodeURIComponent(SL.store.cls.id), 'sl-admin'); }, 'wide'),
      tbtn('⌂ 타이틀로', function () { ui.toggleTeacher(false); SL.go(function () { SL.atTitle = true; }); }, 'wide')));
    // [수업 마치기] 장면 연결(js/screens-bye.js): 게임 상태는 그대로 둔다
    var byeBtn = tbtn('수업 마치기 — 다음 시간에 만나요', function () { ui.toggleTeacher(false); if (SL.bye) SL.bye.open(); }, 'wide');
    byeBtn.setAttribute('data-act', 'bye-open'); body.appendChild(h('div.t-row', byeBtn));
    var cb = tbtn('🏫 반 바꾸기 — 지금: ' + SL.esc(SL.store.cls.name), function () { ui.toggleTeacher(false); ui.closeModal(); SL.classpick.open(true); }, 'wide');
    cb.setAttribute('data-act', 'class-switch');
    body.appendChild(h('div.t-row', cb));
    if (SL.tutorial) body.appendChild(h('div.t-row', SL.tutorial.teacherBtn(tbtn))); // [tutorial hook]
    body.appendChild(h('p.t-note', '관리 화면에서 바꾼 점수·문제·설정은 이 화면에 바로 반영됩니다.'));
    root.appendChild(body);
    body.scrollTop = keepScroll;
  }

  SL.ui = ui; SL.fx = fx; SL.hud = hud;
})();
