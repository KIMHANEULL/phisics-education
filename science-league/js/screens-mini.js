/* 화면: 미니게임 (정확히 10초 · 반응 속도 · 기억력 · 도착 시각 예측 · 병뚜껑 컬링 · 종이공 농구 · 교실 실물 게임) */
(function () {
  var SL = window.SL, h = SL.h, E = SL.engine, ui = SL.ui, fx = SL.fx, P = SL.physics;
  var story = window.SL_STORY;
  var G = {}; // 게임별 놀이판: G[type](box, done(value, dq, text))
  SL.games = G;

  SL.fmtRec = function (type, r) {
    if (!r) return '–';
    if (r.dq) return '실격';
    if (r.none && (r.v == null || r.v === '')) return '무기록'; // 도전은 끝났지만 기록이 없다(컬링에서 모두 아웃)
    if (r.v == null || r.v === '') return '–';
    var v = Number(r.v);
    if (type === 'ten' || type === 'predict') return v.toFixed(2) + '초';
    if (type === 'reaction') return Math.round(v) + ' ms';
    if (type === 'memory') return v + '단계';
    var unit = E.gameInfo(type).unit || '';
    return v + (unit === 'cm' ? ' ' : '') + unit;
  };

  SL.RX_MIN_MS = 100; // 반응 속도 하한: 신호 뒤 이보다 빨리 누른 것은 반응이 아니라 찍은 것으로 본다

  function hasVal(r) { return !!r && r.v != null && r.v !== '' && isFinite(Number(r.v)); }
  function validCase(i) { return typeof i === 'number' && i >= 0 && i < P.PREDICT_CASES.length && Math.floor(i) === i; }

  SL.miniScreen = function (root) {
    var S = SL.state, mini = S.cur.mini;
    if (E.syncMiniMode()) SL.save(); // 카드가 떠 있는 동안 바뀐 진행 방식(디지털/실물)은 이번 판에 바로 적용
    var info = E.gameInfo(mini.type), m = E.mission();
    if (mini.phase === 'card') {
      return SL.missionCard(root, {
        sub: info.digital ? '팀 대표가 차례로 전자칠판에서 도전!' : '교실에서 직접! 결과는 선생님이 입력',
        rules: info.rules,
        buttons: [ui.btn(info.digital ? '도전 시작 ▶' : '결과 입력 ▶', 'gold huge', function () {
          var now = SL.state.cur && SL.state.cur.mini;
          if (!now || now.phase !== 'card') return;
          if (E.syncMiniMode()) return SL.commit(); // 방금 진행 방식이 바뀌었다: 바뀐 카드를 먼저 보여 준다
          now.phase = info.digital ? 'play' : 'result'; now.turn = 0;
          SL.audio.sfx('start'); SL.commit();
        }, { 'data-act': 'mission-start', 'data-primary': true })]
      });
    }
    if (mini.phase === 'play' && info.digital && G[mini.type] && E.team(mini.order[mini.turn])) return play(root, mini, info);
    if (mini.phase === 'play') mini.phase = 'result'; // 화면에서 하는 게임이 아니면 결과 입력으로
    return result(root, mini, info);
  };

  /* 팀별 도전.
   * - 이 팀에 이미 기록(또는 실격)이 있으면 놀이판을 다시 열지 않고 그 기록과 [다음 팀]·[다시 하기]만 보여 준다
   *   (화면이 다시 그려지거나 새로고침되어도 기록·실격이 덮어써지지 않는다).
   * - 판이 달리는 동안에는 ui.hold 로 밖에서 온 다시 그리기를 막는다(HUD 만 새로 그려진다). */
  function play(root, mini, info) {
    var mIdx = SL.state.cur.mIdx, type = mini.type, round = mini.round || 0, turn = mini.turn;
    var tid = mini.order[turn], t = E.team(tid), c = E.charOf(t), last = turn + 1 >= mini.order.length;
    /* 지금도 같은 판(같은 미션·같은 시도·같은 차례)이면 최신 mini 를, 아니면 null */
    function M() {
      var s = SL.state, cc = s.cur, m = cc && cc.mini;
      return (s.screen === 'mission' && m && cc.mIdx === mIdx && m.type === type && m.phase === 'play' &&
        (m.round || 0) === round && m.turn === turn && m.order[m.turn] === tid) ? m : null;
    }
    var box = h('div.g-box.g-' + type);
    var foot = h('div.g-foot');
    var wrap = h('div.gplay', { style: '--c:' + c.color + ';--d:' + c.dark, 'data-game': type },
      h('div.g-turn', h('div.g-turn-pic', ui.charImg(t.char, '', mini.results[tid] && mini.results[tid].dq ? 'sad' : 'idle', 'turn:' + tid)),
        h('div', h('small', info.name + ' · ' + (turn + 1) + ' / ' + mini.order.length), h('b', t.name + ' 차례'))),
      box, foot);
    root.appendChild(wrap);

    function again() { var m = M(); if (!m) return; delete m.results[tid]; SL.commit(); }
    function showRecord(rec) {
      foot.innerHTML = '';
      foot.appendChild(h('div.g-record', { 'data-rec': '' }, h('small', '기록'), h('b', SL.fmtRec(type, rec)), rec.note ? h('span', rec.note) : null));
      // 실격은 [다시 하기]로 슬쩍 지워지지 않게: 선생님 확인을 거치는 "기록 초기화"만 둔다
      if (rec.dq) foot.appendChild(ui.btn('기록 초기화', 'ghost', function () {
        ui.confirm('실격을 지우고 이 팀이 처음부터 다시 도전할까요?<br><small>선생님이 확인하고 눌러 주세요.</small>', again, '초기화하고 다시');
      }, { 'data-act': 'g-reset' }));
      else foot.appendChild(ui.btn('다시 하기', 'ghost', again, { 'data-act': 'g-redo' }));
      foot.appendChild(ui.btn(last ? '결과 보기 ▶' : '다음 팀 ▶', 'gold huge', function () {
        var m = M();
        if (!m) return;
        m.turn++;
        if (m.turn >= m.order.length) m.phase = 'result';
        SL.commit();
      }, { 'data-act': 'g-next', 'data-primary': true }));
    }

    var rec = mini.results[tid];
    if (rec && (rec.dq || rec.none || hasVal(rec))) {
      box.appendChild(h('div.g-done', { 'data-done': '' },
        h('small', rec.dq ? '이 팀은 실격으로 기록되어 있습니다' : '이 팀의 도전은 끝났습니다'),
        h('b', SL.fmtRec(type, rec)), rec.note ? h('span', rec.note) : null,
        h('p', rec.dq ? '[다음 팀]으로 넘어가세요. 실격을 지우려면 선생님이 [기록 초기화]를 눌러 주세요.' : '[' + (last ? '결과 보기' : '다음 팀') + ']으로 넘어가세요. 다시 하려면 [다시 하기].')));
      showRecord(rec);
      return;
    }

    var ctl = {
      /* 판이 달리기 시작했다: 끝날 때까지 밖에서 온 다시 그리기가 이 판을 끊지 않게 한다 */
      live: function () { ui.hold(function () { var m = M(); return !!m && !m.results[tid]; }); },
      solo: true,
      char: t.char, color: c.color
    };
    if (type === 'predict') {
      // 한 시도에서는 모든 팀이 같은 문제: 처음 그릴 때 한 번 뽑아 저장해 둔다
      if (!validCase(mini.pc)) { mini.pc = SL.pickPredictIdx(mini.pcPrev); SL.save(); }
      ctl.pc = P.buildPredict(P.PREDICT_CASES[mini.pc]);
    }
    G[type](box, function (v, dq, text, extra) {
      ui.release();
      var m = M();
      if (!m) return; // 그 사이 다른 단계로 넘어갔다: 기록하지 않는다
      extra = extra || {}; extra.note = text;
      E.miniSet(tid, v, dq, extra); SL.save();
      var sad = dq || !!extra.none; // 실격·무기록
      SL.audio.sfx(sad ? 'bad' : 'ok');
      SL.art.setPose(wrap.querySelector('.g-turn-pic'), sad ? 'sad' : 'happy', sad ? null : { ms: 2200 });
      if (!sad) { var p = ui.pos(box); fx.burst(p.x, p.y, [c.color, '#fff', '#fde047'], 22); }
      ui.guard(); // 멈춘 직후의 두 번째 Space·터치가 [다음 팀]까지 누르지 않게
      showRecord(m.results[tid]);
    }, ctl);
  }

  /* 결과 표: 기록 수정 가능 → 점수 반영.
   * 기록을 고칠 때 표를 통째로 다시 그리지 않는다(칸에 값을 친 채 바로 [점수 반영]을 눌러도 그 누름이 사라지지 않게). */
  function result(root, mini, info) {
    var mIdx = SL.state.cur.mIdx, type = mini.type, done = mini.phase === 'done';
    function M() {
      var s = SL.state, cc = s.cur, m = cc && cc.mini;
      return (s.screen === 'mission' && m && cc.mIdx === mIdx && m.type === type) ? m : null;
    }
    var first = done ? mini.applied : E.miniRanking(type, mini.results);
    var step = (type === 'ten' || type === 'predict') ? '0.01' : '1', s = Number(step) === 1 ? 1 : 0.05;
    var table = h('div.g-table'), refs = [];
    var slingNote = info.digital && (type === 'curling' || type === 'basket');
    var revealEl = h('div.g-reveal', { 'data-reveal': '' });

    function paint() {
      var m = M();
      if (!m) return;
      var rk = done && m.applied ? m.applied : E.miniRanking(type, m.results);
      var showPredict = type === 'predict' && validCase(m.pc) && (done || !E.miniMissing().length);
      var pc = type === 'predict' && validCase(m.pc) ? P.buildPredict(P.PREDICT_CASES[m.pc]) : null;
      rk.forEach(function (r, i) {
        var o = refs.filter(function (x) { return x.tid === r.tid; })[0];
        if (!o) return;
        var rec = m.results[r.tid] || {}, has = hasVal(rec);
        o.row.style.order = String(i);
        o.row.classList.toggle('first', r.rank === 1);
        o.rank.textContent = r.rank ? String(r.rank) : '–';
        o.ptsText.nodeValue = r.pts ? '+' + r.pts : '0';
        if (o.val) o.val.textContent = SL.fmtRec(type, rec);
        if (o.input) {
          if (document.activeElement !== o.input) o.input.value = rec.v != null ? rec.v : '';
          o.minus.disabled = o.plus.disabled = !has;
          o.wipe.disabled = !has && !rec.dq && !rec.none;
          if (o.dq) { o.dq.innerHTML = rec.dq ? '실격 ✓' : '실격'; o.dq.classList.toggle('on', !!rec.dq); }
        }
        // 「도착 시각 예측」: 누른 시각은 실제 도착 시각과 함께, 모든 팀이 끝난 뒤에만 보여 준다
        var t = showPredict && pc && typeof rec.t === 'number' && !rec.dq ? rec.t : null;
        // 오차는 화면에 보이는 소수 둘째 자리 값끼리 뺀 값(「실제 − 누른 = 오차」가 화면에서 맞게)
        var dt = t == null ? 0 : SL.predictErr(t, pc.tGoal);
        // 새총 게임(디지털 컬링·농구): 투구·슛별 내용. 선생님이 기록을 고치면 그 설명은 사라진다
        if (slingNote) o.note.textContent = rec.note && !rec.dq ? rec.note : '';
        else o.note.textContent = t == null ? '' : '누른 시각 ' + t.toFixed(2) + '초 (' + (dt === 0 ? '정확!' : dt.toFixed(2) + '초 ' + (t > pc.tGoal ? '늦음' : '빠름')) + ')';
      });
      revealEl.innerHTML = '';
      if (pc && showPredict) {
        revealEl.className = 'g-reveal open';
        revealEl.appendChild(h('span', '문제: 처음 속도 ' + pc.v0 + ' m/s · 가속도 ' + SL.signed(pc.a) + ' m/s² · 목표선 ' + pc.goal + ' m'));
        revealEl.appendChild(h('b', { 'data-tgoal': pc.tGoal.toFixed(2) }, '실제 도착 시각 ' + pc.tGoal.toFixed(2) + '초'));
      } else if (pc) {
        revealEl.className = 'g-reveal';
        revealEl.appendChild(h('span', '실제 도착 시각은 모든 팀의 기록이 들어오면 공개합니다'));
      } else revealEl.className = 'g-reveal none';
    }

    /* 입력 칸의 값을 기록으로 옮긴다. 잘못된 값이면 원래 값으로 되돌리고 false */
    var rejectedAt = 0; // 잘못된 값을 방금 되돌렸으면, 같은 탭으로 눌린 [점수 반영]은 멈춘다
    function commitInput(o) {
      var m = M();
      if (!m || !o.input) return true;
      var now = m.results[o.tid] || {}, cur = now.v != null ? String(now.v) : '', txt = o.input.value.trim(), v = Number(txt);
      if (txt === cur || (txt !== '' && cur !== '' && v === Number(cur))) return true;
      if (txt === '' || !isFinite(v) || v < 0) { // 빈칸·글자·음수는 저장하지 않는다
        ui.toast('기록은 0 이상의 숫자로 넣어 주세요 — 원래 값으로 되돌렸습니다');
        o.input.value = cur;
        rejectedAt = Date.now();
        return false;
      }
      E.miniSet(o.tid, v, false); SL.save(); paint();
      return true;
    }
    function edit(fn) { var m = M(); if (!m || m.applied) return; fn(m); SL.save(); paint(); }

    first.forEach(function (r, i) {
      var t = E.team(r.tid), c = E.charOf(t), o = { tid: r.tid };
      o.rank = h('span.g-rank', '–');
      o.ptsText = document.createTextNode('0');
      o.note = h('span.g-note');
      var editBox;
      if (done) { o.val = h('span.g-val', ''); editBox = h('div.g-edit', o.val); }
      else {
        o.input = h('input.g-in', { type: 'number', step: step, min: '0', inputmode: 'decimal', value: '', 'data-tid': r.tid, 'aria-label': t.name + ' 기록' });
        o.input.addEventListener('change', function () { commitInput(o); });
        var bump = function (dv) {
          // 기록이 없는 팀은 − / + 로 0.00 이 생기지 않게 직접 입력만 받는다
          return ui.btn(dv > 0 ? '+' : '−', 'ghost tiny', function () {
            edit(function (m) {
              var now = m.results[r.tid] || {};
              if (!hasVal(now)) return;
              E.miniSet(r.tid, Math.max(0, Math.round((Number(now.v) + dv) * 100) / 100), !!now.dq);
            });
          }, { 'aria-label': t.name + (dv > 0 ? ' 기록 올리기' : ' 기록 내리기') });
        };
        o.minus = bump(-s); o.plus = bump(s);
        o.wipe = ui.btn('지움', 'ghost tiny', function () { edit(function (m) { delete m.results[r.tid]; }); }, { 'aria-label': t.name + ' 기록 지우기', 'data-act': 'g-wipe' });
        o.dq = info.digital ? ui.btn('실격', 'ghost tiny', function () {
          edit(function (m) { var now = m.results[r.tid] || {}; E.miniSet(r.tid, now.v != null ? now.v : null, !now.dq); });
        }) : null;
        editBox = h('div.g-edit', o.minus, o.input, o.plus, h('span.g-unit', info.unit), o.dq, o.wipe);
      }
      o.row = h('div.g-row', { style: '--c:' + c.color + ';--d:' + c.dark + ';animation-delay:' + (i * 0.08) + 's', 'data-tid': r.tid },
        o.rank, h('div.g-pic', ui.charImg(t.char)), h('b.g-name', t.name), o.note, editBox,
        h('span.g-pts', o.ptsText, h('i.gem')));
      refs.push(o);
      table.appendChild(o.row);
    });

    function apply() {
      var m = M();
      if (!m || m.applied) return;
      // 칸에 쳐 둔 값부터 기록으로 옮긴다(잘못된 값이 있으면 멈춘다)
      if (!refs.every(function (o) { return commitInput(o); })) return;
      if (Date.now() - rejectedAt < 400) return;
      function go() {
        var m2 = M();
        if (!m2 || m2.applied) return;
        E.miniApply(); SL.commit();
        SL.audio.sfx('ok'); fx.flash('green');
      }
      var miss = E.miniMissing().map(function (id) { return E.team(id).name; });
      if (miss.length) ui.confirm(SL.esc(miss.join(', ')) + ' 기록이 없습니다.<br>0점으로 반영할까요?', go, '0점으로 반영');
      else go();
    }
    var btn = done ?
      ui.btn('다음으로 ▶', 'gold huge', function () { SL.go(function () { E.nextMission(mIdx); }); }, { 'data-act': 'g-finish', 'data-primary': true }) :
      ui.btn('점수 반영 ✓', 'gold huge', apply, { 'data-act': 'g-apply', 'data-primary': true });
    root.appendChild(h('div.gresult',
      h('div.g-res-head', h('small', done ? '점수 반영 완료' : (info.better === 'low' ? '작을수록 높은 순위' : '클수록 높은 순위') + ' · 기록은 눌러서 고칠 수 있습니다'), h('b', info.name + ' 결과'), revealEl),
      table,
      h('div.g-res-foot', !done && info.digital ? ui.btn('↺ 다시 도전', 'ghost', function () {
        ui.confirm('모든 팀이 처음부터 다시 도전할까요?' + (type === 'predict' ? '<br><small>새 문제로 다시 합니다.</small>' : ''), function () { if (M() && E.miniRestart()) SL.commit(); });
      }, { 'data-act': 'g-restart' }) : null, btn)));
    paint();
  }

  /* ───────── 정확히 10초 ───────── */
  G.ten = function (box, done, ctl) {
    var digits = h('div.ten-digits', '0.00'), cap = h('div.ten-cap', '[시작]을 누르면 시계가 움직입니다');
    var t0 = 0, running = false, ended = false, held = false;
    /* 시작 직후(SL.MIN_RUN_MS)의 멈춤 입력은 받지 않는다 — [시작]을 누른 그 손·그 키가 바로 멈추지 않게 */
    function canStop() { return running && !ended && performance.now() - t0 >= SL.MIN_RUN_MS; }
    var btn = ui.btn('시작', 'gold giant', function (e) {
      if (ended) return;
      if (running && e && e.detail === 0 && held) return; // 키를 누르고 있어 생긴 click 은 멈춤이 아니다
      if (!running) {
        running = true; t0 = performance.now(); btn.innerHTML = '멈춤!'; btn.classList.add('red');
        if (ctl && ctl.live) ctl.live();
        cap.textContent = '3초 뒤 숫자가 사라집니다…'; SL.audio.sfx('go');
        ui.frame(function (now) {
          if (!running) return false;
          var t = (now - t0) / 1000;
          if (t < 3) digits.textContent = t.toFixed(2);
          else if (!digits.classList.contains('hidden')) { digits.textContent = '?.??'; digits.classList.add('hidden'); cap.textContent = '10.00초라고 생각될 때 멈춤!'; }
          if (t > 30) stop(now);
        });
      } else if (canStop()) stop(performance.now()); // 다른 방법으로 눌린 경우(터치·마우스·키보드는 아래에서 누르는 순간에 먼저 처리)
    }, { 'data-act': 'ten-btn', 'data-keybtn': true });
    // 손을 뗄 때(click)가 아니라 누르는 순간의 시각을 잰다 — 터치·마우스(pointerdown)도 키보드 Space/Enter(keydown)도, 맞대결과 같은 기준
    btn.addEventListener('pointerdown', function () { if (canStop()) stop(performance.now()); });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (e.repeat) { e.preventDefault(); return; } // 꾹 누르고 있는 키는 한 번으로 친다(거듭 click 이 나지 않게)
      held = true;
      if (running && !ended) { e.preventDefault(); if (canStop()) stop(performance.now()); }
    });
    btn.addEventListener('keyup', function () { held = false; });
    function stop(now) {
      if (ended) return;
      running = false; ended = true; btn.blur();
      var t = (now - t0) / 1000, err = P.tenError(t);
      digits.classList.remove('hidden'); digits.classList.add('final');
      digits.textContent = t.toFixed(2);
      cap.textContent = '';
      btn.disabled = true;
      done(Math.round(err * 100) / 100, false, '멈춘 시각 ' + t.toFixed(2) + '초 (' + (t >= 10 ? '+' : '−') + err.toFixed(2) + ')');
    }
    box.appendChild(h('div.ten', h('div.ten-target', '목표 10.00'), digits, cap, btn));
  };

  /* ───────── 반응 속도 ───────── */
  G.reaction = function (box, done, ctl) {
    var tries = [], fouls = 0, state = 'idle', goAt = 0, timer = null, ended = false;
    var big = h('b'), small = h('span'), dots = h('div.rx-dots');
    var pad = h('button.rx-pad', { type: 'button', 'data-state': 'idle' }, big, small);
    function paint(st, a, b) {
      state = st; pad.setAttribute('data-state', st); big.textContent = a; small.textContent = b || '';
      dots.innerHTML = '';
      for (var i = 0; i < 3; i++) dots.appendChild(h('i', { class: i < tries.length ? 'on' : '' }, tries[i] != null ? Math.round(tries[i]) + '' : ''));
    }
    function arm() {
      if (ctl && ctl.live) ctl.live();
      paint('wait', '기다려…', '초록으로 바뀌면 터치!');
      timer = ui.later(function () { goAt = performance.now(); paint('go', '지금!', ''); SL.audio.sfx('go'); }, 1400 + Math.random() * 2600);
    }
    pad.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (ended) return;
      if (state === 'idle' || state === 'foul' || state === 'hit') { arm(); return; }
      if (state === 'wait') { clearTimeout(timer); foul('부정 출발!', ''); return; }
      if (state === 'go') {
        var ms = performance.now() - goAt;
        // 신호 뒤 100 ms 안에 누른 것은 신호를 보고 반응한 것이 아니다(찍기): 그 시도는 무효, 부정 출발과 같이 센다
        if (ms < SL.RX_MIN_MS) { foul('찍기는 무효!', Math.round(ms) + ' ms — 신호를 보고는 이렇게 빨리 누를 수 없어요 · '); return; }
        tries.push(ms); SL.audio.sfx('mark');
        if (tries.length >= 3) {
          ended = true;
          var best = Math.min.apply(null, tries);
          paint('end', Math.round(best) + ' ms', '3번 중 최고 기록');
          done(Math.round(best), false, tries.map(function (x) { return Math.round(x); }).join(' · ') + ' ms');
        } else paint('hit', Math.round(ms) + ' ms', '터치해서 ' + (tries.length + 1) + '번째 도전');
      }
    });
    function foul(title, why) {
      fouls++; SL.audio.sfx('foul'); fx.shake();
      if (fouls >= 2) { ended = true; paint('dq', '실격', '부정 출발 2회'); done(null, true, '부정 출발 2회'); }
      else paint('foul', title, why + '한 번 더 하면 실격 · 터치해서 다시');
    }
    paint('idle', '터치해서 시작', '1번째 도전 · 총 3번');
    box.appendChild(h('div.rx', pad, dots));
  };

  /* ───────── 기억력 ───────── */
  G.memory = function (box, done, ctl) {
    var N = 9, MAX = 12, seq = [], pos = 0, cleared = 0, state = 'idle', ended = false;
    var tiles = [], grid = h('div.mem-grid'), cap = h('div.mem-cap', '[시작]을 누르면 타일이 빛납니다'), lvl = h('div.mem-lvl', '길이 3');
    SL._mem = { seq: seq, state: function () { return state; } }; // 자동 검사용
    for (var i = 0; i < N; i++) (function (i) {
      var t = h('button.mem-tile', { type: 'button', 'data-i': i, 'aria-label': '타일 ' + (i + 1) });
      t.addEventListener('pointerdown', function (e) { e.preventDefault(); tap(i); });
      tiles.push(t); grid.appendChild(t);
    })(i);
    function light(i, ms) {
      tiles[i].classList.add('lit'); SL.audio.note(i);
      ui.later(function () { tiles[i].classList.remove('lit'); }, ms);
    }
    function showSeq() {
      state = 'show'; pos = 0; grid.classList.add('showing');
      lvl.textContent = '길이 ' + seq.length; cap.textContent = '잘 보세요…';
      seq.forEach(function (v, k) { ui.later(function () { light(v, 380); }, 500 + k * 620); });
      ui.later(function () { state = 'input'; grid.classList.remove('showing'); cap.textContent = '같은 순서로 터치!'; }, 500 + seq.length * 620);
    }
    function grow() {
      var v; do { v = SL.rand(N); } while (seq.length && v === seq[seq.length - 1]);
      seq.push(v);
    }
    function tap(i) {
      if (state !== 'input' || ended) return;
      if (seq[pos] === i) {
        light(i, 200); pos++;
        if (pos >= seq.length) {
          cleared = seq.length; state = 'between'; cap.textContent = '성공! 하나 더…'; SL.audio.sfx('coin');
          if (cleared >= MAX) return finish('끝까지 성공!');
          grow(); ui.later(showSeq, 700);
        }
      } else {
        tiles[i].classList.add('wrong'); tiles[seq[pos]].classList.add('lit');
        SL.audio.sfx('bad'); fx.shake();
        finish('길이 ' + seq.length + '에서 실수');
      }
    }
    function finish(text) {
      ended = true; state = 'end'; cap.textContent = text;
      done(cleared, false, cleared ? '길이 ' + cleared + '까지 성공' : '첫 단계에서 실수');
    }
    var start = ui.btn('시작', 'gold giant', function () {
      if (state !== 'idle') return;
      start.style.visibility = 'hidden';
      if (ctl && ctl.live) ctl.live();
      grow(); grow(); grow(); showSeq();
    }, { 'data-act': 'mem-start' });
    box.appendChild(h('div.mem', h('div.mem-side', lvl, cap, start), grid));
  };

  /* ───────── 새총 조작(병뚜껑 컬링 · 종이공 농구 공용) ─────────
   * 손잡이(handle)를 누른 채 끌었다 놓는다. 마우스·터치 모두 pointer 이벤트로 받고, 누른 손가락을 끝까지 따라간다(setPointerCapture).
   * o: {surface, handle, origin(){x,y}(surface 안의 px), maxPx, can(), onStart(), onPull(p), onRelease(p), onCancel()}  p = {dx, dy, len} (px, 최대 길이로 자른 값) */
  function sling(o) {
    var pid = null;
    function pull(e) {
      var r = o.surface.getBoundingClientRect(), k = (r.width / o.surface.offsetWidth) || 1, og = o.origin();
      // surface 의 테두리 안쪽(자식 요소가 놓이는 좌표)을 기준으로 잰다
      var dx = (e.clientX - r.left) / k - o.surface.clientLeft - og.x, dy = (e.clientY - r.top) / k - o.surface.clientTop - og.y, len = Math.sqrt(dx * dx + dy * dy);
      if (len > o.maxPx) { dx *= o.maxPx / len; dy *= o.maxPx / len; len = o.maxPx; }
      return { dx: dx, dy: dy, len: len };
    }
    o.handle.addEventListener('pointerdown', function (e) {
      if (pid != null || e.button > 0 || !o.can()) return;
      e.preventDefault();
      pid = e.pointerId;
      try { o.handle.setPointerCapture(pid); } catch (err) { /* 잡지 못해도 손잡이 위에서는 움직인다 */ }
      o.onStart(); o.onPull({ dx: 0, dy: 0, len: 0 });
    });
    o.handle.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pid) return;
      e.preventDefault();
      o.onPull(pull(e));
    });
    o.handle.addEventListener('pointerup', function (e) {
      if (e.pointerId !== pid) return;
      pid = null;
      try { o.handle.releasePointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
      o.onRelease(pull(e));
    });
    function cancel(e) { if (pid == null || e.pointerId !== pid) return; pid = null; o.onCancel(); }
    o.handle.addEventListener('pointercancel', cancel);
    o.handle.addEventListener('lostpointercapture', cancel);
  }
  function svgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }
  function trimNum(x, d) { return x.toFixed(d).replace(/\.?0+$/, ''); }
  var V0 = 'v<sub>0</sub>';

  /* ───────── 병뚜껑 컬링(디지털) ─────────
   * 위에서 내려다본 판. 병뚜껑을 뒤로 당겼다 놓으면 반대쪽으로 출발해 마찰로 느려지다 멈춘다.
   * 위치는 매 프레임 P.curlingPos(해석 식)에 경과 시간을 넣어 구한다. 조정값: data/config.js 의 curling */
  G.curling = function (box, done, ctl) {
    var C = SL.store.getConfig().curling, K = C.pxPerM;
    var W = C.length * K, Hh = C.width * K, ox = C.startX * K, oy = Hh / 2, tx = C.targetX * K, capR = C.capR * K;
    var state = 'aim', n = 0, recs = [], shot = null, t0 = 0, glow = null;
    var rink = h('div.cl-rink', { style: 'width:' + W + 'px;height:' + Hh + 'px' });
    // 눈금: 출발선에서 잰 거리(m)
    for (var d = Math.ceil(-C.startX * 2) / 2; d <= C.length - C.startX + 1e-9; d += 0.5) {
      var whole = Math.abs(d - Math.round(d)) < 1e-9;
      rink.appendChild(h('i.cl-tick' + (whole ? '.major' : '') + (Math.abs(d) < 1e-9 ? '.start' : ''), { style: 'left:' + ((C.startX + d) * K) + 'px' }, whole && d >= 0 ? h('em', Math.round(d) + ' m') : null));
    }
    var rings = C.rings.map(function (r, i) {
      return h('i.cl-ring.r' + i, { 'data-ring': i, style: 'left:' + tx + 'px;top:' + oy + 'px;width:' + (2 * r * K) + 'px;height:' + (2 * r * K) + 'px' });
    });
    rings.slice().reverse().forEach(function (el) { rink.appendChild(el); });
    rink.appendChild(h('i.cl-center', { style: 'left:' + tx + 'px;top:' + oy + 'px' }));
    rink.appendChild(h('b.cl-goal', { style: 'left:' + tx + 'px' }, '과녁 ' + trimNum(C.targetX - C.startX, 2) + ' m'));
    var svg = svgEl('svg', { class: 'cl-svg', width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh });
    var band1 = svgEl('line', { class: 'sl-band' }), band2 = svgEl('line', { class: 'sl-band' }), guide = svgEl('line', { class: 'sl-guide' });
    svg.appendChild(band1); svg.appendChild(band2); svg.appendChild(guide);
    svg.appendChild(svgEl('circle', { class: 'sl-post', cx: ox, cy: oy - 58, r: 9 })); svg.appendChild(svgEl('circle', { class: 'sl-post', cx: ox, cy: oy + 58, r: 9 }));
    rink.appendChild(svg);
    var marks = h('div.cl-marks'); rink.appendChild(marks);
    var cap = h('div.cl-cap', { style: 'width:' + (2 * capR) + 'px;height:' + (2 * capR) + 'px;--c:' + (ctl && ctl.color || '#fb923c') }, h('i'));
    rink.appendChild(cap);
    var grab = h('div.sl-grab', { 'data-grab': '', style: 'left:' + ox + 'px;top:' + oy + 'px', 'aria-label': '병뚜껑: 잡고 뒤로 당겼다 놓기' });
    rink.appendChild(grab);
    var chips = h('div.sl-chips'), fill = h('i'), gauge = h('div.sl-gauge', h('small', '세기'), h('div.sl-bar', fill));
    var line1 = h('b', ''), line2 = h('span', ''), tip = h('small', { 'data-note': '' }, ''), cap2 = h('div.sl-cap', line1, line2, tip);
    function place(x, y, rot, pulled) {
      cap.style.transform = 'translate(' + (x - capR) + 'px,' + (y - capR) + 'px) rotate(' + rot.toFixed(1) + 'deg)';
      cap.classList.toggle('pulled', !!pulled);
    }
    function bands(x, y, on) {
      [band1, band2].forEach(function (b, i) {
        b.setAttribute('x1', ox); b.setAttribute('y1', oy + (i ? 58 : -58)); b.setAttribute('x2', x); b.setAttribute('y2', y);
        b.style.display = on ? '' : 'none';
      });
    }
    function paintChips() {
      chips.innerHTML = '';
      for (var i = 0; i < C.throws; i++) {
        var r = recs[i];
        chips.appendChild(h('i', { class: i < recs.length ? (r == null ? 'out' : 'on') : (i === n && state !== 'end' ? 'cur' : '') },
          h('small', (i + 1) + '차'), i < recs.length ? (r == null ? '아웃' : r + ' cm') : ''));
      }
    }
    function say(a, b, html) { line1.textContent = a; if (html) line2.innerHTML = b; else line2.textContent = b || ''; }
    function ready() {
      state = 'aim'; shot = null; grab.style.display = '';
      cap.classList.remove('out'); place(ox, oy, 0); bands(ox, oy, false); guide.style.display = 'none'; fill.style.width = '0%';
      paintChips();
    }
    sling({
      surface: rink, handle: grab, maxPx: C.pullMax * K,
      origin: function () { return { x: ox, y: oy }; },
      can: function () { return state === 'aim'; },
      onStart: function () {
        tip.textContent = '';
        if (glow) { glow.classList.remove('hit'); glow = null; }
        say('놓으면 발사!', '뒤로 많이 당길수록 빠르게 출발합니다. 너무 조금 당기고 놓으면 취소.');
      },
      onPull: function (p) {
        place(ox + p.dx, oy + p.dy, 0, true); bands(ox + p.dx, oy + p.dy, true);
        var okLen = p.len >= C.pullMin * K;
        fill.style.width = (p.len / (C.pullMax * K) * 100).toFixed(1) + '%';
        gauge.classList.toggle('max', p.len >= C.pullMax * K - 0.5); gauge.classList.toggle('low', !okLen);
        // 발사 방향 안내선(짧게, 길이는 세기와 무관 — 어디까지 갈지는 보여 주지 않는다)
        if (okLen) {
          var ux = -p.dx / p.len, uy = -p.dy / p.len;
          guide.setAttribute('x1', ox + ux * 50); guide.setAttribute('y1', oy + uy * 50); guide.setAttribute('x2', ox + ux * 170); guide.setAttribute('y2', oy + uy * 170);
        }
        guide.style.display = okLen ? '' : 'none';
      },
      onRelease: function (p) {
        var sh = P.curlingShot(C, p.dx / K, p.dy / K);
        if (!sh) { ready(); say('조금 더 당겨야 발사됩니다', '병뚜껑을 잡고 뒤로 당겼다 놓으세요.'); return; }
        launch(sh, p);
      },
      onCancel: function () { ready(); say('다시 잡아 주세요', '병뚜껑을 잡고 뒤로 당겼다 놓으세요.'); }
    });
    function launch(sh, p) {
      shot = sh; state = 'slide'; t0 = performance.now(); n++;
      grab.style.display = 'none'; bands(ox, oy, false); guide.style.display = 'none';
      marks.appendChild(h('i.sl-ghost', { style: 'left:' + (ox + p.dx) + 'px;top:' + (oy + p.dy) + 'px' })); // 방금 당긴 자리(다음 투구의 참고)
      if (ctl && ctl.live) ctl.live(); // 이제부터 이 팀의 투구가 끝날 때까지 밖에서 온 다시 그리기가 판을 끊지 않는다
      SL.audio.sfx('pluck'); SL.audio.sfx('slide', sh.tEnd);
      say('미끄러지는 중…', '');
      ui.frame(function (now) {
        if (state !== 'slide') return false;
        var t = (now - t0) / 1000, q = P.curlingPos(C, sh, t);
        place(q.x * K, q.y * K + oy, q.s * 150); // 미끄러지며 살짝 돈다(1 m 에 150°)
        if (t >= sh.tEnd) { rest(); return false; }
      });
    }
    function rest() {
      var sh = shot, q = P.curlingPos(C, sh, sh.tEnd), a = trimNum(sh.a, 4), dTxt = sh.dStop.toFixed(2);
      state = 'rest';
      place(q.x * K, q.y * K + oy, q.s * 150);
      recs.push(sh.out ? null : sh.missCm);
      var learn = '처음 속력 ' + V0 + ' = ' + sh.v0.toFixed(2) + ' m/s, 가속도의 크기 a = μg = ' + a + ' m/s² (운동 반대 방향), ';
      tip.textContent = '실제 책상은 마찰이 더 커서 더 일찍 멈춰요 (이 게임은 μ = ' + trimNum(C.mu, 4) + ')';
      if (sh.out) {
        cap.classList.add('out'); SL.audio.sfx('foul');
        say('아웃! 판 밖으로 나갔습니다', learn + '멈출 때까지 필요한 거리 ' + V0 + '²/(2a) = ' + dTxt + ' m (판을 넘음)', true);
      } else {
        var ri = -1;
        C.rings.forEach(function (r, i) { if (ri < 0 && sh.miss <= r) ri = i; });
        SL.audio.sfx('settle');
        if (ri >= 0) {
          glow = rings[ri]; glow.classList.add('hit'); SL.audio.sfx('ring');
          var pp = ui.pos(cap); fx.burst(pp.x, pp.y, ['#fb923c', '#fde047', '#fff'], ri === 0 ? 20 : 10); // 「연출 줄이기」면 입자는 나오지 않는다
        }
        marks.appendChild(h('i.cl-stop', { style: 'left:' + (q.x * K) + 'px;top:' + (q.y * K + oy) + 'px' }, h('em', n + '차')));
        say('과녁 중심까지 ' + sh.missCm + ' cm' + (ri === 0 ? ' — 한가운데!' : ri > 0 ? ' — ' + (ri === 1 ? '가운데' : '바깥') + ' 링' : ''),
          learn + '미끄러진 거리 ' + V0 + '²/(2a) = ' + dTxt + ' m', true);
      }
      paintChips();
      if (n < C.throws) { ui.later(function () { if (state === 'rest') ready(); }, 1100); return; }
      state = 'end'; paintChips();
      var good = recs.filter(function (r) { return r != null; }), best = good.length ? Math.min.apply(null, good) : null;
      var note = recs.map(function (r, i) { return (i + 1) + '차 ' + (r == null ? '아웃' : r + ' cm'); }).join(' · ');
      done(best, false, note, best == null ? { none: true } : null);
    }
    SL._curl = { cfg: C, state: function () { return state; }, shot: function () { return shot; }, recs: recs, origin: { x: ox, y: oy } }; // 자동 검사용
    box.appendChild(h('div.cl', rink, h('div.sl-panel', chips, gauge, cap2)));
    ready();
    say('병뚜껑을 잡고 뒤로 당겼다 놓으세요', '팀당 ' + C.throws + '번 · 과녁 중심에 가깝게 멈출수록 좋은 기록');
  };

  /* ───────── 종이공 농구(디지털) ─────────
   * 옆에서 본 화면. 종이공을 뒤·아래로 당겼다 놓으면 반대쪽으로 날아간다(포물선 운동).
   * 슛 전체(구간·충돌·득점)는 놓는 순간 P.hoopShot 이 계산하고, 화면은 매 프레임 P.hoopAt 에 경과 시간을 넣어 그린다. 조정값: data/config.js 의 hoop */
  G.basket = function (box, done, ctl) {
    var C = SL.store.getConfig().hoop, K = C.pxPerM, W = C.worldW * K, FLOOR = 520, R = C.ballR * K;
    function X(x) { return x * K; } function Y(y) { return FLOOR - y * K; }
    var ox = X(C.launchX), oy = Y(C.launchY);
    var state = 'aim', n = 0, made = [], shot = null, t0 = 0, geo = P.hoopGeom(C, 0);
    var field = h('div.hp', { style: 'width:' + W + 'px' });
    field.appendChild(h('div.hp-floor', { style: 'top:' + FLOOR + 'px' }));
    for (var d = 0; C.launchX + d <= C.worldW + 1e-9; d++) field.appendChild(h('i.hp-tick', { style: 'left:' + X(C.launchX + d) + 'px;top:' + FLOOR + 'px' }, h('em', d + ' m')));
    var rimW = C.rimW * K, rimEl = h('i.hp-rim', { style: 'top:' + Y(C.rimY) + 'px;width:' + rimW + 'px' });
    var distEl = h('b.hp-dist', { style: 'left:' + rimW / 2 + 'px;top:' + (Y(C.boardTop) - 58) + 'px' }, '');
    var hoop = h('div.hp-hoop',
      h('i.hp-pole', { style: 'left:' + (rimW + 6) + 'px;top:' + Y(C.boardBottom + 0.2) + 'px;height:' + (C.boardBottom + 0.2) * K + 'px' }),
      h('i.hp-board', { style: 'left:' + rimW + 'px;top:' + Y(C.boardTop) + 'px;height:' + (C.boardTop - C.boardBottom) * K + 'px' }),
      h('i.hp-net', { style: 'top:' + Y(C.rimY) + 'px;width:' + rimW + 'px' }), rimEl, distEl);
    field.appendChild(hoop);
    function setHoop() {
      hoop.style.transform = 'translateX(' + X(geo.xF) + 'px)';
      distEl.textContent = '림까지 ' + trimNum(geo.dist, 2) + ' m';
    }
    if (ctl && ctl.char) field.appendChild(h('div.hp-char', { style: 'left:' + (ox - 168) + 'px;top:' + (FLOOR - 190) + 'px' }, ui.charImg(ctl.char, '', 'side')));
    var svg = svgEl('svg', { class: 'hp-svg', width: W, height: 568, viewBox: '0 0 ' + W + ' 568' });
    var band1 = svgEl('line', { class: 'sl-band' }), band2 = svgEl('line', { class: 'sl-band' }), dots = [];
    svg.appendChild(band1); svg.appendChild(band2);
    for (var k = 0; k < 5; k++) { var dot = svgEl('circle', { class: 'sl-dot', r: 7 - k }); dots.push(dot); svg.appendChild(dot); }
    svg.appendChild(svgEl('circle', { class: 'sl-post', cx: ox - 22, cy: oy - 40, r: 8 })); svg.appendChild(svgEl('circle', { class: 'sl-post', cx: ox + 22, cy: oy - 40, r: 8 }));
    field.appendChild(svg);
    var marks = h('div.hp-marks'); field.appendChild(marks);
    var up = h('i.hp-up', '▲'); field.appendChild(up);
    var ball = h('div.hp-ball', { style: 'width:' + 2 * R + 'px;height:' + 2 * R + 'px' }, h('i'));
    field.appendChild(ball);
    var grab = h('div.sl-grab', { 'data-grab': '', style: 'left:' + ox + 'px;top:' + oy + 'px', 'aria-label': '종이공: 잡고 뒤·아래로 당겼다 놓기' });
    field.appendChild(grab);
    var chips = h('div.sl-chips'), fill = h('i'), gauge = h('div.sl-gauge', h('small', '세기'), h('div.sl-bar', fill));
    var line1 = h('b', ''), line2 = h('span', ''), tip = h('small', { 'data-note': '' }, ''), cap2 = h('div.sl-cap', line1, line2, tip);
    field.appendChild(h('div.sl-panel.hp-panel', h('div.hp-prow', chips, gauge), cap2));
    function place(x, y, rot) {
      ball.style.transform = 'translate(' + (x - R) + 'px,' + (y - R) + 'px) rotate(' + rot.toFixed(1) + 'deg)';
      up.style.display = y < -R ? 'block' : 'none'; // 화면 위로 나간 공: 어디쯤인지 화살표로
      if (y < -R) up.style.left = x + 'px';
    }
    function bands(x, y, on) {
      [band1, band2].forEach(function (b, i) {
        b.setAttribute('x1', ox + (i ? 22 : -22)); b.setAttribute('y1', oy - 40); b.setAttribute('x2', x); b.setAttribute('y2', y);
        b.style.display = on ? '' : 'none';
      });
      if (!on) dots.forEach(function (c) { c.style.display = 'none'; });
    }
    function paintChips() {
      chips.innerHTML = '';
      for (var i = 0; i < C.shots; i++) chips.appendChild(h('i', { class: i < made.length ? (made[i] ? 'on' : 'out') : (i === n && state !== 'end' ? 'cur' : '') }, i < made.length ? (made[i] ? '○' : '×') : String(i + 1)));
    }
    function say(a, b) { line1.textContent = a; line2.textContent = b || ''; }
    function ready() {
      state = 'aim'; shot = null; grab.style.display = '';
      geo = P.hoopGeom(C, n); setHoop();
      ball.classList.remove('gone'); rimEl.classList.remove('hit');
      place(ox, oy, 0); bands(ox, oy, false); fill.style.width = '0%';
      paintChips();
    }
    sling({
      surface: field, handle: grab, maxPx: C.pullMax * K,
      origin: function () { return { x: ox, y: oy }; },
      can: function () { return state === 'aim'; },
      onStart: function () { tip.textContent = ''; say('놓으면 발사!', '뒤·아래로 많이 당길수록 빠르게 날아갑니다. 너무 조금 당기고 놓으면 취소.'); },
      onPull: function (p) {
        place(ox + p.dx, oy + p.dy, 0); bands(ox + p.dx, oy + p.dy, true);
        var okLen = p.len >= C.pullMin * K;
        fill.style.width = (p.len / (C.pullMax * K) * 100).toFixed(1) + '%';
        gauge.classList.toggle('max', p.len >= C.pullMax * K - 0.5); gauge.classList.toggle('low', !okLen);
        // 궤적의 앞부분 몇 점만(0.05초 간격 5점) — 전체 포물선은 보여 주지 않는다
        var v = C.k * p.len / K, vx = okLen ? -p.dx / p.len * v : 0, vy = okLen ? p.dy / p.len * v : 0;
        dots.forEach(function (c, i) {
          var t = 0.05 * (i + 1);
          c.setAttribute('cx', X(C.launchX + vx * t)); c.setAttribute('cy', Y(C.launchY + vy * t - 0.5 * C.g * t * t));
          c.style.display = okLen ? '' : 'none';
        });
      },
      onRelease: function (p) {
        var sh = P.hoopShot(C, n, p.dx / K, -p.dy / K); // 화면은 아래쪽이 +, 계산은 위쪽이 +
        if (!sh) { ready(); say('조금 더 당겨야 발사됩니다', '종이공을 잡고 뒤·아래로 당겼다 놓으세요.'); return; }
        launch(sh, p);
      },
      onCancel: function () { ready(); say('다시 잡아 주세요', '종이공을 잡고 뒤·아래로 당겼다 놓으세요.'); }
    });
    function shake() { hoop.classList.remove('shake'); void hoop.offsetWidth; hoop.classList.add('shake'); }
    function launch(sh, p) {
      shot = sh; state = 'fly'; t0 = performance.now(); n++;
      grab.style.display = 'none'; bands(ox, oy, false);
      marks.appendChild(h('i.sl-ghost', { style: 'left:' + (ox + p.dx) + 'px;top:' + (oy + p.dy) + 'px' })); // 방금 당긴 자리(다음 슛의 참고)
      if (ctl && ctl.live) ctl.live(); // 이제부터 이 팀의 슛이 모두 끝날 때까지 밖에서 온 다시 그리기가 판을 끊지 않는다
      SL.audio.sfx('pluck');
      say('날아가는 중…', '');
      var ev = 0, floors = 0, spin = sh.vx >= 0 ? 420 : -420;
      ui.frame(function (now) {
        if (state !== 'fly') return false;
        var t = (now - t0) / 1000;
        while (ev < sh.events.length && sh.events[ev].t <= t) {
          var e = sh.events[ev++];
          if (e.type === 'floor') {
            SL.audio.sfx('thud');
            if (!floors++) marks.appendChild(h('i.hp-land', { 'data-land': '', style: 'left:' + X(e.x) + 'px;top:' + FLOOR + 'px' })); // 처음 바닥에 닿은 자리
          } else if (e.type === 'board') { SL.audio.sfx('thud'); shake(); }
          else if (e.type === 'rim') { SL.audio.sfx('rim'); shake(); }
          else if (e.type === 'score') {
            SL.audio.sfx('swish'); rimEl.classList.add('hit'); shake();
            var pp = ui.pos(rimEl); fx.burst(pp.x, pp.y, ['#fb923c', '#fde047', '#fff'], 18); // 「연출 줄이기」면 입자는 나오지 않는다
          }
        }
        var q = P.hoopAt(sh, t, C.g);
        place(X(q.x), Y(q.y), spin * Math.min(t, sh.tEnd));
        if (t >= sh.tEnd) { finish(); return false; }
      });
    }
    function finish() {
      var sh = shot;
      state = 'rest'; made.push(!!sh.scored);
      if (sh.why === 'exit') ball.classList.add('gone');
      var blocked = sh.vy > 0 && sh.segs[0].t1 < sh.tApex - 1e-9; // 최고점에 닿기 전에 부딪혔다
      say(sh.scored ? '골인!' : (sh.why === 'exit' ? '실패 — 화면 밖으로 나갔습니다' : '실패'),
        '처음 속력 ' + sh.v0.toFixed(2) + ' m/s, 던진 각(수평면과 이룬 각) ' + (sh.deg < 0 ? '−' + (-sh.deg) : sh.deg) + '°, 공 중심의 최고 높이 ' + sh.apex.toFixed(2) + ' m' +
        (blocked ? ' (부딪히지 않았다면)' : '') + ' · 바닥 기준, 던진 높이 ' + trimNum(C.launchY, 2) + ' m');
      tip.textContent = '공기 저항을 무시한 이상적인 포물선이에요. 실제 종이공은 가벼워서 이보다 덜 날아가요';
      if (!sh.scored) SL.audio.sfx('next');
      paintChips();
      if (n < C.shots) { ui.later(function () { if (state === 'rest') { ready(); } }, 1000); return; }
      state = 'end'; paintChips();
      var cnt = made.filter(function (x) { return x; }).length;
      done(cnt, false, made.map(function (x) { return x ? '○' : '×'; }).join(' '));
    }
    SL._hoop = { cfg: C, state: function () { return state; }, shot: function () { return shot; }, made: made, geo: function () { return geo; }, origin: { x: ox, y: oy }, floor: FLOOR }; // 자동 검사용
    box.appendChild(field);
    ready();
    say('종이공을 잡고 뒤·아래로 당겼다 놓으세요', '팀당 ' + C.shots + '번 · 림을 위에서 아래로 통과하면 성공');
  };

  /* ───────── 도착 시각 예측 ───────── */
  /* 트랙 그리기(혼자 하기·맞대결 공용). 돌려주는 값: {el, setTime(t), reveal(), ghost(t, label, color)}
   * 위치 x 는 공의 "앞면"(진행 방향 쪽 끝)이다: 시작할 때 앞면이 0 m 눈금에, 도착할 때 앞면이 목표선에 놓인다. */
  SL.predictTrack = function (pc) {
    var track = h('div.pr-track'), lane = h('div.pr-lane');
    var ticks = h('div.pr-ticks');
    for (var m = 0; m <= pc.trackLen; m += 2) {
      ticks.appendChild(h('i', { style: 'left:' + (m / pc.trackLen * 100) + '%', class: m % 4 === 0 ? 'major' : '' }, m % 4 === 0 ? h('em', m + ' m') : null));
    }
    var ball = h('div.pr-ball', h('i.pr-front'));
    var tunnel = h('div.pr-tunnel', { style: 'left:' + (pc.tunnelFrom / pc.trackLen * 100) + '%' }, h('span', '터널'));
    var goal = h('div.pr-goal', { style: 'left:' + (pc.goal / pc.trackLen * 100) + '%' }, h('b', '목표선 ' + pc.goal + ' m'));
    lane.appendChild(ticks); lane.appendChild(ball); lane.appendChild(tunnel); lane.appendChild(goal);
    track.appendChild(h('div.pr-rail')); track.appendChild(lane);
    var tStop = pc.a < 0 ? -pc.v0 / pc.a : Infinity; // 감속 문제: 멈춘 뒤에는 그 자리에 선다(되돌아가지 않음)
    function xAt(t) { return P.position(0, pc.v0, pc.a, Math.min(Math.max(0, t), tStop)); }
    function pct(x) { return (Math.max(0, x) / pc.trackLen * 100) + '%'; }
    return {
      el: track,
      /* 등가속도 식으로 앞면의 위치 계산 → 화면 위치(%) */
      setTime: function (t) {
        var x = xAt(t);
        ball.style.left = pct(Math.min(x, pc.trackLen));
        return x;
      },
      reveal: function () { tunnel.classList.add('open'); },
      /* 누른 순간 앞면이 있던 자리 표시 */
      ghost: function (t, label, color) {
        var x = Math.min(xAt(t), pc.trackLen);
        lane.appendChild(h('div.pr-ghost', { style: 'left:' + pct(x) + (color ? ';--c:' + color : '') }, h('em', label)));
      }
    };
  };
  SL.predictInfo = function (pc) {
    return h('div.pr-info',
      h('span', h('small', '처음 속도'), h('b', pc.v0 + ' m/s')),
      h('span', h('small', '가속도'), h('b', SL.signed(pc.a) + ' m/s²')), // 음수 부호는 −(U+2212)
      h('span', h('small', '목표선까지'), h('b', pc.goal + ' m')),
      h('span.kind', pc.a === 0 ? '등속 운동' : (pc.a > 0 ? '점점 빨라짐' : '점점 느려짐')));
  };
  /* 문제 번호 뽑기: 목록을 한 바퀴 돌 때까지 같은 문제가 다시 나오지 않게.
   * 직전에 뽑은 문제와 avoid(저장해 둔 직전 문제 번호 — 새로고침 뒤에도 남는다)는 한 바퀴가 새로 시작될 때도 뺀다. */
  var usedCases = [], lastCase = null;
  SL.pickPredictIdx = function (avoid) {
    var n = P.PREDICT_CASES.length, all = [], i;
    for (i = 0; i < n; i++) all.push(i);
    function free(skipUsed) {
      return all.filter(function (k) { return (n < 2 || (k !== avoid && k !== lastCase)) && !(skipUsed && usedCases.indexOf(k) >= 0); });
    }
    var list = free(true), tries = 0;
    if (!list.length) { usedCases = []; list = free(false); }
    do { i = SL.rand(n); } while (list.indexOf(i) < 0 && ++tries < 200);
    // 끝내 못 뽑았을 때(무작위가 한 값만 내는 경우): 직전 문제만 아니면 받아들이고, 직전 문제면 남은 것 중에서 고른다
    if (list.indexOf(i) < 0 && free(false).indexOf(i) < 0) i = list[SL.rand(list.length)];
    usedCases.push(i); lastCase = i;
    return i;
  };
  /* 누른 시각은 소수 둘째 자리로 맞춘 값을 쓴다. 오차도 그 값에서 구해, 화면의 「실제 − 누른 = 오차」가 항상 맞는다 */
  SL.round2 = function (t) { return Math.round(t * 100) / 100; };
  SL.predictErr = function (t2, tGoal) { return Math.round(Math.abs(t2 * 100 - tGoal * 100)) / 100; };
  SL.MIN_RUN_MS = 300;
  SL.pickPredict = function () { return P.buildPredict(P.PREDICT_CASES[SL.pickPredictIdx()]); };
  /* 시계 표시는 버림(0.96초를 "1.0"으로 보이지 않게) */
  SL.clockText = function (t) { return (Math.floor(Math.max(0, t) * 10) / 10).toFixed(1) + ' s'; };
  /* 혼자 하기: 한 시도에서는 모든 팀이 같은 문제(ctl.pc)를 푼다.
   * 그래서 누른 뒤에도 실제 도착 시각·누른 시각·터널 속은 보여 주지 않는다(오차만) — 뒤 팀이 답을 알게 되므로.
   * 모든 팀이 끝난 뒤 결과 표에서 함께 공개한다. */
  G.predict = function (box, done, ctl) {
    var pc = (ctl && ctl.pc) || SL.pickPredict(), tr = SL.predictTrack(pc);
    var clock = h('div.pr-clock', '0.0 s'), cap = h('div.pr-cap', '[출발]을 누르면 공이 움직입니다. 공의 앞면(오른쪽 끝)이 기준!');
    var t0 = 0, state = 'idle', pressed = null, held = false;
    function canPress() { return state === 'run' && performance.now() - t0 >= SL.MIN_RUN_MS; } // 출발 직후의 입력은 받지 않는다
    SL._pred = { pc: pc, state: function () { return state; } }; // 자동 검사용
    tr.setTime(0);
    var btn = ui.btn('출발', 'gold giant', function (e) {
      if (state === 'run' && e && e.detail === 0 && held) return; // 키를 누르고 있어 생긴 click 은 누름이 아니다
      if (state === 'idle') {
        state = 'run'; t0 = performance.now(); btn.innerHTML = '지금!'; btn.classList.add('red'); SL.audio.sfx('go');
        if (ctl && ctl.live) ctl.live();
        cap.textContent = '공의 앞면이 목표선에 닿는 순간 [지금!]';
        ui.frame(function (now) {
          if (state !== 'run') return false; // 누른 뒤에는 공을 터널 안에 그대로 둔다(공개는 결과 표에서)
          var t = (now - t0) / 1000;
          tr.setTime(t);
          clock.textContent = t < pc.tTunnel ? SL.clockText(t) : '?.? s';
          if (t > pc.tGoal + P.PREDICT_SHOW_AFTER) press(now);
        });
      } else if (canPress()) press(performance.now()); // 다른 방법으로 눌린 경우(터치·마우스·키보드는 아래에서 누르는 순간에 먼저 처리)
    }, { 'data-act': 'pr-btn', 'data-keybtn': true });
    // 손을 뗄 때(click)가 아니라 누르는 순간의 시각을 잰다 — 터치·마우스(pointerdown)도 키보드 Space/Enter(keydown)도, 맞대결과 같은 기준
    btn.addEventListener('pointerdown', function () { if (canPress()) press(performance.now()); });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (e.repeat) { e.preventDefault(); return; } // 꾹 누르고 있는 키는 한 번으로 친다
      held = true;
      if (state === 'run') { e.preventDefault(); if (canPress()) press(performance.now()); }
    });
    btn.addEventListener('keyup', function () { held = false; });
    function press(now) {
      if (state !== 'run') return;
      state = 'end'; pressed = SL.round2((now - t0) / 1000);
      var err = SL.predictErr(pressed, pc.tGoal);
      btn.disabled = true; btn.blur();
      clock.textContent = '?.? s';
      cap.textContent = '오차 ' + err.toFixed(2) + '초! 실제 도착 시각과 누른 시각은 모든 팀이 끝난 뒤 결과 표에서 공개합니다.';
      done(err, false, '실제 도착 시각은 결과 표에서 공개', { t: pressed });
    }
    box.appendChild(h('div.pr', SL.predictInfo(pc), tr.el, h('div.pr-bottom', clock, cap, btn)));
  };
})();
