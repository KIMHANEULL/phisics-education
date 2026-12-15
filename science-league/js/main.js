/* 시작: 저장된 게임 불러오기, 입력 연결, 관리 화면과 동기화 */
(function () {
  var SL = window.SL, E = SL.engine, ui = SL.ui;

  SL.state = SL.store.loadState() || E.newState();
  SL.atTitle = true; // 열 때는 항상 타이틀(첫 터치로 소리를 켜기 위해). [이어 하기]로 복귀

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
    if (e.target.id === 'overlay') ui.closeModal(); // 바깥을 누르면 닫힘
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
