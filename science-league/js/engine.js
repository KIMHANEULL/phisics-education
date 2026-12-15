/* 게임 규칙(화면과 무관한 상태 변경). 게임 화면과 관리 화면이 같이 쓴다.
 * 모든 함수는 SL.state 를 고친다. 저장은 호출한 쪽에서 SL.save() 로 한다.
 */
(function () {
  var SL = window.SL;
  var E = {};
  var ORDER = ['s1', 's2', 's3', 's4', 'final'];
  E.ORDER = ORDER;
  var ITEM_IDS = ['lens', 'stone', 'magnet', 'bonus'];
  E.ITEM_IDS = ITEM_IDS;

  function S() { return SL.state; }
  function cfg() { return SL.store.getConfig(); }
  function story() { return window.SL_STORY; }

  E.newState = function () {
    return {
      v: 1, rev: 0, at: 0, started: false, screen: 'prologue', dlg: 0,
      teams: [], stageIdx: 0, mapFrom: 0, done: {},
      usedQ: [], cur: null, final: null, undo: []
    };
  };

  /* ── 팀 ── */
  E.team = function (id) {
    var t = S().teams;
    for (var i = 0; i < t.length; i++) if (t[i].id === id) return t[i];
    return null;
  };
  E.charOf = function (t) { return story().characters[t.char]; };
  E.abilityOf = function (t) { return E.charOf(t).ability; };
  E.createTeams = function (list) {
    var uses = cfg().abilityUses;
    S().teams = list.map(function (x, i) {
      return { id: i, name: x.name, char: x.char, score: 0, abilityLeft: uses, items: [] };
    });
    S().started = true;
  };
  /* 순위(동점은 같은 순위) */
  E.ranks = function (scores) {
    var teams = S().teams, r = {};
    var sc = function (t) { return scores ? (scores[t.id] || 0) : t.score; };
    teams.forEach(function (t) {
      r[t.id] = 1 + teams.filter(function (u) { return sc(u) > sc(t); }).length;
    });
    return r;
  };
  E.sorted = function () {
    return S().teams.slice().sort(function (a, b) { return b.score - a.score || a.id - b.id; });
  };

  /* ── 되돌리기 ── */
  /* 스테이지 안(S1~S4)에서는 진행 상태를 통째로 찍어 두었다가 통째로 되돌린다
   * (2배 선언·공명 칩·판정·점수 반영 단계·미니게임 반영·클리어 보상까지 화면과 함께 돌아간다).
   * FINAL(대진표가 있는 동안)에서는 경기 결과를 건드리지 않도록 팀의 점수·능력·아이템만 되돌린다.
   * 되돌리기 목록은 스테이지를 넘나들 때 비운다. */
  function snapshot(st) {
    var o = {};
    Object.keys(st).forEach(function (k) { if (k !== 'undo') o[k] = st[k]; });
    o = SL.clone(o);
    var qc = o.cur && o.cur.q && o.cur.q.cur;
    if (qc && qc.phase === 'run' && !qc.paused) { qc.paused = true; qc.left = Math.max(0, qc.endsAt - Date.now()); } // 되돌리면 타이머는 멈춘 채로
    return o;
  }
  E.pushUndo = function (label) {
    var st = S();
    var inFinal = !!st.final || !!(st.cur && st.cur.stageId === 'final');
    st.undo.push(inFinal ? { label: label, teams: SL.clone(st.teams) } : { label: label, full: snapshot(st) });
    if (st.undo.length > 12) st.undo.shift();
  };
  E.undo = function () {
    var st = S();
    var u = st.undo.pop();
    if (!u) return null;
    if (u.full) {
      var names = {};
      st.teams.forEach(function (t) { names[t.id] = t.name; }); // 팀 이름은 유지
      // 같은 상태 객체에 덮어쓴다(화면 코드가 쥐고 있는 SL.state 참조가 낡지 않게). undo 목록·저장 번호는 유지
      var ns = u.full;
      Object.keys(st).forEach(function (k) { if (k !== 'undo' && k !== 'rev') delete st[k]; });
      Object.keys(ns).forEach(function (k) { if (k !== 'undo' && k !== 'rev') st[k] = ns[k]; });
      st.teams.forEach(function (t) { if (names[t.id] != null) t.name = names[t.id]; });
    } else {
      u.teams.forEach(function (o) {
        var t = E.team(o.id);
        if (t) { t.score = o.score; t.abilityLeft = o.abilityLeft; t.items = o.items; }
      });
    }
    return u.label;
  };
  E.clearUndo = function () { S().undo = []; };

  E.addScore = function (tid, delta) {
    var t = E.team(tid);
    if (!t) return 0;
    var before = t.score;
    t.score = Math.max(0, t.score + delta); // 조각은 0 아래로 내려가지 않는다
    return t.score - before;
  };
  E.giveItem = function (tid, itemId) {
    var t = E.team(tid);
    if (!t) return null;
    if (!itemId || ITEM_IDS.indexOf(itemId) < 0) itemId = SL.pick(ITEM_IDS);
    t.items.push(itemId);
    return itemId;
  };
  E.takeItem = function (tid, itemId) {
    var t = E.team(tid);
    if (!t) return false;
    var i = t.items.indexOf(itemId);
    if (i < 0) return false;
    t.items.splice(i, 1);
    return true;
  };

  /* ── 스테이지 ── */
  E.stageId = function () { return ORDER[S().stageIdx]; };
  E.enterStage = function (id) {
    var st = S(), C = cfg();
    st.stageIdx = ORDER.indexOf(id);
    var cur = { stageId: id, mIdx: -1, missions: [], startScores: {}, treasure: null, q: null, mini: null, clear: null };
    st.teams.forEach(function (t) { cur.startScores[t.id] = t.score; });
    if (id !== 'final') {
      cur.missions = (C.missions[id] || []).filter(function (m) {
        return m.on && (m.type !== 'quiz' || m.count > 0);
      }).map(function (m) {
        return { id: m.id, type: m.type, name: m.name, count: m.count || 0, stage: m.stage || id };
      });
      var quizzes = cur.missions.filter(function (m) { return m.type === 'quiz'; });
      if (quizzes.length) {
        var qm = SL.pick(quizzes);
        cur.treasure = { mId: qm.id, qid: null }; // 어느 문항인지는 미션이 시작될 때 문항 id 로 정한다
      }
    }
    st.cur = cur; st.dlg = 0; st.screen = 'intro';
    st.undo = [];
  };
  E.afterIntro = function () {
    var st = S();
    if (st.cur.stageId === 'final') { if (!st.final) { E.convertItems(); E.buildBracket(); } st.screen = 'bracket'; }
    else E.nextMission();
  };
  /* FINAL 에서는 아이템을 쓸 곳이 없다: 입장할 때(시드 계산 전) 남은 아이템을 조각으로 바꿔 준다 */
  E.convertItems = function () {
    var st = S(), per = Math.max(0, Number(cfg().finalItemPoints) || 0), list = [];
    if (per > 0) st.teams.forEach(function (t) {
      var n = t.items.length;
      if (!n) return;
      E.addScore(t.id, n * per);
      list.push({ tid: t.id, n: n, pts: n * per });
      t.items = [];
    });
    st.finalConv = { per: per, list: list, seen: false };
  };
  E.mission = function () {
    var c = S().cur;
    return c && c.missions[c.mIdx] || null;
  };

  /* 아직 안 쓴 문항(같은 스테이지, 켜진 것) */
  E.pool = function (stage, exclude) {
    var used = S().usedQ;
    return SL.store.getBank().filter(function (q) {
      return q.enabled && q.stage === stage && used.indexOf(q.id) < 0 && (!exclude || exclude.indexOf(q.id) < 0);
    });
  };

  E.nextMission = function () {
    var st = S(), c = st.cur;
    c.mIdx++; c.q = null; c.mini = null;
    if (c.mIdx >= c.missions.length) return E.clearStage();
    var m = c.missions[c.mIdx];
    if (m.type === 'quiz') {
      var ids = SL.shuffle(E.pool(m.stage)).slice(0, m.count).map(function (q) { return q.id; });
      c.q = { ids: ids, idx: 0, phase: 'card', cur: null };
      if (c.treasure && c.treasure.mId === m.id) c.treasure.qid = ids.length ? SL.pick(ids) : null;
    } else {
      // 도전 순서: 현재 점수가 낮은 팀부터
      var order = st.teams.slice().sort(function (a, b) { return a.score - b.score || a.id - b.id; }).map(function (t) { return t.id; });
      c.mini = { type: m.type, phase: 'card', turn: 0, order: order, results: {}, applied: null };
    }
    st.screen = 'mission';
  };

  /* ── 퀴즈 ── */
  function freshQ(id, keep) {
    var c = S().cur;
    return {
      id: id, phase: 'read', marks: {}, shield: {}, removed: [], endsAt: 0, left: 0, paused: false,
      extra: keep ? keep.extra || 0 : 0, lens: !!(keep && keep.lens), // 치환해도 모래시계 +시간·렌즈는 유지
      double: keep ? keep.double : {}, bonus: keep ? keep.bonus : {},
      treasure: !!(c.treasure && c.treasure.mId === c.missions[c.mIdx].id && c.treasure.qid === id),
      deltas: null, gifts: null
    };
  }
  function lensRemove(qc, d) {
    var wrong = [];
    qc.removed = [];
    if (!d || d.type !== 'mc' || d.choices.length < 4) return;
    d.choices.forEach(function (_, i) { if (i !== d.answer) wrong.push(i); });
    qc.removed = SL.shuffle(wrong).slice(0, 2);
  }
  function usable(id) { var d = SL.store.findQ(id); return !!(d && d.enabled); }
  /* 현재 번호의 문제를 화면에 올린다. 은행에서 지워진 문항은 건너뛴다. false 면 미션 끝 */
  E.startQuestion = function () {
    var st = S(), c = st.cur, q = c.q, tr = c.treasure;
    // 그 사이 은행에서 지워졌거나 꺼진 문항은 건너뛴다
    while (q.idx < q.ids.length && !usable(q.ids[q.idx])) q.ids.splice(q.idx, 1);
    if (q.idx >= q.ids.length) { q.phase = 'empty'; q.cur = null; return false; }
    // 보물 문항이 목록에서 빠졌으면 남은 문항 중에서 다시 정한다
    if (tr && c.missions[c.mIdx] && tr.mId === c.missions[c.mIdx].id && q.ids.indexOf(tr.qid) < 0) tr.qid = SL.pick(q.ids.slice(q.idx));
    var id = q.ids[q.idx];
    if (st.usedQ.indexOf(id) < 0) st.usedQ.push(id);
    q.cur = freshQ(id);
    q.phase = 'play';
    return true;
  };
  E.qData = function () {
    var q = S().cur && S().cur.q;
    return q && q.cur ? SL.store.findQ(q.cur.id) : null;
  };
  E.qStart = function () {
    var qc = S().cur.q.cur, d = E.qData();
    qc.phase = 'run'; qc.paused = false;
    qc.endsAt = Date.now() + (d.time + qc.extra) * 1000;
  };
  E.qPause = function () {
    var qc = S().cur.q.cur;
    if (qc.phase !== 'run') return;
    if (qc.paused) { qc.paused = false; qc.endsAt = Date.now() + qc.left; }
    else { qc.paused = true; qc.left = Math.max(0, qc.endsAt - Date.now()); }
  };
  E.qTimeup = function () { var qc = S().cur.q.cur; if (qc.phase === 'run') { qc.phase = 'timeup'; qc.paused = false; } };
  E.qReveal = function () { var qc = S().cur.q.cur; qc.phase = 'reveal'; qc.paused = false; };
  /* 팀 판정: 없음 → 정답 → 오답 → 없음 */
  E.qMark = function (tid) {
    var qc = S().cur.q.cur;
    if (qc.phase !== 'reveal') return;
    var m = qc.marks[tid];
    qc.marks[tid] = (!m || m === 'retry') ? 'o' : (m === 'o' ? 'x' : null);
    if (m === 'retry' && !qc.marks[tid]) qc.marks[tid] = 'o';
  };
  /* 방패를 물어봐야 하는 팀(감점 대상 + 무암이 + 횟수 남음 + 아직 결정 안 함) */
  E.qShieldAsk = function () {
    var qc = S().cur.q.cur, d = E.qData();
    if (!d || !(d.penalty > 0)) return [];
    return S().teams.filter(function (t) {
      return qc.marks[t.id] === 'x' && E.abilityOf(t).key === 'shield' && t.abilityLeft > 0 &&
        qc.shield[t.id] === undefined && t.score > 0;
    }).map(function (t) { return t.id; });
  };
  E.qSetShield = function (tid, use) { S().cur.q.cur.shield[tid] = !!use; };
  /* 점수 반영 */
  E.qApply = function () {
    var st = S(), qc = st.cur.q.cur, d = E.qData(), C = cfg();
    if (!d || qc.phase !== 'reveal') return;
    E.pushUndo('문제 점수 반영');
    var deltas = {}, gifts = [];
    st.teams.forEach(function (t) {
      var m = qc.marks[t.id], delta = 0, info = {};
      if (m === 'o') {
        delta = d.points * (qc.double[t.id] ? 2 : 1);
        if (qc.double[t.id]) info.double = true;
        if (qc.bonus[t.id]) { delta += C.bonusAmount; info.bonus = true; }
        if (qc.treasure) gifts.push({ tid: t.id, item: E.giveItem(t.id) });
      } else if (m === 'x' || m === 'retry') {
        if (d.penalty > 0) {
          if (qc.shield[t.id]) { t.abilityLeft = Math.max(0, t.abilityLeft - 1); info.shield = true; }
          else delta = -d.penalty;
        }
      }
      var real = delta ? E.addScore(t.id, delta) : 0;
      deltas[t.id] = { d: real, mark: m === 'retry' ? 'x' : (m || null), info: info };
    });
    qc.deltas = deltas; qc.gifts = gifts; qc.phase = 'scored';
  };
  E.qNext = function () {
    var q = S().cur.q;
    q.idx++;
    if (q.idx >= q.ids.length) return E.nextMission();
    if (!E.startQuestion()) return E.nextMission();
  };

  /* ── 능력 ── */
  function quizCtx() {
    var st = S();
    if (st.screen !== 'mission' || !st.cur || !st.cur.q || !st.cur.q.cur) return null;
    return st.cur.q.cur;
  }
  var BEFORE = { read: 1, run: 1, timeup: 1 };
  E.canAbility = function (tid) {
    var t = E.team(tid);
    if (!t) return { ok: false, why: '' };
    var key = E.abilityOf(t).key, qc = quizCtx();
    if (t.abilityLeft <= 0) return { ok: false, why: '남은 횟수가 없습니다' };
    if (key === 'shield') return { ok: false, why: '감점되는 순간 자동으로 물어봅니다' };
    if (!qc) return { ok: false, why: '퀴즈 문제에서만 쓸 수 있습니다' };
    if (key === 'double') {
      if (!BEFORE[qc.phase]) return { ok: false, why: '정답 공개 전에만 쓸 수 있습니다' };
      if (qc.double[tid]) return { ok: false, why: '이미 선언했습니다' };
      return { ok: true };
    }
    if (key === 'swap') {
      if (!BEFORE[qc.phase]) return { ok: false, why: '정답 공개 전에만 쓸 수 있습니다' };
      var m = E.mission();
      if (!E.pool(m.stage, S().cur.q.ids).length) return { ok: false, why: '바꿀 문제가 남아 있지 않습니다 (횟수는 줄지 않음)' };
      return { ok: true };
    }
    if (key === 'retry') {
      if (qc.phase !== 'reveal' || qc.marks[tid] !== 'x') return { ok: false, why: '오답 판정을 받은 직후에만 쓸 수 있습니다' };
      return { ok: true };
    }
    return { ok: false, why: '' };
  };
  E.useAbility = function (tid) {
    var t = E.team(tid), chk = E.canAbility(tid);
    if (!chk.ok) return false;
    var key = E.abilityOf(t).key, st = S(), qc = quizCtx();
    E.pushUndo('능력 사용');
    if (key === 'double') qc.double[tid] = true;
    else if (key === 'retry') qc.marks[tid] = 'retry';
    else if (key === 'swap') {
      var q = st.cur.q, m = E.mission();
      var nq = SL.pick(E.pool(m.stage, q.ids));
      if (st.cur.treasure && st.cur.treasure.qid === q.ids[q.idx]) st.cur.treasure.qid = nq.id; // 보물은 그 자리를 따라간다
      q.ids[q.idx] = nq.id;
      st.usedQ.push(nq.id);
      q.cur = freshQ(nq.id, { double: qc.double, bonus: qc.bonus, extra: qc.extra, lens: qc.lens });
      if (q.cur.lens) lensRemove(q.cur, nq); // 렌즈는 새 문제에서 다시 2개 지운다
    }
    t.abilityLeft--;
    return key;
  };

  /* ── 아이템 ── */
  /* 자석의 대상: 나를 뺀 팀 중 조각이 가장 많은 팀. 내가 (공동) 1위면 없음 */
  E.magnetTarget = function (tid) {
    var me = E.team(tid), st = S();
    if (!me || E.ranks()[tid] === 1) return null;
    var others = st.teams.filter(function (t) { return t.id !== tid; })
      .sort(function (a, b) { return b.score - a.score || a.id - b.id; });
    return others.length && others[0].score > 0 ? others[0] : null;
  };
  E.canItem = function (tid, item) {
    var t = E.team(tid);
    if (!t || t.items.indexOf(item) < 0) return { ok: false, why: '갖고 있지 않습니다' };
    var qc = quizCtx(), d = qc ? E.qData() : null;
    if (item === 'magnet') {
      if (E.ranks()[tid] === 1) return { ok: false, why: '1위 팀은 쓸 수 없습니다' };
      if (!E.magnetTarget(tid)) return { ok: false, why: '끌어올 조각이 없습니다' };
      return { ok: true };
    }
    if (!qc || !d) return { ok: false, why: '퀴즈 문제에서만 쓸 수 있습니다' };
    if (item === 'lens') {
      if (d.type !== 'mc') return { ok: false, why: '객관식 문제에서만 쓸 수 있습니다' };
      if (!BEFORE[qc.phase]) return { ok: false, why: '정답 공개 전에만 쓸 수 있습니다' };
      if (qc.removed.length) return { ok: false, why: '이미 보기가 지워졌습니다' };
      if (d.choices.length < 4) return { ok: false, why: '보기가 4개 이상일 때만 쓸 수 있습니다' };
      return { ok: true };
    }
    if (item === 'stone') {
      if (!BEFORE[qc.phase]) return { ok: false, why: '정답 공개 전에만 쓸 수 있습니다' };
      return { ok: true };
    }
    if (item === 'bonus') {
      if (!BEFORE[qc.phase]) return { ok: false, why: '정답 공개 전에만 쓸 수 있습니다' };
      if (qc.bonus[tid]) return { ok: false, why: '이미 사용했습니다' };
      return { ok: true };
    }
    return { ok: false, why: '' };
  };
  /* opts.shield: 자석 대상(무암이 팀)이 방패로 막음 */
  E.useItem = function (tid, item, opts) {
    if (!E.canItem(tid, item).ok) return null;
    var C = cfg(), qc = quizCtx(), d = qc ? E.qData() : null, res = { item: item };
    E.pushUndo('아이템 사용');
    E.takeItem(tid, item);
    if (item === 'lens') {
      qc.lens = true; lensRemove(qc, d);
    } else if (item === 'stone') {
      var ms = C.stoneSeconds * 1000;
      qc.extra += C.stoneSeconds; // 이 문제에 더해진 시간의 합(치환해도 유지)
      if (qc.phase === 'run') { if (qc.paused) qc.left += ms; else qc.endsAt += ms; }
      else if (qc.phase === 'timeup') { qc.phase = 'run'; qc.endsAt = Date.now() + ms; }
    } else if (item === 'bonus') {
      qc.bonus[tid] = true;
    } else if (item === 'magnet') {
      var target = E.magnetTarget(tid);
      res.target = target.id;
      if (opts && opts.shield && E.abilityOf(target).key === 'shield' && target.abilityLeft > 0) {
        target.abilityLeft--; res.blocked = true; res.amount = 0;
      } else {
        var amt = Math.min(C.magnetAmount, target.score);
        E.addScore(target.id, -amt); E.addScore(tid, amt); res.amount = amt;
      }
    }
    return res;
  };
  E.magnetNeedsAsk = function (tid) {
    var target = E.magnetTarget(tid);
    return !!(target && E.abilityOf(target).key === 'shield' && target.abilityLeft > 0);
  };

  /* ── 미니게임 ── */
  E.gameInfo = function (type) { return cfg().games[type]; };
  /* 기록 표 → 순위·배점. results[tid] = {v:숫자|null, dq:bool} */
  E.miniRanking = function (type, results) {
    var info = E.gameInfo(type), pts = cfg().miniPoints;
    var rows = S().teams.map(function (t) {
      var r = results[t.id] || {};
      var isNum = typeof r.v === 'number' || (typeof r.v === 'string' && r.v.trim() !== ''); // true·[]·' ' 같은 값은 기록이 아니다
      var has = !r.dq && isNum && isFinite(Number(r.v)) && Number(r.v) >= 0;
      // 클수록 좋은 게임에서 기록 0(첫 단계 실패·0점·0개)은 무기록과 같이 순위 없음·0점
      var valid = has && !(info.better === 'high' && Number(r.v) <= 0);
      return { tid: t.id, v: has ? Number(r.v) : null, dq: !!r.dq, valid: valid, rank: 0, pts: 0 };
    });
    rows.forEach(function (r) {
      if (!r.valid) return;
      r.rank = 1 + rows.filter(function (o) {
        return o.valid && (info.better === 'low' ? o.v < r.v : o.v > r.v);
      }).length;
      r.pts = Number(pts[r.rank - 1]) || 0;
    });
    rows.sort(function (a, b) { return (a.rank || 99) - (b.rank || 99) || a.tid - b.tid; });
    return rows;
  };
  E.miniSet = function (tid, v, dq) {
    var mini = S().cur.mini;
    mini.results[tid] = { v: v, dq: !!dq };
  };
  E.miniApply = function () {
    var mini = S().cur.mini;
    if (mini.applied) return;
    E.pushUndo('미니게임 점수 반영');
    var rows = E.miniRanking(mini.type, mini.results);
    rows.forEach(function (r) { if (r.pts) E.addScore(r.tid, r.pts); });
    mini.applied = rows; mini.phase = 'done';
  };

  /* ── 스테이지 클리어 ── */
  E.clearStage = function () {
    var st = S(), c = st.cur;
    if (!c || (st.screen === 'clear' && c.clear)) return; // 이미 클리어 화면이면 다시 주지 않는다
    E.pushUndo('스테이지 클리어 보상');
    st.done[c.stageId] = true;
    var min = Math.min.apply(null, st.teams.map(function (t) { return t.score; }));
    var max = Math.max.apply(null, st.teams.map(function (t) { return t.score; }));
    var gifts = [];
    // 추격 장치: 꼴찌 팀에게 아이템 (모두 동점이면 지급하지 않는다)
    if (min < max) st.teams.forEach(function (t) {
      if (t.score === min) gifts.push({ tid: t.id, item: E.giveItem(t.id) });
    });
    c.clear = { gifts: gifts, before: E.ranks(c.startScores), after: E.ranks() };
    c.q = null; c.mini = null;
    st.screen = 'clear';
  };
  E.toMap = function () {
    var st = S();
    st.mapFrom = st.stageIdx;
    st.stageIdx = Math.min(ORDER.length - 1, st.stageIdx + 1);
    st.cur = null; st.screen = 'map'; st.undo = [];
  };
  /* 교사: 미션 건너뛰기 */
  E.skipMission = function () {
    var st = S();
    if (st.screen === 'intro') return E.afterIntro();
    if (st.screen === 'mission') return E.nextMission();
    return null;
  };
  /* 교사: 스테이지로 바로 이동(지도 화면으로) */
  E.jumpStage = function (id) {
    var st = S(), idx = ORDER.indexOf(id);
    if (idx < 0 || !st.teams.length) return;
    st.done = {};
    for (var i = 0; i < idx; i++) st.done[ORDER[i]] = true;
    st.stageIdx = idx; st.mapFrom = idx; st.cur = null; st.final = null; st.finalConv = null; st.screen = 'map'; st.undo = [];
    // 다시 하게 될 스테이지(이 스테이지부터 끝까지)에서 썼던 문항은 다시 쓸 수 있게 풀어 준다
    var again = ORDER.slice(idx).map(function (s) { return s === 'final' ? 'duel' : s; });
    st.usedQ = st.usedQ.filter(function (qid) {
      var d = SL.store.findQ(qid);
      return d && again.indexOf(d.stage) < 0;
    });
  };

  /* ── 토너먼트 ── */
  var MATCH_NAMES = { sf1: '준결승 1', sf2: '준결승 2', third: '3 · 4위전', final: '결승' };
  E.buildBracket = function () {
    var st = S(), seeds = E.sorted().map(function (t) { return t.id; }), n = seeds.length;
    function mk(id, a, b) { return { id: id, name: MATCH_NAMES[id], a: a, b: b, wins: [0, 0], winner: null, log: [] }; }
    var f = { n: n, seeds: seeds, matches: {}, order: [], cur: null, round: null, ranking: null };
    if (n >= 4) {
      f.matches.sf1 = mk('sf1', seeds[0], seeds[3]);
      f.matches.sf2 = mk('sf2', seeds[1], seeds[2]);
      f.matches.third = mk('third', null, null);
      f.matches.final = mk('final', null, null);
      f.order = ['sf1', 'sf2', 'third', 'final'];
    } else if (n === 3) {
      f.matches.sf1 = mk('sf1', seeds[1], seeds[2]);
      f.matches.sf1.name = '준결승';
      f.matches.final = mk('final', seeds[0], null);
      f.order = ['sf1', 'final'];
    } else {
      f.matches.final = mk('final', seeds[0], seeds[1]);
      f.order = ['final'];
    }
    st.final = f;
  };
  function loserOf(m) { return m.winner == null ? null : (m.winner === m.a ? m.b : m.a); }
  function resetMatch(m) { m.wins = [0, 0]; m.winner = null; m.log = []; }
  /* 준결승 결과를 결승·3/4위전 자리에 반영. 자리가 바뀌면 그 경기 결과는 지운다 */
  E.propagate = function () {
    var f = S().final, M = f.matches;
    var changed = [];
    function put(m, a, b) {
      if (m.a !== a || m.b !== b) { m.a = a; m.b = b; resetMatch(m); changed.push(m.id); }
    }
    if (f.n >= 4) {
      put(M.final, M.sf1.winner, M.sf2.winner);
      put(M.third, loserOf(M.sf1), loserOf(M.sf2));
    } else if (f.n === 3) {
      put(M.final, M.final.a, M.sf1.winner);
    }
    f.ranking = E.finalRanking(); // 모든 경기가 끝나 있으면 순위, 아니면 null
    return changed;
  };
  /* 교사가 대진·결과를 고친 뒤: 진행 중이던 경기나 결과 화면이 더는 맞지 않으면 대진표로 돌려보낸다 */
  function settle(touched) {
    var st = S(), f = st.final;
    if (f.cur) {
      var cm = f.matches[f.cur];
      if (!cm || cm.a == null || cm.b == null || touched.indexOf(f.cur) >= 0) { f.cur = null; f.round = null; }
    }
    if (st.screen === 'match' && !f.cur) st.screen = 'bracket';
    var champ = f.ranking ? f.ranking[0] : null;
    if (st.screen === 'reveal' || st.screen === 'ending' || st.screen === 'results') {
      if (!f.ranking) { st.screen = 'bracket'; st.dlg = 0; }
      else if (champ !== st.champ) { st.dlg = 0; } // 우승 팀이 바뀌면 대사는 처음부터
    }
    st.champ = champ;
  }
  E.nextMatchId = function () {
    var f = S().final;
    for (var i = 0; i < f.order.length; i++) {
      var m = f.matches[f.order[i]];
      if (m.winner == null && m.a != null && m.b != null) return m.id;
    }
    return null;
  };
  E.finalDone = function () {
    var f = S().final;
    return !!f && f.order.every(function (id) { return f.matches[id].winner != null; });
  };
  E.duelKinds = function () {
    var C = cfg(), kinds = [];
    ['quiz', 'reaction', 'ten', 'predict'].forEach(function (k) {
      if (!C.duelKinds[k]) return;
      if (k === 'quiz' && !E.pool('duel').length) return;
      kinds.push(k);
    });
    if (!kinds.length) kinds.push('reaction');
    return kinds;
  };
  E.KIND_NAMES = { quiz: '스피드 퀴즈', reaction: '반응 속도 맞대결', ten: '정확히 10초 맞대결', predict: '도착 시각 예측 맞대결' };
  function makeRound(kind) {
    var st = S(), f = st.final, m = f.matches[f.cur];
    var r = { kind: kind, no: m.wins[0] + m.wins[1] + 1, phase: 'ready', qid: null, open: false, shown: false, won: null, note: '' };
    if (kind === 'quiz') {
      var p = E.pool('duel');
      if (!p.length) { r.kind = 'reaction'; return r; }
      r.qid = SL.pick(p).id; // 쓴 문항으로 치는 것은 화면에 공개했을 때(E.duelOpen)
    }
    return r;
  }
  /* 스피드 퀴즈 문제를 화면에 공개: 이때 비로소 쓴 문항이 된다 */
  E.duelOpen = function () {
    var st = S(), r = st.final && st.final.round;
    if (!r || r.kind !== 'quiz' || !r.qid) return;
    r.open = true;
    if (st.usedQ.indexOf(r.qid) < 0) st.usedQ.push(r.qid);
  };
  E.startMatch = function (id) {
    var st = S(), f = st.final;
    f.cur = id;
    f.round = makeRound(SL.pick(E.duelKinds()));
    st.screen = 'match';
  };
  /* 종목 바꾸기: 다음 종목으로(퀴즈면 다른 문제) */
  E.changeRound = function (kind) {
    var f = S().final, kinds = E.duelKinds();
    if (!kind) kind = kinds[(kinds.indexOf(f.round.kind) + 1) % kinds.length];
    f.round = makeRound(kind);
  };
  E.roundWin = function (side, note) {
    var st = S(), f = st.final, m = f.matches[f.cur], C = cfg();
    if (!m || m.winner != null || (f.round && f.round.phase === 'won')) return;
    m.wins[side]++;
    m.log.push({ kind: f.round.kind, side: side });
    f.round.phase = 'won'; f.round.won = side; f.round.note = note || '';
    if (m.wins[side] >= C.winsNeeded) { m.winner = side === 0 ? m.a : m.b; E.propagate(); }
  };
  E.nextRound = function () {
    var st = S(), f = st.final, m = f.matches[f.cur];
    if (m.winner != null) { f.cur = null; f.round = null; st.screen = 'bracket'; return; }
    f.round = makeRound(SL.pick(E.duelKinds()));
  };
  /* 교사: 경기 승자 직접 지정(null 이면 결과 지움) */
  E.setMatchWinner = function (id, tid) {
    var st = S(), f = st.final, m = f.matches[id];
    if (!m) return;
    if (tid == null) resetMatch(m);
    else if (tid === m.a || tid === m.b) m.winner = tid;
    else return;
    var changed = E.propagate();
    settle(changed.concat([id]));
  };
  /* 교사: 대진 변경(첫 경기 자리). 관련 경기 결과는 지운다 */
  E.setSlots = function (id, a, b) {
    var f = S().final, m = f.matches[id];
    if (!m || a === b) return false;
    m.a = a; m.b = b; resetMatch(m);
    settle(E.propagate().concat([id]));
    return true;
  };
  /* 교사: 대진을 통째로 다시 짠다. ids = [준결승1-A, 준결승1-B, 준결승2-A, 준결승2-B] (3팀: [부전승, A, B], 2팀: [A, B]) */
  E.setPairing = function (ids) {
    var st = S(), f = st.final;
    if (!f || !Array.isArray(ids) || ids.length !== f.n) return false;
    for (var i = 0; i < ids.length; i++) {
      if (!E.team(ids[i]) || ids.indexOf(ids[i]) !== i) return false; // 없는 팀·중복
    }
    var M = f.matches;
    Object.keys(M).forEach(function (k) { resetMatch(M[k]); });
    if (f.n >= 4) {
      M.sf1.a = ids[0]; M.sf1.b = ids[1]; M.sf2.a = ids[2]; M.sf2.b = ids[3];
      M.final.a = M.final.b = M.third.a = M.third.b = null;
    } else if (f.n === 3) {
      M.final.a = ids[0]; M.final.b = null; M.sf1.a = ids[1]; M.sf1.b = ids[2];
    } else { M.final.a = ids[0]; M.final.b = ids[1]; }
    f.cur = null; f.round = null; f.ranking = null; st.champ = null;
    if (st.screen === 'match' || st.screen === 'reveal' || st.screen === 'ending' || st.screen === 'results') st.screen = 'bracket';
    return true;
  };
  E.finalRanking = function () {
    var f = S().final, M = f && f.matches, out = [];
    if (!f || !E.finalDone()) return null;
    out.push(M.final.winner, loserOf(M.final));
    if (M.third) out.push(M.third.winner, loserOf(M.third));
    else if (M.sf1) out.push(loserOf(M.sf1));
    return out;
  };
  E.toReveal = function () {
    var st = S();
    st.final.ranking = E.finalRanking();
    if (!st.final.ranking) return false;
    st.champ = st.final.ranking[0];
    st.done.final = true; st.dlg = 0; st.screen = 'reveal'; st.revealed = false;
    return true;
  };

  SL.engine = E;
})();
