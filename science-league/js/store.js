/* 저장소: 반(학급) 목록 · 진행 상태 · 설정 · 문제 은행 (localStorage)
 *
 * 반 구분: 진행 상태·게임 설정·타이머(되돌리기 기록은 진행 상태 안에 있다)는 반마다, 문제 은행은 과목마다 따로 저장한다.
 *   1반(c1)      sl.state.v1      sl.config.v1      sl.tick.v1
 *   2반(c2)      sl.state.v1@c2   sl.config.v1@c2   sl.tick.v1@c2
 *   과제연구(c3) sl.state.v1@c3   sl.config.v1@c3   sl.tick.v1@c3
 *   은행: 역학과 에너지 sl.bank.v1 / 과학과제연구 sl.bank.v1@research (편집하기 전에는 저장하지 않고 data/questions.js · data/questions-research.js 를 그대로 쓴다)
 * 반 구분이 생기기 전의 한 벌 저장(sl.state.v1 · sl.config.v1 · sl.bank.v1)은 그 자리가 그대로 「1반」·「역학과 에너지 은행」이 된다.
 * 복사하거나 지우는 단계가 없으므로 옮기다 실패해서 기록을 잃는 일이 없다.
 * store.K 는 지금 고른 반의 키로 바뀐다(useClass). 다른 파일은 store.K.state 처럼 늘 이것을 통해 키를 본다. */
