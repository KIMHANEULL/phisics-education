/* 반 고르기 화면과, 게임 중 늘 떠 있는 반 이름표
 * - 게임 창을 새로 열면 먼저 반을 고른다(마지막으로 고른 반을 맨 앞에 크게).
 * - 고른 반은 이 탭(sessionStorage)에 기억한다: 새로고침(F5)하면 다시 묻지 않고 그 반으로 열린다.
 * - 게임 중 반 바꾸기는 선생님만: 반 이름표를 길게(1.2초) 누르거나 교사 메뉴(T)의 [반 바꾸기].
 * - 다른 반을 고르면 지금 반의 진행은 이미 저장돼 있으므로, 남은 타이머만 적어 두고 그 반으로 새로 연다. */
(function () {
  var SL = window.SL, h = SL.h, store = SL.store;
  var SS = 'sl.pick', HOLD = 1200;
  var box = null, tag = null, frame = null, closable = false, primary = null;

  function $(id) { return document.getElementById(id); }
  function sessionPick() { try { return sessionStorage.getItem(SS); } catch (e) { return null; } }
  function remember(cid) { store.setLast(cid); try { sessionStorage.setItem(SS, cid); } catch (e) { /* 아래 choose 가 주소(#c=)로 대신 넘긴다 */ } }
  function hashPick() { var m = /[#&]c=(c\d)/.exec(location.hash || ''); return m ? m[1] : null; }

  var cp = {};
  /* 처음 열 때 어느 반으로 열지, 고르는 화면을 띄울지 */
  cp.initial = function () {
    var ss = sessionPick();
    if (store.CLASS_IDS.indexOf(ss) >= 0) return { id: ss, ask: false };
    // 이 브라우저가 탭 저장(sessionStorage)을 막아 두었으면 주소 끝의 #c= 로 넘겨받는다(새로고침이 끝없이 되풀이되지 않게)
    var hp = hashPick();
    if (store.CLASS_IDS.indexOf(hp) >= 0) { cp.memWarn = true; return { id: hp, ask: false }; }
    return { id: store.getLast() || store.CLASS_IDS[0], ask: true };
  };
  cp.isOpen = function () { return !!(box && box.className === 'show'); };

  function card(c, big) {
    var p = store.peek(c.id), last = c.id === store.getLast();
    var b = h('button' + (big ? '.cp-card.cp-big' : '.cp-card'), { type: 'button', style: '--cc:' + c.color, 'data-class': c.id },
      big ? h('span.cp-badge', closable && store.cls && c.id === store.cls.id ? '지금 반' : last ? '지난번에 고른 반' : '처음 고르기') : null,
      h('span.cp-name', c.name),
      h('span.cp-sub', store.SUBJECTS[c.subject]),
      h('span.cp-state' + (p.empty ? '.cp-none' : ''), p.empty ? '저장된 게임 없음 — 새 게임' : '이어 하기: ' + p.text));
    b.addEventListener('click', function () { choose(c.id); });
    return b;
  }
  function choose(cid) {
    if (closable && store.cls && cid !== store.cls.id) return ask(cid); // 게임 중에는 한 번 더 확인
    go(cid);
  }
  function go(cid) {
    remember(cid);
    var same = store.cls && cid === store.cls.id;
    if (sessionPick() !== cid) {
      // 탭 저장이 막혀 있다: 주소 끝(#c=)으로 넘긴다. 주소가 이미 그 반이면 다시 열 필요가 없다
      if (hashPick() !== cid) { try { location.hash = 'c=' + cid; } catch (e) { /* 무시 */ } }
      cp.memWarn = true;
    }
    if (same) { cp.close(); if (cp.memWarn && SL.ui) SL.ui.toast(MEMWARN); return; }
    // 진행 상태는 바뀔 때마다 저장돼 있다. 돌던 문제 타이머의 남은 시간만 적어 두고 그 반으로 새로 연다
    try { var S = SL.state; store.saveTick(S && S.cur && S.cur.q && S.cur.q.cur); } catch (e) { /* 무시 */ }
    if (box) box.innerHTML = '<div class="cp-wait">반을 바꾸는 중…</div>';
    location.reload();
  }
  var MEMWARN = '이 브라우저는 고른 반을 기억하지 못합니다(저장이 막혀 있음). 이번 창은 주소 끝의 #c= 로 반을 기억합니다.';
  cp.MEMWARN = MEMWARN;
  /* 게임 중 다른 반 고르기: 「○반」 게임을 엽니다 확인 */
  function ask(cid) {
    var c = store.classOf(cid);
    primary = null;
    box.innerHTML = '';
    var yes = ui().btn('「' + SL.esc(c.name) + '」 열기', 'gold huge', function () { go(cid); }, { 'data-act': 'class-go' });
    var back = ui().btn('돌아가기', 'ghost small', function () { cp.open(true); }, { 'data-act': 'class-back' });
    primary = yes;
    box.appendChild(h('div.cp-wrap.cp-ask', { style: '--cc:' + c.color },
      h('h2', '「' + c.name + '」 게임을 엽니다'),
      h('p.cp-help', '지금 「' + store.cls.name + '」의 진행은 그대로 저장돼 있습니다. 다시 이 반을 고르면 이어서 할 수 있습니다.'),
      h('div.cp-foot', back, yes)));
  }
  /* 반 고르기 화면 열기. canClose: 게임 중에 연 경우(지금 반 그대로 닫을 수 있음) */
  cp.open = function (canClose) {
    closable = !!canClose;
    // 게임 중에 열면 돌던 문제 타이머를 멈춘다(반을 고르는 동안 시간이 흐르지 않게)
    if (closable && !store.readonly) {
      try {
        var qc = SL.state && SL.state.cur && SL.state.cur.q && SL.state.cur.q.cur;
        if (qc && qc.phase === 'run' && !qc.paused) { SL.engine.qPause(); SL.commit(); }
      } catch (e) { /* 무시 */ }
    }
    if (!box) { box = h('div#classpick', { role: 'dialog', 'aria-label': '반 고르기' }); $('stage').appendChild(box); }
    box.innerHTML = '';
    var list = store.classes(), firstId = closable && store.cls ? store.cls.id : (store.getLast() || list[0].id);
    var first = list.filter(function (c) { return c.id === firstId; })[0] || list[0];
    primary = card(first, true);
    primary.setAttribute('data-primary-class', '');
    var others = h('div.cp-others', list.filter(function (c) { return c !== first; }).map(function (c) { return card(c, false); }));
    box.appendChild(h('div.cp-wrap',
      h('h2', closable ? '반 바꾸기' : '어느 반 수업인가요?'),
      primary, others,
      h('p.cp-help', closable ? '다른 반을 고르면 지금 반의 진행은 그대로 저장해 두고 그 반 게임을 엽니다.' :
        '반마다 팀·점수·진행이 따로 저장됩니다. 게임 중에 반을 바꾸려면 화면 위 반 이름표를 길게 누르거나 교사 메뉴(T)를 쓰세요.'),
      closable ? h('div.cp-foot', ui().btn('닫기 — 「' + SL.esc(store.cls.name) + '」 계속', 'ghost small', function () { cp.close(); }, { 'data-act': 'class-close' })) : null));
    box.className = 'show';
    paintTag();
  };
  cp.refresh = function () { if (cp.isOpen()) cp.open(closable); };
  cp.close = function () {
    if (box) { box.className = ''; box.innerHTML = ''; }
    primary = null;
    paintTag();
  };
  function ui() { return SL.ui; }

  /* 반 이름표: 화면 위 가운데의 탭 + 화면 테두리(반 색) */
  function paintTag() {
    var c = store.cls;
    if (!tag) {
      tag = h('div#classtag', { role: 'note', 'data-act': 'class-tag' });
      frame = h('div#classframe', { 'aria-hidden': 'true' });
      $('stage').appendChild(frame); $('stage').appendChild(tag);
      var timer = null;
      function cancel() { clearTimeout(timer); timer = null; tag.classList.remove('hold'); }
      tag.addEventListener('pointerdown', function (e) {
        if (store.readonly || cp.isOpen()) return;
        e.preventDefault();
        cancel(); tag.classList.add('hold');
        timer = setTimeout(function () { cancel(); if (SL.ui) { SL.ui.toggleTeacher(false); SL.ui.closeModal(); } cp.open(true); }, HOLD);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { tag.addEventListener(ev, cancel); });
    }
    if (!c) return;
    tag.innerHTML = '';
    tag.appendChild(h('i'));
    tag.appendChild(h('span', c.name));
    tag.setAttribute('aria-label', '지금 반: ' + c.name + ' (선생님: 길게 누르면 반 바꾸기)');
    tag.style.setProperty('--cc', c.color);
    frame.style.setProperty('--cc', c.color);
    var hide = cp.isOpen();
    tag.style.display = hide ? 'none' : '';
    frame.style.display = hide ? 'none' : '';
  }
  cp.paintTag = paintTag;

  /* 고르기 화면이 떠 있는 동안: 엔터·스페이스 = 큰 카드, Esc = 닫기(게임 중에 연 경우만). 다른 키는 아래 게임으로 가지 않는다 */
  window.addEventListener('keydown', function (e) {
    if (!cp.isOpen()) return;
    if (store.readonly || ($('lockwarn') && $('lockwarn').className === 'show')) return; // 중복 창 안내가 떠 있으면 그쪽이 키를 받는다
    var t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t && t.tagName === 'BUTTON' && box.contains(t)) { e.stopImmediatePropagation(); return; } // Tab 으로 고른 카드는 그 카드
    e.stopImmediatePropagation();
    if (e.key === 'Tab') return; // 카드 사이 이동은 허용
    e.preventDefault();
    if (e.repeat) return;
    if ((e.key === 'Enter' || e.key === ' ') && primary) primary.click();
    else if (e.key === 'Escape' && closable) cp.close();
  }, true);
  window.addEventListener('keyup', function (e) {
    if (cp.isOpen() && e.target && box.contains(e.target)) e.stopImmediatePropagation(); // 스페이스로 누른 카드가 눌리게
  }, true);

  SL.classpick = cp;
})();
