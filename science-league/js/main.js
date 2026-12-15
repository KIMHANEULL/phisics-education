/* 시작: 저장된 게임 불러오기, 입력 연결, 관리 화면과 동기화 */
(function () {
  var SL = window.SL, E = SL.engine, ui = SL.ui;

  SL.state = SL.store.loadState() || E.newState();
  SL.atTitle = true; // 열 때는 항상 타이틀(첫 터치로 소리를 켜기 위해). [이어 하기]로 복귀
  // 문제 타이머가 돌던 중에 닫혔다면: 마지막으로 저장된 시각의 남은 시간에서 일시정지로 복귀
  (function () {
    var S = SL.state, qc = S.cur && S.cur.q && S.cur.q.cur;
    if (qc && qc.phase === 'run' && !qc.paused) { qc.paused = true; qc.left = Math.max(0, qc.endsAt - (S.at || Date.now())); }
  })();

  /* ── 게임 창은 하나만: 저장 권한을 가진 창을 localStorage 잠금 키로 표시한다 ──
   * 두 창이 같은 진행 상태를 번갈아 저장하면 서로를 끝없이 다시 그리게 된다.
   * 나중에 열린 창은 저장하지 않고 "이어받기 / 닫기"만 보여 준다. 이어받으면 먼저 창이 물러난다. */
  var LOCK = SL.store.LOCK, myId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), FRESH = 4000;
  function readLock() { try { return JSON.parse(localStorage.getItem(LOCK) || 'null'); } catch (e) { return null; } }
  function beat() { try { localStorage.setItem(LOCK, JSON.stringify({ id: myId, t: Date.now() })); } catch (e) { /* 저장 공간 문제는 저장 경고가 알린다 */ } }
  function lockBox(show) {
    var box = document.getElementById('lockwarn');
    box.innerHTML = ''; box.className = show ? 'show' : '';
    if (!show) return;
    var note = SL.h('p.lw-note', '');
    var take = SL.h('button.btn.gold.huge', { type: 'button', 'data-act': 'lock-take' }, '이 창에서 이어받기');
    var close = SL.h('button.btn.ghost', { type: 'button', 'data-act': 'lock-close' }, '이 창 닫기');
    take.addEventListener('click', function () {
      var s = SL.store.loadState();
      SL.state = s || E.newState();
      claim(); ui.closeModal(); SL.hud.reset(); SL.atTitle = true; SL.render();
    });
    close.addEventListener('click', function () {
      window.close();
      setTimeout(function () { note.textContent = '브라우저가 창을 닫지 못하게 막았습니다. 이 탭을 직접 닫아 주세요.'; }, 400);
    });
    box.appendChild(SL.h('div.lw-box', SL.h('h2', '이미 다른 창에서 게임이 열려 있습니다'),
      SL.h('p', '게임 창은 하나만 써야 점수와 진행이 꼬이지 않습니다. 이 창은 저장하지 않습니다.'),
      SL.h('p', '먼저 열어 둔 창을 계속 쓰려면 이 창을 닫고, 이 창으로 옮겨 오려면 [이어받기]를 누르세요(먼저 창은 멈춥니다).'),
      SL.h('div.lw-btns', close, take), note));
  }
  function claim() { SL.store.readonly = false; beat(); lockBox(false); }
  function demote() { if (SL.store.readonly) return; SL.store.readonly = true; ui.toggleTeacher(false); lockBox(true); }
  (function () {
    var l = readLock();
    if (l && l.id !== myId && Date.now() - l.t < FRESH) demote(); else claim();
  })();
  setInterval(function () {
    if (SL.store.readonly) return;
    var l = readLock();
    if (l && l.id !== myId && Date.now() - l.t < FRESH) demote(); else beat();
  }, 1500);
  window.addEventListener('pagehide', function () {
    var l = readLock();
    if (!SL.store.readonly && l && l.id === myId) { try { localStorage.removeItem(LOCK); } catch (e) { /* 무시 */ } }
  });

  ui.fit();
  // 스테이지가 안에서 밀려 보이는 일이 없게(포커스 이동 등)
  document.getElementById('stage').addEventListener('scroll', function () { this.scrollLeft = 0; this.scrollTop = 0; });
  window.addEventListener('scroll', function () { window.scrollTo(0, 0); });
  window.addEventListener('resize', ui.fit);
  document.addEventListener('fullscreenchange', ui.fit);

  // 브라우저 자동재생 제한: 첫 입력 뒤 소리 시작
  ['pointerdown', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { SL.audio.unlock(); }, { capture: true });
  });

  document.getElementById('gear').addEventListener('click', function () { ui.toggleTeacher(); });
  document.getElementById('overlay').addEventListener('click', function (e) {
    if (e.target.id === 'overlay' && !ui.modalFresh()) ui.closeModal(); // 바깥을 누르면 닫힘(뜬 직후의 연속 터치는 무시)
  });

  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var modalOpen = document.getElementById('overlay').className === 'show';
    if (e.key === 'Escape') { if (modalOpen) ui.closeModal(); else ui.toggleTeacher(false); return; }
    if (modalOpen) return;
    if ((e.key === 't' || e.key === 'T' || e.key === 'ㅅ') && SL.screenName() !== 'title') { ui.toggleTeacher(); return; }
    if (e.key === 'f' || e.key === 'F') { ui.fullscreen(); return; }
    if (e.key === ' ' || e.key === 'Enter') {
      // 스페이스/엔터 = 화면의 주 버튼(리모컨·키보드 진행용)
      if (tag === 'BUTTON') return;
      var p = document.querySelector('#screen [data-primary]');
      if (p && !p.disabled) { e.preventDefault(); p.click(); }
    }
  });

  // 길게 눌러 뜨는 메뉴·드래그 방지(전자칠판)
  document.addEventListener('contextmenu', function (e) { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { e.preventDefault(); });

  // 관리 화면(다른 창)에서 바꾼 내용 반영
  window.addEventListener('storage', function (e) {
    var K = SL.store.K;
    if (e.key === LOCK) {
      var l = null;
      try { l = JSON.parse(e.newValue || 'null'); } catch (err) { l = null; }
      if (l && l.id !== myId) demote(); // 다른 창이 이어받았다
      return;
    }
    if (SL.store.readonly) return;
    if (e.key === K.state || e.key === null) {
      var s = SL.store.loadState();
      if (!s) { SL.state = E.newState(); SL.atTitle = true; SL.hud.reset(); }
      else SL.state = s;
      ui.closeModal();
      SL.render();
    } else if (e.key === K.bank || e.key === K.config) {
      var S = SL.state, playing = S.screen === 'mission' && S.cur && S.cur.mini && S.cur.mini.phase === 'play';
      if (!playing && S.screen !== 'match') SL.render();
    }
  });

  SL.render();
})();