(function () {
  var SL = window.SL;
  var BASE = { state: 'sl.state.v1', config: 'sl.config.v1', tick: 'sl.tick.v1', bank: 'sl.bank.v1' };
  var K = { state: BASE.state, config: BASE.config, bank: BASE.bank, tick: BASE.tick, sound: 'sl.sound.v1' };
  // 문제 타이머의 남은 시간(K.tick): 몇 초마다 덮어쓴다. 진행 상태와 따로 두어 관리 화면을 깨우지 않는다
  var NOTICE = 'sl.notice.v1', PROBE = 'sl.probe', RESERVE = 300 * 1024; // 은행 저장 뒤에도 진행 저장용으로 남겨 둘 여유(글자 수)
  var CLASSES = 'sl.classes.v1', LAST = 'sl.lastclass.v1';
  var store = { K: K, LOCK: 'sl.lock.v1', CLASSES: CLASSES, LAST: LAST, readonly: false, cls: null };
  var KEY_NAMES = {};
  KEY_NAMES[CLASSES] = '반 목록';

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function num(x, min) { return typeof x === 'number' && isFinite(x) && x >= (min == null ? 0 : min); }

  /* 알림 목록(최근 5건). 같은 내용을 거듭 쌓지 않는다 */
  function addNotice(n) {
    var list = store.notices(), text = store.noticeText(n);
    if (list.some(function (x) { return x.key === n.key && store.noticeText(x) === text; })) return;
    n.at = Date.now();
    list.push(n);
    try { localStorage.setItem(NOTICE, JSON.stringify(list.slice(-5))); } catch (e) { /* 무시 */ }
  }
  function backup(key, raw) {
    try { localStorage.setItem(key + '.bak', raw); return true; } catch (e) { return false; }
  }
  /* 손상된 저장 데이터: 원문을 *.bak 키에 남기고 지운 뒤, 알림 목록에 적어 둔다(조용히 초기화하지 않는다).
   * 백업할 공간이 없으면 원문을 지우지 않고 그 키에 그대로 둔다(기본값으로 열기만 한다) — 알림 문구도 그렇게 말한다. */
  var kept = {}; // 백업하지 못해 제자리에 남겨 둔 손상 원문(같은 것을 읽을 때마다 다시 처리하지 않게)
  function quarantine(key, raw, why) {
    if (kept[key] === raw) return;
    var ok = backup(key, raw);
    if (ok) { try { localStorage.removeItem(key); } catch (e) { /* 무시 */ } delete kept[key]; }
    else kept[key] = raw;
    addNotice({ key: key, name: KEY_NAMES[key] || key, why: why, bak: ok });
  }
  store.notices = function () {
    try { var a = JSON.parse(localStorage.getItem(NOTICE) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  };
  store.clearNotices = function () { try { localStorage.removeItem(NOTICE); } catch (e) { /* 무시 */ } };
  store.noticeText = function (n) {
    var where = n.bak === false ?
      '저장 공간이 부족해 백업 사본은 만들지 못했습니다. 원문은 지우지 않고 브라우저 저장소의 ' + n.key + ' 에 그대로 두었습니다(새로 저장하면 덮어쓰입니다).' :
      '원문은 브라우저 저장소의 ' + n.key + '.bak 에 남겨 두었습니다.';
    if (Array.isArray(n.fixed)) {
      var list = n.fixed.slice(0, 4).join(' / ') + (n.fixed.length > 4 ? ' 외 ' + (n.fixed.length - 4) + '건' : '');
      return '저장돼 있던 「' + n.name + '」에 맞지 않는 값이 있어 고쳐서 열었습니다 — ' + list + '. ' + where;
    }
    return '저장돼 있던 「' + n.name + '」 데이터가 손상되어 읽지 못했습니다(' + n.why + '). 기본 상태로 열었습니다. ' + where;
  };
  /* 손상 데이터의 백업(*.bak)과, 백업하지 못해 제자리에 남은 손상 원문 목록 — 관리 화면에서 보여 주고 지운다 */
  store.leftovers = function () {
    var out = [];
    Object.keys(KEY_NAMES).forEach(function (key) {
      var bak = null, raw = null;
      try { bak = localStorage.getItem(key + '.bak'); raw = localStorage.getItem(key); } catch (e) { /* 무시 */ }
      if (bak != null) out.push({ key: key + '.bak', name: KEY_NAMES[key] + ' — 손상 백업', size: bak.length, kind: 'bak' });
      if (raw != null && kept[key] === raw) out.push({ key: key, name: KEY_NAMES[key] + ' (손상된 원문)', size: raw.length, kind: 'kept' });
      [['.import.bak', '가져오기 전 상태', 'import'], ['.newgame.bak', '새 게임 전 진행', 'newgame'], ['.prev.bak', '바꾸기 전 문제', 'prev']].forEach(function (x) {
        var v = null;
        try { v = localStorage.getItem(key + x[0]); } catch (e) { v = null; }
        if (v != null) out.push({ key: key + x[0], base: key, name: KEY_NAMES[key] + ' — ' + x[1], size: v.length, kind: x[2], restorable: true });
      });
    });
    return out;
  };
  /* 가져오기 전·새 게임 전 백업을 제자리로 되살린다(지금 값은 그 자리의 같은 종류 백업과 맞바꾼다) */
  store.restoreLeftover = function (bakKey) {
    var x = store.leftovers().filter(function (y) { return y.key === bakKey && y.restorable; })[0];
    if (!x) return { ok: false, why: '되살릴 수 있는 백업이 아닙니다' };
    var raw = localStorage.getItem(bakKey), v;
    try { v = JSON.parse(raw); } catch (e) { return { ok: false, why: '백업이 손상되어 읽을 수 없습니다' }; }
    var cur = localStorage.getItem(x.base);
    if (/^sl\.bank\./.test(x.base) && !Array.isArray(v)) return { ok: false, why: '문제 은행 형식이 아닙니다' };
    if (/^sl\.state\./.test(x.base)) {
      if (!(isObj(v) && v.v === 1 && Array.isArray(v.teams))) return { ok: false, why: '진행 상태 형식이 아닙니다' };
      store.fixState(v);
      var m = /"rev":(\d+)/.exec(cur || ''); v.rev = Math.max(num(v.rev) ? v.rev : 0, m ? Number(m[1]) : 0) + 1; // 열려 있는 게임 창이 받아들이게
    }
    try {
      localStorage.setItem(x.base, JSON.stringify(v));
      if (cur != null) localStorage.setItem(bakKey, cur); else localStorage.removeItem(bakKey);
    } catch (e) {
      try { if (cur == null) localStorage.removeItem(x.base); else localStorage.setItem(x.base, cur); localStorage.setItem(bakKey, raw); } catch (e2) { /* 무시 */ }
      return { ok: false, why: '저장 공간이 부족합니다' };
    }
    delete kept[x.base]; delete fixedRaw[x.base]; cache.raw = undefined; cache.val = null;
    return { ok: true };
  };
  /* 새 게임으로 덮어쓰기 직전: 진행 중이던 게임을 .newgame.bak 에 남긴다(같은 반의 예전 새 게임 백업은 덮어쓴다) */
  store.backupBeforeNew = function () {
    var raw = null;
    try { raw = localStorage.getItem(K.state); } catch (e) { return { ok: true, none: true }; }
    if (!raw) return { ok: true, none: true };
    try { var v = JSON.parse(raw); if (!(isObj(v) && Array.isArray(v.teams) && v.teams.length)) return { ok: true, none: true }; } catch (e) { return { ok: true, none: true }; }
    try { localStorage.setItem(K.state + '.newgame.bak', raw); return { ok: true }; } catch (e) { return { ok: false }; }
  };
  store.removeLeftover = function (key) {
    var ok = store.leftovers().some(function (x) { return x.key === key; });
    if (!ok) return false;
    try { localStorage.removeItem(key); } catch (e) { return false; }
    delete kept[key];
    return true;
  };
  /* 이 게임이 브라우저 저장소에 쓰고 있는 글자 수(백업 포함) */
  store.usage = function () {
    var n = 0;
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.slice(0, 3) === 'sl.') n += (localStorage.getItem(k) || '').length; } } catch (e) { /* 무시 */ }
    return n;
  };

  /* 읽기. "없음"(null)과 "깨짐"(quarantine 뒤 null)을 구분한다. ok(값) 이 false 면 모양이 틀린 것 */
  function read(key, ok) {
    var raw = null;
    try { raw = localStorage.getItem(key); } catch (e) { return null; }
    if (raw == null || raw === '') return null;
    if (kept[key] === raw) return null; // 이미 알린 손상 원문
    var v;
    try { v = JSON.parse(raw); } catch (e) { quarantine(key, raw, 'JSON 파싱 실패'); return null; }
    if (ok && !ok(v)) { quarantine(key, raw, '형식이 맞지 않음'); return null; }
    return v;
  }
  /* 저장. 실패(용량 초과 등)하면 {ok:false, error} 를 돌려준다 — 조용히 넘어가지 않는다 */
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return { ok: true }; }
    catch (e) { return { ok: false, error: e }; }
  }

  /* ── 진행 상태 ── */
  var LIMITS = { score: 1000000, ability: 10, items: 30 };
  store.LIMITS = LIMITS;
  var SCREENS = ['prologue', 'setup', 'map', 'intro', 'mission', 'clear', 'shop', 'bracket', 'match', 'reveal', 'ending', 'results'];
  /* 빠졌거나 모양이 틀린 필드를 기본값으로 채운다(화면이 그리다 죽지 않게).
   * fixes(배열)를 주면 무엇을 어떻게 고쳤는지 한 줄씩 담는다 — 조용히 바꾸지 않기 위해(loadState 가 알림으로 보여 준다). */
  store.fixState = function (s, fixes) {
    var E = SL.engine, d = E.newState(), story = window.SL_STORY;
    function note(msg) { if (fixes) fixes.push(msg); }
    /* 0 이상의 수로 읽는다. 숫자 글자("250")는 살리고, 읽을 수 없으면 def 로 */
    function count(v, label, def, max) {
      var out;
      if (num(v)) out = Math.round(v);
      else if (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) && Number(v) >= 0) {
        note(label + ': 글자로 저장된 "' + v.trim().slice(0, 12) + '" 을 숫자로 읽음');
        out = Math.round(Number(v));
      } else { note(label + ': 읽을 수 없는 값 → ' + def); return def; }
      if (max != null && out > max) { note(label + ': 너무 큰 값 ' + String(v).slice(0, 14) + ' → ' + max); out = max; }
      return out;
    }
    Object.keys(d).forEach(function (k) {
      var a = d[k], b = s[k];
      var same = Array.isArray(a) ? Array.isArray(b) : (a === null ? (b === null || isObj(b)) : (isObj(a) ? isObj(b) : typeof a === typeof b));
      if (!same) { s[k] = a; if (b !== undefined) note('진행 정보 ' + k + ': 형식이 달라 기본값으로'); }
    });
    var nTeams = s.teams.length;
    s.teams = s.teams.filter(function (t) { return isObj(t) && story.characters[t.char]; }).slice(0, 4);
    if (s.teams.length !== nTeams) note('팀 ' + (nTeams - s.teams.length) + '개: 읽을 수 없어 뺌');
    s.teams.forEach(function (t, i) {
      if (typeof t.id !== 'number') { t.id = i; note((i + 1) + '번째 팀 번호: 다시 매김'); }
      if (t.name != null && typeof t.name !== 'string') note((i + 1) + '번째 팀 이름: 글자로 바꿈');
      t.name = String(t.name == null || t.name === '' ? (i + 1) + '팀' : t.name).slice(0, 8);
      t.score = count(t.score, t.name + ' 조각(점수)', 0, LIMITS.score);
      t.abilityLeft = count(t.abilityLeft, t.name + ' 능력 횟수', 0, LIMITS.ability);
      if (!Array.isArray(t.items)) { note(t.name + ' 아이템: 읽을 수 없어 비움'); t.items = []; }
      else {
        var nItems = t.items.length;
        t.items = t.items.filter(function (x) { return E.ITEM_IDS.indexOf(x) >= 0; });
        if (t.items.length !== nItems) note(t.name + ' 아이템 ' + (nItems - t.items.length) + '개: 알 수 없는 종류라 뺌');
        if (t.items.length > LIMITS.items) { note(t.name + ' 아이템: ' + t.items.length + '개는 너무 많아 ' + LIMITS.items + '개로'); t.items = t.items.slice(0, LIMITS.items); }
      }
    });
    var ids = s.teams.map(function (t) { return t.id; });
    if (ids.some(function (id, i) { return ids.indexOf(id) !== i; })) { s.teams.forEach(function (t, i) { t.id = i; }); ids = s.teams.map(function (t) { return t.id; }); note('팀 번호가 겹쳐 다시 매김'); }
    if (!(num(s.dlg) && s.dlg <= 999 && Math.round(s.dlg) === s.dlg)) { if (s.dlg !== 0) note('대화 위치: 처음으로'); s.dlg = 0; }
    s.undo = s.undo.filter(function (u) { return isObj(u) && (Array.isArray(u.teams) || isObj(u.full)); }).slice(-12);
    s.undo.forEach(function (u) { u.label = String(u.label == null ? '' : u.label).slice(0, 40); }); // 되돌린 뒤의 상태는 E.undo 가 다시 fixState 한다
    s.usedQ = s.usedQ.filter(function (x) { return typeof x === 'string'; });
    if (!E.ORDER[s.stageIdx]) { s.stageIdx = 0; note('스테이지 위치: 처음으로'); }
    if (typeof s.mapFrom !== 'number') s.mapFrom = s.stageIdx;
    function toScreen(name, why) { if (s.screen !== name) note('화면: ' + why + ' → ' + (name === 'map' ? '지도' : name === 'bracket' ? '대진표' : '처음') + '(으)로'); s.screen = name; }
    if (SCREENS.indexOf(s.screen) < 0) toScreen(s.teams.length ? 'map' : 'prologue', '알 수 없는 화면');
    if (!s.teams.length && s.screen !== 'prologue' && s.screen !== 'setup') { toScreen('prologue', '팀이 없음'); s.dlg = 0; s.cur = null; s.final = null; }
    // 스테이지 진행 정보
    var c = s.cur;
    if (c && !(story.stages[c.stageId] && Array.isArray(c.missions) && typeof c.mIdx === 'number')) { c = s.cur = null; note('스테이지 진행 정보: 읽을 수 없어 지움'); }
    if (c) {
      if (!isObj(c.startScores)) c.startScores = {};
      if (c.q && !(isObj(c.q) && Array.isArray(c.q.ids) && typeof c.q.idx === 'number')) { c.q = null; note('퀴즈 진행 정보: 읽을 수 없어 지움'); }
      if (c.q && c.q.cur && !(isObj(c.q.cur) && isObj(c.q.cur.marks) && isObj(c.q.cur.double) && isObj(c.q.cur.bonus) && isObj(c.q.cur.shield) && Array.isArray(c.q.cur.removed))) { c.q.cur = null; c.q.phase = 'card'; note('풀던 문제: 읽을 수 없어 미션 시작 카드로'); }
      if (c.mini && !(isObj(c.mini) && Array.isArray(c.mini.order) && isObj(c.mini.results) && SL_CONFIG.games[c.mini.type])) { c.mini = null; note('미니게임 진행 정보: 읽을 수 없어 지움'); }
      if (c.clear && !(isObj(c.clear) && Array.isArray(c.clear.gifts) && isObj(c.clear.before) && isObj(c.clear.after))) { c.clear = null; note('스테이지 클리어 정보: 읽을 수 없어 지움'); }
    }
    if (s.screen === 'intro' && !c) toScreen('map', '스테이지 정보 없음');
    if (s.screen === 'mission' && !(c && c.missions[c.mIdx] && (c.q || c.mini))) { s.cur = null; toScreen('map', '미션 정보 없음'); }
    if (s.screen === 'clear' && !(c && c.clear)) { s.cur = null; toScreen('map', '클리어 정보 없음'); }
    if (s.screen === 'shop' && !(c && c.clear && c.stageId !== 'final')) { s.cur = null; toScreen('map', '상점 정보 없음'); }
    // 조각 상점 구입 기록
    s.shopLog = s.shopLog.filter(function (x) { return isObj(x) && ids.indexOf(x.tid) >= 0 && E.SHOP_KEYS.indexOf(x.key) >= 0 && num(x.price); }).slice(-200);
    // 토너먼트
    var f = s.final, nT = Math.min(4, s.teams.length);
    var wantOrder = nT >= 4 ? ['sf1', 'sf2', 'third', 'final'] : nT === 3 ? ['sf1', 'final'] : ['final'];
    function teamOrNull(x) { return x === null || ids.indexOf(x) >= 0; }
    if (f && !(isObj(f.matches) && Array.isArray(f.order) && Array.isArray(f.seeds) && nT >= 2 && f.n === nT &&
      f.order.join() === wantOrder.join() && f.seeds.length === nT && f.seeds.every(function (x) { return ids.indexOf(x) >= 0; }) &&
      f.order.every(function (id) {
        var m = f.matches[id]; return isObj(m) && Array.isArray(m.wins) && m.wins.length === 2 && Array.isArray(m.log) && teamOrNull(m.a) && teamOrNull(m.b);
      }))) { f = s.final = null; note('토너먼트 대진·결과: 읽을 수 없어 지움'); }
    if (f) {
      Object.keys(f.matches).forEach(function (id) { if (f.order.indexOf(id) < 0) delete f.matches[id]; });
      f.order.forEach(function (id) {
        var m = f.matches[id];
        m.id = id; m.name = E.matchName(id, nT); // 경기 이름은 파일에서 읽지 않고 늘 정해진 이름으로
        m.wins = m.wins.map(function (w) { return num(w) ? Math.min(9, Math.round(w)) : 0; });
        if (m.winner != null && m.winner !== m.a && m.winner !== m.b) { m.winner = null; note(m.name + ' 승자: 맞지 않아 지움'); }
        if (m.winner === undefined) m.winner = null;
        m.manual = !!m.manual;
        // 최다 조각상 머리 승: 모양이 틀리면 지운다(승수는 그대로)
        if (m.perk !== undefined && !(isObj(m.perk) && (m.perk.side === null || m.perk.side === 0 || m.perk.side === 1) && num(m.perk.n) && m.perk.n <= 1)) delete m.perk;
        if (m.log.length > 50) m.log = m.log.slice(-50);
      });
      if (f.perk !== undefined && !(isObj(f.perk) && Array.isArray(f.perk.tids))) f.perk = { tids: [] };
      if (f.perk) f.perk.tids = f.perk.tids.filter(function (x) { return ids.indexOf(x) >= 0; });
      if (f.ranking != null && !(Array.isArray(f.ranking) && f.ranking.every(function (x) { return ids.indexOf(x) >= 0; }))) f.ranking = null;
      if (f.cur != null && f.order.indexOf(f.cur) < 0) { f.cur = null; f.round = null; }
      if (f.cur && !(f.matches[f.cur] && isObj(f.round))) { f.cur = null; f.round = null; }
      if (s.screen === 'match' && !f.cur) toScreen('bracket', '경기 정보 없음');
      if ((s.screen === 'reveal' || s.screen === 'ending' || s.screen === 'results') && !Array.isArray(f.ranking)) toScreen('bracket', '순위 정보 없음');
    } else if (['match', 'reveal', 'ending', 'results'].indexOf(s.screen) >= 0) toScreen('bracket', '토너먼트 정보 없음');
    return s;
  };
  var fixedRaw = {}; // 키마다 고쳐서 연 원문(같은 원문을 읽을 때마다 다시 백업·알림하지 않게)
  store.loadState = function () {
    var raw = null;
    try { raw = localStorage.getItem(K.state); } catch (e) { raw = null; }
    var s = read(K.state, function (v) { return isObj(v) && v.v === 1 && Array.isArray(v.teams); });
    if (!s) return null;
    var fixes = [];
    store.fixState(s, fixes);
    if (fixes.length && raw !== fixedRaw[K.state]) {
      fixedRaw[K.state] = raw;
      addNotice({ key: K.state, name: KEY_NAMES[K.state], why: '일부 값이 맞지 않음', fixed: fixes, bak: backup(K.state, raw) });
    }
    return s;
  };
  /* 저장소에 있는 상태의 rev (없으면 -1) */
  store.storedRev = function () {
    try {
      var raw = localStorage.getItem(K.state);
      if (!raw) return -1;
      var m = /"rev":(\d+)/.exec(raw);
      return m ? Number(m[1]) : -1;
    } catch (e) { return -1; }
  };
  /* opts.force: 새 게임처럼 일부러 덮어쓸 때 */
  store.saveState = function (s, opts) {
    if (store.readonly) return { ok: false, readonly: true };
    // 다른 창(관리 화면)이 그 사이 더 새로운 상태를 저장했으면 덮어쓰지 않는다
    if (!(opts && opts.force) && store.storedRev() > (s.rev || 0)) return { ok: false, stale: true };
    var rev0 = s.rev, at0 = s.at;
    s.rev = Math.max(s.rev || 0, store.storedRev()) + 1;
    s.at = Date.now();
    var r = write(K.state, s);
    if (!r.ok) { s.rev = rev0; s.at = at0; } // 저장하지 못했으면 번호도 그대로(다음 저장이 "낡은 것"이 되지 않게)
    if (store.onSaveResult) store.onSaveResult(r);
    return r;
  };
  store.clearState = function () { localStorage.removeItem(K.state); try { localStorage.removeItem(K.tick); } catch (e) { /* 무시 */ } };

  /* ── 문제 타이머의 남은 시간 ──
   * 타이머가 도는 동안 2초마다, 그리고 창이 닫힐 때 적어 둔다. 새로고침하면 이 값에서 일시정지로 돌아온다. */
  store.saveTick = function (qc) {
    if (store.readonly || !qc || qc.phase !== 'run') return;
    var left = qc.paused ? qc.left : qc.endsAt - Date.now();
    try { localStorage.setItem(K.tick, JSON.stringify({ id: qc.id, endsAt: qc.endsAt, left: Math.max(0, Math.round(left)) })); } catch (e) { /* 다음 번에 다시 */ }
  };
  /* 돌고 있던 타이머를 "마지막으로 적어 둔 남은 시간"에서 일시정지로 바꾼다(열 때·이어받을 때) */
  /* noTick: 다른 컴퓨터에서 가져온 상태처럼 이 컴퓨터의 타이머 기록과 상관없을 때(저장 시각 s.at 기준으로만) */
  store.pauseTimer = function (s, noTick) {
    var qc = s && s.cur && s.cur.q && s.cur.q.cur;
    if (!qc || qc.phase !== 'run' || qc.paused) return false;
    var left = Math.max(0, (num(qc.endsAt) ? qc.endsAt : 0) - (num(s.at) && s.at > 0 ? s.at : Date.now())), t = null;
    if (!noTick) { try { t = JSON.parse(localStorage.getItem(K.tick) || 'null'); } catch (e) { t = null; } }
    if (isObj(t) && t.id === qc.id && t.endsAt === qc.endsAt && num(t.left)) left = Math.min(left, t.left);
    qc.paused = true; qc.left = Math.min(left, 3600 * 1000);
    return true;
  };

  /* ── 설정 ── */
  store.defaultConfig = function () { return SL.clone(window.SL_CONFIG); };
  /* 저장된 값은 기본값 위에 "타입이 맞는 것만" 얹는다. 미션은 id 기준으로 합친다(config.js 에 미션이 늘어도 보인다) */
  var CFG_LIMITS = { abilityUses: [0, 10], winsNeeded: [1, 5], magnetAmount: [0, 1000], bonusAmount: [0, 1000], stoneSeconds: [0, 120], finalItemPoints: [0, 1000], shopMaxItems: [1, 10], perkWins: [0, 1] };
  var SHOP_PRICE_MAX = 5000;
  var CFG_NAMES = { abilityUses: '팀당 능력 횟수', winsNeeded: '토너먼트 선승 수', magnetAmount: '에너지 자석 조각', bonusAmount: '공명 칩 조각', stoneSeconds: '시간의 모래(초)', finalItemPoints: '아이템 환산 조각', shopMaxItems: '상점: 팀당 아이템 최대', perkWins: '최다 조각상 머리 승수' };
  store.CFG_LIMITS = CFG_LIMITS;
  /* 설정의 숫자를 범위 안으로(가져온 파일·손으로 고친 저장값). 들어 있는 키만 고친 사본을 돌려주고, 고친 것은 fixes 에 적는다 */
  store.cleanConfig = function (c, fixes) {
    var o = SL.clone(c);
    function note(m) { if (fixes) fixes.push(m); }
    Object.keys(CFG_LIMITS).forEach(function (k) {
      if (o[k] === undefined) return;
      var lim = CFG_LIMITS[k];
      if (!num(o[k], -Infinity)) { note(CFG_NAMES[k] + ': 숫자가 아니라 기본값으로'); delete o[k]; return; }
      var v = Math.round(SL.clamp(o[k], lim[0], lim[1]));
      if (v !== o[k]) { note(CFG_NAMES[k] + ': ' + String(o[k]).slice(0, 14) + ' → ' + v + ' (' + lim[0] + '~' + lim[1] + ')'); o[k] = v; }
    });
    if (isObj(o.shopPrices)) Object.keys(o.shopPrices).forEach(function (k) {
      var v = o.shopPrices[k];
      if (!SL.engine || SL.engine.SHOP_KEYS.indexOf(k) < 0) { delete o.shopPrices[k]; return; }
      if (!num(v, -Infinity)) { note('상점 가격 ' + k + ': 숫자가 아니라 기본값으로'); delete o.shopPrices[k]; return; }
      var w = Math.round(SL.clamp(v, 0, SHOP_PRICE_MAX));
      if (w !== v) { note('상점 가격 ' + k + ': ' + String(v).slice(0, 14) + ' → ' + w + ' (0~' + SHOP_PRICE_MAX + ')'); o.shopPrices[k] = w; }
    });
    if (Array.isArray(o.miniPoints)) o.miniPoints = o.miniPoints.slice(0, 8).map(function (v, i) {
      if (!num(v)) return v;
      var w = Math.round(SL.clamp(v, 0, 10000));
      if (w !== v) note('미니게임 ' + (i + 1) + '위 조각: ' + String(v).slice(0, 14) + ' → ' + w);
      return w;
    });
    if (isObj(o.missions)) Object.keys(o.missions).forEach(function (sid) {
      if (!Array.isArray(o.missions[sid])) return;
      o.missions[sid].forEach(function (m) {
        if (isObj(m) && num(m.count) && m.count > 50) { note('미션 ' + String(m.id).slice(0, 20) + ' 문항 수: ' + String(m.count).slice(0, 14) + ' → 50'); m.count = 50; }
      });
    });
    return o;
  };
  store.getConfig = function () {
    var d = store.defaultConfig();
    var c = read(K.config, isObj);
    if (!c) return nameMissions(d);
    c = store.cleanConfig(c);
    ['abilityUses', 'winsNeeded', 'magnetAmount', 'bonusAmount', 'stoneSeconds', 'finalItemPoints', 'shopMaxItems', 'perkWins'].forEach(function (k) {
      if (num(c[k])) d[k] = c[k];
    });
    if (typeof c.useVideo === 'boolean') d.useVideo = c.useVideo;
    ['shopOn', 'shopMagnet', 'perkOn'].forEach(function (k) { if (typeof c[k] === 'boolean') d[k] = c[k]; }); // 조각 상점·최다 조각상
    if (isObj(c.shopPrices)) Object.keys(d.shopPrices).forEach(function (k) { if (num(c.shopPrices[k])) d.shopPrices[k] = c.shopPrices[k]; });
    if (d.winsNeeded < 1) d.winsNeeded = 1;
    if (Array.isArray(c.miniPoints)) d.miniPoints = d.miniPoints.map(function (v, i) { return num(c.miniPoints[i]) ? c.miniPoints[i] : v; });
    if (isObj(c.duelKinds)) Object.keys(d.duelKinds).forEach(function (k) { if (typeof c.duelKinds[k] === 'boolean') d.duelKinds[k] = c.duelKinds[k]; });
    if (isObj(c.missions)) Object.keys(d.missions).forEach(function (sid) {
      var saved = Array.isArray(c.missions[sid]) ? c.missions[sid] : [];
      d.missions[sid].forEach(function (m) {
        var o = saved.filter(function (x) { return isObj(x) && x.id === m.id; })[0];
        if (!o) return;
        if (typeof o.on === 'boolean') m.on = o.on;
        if (m.type === 'quiz' && num(o.count)) m.count = Math.round(o.count);
        if (m.mode && (o.mode === 'digital' || o.mode === 'real')) m.mode = o.mode; // 진행 방식(디지털/실물)
      });
    });
    nameMissions(d);
    return d;
  };
  /* 이 반 과목의 미션 이름으로(게임이 스테이지에 들어갈 때 이 이름을 진행 상태에 복사한다) */
  function nameMissions(d) {
    if (isObj(d.missions)) Object.keys(d.missions).forEach(function (sid) {
      (d.missions[sid] || []).forEach(function (m) { m.name = store.missionName(m); });
    });
    return d;
  }
  store.saveConfig = function (c) { return write(K.config, c); };
  store.resetConfig = function () { localStorage.removeItem(K.config); };

  /* ── 문제 은행 ── */
  var FALLBACK = [ // questions.js 가 없을 때만 쓰는 개발용 더미
    { id: 'dummy-s1', stage: 's1', category: '더미', type: 'open', text: '(더미) 선생님이 가장 좋아하는 음료는?', answer: '선생님이 직접 공개', time: 20, points: 100 },
    { id: 'dummy-s2', stage: 's2', category: '더미', type: 'ox', text: '(더미) 이 문장은 더미 문제이다.', answer: 'O', time: 15, points: 100 },
    { id: 'dummy-s3', stage: 's3', category: '더미', type: 'mc', text: '(더미) 힘의 단위는?', choices: ['J', 'N', 'W', 'Pa'], answer: 1, time: 20, points: 100 },
    { id: 'dummy-duel', stage: 'duel', category: '더미', type: 'short', text: '(더미) 일의 단위는?', answer: 'J (줄)', time: 15, points: 100 }
  ];
  var STAGES = ['s1', 's2', 's3', 's4', 'duel'];
  var TYPES = ['mc', 'ox', 'short', 'open'];
  store.STAGES = STAGES; store.TYPES = TYPES;

  /* 문항 하나를 스키마에 맞게 다듬는다(이미 저장된 은행·기본 파일을 읽을 때만 쓴다.
   * 가져오기는 validateImport 가 먼저 엄격하게 검사한다) */
  store.normQ = function (q, i) {
    q = isObj(q) ? q : {};
    var type = TYPES.indexOf(q.type) >= 0 ? q.type : 'open';
    var out = {
      id: String(q.id || ('q-' + Date.now().toString(36) + '-' + (i || 0))),
      stage: STAGES.indexOf(q.stage) >= 0 ? q.stage : 's1',
      category: String(q.category || ''),
      type: type,
      text: String(q.text || ''),
      image: typeof q.image === 'string' ? q.image : '',
      choices: Array.isArray(q.choices) ? q.choices.map(String) : [],
      answer: q.answer,
      explanation: String(q.explanation || ''),
      time: Math.max(0, Number(q.time) || 0) || 30,
      points: Math.max(0, isFinite(Number(q.points)) && q.points != null && q.points !== '' ? Number(q.points) : 100),
      penalty: Math.max(0, Number(q.penalty) || 0),
      enabled: q.enabled !== false,
      note: String(q.note || '')
    };
    if (type === 'mc') {
      if (out.choices.length < 2) out.choices = ['', '', '', ''];
      out.answer = SL.clamp(parseInt(q.answer, 10) || 0, 0, out.choices.length - 1);
    } else if (type === 'ox') {
      out.answer = String(q.answer).toUpperCase() === 'X' ? 'X' : 'O';
    } else {
      out.answer = String(q.answer == null ? '' : q.answer);
    }
    return out;
  };

  /* 문항 하나의 형식 검사. 틀린 점을 글로 담아 돌려준다(없으면 빈 배열).
   * 가져오기와 관리 화면의 문제 편집기가 같은 검사를 쓴다 — 편집기에서 저장한 문항은 내보냈다가 그대로 다시 가져올 수 있어야 한다. */
  store.checkQ = function (q) {
    var out = [];
    function bad(why) { out.push(why); }
    if (!isObj(q)) return ['문항 형식이 아닙니다 (' + (q === null ? 'null' : Array.isArray(q) ? '배열' : typeof q) + ')'];
    if (q.id != null && q.id !== '' && typeof q.id !== 'string' && typeof q.id !== 'number') bad('id 는 글자여야 합니다');
    if (STAGES.indexOf(q.stage) < 0) bad('stage 는 ' + STAGES.join(' / ') + ' 중 하나여야 합니다 (지금: ' + JSON.stringify(q.stage) + ')');
    if (TYPES.indexOf(q.type) < 0) bad('type 은 ' + TYPES.join(' / ') + ' 중 하나여야 합니다 (지금: ' + JSON.stringify(q.type) + ')');
    if (typeof q.text !== 'string' || !q.text.trim()) bad('문제 문장(text)이 비어 있습니다');
    if (q.type === 'mc') {
      var okChoices = Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.length <= 6 &&
        q.choices.every(function (c) { return (typeof c === 'string' || typeof c === 'number') && String(c).trim() !== ''; });
      if (!okChoices) bad('객관식 보기(choices)는 빈칸 없이 2~6개여야 합니다');
      else if (typeof q.answer !== 'number' || Math.floor(q.answer) !== q.answer || q.answer < 0 || q.answer >= q.choices.length) {
        bad('객관식 정답(answer)은 0부터 ' + (q.choices.length - 1) + ' 사이의 정수여야 합니다 (지금: ' + JSON.stringify(q.answer) + ')');
      }
    } else if (q.type === 'ox') {
      if (q.answer !== 'O' && q.answer !== 'X') bad('O/X 정답(answer)은 "O" 또는 "X" 여야 합니다 (지금: ' + JSON.stringify(q.answer) + ')');
    } else if (q.type === 'short') {
      if ((typeof q.answer !== 'string' && typeof q.answer !== 'number') || String(q.answer).trim() === '') bad('단답 정답(answer)이 비어 있습니다');
    } else if (q.type === 'open') {
      if (q.answer != null && typeof q.answer !== 'string' && typeof q.answer !== 'number') bad('정답(answer)은 글자여야 합니다');
    }
    if (q.time != null && !(num(q.time) && q.time > 0)) bad('제한 시간(time)은 0보다 큰 숫자여야 합니다 (지금: ' + JSON.stringify(q.time) + ')');
    if (q.points != null && !num(q.points)) bad('배점(points)은 0 이상의 숫자여야 합니다 (지금: ' + JSON.stringify(q.points) + ')');
    if (q.penalty != null && !num(q.penalty)) bad('감점(penalty)은 0 이상의 숫자여야 합니다 (지금: ' + JSON.stringify(q.penalty) + ')');
    if (q.image != null && typeof q.image !== 'string') bad('그림(image)은 글자여야 합니다');
    if (q.enabled != null && typeof q.enabled !== 'boolean') bad('enabled 는 true/false 여야 합니다');
    return out;
  };
  /* 가져오기 전용 검증. 문제가 하나라도 있으면 errors 에 "n번째 문항(id): 이유" 를 담는다(부분 가져오기 없음) */
  store.validateImport = function (data) {
    var errors = [], seen = {}, list = [];
    if (!Array.isArray(data)) return { errors: ['문제 목록(배열)이 아닙니다'], list: [] };
    if (!data.length) return { errors: ['문제 목록이 비어 있습니다'], list: [] };
    data.forEach(function (q, i) {
      var who = (i + 1) + '번째 문항' + (isObj(q) && q.id != null && q.id !== '' ? '(' + String(q.id).slice(0, 30) + ')' : '');
      store.checkQ(q).forEach(function (why) { errors.push(who + ': ' + why); });
      if (isObj(q) && q.id != null && q.id !== '' && (typeof q.id === 'string' || typeof q.id === 'number')) {
        if (seen[String(q.id)]) errors.push(who + ': id 가 ' + seen[String(q.id)] + '번째 문항과 겹칩니다');
        else seen[String(q.id)] = i + 1;
      }
      list.push(q);
    });
    return { errors: errors, list: errors.length ? [] : list.map(store.normQ) };
  };
  /* 가져오기 파일 글자 → 데이터. 파일 내용을 실행하지 않는다(JSON.parse 만).
   * 받는 것: JSON 내보내기 파일, 관리 화면이 만든 「questions.js 형식」 파일(= 머리말 + JSON) */
  store.parseImport = function (text) {
    var txt = String(text).replace(/^﻿/, '').trim();
    if (!txt) throw new Error('빈 파일입니다');
    var body = txt;
    if (txt[0] !== '[' && txt[0] !== '{') {
      var m = /^(?:\/\*[\s\S]*?\*\/\s*)?window\.SL_QUESTIONS(?:_RESEARCH)?\s*=\s*/.exec(txt);
      if (!m) throw new Error('JSON 파일이 아닙니다');
      body = txt.slice(m[0].length).replace(/;\s*$/, '');
    }
    var data;
    try { data = JSON.parse(body); }
    catch (e) {
      throw new Error(body === txt ? 'JSON 형식이 올바르지 않습니다 (' + e.message + ')' :
        '관리 화면에서 내보낸 파일만 가져올 수 있습니다. 손으로 쓴 questions.js(따옴표 없는 키·주석 포함)는 읽지 못합니다');
    }
    if (isObj(data) && Array.isArray(data.questions)) data = data.questions;
    return data;
  };

  function bankRaw() { try { return localStorage.getItem(K.bank); } catch (e) { return null; } }
  var cache = { key: '', raw: undefined, val: null, custom: false }; // 같은 내용이면 다시 파싱하지 않는다(이미지가 들어가면 크다)
  store.getBank = function () {
    var raw = bankRaw();
    if (cache.key === K.bank && raw === cache.raw && cache.val) return cache.val;
    cache.key = K.bank;
    var b = raw ? read(K.bank, Array.isArray) : null; // 깨졌으면 백업 뒤 지워지고 null
    cache.raw = b ? raw : bankRaw();
    cache.custom = !!b;
    cache.val = b ? b.map(store.normQ) : store.defaultBank();
    return cache.val;
  };
  store.bankIsCustom = function () { store.getBank(); return cache.custom; };
  /* 기본 문제(수정본이 없을 때 쓰는 것). 과목마다:
   *   mech     data/questions.js (SL_QUESTIONS)
   *   research data/questions-research.js (SL_QUESTIONS_RESEARCH). 파일이 없으면 예전처럼 SL_QUESTIONS 복사본
   * 둘 다 없으면 더미. data/tmi-local.js(SL_TMI_LOCAL, 저장소에 올리지 않는 선생님 파일)가 있으면 S1 TMI 문항을 그것으로 바꾼다 */
  function arr(x) { return Array.isArray(x) && x.length ? x : null; }
  function curSubject() { return store.cls ? store.cls.subject : 'mech'; }
  store.defaultSource = function (subject) {
    var sub = subject || curSubject();
    if (sub === 'research' && arr(window.SL_QUESTIONS_RESEARCH)) return 'research';
    if (arr(window.SL_QUESTIONS)) return sub === 'research' ? 'mech-copy' : 'mech';
    return 'dummy';
  };
  function isTmi(q) { return q.stage === 's1' && q.category === 'TMI'; }
  /* 선생님 TMI 파일의 문항(형식이 하나라도 틀리면 쓰지 않는다). 과제연구 은행에서는 id 앞에 r- 를 붙인다 */
  store.localTmi = function (subject) {
    var a = arr(window.SL_TMI_LOCAL);
    if (!a || a.some(function (q) { return store.checkQ(q).length || q.stage !== 's1'; })) return null;
    return a.map(function (q, i) {
      var o = store.normQ(q, i);
      if (subject === 'research' && !/^r-/.test(o.id)) o.id = 'r-' + o.id;
      return o;
    });
  };
  /* S1 TMI 문항만 tmi 로 바꾼다(첫 TMI 문항 자리에 넣는다. TMI 가 없으면 맨 앞) */
  store.replaceTmi = function (bank, tmi) {
    var at = -1, out = [];
    bank.forEach(function (q) { if (isTmi(q)) { if (at < 0) at = out.length; } else out.push(q); });
    Array.prototype.splice.apply(out, [at < 0 ? 0 : at, 0].concat(tmi.map(function (q) { return SL.clone(q); })));
    return out;
  };
  store.defaultBank = function (subject) {
    var sub = subject || curSubject(), src = store.defaultSource(sub);
    var list = (src === 'research' ? window.SL_QUESTIONS_RESEARCH : src === 'dummy' ? FALLBACK : window.SL_QUESTIONS).map(store.normQ);
    var tmi = src === 'dummy' ? null : store.localTmi(sub);
    return tmi ? store.replaceTmi(list, tmi) : list;
  };
  store.usingFallback = function () {
    return !store.bankIsCustom() && store.defaultSource() === 'dummy';
  };
  /* 다른 과목 은행(수정본이 있으면 그것, 없으면 기본 문제)을 읽기만 한다 */
  store.bankOf = function (subject) {
    var raw = null, a = null;
    try { raw = localStorage.getItem(store.bankKey(subject)); } catch (e) { raw = null; }
    if (raw) { try { a = JSON.parse(raw); } catch (e) { a = null; } }
    return Array.isArray(a) ? a.map(store.normQ) : store.defaultBank(subject);
  };
  /* 지금 은행의 S1 TMI 문항을 다른 과목 은행의 S1 TMI 문항으로 바꾼다(지금 은행은 .prev.bak 에 남긴다) */
  store.copyTmiFrom = function (fromSubject) {
    var sub = curSubject();
    var tmi = store.bankOf(fromSubject).filter(isTmi).map(function (q) {
      var o = SL.clone(q), base = String(o.id).replace(/^r-/, '');
      o.id = sub === 'research' ? 'r-' + base : base;
      return o;
    });
    if (!tmi.length) return { ok: false, why: '가져올 TMI 문항이 없습니다' };
    var cur = store.getBank(), ids = {};
    cur.forEach(function (q) { if (!isTmi(q)) ids[q.id] = 1; });
    tmi.forEach(function (q) { var n = 2, b = q.id; while (ids[q.id]) q.id = b + '-' + n++; ids[q.id] = 1; });
    store.backupBank();
    var r = store.saveBank(store.replaceTmi(cur, tmi));
    r.count = tmi.length;
    return r;
  };
  /* 바꾸기 전 은행을 .prev.bak 에(수정본이 없었으면 기본 문제를 그대로 적는다) */
  store.backupBank = function () {
    var raw = bankRaw();
    try { localStorage.setItem(K.bank + '.prev.bak', raw != null ? raw : JSON.stringify(store.getBank())); return true; } catch (e) { return false; }
  };
  /* 과제연구 새 기본 문제 알림: 과제연구 수정본이 있고 questions-research.js 가 있으며 아직 확인하지 않았을 때 */
  var RNEW = 'sl.researchnew.v1';
  store.researchNewPending = function () {
    if (!arr(window.SL_QUESTIONS_RESEARCH) || !store.bankInfo('research').custom) return false;
    try { return localStorage.getItem(RNEW) == null; } catch (e) { return false; }
  };
  store.dismissResearchNew = function () { try { localStorage.setItem(RNEW, String(Date.now())); } catch (e) { /* 무시 */ } };
  /* 과제연구 수정본을 .prev.bak 에 남기고 새 기본 문제로 */
  store.useResearchDefault = function () {
    var key = store.bankKey('research'), raw = null;
    try { raw = localStorage.getItem(key); } catch (e) { raw = null; }
    try { if (raw != null) localStorage.setItem(key + '.prev.bak', raw); } catch (e) { return { ok: false, why: '저장 공간이 부족해 백업하지 못했습니다 — 바꾸지 않았습니다' }; }
    try { localStorage.removeItem(key); } catch (e) { /* 무시 */ }
    store.dismissResearchNew();
    cache.raw = undefined; cache.val = null;
    return { ok: true };
  };
  /* 미션 이름: 과목별 이름(config 미션의 nameBySubject)이 있으면 그것. 진행 상태에 복사된 미션({id,name})을 넣어도 된다 */
  store.missionName = function (m, subject) {
    if (!m) return '';
    var sub = subject || curSubject(), C = window.SL_CONFIG, def = null;
    if (C && isObj(C.missions)) Object.keys(C.missions).forEach(function (sid) {
      (C.missions[sid] || []).forEach(function (x) { if (x.id === m.id) def = x; });
    });
    var by = def && isObj(def.nameBySubject) ? def.nameBySubject : isObj(m.nameBySubject) ? m.nameBySubject : null;
    if (by && typeof by[sub] === 'string' && by[sub]) return by[sub];
    return String(m.name || (def && def.name) || '');
  };
  /* 은행 저장. 저장 뒤 진행 상태를 쓸 여유(RESERVE)가 남지 않으면 되돌리고 거부한다 */
  store.saveBank = function (arr) {
    var prev = bankRaw();
    var r = write(K.bank, arr);
    if (!r.ok) return r;
    try { localStorage.setItem(PROBE, new Array(RESERVE + 1).join('x')); localStorage.removeItem(PROBE); }
    catch (e) {
      try { localStorage.removeItem(PROBE); } catch (e2) { /* 무시 */ }
      try { if (prev == null) localStorage.removeItem(K.bank); else localStorage.setItem(K.bank, prev); } catch (e3) { /* 무시 */ }
      return { ok: false, error: e, reserve: true };
    }
    return r;
  };
  store.resetBank = function () { localStorage.removeItem(K.bank); };
  store.findQ = function (id) {
    var b = store.getBank();
    for (var i = 0; i < b.length; i++) if (b[i].id === id) return b[i];
    return null;
  };

  /* ── 소리 설정 ── */
  store.getMuted = function () { return localStorage.getItem(K.sound) === 'off'; };
  store.setMuted = function (m) { try { localStorage.setItem(K.sound, m ? 'off' : 'on'); } catch (e) { /* 무시 가능 */ } };

  /* ════════ 반(학급) ════════
   * 반 목록은 이 컴퓨터의 sl.classes.v1 에 둔다(바꾸기 전에는 저장하지 않고 기본값을 쓴다).
   * 반 id(c1·c2·c3)는 바뀌지 않는다 — 다른 컴퓨터로 옮길 때 이 id 로 같은 반을 찾는다. */
  // 과목 이름표. 프로토타입이 없는 객체라 'constructor'·'__proto__' 같은 이름이 과목으로 통하지 않는다(확인은 늘 isSubject)
  var SUBJECTS = Object.freeze(Object.assign(Object.create(null), { mech: '역학과 에너지', research: '과학과제연구' }));
  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isSubject(x) { return typeof x === 'string' && hasOwn(SUBJECTS, x); }
  store.isSubject = isSubject;
  var CLASS_IDS = ['c1', 'c2', 'c3'];
  var DEFAULT_CLASSES = [
    { id: 'c1', name: '역학과 에너지 1반', color: '#2563eb', subject: 'mech' },
    { id: 'c2', name: '역학과 에너지 2반', color: '#ea580c', subject: 'mech' },
    { id: 'c3', name: '과학과제연구', color: '#16a34a', subject: 'research' }
  ];
  var COLOR_RE = /^#[0-9a-fA-F]{6}$/, NAME_MAX = 16;
  store.SUBJECTS = SUBJECTS; store.CLASS_IDS = CLASS_IDS; store.NAME_MAX = NAME_MAX;
  function suffix(cid) { return cid === 'c1' ? '' : '@' + cid; }
  store.keysOf = function (cid) { return { state: BASE.state + suffix(cid), config: BASE.config + suffix(cid), tick: BASE.tick + suffix(cid) }; };
  store.bankKey = function (subject) { return subject === 'research' ? BASE.bank + '@research' : BASE.bank; };
  /* 반 하나의 형식 검사(틀린 이유를 글로) */
  function classErrors(c) {
    var out = [];
    if (!isObj(c)) return ['반 정보 형식이 아닙니다'];
    if (CLASS_IDS.indexOf(c.id) < 0) out.push('반 번호(id)는 ' + CLASS_IDS.join(' / ') + ' 중 하나여야 합니다 (지금: ' + JSON.stringify(c.id) + ')');
    if (typeof c.name !== 'string' || !c.name.trim() || c.name.trim().length > NAME_MAX) out.push('반 이름은 1~' + NAME_MAX + '글자여야 합니다');
    if (typeof c.color !== 'string' || !COLOR_RE.test(c.color)) out.push('반 색은 #RRGGBB 형식이어야 합니다');
    if (!isSubject(c.subject)) out.push('과목 종류(subject)는 mech / research 중 하나여야 합니다');
    return out;
  }
  store.classErrors = classErrors;
  function tidyClass(c) { return { id: c.id, name: c.name.trim(), color: c.color.toLowerCase(), subject: c.subject }; }
  store.defaultClasses = function () { return SL.clone(DEFAULT_CLASSES); };
  store.classes = function () {
    var d = store.defaultClasses();
    var v = read(CLASSES, function (x) { return isObj(x) && x.v === 1 && Array.isArray(x.list); });
    if (!v) return d;
    return d.map(function (def) {
      var o = v.list.filter(function (x) { return isObj(x) && x.id === def.id; })[0];
      return o && !classErrors(o).length ? tidyClass(o) : def;
    });
  };
  store.classOf = function (cid) { return store.classes().filter(function (c) { return c.id === cid; })[0] || null; };
  store.classesCustom = function () { try { return localStorage.getItem(CLASSES) != null; } catch (e) { return false; } };
  /* 반 목록 저장. 하나라도 틀리면 저장하지 않는다 */
  store.saveClasses = function (list) {
    var bad = [];
    list.forEach(function (c) { bad = bad.concat(classErrors(c)); });
    if (bad.length || list.length !== CLASS_IDS.length) return { ok: false, errors: bad.length ? bad : ['반 수가 맞지 않습니다'] };
    var r = write(CLASSES, { v: 1, list: list.map(tidyClass) });
    if (r.ok && store.cls) store.useClass(store.cls.id);
    return r;
  };
  /* 이 반을 지금 반으로: store.K 의 키가 이 반(과 이 반 과목의 은행) 것으로 바뀐다 */
  store.useClass = function (cid) {
    var list = store.classes(), c = list.filter(function (x) { return x.id === cid; })[0] || list[0];
    var ks = store.keysOf(c.id);
    K.state = ks.state; K.config = ks.config; K.tick = ks.tick; K.bank = store.bankKey(c.subject);
    store.cls = c;
    Object.keys(KEY_NAMES).forEach(function (k) { delete KEY_NAMES[k]; });
    KEY_NAMES[CLASSES] = '반 목록';
    list.forEach(function (x) {
      var k = store.keysOf(x.id);
      KEY_NAMES[k.state] = '진행 중인 게임 — ' + x.name;
      KEY_NAMES[k.config] = '게임 설정 — ' + x.name;
    });
    Object.keys(SUBJECTS).forEach(function (sub) { KEY_NAMES[store.bankKey(sub)] = '문제 은행 수정본 — ' + SUBJECTS[sub]; });
    return c;
  };
  /* 이 컴퓨터에서 마지막으로 고른 반(게임 화면이 기억한다) */
  store.getLast = function () {
    var v = null;
    try { v = localStorage.getItem(LAST); } catch (e) { v = null; }
    return CLASS_IDS.indexOf(v) >= 0 ? v : null;
  };
  store.setLast = function (cid) { try { localStorage.setItem(LAST, cid); } catch (e) { /* 다음 번에는 처음 반으로 열린다 */ } };
  /* 같은 은행을 쓰는 반 이름들 */
  store.bankUsers = function (subject) {
    return store.classes().filter(function (c) { return c.subject === subject; }).map(function (c) { return c.name; });
  };
  /* 진행 상태 한 줄 요약(읽기만 한다. 손상돼 있어도 여기서는 손대지 않는다) */
  store.summarize = function (s) {
    if (!isObj(s) || !Array.isArray(s.teams) || !s.teams.length) return { empty: true, text: '저장된 게임 없음' };
    var story = window.SL_STORY, E = SL.engine, sid = isObj(s.cur) && s.cur.stageId ? s.cur.stageId : (E && E.ORDER[s.stageIdx]) || 's1';
    var st = story && story.stages[sid], when = '';
    if (num(s.at) && s.at > 0) {
      var d = new Date(s.at);
      when = ' · ' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' 저장';
    }
    return { empty: false, teams: s.teams.length, text: s.teams.length + '팀 · ' + (st ? st.no + ' ' + st.name : sid) + (s.screen === 'results' ? ' (끝남)' : '') + when };
  };
  store.peek = function (cid) {
    var raw = null;
    try { raw = localStorage.getItem(store.keysOf(cid).state); } catch (e) { raw = null; }
    if (!raw) return store.summarize(null);
    try {
      var v = JSON.parse(raw);
      if (!(isObj(v) && v.v === 1 && Array.isArray(v.teams))) throw new Error('형식');
      return store.summarize(store.fixState(v)); // 게임이 실제로 열 모습대로(읽을 수 없는 팀은 빼고) 요약한다
    } catch (e) { return { empty: true, text: '저장 데이터 손상(관리 화면에서 확인)' }; }
  };
  /* 은행 상태: 편집했는지(=저장된 수정본이 있는지), 문제 수. 배열이 아니거나 깨진 값은 수정본으로 치지 않는다(게임도 그것을 쓰지 않는다) */
  store.bankInfo = function (subject) {
    var raw = null, a = null;
    try { raw = localStorage.getItem(store.bankKey(subject)); } catch (e) { raw = null; }
    if (raw) { try { a = JSON.parse(raw); } catch (e) { a = null; } }
    if (Array.isArray(a)) return { custom: true, count: a.length, size: raw.length };
    return { custom: false, count: store.defaultBank(subject).length, size: 0, broken: raw != null, source: store.defaultSource(subject) };
  };

  /* ── 반 기록을 파일로 옮기기(교실마다 컴퓨터가 다를 때) ──
   * 파일: { app:'science-league', kind:'class-backup', v:1, at, classes:[{id,name,color,subject,state,config}], banks:{mech|research: 문제 배열 또는 null} }
   * state/config/bank 가 null 이면 "저장된 것이 없음(기본값)" — 가져오면 그 자리도 기본값으로 돌아간다. */
  function rawJSON(key, label) {
    var raw = localStorage.getItem(key);
    if (raw == null || raw === '') return null;
    try { return JSON.parse(raw); } catch (e) { throw new Error('「' + label + '」 저장 데이터가 손상되어 내보낼 수 없습니다. 관리 화면을 새로 열어 알림을 확인해 주세요'); }
  }
  /* allBanks: 전체 내보내기 — 지금 쓰는 반이 없는 과목의 은행도 넣는다 */
  store.exportBackup = function (cids, allBanks) {
    var out = { app: 'science-league', kind: 'class-backup', v: 1, at: new Date().toISOString(), classes: [], banks: {} };
    function addBank(sub) { if (!hasOwn(out.banks, sub)) out.banks[sub] = rawJSON(store.bankKey(sub), '문제 은행 — ' + SUBJECTS[sub]); }
    cids.forEach(function (cid) {
      var c = store.classOf(cid), ks = store.keysOf(cid);
      if (!c) return;
      out.classes.push({ id: c.id, name: c.name, color: c.color, subject: c.subject,
        state: rawJSON(ks.state, '진행 중인 게임 — ' + c.name), config: rawJSON(ks.config, '게임 설정 — ' + c.name) });
      addBank(c.subject);
    });
    if (allBanks) Object.keys(SUBJECTS).forEach(addBank);
    return out;
  };
  /* 가져오기 파일 검사. 형식이 틀리면 errors 에 이유를 담고 plan 은 null(아무것도 바꾸지 않는다).
   * 형식은 맞지만 범위를 벗어난 값(점수 1e300 등)은 고친 사본을 plan 에 담고, 고친 내용을 반마다 fixes 로 알려 준다. */
  store.checkBackup = function (data) {
    var errors = [];
    function fail(why) { return { errors: [why], plan: null }; }
    if (Array.isArray(data) || (isObj(data) && Array.isArray(data.questions))) return fail('이 파일은 반 기록이 아니라 문제 은행 파일입니다. [데이터 · 초기화] 탭의 「문제 은행 내보내기 / 가져오기」에서 가져오세요.');
    if (!isObj(data) || data.app !== 'science-league') return fail('SCIENCE LEAGUE 관리 화면에서 내보낸 반 기록 파일이 아닙니다(다른 프로그램이나 다른 게임의 파일).');
    if (data.kind !== 'class-backup') return fail('반 기록 파일이 아닙니다 (kind: ' + JSON.stringify(data.kind) + ')');
    if (data.v !== 1) return fail('이 게임과 다른 버전에서 만든 파일입니다 (v: ' + JSON.stringify(data.v) + '). 같은 버전의 게임에서 내보낸 파일을 써 주세요.');
    if (!Array.isArray(data.classes) || !data.classes.length) return fail('파일에 반이 하나도 없습니다');
    if (data.classes.length > CLASS_IDS.length) return fail('파일의 반이 너무 많습니다 (' + data.classes.length + '개)');
    if (!isObj(data.banks)) return fail('파일에 문제 은행 정보(banks)가 없습니다');
    var seen = {}, plan = { at: typeof data.at === 'string' ? data.at.slice(0, 40) : '', classes: [], banks: Object.create(null) };
    data.classes.forEach(function (c, i) {
      var who = (i + 1) + '번째 반' + (isObj(c) && typeof c.name === 'string' ? '(' + c.name.slice(0, NAME_MAX) + ')' : '');
      var bad = classErrors(c);
      bad.forEach(function (why) { errors.push(who + ': ' + why); });
      if (!isObj(c) || bad.length) return;
      if (seen[c.id]) errors.push(who + ': 반 번호 ' + c.id + ' 가 두 번 들어 있습니다');
      seen[c.id] = true;
      var fixes = [], st = null, cfg = null;
      if (c.state != null) {
        if (!(isObj(c.state) && c.state.v === 1 && Array.isArray(c.state.teams))) errors.push(who + ': 진행 상태(state) 형식이 맞지 않습니다');
        else {
          try { st = store.fixState(SL.clone(c.state), fixes); }
          catch (e) { errors.push(who + ': 진행 상태를 읽을 수 없습니다 (' + e.message + ')'); }
        }
      }
      if (c.config != null) {
        if (!isObj(c.config)) errors.push(who + ': 게임 설정(config) 형식이 맞지 않습니다');
        else cfg = store.cleanConfig(c.config, fixes);
      }
      plan.classes.push({ id: c.id, name: c.name.trim(), color: c.color.toLowerCase(), subject: c.subject, state: st, config: cfg, fixes: fixes });
    });
    Object.keys(data.banks).forEach(function (sub) {
      var b = data.banks[sub];
      if (!isSubject(sub)) { errors.push('문제 은행: 알 수 없는 과목 ' + JSON.stringify(sub)); return; }
      if (b === null) { plan.banks[sub] = null; return; }
      var r = store.validateImport(b);
      r.errors.slice(0, 40).forEach(function (why) { errors.push('「' + SUBJECTS[sub] + '」 문제 은행: ' + why); });
      if (r.errors.length > 40) errors.push('「' + SUBJECTS[sub] + '」 문제 은행: … 외 ' + (r.errors.length - 40) + '건');
      plan.banks[sub] = r.list;
    });
    if (errors.length) return { errors: errors, plan: null };
    return { errors: [], plan: plan };
  };
  function revOf(key) {
    try { var m = /"rev":(\d+)/.exec(localStorage.getItem(key) || ''); return m ? Number(m[1]) : -1; } catch (e) { return -1; }
  }
  /* 가져오기 적용. pick = { classes:['c1',…], banks:['mech',…] } — 고른 것만 덮어쓴다.
   * 덮어쓰기 전 값은 키 이름 + '.import.bak' 에 남긴다(손상 백업 .bak 은 건드리지 않는다).
   * 중간에 하나라도 실패하면(저장 공간 등) 바뀐 키만 원래대로 되돌린다. */
  store.applyBackup = function (plan, pick) {
    var writes = [], reg = store.classes(), touchReg = false;
    (pick.classes || []).forEach(function (cid) {
      var c = plan.classes.filter(function (x) { return x.id === cid; })[0];
      if (!c) return;
      var ks = store.keysOf(cid), st = c.state ? SL.clone(c.state) : null;
      if (st) {
        store.pauseTimer(st, true); // 다른 컴퓨터에서 돌던 문제 타이머는 내보낸 때의 남은 시간에서 일시정지로
        // 게임 창이 이 반을 열고 있어도 가져온 것을 "더 새로운 저장"으로 받아들이게 저장 번호를 올린다
        st.rev = Math.max(num(st.rev) ? st.rev : 0, revOf(ks.state)) + 1;
      }
      writes.push({ key: ks.state, val: st ? JSON.stringify(st) : null, bak: true });
      writes.push({ key: ks.config, val: c.config ? JSON.stringify(c.config) : null, bak: true });
      writes.push({ key: ks.tick, val: null, bak: false });
      reg = reg.map(function (x) { return x.id === cid ? { id: cid, name: c.name, color: c.color, subject: c.subject } : x; });
      touchReg = true;
    });
    (pick.banks || []).forEach(function (sub) {
      if (!isSubject(sub) || !hasOwn(plan.banks, sub)) return;
      writes.push({ key: store.bankKey(sub), val: plan.banks[sub] ? JSON.stringify(plan.banks[sub]) : null, bak: true });
    });
    if (touchReg) writes.push({ key: CLASSES, val: JSON.stringify({ v: 1, list: reg }), bak: true });
    if (!writes.length) return { ok: false, error: new Error('고른 것이 없습니다') };
    var snap = {}, baks = [];
    function remember(k) { if (!hasOwn(snap, k)) snap[k] = localStorage.getItem(k); }
    try {
      writes.forEach(function (w) { remember(w.key); if (w.bak) remember(w.key + '.import.bak'); });
      writes.forEach(function (w) {
        var cur = snap[w.key];
        if (w.bak && cur != null && cur !== w.val) { localStorage.setItem(w.key + '.import.bak', cur); baks.push(w.key + '.import.bak'); }
      });
      writes.forEach(function (w) {
        if (localStorage.getItem(w.key) === w.val) return; // 같으면 쓰지 않는다(괜한 storage 이벤트가 나지 않게)
        if (w.val == null) localStorage.removeItem(w.key); else localStorage.setItem(w.key, w.val);
      });
      localStorage.setItem(PROBE, new Array(RESERVE + 1).join('x')); localStorage.removeItem(PROBE);
    } catch (e) {
      try { localStorage.removeItem(PROBE); } catch (e2) { /* 무시 */ }
      // 원래대로: 바뀐 키만. 먼저 모두 지워 자리를 비운 뒤, 원래 있던 값을 다시 쓴다(원래 값은 원래 들어가 있었으므로 들어간다)
      var changed = Object.keys(snap).filter(function (k) { var v = null; try { v = localStorage.getItem(k); } catch (e5) { v = null; } return v !== snap[k]; });
      changed.forEach(function (k) { try { localStorage.removeItem(k); } catch (e3) { /* 무시 */ } });
      changed.forEach(function (k) { if (snap[k] != null) { try { localStorage.setItem(k, snap[k]); } catch (e4) { /* 무시 */ } } });
      return { ok: false, error: e };
    }
    writes.forEach(function (w) { delete kept[w.key]; delete fixedRaw[w.key]; });
    cache.raw = undefined; cache.val = null;
    if (store.cls) store.useClass(store.cls.id);
    return { ok: true, baks: baks };
  };

  store.useClass('c1'); // 고르기 전에도 키가 비지 않게(게임 화면·관리 화면이 곧 알맞은 반으로 바꾼다)

  SL.store = store;
})();
