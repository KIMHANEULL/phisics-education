/* 화면: 미니게임 (정확히 10초 · 반응 속도 · 기억력 · 도착 시각 예측 · 교실 실물 게임) */
(function () {
  var SL = window.SL, h = SL.h, E = SL.engine, ui = SL.ui, fx = SL.fx, P = SL.physics;
  var story = window.SL_STORY;
  var G = {}; // 게임별 놀이판: G[type](box, done(value, dq, text))
  SL.games = G;

  SL.fmtRec = function (type, r) {
    if (!r) return '–';
    if (r.dq) return '실격';
    if (r.v == null || r.v === '') return '–';
    var v = Number(r.v);
    if (type === 'ten' || type === 'predict') return v.toFixed(2) + '초';
    if (type === 'reaction') return Math.round(v) + ' ms';
    if (type === 'memory') return v + '단계';
    return v + (E.gameInfo(type).unit || '');
  };

  SL.miniScreen = function (root) {
    var S = SL.state, mini = S.cur.mini, info = E.gameInfo(mini.type), m = E.mission();
    if (mini.phase === 'card') {
      return SL.missionCard(root, {
        sub: info.digital ? '팀 대표가 차례로 전자칠판에서 도전!' : '교실에서 직접! 결과는 선생님이 입력',
        rules: info.rules,
        buttons: [ui.btn(info.digital ? '도전 시작 ▶' : '결과 입력 ▶', 'gold huge', function () {
          mini.phase = info.digital ? 'play' : 'result'; mini.turn = 0;
          SL.audio.sfx('start'); SL.commit();
        }, { 'data-act': 'mission-start', 'data-primary': true })]
      });
    }
    if (mini.phase === 'play' && info.digital && G[mini.type]) return play(root, mini, info);
    if (mini.phase === 'play') mini.phase = 'result'; // 화면에서 하는 게임이 아니면 결과 입력으로
    return result(root, mini, info);
  };

  /* 팀별 도전 */
  function play(root, mini, info) {
    var tid = mini.order[mini.turn], t = E.team(tid), c = E.charOf(t);
    var box = h('div.g-box.g-' + mini.type);
    var foot = h('div.g-foot');
    var wrap = h('div.gplay', { style: '--c:' + c.color + ';--d:' + c.dark, 'data-game': mini.type },
      h('div.g-turn', h('div.g-turn-pic', ui.charImg(t.char)),
        h('div', h('small', info.name + ' · ' + (mini.turn + 1) + ' / ' + mini.order.length), h('b', t.name + ' 차례'))),
      box, foot);
    root.appendChild(wrap);
    function start() {
      box.innerHTML = ''; foot.innerHTML = '';
      G[mini.type](box, function (v, dq, text) {
        E.miniSet(tid, v, dq); SL.save();
        SL.audio.sfx(dq ? 'bad' : 'ok');
        if (!dq) { var p = ui.pos(box); fx.burst(p.x, p.y, [c.color, '#fff', '#fde047'], 22); }
        foot.appendChild(h('div.g-record', h('small', '기록'), h('b', SL.fmtRec(mini.type, { v: v, dq: dq })), text ? h('span', text) : null));
        var last = mini.turn + 1 >= mini.order.length;
        // 실격은 [다시 하기]로 슬쩍 지워지지 않게: 선생님 확인을 거치는 "기록 초기화"만 둔다
        if (dq) foot.appendChild(ui.btn('기록 초기화', 'ghost', function () {
          ui.confirm('실격을 지우고 이 팀이 처음부터 다시 도전할까요?<br><small>선생님이 확인하고 눌러 주세요.</small>', function () {
            delete mini.results[tid]; SL.save(); start();
          }, '초기화하고 다시');
        }, { 'data-act': 'g-reset' }));
        else foot.appendChild(ui.btn('다시 하기', 'ghost', start, { 'data-act': 'g-redo' }));
        foot.appendChild(ui.btn(last ? '결과 보기 ▶' : '다음 팀 ▶', 'gold huge', function () {
          mini.turn++;
          if (mini.turn >= mini.order.length) mini.phase = 'result';
          SL.commit();
        }, { 'data-act': 'g-next', 'data-primary': true }));
      });
    }
    start();
  }

  /* 결과 표: 기록 수정 가능 → 점수 반영 */
  function result(root, mini, info) {
    var S = SL.state, done = mini.phase === 'done';
    var rows = done ? mini.applied : E.miniRanking(mini.type, mini.results);
    var step = (mini.type === 'ten' || mini.type === 'predict') ? '0.01' : '1';
    var table = h('div.g-table');
    rows.forEach(function (r, i) {
      var t = E.team(r.tid), c = E.charOf(t), rec = mini.results[r.tid] || {};
      var input = h('input.g-in', { type: 'number', step: step, min: '0', inputmode: 'decimal', value: rec.v != null ? rec.v : '', 'data-tid': r.tid, 'aria-label': t.name + ' 기록' });
      input.disabled = done;
      var hasRec = rec.v != null && rec.v !== '' && isFinite(Number(rec.v));
      input.addEventListener('change', function () {
        var txt = input.value.trim(), v = Number(txt);
        if (txt === '' || !isFinite(v) || v < 0) { // 빈칸·글자·음수는 저장하지 않는다
          ui.toast('기록은 0 이상의 숫자로 넣어 주세요 — 원래 값으로 되돌렸습니다');
          return SL.render();
        }
        E.miniSet(r.tid, v, false); SL.commit();
      });
      function bump(dv) {
        // 기록이 없는 팀은 − / + 로 0.00 이 생기지 않게 직접 입력만 받는다
        var b = ui.btn(dv > 0 ? '+' : '−', 'ghost tiny', function () {
          var now = mini.results[r.tid] || {};
          if (now.v == null || now.v === '' || !isFinite(Number(now.v))) return;
          E.miniSet(r.tid, Math.max(0, Math.round((Number(now.v) + dv) * 100) / 100), !!now.dq); SL.commit();
        }, { 'aria-label': t.name + (dv > 0 ? ' 기록 올리기' : ' 기록 내리기') });
        b.disabled = !hasRec;
        return b;
      }
      var wipe = ui.btn('지움', 'ghost tiny', function () { delete mini.results[r.tid]; SL.commit(); }, { 'aria-label': t.name + ' 기록 지우기', 'data-act': 'g-wipe' });
      wipe.disabled = !hasRec && !rec.dq;
      var s = Number(step) === 1 ? 1 : 0.05;
      table.appendChild(h('div.g-row', { style: '--c:' + c.color + ';--d:' + c.dark + ';animation-delay:' + (i * 0.08) + 's', 'data-tid': r.tid, class: r.rank === 1 ? 'first' : '' },
        h('span.g-rank', r.rank ? String(r.rank) : '–'),
        h('div.g-pic', ui.charImg(t.char)), h('b.g-name', t.name),
        h('div.g-edit', done ? h('span.g-val', SL.fmtRec(mini.type, rec)) : [bump(-s), input, bump(s), h('span.g-unit', info.unit),
          info.digital ? ui.btn(rec.dq ? '실격 ✓' : '실격', 'ghost tiny' + (rec.dq ? ' on' : ''), function () { E.miniSet(r.tid, rec.v != null ? rec.v : null, !rec.dq); SL.commit(); }) : null, wipe]),
        h('span.g-pts', r.pts ? '+' + r.pts : '0', h('i.gem'))));
    });
    var btn = done ?
      ui.btn('다음으로 ▶', 'gold huge', function () { SL.go(function () { E.nextMission(); }); }, { 'data-act': 'g-finish', 'data-primary': true }) :
      ui.btn('점수 반영 ✓', 'gold huge', function () {
        E.miniApply(); SL.commit();
        SL.audio.sfx('ok'); fx.flash('green');
      }, { 'data-act': 'g-apply', 'data-primary': true });
    root.appendChild(h('div.gresult',
      h('div.g-res-head', h('small', done ? '점수 반영 완료' : (info.better === 'low' ? '작을수록 높은 순위' : '클수록 높은 순위') + ' · 기록은 눌러서 고칠 수 있습니다'), h('b', info.name + ' 결과')),
      table,
      h('div.g-res-foot', !done && info.digital ? ui.btn('↺ 다시 도전', 'ghost', function () {
        ui.confirm('모든 팀이 처음부터 다시 도전할까요?', function () { mini.results = {}; mini.turn = 0; mini.phase = 'play'; SL.commit(); });
      }) : null, btn)));
  }

  /* ───────── 정확히 10초 ───────── */
  G.ten = function (box, done) {
    var digits = h('div.ten-digits', '0.00'), cap = h('div.ten-cap', '[시작]을 누르면 시계가 움직입니다');
    var t0 = 0, running = false, ended = false;
    var btn = ui.btn('시작', 'gold giant', function () {
      if (ended) return;
      if (!running) {
        running = true; t0 = performance.now(); btn.innerHTML = '멈춤!'; btn.classList.add('red');
        cap.textContent = '3초 뒤 숫자가 사라집니다…'; SL.audio.sfx('go');
        ui.frame(function (now) {
          if (!running) return false;
          var t = (now - t0) / 1000;
          if (t < 3) digits.textContent = t.toFixed(2);
          else if (!digits.classList.contains('hidden')) { digits.textContent = '?.??'; digits.classList.add('hidden'); cap.textContent = '10.00초라고 생각될 때 멈춤!'; }
          if (t > 30) stop(now);
        });
      } else stop(performance.now()); // 키보드로 누른 경우(터치·마우스는 아래 pointerdown 에서 먼저 처리)
    }, { 'data-act': 'ten-btn' });
    // 손을 뗄 때(click)가 아니라 누르는 순간(pointerdown)의 시각을 잰다 — 맞대결과 같은 기준
    btn.addEventListener('pointerdown', function () { if (running && !ended) stop(performance.now()); });
    function stop(now) {
      if (ended) return;
      running = false; ended = true;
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
  G.reaction = function (box, done) {
    var tries = [], fouls = 0, state = 'idle', goAt = 0, timer = null, ended = false;
    var big = h('b'), small = h('span'), dots = h('div.rx-dots');
    var pad = h('button.rx-pad', { type: 'button', 'data-state': 'idle' }, big, small);
    function paint(st, a, b) {
      state = st; pad.setAttribute('data-state', st); big.textContent = a; small.textContent = b || '';
      dots.innerHTML = '';
      for (var i = 0; i < 3; i++) dots.appendChild(h('i', { class: i < tries.length ? 'on' : '' }, tries[i] != null ? Math.round(tries[i]) + '' : ''));
    }
    function arm() {
      paint('wait', '기다려…', '초록으로 바뀌면 터치!');
      timer = ui.later(function () { goAt = performance.now(); paint('go', '지금!', ''); SL.audio.sfx('go'); }, 1400 + Math.random() * 2600);
    }
    pad.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (ended) return;
      if (state === 'idle' || state === 'foul' || state === 'hit') { arm(); return; }
      if (state === 'wait') {
        clearTimeout(timer); fouls++; SL.audio.sfx('foul'); fx.shake();
        if (fouls >= 2) { ended = true; paint('dq', '실격', '부정 출발 2회'); done(null, true, '부정 출발 2회'); }
        else paint('foul', '부정 출발!', '한 번 더 하면 실격 · 터치해서 다시');
        return;
      }
      if (state === 'go') {
        var ms = performance.now() - goAt;
        tries.push(ms); SL.audio.sfx('mark');
        if (tries.length >= 3) {
          ended = true;
          var best = Math.min.apply(null, tries);
          paint('end', Math.round(best) + ' ms', '3번 중 최고 기록');
          done(Math.round(best), false, tries.map(function (x) { return Math.round(x); }).join(' · ') + ' ms');
        } else paint('hit', Math.round(ms) + ' ms', '터치해서 ' + (tries.length + 1) + '번째 도전');
      }
    });
    paint('idle', '터치해서 시작', '1번째 도전 · 총 3번');
    box.appendChild(h('div.rx', pad, dots));
  };

  /* ───────── 기억력 ───────── */
  G.memory = function (box, done) {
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
      grow(); grow(); grow(); showSeq();
    }, { 'data-act': 'mem-start' });
    box.appendChild(h('div.mem', h('div.mem-side', lvl, cap, start), grid));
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
      h('span', h('small', '가속도'), h('b', (pc.a > 0 ? '+' : '') + pc.a + ' m/s²')),
      h('span', h('small', '목표선까지'), h('b', pc.goal + ' m')),
      h('span.kind', pc.a === 0 ? '등속 운동' : (pc.a > 0 ? '점점 빨라짐' : '점점 느려짐')));
  };
  var usedCases = [];
  SL.pickPredict = function () {
    if (usedCases.length >= P.PREDICT_CASES.length) usedCases = [];
    var i; do { i = SL.rand(P.PREDICT_CASES.length); } while (usedCases.indexOf(i) >= 0);
    usedCases.push(i);
    return P.buildPredict(P.PREDICT_CASES[i]);
  };
  /* 시계 표시는 버림(0.96초를 "1.0"으로 보이지 않게) */
  SL.clockText = function (t) { return (Math.floor(Math.max(0, t) * 10) / 10).toFixed(1) + ' s'; };
  G.predict = function (box, done) {
    var pc = SL.pickPredict(), tr = SL.predictTrack(pc);
    var clock = h('div.pr-clock', '0.0 s'), cap = h('div.pr-cap', '[출발]을 누르면 물체가 움직입니다. 공의 앞면(오른쪽 끝)이 기준!');
    var t0 = 0, state = 'idle', pressed = null;
    SL._pred = { pc: pc, state: function () { return state; } }; // 자동 검사용
    tr.setTime(0);
    var btn = ui.btn('출발', 'gold giant', function () {
      if (state === 'idle') {
        state = 'run'; t0 = performance.now(); btn.innerHTML = '지금!'; btn.classList.add('red'); SL.audio.sfx('go');
        cap.textContent = '공의 앞면이 목표선에 닿는 순간 [지금!]';
        ui.frame(function (now) {
          var t = (now - t0) / 1000;
          if (state === 'run') {
            tr.setTime(t);
            clock.textContent = t < pc.tTunnel ? SL.clockText(t) : '?.? s';
            if (t > pc.tGoal + P.PREDICT_SHOW_AFTER) press(now);
          } else {
            tr.setTime(Math.min(t, pc.tGoal)); // 공개 뒤: 앞면이 목표선에 닿은 모습에서 멈춘다
            if (t >= pc.tGoal) return false;
          }
        });
      } else if (state === 'run') press(performance.now()); // 키보드로 누른 경우(터치·마우스는 아래 pointerdown 에서 먼저 처리)
    }, { 'data-act': 'pr-btn' });
    // 손을 뗄 때(click)가 아니라 누르는 순간(pointerdown)의 시각을 잰다 — 맞대결과 같은 기준
    btn.addEventListener('pointerdown', function () { if (state === 'run') press(performance.now()); });
    function press(now) {
      if (state !== 'run') return;
      state = 'end'; pressed = (now - t0) / 1000;
      var err = Math.abs(pressed - pc.tGoal);
      tr.reveal(); tr.ghost(pressed, '누른 순간'); btn.disabled = true;
      clock.textContent = pressed.toFixed(2) + ' s';
      cap.textContent = '실제 도착(앞면이 목표선에 닿은 시각) ' + pc.tGoal.toFixed(2) + '초';
      done(Math.round(err * 100) / 100, false, '누른 시각 ' + pressed.toFixed(2) + '초 · 실제 ' + pc.tGoal.toFixed(2) + '초 (' + (pressed >= pc.tGoal ? '늦음' : '빠름') + ')');
    }
    box.appendChild(h('div.pr', SL.predictInfo(pc), tr.el, h('div.pr-bottom', clock, cap, btn)));
  };
})();
