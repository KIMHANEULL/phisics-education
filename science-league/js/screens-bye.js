/* 수업 마치기 장면 「다음 시간에 만나요」
 * 게임 화면(#screen) 위에 덮는 층이다. 게임 상태(SL.state)는 읽지도 바꾸지도 않고, 저장도 하지 않는다.
 * 닫으면(클릭·Esc·[돌아가기]) 층만 걷어 내므로 연 자리(교사 메뉴를 연 화면, 최종 결과)로 그대로 돌아간다. */
(function () {
  var SL = window.SL, h = SL.h;
  // 네 친구: 손 흔드는 그림(발끝이 그림 아래에서 같은 높이), 광장 위 가운데 x
  var CAST = [
    { id: 'newdong', x: 330 }, { id: 'molbing', x: 760 }, { id: 'banaroong', x: 1170 }, { id: 'muam', x: 1595 }
  ];
  var box = null, openedAt = 0, keyFn = null;
  var bye = {};
  // 그림 위치(그림이 없을 때의 대체 화면을 검사할 때 바꿔 볼 수 있게 밖으로 둔다)
  bye.art = { bg: 'assets/story/village.jpg', pose: 'assets/characters/poses/{id}-wave.png' };

  bye.isOpen = function () { return !!box; };

  /* 손 그림(이모지 글꼴이 없는 PC 에서도 보이게 SVG 로) */
  var HAND = '<svg class="bye-hand" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#0b0824" stroke-width="4" stroke-linejoin="round" fill="#ffd27a">' +
    '<path d="M18 36 V16 a4 4 0 0 1 8 0 V30 V10 a4 4 0 0 1 8 0 V30 V12 a4 4 0 0 1 8 0 V32 V20 a4 4 0 0 1 8 0 V40 c0 12 -8 20 -18 20 c-8 0 -12 -4 -16 -10 l-8 -12 a4 4 0 0 1 6 -5 z"/></g>' +
    '<g stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".9"><path d="M8 14 l-4 -3"/><path d="M6 24 h-5"/><path d="M12 6 l-2 -4"/></g></svg>';

  /* 끝맺음 징글: 밝게 올라가는 종소리 + 마지막 화음. 소리 꺼짐·창이 물러난 상태에서는 울리지 않는다 */
  function jingle() {
    var A = SL.audio;
    if (!A || !A.ctx || A.ctx.state !== 'running' || A.muted || A.halted || !A.sfxGain) return;
    try {
      var c = A.ctx, t0 = c.currentTime + 0.05, out = c.createGain();
      out.gain.value = 0.9; out.connect(A.sfxGain);
      var hz = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
      var bell = function (n, t, v, tau) {
        [[1, v], [3, v * 0.2]].forEach(function (p) {
          var o = c.createOscillator(), g = c.createGain();
          o.type = 'sine'; o.frequency.value = hz(n) * p[0];
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p[1], t + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t + tau * (p[0] === 1 ? 3 : 1));
          o.connect(g); g.connect(out); o.start(t); o.stop(t + tau * 3 + 0.05);
        });
      };
      [72, 76, 79, 84, 81, 84].forEach(function (n, i) { bell(n, t0 + i * 0.13, 0.11, 0.25); });
      [72, 76, 79, 88].forEach(function (n) { bell(n, t0 + 0.85, 0.07, 0.6); });
      setTimeout(function () { try { out.disconnect(); } catch (e) { /* 무시 */ } }, 4000);
    } catch (e) { /* 소리 실패는 진행에 영향 없음 */ }
  }

  function charEl(c, i) {
    var img = h('img.bye-img', { src: bye.art.pose.replace('{id}', c.id), alt: '', draggable: 'false' });
    var sway = h('div.bye-sway', img);
    var ch = h('div.bye-ch', { style: 'left:' + c.x + 'px;--d:' + (i * 0.22) + 's', 'data-char': c.id },
      h('i.bye-shadow'), h('div.bye-hop', sway));
    img.addEventListener('load', function () { img.style.height = Math.round(img.naturalHeight / 2) + 'px'; ch.classList.add('ok'); });
    img.addEventListener('error', function () {
      // 손 흔드는 그림이 없으면 게임의 기본 캐릭터 그림(기쁨 자세)으로
      sway.innerHTML = '';
      try { sway.appendChild(SL.ui.charImg(c.id, 'bye-alt', 'cheer')); } catch (e) { /* 그림 없이도 장면은 연다 */ }
      ch.classList.add('ok', 'alt');
    });
    return ch;
  }

  function particles(layer) {
    for (var i = 0; i < 18; i++) {
      layer.appendChild(h('i.bye-petal', { style: 'left:' + Math.round(Math.random() * 1920) + 'px;animation-delay:' + (-Math.random() * 12).toFixed(2) + 's;animation-duration:' + (9 + Math.random() * 6).toFixed(2) + 's;--r:' + Math.round(Math.random() * 360) + 'deg' }));
    }
    for (var j = 0; j < 22; j++) {
      layer.appendChild(h('i.bye-fly', { style: 'left:' + Math.round(80 + Math.random() * 1760) + 'px;top:' + Math.round(300 + Math.random() * 700) + 'px;animation-delay:' + (-Math.random() * 5).toFixed(2) + 's' }));
    }
  }

  bye.open = function () {
    if (box || (SL.store && SL.store.readonly)) return;
    var stage = document.getElementById('stage');
    var cls = SL.store && SL.store.cls ? SL.store.cls.name : '';
    var low = !!(SL.art && SL.art.low);
    var bg = h('div.bye-bg');
    var BG = bye.art.bg, probe = new Image();
    probe.onload = function () { bg.style.backgroundImage = 'url("' + BG + '")'; };
    probe.onerror = function () { bg.classList.add('none'); }; // 그림이 없으면 노을빛 그라데이션
    probe.src = BG;
    var cast = h('div.bye-cast');
    CAST.forEach(function (c, i) { cast.appendChild(charEl(c, i)); });
    var fxl = h('div.bye-fx', { 'aria-hidden': 'true' });
    if (!low) particles(fxl);
    var back = h('button.btn.blue.bye-back', { type: 'button', 'data-act': 'bye-back' }, '돌아가기');
    box = h('div#bye', { role: 'dialog', 'aria-label': '다음 시간에 만나요', class: low ? 'low' : '' },
      bg, fxl, cast,
      h('div.bye-title',
        h('div.bye-sub', '오늘도 수고했어요!'),
        h('div.bye-big', { html: '<span>다음 시간에 만나요!</span>' + HAND }),
        h('div.bye-cls', 'SCIENCE LEAGUE' + (cls ? ' · ' + cls : ''))),
      back);
    box.addEventListener('click', function () { if (performance.now() - openedAt > 500) bye.close(); });
    // 떠 있는 동안 키는 아래 게임으로 가지 않는다(스페이스가 화면의 주 버튼을 누르지 않게). Esc·엔터·스페이스 = 닫기
    keyFn = function (e) {
      if (!box) return;
      e.stopImmediatePropagation(); e.preventDefault();
      if (e.repeat) return;
      if (e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && performance.now() - openedAt > 500)) bye.close();
    };
    window.addEventListener('keydown', keyFn, true);
    stage.appendChild(box);
    openedAt = performance.now();
    jingle();
    return box;
  };

  bye.close = function () {
    if (!box) return;
    window.removeEventListener('keydown', keyFn, true);
    if (box.parentNode) box.parentNode.removeChild(box);
    box = null; keyFn = null;
  };

  SL.bye = bye;
})();
