/* 저장소: 반(학급) 목록 · 진행 상태 · 설정 · 문제 은행 (localStorage)
 *
 * 반 구분: 진행 상태·게임 설정·타이머(되돌리기 기록은 진행 상태 안에 있다)는 반마다, 문제 은행은 과목마다 따로 저장한다.
 *   1반(c1)      sl.state.v1      sl.config.v1      sl.tick.v1
 *   2반(c2)      sl.state.v1@c2   sl.config.v1@c2   sl.tick.v1@c2
 *   과제연구(c3) sl.state.v1@c3   sl.config.v1@c3   sl.tick.v1@c3
 *   은행: 역학과 에너지 sl.bank.v1 / 과학과제연구 sl.bank.v1@research (편집하기 전에는 저장하지 않고 data/questions.js 를 그대로 쓴다)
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
      if (bak != null) out.push({ key: key + '.bak', name: KEY_NAMES[key] + ' 백업', size: bak.length, kind: 'bak' });
      if (raw != null && kept[key] === raw) out.push({ key: key, name: KEY_NAMES[key] + ' (손상된 원문)', size: raw.length, kind: 'kept' });
    });
    return out;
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
  var SCREENS = ['prologue', 'setup', 'map', 'intro', 'mission', 'clear', 'bracket', 'match', 'reveal', 'ending', 'results'];
  /* 빠졌거나 모양이 틀린 필드를 기본값으로 채운다(화면이 그리다 죽지 않게).
   * fixes(배열)를 주면 무엇을 어떻게 고쳤는지 한 줄씩 담는다 — 조용히 바꾸지 않기 위해(loadState 가 알림으로 보여 준다). */
  store.fixState = function (s, fixes) {
    var E = SL.engine, d = E.newState(), story = window.SL_STORY;
    function note(msg) { if (fixes) fixes.push(msg); }
    /* 0 이상의 수로 읽는다. 숫자 글자("250")는 살리고, 읽을 수 없으면 def 로 */
    function count(v, label, def) {
      if (num(v)) return Math.round(v);
      if (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) && Number(v) >= 0) {
        note(label + ': 글자로 저장된 "' + v.trim().slice(0, 12) + '" 을 숫자로 읽음');
        return Math.round(Number(v));
      }
      note(label + ': 읽을 수 없는 값 → ' + def);
      return def;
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
      t.score = count(t.score, t.name + ' 조각(점수)', 0);
      t.abilityLeft = count(t.abilityLeft, t.name + ' 능력 횟수', 0);
      if (!Array.isArray(t.items)) { note(t.name + ' 아이템: 읽을 수 없어 비움'); t.items = []; }
      else {
        var nItems = t.items.length;
        t.items = t.items.filter(function (x) { return E.ITEM_IDS.indexOf(x) >= 0; });
        if (t.items.length !== nItems) note(t.name + ' 아이템 ' + (nItems - t.items.length) + '개: 알 수 없는 종류라 뺌');
      }
    });
    s.undo = s.undo.filter(function (u) { return isObj(u) && (Array.isArray(u.teams) || isObj(u.full)); });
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
    // 토너먼트
    var f = s.final;
    if (f && !(isObj(f.matches) && Array.isArray(f.order) && Array.isArray(f.seeds) && f.order.every(function (id) {
      var m = f.matches[id]; return isObj(m) && Array.isArray(m.wins) && Array.isArray(m.log);
    }))) { f = s.final = null; note('토너먼트 대진·결과: 읽을 수 없어 지움'); }
    if (f) {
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
    s.rev = Math.max(s.rev || 0, store.storedRev()) + 1;
    s.at = Date.now();
    var r = write(K.state, s);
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
  store.pauseTimer = function (s) {
    var qc = s && s.cur && s.cur.q && s.cur.q.cur;
    if (!qc || qc.phase !== 'run' || qc.paused) return;
    var left = Math.max(0, qc.endsAt - (s.at || Date.now())), t = null;
    try { t = JSON.parse(localStorage.getItem(K.tick) || 'null'); } catch (e) { t = null; }
    if (isObj(t) && t.id === qc.id && t.endsAt === qc.endsAt && num(t.left)) left = Math.min(left, t.left);
    qc.paused = true; qc.left = left;
  };

  /* ── 설정 ── */
  store.defaultConfig = function () { return SL.clone(window.SL_CONFIG); };
  /* 저장된 값은 기본값 위에 "타입이 맞는 것만" 얹는다. 미션은 id 기준으로 합친다(config.js 에 미션이 늘어도 보인다) */
  store.getConfig = function () {
    var d = store.defaultConfig();
    var c = read(K.config, isObj);
    if (!c) return d;
    ['abilityUses', 'winsNeeded', 'magnetAmount', 'bonusAmount', 'stoneSeconds', 'finalItemPoints'].forEach(function (k) {
      if (num(c[k])) d[k] = c[k];
    });
    if (typeof c.useVideo === 'boolean') d.useVideo = c.useVideo;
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
    return d;
  };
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
      var m = /^(?:\/\*[\s\S]*?\*\/\s*)?window\.SL_QUESTIONS\s*=\s*/.exec(txt);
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
  store.defaultBank = function () {
    var src = Array.isArray(window.SL_QUESTIONS) && window.SL_QUESTIONS.length ? window.SL_QUESTIONS : FALLBACK;
    return src.map(store.normQ);
  };
  store.usingFallback = function () {
    return !store.bankIsCustom() && !(Array.isArray(window.SL_QUESTIONS) && window.SL_QUESTIONS.length);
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
  var SUBJECTS = { mech: '역학과 에너지', research: '과학과제연구' };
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
    if (!SUBJECTS[c.subject]) out.push('과목 종류(subject)는 mech / research 중 하나여야 합니다');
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
    try { return store.summarize(JSON.parse(raw)); } catch (e) { return { empty: true, text: '저장 데이터 손상(관리 화면에서 확인)' }; }
  };
  /* 은행 상태: 편집했는지(=저장된 수정본이 있는지), 문제 수 */
  store.bankInfo = function (subject) {
    var raw = null, n = 0;
    try { raw = localStorage.getItem(store.bankKey(subject)); } catch (e) { raw = null; }
    if (raw) { try { var a = JSON.parse(raw); n = Array.isArray(a) ? a.length : 0; } catch (e) { n = 0; } }
    else n = store.defaultBank().length;
    return { custom: raw != null, count: n, size: raw ? raw.length : 0 };
  };

  /* ── 반 기록을 파일로 옮기기(교실마다 컴퓨터가 다를 때) ──
   * 파일: { app:'science-league', kind:'class-backup', v:1, at, classes:[{id,name,color,subject,state,config}], banks:{mech|research: 문제 배열 또는 null} }
   * state/config/bank 가 null 이면 "저장된 것이 없음(기본값)" — 가져오면 그 자리도 기본값으로 돌아간다. */
  function rawJSON(key, label) {
    var raw = localStorage.getItem(key);
    if (raw == null || raw === '') return null;
    try { return JSON.parse(raw); } catch (e) { throw new Error('「' + label + '」 저장 데이터가 손상되어 내보낼 수 없습니다. 관리 화면을 새로 열어 알림을 확인해 주세요'); }
  }
  store.exportBackup = function (cids) {
    var out = { app: 'science-league', kind: 'class-backup', v: 1, at: new Date().toISOString(), classes: [], banks: {} };
    cids.forEach(function (cid) {
      var c = store.classOf(cid), ks = store.keysOf(cid);
      if (!c) return;
      out.classes.push({ id: c.id, name: c.name, color: c.color, subject: c.subject,
        state: rawJSON(ks.state, '진행 중인 게임 — ' + c.name), config: rawJSON(ks.config, '게임 설정 — ' + c.name) });
      if (!(c.subject in out.banks)) out.banks[c.subject] = rawJSON(store.bankKey(c.subject), '문제 은행 — ' + SUBJECTS[c.subject]);
    });
    return out;
  };
  /* 가져오기 파일 검사. 하나라도 틀리면 errors 에 이유를 담고 plan 은 null(아무것도 바꾸지 않는다) */
  store.checkBackup = function (data) {
    var errors = [];
    function fail(why) { return { errors: [why], plan: null }; }
    if (Array.isArray(data) || (isObj(data) && Array.isArray(data.questions))) return fail('이 파일은 반 기록이 아니라 문제 은행 파일입니다. [데이터 · 초기화] 탭의 「문제 은행 내보내기 / 가져오기」에서 가져오세요.');
    if (!isObj(data) || data.app !== 'science-league') return fail('SCIENCE LEAGUE 관리 화면에서 내보낸 반 기록 파일이 아닙니다(다른 프로그램이나 다른 게임의 파일).');
    if (data.kind !== 'class-backup') return fail('반 기록 파일이 아닙니다 (kind: ' + JSON.stringify(data.kind) + ')');
    if (data.v !== 1) return fail('이 게임과 다른 버전에서 만든 파일입니다 (v: ' + JSON.stringify(data.v) + '). 같은 버전의 게임에서 내보낸 파일을 써 주세요.');
    if (!Array.isArray(data.classes) || !data.classes.length) return fail('파일에 반이 하나도 없습니다');
    if (!isObj(data.banks)) return fail('파일에 문제 은행 정보(banks)가 없습니다');
    var seen = {}, plan = { at: typeof data.at === 'string' ? data.at : '', classes: [], banks: {} };
    data.classes.forEach(function (c, i) {
      var who = (i + 1) + '번째 반' + (isObj(c) && typeof c.name === 'string' ? '(' + c.name.slice(0, NAME_MAX) + ')' : '');
      classErrors(c).forEach(function (why) { errors.push(who + ': ' + why); });
      if (!isObj(c)) return;
      if (seen[c.id]) errors.push(who + ': 반 번호 ' + c.id + ' 가 두 번 들어 있습니다');
      seen[c.id] = true;
      var st = c.state;
      if (st != null) {
        if (!(isObj(st) && st.v === 1 && Array.isArray(st.teams))) errors.push(who + ': 진행 상태(state) 형식이 맞지 않습니다');
        else { try { store.fixState(SL.clone(st)); } catch (e) { errors.push(who + ': 진행 상태를 읽을 수 없습니다 (' + e.message + ')'); } }
      }
      if (c.config != null && !isObj(c.config)) errors.push(who + ': 게임 설정(config) 형식이 맞지 않습니다');
      plan.classes.push(c);
    });
    Object.keys(data.banks).forEach(function (sub) {
      var b = data.banks[sub];
      if (!SUBJECTS[sub]) { errors.push('문제 은행: 알 수 없는 과목 ' + JSON.stringify(sub)); return; }
      if (b === null) { plan.banks[sub] = null; return; }
      var r = store.validateImport(b);
      r.errors.slice(0, 40).forEach(function (why) { errors.push('「' + SUBJECTS[sub] + '」 문제 은행: ' + why); });
      if (r.errors.length > 40) errors.push('「' + SUBJECTS[sub] + '」 문제 은행: … 외 ' + (r.errors.length - 40) + '건');
      plan.banks[sub] = r.list;
    });
    if (errors.length) return { errors: errors, plan: null };
    plan.classes = plan.classes.map(function (c) { return { id: c.id, name: c.name.trim(), color: c.color.toLowerCase(), subject: c.subject, state: c.state || null, config: c.config || null }; });
    return { errors: [], plan: plan };
  };
  function revOf(key) {
    try { var m = /"rev":(\d+)/.exec(localStorage.getItem(key) || ''); return m ? Number(m[1]) : -1; } catch (e) { return -1; }
  }
  /* 가져오기 적용. pick = { classes:['c1',…], banks:['mech',…] } — 고른 것만 덮어쓴다.
   * 덮어쓰기 전 값은 키 이름 + '.bak' 에 남긴다. 중간에 하나라도 실패하면(저장 공간 등) 전부 원래대로 되돌린다. */
  store.applyBackup = function (plan, pick) {
    var writes = [], reg = store.classes(), touchReg = false;
    (pick.classes || []).forEach(function (cid) {
      var c = plan.classes.filter(function (x) { return x.id === cid; })[0];
      if (!c) return;
      var ks = store.keysOf(cid), st = c.state ? SL.clone(c.state) : null;
      // 게임 창이 이 반을 열고 있어도 가져온 것을 "더 새로운 저장"으로 받아들이게 저장 번호를 올린다
      if (st) st.rev = Math.max(num(st.rev) ? st.rev : 0, revOf(ks.state)) + 1;
      writes.push({ key: ks.state, val: st ? JSON.stringify(st) : null, bak: true });
      writes.push({ key: ks.config, val: c.config ? JSON.stringify(c.config) : null, bak: true });
      writes.push({ key: ks.tick, val: null, bak: false });
      reg = reg.map(function (x) { return x.id === cid ? { id: cid, name: c.name, color: c.color, subject: c.subject } : x; });
      touchReg = true;
    });
    (pick.banks || []).forEach(function (sub) {
      if (!(sub in plan.banks)) return;
      writes.push({ key: store.bankKey(sub), val: plan.banks[sub] ? JSON.stringify(plan.banks[sub]) : null, bak: true });
    });
    if (touchReg) writes.push({ key: CLASSES, val: JSON.stringify({ v: 1, list: reg }), bak: true });
    if (!writes.length) return { ok: false, error: new Error('고른 것이 없습니다') };
    var snap = {}, baks = [];
    function remember(k) { if (!(k in snap)) { var v = localStorage.getItem(k); snap[k] = v; } }
    try {
      writes.forEach(function (w) { remember(w.key); if (w.bak) remember(w.key + '.bak'); });
      writes.forEach(function (w) {
        var cur = snap[w.key];
        if (w.bak && cur != null && cur !== w.val) { localStorage.setItem(w.key + '.bak', cur); baks.push(w.key + '.bak'); }
      });
      writes.forEach(function (w) { if (w.val == null) localStorage.removeItem(w.key); else localStorage.setItem(w.key, w.val); });
      localStorage.setItem(PROBE, new Array(RESERVE + 1).join('x')); localStorage.removeItem(PROBE);
    } catch (e) {
      try { localStorage.removeItem(PROBE); } catch (e2) { /* 무시 */ }
      // 원래대로: 먼저 모두 지워 자리를 비운 뒤, 원래 있던 값만 다시 쓴다(원래 값은 원래 들어가 있었으므로 들어간다)
      Object.keys(snap).forEach(function (k) { try { localStorage.removeItem(k); } catch (e3) { /* 무시 */ } });
      Object.keys(snap).forEach(function (k) { if (snap[k] != null) { try { localStorage.setItem(k, snap[k]); } catch (e4) { /* 무시 */ } } });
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
