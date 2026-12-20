/* 교사용 관리 화면. 게임 창과는 localStorage 로 연결된다(저장하면 게임 창이 storage 이벤트로 다시 그림). */
(function () {
  var SL = window.SL, h = SL.h, E = SL.engine, store = SL.store, story = window.SL_STORY;
  var main = document.getElementById('main'), editor = document.getElementById('editor');
  var tab = 'bank';
  var STAGE_NAMES = { s1: 'S1 숨의 숲', s2: 'S2 플라스크 군도', s3: 'S3 인과의 탑', s4: 'S4 판의 대지', duel: 'FINAL 맞대결' };
  var TYPE_NAMES = { mc: '객관식', ox: 'O/X', short: '단답', open: '공개 판정' };
  var filter = { stage: '', cat: '', text: '' };
  var importErrors = null; // {head, lines[]} — 가져오기에서 거부된 이유
  var rendering = false;   // 화면을 다시 그리는 중(이때 지워지는 입력 칸의 blur 는 "확정"이 아니다)
  var composing = false;   // 한글 조합 중
  var pendingSync = false; // 조합이 끝나면 다시 그릴 것이 있음
  var pairDraft = null;    // 대진 변경 드롭다운에서 고르던 값 {base, ids} — 다시 그려도 지워지지 않게
  var classImport = null;  // 반 기록 가져오기에서 거부된 이유 {head, lines[]}

  /* ── 반: 이 화면이 어느 반을 편집하는지 ──
   * 고르는 순서: 주소의 ?c=(게임 창 교사 메뉴에서 열면 그 반) → 이 창에서 마지막으로 고른 반 → 지금 열려 있는 게임 창의 반 → 이 컴퓨터에서 마지막으로 고른 반 */
  var ADMIN_SS = 'sl.admin.class', FRESH = 4000;
  function gameLock() {
    try { var l = JSON.parse(localStorage.getItem(store.LOCK) || 'null'); return l && typeof l.t === 'number' && Date.now() - l.t < FRESH ? l : null; } catch (e) { return null; }
  }
  (function () {
    var ids = store.CLASS_IDS, want = null, m = /[?&]c=([^&#]+)/.exec(location.search);
    if (m) { try { want = decodeURIComponent(m[1]); } catch (e) { want = null; } }
    if (ids.indexOf(want) < 0) { try { want = sessionStorage.getItem(ADMIN_SS); } catch (e) { want = null; } }
    if (ids.indexOf(want) < 0) { var l = gameLock(); want = l && l.cls; }
    if (ids.indexOf(want) < 0) want = store.getLast() || ids[0];
    store.useClass(want);
    try { sessionStorage.setItem(ADMIN_SS, store.cls.id); } catch (e) { /* 무시 */ }
  })();
  function setClass(cid) {
    store.useClass(cid);
    try { sessionStorage.setItem(ADMIN_SS, cid); } catch (e) { /* 무시 */ }
    try { if (location.search) history.replaceState(null, '', location.pathname); } catch (e) { /* 주소는 그대로 둔다 */ }
    filter = { stage: '', cat: '', text: '' }; importErrors = null; pairDraft = null; SL.state = null;
    render();
    msg('「' + store.cls.name + '」 편집으로 바꿨습니다');
  }
  /* 맨 위 반 띠: 편집 중인 반(크게) · 과목 · 은행을 같이 쓰는 반 · 게임 창의 반 */
  function renderClassBar() {
    var bar = document.getElementById('classbar'), c = store.cls;
    bar.innerHTML = ''; bar.style.setProperty('--cc', c.color);
    var sel = h('select', { 'aria-label': '편집할 반', 'data-act': 'class-select' }, store.classes().map(function (x) { return h('option', { value: x.id, selected: x.id === c.id }, x.name); }));
    sel.addEventListener('change', function () { setClass(sel.value); });
    var users = store.bankUsers(c.subject);
    bar.appendChild(h('span.cb-l', '편집 중인 반'));
    bar.appendChild(sel);
    bar.appendChild(h('span.cb-info', store.SUBJECTS[c.subject] + ' · 문제 은행: ' + (users.length > 1 ? users.join(' · ') + ' 공용' : '이 반 전용')));
    bar.appendChild(h('span.cb-game', { 'data-game-class': '' }));
    if (!document.getElementById('gamewarn')) bar.parentNode.appendChild(h('div#gamewarn', { role: 'alert' }));
    lastGame = null; updateGameStatus();
  }
  /* 게임 창이 어느 반인지: 게임 창이 1.5초마다 적는 잠금 키(sl.lock.v1)의 cls 를 본다. 바뀐 때만 다시 그린다 */
  var lastGame = null;
  function updateGameStatus() {
    var l = gameLock(), g = l && store.classOf(l.cls), c = store.cls;
    var key = (g ? g.id + '|' + g.name : '-') + '|' + c.id;
    if (key === lastGame) return;
    lastGame = key;
    var tag = document.querySelector('[data-game-class]'), warn = document.getElementById('gamewarn');
    if (tag) tag.textContent = g ? '게임 창: 「' + g.name + '」' : '게임 창: 열려 있지 않음';
    if (!warn) return;
    warn.innerHTML = '';
    warn.hidden = !(g && g.id !== c.id);
    if (warn.hidden) return;
    warn.appendChild(h('span', '⚠ 게임 창은 「' + g.name + '」인데, 이 화면은 「' + c.name + '」을(를) 편집 중입니다. 여기서 바꾸는 점수·진행·설정은 지금 게임 화면에 나타나지 않습니다.'));
    warn.appendChild(B('「' + SL.esc(g.name) + '」 편집으로 바꾸기', function () { setClass(g.id); }, 'pri sm', { 'data-act': 'class-follow' }));
  }
  setInterval(updateGameStatus, 2000);
  function copyNote() {
    return h('div.copy-note', { 'data-copy-note': '' }, 'data/questions-research.js 를 찾지 못해 과제연구 은행이 역학과 에너지 기본 문제(data/questions.js) 복사본으로 열렸어요. 게임 폴더의 data 폴더에 questions-research.js 를 넣으면 과제연구 전용 기본 문제가 됩니다.');
  }
  /* 기본 문제가 어디서 왔는지(과목마다) */
  function srcLabel(sub) {
    var src = store.defaultSource(sub);
    return src === 'research' ? '과제연구 기본 문제 (data/questions-research.js)' : src === 'mech-copy' ? '역학과 에너지 기본 문제 복사본 (questions-research.js 없음)' :
      src === 'mech' ? '기본 문제 (data/questions.js)' : '더미 문제 (문제 파일 없음)';
  }
  /* 과제연구 수정본이 있는데 새 기본 문제 파일이 생겼을 때 한 번 알린다 */
  function researchNewNote() {
    if (!store.researchNewPending()) return null;
    var info = store.bankInfo('research');
    return h('div.rnew-note', { 'data-rnew': '' },
      h('b', '과제연구 새 기본 문제가 있습니다'), ' — 지금 과제연구 반은 이 브라우저에 저장된 수정본(' + info.count + '문제)을 씁니다. ',
      B('새 기본 문제로 바꾸기', function () {
        if (!confirm('과제연구 은행을 새 기본 문제(data/questions-research.js, ' + store.defaultBank('research').length + '문제)로 바꿀까요?\n\n지금 수정본 ' + info.count + '문제는 「바꾸기 전 문제」 백업으로 남깁니다([데이터 · 초기화] 탭에서 되살릴 수 있음).')) return;
        var r = store.useResearchDefault();
        if (!r.ok) return msg(r.why, true);
        msg('과제연구 은행을 새 기본 문제로 바꿨습니다'); render();
      }, 'pri sm', { 'data-act': 'rnew-use' }), ' ',
      B('지금 수정본 그대로 두기', function () { store.dismissResearchNew(); msg('수정본을 그대로 씁니다'); render(); }, 'sm', { 'data-act': 'rnew-keep' }));
  }
  function bankLabel() { return '「' + store.SUBJECTS[store.cls.subject] + '」 문제 은행'; }

  /* ── 공통 ── */
  var msgTimer = null;
  function msg(text, err) {
    var m = document.getElementById('msg');
    m.textContent = text; m.className = 'show' + (err ? ' err' : '');
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { m.className = ''; }, err ? 6000 : 2200);
  }
  function B(label, fn, cls, attrs) {
    var b = h('button.b', { type: 'button', class: cls || '', html: label });
    if (attrs) Object.keys(attrs).forEach(function (k) { b.setAttribute(k, attrs[k]); });
    b.addEventListener('click', fn);
    return b;
  }
  /* 화면을 그릴 때의 진행 위치. 버튼·입력 칸이 만들어진 뒤 게임이 다른 단계로 넘어갔는지 가려낸다 */
  function sigOf(S) {
    if (!S) return '';
    var c = S.cur, m = c && c.mini, f = S.final;
    return [S.screen, c ? c.stageId : '', c ? c.mIdx : '', m ? m.type : '', m && m.applied ? 'applied' : '', f && f.cur || ''].join('|');
  }
  /* 진행 상태를 최신으로 읽어 고치고 저장한다(게임 창이 바로 반영).
   * sig 를 주면: 그 버튼이 그려진 때와 지금 게임의 진행 위치가 다르면 아무것도 바꾸지 않고 다시 그린다 */
  function mutate(fn, sig) {
    SL.state = store.loadState();
    if (!SL.state || !SL.state.teams.length) { msg('진행 중인 게임이 없습니다. 게임 화면에서 탐험대를 먼저 결성하세요.', true); render(); return false; }
    if (sig != null && sigOf(SL.state) !== sig) {
      msg('게임 화면이 그 사이에 다른 단계로 넘어가서 적용하지 않았습니다. 최신 상태로 다시 그렸으니 확인하고 다시 해 주세요.', true);
      render(); return false;
    }
    var out = fn(SL.state);
    var r = store.saveState(SL.state);
    if (!r.ok) { msg('저장 실패: 브라우저 저장 공간이 부족합니다.', true); render(); return false; }
    render();
    return out === undefined ? true : out;
  }
  function saveBank(bank) {
    var r = store.saveBank(bank);
    if (!r.ok) {
      msg(r.reserve ? '저장하지 못했습니다 — 이대로 저장하면 게임 진행을 저장할 공간(약 300KB)이 남지 않습니다. 그림이 큰 문제를 줄이거나 지운 뒤 다시 저장하세요.' :
        '저장하지 못했습니다 — 브라우저 저장 공간(약 5MB)을 넘었습니다. 이미지를 줄이거나 지운 뒤 다시 저장하세요.', true);
      return false;
    }
    return true;
  }
  /* 숫자 칸 읽기: 빈칸·글자·범위 밖이면 null (알림은 여기서 띄운다. 부른 쪽은 저장하지 않고 다시 그려 원래 값으로 되돌린다) */
  function numVal(input, label, opts) {
    opts = opts || {};
    var txt = String(input.value).trim(), v = Number(txt), min = opts.min == null ? 0 : opts.min;
    if (txt === '' || !isFinite(v) || v < min || (opts.max != null && v > opts.max)) {
      msg(label + ': ' + min + (opts.max != null ? '~' + opts.max : ' 이상') + '의 숫자를 넣어 주세요. 저장하지 않고 원래 값으로 되돌렸습니다.', true);
      return null;
    }
    return opts.int ? Math.round(v) : v;
  }
  /* 입력 칸 확정(change 또는 포커스가 떠날 때). 값이 그대로면 아무것도 하지 않는다 */
  function bindCommit(input, fn) {
    input._orig = input.value;
    function go() {
      // 다시 그리느라 칸이 지워질 때 브라우저가 내는 blur 는 무시한다(치다 만 값이 저장되지 않게). 한글 조합 중에도 확정하지 않는다
      if (rendering || composing) return;
      if (input.value === input._orig) return;
      input._orig = input.value; fn();
    }
    input.addEventListener('change', go);
    input.addEventListener('blur', go);
  }
  function getBank() { return SL.clone(store.getBank()); }
  function download(name, text, type) {
    var a = h('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'application/json' })), download: name });
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ── 탭 ── */
  Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) {
    b.addEventListener('click', function () { tab = b.getAttribute('data-tab'); render(); });
  });
  function render() {
    Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-tab') === tab ? 'true' : 'false');
    });
    var y = window.scrollY;
    rendering = true;
    try {
      renderClassBar();
      main.innerHTML = '';
      // 손상된 저장 데이터를 버리고 열었다면 알린다(확인을 누를 때까지 남는다)
      store.getBank(); store.getConfig(); if (tab !== 'live') store.loadState();
      store.notices().forEach(function (n) { main.appendChild(h('div.notice', { 'data-notice': n.key }, store.noticeText(n))); });
      if (store.notices().length) main.appendChild(h('div.bar', B('알림 확인 (지우기)', function () { store.clearNotices(); render(); }, 'sm', { 'data-act': 'notice-ok' })));
      var rn = researchNewNote(); if (rn) main.appendChild(rn);
      ({ bank: renderBank, config: renderConfig, live: renderLive, data: renderData, classes: renderClasses })[tab]();
    } finally { rendering = false; }
    window.scrollTo(0, y);
  }

  /* ════════ 문제 은행 ════════ */
  function renderBank() {
    var bank = store.getBank();
    var cats = [];
    bank.forEach(function (q) { if (q.category && cats.indexOf(q.category) < 0) cats.push(q.category); });
    var stats = h('div.stats');
    Object.keys(STAGE_NAMES).forEach(function (s) {
      var all = bank.filter(function (q) { return q.stage === s; });
      stats.appendChild(h('span', STAGE_NAMES[s] + ' — 켜짐 ' + all.filter(function (q) { return q.enabled; }).length + ' / 전체 ' + all.length));
    });
    var research = store.cls.subject === 'research', users = store.bankUsers(store.cls.subject);
    main.appendChild(h('h2', bankLabel() + ' ', h('span.tag' + (store.bankIsCustom() ? '.cus' : ''), store.bankIsCustom() ? '이 브라우저에 저장된 수정본 사용 중' : srcLabel(store.cls.subject))));
    main.appendChild(h('p.help', { 'data-bank-users': '' }, '이 은행을 쓰는 반: ' + users.join(', ') + (users.length > 1 ? ' — 여기서 고치면 이 반들에 모두 적용됩니다.' : '.') + ' 고친 내용은 이 브라우저에만 저장됩니다. 다른 PC로 옮기려면 [반 관리 · 옮기기] 탭을 쓰세요.'));
    if (research && !store.bankIsCustom() && store.defaultSource('research') === 'mech-copy') main.appendChild(copyNote());
    main.appendChild(stats);
    // 다른 과목 은행의 S1 TMI 문항을 그대로 가져오기(선생님 TMI 는 두 과목이 같을 때가 많다)
    var other = research ? 'mech' : 'research';
    main.appendChild(h('div.bar.tmi-copy', B(store.SUBJECTS[other] === '과학과제연구' ? '과제연구 TMI 그대로 가져오기' : store.SUBJECTS[other] + ' TMI 그대로 가져오기', function () {
      var n = store.bankOf(other).filter(function (q) { return q.stage === 's1' && q.category === 'TMI'; }).length;
      if (!n) return msg(store.SUBJECTS[other] + ' 은행에 S1 TMI 문항이 없습니다', true);
      if (!confirm('「' + store.SUBJECTS[other] + '」 은행의 S1 TMI 문항 ' + n + '개로 ' + bankLabel() + '의 S1 TMI 문항을 모두 바꿀까요?\n\n다른 문항은 그대로입니다. 지금 은행은 「바꾸기 전 문제」 백업으로 남깁니다([데이터 · 초기화] 탭에서 되살릴 수 있음).')) return;
      var r = store.copyTmiFrom(other);
      if (!r.ok) return msg(r.why || '저장하지 못했습니다 — 저장 공간이 부족합니다', true);
      msg('TMI 문항 ' + r.count + '개를 가져왔습니다'); render();
    }, 'sm', { 'data-act': 'tmi-copy' }), h('span.help', ' S1 TMI 문항만 바꿉니다')));

    var stageSel = h('select', { 'aria-label': '스테이지 필터' }, h('option', { value: '' }, '모든 스테이지'),
      Object.keys(STAGE_NAMES).map(function (s) { return h('option', { value: s, selected: filter.stage === s }, STAGE_NAMES[s]); }));
    var catSel = h('select', { 'aria-label': '카테고리 필터' }, h('option', { value: '' }, '모든 카테고리'),
      cats.map(function (c) { return h('option', { value: c, selected: filter.cat === c }, c); }));
    var search = h('input', { type: 'search', placeholder: '문제·정답 검색', value: filter.text, 'aria-label': '검색', 'data-k': 'search' });
    stageSel.addEventListener('change', function () { filter.stage = stageSel.value; render(); });
    catSel.addEventListener('change', function () { filter.cat = catSel.value; render(); });
    search.addEventListener('change', function () { filter.text = search.value.trim(); render(); });
    main.appendChild(h('div.bar', { style: 'margin-top:14px' }, stageSel, catSel, search, h('span.grow'),
      B('+ 새 문제', function () { openEditor(null); }, 'pri', { 'data-act': 'q-new' })));

    var rows = bank.filter(function (q) {
      if (filter.stage && q.stage !== filter.stage) return false;
      if (filter.cat && q.category !== filter.cat) return false;
      if (filter.text && (q.text + ' ' + q.answer + ' ' + q.id).toLowerCase().indexOf(filter.text.toLowerCase()) < 0) return false;
      return true;
    });
    var table = h('table', h('thead', h('tr', ['켜기', '스테이지', '카테고리', '유형', '문제', '정답', '시간', '배점', ''].map(function (t) { return h('th', t); }))));
    var tb = h('tbody');
    rows.forEach(function (q) {
      var chk = h('input', { type: 'checkbox', checked: q.enabled, 'aria-label': q.id + ' 켜기' });
      chk.addEventListener('change', function () {
        var b = getBank(), t = find(b, q.id);
        t.enabled = chk.checked;
        if (saveBank(b)) render();
      });
      var ans = q.type === 'mc' ? (q.answer + 1) + '. ' + (q.choices[q.answer] || '') : q.answer;
      tb.appendChild(h('tr', { class: q.enabled ? '' : 'off', 'data-id': q.id },
        h('td', chk), h('td', h('span.tag', STAGE_NAMES[q.stage].split(' ')[0])), h('td', q.category), h('td', TYPE_NAMES[q.type]),
        h('td.txt', q.text, ' ', q.image ? h('span.tag.img', '그림') : null, q.penalty > 0 ? h('span.tag.pen', '위험 −' + q.penalty) : null,
          q.note ? h('div', { style: 'color:#8a86c0;font-size:14px' }, '메모: ' + q.note) : null),
        h('td.txt', { style: 'max-width:220px' }, ans),
        h('td.num', q.time + '초'), h('td.num', String(q.points)),
        h('td.num', B('수정', function () { openEditor(q.id); }, 'sm', { 'data-act': 'q-edit' }), ' ',
          B('복제', function () {
            var b = getBank(), src = find(b, q.id), copy = SL.clone(src);
            copy.id = newId(b, src.stage);
            b.splice(b.indexOf(src) + 1, 0, copy);
            if (saveBank(b)) { msg('복제했습니다'); render(); }
          }, 'sm'), ' ',
          B('삭제', function () {
            if (!confirm('이 문제를 삭제할까요?\n\n' + q.text)) return;
            var b = getBank().filter(function (x) { return x.id !== q.id; });
            if (saveBank(b)) { msg('삭제했습니다'); render(); }
          }, 'sm danger', { 'data-act': 'q-del' }))));
    });
    table.appendChild(tb);
    main.appendChild(table);
    if (!rows.length) main.appendChild(h('p.help', '조건에 맞는 문제가 없습니다.'));
  }
  function find(bank, id) { for (var i = 0; i < bank.length; i++) if (bank[i].id === id) return bank[i]; return null; }
  function newId(bank, stage) {
    var n = bank.length + 1, id;
    do { id = stage + '-u' + String(n++).padStart(3, '0'); } while (find(bank, id));
    return id;
  }

  /* 문제 편집 */
  function openEditor(id) {
    var bank = getBank();
    var q = id ? SL.clone(find(bank, id)) : store.normQ({ id: '', stage: filter.stage || 's1', type: 'mc', choices: ['', '', '', ''], answer: 0, time: 30, points: 100, category: filter.cat || '' });
    if (!q) return;
    var isNew = !id;
    function field(label, el) { return h('div.f', h('label', label), el); }
    function paint() {
      editor.innerHTML = '';
      var stage = h('select', Object.keys(STAGE_NAMES).map(function (s) { return h('option', { value: s, selected: q.stage === s }, STAGE_NAMES[s]); }));
      var type = h('select', Object.keys(TYPE_NAMES).map(function (t) { return h('option', { value: t, selected: q.type === t }, TYPE_NAMES[t]); }));
      var cat = h('input', { type: 'text', value: q.category, list: 'cats', 'data-f': 'category' });
      var cats = h('datalist#cats');
      store.getBank().forEach(function (x) { if (x.category && !cats.querySelector('[value="' + x.category.replace(/"/g, '') + '"]')) cats.appendChild(h('option', { value: x.category })); });
      var text = h('textarea', { 'data-f': 'text' }); text.value = q.text;
      var expl = h('textarea', { 'data-f': 'explanation', style: 'min-height:60px' }); expl.value = q.explanation;
      var note = h('input', { type: 'text', value: q.note, style: 'width:100%', 'data-f': 'note' });
      var time = h('input', { type: 'number', min: '5', max: '600', value: q.time, 'data-f': 'time' });
      var points = h('input', { type: 'number', min: '0', step: '10', value: q.points, 'data-f': 'points' });
      var penalty = h('input', { type: 'number', min: '0', step: '10', value: q.penalty, 'data-f': 'penalty' });
      var enabled = h('input', { type: 'checkbox', checked: q.enabled });
      stage.addEventListener('change', function () { q.stage = stage.value; });
      type.addEventListener('change', function () {
        sync(); q.type = type.value;
        if (q.type === 'mc') { if (q.choices.length < 2) q.choices = ['', '', '', '']; q.answer = 0; }
        else if (q.type === 'ox') q.answer = 'O'; else q.answer = typeof q.answer === 'string' && q.answer !== 'O' && q.answer !== 'X' ? q.answer : '';
        paint();
      });
      function rawNum(el) { var t = String(el.value).trim(); return t === '' ? NaN : Number(t); } // 빈칸은 0 이 아니라 "값 없음"
      function sync() {
        q.category = cat.value.trim(); q.text = text.value; q.explanation = expl.value; q.note = note.value;
        q.time = rawNum(time); q.points = rawNum(points); q.penalty = rawNum(penalty); q.enabled = enabled.checked;
        var ans = editor.querySelector('[data-f="answer"]');
        if (ans) q.answer = ans.value;
        Array.prototype.forEach.call(editor.querySelectorAll('[data-choice]'), function (el) { q.choices[Number(el.getAttribute('data-choice'))] = el.value; });
      }

      // 정답 입력(유형별)
      var ansBox;
      if (q.type === 'mc') {
        ansBox = h('div');
        q.choices.forEach(function (c, i) {
          var radio = h('input', { type: 'radio', name: 'ans', checked: q.answer === i, 'aria-label': (i + 1) + '번이 정답' });
          radio.addEventListener('change', function () { q.answer = i; });
          ansBox.appendChild(h('div.choice-row', radio, h('span', (i + 1) + '.'), h('input', { type: 'text', value: c, 'data-choice': i, placeholder: '보기 ' + (i + 1) }),
            q.choices.length > 2 ? B('✕', function () { sync(); q.choices.splice(i, 1); if (q.answer >= q.choices.length) q.answer = 0; else if (q.answer > i) q.answer--; paint(); }, 'sm', { 'aria-label': '보기 삭제' }) : null));
        });
        if (q.choices.length < 6) ansBox.appendChild(B('+ 보기 추가', function () { sync(); q.choices.push(''); paint(); }, 'sm'));
        ansBox = field('보기 (정답에 동그라미 표시) — 힌트 렌즈는 보기가 4개 이상일 때만 쓸 수 있습니다', ansBox);
      } else if (q.type === 'ox') {
        ansBox = h('div.inline');
        ['O', 'X'].forEach(function (v) {
          var radio = h('input', { type: 'radio', name: 'ans', checked: q.answer === v });
          radio.addEventListener('change', function () { q.answer = v; });
          ansBox.appendChild(h('label', radio, ' ' + v));
        });
        ansBox = field('정답', ansBox);
      } else {
        ansBox = field(q.type === 'open' ? '정답 (비워 두면 "선생님이 직접 공개!"로 표시)' : '정답', h('input', { type: 'text', value: q.answer, style: 'width:100%', 'data-f': 'answer' }));
      }

      // 이미지
      var preview = h('div.preview');
      var node = SL.qImage(q.image);
      if (node) preview.appendChild(node); else preview.textContent = '그림 없음';
      var file = h('input', { type: 'file', accept: 'image/*', style: 'display:none', 'data-f': 'image-file' });
      file.addEventListener('change', function () {
        if (!file.files[0]) return;
        sync();
        shrinkImage(file.files[0], function (err, dataUrl) {
          if (err) return msg('이미지를 읽지 못했습니다: ' + err, true);
          q.image = dataUrl; paint();
          msg('이미지를 넣었습니다 (' + Math.round(dataUrl.length / 1024) + 'KB)');
        });
      });
      var imgText = h('input', { type: 'text', placeholder: '또는 상대경로(예: assets/q/1.png) · <svg…> 직접 입력', style: 'width:100%', value: /^data:/.test(q.image) ? '' : q.image });
      imgText.addEventListener('change', function () { sync(); q.image = imgText.value.trim(); paint(); });
      var imgBox = h('div.imgbox', preview, h('div', { style: 'flex:1' },
        h('div.bar', h('label.b', '이미지 파일 고르기', file), q.image ? B('그림 지우기', function () { sync(); q.image = ''; paint(); }, 'danger') : null),
        imgText, h('p.help', '파일은 긴 변 900px 이하 JPEG로 줄여서 저장합니다. 긴 변이 64px 보다 작은 그림, 크기를 알 수 없는 SVG 는 받지 않습니다.')));

      editor.appendChild(h('div.ed',
        h('h2', isNew ? '새 문제' : '문제 수정 — ' + q.id),
        h('div.inline', field('스테이지', stage), field('유형', type), field('카테고리', h('span', cat, cats))),
        field('문제', text), ansBox, field('그림', imgBox), field('해설 (정답 공개 때 함께 표시)', expl),
        h('div.inline', field('제한 시간(초)', time), field('배점', points), field('오답 감점 (0보다 크면 "위험 문제")', penalty), field('사용', h('label', enabled, ' 켜기'))),
        field('교사 메모 (학생 화면에 나오지 않음)', note),
        h('div.foot', B('취소', function () { editor.close(); }), B('저장', function () {
          sync();
          if (!q.text.trim()) return msg('문제 문장을 입력하세요.', true);
          var removed = 0;
          if (q.type === 'mc') {
            // 빈 보기는 저장하지 않는다(가져오기 검사와 같은 기준). 정답 번호는 남은 보기에 맞춰 다시 매긴다
            if (!String(q.choices[q.answer] == null ? '' : q.choices[q.answer]).trim()) return msg('정답으로 표시한 보기가 비어 있습니다. 정답 보기에 내용을 넣거나 다른 보기를 정답으로 골라 주세요.', true);
            var kept = [], ans = 0;
            q.choices.forEach(function (c, i) { if (String(c).trim() === '') { removed++; return; } if (i === q.answer) ans = kept.length; kept.push(String(c).trim()); });
            if (kept.length < 2) return msg('보기를 2개 이상 입력하세요.', true);
            q.choices = kept; q.answer = ans;
          } else if (q.type === 'short') {
            if (!String(q.answer == null ? '' : q.answer).trim()) return msg('단답 문제는 정답을 입력해야 합니다. (정답 없이 선생님이 직접 공개하려면 유형을 「공개 판정」으로 바꾸세요.)', true);
          }
          if (!(isFinite(q.time) && q.time >= 5 && q.time <= 600)) { if (removed) paint(); return msg('제한 시간은 5~600초 사이의 숫자로 넣어 주세요.', true); }
          if (!(isFinite(q.points) && q.points >= 0)) { if (removed) paint(); return msg('배점은 0 이상의 숫자로 넣어 주세요.', true); }
          if (!(isFinite(q.penalty) && q.penalty >= 0)) { if (removed) paint(); return msg('오답 감점은 0 이상의 숫자로 넣어 주세요(없으면 0).', true); }
          var b = getBank(), norm;
          if (isNew) q.id = newId(b, q.stage);
          norm = store.normQ(q);
          // 가져오기와 같은 검사: 여기서 저장한 문항은 내보냈다가 그대로 다시 가져올 수 있어야 한다
          var bad = store.checkQ(norm);
          if (bad.length) { if (isNew) q.id = ''; if (removed) paint(); return msg('저장하지 않았습니다 — ' + bad[0], true); }
          if (isNew) b.push(norm);
          else { var i = b.indexOf(find(b, q.id)); if (i < 0) b.push(norm); else b[i] = norm; }
          if (!saveBank(b)) { if (isNew) q.id = ''; return; } // 실패하면 창을 닫지 않는다
          editor.close(); msg(removed ? '저장했습니다 (빈 보기 ' + removed + '개는 뺐습니다)' : '저장했습니다'); render();
        }, 'pri', { 'data-act': 'q-save' }))));
    }
    paint();
    if (!editor.open) editor.showModal();
  }
  /* 이미지 줄이기: 긴 변 900px 이하 JPEG dataURL.
   * SVG 는 width/height 가 없으면 viewBox 로 크기를 정하고(벡터라 긴 변 900px 로 그린다), 크기를 알 수 없거나 0 이면 거부한다.
   * 결과의 긴 변이 MIN_SIDE 보다 작으면 "넣었습니다"라고 하지 않고 거부한다. */
  var MIN_SIDE = 64, MAX_SIDE = 900;
  function shrinkImage(file, cb) {
    var isSvg = /svg/i.test(file.type || '') || /\.svg$/i.test(file.name || '');
    var fr = new FileReader();
    fr.onerror = function () { cb('파일을 열 수 없습니다'); };
    function draw(src, w, h) {
      var img = new Image();
      img.onerror = function () { cb('이미지 형식이 아닙니다'); };
      img.onload = function () {
        var sw = w || img.naturalWidth || img.width, sh = h || img.naturalHeight || img.height;
        if (!(sw > 0 && sh > 0)) return cb('그림의 크기가 0 입니다');
        if (Math.max(sw, sh) < MIN_SIDE) return cb('그림이 너무 작습니다 (' + Math.round(sw) + '×' + Math.round(sh) + 'px). 긴 변이 ' + MIN_SIDE + 'px 이상이어야 합니다');
        var k = Math.min(1, MAX_SIDE / Math.max(sw, sh));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k));
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); // 투명 배경은 흰색으로
        ctx.drawImage(img, 0, 0, c.width, c.height);
        cb(null, c.toDataURL('image/jpeg', 0.82));
      };
      img.src = src;
    }
    fr.onload = function () {
      if (!isSvg) return draw(fr.result);
      var doc = new DOMParser().parseFromString(String(fr.result), 'image/svg+xml'), svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return cb('SVG 파일을 읽을 수 없습니다');
      function px(v) { return /^\s*[\d.]+\s*(px)?\s*$/.test(v || '') ? parseFloat(v) : NaN; }
      var w = px(svg.getAttribute('width')), hh = px(svg.getAttribute('height'));
      var vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      if (!(w > 0 && hh > 0)) {
        if (svg.hasAttribute('width') && svg.hasAttribute('height') && (w === 0 || hh === 0)) return cb('SVG 의 크기가 0 입니다');
        if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) { w = vb[2]; hh = vb[3]; }
        else return cb('SVG 에 크기 정보(width/height 또는 viewBox)가 없어 받을 수 없습니다');
      }
      var k = MAX_SIDE / Math.max(w, hh); // 벡터 그림은 긴 변 900px 로 맞춰 그린다
      svg.setAttribute('width', String(Math.round(w * k))); svg.setAttribute('height', String(Math.round(hh * k)));
      if (!(vb.length === 4 && vb[2] > 0 && vb[3] > 0)) svg.setAttribute('viewBox', '0 0 ' + w + ' ' + hh);
      draw('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg)), Math.round(w * k), Math.round(hh * k));
    };
    if (isSvg) fr.readAsText(file); else fr.readAsDataURL(file);
  }

  /* ════════ 게임 설정 ════════ */
  function renderConfig() {
    var C = store.getConfig(), bank = store.getBank();
    function save() { var r = store.saveConfig(C); if (!r.ok) msg('저장 실패', true); else msg('저장했습니다'); }
    function numInput(val, on, attrs, label) {
      var i = h('input', Object.assign({ type: 'number', value: val }, attrs || {}));
      if (attrs && (attrs['data-cfg'] || attrs['data-count'])) i.setAttribute('data-k', 'cfg|' + (attrs['data-cfg'] || attrs['data-count']));
      bindCommit(i, function () {
        var v = numVal(i, label || '설정 값', { min: attrs && attrs.min != null ? Number(attrs.min) : 0, max: attrs && attrs.max != null ? Number(attrs.max) : null, int: true });
        if (v == null) return render();
        on(v); save(); render();
      });
      return i;
    }
    main.appendChild(h('h2', '게임 설정 — ' + store.cls.name));
    main.appendChild(h('p.help', '바꾸면 바로 저장됩니다. 미션 구성은 다음에 그 스테이지에 입장할 때, 능력 횟수는 다음 새 게임부터 적용됩니다(진행 중인 게임은 [진행 관리]에서 팀별로 조정).'));

    var rules = h('div.panel', h('h3', '규칙'));
    rules.appendChild(h('div.row', h('label.l', '팀당 능력 사용 횟수'), numInput(C.abilityUses, function (v) { C.abilityUses = v; }, { min: 0, max: 9, 'data-cfg': 'abilityUses' }, '능력 사용 횟수')));
    var mp = h('div.row', h('label.l', '미니게임 순위별 조각'));
    C.miniPoints.forEach(function (p, i) {
      mp.appendChild(h('label', (i + 1) + '위 ', numInput(p, function (v) { C.miniPoints[i] = v; }, { min: 0, step: 10, 'data-cfg': 'mini' + i }, '미니게임 ' + (i + 1) + '위 조각')));
    });
    rules.appendChild(mp);
    rules.appendChild(h('div.row', h('label.l', 'FINAL 입장 때 남은 아이템 1개 →'), numInput(C.finalItemPoints, function (v) { C.finalItemPoints = v; }, { min: 0, max: 500, step: 10, 'data-cfg': 'finalItemPoints' }, '아이템 환산 조각'), h('span', '조각 (0이면 바꾸지 않음)')));
    var wn = h('select', { 'aria-label': '토너먼트 경기 방식' }, [1, 2, 3].map(function (n) { return h('option', { value: n, selected: C.winsNeeded === n }, (n * 2 - 1) + '판 ' + n + '선승'); }));
    wn.addEventListener('change', function () { C.winsNeeded = Number(wn.value); save(); });
    rules.appendChild(h('div.row', h('label.l', '토너먼트 한 경기'), wn));
    var dk = h('div.row', h('label.l', '맞대결 종목'));
    Object.keys(E.KIND_NAMES).forEach(function (k) {
      var c = h('input', { type: 'checkbox', checked: !!C.duelKinds[k] });
      c.addEventListener('change', function () { C.duelKinds[k] = c.checked; save(); });
      dk.appendChild(h('label', c, ' ' + E.KIND_NAMES[k]));
    });
    rules.appendChild(dk);
    var uv = h('input', { type: 'checkbox', checked: C.useVideo !== false, 'data-cfg': 'useVideo' });
    uv.addEventListener('change', function () { C.useVideo = uv.checked; save(); });
    rules.appendChild(h('div.row', h('label.l', '오프닝 · 엔딩 영상'), h('label', uv, ' 재생 ([새 게임] 직후 · [엔딩 보기] 직후. 영상 파일이 없으면 저절로 건너뜁니다)')));
    main.appendChild(rules);
    if (SL.shop) main.appendChild(SL.shop.adminPanel(C, save, numInput)); // [shop hook]

    ['s1', 's2', 's3', 's4'].forEach(function (sid) {
      var p = h('div.panel', h('h3', STAGE_NAMES[sid] + ' — 미션'));
      C.missions[sid].forEach(function (m) {
        var on = h('input', { type: 'checkbox', checked: m.on, 'data-mission': m.id });
        on.addEventListener('change', function () { m.on = on.checked; save(); });
        var row = h('div.row', h('label', { style: 'min-width:260px' }, on, ' ' + m.name));
        if (m.type === 'quiz') {
          var avail = bank.filter(function (q) { return q.enabled && q.stage === sid; }).length;
          row.appendChild(h('label', '문항 수 ', numInput(m.count, function (v) { m.count = v; }, { min: 0, max: 50, 'data-count': m.id }, m.name + ' 문항 수')));
          row.appendChild(h('span.tag' + (avail < m.count ? '.pen' : ''), '켜진 문제 ' + avail + '개' + (avail < m.count ? ' — 부족' : '')));
        } else if (C.games[m.type].modes) {
          // 진행 방식이 둘인 게임: 화면에서(디지털) / 교실에서 실물로
          var md = h('select', { 'data-mode': m.id, 'aria-label': m.name + ' 진행 방식' },
            h('option', { value: 'digital', selected: m.mode !== 'real' }, '디지털 — 전자칠판에서 당겨서 발사'),
            h('option', { value: 'real', selected: m.mode === 'real' }, '실물 — 교실에서 하고 기록 입력'));
          md.addEventListener('change', function () {
            m.mode = md.value === 'real' ? 'real' : 'digital'; save();
            // 게임 창에 이 미션의 카드가 떠 있고 아직 기록이 없으면 이번 판에 바로 적용한다
            var st = store.loadState();
            if (st && st.teams.length) { SL.state = st; if (E.syncMiniMode()) store.saveState(st); }
            render();
          });
          row.appendChild(h('label', '진행 방식 ', md));
          var MODE_NAMES = { digital: '디지털', real: '실물' }, locked = null;
          SL.state = store.loadState();
          try { locked = SL.state && SL.state.teams.length ? E.miniModeLocked(m.id) : null; } catch (e) { locked = null; }
          if (locked) {
            // 이미 기록이 있는(또는 진행 중인) 판은 시작할 때의 방식 그대로: 헷갈리지 않게 나눠서 보여 준다
            row.appendChild(h('span.tag.pen', { 'data-mode-tag': m.id }, '이번 판: ' + MODE_NAMES[locked] + ' / 다음 판부터: ' + MODE_NAMES[m.mode === 'real' ? 'real' : 'digital']));
            row.appendChild(h('span', { style: 'color:#5a5690;font-size:14px' }, '지금 하는 판은 이미 시작되어 그 방식 그대로 진행합니다'));
          } else {
            row.appendChild(h('span.tag', { 'data-mode-tag': m.id }, m.mode === 'real' ? '교실 실물 게임' : '디지털 미니게임'));
            row.appendChild(h('span', { style: 'color:#5a5690;font-size:14px' }, '미션 카드가 떠 있으면 바로, 아니면 다음에 이 미션이 시작될 때부터 적용'));
          }
        } else row.appendChild(h('span.tag', C.games[m.type].digital ? '디지털 미니게임' : '교실 실물 게임'));
        p.appendChild(row);
      });
      main.appendChild(p);
    });
    main.appendChild(B('이 반 설정을 기본값으로 되돌리기', function () {
      if (!confirm('「' + store.cls.name + '」의 게임 설정을 기본값으로 되돌릴까요? 다른 반 설정은 그대로입니다.')) return;
      store.resetConfig(); msg('기본 설정으로 되돌렸습니다'); render();
    }, 'danger'));
  }

  /* ════════ 진행 관리 ════════ */
  var SCREEN_NAMES = { prologue: '프롤로그', setup: '탐험대 결성', map: '월드맵', intro: '스테이지 인트로', mission: '미션 진행 중', clear: '스테이지 클리어', shop: '조각 상점', bracket: '대진표', match: '맞대결', reveal: '우승 발표', ending: '엔딩', results: '최종 결과' }; // [shop hook] shop
  function renderLive() {
    var S = SL.state = store.loadState();
    main.appendChild(h('h2', '진행 관리 — ' + store.cls.name));
    if (!S || !S.teams.length) {
      main.appendChild(h('div.panel', '진행 중인 게임이 없습니다. 게임 화면에서 [새 게임] → 탐험대 결성까지 마치면 여기에 나타납니다.'));
      return;
    }
    var sid = S.cur ? S.cur.stageId : E.stageId(), m = E.mission(), sig = sigOf(S);
    main.appendChild(h('div.panel.where', '현재: ', h('b', story.stages[sid].no + ' ' + story.stages[sid].name), ' · ' + (SCREEN_NAMES[S.screen] || S.screen) + (m && S.screen === 'mission' ? ' — ' + store.missionName(m) : ''),
      h('p.help', '여기서 바꾸면 게임 창에 바로 반영됩니다. 미니게임을 하는 도중에 바꾸면 그 팀의 도전이 처음부터 다시 시작됩니다.')));

    // 팀
    main.appendChild(h('h3', '팀 · 점수 · 능력 · 아이템'));
    var grid = h('div.grid2');
    S.teams.forEach(function (t) {
      var c = E.charOf(t);
      var name = h('input', { type: 'text', value: t.name, maxlength: 8, placeholder: '학생 이름 대신 팀 이름', 'aria-label': '팀 이름', 'data-team-name': t.id, 'data-k': 'name|' + t.id });
      bindCommit(name, function () {
        var v = name.value.trim();
        if (!v) { msg('팀 이름은 비울 수 없습니다. 원래 이름으로 되돌렸습니다.', true); return render(); }
        mutate(function () { var x = E.team(t.id); if (x) x.name = v.slice(0, 8); });
      });
      var score = h('input', { type: 'number', value: t.score, min: 0, 'aria-label': '점수', 'data-team-score': t.id, 'data-k': 'score|' + t.id });
      bindCommit(score, function () {
        var v = numVal(score, t.name + ' 에너지 조각', { int: true });
        if (v == null) return render();
        mutate(function () { var x = E.team(t.id); if (!x) return; E.pushUndo('점수 수동 조정'); x.score = v; });
      });
      var p = h('div.panel.team', { style: '--c:' + c.color },
        h('div.row', name, h('span.tag', c.name + ' · ' + c.ability.name)),
        h('div.row', h('label.l', '에너지 조각'), score, [-50, -10, 10, 50].map(function (d) {
          return B(SL.signed(d), function () { mutate(function () { E.pushUndo('점수 수동 조정'); E.addScore(t.id, d); }); }, 'sm');
        })),
        h('div.row', h('label.l', '능력 남은 횟수'), h('b', String(t.abilityLeft)),
          B('−', function () { mutate(function () { var x = E.team(t.id); if (!x || x.abilityLeft <= 0) return; E.pushUndo('능력 횟수 조정'); x.abilityLeft--; }); }, 'sm'),
          B('+', function () { mutate(function () { var x = E.team(t.id); if (!x) return; E.pushUndo('능력 횟수 조정'); x.abilityLeft++; }); }, 'sm')));
      var items = h('div.row', h('label.l', '아이템'));
      E.ITEM_IDS.forEach(function (id) {
        var n = t.items.filter(function (x) { return x === id; }).length;
        items.appendChild(h('span', { style: 'white-space:nowrap' }, story.items[id].icon + ' ' + story.items[id].name + ' ' + n + ' ',
          B('−', function () { mutate(function () { var x = E.team(t.id); if (!x || x.items.indexOf(id) < 0) return; E.pushUndo('아이템 회수'); E.takeItem(t.id, id); }); }, 'sm', n ? {} : { disabled: '' }),
          B('+', function () { mutate(function () { if (!E.team(t.id)) return; E.pushUndo('아이템 지급'); E.giveItem(t.id, id); }); }, 'sm', { 'data-give': t.id + ':' + id })));
      });
      p.appendChild(items);
      grid.appendChild(p);
    });
    main.appendChild(grid);
    var last = S.undo[S.undo.length - 1];
    main.appendChild(h('div.bar', B('↩ 되돌리기' + (last ? ' — 「' + SL.esc(last.label) + '」 직전으로' : ''), function () {
      SL.state = store.loadState();
      var pv = SL.state && E.undoPreview();
      if (!pv) { msg('되돌릴 것이 없습니다.', true); return render(); }
      if (!confirm('「' + pv.label + '」 직전으로 돌아갑니다.\n\n' +
        (pv.full ? '게임 화면도 그 시점으로 돌아갑니다.' : '팀의 점수·능력·아이템만 그때 값으로 돌아갑니다(화면과 경기 결과는 그대로).') + '\n' +
        (pv.n ? '그 뒤에 한 기록·판정 ' + pv.n + '건은 사라집니다. (' + pv.lost.join(' · ') + ')' : '그 뒤에 달라진 기록은 없습니다.') +
        '\n\n되돌리기는 지금 하는 미션 안에서만 됩니다.')) return;
      var depth = SL.state.undo.length;
      mutate(function (S2) { if (S2.undo.length === depth) E.undo(); }, sig);
    }, '', last ? { 'data-act': 'undo' } : { disabled: '' }),
      h('span.help', last ? '지금 하는 미션 안에서 한 일만 되돌릴 수 있습니다.' : '되돌릴 것이 없습니다(미션이 바뀌면 목록이 비워집니다).')));

    // 스테이지
    main.appendChild(h('h3', '스테이지 이동 · 건너뛰기'));
    var st = h('div.panel');
    var jump = h('div.bar', h('span', '바로 이동:'));
    E.ORDER.forEach(function (id) {
      jump.appendChild(B(story.stages[id].no + ' ' + story.stages[id].name, function () {
        if (!confirm(story.stages[id].name + ' 앞(월드맵)으로 이동할까요?\n\n점수·능력·아이템은 그대로 둡니다.\n지금 하던 미션과 토너먼트 대진·경기 결과는 지워집니다.')) return;
        mutate(function () { E.jumpStage(id); });
      }, E.stageId() === id ? 'on' : '', { 'data-jump': id }));
    });
    st.appendChild(jump);
    st.appendChild(h('div.bar',
      B('⏭ 지금 미션 건너뛰기', function () { mutate(function () { E.skipMission(); }, sig); }, '', (S.screen === 'mission' || S.screen === 'intro') ? { 'data-act': 'skip' } : { disabled: '' }),
      B('🏁 이 스테이지 끝내기', function () { if (confirm('남은 미션을 건너뛰고 스테이지를 끝낼까요?')) mutate(function (S2) { if (S2.screen === 'mission' && S2.cur) E.clearStage(); }, sig); }, '', (S.screen === 'mission' && S.cur) ? { 'data-act': 'stage-end' } : { disabled: '' })));
    main.appendChild(st);

    // 미니게임 결과
    main.appendChild(h('h3', '미니게임 결과 직접 입력'));
    var mg = h('div.panel');
    if (S.screen === 'mission' && S.cur && S.cur.mini) {
      var mini = S.cur.mini, info = E.gameInfo(mini.type);
      mg.appendChild(h('p.help', info.name + ' — 단위: ' + info.unit + ' · ' + (info.better === 'low' ? '작을수록' : '클수록') + ' 높은 순위' + (mini.applied ? ' · 이미 점수에 반영됨' : '')));
      S.teams.forEach(function (t) {
        var r = mini.results[t.id] || {};
        var inp = h('input', { type: 'number', step: 'any', min: 0, value: r.v != null ? r.v : '', 'data-mini': t.id, 'aria-label': t.name + ' 기록', 'data-k': 'mini|' + sig + '|' + t.id, placeholder: r.none && r.v == null && !r.dq ? '무기록' : '' });
        inp.disabled = !!mini.applied;
        bindCommit(inp, function () {
          var v = numVal(inp, t.name + ' 기록');
          if (v == null) return render();
          mutate(function () { E.miniSet(t.id, v, false); }, sig);
        });
        var dq = h('input', { type: 'checkbox', checked: !!r.dq }); dq.disabled = !!mini.applied;
        dq.addEventListener('change', function () { mutate(function (S2) { var cur = S2.cur.mini.results[t.id] || {}; E.miniSet(t.id, cur.v != null ? cur.v : null, dq.checked); }, sig); });
        mg.appendChild(h('div.row', h('label.l', t.name), inp, h('label', dq, ' 실격'),
          r.none && r.v == null && !r.dq ? h('span.tag', { 'data-mini-none': t.id }, '무기록' + (r.note ? ' — ' + r.note : '')) : null,
          B('기록 지움', function () { mutate(function (S2) { delete S2.cur.mini.results[t.id]; }, sig); }, 'sm', (mini.applied || (r.v == null && !r.dq && !r.none)) ? { disabled: '' } : { 'data-mini-wipe': t.id })));
      });
      mg.appendChild(h('div.bar',
        B('게임 창을 결과 표로', function () { mutate(function (S2) { if (!S2.cur.mini.applied) S2.cur.mini.phase = 'result'; }, sig); }, '', mini.applied ? { disabled: '' } : { 'data-act': 'mini-result' }),
        B('점수 반영', function () {
          SL.state = store.loadState();
          var miss = SL.state && SL.state.cur && SL.state.cur.mini ? E.miniMissing().map(function (id) { return E.team(id).name; }) : [];
          if (miss.length && !confirm(miss.join(', ') + ' 기록이 없습니다. 0점으로 반영할까요?')) return;
          mutate(function () { E.miniApply(); }, sig);
        }, 'pri', mini.applied ? { disabled: '' } : { 'data-act': 'mini-apply' })));
    } else mg.appendChild(h('span', '지금은 미니게임 미션이 아닙니다. 미니게임 미션이 시작되면 여기에 입력 칸이 나타납니다.'));
    main.appendChild(mg);

    // 토너먼트
    main.appendChild(h('h3', '토너먼트 직접 관리'));
    var tp = h('div.panel');
    if (S.final) {
      var f = S.final;
      f.order.forEach(function (mid) {
        var mt = f.matches[mid], row = h('div.row', { 'data-match': mid }, h('label.l', mt.name));
        [mt.a, mt.b].forEach(function (tid, i) {
          if (tid == null) { row.appendChild(h('span.tag', '미정')); return; }
          row.appendChild(B(SL.esc(E.team(tid).name) + (mt.winner === tid ? (mt.manual ? ' ✓ 승 · 교사 지정' : ' ✓ 승') : '') + ' (이긴 판 ' + mt.wins[i] + ')', function () { mutate(function (S2) { if (S2.final) E.setMatchWinner(mid, tid); }, sig); }, mt.winner === tid ? 'on' : '', { 'data-win': tid }));
        });
        row.appendChild(B('결과 지움', function () { mutate(function (S2) { if (S2.final) E.setMatchWinner(mid, null); }, sig); }, 'sm', { 'data-clear': mid }));
        tp.appendChild(row);
      });
      // 대진 변경
      var labels = f.n >= 4 ? ['준결승 1 — A', '준결승 1 — B', '준결승 2 — A', '준결승 2 — B'] : f.n === 3 ? ['결승 직행(부전승)', '준결승 — A', '준결승 — B'] : ['결승 — A', '결승 — B'];
      var curIds = f.n >= 4 ? [f.matches.sf1.a, f.matches.sf1.b, f.matches.sf2.a, f.matches.sf2.b] : f.n === 3 ? [f.matches.final.a, f.matches.sf1.a, f.matches.sf1.b] : [f.matches.final.a, f.matches.final.b];
      // 고르던 값은 (대진이 그대로인 동안) 다시 그려도 남긴다 — 게임 창이 저장할 때마다 처음 값으로 돌아가지 않게
      var base = f.n + ':' + curIds.join(',');
      if (pairDraft && pairDraft.base !== base) pairDraft = null;
      var shown = pairDraft ? pairDraft.ids : curIds;
      var sels = labels.map(function (lb, i) {
        var sel = h('select', { 'aria-label': lb, 'data-slot': i }, S.teams.map(function (t) { return h('option', { value: t.id, selected: shown[i] === t.id }, t.name); }));
        sel.addEventListener('change', function () { pairDraft = { base: base, ids: sels.map(function (x) { return Number(x.value); }) }; });
        return sel;
      });
      var pr = h('div.row', h('label.l', '대진 변경'));
      labels.forEach(function (lb, i) { pr.appendChild(h('label', lb + ' ', sels[i])); });
      pr.appendChild(B('대진 적용 (경기 결과 모두 지움)', function () {
        var ids = sels.map(function (s) { return Number(s.value); });
        if (ids.some(function (v, i) { return ids.indexOf(v) !== i; })) return msg('같은 팀을 두 자리에 넣을 수 없습니다.', true);
        if (!confirm('대진을 바꾸면 지금까지의 토너먼트 결과가 모두 지워집니다. 계속할까요?')) return;
        pairDraft = null;
        mutate(function (S2) { if (S2.final) E.setPairing(ids); }, sig);
      }, 'danger', { 'data-act': 'pairing' }));
      tp.appendChild(pr);
    } else tp.appendChild(h('span', 'FINAL(코어 아레나)에 입장하면 대진표가 만들어지고, 여기서 승자 지정·대진 변경을 할 수 있습니다.'));
    main.appendChild(tp);
  }

  /* ════════ 반 관리 · 파일로 옮기기 ════════ */
  function renderClasses() {
    main.appendChild(h('h2', '반 관리'));
    main.appendChild(h('p.help', '반마다 팀·점수·진행 위치·되돌리기 기록·게임 설정이 따로 저장됩니다. 문제 은행은 과목마다 하나입니다(역학과 에너지 반들은 같은 은행을 함께 씁니다). 반 이름과 색은 게임 화면 위 반 이름표와 테두리에 나옵니다.'));
    var p = h('div.panel');
    store.classes().forEach(function (c, i) {
      var name = h('input', { type: 'text', value: c.name, maxlength: store.NAME_MAX, 'aria-label': (i + 1) + '번째 반 이름', 'data-class-name': c.id, 'data-k': 'cname|' + c.id });
      bindCommit(name, function () {
        var v = name.value.trim();
        if (!v) { msg('반 이름은 비울 수 없습니다. 원래 이름으로 되돌렸습니다.', true); return render(); }
        saveClassField(c.id, { name: v.slice(0, store.NAME_MAX) });
      });
      var color = h('input', { type: 'color', value: c.color, 'aria-label': c.name + ' 색', 'data-class-color': c.id });
      color.addEventListener('change', function () { saveClassField(c.id, { color: color.value }); });
      var subj = h('select', { 'aria-label': c.name + ' 과목', 'data-class-subject': c.id }, Object.keys(store.SUBJECTS).map(function (k) { return h('option', { value: k, selected: c.subject === k }, store.SUBJECTS[k]); }));
      subj.addEventListener('change', function () {
        var to = subj.value;
        if (!confirm('「' + c.name + '」의 과목을 「' + store.SUBJECTS[to] + '」(으)로 바꿀까요?\n\n이 반은 앞으로 「' + store.SUBJECTS[to] + '」 문제 은행을 씁니다. 두 은행의 문제와 이 반의 진행 기록은 그대로 남습니다.')) return render();
        saveClassField(c.id, { subject: to });
      });
      p.appendChild(h('div.row.class-row', { style: '--cc:' + c.color, 'data-class-row': c.id },
        h('label.l', (i + 1) + '번째 반'), name, color, subj, h('span.tag', { 'data-class-state': c.id }, store.peek(c.id).text),
        c.id === store.cls.id ? h('span.tag.cus', '지금 편집 중') : B('이 반 편집하기', function () { setClass(c.id); }, 'sm', { 'data-class-edit': c.id })));
    });
    main.appendChild(p);

    var bp = h('div.panel', h('h3', '문제 은행 (과목마다 하나)'));
    Object.keys(store.SUBJECTS).forEach(function (sub) {
      var info = store.bankInfo(sub), users = store.bankUsers(sub);
      bp.appendChild(h('div.row', { 'data-bank-info': sub }, h('label.l', store.SUBJECTS[sub]),
        h('span', (info.custom ? '이 브라우저에 저장된 수정본 ' : srcLabel(sub) + ' ') + info.count + '문제'),
        h('span.tag', '쓰는 반: ' + (users.length ? users.join(', ') : '없음'))));
      if (sub === 'research' && !info.custom && info.source === 'mech-copy') bp.appendChild(copyNote());
    });
    main.appendChild(bp);

    var mp = h('div.panel', h('h3', '파일로 옮기기 — 교실마다 컴퓨터가 다를 때'),
      h('p.help', '이 컴퓨터에서 반 기록을 파일로 내려받아 USB·드라이브로 옮긴 뒤, 다른 컴퓨터의 이 화면에서 [가져오기]를 누르세요. 파일에는 진행 상태(팀·점수·진행 위치·되돌리기 기록), 게임 설정, 반 이름·색·과목, 그 반이 쓰는 문제 은행이 들어갑니다.'),
      h('p.privacy', '파일에 학생 이름·학번은 없지만 팀 이름·점수·되돌리기 기록(그 수업에서 한 점수 변경 내역)이 들어 있습니다. 팀 이름에는 학생 이름 대신 팀 이름을 쓰세요. 옮긴 뒤에는 USB·다운로드 폴더의 파일을 지우고, 이 게임 폴더 안에는 저장하지 마세요(폴더를 복사·공유할 때 같이 퍼집니다). 공용 폴더·메신저에 올리지 마세요.'));
    var file = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', 'data-f': 'class-import-file' });
    file.addEventListener('change', function () {
      var f0 = file.files[0];
      if (!f0) return;
      var fr = new FileReader();
      function fail(lines, head) { classImport = { head: head, lines: lines }; file.value = ''; msg(head, true); render(); }
      fr.onerror = function () { fail([], '가져오기 실패: 파일을 읽을 수 없습니다 — 아무것도 바꾸지 않았습니다'); };
      fr.onload = function () {
        var data, res;
        file.value = '';
        // 파일 내용은 실행하지 않는다(JSON.parse 만). 검사에서 하나라도 걸리면 아무것도 바꾸지 않는다
        try { data = JSON.parse(String(fr.result).replace(/^\uFEFF/, '')); }
        catch (e) { return fail([], '가져오기 실패: JSON 파일이 아닙니다 — 아무것도 바꾸지 않았습니다'); }
        res = store.checkBackup(data);
        if (res.errors.length) return fail(res.errors, '가져오기 실패: 이 파일은 가져올 수 없습니다(' + res.errors.length + '건) — 아무것도 바꾸지 않았습니다');
        classImport = null;
        openImport(res.plan, f0.name);
      };
      fr.readAsText(f0);
    });
    mp.appendChild(h('div.bar',
      B('「' + SL.esc(store.cls.name) + '」만 내보내기', function () { exportClasses([store.cls.id]); }, 'pri', { 'data-act': 'class-export' }),
      B('세 반 모두 내보내기', function () { exportClasses(store.CLASS_IDS.slice()); }, '', { 'data-act': 'class-export-all' }),
      h('label.b', { 'data-act': 'class-import' }, '가져오기 (내보낸 반 기록 파일)', file)));
    mp.appendChild(h('p.help', '가져오기 전에 무엇을 덮어쓰는지 보여 주고 확인을 받습니다. 덮어쓰기 전의 상태는 백업(.bak)으로 남겨 [데이터 · 초기화] 탭 아래 백업 목록에 보입니다. 파일이 틀렸거나 이 게임의 반 기록 파일이 아니면 아무것도 바꾸지 않습니다.'));
    if (classImport) {
      var box = h('div.import-errors', { 'data-class-import-errors': '' }, h('b', classImport.head));
      var ul = h('ol');
      classImport.lines.slice(0, 40).forEach(function (l) { ul.appendChild(h('li', l)); });
      if (classImport.lines.length) box.appendChild(ul);
      if (classImport.lines.length > 40) box.appendChild(h('p', '… 외 ' + (classImport.lines.length - 40) + '건'));
      box.appendChild(B('닫기', function () { classImport = null; render(); }, 'sm'));
      mp.appendChild(box);
    }
    main.appendChild(mp);
  }
  function saveClassField(cid, patch) {
    var list = store.classes().map(function (x) { return x.id === cid ? Object.assign({}, x, patch) : x; });
    var r = store.saveClasses(list);
    if (!r.ok) msg('저장하지 못했습니다 — ' + (r.errors ? r.errors[0] : '브라우저 저장 공간이 부족합니다'), true);
    else msg('저장했습니다');
    render();
  }
  function stamp() {
    var d = new Date();
    function p2(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes());
  }
  function exportClasses(ids) {
    var data;
    try { data = store.exportBackup(ids, ids.length > 1); } catch (e) { return msg('내보내지 못했습니다 — ' + e.message, true); }
    var label = ids.length > 1 ? '전체' : store.classOf(ids[0]).name;
    // 파일 이름은 영문·숫자만(한글 파일 이름을 받지 못하는 브라우저·USB 가 있다). 어느 반인지는 가져올 때 확인 창에 나온다
    download('science-league-' + (ids.length > 1 ? 'all-classes' : 'class-' + ids[0]) + '-' + stamp() + '.json', JSON.stringify(data, null, 1));
    msg('내려받았습니다: ' + (ids.length > 1 ? '세 반 모두' : '「' + label + '」'));
  }
  /* 가져오기 확인 창: 무엇을 무엇으로 덮어쓰는지 보여 주고, 고른 것만 덮어쓴다 */
  var impDlg = h('dialog#impdlg', { 'aria-label': '반 기록 가져오기' });
  document.body.appendChild(impDlg);
  function hasBank(plan, sub) { return Object.prototype.hasOwnProperty.call(plan.banks, sub); }
  function openImport(plan, fname) {
    impDlg.innerHTML = '';
    var box = h('div.imp'), checks = [];
    box.appendChild(h('h2', '가져오기 전에 확인해 주세요'));
    var when = plan.at ? new Date(plan.at) : null;
    box.appendChild(h('p.help', '파일: ' + fname + (when && !isNaN(when) ? ' · 내보낸 때: ' + when.toLocaleString('ko-KR') : '') + ' — 체크한 것만 이 컴퓨터의 기록을 덮어씁니다.'));
    plan.classes.forEach(function (c) {
      var local = store.classOf(c.id), changes = [];
      if (local.name !== c.name) changes.push('반 이름 「' + local.name + '」 → 「' + c.name + '」');
      if (local.color !== c.color) changes.push('반 색 ' + local.color + ' → ' + c.color);
      if (local.subject !== c.subject) changes.push('과목 ' + store.SUBJECTS[local.subject] + ' → ' + store.SUBJECTS[c.subject]);
      var chk = h('input', { type: 'checkbox', checked: true, 'data-imp-class': c.id });
      checks.push(chk);
      box.appendChild(h('label.item', { style: 'border-left:10px solid ' + c.color }, chk, h('div',
        h('b', '「' + local.name + '」 자리 — 진행 상태 · 게임 설정 · 되돌리기 기록'),
        h('div.now', '지금 이 컴퓨터: ' + store.peek(c.id).text + (localStorage.getItem(store.keysOf(c.id).config) ? ' · 설정 수정본 있음' : ' · 기본 설정')),
        h('div.file', '파일의 것으로: ' + store.summarize(c.state).text + (c.config ? ' · 설정 수정본' : ' · 기본 설정')),
        changes.length ? h('div.file', changes.join(' / ')) : null,
        !hasBank(plan, c.subject) ? h('div.now', { 'data-imp-nobank': c.id }, '파일에 「' + store.SUBJECTS[c.subject] + '」 문제 은행이 없습니다 — 은행은 이 컴퓨터 것을 그대로 씁니다') : null,
        c.fixes.length ? h('div.fixes', { 'data-imp-fixes': c.id }, h('b', '파일의 값 가운데 맞지 않는 ' + c.fixes.length + '건은 고쳐서 가져옵니다'),
          h('ul', c.fixes.slice(0, 12).map(function (f) { return h('li', f); }), c.fixes.length > 12 ? h('li', '… 외 ' + (c.fixes.length - 12) + '건') : null)) : null)));
    });
    Object.keys(plan.banks).forEach(function (sub) {
      var info = store.bankInfo(sub), b = plan.banks[sub], users = store.bankUsers(sub);
      // 파일은 "기본 문제"인데 이 컴퓨터에는 고친 문제가 있으면: 그대로 덮으면 고친 문제가 사라진다 → 기본은 체크하지 않는다
      var wipes = !b && info.custom;
      var chk = h('input', { type: 'checkbox', checked: !wipes, 'data-imp-bank': sub });
      checks.push(chk);
      box.appendChild(h('label.item', chk, h('div',
        h('b', '「' + store.SUBJECTS[sub] + '」 문제 은행' + (users.length ? ' (이 컴퓨터에서 쓰는 반: ' + users.join(', ') + ' — 함께 바뀝니다)' : '')),
        h('div.now', '지금 이 컴퓨터: ' + (info.custom ? '수정본 ' + info.count + '문제' : (sub === 'research' ? '과제연구 기본 문제 ' : '기본 문제 ') + info.count + '문제')),
        h('div.file', '파일의 것으로: ' + (b ? '수정본 ' + b.length + '문제' : '기본 문제(수정하지 않은 상태)')),
        wipes ? h('div.wipe', { 'data-imp-wipe': sub }, '⚠ 체크하면 이 컴퓨터의 수정본 ' + info.count + '문제가 지워집니다(기본 문제로 돌아감). 그래서 처음에는 체크를 빼 두었습니다.') : null)));
    });
    box.appendChild(h('p.help', '덮어쓰기 전 지금 상태는 「가져오기 전 상태」 백업으로 남깁니다([데이터 · 초기화] 탭 아래 백업 목록에서 되살리거나 지울 수 있음). 저장 공간이 모자라면 아무것도 바꾸지 않습니다.'));
    box.appendChild(h('div.foot',
      B('취소', function () { impDlg.close(); msg('가져오지 않았습니다'); }, '', { 'data-act': 'imp-cancel' }),
      B('체크한 것 덮어쓰기', function () {
        var pick = { classes: [], banks: [] };
        checks.forEach(function (x) {
          if (!x.checked) return;
          if (x.hasAttribute('data-imp-class')) pick.classes.push(x.getAttribute('data-imp-class'));
          else pick.banks.push(x.getAttribute('data-imp-bank'));
        });
        if (!pick.classes.length && !pick.banks.length) return msg('덮어쓸 것을 하나 이상 체크해 주세요.', true);
        var r = store.applyBackup(plan, pick);
        impDlg.close();
        if (!r.ok) { msg('가져오지 못했습니다 — 브라우저 저장 공간이 부족합니다. 아무것도 바꾸지 않았습니다. 백업이나 그림이 큰 문제를 지운 뒤 다시 해 보세요.', true); return render(); }
        SL.state = null;
        msg('가져왔습니다 — 반 ' + pick.classes.length + '개, 문제 은행 ' + pick.banks.length + '개' + (r.baks.length ? ' (덮어쓰기 전 상태 백업 ' + r.baks.length + '개)' : ''));
        render();
      }, 'pri', { 'data-act': 'imp-apply' })));
    impDlg.appendChild(box);
    impDlg.showModal();
  }

  /* ════════ 데이터 · 초기화 ════════ */
  function renderData() {
    main.appendChild(h('h2', '데이터 · 초기화 — ' + store.cls.name));
    var p1 = h('div.panel', h('h3', bankLabel() + ' 내보내기 / 가져오기'),
      h('p.help', 'JSON 파일로 저장해 두었다가 다른 PC·브라우저에서 가져올 수 있습니다. 그림(dataURL)도 함께 들어갑니다. 가져오면 ' + bankLabel() + '(쓰는 반: ' + store.bankUsers(store.cls.subject).join(', ') + ')이 바뀝니다. 반 기록 전체를 옮기려면 [반 관리 · 옮기기] 탭을 쓰세요.'));
    var file = h('input', { type: 'file', accept: '.json,.js,application/json,text/javascript', style: 'display:none', 'data-f': 'import-file' });
    file.addEventListener('change', function () {
      var f0 = file.files[0];
      if (!f0) return;
      var fr = new FileReader();
      function fail(lines, head) { importErrors = { head: head, lines: lines }; file.value = ''; msg(head, true); render(); }
      fr.onerror = function () { fail([], '가져오기 실패: 파일을 읽을 수 없습니다'); };
      fr.onload = function () {
        var data, res;
        // 파일 내용은 실행하지 않는다(JSON.parse 만). 검사에서 하나라도 걸리면 통째로 거부한다
        try { data = store.parseImport(fr.result); }
        catch (e) { return fail([], '가져오기 실패: ' + e.message); }
        res = store.validateImport(data);
        if (res.errors.length) return fail(res.errors, '가져오기 실패: 문제가 있는 문항 ' + res.errors.length + '건 — 아무것도 가져오지 않았습니다');
        importErrors = null;
        var ok = confirm('문제 ' + res.list.length + '개를 가져옵니다. 지금 ' + bankLabel() + '을 이것으로 바꿀까요?');
        file.value = ''; // 취소해도 같은 파일을 다시 고를 수 있게
        if (!ok) return render();
        if (saveBank(res.list)) { msg('문제 ' + res.list.length + '개를 가져왔습니다'); render(); }
      };
      fr.readAsText(f0);
    });
    p1.appendChild(h('div.bar',
      B('JSON 내보내기', function () { download('science-league-questions' + (store.cls.subject === 'research' ? '-research' : '') + '.json', JSON.stringify(store.getBank(), null, 2)); }, 'pri', { 'data-act': 'export' }),
      B('questions.js 형식으로 내보내기', function () {
        var rs = store.cls.subject === 'research';
        download(rs ? 'questions-research.js' : 'questions.js', '/* SCIENCE LEAGUE 문제 은행 (관리 화면에서 내보냄) */\nwindow.SL_QUESTIONS' + (rs ? '_RESEARCH' : '') + ' = ' + JSON.stringify(store.getBank(), null, 2) + ';\n', 'text/javascript');
      }),
      h('label.b', '가져오기 (내보낸 파일)', file)));
    p1.appendChild(h('p.help', '가져오기는 이 화면에서 내보낸 파일(JSON, 또는 「questions.js 형식」)만 받습니다. 손으로 쓴 data/questions.js(따옴표 없는 키·주석 포함)는 가져올 수 없습니다 — 그 파일은 data 폴더에 두면 그대로 기본 문제가 됩니다.'));
    p1.appendChild(h('p.help', '문항 하나라도 형식이 틀리면 통째로 거부하고 이유를 아래에 보여 줍니다. 「questions.js 형식」으로 받은 파일을 data/questions.js 에 덮어쓰면 그 내용이 새 기본값이 됩니다.'));
    if (importErrors) {
      var box = h('div.import-errors', { 'data-import-errors': '' }, h('b', importErrors.head));
      var ul = h('ol');
      importErrors.lines.slice(0, 40).forEach(function (l) { ul.appendChild(h('li', l)); });
      if (importErrors.lines.length) box.appendChild(ul);
      if (importErrors.lines.length > 40) box.appendChild(h('p', '… 외 ' + (importErrors.lines.length - 40) + '건'));
      box.appendChild(B('닫기', function () { importErrors = null; render(); }, 'sm'));
      p1.appendChild(box);
    }
    main.appendChild(p1);

    main.appendChild(h('div.panel', h('h3', bankLabel() + ' 기본값으로 되돌리기'),
      h('p.help', '이 브라우저에 저장된 수정본을 지우고 ' + (store.cls.subject === 'research' ? 'data/questions-research.js(과제연구 기본 문제)' : 'data/questions.js') + ' 의 문제로 돌아갑니다. 지운 수정본은 「바꾸기 전 문제」 백업으로 남깁니다. 다른 과목의 은행은 그대로입니다. ' + (store.bankIsCustom() ? '(지금 수정본 사용 중)' : '(지금 기본 문제 사용 중)')),
      B('문제 은행 기본값으로', function () {
        if (!confirm(bankLabel() + '에서 고친 문제가 모두 사라집니다. 기본값으로 되돌릴까요?')) return;
        store.backupBank(); store.resetBank(); msg('기본 문제로 되돌렸습니다'); render();
      }, 'danger', store.bankIsCustom() ? { 'data-act': 'bank-reset' } : { disabled: '' })));

    main.appendChild(h('div.panel', h('h3', '게임 초기화 — ' + store.cls.name),
      h('p.help', '「' + store.cls.name + '」의 진행 중인 게임(팀·점수·진행 위치·되돌리기 기록)을 지웁니다. 다른 반 기록, 문제 은행과 설정은 그대로 둡니다. 게임 창이 이 반이면 타이틀로 돌아갑니다.'),
      B('게임 초기화', function () {
        if (!confirm('「' + store.cls.name + '」의 진행 중인 게임을 지울까요? 되돌릴 수 없습니다.\n(다른 반 기록은 그대로입니다)')) return;
        store.clearState(); msg('게임을 초기화했습니다'); render();
      }, 'danger', { 'data-act': 'game-reset' })));

    // 손상돼서 따로 남겨 둔 데이터(백업·제자리에 남은 원문). 있을 때만 보인다
    var left = store.leftovers();
    if (left.length) {
      var lp = h('div.panel', { 'data-leftovers': '' }, h('h3', '백업 데이터 (손상된 원문 · 가져오기 전 상태)'),
        h('p.help', '저장 데이터가 손상되어 읽지 못했을 때의 원문, 반 기록 파일을 가져오면서 덮어쓰기 전 상태, [새 게임]을 시작하기 전의 진행을 남겨 둔 것입니다(모든 반). 「가져오기 전 상태」·「새 게임 전 진행」은 [되살리기]로 되돌릴 수 있습니다. 게임에는 쓰이지 않지만 저장 공간을 차지합니다. 필요 없으면 지워 주세요.'));
      left.forEach(function (x) {
        lp.appendChild(h('div.row', h('label.l', x.name), h('span.tag', x.key + ' · 약 ' + Math.max(1, Math.round(x.size / 1024)) + 'KB'),
          x.restorable ? B('되살리기', function () {
            if (!confirm(x.name + ' 을(를) 되살릴까요?\n\n지금 값은 이 백업 자리로 옮겨 둡니다(한 번 더 누르면 다시 바뀝니다).')) return;
            var r = store.restoreLeftover(x.key);
            if (r.ok) { SL.state = null; msg('되살렸습니다'); } else msg('되살리지 못했습니다 — ' + r.why, true);
            render();
          }, 'sm', { 'data-act': 'leftover-restore', 'data-key': x.key }) : null,
          B(x.kind === 'kept' ? '손상된 원문 지우기' : '백업 지우기', function () {
            if (!confirm(x.name + ' (' + x.key + ') 을(를) 지울까요? 되돌릴 수 없습니다.')) return;
            if (store.removeLeftover(x.key)) msg('지웠습니다'); else msg('지우지 못했습니다.', true);
            render();
          }, 'danger sm', { 'data-act': 'leftover-del', 'data-key': x.key })));
      });
      main.appendChild(lp);
    }
    var used = store.usage(), bakSize = left.reduce(function (a, x) { return a + x.size; }, 0);
    main.appendChild(h('p.help', { 'data-usage': '' }, '브라우저 저장 공간 사용량: 약 ' + Math.round(used / 1024) + 'KB' +
      (bakSize ? ' (이 가운데 백업·손상된 원문 약 ' + Math.round(bakSize / 1024) + 'KB)' : '') + ' · 브라우저 한도는 보통 5MB 안팎'));
  }

  // 게임 창에서 바뀐 내용 반영. 입력 중이던 칸은 값과 포커스(커서 위치)를 그대로 두고 나머지를 새로 그린다.
  // (그 칸이 가리키던 대상이 사라졌으면 — 예: 미션이 넘어감 — 입력하던 값은 버린다)
  // 다시 그리는 동안 지워지는 칸의 blur 는 확정으로 치지 않는다(bindCommit 의 rendering 검사) — 치다 만 값이 저장되지 않는다.
  function syncFromStorage() {
    pendingSync = false;
    if (editor.open) return;
    var a = document.activeElement, keep = null;
    if (a && /INPUT|TEXTAREA/.test(a.tagName) && main.contains(a) && a.getAttribute('data-k')) {
      keep = { k: a.getAttribute('data-k'), v: a.value, s: null, e: null };
      try { keep.s = a.selectionStart; keep.e = a.selectionEnd; } catch (err) { /* 숫자 칸은 커서 위치를 알 수 없다 */ }
    }
    render();
    if (!keep) return;
    var el = null;
    Array.prototype.forEach.call(main.querySelectorAll('[data-k]'), function (x) { if (x.getAttribute('data-k') === keep.k) el = x; });
    if (el && !el.disabled) {
      el.value = keep.v; el.focus();
      try { if (keep.s != null) el.setSelectionRange(keep.s, keep.e); } catch (err2) { /* 무시 */ }
    }
    else msg('게임 화면이 다른 단계로 넘어가서 입력하던 값은 적용하지 않았습니다.', true);
  }
  window.addEventListener('storage', function (e) {
    var K = store.K;
    if (e.key === store.LOCK) { updateGameStatus(); return; } // 게임 창의 반이 바뀌었을 수 있다(바뀐 때만 다시 그림)
    if (e.key !== null && e.key !== K.state && e.key !== K.bank && e.key !== K.config && e.key !== 'sl.notice.v1' && e.key !== store.CLASSES) return;
    if (e.key === store.CLASSES || e.key === null) store.useClass(store.cls.id); // 반 이름·과목이 바뀌었으면 키를 다시 맞춘다
    // 한글을 조합하는 중에는 그 칸을 다시 쓰지 않는다(조합이 깨진다). 조합이 끝나면 그때 반영한다
    if (composing) { pendingSync = true; return; }
    syncFromStorage();
  });
  document.addEventListener('compositionstart', function () { composing = true; });
  document.addEventListener('compositionend', function () {
    composing = false;
    if (pendingSync) setTimeout(function () { if (!composing && pendingSync) syncFromStorage(); }, 0);
  });

  render();
})();
