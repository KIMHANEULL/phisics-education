/* 화면: 미션(퀴즈). 미니게임은 screens-mini.js */
(function () {
  var SL = window.SL, h = SL.h, E = SL.engine, ui = SL.ui, fx = SL.fx;
  var story = window.SL_STORY;
  var NUM = ['①', '②', '③', '④', '⑤', '⑥'];
  var TYPE_NAME = { mc: '객관식', ox: 'O / X', short: '단답', open: '공개 판정' };

  /* 위쪽 띠: 스테이지 이름 + 미션 진행 */
  SL.topbar = function (root) {
    var S = SL.state, c = S.cur, st = story.stages[c.stageId];
    var pips = h('div.tb-missions');
    c.missions.forEach(function (m, i) {
      pips.appendChild(h('span.tb-m', { class: i < c.mIdx ? 'done' : i === c.mIdx ? 'cur' : '' }, SL.store.missionName(m)));
    });
    root.appendChild(h('div.topbar', h('div.tb-stage', h('small', st.no), h('b', st.name)), pips));
  };

  /* 진행자 캐릭터(문제 화면 왼쪽) */
  SL.hostBox = function (say, pose) {
    var S = SL.state, st = story.stages[S.cur.stageId], c = story.characters[st.host];
    return h('div.host', { style: '--c:' + c.color + ';--d:' + c.dark },
      say ? h('div.host-say', say) : null,
      ui.charImg(st.host, '', pose || 'idle', 'host'), h('div.host-name', c.name));
  };

  SL.screens.mission = function (root) {
    var S = SL.state, c = S.cur;
    SL.topbar(root);
    if (c.q) quiz(root); else if (c.mini) SL.miniScreen(root);
  };

  /* 미션 시작 카드 */
  SL.missionCard = function (root, opts) {
    var S = SL.state, c = S.cur, m = E.mission();
    var card = h('div.mcard',
      h('div.mc-no', 'MISSION ' + (c.mIdx + 1) + ' / ' + c.missions.length),
      h('div.mc-name', SL.store.missionName(m)),
      opts.sub ? h('div.mc-sub', opts.sub) : null,
      opts.rules ? h('ol.mc-rules', opts.rules.map(function (r) { return h('li', r); })) : null,
      opts.warn ? h('div.mc-warn', opts.warn) : null,
      h('div.mc-btns', opts.buttons));
    root.appendChild(h('div.mission-card-wrap', SL.hostBox(), card));
  };

  function quiz(root) {
    var S = SL.state, c = S.cur, q = c.q, m = E.mission();
    var mi = c.mIdx, qi = q.idx; // 이 화면이 그려진 때의 미션·문제 번호(버튼이 두 번 눌려도 한 번만 넘어가게)
    if (q.phase === 'card') {
      var n = q.ids.length;
      return SL.missionCard(root, {
        sub: n ? '문제 ' + n + '개 · 정답은 말이나 미니보드로!' : null,
        warn: n === 0 ? '이 스테이지에 쓸 수 있는 문제가 없습니다. 관리 화면에서 문제를 추가하거나 켜 주세요.' :
          (n < m.count ? '준비된 문제가 ' + n + '개뿐이라 ' + n + '문제만 진행합니다.' : null),
        buttons: [n ? ui.btn('미션 시작 ▶', 'gold huge', function () {
          SL.audio.sfx('start');
          if (!E.startQuestion()) { SL.go(function () { E.nextMission(mi); }); return; }
          SL.commit();
        }, { 'data-act': 'mission-start', 'data-primary': true }) :
          ui.btn('다음으로 ▶', 'gold huge', function () { SL.go(function () { E.nextMission(mi); }); }, { 'data-act': 'mission-skip', 'data-primary': true })]
      });
    }
    var d = E.qData(), qc = q.cur;
    if (!d || !qc) {
      // 진행 중에 문항이 지워진 경우
      root.appendChild(h('div.mission-card-wrap', h('div.mcard', h('div.mc-name', '문제를 찾을 수 없습니다'),
        h('div.mc-btns', ui.btn('다음으로 ▶', 'gold huge', function () { E.qNext(qi); SL.commit(); }, { 'data-act': 'q-next', 'data-primary': true })))));
      return;
    }
    var before = qc.phase === 'read' || qc.phase === 'run' || qc.phase === 'timeup';
    var revealed = !before;

    // 머리띠
    var head = h('div.qhead',
      h('span.q-no', 'Q' + (q.idx + 1), h('small', ' / ' + q.ids.length)),
      d.category ? h('span.q-cat', d.category) : null,
      h('span.q-type', TYPE_NAME[d.type]),
      h('span.q-pts', h('i.gem'), String(d.points)),
      d.penalty > 0 ? h('span.q-danger', '⚠ 위험 문제 · 오답 −' + d.penalty) : null,
      qc.treasure ? h('span.q-treasure', '🎁 보물 문제 · 정답 팀 아이템') : null);

    var textEl = h('div.qtext', d.text);
    var img = ui.zoomable(SL.qImage(d.image));
    var top = h('div.qtop', textEl);

    var body = null;
    if (d.type === 'mc') {
      body = h('div.choices.c' + d.choices.length);
      d.choices.forEach(function (ch, i) {
        var removed = qc.removed.indexOf(i) >= 0;
        body.appendChild(h('div.choice', { 'data-i': i, class: (removed ? 'removed ' : '') + (revealed ? (i === d.answer ? 'right' : 'dim') : '') },
          h('span.c-num', NUM[i] || String(i + 1)), h('span.c-text', removed ? '' : ch)));
      });
      if (qc.removed.length) head.appendChild(h('span.q-lens', '🔍 보기 2개 제거 · 모두에게 보임'));
    } else if (d.type === 'ox') {
      body = h('div.oxrow',
        h('div.ox.o', { class: revealed ? (d.answer === 'O' ? 'right' : 'dim') : '' }, 'O'),
        h('div.ox.x', { class: revealed ? (d.answer === 'X' ? 'right' : 'dim') : '' }, 'X'));
    }
    var ans = null;
    if (revealed) {
      if (d.type === 'mc' || d.type === 'ox') {
        // 정답은 보기에서 초록으로 표시되므로 해설만 덧붙인다
        if (d.explanation) ans = h('div.answer', h('span.a-label', '해설'), h('span.a-exp', d.explanation));
      } else {
        ans = h('div.answer', h('span.a-label', '정답'), h('b.a-text', d.answer || '선생님이 직접 공개!'), d.explanation ? h('p.a-exp', d.explanation) : null);
      }
    }
    // 그림이 있는 문제: 문장은 위에 한 줄로, 그 아래 왼쪽에 보기·오른쪽에 그림을 크게 둔다(그림을 누르면 화면 가득 확대)
    var board = h('div.qboard', { class: 'ph-' + qc.phase + (d.penalty > 0 ? ' danger' : '') + (qc.treasure ? ' treasure' : '') + (img ? ' has-img' : ''), 'data-qid': d.id },
      head, top, img ? h('div.qrow', body ? h('div.qrow-left', body) : null, img) : body, ans);

    // 타이머 + 버튼
    var R = 118, CIRC = 2 * Math.PI * R;
    var ring = h('div.timer', {
      html: '<svg viewBox="-140 -140 280 280"><circle r="' + R + '" class="t-bg"/><circle r="' + R + '" class="t-fg" transform="rotate(-90)" stroke-dasharray="' + CIRC.toFixed(1) + '" stroke-dashoffset="0"/></svg><b class="t-num"></b><small class="t-cap"></small>'
    });
    var fg = ring.querySelector('.t-fg'), num = ring.querySelector('.t-num'), cap = ring.querySelector('.t-cap');
    var total = (d.time + qc.extra) * 1000;
    function paint(leftMs, label) {
      var sec = Math.ceil(leftMs / 1000 - 1e-6);
      num.textContent = String(Math.max(0, sec));
      fg.setAttribute('stroke-dashoffset', (CIRC * (1 - SL.clamp(leftMs / Math.max(total, leftMs, 1), 0, 1))).toFixed(1));
      ring.classList.toggle('hot', leftMs <= 5000 && qc.phase === 'run');
      cap.textContent = label;
    }
    var side = h('div.qside', ring);
    var actions = h('div.q-actions');
    side.appendChild(actions);

    function reveal() {
      E.qReveal(); SL.commit();
      SL.audio.sfx('reveal'); fx.flash('white');
    }
    function applyFlow() {
      var ask = E.qShieldAsk();
      if (ask.length) {
        var t = E.team(ask[0]), tc = E.charOf(t);
        ui.modal({
          cls: 'use-modal shield-ask', title: '<span class="big-ico">' + tc.ability.icon + '</span> 방패를 쓸까요?',
          body: '<p class="who" style="color:' + tc.color + '">' + SL.esc(t.name) + '</p><p>위험 문제 오답으로 조각 ' + d.penalty + '개를 잃습니다. 암석 방패로 막을까요? (남은 횟수 ' + t.abilityLeft + ')</p>',
          buttons: [
            { label: '쓰지 않는다', cls: 'ghost', attrs: { 'data-no': true }, fn: function () { E.qSetShield(t.id, false); applyFlow(); } },
            { label: '방패 사용!', cls: 'gold', attrs: { 'data-yes': true }, fn: function () { E.qSetShield(t.id, true); applyFlow(); } }
          ]
        });
        return;
      }
      E.qApply(); SL.commit();
      var dl = S.cur.q.cur.deltas, anyO = false, anyX = false;
      S.teams.forEach(function (t) {
        var r = dl[t.id];
        if (r.mark === 'o') anyO = true;
        if (r.mark === 'x') anyX = true;
        if (r.info.shield) { SL.audio.sfx('shield'); fx.cutin(t, '🛡️ 암석 방패', '감점을 막아 냈다!'); }
      });
      if (anyO) { SL.audio.sfx('ok'); fx.flash('green'); }
      else if (anyX) { SL.audio.sfx('bad'); fx.flash('red'); fx.shake(); }
      (S.cur.q.cur.gifts || []).forEach(function (g, i) {
        var pl = SL.hud.plate(g.tid);
        if (pl) { var p = ui.pos(pl); ui.later(function () { fx.floatText(p.x, p.y - 170, story.items[g.item].icon + ' ' + story.items[g.item].name, 'gift'); SL.audio.sfx('item'); }, 500 + i * 200); }
      });
    }

    if (qc.phase === 'read') {
      paint(total, '준비');
      actions.appendChild(ui.btn('▶ 시작', 'gold huge', function () { E.qStart(); SL.audio.sfx('start'); SL.commit(); }, { 'data-act': 'q-start', 'data-primary': true }));
      actions.appendChild(ui.btn('정답 공개', 'ghost', reveal, { 'data-act': 'q-reveal' }));
    } else if (qc.phase === 'run') {
      var lastSec = null;
      var tick = function () {
        var left = qc.paused ? qc.left : qc.endsAt - Date.now();
        paint(Math.max(0, left), qc.paused ? '일시정지' : '남은 시간');
        var sec = Math.ceil(left / 1000);
        if (!qc.paused && sec !== lastSec) {
          if (lastSec != null && sec > 0 && sec <= 10) SL.audio.sfx(sec <= 5 ? 'tickHot' : 'tick');
          lastSec = sec;
        }
        if (!qc.paused && left <= 0) { E.qTimeup(); SL.audio.sfx('timeup'); fx.flash('red'); SL.commit(); }
      };
      // 남은 시간을 2초마다 적어 둔다: 도중에 새로고침해도 처음 시간으로 돌아가지 않는다
      SL.store.saveTick(qc);
      ui.every(function () { SL.store.saveTick(qc); }, 2000);
      // 첫 검사는 다음 틱에: 그리는 도중에 시간 종료 → 다시 그리기가 겹치지 않게
      paint(Math.max(0, qc.paused ? qc.left : qc.endsAt - Date.now()), qc.paused ? '일시정지' : '남은 시간');
      ui.later(tick, 0); ui.every(tick, 100);
      actions.appendChild(ui.btn('정답 공개', 'gold huge', reveal, { 'data-act': 'q-reveal', 'data-primary': true }));
      actions.appendChild(ui.btn(qc.paused ? '▶ 계속' : '⏸ 일시정지', 'ghost', function () { E.qPause(); SL.commit(); }, { 'data-act': 'q-pause' }));
    } else if (qc.phase === 'timeup') {
      paint(0, '시간 종료!'); ring.classList.add('over');
      actions.appendChild(ui.btn('정답 공개', 'gold huge', reveal, { 'data-act': 'q-reveal', 'data-primary': true }));
    } else if (qc.phase === 'reveal') {
      ring.classList.add('mini');
      paint(0, '');
      actions.appendChild(h('div.q-guide', h('b', '정답 팀을 눌러 주세요'), h('span', '아래 팀 카드 · 한 번 O, 두 번 X')));
      actions.appendChild(ui.btn('점수 반영 ✓', 'gold huge', applyFlow, { 'data-act': 'q-apply', 'data-primary': true }));
      SL.hud.onPlate = function (tid) { E.qMark(tid); SL.audio.sfx('mark'); SL.commit(); };
    } else {
      ring.classList.add('mini');
      paint(0, '');
      var last = q.idx + 1 >= q.ids.length;
      actions.appendChild(ui.btn(last ? '미션 완료 ▶' : '다음 문제 ▶', 'gold huge', function () {
        if (last) SL.go(function () { E.qNext(qi); });
        else if (E.qNext(qi)) { SL.audio.sfx('whoosh'); SL.commit(); }
      }, { 'data-act': 'q-next', 'data-primary': true }));
    }

    // 진행 캐릭터의 표정: 문제를 읽는 동안 = 생각, 시간 종료·정답 공개 = 놀람, 채점 뒤 = 정답 팀이 있으면 기쁨 / 오답뿐이면 시무룩
    var hostPose = (qc.phase === 'read' || qc.phase === 'run') ? 'think' : (qc.phase === 'timeup' || qc.phase === 'reveal') ? 'surprised' : 'idle';
    if (qc.phase === 'scored' && qc.deltas) {
      var marksNow = S.teams.map(function (t) { return qc.deltas[t.id] && qc.deltas[t.id].mark; });
      hostPose = marksNow.indexOf('o') >= 0 ? 'happy' : marksNow.indexOf('x') >= 0 ? 'sad' : 'idle';
    }
    if (qc.phase === 'run' && !qc.paused) SL.audio.duck(true); // 타이머가 가는 동안은 배경음악을 살짝 낮춘다
    root.appendChild(h('div.quiz', SL.hostBox(null, hostPose), board, side));
    fitText(board, textEl, img ? 50 : 72);
  }

  /* 긴 문제는 글자를 줄여서 판 안에 넣는다 */
  function fitText(board, textEl, start) {
    var size = start || 72, top = textEl.parentNode;
    textEl.style.fontSize = size + 'px';
    while (size > 30 && (textEl.offsetHeight > top.clientHeight + 2 || board.scrollHeight > board.clientHeight + 2)) {
      size -= 3; textEl.style.fontSize = size + 'px';
    }
  }
})();
