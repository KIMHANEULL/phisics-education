/* 시작: 저장된 게임 불러오기, 입력 연결, 관리 화면과 동기화 */
(function () {
  var SL = window.SL, E = SL.engine, ui = SL.ui;

  // 반: 이 탭에서 고른 반이 있으면 그 반, 없으면 마지막으로 고른 반으로 열고 고르기 화면을 띄운다(아래 맨 끝)
  var first = SL.classpick.initial();
  SL.store.useClass(first.id);
  SL.state = SL.store.loadState();
  if (!SL.state) {
    // 저장된 게임이 없거나 읽지 못했다. 손상된 원문이 제자리에 남아 있을 수 있으므로 저장 번호는 그보다 크게 잡는다(새 저장이 "낡은 것"으로 버려지지 않게)
    SL.state = E.newState(); SL.state.rev = Math.max(0, SL.store.storedRev());
  }
  SL.atTitle = true; // 열 때는 항상 타이틀(첫 터치로 소리를 켜기 위해). [이어 하기]로 복귀
  // 문제 타이머가 돌던 중에 닫혔다면: 마지막으로 적어 둔 남은 시간에서 일시정지로 복귀
  SL.store.pauseTimer(SL.state);

  /* ── 게임 창은 하나만: 저장 권한을 가진 창을 localStorage 잠금 키로 표시한다 ──
   * 두 창이 같은 진행 상태를 번갈아 저장하면 서로를 끝없이 다시 그리게 된다.
   * 나중에 열린 창은 저장하지 않고 "이어받기 / 닫기"만 보여 준다. 이어받으면 먼저 창이 물러난다. */
  var LOCK = SL.store.LOCK, myId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), FRESH = 4000;
  function readLock() { try { return JSON.parse(localStorage.getItem(LOCK) || 'null'); } catch (e) { return null; } }
  function beat() { try { localStorage.setItem(LOCK, JSON.stringify({ id: myId, t: Date.now(), cls: SL.store.cls.id })); } catch (e) { /* 저장 공간 문제는 저장 경고가 알린다 */ } }
  function lockBox(show) {
    var box = document.getElementById('lockwarn');
    box.innerHTML = ''; box.className = show ? 'show' : '';
    if (!show) return;
    var note = SL.h('p.lw-note', '');
    var take = SL.h('button.btn.gold.huge', { type: 'button', 'data-act': 'lock-take' }, '이 창에서 이어받기');
    var close = SL.h('button.btn.ghost', { type: 'button', 'data-act': 'lock-close' }, '이 창 닫기');
    take.addEventListener('click', function () {
      SL.store.useClass(SL.store.cls.id); SL.classpick.paintTag(); // 물러나 있는 동안 반 이름·과목이 바뀌었을 수 있다
      var s = SL.store.loadState();
      if (!s) { s = E.newState(); s.rev = Math.max(0, SL.store.storedRev()); }
      SL.store.pauseTimer(s); // 먼저 창에서 돌던 문제 타이머는 새로고침 때처럼 일시정지로 이어받는다
      SL.state = s;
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
  function claim() { SL.store.readonly = false; SL.audio.wake(); beat(); lockBox(false); }
  /* 이 창이 물러난다: 저장을 멈추고, 돌던 타이머·효과음·배경음악도 모두 멈춘다(화면은 그 순간 그대로 선다) */
  function demote() {
    if (SL.store.readonly) return;
    SL.store.saveTick(SL.state.cur && SL.state.cur.q && SL.state.cur.q.cur); // 이어받는 창이 지금의 남은 시간에서 시작하게
    SL.store.readonly = true;
    if (SL.video) SL.video.abort(); // 돌던 오프닝·엔딩 영상도 멈춘다
    ui.toggleTeacher(false); ui.closeModal(); ui.halt(); SL.audio.halt();
    lockBox(true);
  }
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
    // 문제 타이머가 돌고 있으면 지금의 남은 시간을 적어 둔다(다시 열면 여기서 일시정지로 돌아온다)
    try { SL.store.saveTick(SL.state.cur && SL.state.cur.q && SL.state.cur.q.cur); } catch (e) { /* 무시 */ }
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

  /* 스페이스/엔터는 포커스가 어디 있든 화면의 주 버튼(data-primary)으로만 간다.
   * 방금 누른 [실격]·[+]·톱니 같은 버튼에 포커스가 남아 있어도 브라우저가 그 버튼을 다시 누르지 않게 막는다.
   * 그대로 두는 경우(false): 입력 칸, 열린 모달, 물러난 창, 놀이판의 [시작]/[출발](data-keybtn — 스스로 처리),
   * 주 버튼이 없는 화면(타이틀·팀 만들기 등)에서 Tab 으로 고른 버튼. */
  function ownsKey(e) {
    if (e.key !== ' ' && e.key !== 'Enter') return false;
    var t = e.target, tag = (t && t.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return false;
    if (SL.store.readonly || document.getElementById('overlay').className === 'show') return false;
    if (tag === 'BUTTON') {
      if (t.hasAttribute('data-keybtn')) return false;
      if (!document.querySelector('#screen [data-primary]') && t.closest('#screen')) return false;
    }
    return true;
  }
  // 버튼을 터치·클릭한 뒤에는 포커스를 거둔다(키보드 Tab 으로 고른 포커스는 그대로 둔다)
  document.addEventListener('click', function (e) {
    var b = e.detail > 0 && e.target && e.target.closest && e.target.closest('button');
    if (b && !b.hasAttribute('data-keybtn') && document.activeElement === b) b.blur();
  });
  document.addEventListener('keyup', function (e) { if (ownsKey(e)) e.preventDefault(); });

  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (SL.store.readonly) return; // 물러난 창은 키보드로도 움직이지 않는다
    var mine = ownsKey(e);
    if (mine) e.preventDefault(); // 포커스가 남은 버튼의 기본 click 을 막는다(키 반복 포함)
    if (e.repeat) return; // 키를 누르고 있어 거듭 들어오는 입력은 한 번으로 친다
    var modalOpen = document.getElementById('overlay').className === 'show';
    if (e.key === 'Escape') { if (modalOpen) ui.closeModal(); else ui.toggleTeacher(false); return; }
    if (modalOpen) return;
    if ((e.key === 't' || e.key === 'T' || e.key === 'ㅅ') && SL.screenName() !== 'title') { ui.toggleTeacher(); return; }
    if (e.key === 'f' || e.key === 'F') { ui.fullscreen(); return; }
    if (e.key === ' ' || e.key === 'Enter') {
      // 스페이스/엔터 = 화면의 주 버튼(리모컨·키보드 진행용)
      if (!mine) return;
      if (SL.busy()) return; // 화면 전환 중에 한 번 더 눌린 것은 버린다(다음 화면의 버튼까지 누르지 않게)
      var p = document.querySelector('#screen [data-primary]');
      // 아직 누를 수 없는 버튼(지도에서 말이 움직이는 동안 등)은 키보드로도 누르지 않는다
      if (p && !p.disabled && getComputedStyle(p).pointerEvents !== 'none') p.click();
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
    if (e.key === SL.store.CLASSES) {
      // 관리 화면에서 반 이름·색·과목을 바꿨다: 이름표를 다시 칠하고, 과목이 바뀌었으면 그 과목의 은행을 쓴다(물러난 창도 키·이름표는 맞춰 둔다)
      var bank0 = K.bank;
      SL.store.useClass(SL.store.cls.id); SL.classpick.paintTag();
      if (SL.store.readonly) return;
      SL.classpick.refresh();
      if (K.bank !== bank0) SL.render();
      return;
    }
    if (SL.store.readonly) return;
    if (e.key === K.state || e.key === null) {
      var s = SL.store.loadState(), cur = SL.state;
      if (s && cur && s.rev === cur.rev && s.at === cur.at) return; // 같은 저장(가져오기를 되돌린 경우 등): 다시 그리지 않는다
      if (!s) { SL.state = E.newState(); SL.state.rev = Math.max(0, SL.store.storedRev()); SL.atTitle = true; SL.hud.reset(); }
      else {
        // 이 창에서 돌던 그 타이머가 아니면(가져온 상태·다른 문제) 돌던 타이머는 일시정지로 받는다
        var nq = s.cur && s.cur.q && s.cur.q.cur, oq = cur && cur.cur && cur.cur.q && cur.cur.q.cur;
        if (nq && nq.phase === 'run' && !nq.paused && !(oq && oq.phase === 'run' && !oq.paused && oq.id === nq.id && oq.endsAt === nq.endsAt)) SL.store.pauseTimer(s, true);
        SL.state = s;
      }
      ui.closeModal();
      SL.render(); // 미니게임·맞대결이 달리는 중이면 그 판은 그대로 두고 점수판만 새로 그린다(ui.hold)
    } else if (e.key === K.bank || e.key === K.config) {
      var S = SL.state, playing = S.screen === 'mission' && S.cur && S.cur.mini && S.cur.mini.phase === 'play';
      // n선승 설정이 낮아져 이미 그 승수에 닿은 경기가 있으면 바로 승자를 정한다
      if (e.key === K.config && S.final && E.applyWinsNeeded()) { SL.save(); SL.render(); return; }
      if (!playing && S.screen !== 'match') SL.render();
    }
  });

  SL.render();
  SL.classpick.paintTag();
  if (first.ask) SL.classpick.open(false);
  if (SL.classpick.memWarn) ui.toast(SL.classpick.MEMWARN);
})();
