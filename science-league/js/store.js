/* 저장소: 진행 상태 · 설정 · 문제 은행 (localStorage) */
(function () {
  var SL = window.SL;
  var K = { state: 'sl.state.v1', config: 'sl.config.v1', bank: 'sl.bank.v1', sound: 'sl.sound.v1' };
  var store = { K: K };

  function read(key) {
    try { var s = localStorage.getItem(key); return s ? JSON.parse(s) : null; }
    catch (e) { return null; }
  }
  /* 저장. 실패(용량 초과 등)하면 {ok:false, error} 를 돌려준다 — 조용히 넘어가지 않는다 */
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return { ok: true }; }
    catch (e) { return { ok: false, error: e }; }
  }

  /* ── 진행 상태 ── */
  store.loadState = function () {
    var s = read(K.state);
    return (s && s.v === 1 && Array.isArray(s.teams)) ? s : null;
  };
  store.saveState = function (s) {
    s.rev = (s.rev || 0) + 1;
    var r = write(K.state, s);
    if (!r.ok && SL.ui && SL.ui.toast) SL.ui.toast('저장 실패: 브라우저 저장 공간이 부족합니다');
    return r;
  };
  store.clearState = function () { localStorage.removeItem(K.state); };

  /* ── 설정 ── */
  store.defaultConfig = function () { return SL.clone(window.SL_CONFIG); };
  store.getConfig = function () {
    var d = store.defaultConfig();
    var c = read(K.config);
    if (!c) return d;
    // 저장된 값 위에 기본값의 빠진 항목만 채운다
    Object.keys(d).forEach(function (k) { if (c[k] === undefined) c[k] = d[k]; });
    Object.keys(d.missions).forEach(function (sid) {
      if (!Array.isArray(c.missions[sid])) c.missions[sid] = d.missions[sid];
    });
    c.games = d.games; // 규칙 설명은 config.js 가 기준
    return c;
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

  /* 문항 하나를 스키마에 맞게 다듬는다 */
  store.normQ = function (q, i) {
    q = q || {};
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
      points: isFinite(Number(q.points)) ? Number(q.points) : 100,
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

  store.bankIsCustom = function () { return !!localStorage.getItem(K.bank); };
  store.defaultBank = function () {
    var src = Array.isArray(window.SL_QUESTIONS) && window.SL_QUESTIONS.length ? window.SL_QUESTIONS : FALLBACK;
    return src.map(store.normQ);
  };
  store.usingFallback = function () {
    return !store.bankIsCustom() && !(Array.isArray(window.SL_QUESTIONS) && window.SL_QUESTIONS.length);
  };
  var cache = { raw: undefined, val: null }; // 같은 내용이면 다시 파싱하지 않는다(이미지가 들어가면 크다)
  store.getBank = function () {
    var raw = null;
    try { raw = localStorage.getItem(K.bank); } catch (e) { raw = null; }
    if (raw === cache.raw && cache.val) return cache.val;
    var b = null;
    try { b = raw ? JSON.parse(raw) : null; } catch (e) { b = null; }
    cache.raw = raw;
    cache.val = Array.isArray(b) ? b.map(store.normQ) : store.defaultBank();
    return cache.val;
  };
  store.saveBank = function (arr) { return write(K.bank, arr); };
  store.resetBank = function () { localStorage.removeItem(K.bank); };
  store.findQ = function (id) {
    var b = store.getBank();
    for (var i = 0; i < b.length; i++) if (b[i].id === id) return b[i];
    return null;
  };

  /* ── 소리 설정 ── */
  store.getMuted = function () { return localStorage.getItem(K.sound) === 'off'; };
  store.setMuted = function (m) { try { localStorage.setItem(K.sound, m ? 'off' : 'on'); } catch (e) { /* 무시 가능 */ } };

  SL.store = store;
})();
