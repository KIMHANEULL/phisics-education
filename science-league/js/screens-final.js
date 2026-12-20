/* 화면: 대진표 · 맞대결 · 우승 발표 · 엔딩 · 최종 결과 */
(function () {
  var SL = window.SL, h = SL.h, E = SL.engine, ui = SL.ui, fx = SL.fx, P = SL.physics;
  var story = window.SL_STORY;
  var NUM = ['①', '②', '③', '④', '⑤', '⑥'];

  /* 그릴 수 없는 상태(경기·순위 정보가 비었음)면 대진표로 돌려보낸다 */
  function toBracket(root) {
    var S = SL.state;
    S.screen = 'bracket';
    if (S.final) { S.final.cur = null; S.final.round = null; }
    SL.save();
    setTimeout(SL.render, 0);
  }
  function rankingOf() {
    var f = SL.state.final;
    if (f && !Array.isArray(f.ranking)) f.ranking = E.finalRanking();
    return f && Array.isArray(f.ranking) && f.ranking.every(function (id) { return !!E.team(id); }) ? f.ranking : null;
  }
  function pips(n, need) {
    var el = h('span.wpips');
    for (var i = 0; i < need; i++) el.appendChild(h('i', { class: i < n ? 'on' : '' }));
    return el;
  }

  /* ── 대진표 ── */
  var LAYOUT = { // [left, top] · 선은 상자 가운데(top + 130)를 잇는다
    4: { sf1: [110, 120], sf2: [110, 500], final: [1010, 130], third: [1010, 440], lines: ['M650,250 H830 V260 H1010', 'M650,630 H830 V260'] },
    3: { sf1: [150, 450], final: [1010, 230], lines: ['M690,580 H850 V360 H1010'] },
    2: { final: [640, 260], lines: [] }
  };
  SL.screens.bracket = function (root) {
    var S = SL.state, f = S.final, need = SL.store.getConfig().winsNeeded;
    if (!f) { E.buildBracket(); f = S.final; SL.save(); }
    if (E.applyWinsNeeded()) SL.save(); // n선승 설정이 낮아져 이미 승수에 닿은 경기가 있으면 바로 승자로
    var lay = LAYOUT[Math.min(4, f.n)], nextId = E.nextMatchId(), done = E.finalDone();
    var wrap = h('div.bracket');
    wrap.appendChild(h('div.br-title', h('small', 'FINAL · 코어 아레나'), h('b', '점화자 결정전'), story.creed ? h('em.creed', story.creed) : null));
    wrap.appendChild(h('div', { html: '<svg class="br-lines" viewBox="0 0 1920 830">' + lay.lines.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</svg>' }));
    f.order.forEach(function (mid) {
      var m = f.matches[mid], pos = lay[mid];
      var box = h('div.br-match', { 'data-match': mid, class: (mid === 'final' ? 'is-final ' : '') + (mid === nextId ? 'next ' : '') + (m.winner != null ? 'decided' : ''), style: 'left:' + pos[0] + 'px;top:' + pos[1] + 'px' });
      box.appendChild(h('div.br-name', m.name));
      [m.a, m.b].forEach(function (tid, side) {
        if (tid == null) { box.appendChild(h('div.br-team.tbd', h('span.br-q', '?'), h('b', '승부를 기다리는 중'))); return; }
        var t = E.team(tid), c = E.charOf(t), seed = f.seeds.indexOf(tid) + 1;
        box.appendChild(h('div.br-team', { class: m.winner === tid ? 'win' : (m.winner != null ? 'lose' : ''), style: '--c:' + c.color + ';--d:' + c.dark },
          h('div.br-pic', ui.charImg(t.char)), h('small.br-seed', seed + '위'), h('b', t.name), pips(m.wins[side], need), SL.shop ? SL.shop.perkTag(m, side) : null, // [shop hook]
          m.winner === tid ? (m.manual ? h('span.br-crown.manual', { 'data-manual': '', title: '판 결과와 별도로 선생님이 승자를 정했습니다' }, '교사 지정 승') : h('span.br-crown', '승')) : null));
      });
      wrap.appendChild(box);
    });
    var btn;
    var anyManual = f.order.some(function (id) { return f.matches[id].manual && f.matches[id].winner != null; });
    if (done) btn = ui.btn('점화자 발표 ▶', 'gold huge', function () { SL.go(function () { E.toReveal(); }); }, { 'data-act': 'to-reveal', 'data-primary': true });
    else if (nextId) btn = ui.btn('▶ ' + SL.esc(f.matches[nextId].name) + ' 시작', 'gold huge', function () { SL.go(function () { E.startMatch(nextId); }); }, { 'data-act': 'match-start', 'data-primary': true });
    var conv = S.finalConv, convLine = null;
    if (conv && conv.list && conv.list.length) {
      convLine = h('span.br-conv', '🎁 남은 아이템은 조각으로 바꿨습니다 (1개 +' + conv.per + '): ' + conv.list.filter(function (x) { return E.team(x.tid); }).map(function (x) {
        return E.team(x.tid).name + ' +' + x.pts;
      }).join(' · '));
      if (!conv.seen) { conv.seen = true; SL.save(); SL.audio.sfx('item'); }
    }
    // 안내는 한 줄로(준결승 상자·점수판과 겹치지 않게): 「교사 지정 승」 설명이 필요하면 교사 메뉴 안내 자리에 넣는다
    wrap.appendChild(h('div.br-foot', h('div.br-notes',
      h('div.br-line', h('span', need * 2 - 1 + '판 ' + need + '선승 · FINAL 에서는 능력과 아이템을 쓰지 않습니다' + (anyManual ? '' : ' · 승자 지정·대진 변경은 교사 메뉴(T)·관리 화면')),
        anyManual ? h('span.br-manual-note', '「교사 지정 승」: ●는 실제로 이긴 판 수, 승자는 선생님이 따로 정함') : null), convLine), btn));
    root.appendChild(wrap);
  };

  /* ── 맞대결 ── */
  SL.screens.match = function (root) {
    var S = SL.state, f = S.final;
    if (f && E.applyWinsNeeded()) SL.save(); // n선승 설정이 낮아져 이미 승수에 닿았으면 바로 승자로
    var m = f && f.matches[f.cur], r = f && f.round;
    var teams = m ? [E.team(m.a), E.team(m.b)] : [];
    if (!m || !r || !teams[0] || !teams[1] || !DUEL[r.kind]) return toBracket(root);
    var need = SL.store.getConfig().winsNeeded;
    var center = h('div.du-center');
    function side(i) {
      var t = teams[i], c = E.charOf(t);
      return h('div.du-side.s' + i, { style: '--c:' + c.color + ';--d:' + c.dark, 'data-side': i, class: r.phase === 'won' ? (r.won === i ? 'won' : 'lost') : '' },
        h('div.du-pic', ui.charImg(t.char, '', r.phase === 'won' ? (r.won === i ? (m.winner != null ? 'cheer' : 'happy') : 'sad') : 'idle', 'duel:' + i)), h('b.du-name', t.name), pips(m.wins[i], need),
        r.phase !== 'won' ? ui.btn('이 팀 승리', 'ghost small du-win', function () { win(i, '교사 판정'); }, { 'data-act': 'du-win-' + i }) : null);
    }
    var matchId = f.cur, roundNo = r.no, kind = r.kind;
    /* 판이 달리는 동안(시계·공·신호 대기) 밖에서 온 다시 그리기가 이 판을 끊지 않게 한다 */
    function live() {
      ui.hold(function () {
        var s = SL.state, ff = s.final, rr = ff && ff.round, mm = ff && ff.cur === matchId ? ff.matches[matchId] : null;
        return s.screen === 'match' && !!mm && mm.winner == null && !!rr && rr.phase === 'ready' && rr.no === roundNo && rr.kind === kind;
      });
    }
    function win(i, note) {
      ui.release();
      E.roundWin(i, note); SL.commit();
      SL.audio.sfx(m.winner != null ? 'fanfare' : 'ok'); fx.flash('gold');
      var el = document.querySelector('.du-side.s' + i);
      if (el) { var p = ui.pos(el); fx.burst(p.x, p.y, [E.charOf(teams[i]).color, '#fff', '#fde047'], 36); }
    }
    var head = h('div.du-head', h('small', m.name + ' · ' + (need * 2 - 1) + '판 ' + need + '선승'), h('b', 'ROUND ' + r.no + ' — ' + E.KIND_NAMES[r.kind]));
    center.appendChild(head);

    if (r.phase === 'won') {
      var wt = teams[r.won], decided = m.winner != null;
      center.appendChild(h('div.du-result', { style: '--c:' + E.charOf(wt).color },
        h('small', decided ? m.name + ' 승리!' : 'ROUND ' + r.no + ' 승리'), h('b', wt.name), r.note ? h('span', r.note) : null));
      center.appendChild(h('div.du-ctrl', ui.btn(decided ? '대진표로 ▶' : '다음 판 ▶', 'gold huge', function () {
        if (decided) SL.go(function () { E.nextRound(); });
        else if (E.nextRound()) { SL.audio.sfx('whoosh'); SL.commit(); }
      }, { 'data-act': 'du-next', 'data-primary': true })));
    } else {
      var area = h('div.du-area.k-' + r.kind);
      center.appendChild(area);
      DUEL[r.kind](area, teams, win, r, live);
      center.appendChild(h('div.du-ctrl',
        ui.btn('↻ 종목 바꾸기', 'ghost small', function () { ui.release(); E.changeRound(); SL.commit(); }, { 'data-act': 'du-change' }),
        r.kind === 'quiz' && r.open && E.pool('duel').length ? ui.btn('다른 문제', 'ghost small', function () { ui.release(); E.changeRound('quiz'); SL.commit(); }, { 'data-act': 'du-other' }) : null));
    }
    root.appendChild(h('div.duel', side(0), center, side(1)));
  };

  var DUEL = {};
  function pad(i, team, label) {
    var c = E.charOf(team);
    return h('button.dpad.p' + i, { type: 'button', style: '--c:' + c.color + ';--d:' + c.dark, 'data-pad': i }, h('b', team.name), h('span', label));
  }

  /* 스피드 퀴즈: 먼저 맞힌 팀을 교사가 누른다 */
  DUEL.quiz = function (area, teams, win, r) {
    var d = SL.store.findQ(r.qid);
    if (!d) { area.appendChild(h('div.du-msg', '문제를 찾을 수 없습니다. [종목 바꾸기]를 눌러 주세요.')); return; }
    if (!r.open) {
      // 문제는 [문제 공개]를 눌렀을 때 비로소 "쓴 문항"이 된다(종목만 바꾸고 지나가면 소모되지 않는다)
      area.appendChild(h('div.du-q.closed', h('div.du-qtext', '문제가 공개되면 먼저 맞히는 팀이 이깁니다'),
        ui.btn('문제 공개 ▶', 'gold huge', function () { E.duelOpen(); SL.audio.sfx('start'); SL.commit(); }, { 'data-act': 'du-open', 'data-primary': true })));
      area.appendChild(h('div.du-qfoot', h('span', '두 팀 대표가 준비되면 눌러 주세요')));
      return;
    }
    var box = h('div.du-q', d.category ? h('span.q-cat', d.category) : null, h('div.du-qtext', d.text), ui.zoomable(SL.qImage(d.image)));
    if (d.type === 'mc') {
      var ch = h('div.du-choices');
      d.choices.forEach(function (c, i) { ch.appendChild(h('div.choice', { class: r.shown ? (i === d.answer ? 'right' : 'dim') : '' }, h('span.c-num', NUM[i]), h('span.c-text', c))); });
      box.appendChild(ch);
    }
    if (r.shown) {
      var a = d.type === 'mc' ? NUM[d.answer] + ' ' + d.choices[d.answer] : d.answer;
      box.appendChild(h('div.answer', h('span.a-label', '정답'), h('b.a-text', a || '선생님이 직접 공개!'), d.explanation ? h('p.a-exp', d.explanation) : null));
    }
    area.appendChild(box);
    area.appendChild(h('div.du-qfoot', h('span', '먼저 맞힌 팀 쪽의 [이 팀 승리]를 눌러 주세요'),
      !r.shown ? ui.btn('정답 공개', 'blue', function () { r.shown = true; SL.audio.sfx('reveal'); SL.commit(); }, { 'data-act': 'du-reveal' }) : null));
  };

  /* 반응 속도: 신호가 바뀐 뒤 먼저 누른 팀 */
  DUEL.reaction = function (area, teams, win, r, live) {
    var state = 'idle', timer = null, goAt = 0;
    var lamp = h('div.du-lamp', { 'data-state': 'idle' }, h('b', '준비'), h('span', '[시작]을 누르면 신호를 기다립니다'));
    var pads = [pad(0, teams[0], '터치!'), pad(1, teams[1], '터치!')];
    var start = ui.btn('시작', 'gold huge', function () {
      if (state !== 'idle') return;
      state = 'wait'; lamp.setAttribute('data-state', 'wait'); lamp.firstChild.textContent = '기다려…'; lamp.lastChild.textContent = '초록으로 바뀌면 터치!';
      start.style.visibility = 'hidden';
      live();
      timer = ui.later(function () { state = 'go'; goAt = performance.now(); lamp.setAttribute('data-state', 'go'); lamp.firstChild.textContent = '지금!'; lamp.lastChild.textContent = ''; SL.audio.sfx('go'); }, 1500 + Math.random() * 3000);
    }, { 'data-act': 'du-start' });
    pads.forEach(function (p, i) {
      p.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (state === 'wait') { state = 'end'; clearTimeout(timer); SL.audio.sfx('foul'); win(1 - i, teams[i].name + ' 부정 출발'); }
        else if (state === 'go') {
          // 신호 뒤 100 ms 안에 누른 것은 찍은 것: 부정 출발과 같이 상대 팀 승리
          var ms = performance.now() - goAt;
          state = 'end';
          if (ms < SL.RX_MIN_MS) { SL.audio.sfx('foul'); win(1 - i, teams[i].name + ' 찍기(신호 뒤 ' + Math.round(ms) + ' ms) — 부정 출발'); }
          else win(i, '먼저 터치!');
        }
      });
    });
    area.appendChild(lamp); area.appendChild(h('div.du-startrow', start)); area.appendChild(h('div.du-pads', pads));
    area.appendChild(h('div.du-rule', '미리 누르거나 신호 뒤 0.1초(100 ms) 안에 누르면 부정 출발 — 상대 팀 승리'));
  };

  /* 정확히 10초: 같은 시계, 각자 멈춤 */
  DUEL.ten = function (area, teams, win, r, live) {
    var state = 'idle', t0 = 0, stops = [null, null];
    var digits = h('div.ten-digits', '0.00'), cap = h('div.ten-cap', '[시작] 뒤 3초가 지나면 숫자가 사라집니다');
    var pads = [pad(0, teams[0], '멈춤!'), pad(1, teams[1], '멈춤!')];
    var start = ui.btn('시작', 'gold huge', function () {
      if (state !== 'idle') return;
      state = 'run'; t0 = performance.now(); start.style.visibility = 'hidden'; SL.audio.sfx('go');
      live();
      cap.textContent = '10.00초라고 생각될 때 자기 팀 버튼!';
      ui.frame(function (now) {
        if (state !== 'run') return false;
        var t = (now - t0) / 1000;
        if (t < 3) digits.textContent = t.toFixed(2);
        else { digits.textContent = '?.??'; digits.classList.add('hidden'); }
        if (t > 20) finish();
      });
    }, { 'data-act': 'du-start' });
    function finish() {
      if (state !== 'run') return;
      state = 'end';
      var e = stops.map(function (s) { return s == null ? 99 : P.tenError(s); });
      digits.classList.remove('hidden');
      digits.textContent = stops.map(function (s) { return s == null ? '–' : s.toFixed(2); }).join('  vs  ');
      if (Math.abs(e[0] - e[1]) < 0.005) { cap.textContent = '무승부! 다시 한 번'; ui.release(); ui.later(function () { SL.render(); }, 1800); return; }
      var w = e[0] < e[1] ? 0 : 1;
      win(w, stops.map(function (s) { return s == null ? '–' : s.toFixed(2) + '초'; }).join(' vs '));
    }
    pads.forEach(function (p, i) {
      p.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (state !== 'run' || stops[i] != null) return;
        stops[i] = (performance.now() - t0) / 1000; p.classList.add('locked'); p.lastChild.textContent = '멈춤 완료'; SL.audio.sfx('mark');
        if (stops[0] != null && stops[1] != null) finish();
      });
    });
    area.appendChild(h('div.ten', h('div.ten-target', '목표 10.00'), digits, cap)); area.appendChild(h('div.du-startrow', start)); area.appendChild(h('div.du-pads', pads));
  };

  /* 도착 시각 예측: 같은 물체, 각자 [지금!] */
  DUEL.predict = function (area, teams, win, r, live) {
    // 이 판의 문제는 한 번 뽑아 기억해 둔다(출발 전에 화면이 다시 그려져도 문제가 바뀌지 않게)
    if (!(typeof r.pc === 'number' && P.PREDICT_CASES[r.pc])) { r.pc = SL.pickPredictIdx(r.pcPrev); SL.save(); }
    var pcIdx = r.pc, roundNo = r.no;
    var pc = P.buildPredict(P.PREDICT_CASES[r.pc]), tr = SL.predictTrack(pc), state = 'idle', t0 = 0, press = [null, null];
    SL._pred = { pc: pc, state: function () { return state; } };
    tr.setTime(0);
    var pads = [pad(0, teams[0], '지금!'), pad(1, teams[1], '지금!')];
    var start = ui.btn('출발', 'gold huge', function () {
      if (state !== 'idle') return;
      state = 'run'; t0 = performance.now(); start.style.visibility = 'hidden'; SL.audio.sfx('go');
      live();
      ui.frame(function (now) {
        var t = (now - t0) / 1000;
        if (state === 'run') { tr.setTime(t); if (t > pc.tGoal + P.PREDICT_SHOW_AFTER) finish(); }
        else { tr.setTime(Math.min(t, pc.tGoal)); if (t >= pc.tGoal) return false; } // 공개 뒤: 앞면이 목표선에 닿은 모습에서 멈춘다
      });
    }, { 'data-act': 'du-start' });
    function finish() {
      if (state !== 'run') return;
      state = 'end'; tr.reveal();
      press.forEach(function (s, i) { if (s != null) tr.ghost(s, teams[i].name, E.charOf(teams[i]).color); });
      // 승패는 화면에 보이는 소수 둘째 자리 값으로 가린다(표시가 같으면 무승부)
      var e = press.map(function (s) { return s == null ? 99 : SL.predictErr(s, pc.tGoal); });
      if (e[0] === e[1]) {
        ui.toast('무승부! 다시 한 번'); ui.release();
        // 다음 판은 새 문제로: 지금의 진행 상태에 적는다(그 사이 관리 화면이 상태를 바꿔 r 이 낡았을 수 있다)
        var f2 = SL.state.final, rr = f2 && f2.round;
        if (SL.state.screen === 'match' && rr && rr.kind === 'predict' && rr.no === roundNo && rr.pc === pcIdx) { rr.pcPrev = pcIdx; rr.pc = null; SL.save(); }
        ui.later(function () { SL.render(); }, 1800); return;
      }
      var w = e[0] < e[1] ? 0 : 1;
      win(w, '실제 ' + pc.tGoal.toFixed(2) + '초 · ' + press.map(function (s) { return s == null ? '–' : s.toFixed(2) + '초'; }).join(' vs '));
    }
    pads.forEach(function (p, i) {
      p.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (state !== 'run' || press[i] != null) return;
        press[i] = SL.round2((performance.now() - t0) / 1000); p.classList.add('locked'); p.lastChild.textContent = '누름!'; SL.audio.sfx('mark');
        if (press[0] != null && press[1] != null) finish();
      });
    });
    area.appendChild(SL.predictInfo(pc)); area.appendChild(tr.el);
    area.appendChild(h('div.du-rule', { 'data-front-note': '' }, '기준은 공의 앞면(오른쪽 끝의 흰 선) — 앞면이 목표선에 닿는 순간 자기 팀 [지금!] · 공은 터널 안에서도 같은 운동을 계속합니다'));
    area.appendChild(h('div.du-startrow', start)); area.appendChild(h('div.du-pads', pads));
  };

  /* ── 우승 발표 ── */
  SL.screens.reveal = function (root) {
    var S = SL.state, f = S.final;
    if (!rankingOf()) return toBracket(root);
    var champ = E.team(f.ranking[0]), c = E.charOf(champ);
    if (!S.revealed) {
      SL.dialog(root, story.finalReveal, {
        start: S.dlg, onIndex: function (i) { S.dlg = i; SL.save(); },
        onDone: function () { S.revealed = 'drum'; SL.commit(); }
      });
      return;
    }
    var stageEl = h('div.champ', { style: '--c:' + c.color + ';--d:' + c.dark });
    root.appendChild(stageEl);
    function show(first) {
      stageEl.innerHTML = '';
      stageEl.classList.add('on');
      stageEl.appendChild(h('div.ch-rays'));
      stageEl.appendChild(h('div.ch-label', '코어의 점화자'));
      stageEl.appendChild(h('div.ch-pic', ui.charImg(champ.char, '', 'cheer')));
      stageEl.appendChild(h('div.ch-name', champ.name));
      stageEl.appendChild(h('div.ch-sub', c.name + ' · “' + c.tagline + '”'));
      stageEl.appendChild(ui.btn('엔딩 보기 ▶', 'gold huge ch-next', function () { if (SL.video.run('ending', function () { E.toEnding(); })) fx.clear(); }, { 'data-act': 'to-ending', 'data-primary': true }));
      fx.confetti(0);
      ui.onCleanup(fx.clear);
      if (first) { SL.audio.sfx('fanfare'); fx.flash('gold'); fx.burst(960, 480, [c.color, '#fff', '#fde047'], 60); }
    }
    if (S.revealed === 'drum') {
      stageEl.appendChild(h('div.ch-drum', h('small', '코어에 불을 붙일 점화자는…'), h('b', '?')));
      SL.audio.sfx('drum');
      ui.later(function () { S.revealed = true; SL.save(); ui.guard(); show(true); }, 2300); // 발표 순간의 연타가 [엔딩 보기]까지 누르지 않게
    } else show(false);
  };

  /* ── 엔딩 ── */
  SL.screens.ending = function (root) {
    var S = SL.state, rk = rankingOf();
    if (!rk) return toBracket(root);
    var champ = E.team(rk[0]), end = story.endings[champ.char];
    // 네 캐릭터가 다시 불이 붙은 코어를 바라보고 선다(뒷모습). 말하는 캐릭터만 돌아본다. 점화자가 가운데 쪽에 서도록 순서를 잡는다
    var cast = Object.keys(story.characters).filter(function (id) { return id !== champ.char; });
    cast.splice(1, 0, champ.char);
    // 배경: 첫 대사(점화하는 순간)는 되살아난 코어, 그 뒤로는 불이 붙어 빛이 퍼지는 장면
    var lines = end.lines.map(function (l, i) { return Object.assign({ scene: 'lit', bg: i === 0 ? 'restored' : 'ending' }, l); });
    SL.dialog(root, lines, {
      cast: cast, rest: 'back', cls: 'end',
      start: S.dlg, title: 'ENDING — ' + end.title,
      onIndex: function (i) { S.dlg = i; SL.save(); },
      onDone: function () { SL.go(function () { E.toResults(); }, { queue: true }); }
    });
  };

  /* ── 최종 결과 ── */
  SL.screens.results = function (root) {
    var S = SL.state, rank = rankingOf(), LABEL = ['점화자', '준우승', '3위', '4위'];
    if (!rank) return toBracket(root);
    // 순위는 토너먼트 결과. 조각은 따로 「최다 조각상」으로 칭찬한다(동점이면 함께)
    var most = Math.max.apply(null, S.teams.map(function (t) { return t.score; }));
    var podium = h('div.podium.n' + rank.length);
    rank.forEach(function (tid, i) {
      var t = E.team(tid), c = E.charOf(t);
      podium.appendChild(h('div.pd.p' + (i + 1), { style: '--c:' + c.color + ';--d:' + c.dark + ';animation-delay:' + (0.2 + (rank.length - i) * 0.25) + 's', 'data-rank': i + 1 },
        h('div.pd-pic', ui.charImg(t.char, '', i === 0 ? 'cheer' : i === 1 ? 'happy' : 'idle')),
        h('div.pd-block', most > 0 && t.score === most ? h('div.pd-most', { 'data-most': '' }, '◆ 최다 조각상') : null,
          h('span.pd-rank', String(i + 1)), h('small', LABEL[i]), h('b', t.name),
          h('span.pd-score', h('em', '모은 조각'), h('i.gem'), String(t.score)))));
    });
    var total = S.teams.reduce(function (a, t) { return a + t.score; }, 0);
    // 작은 축하 말풍선(시상대를 가리지 않게 제목 오른쪽 위). 웃는 얼굴은 그림 글자 대신 SVG(옛 윈도에서도 보이게)
    var cheer = h('div.res-cheer', { 'data-cheer': '' },
      h('b', '축하합니다!'),
      h('span', '열심히 참여한 우리 모든 친구들 칭찬합니다', h('i.res-smile', { html: SMILE })));
    root.appendChild(h('div.results',
      h('div.res-title', SL.logo(true), h('b', '최종 결과')),
      cheer,
      podium,
      h('div.res-foot', h('span', '순위는 토너먼트 결과 · 네 세계가 함께 모은 에너지 조각  ◆ ' + total),
        ui.btn('처음으로', 'blue huge', function () {
          ui.confirm('이번 게임 기록을 지우고 타이틀로 돌아갈까요?', function () {
            fx.clear();
            SL.go(function () { if (SL.state.screen !== 'results') return; SL.resetGame(); SL.atTitle = true; });
          }, '처음으로');
        }, { 'data-act': 'home' }),
        SL.bye ? ui.btn('수업 마치기', 'gold huge', function () { SL.bye.open(); }, { 'data-act': 'bye-open' }) : null))); // 수업 마치기 장면(js/screens-bye.js)
    fx.confetti(0);
    ui.onCleanup(fx.clear);
    // 축하 효과음: 이 게임의 결과 화면이 처음 뜰 때 한 번만(같은 화면을 다시 그릴 때는 울리지 않는다). 소리 끄기를 따른다(SL.audio.sfx)
    var key = rank.join(',') + ':' + S.teams.map(function (t) { return t.id + '=' + t.score; }).join(',');
    if (cheeredFor !== key) { cheeredFor = key; SL.audio.sfx('cheers'); }
  };
  var cheeredFor = null;
  var SMILE = '<svg viewBox="0 0 40 40" width="1.15em" height="1.15em" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#fde047" stroke="#1b1340" stroke-width="3.5"/>' +
    '<circle cx="14" cy="16" r="2.6" fill="#1b1340"/><circle cx="26" cy="16" r="2.6" fill="#1b1340"/><circle cx="10.5" cy="23" r="3" fill="#fb7185" opacity=".6"/><circle cx="29.5" cy="23" r="3" fill="#fb7185" opacity=".6"/>' +
    '<path d="M12.5 23.5 Q20 31 27.5 23.5" fill="none" stroke="#1b1340" stroke-width="3.2" stroke-linecap="round"/></svg>';
})();
