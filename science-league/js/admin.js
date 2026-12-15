/* 교사용 관리 화면. 게임 창과는 localStorage 로 연결된다(저장하면 게임 창이 storage 이벤트로 다시 그림). */
(function () {
  var SL = window.SL, h = SL.h, E = SL.engine, store = SL.store, story = window.SL_STORY;
  var main = document.getElementById('main'), editor = document.getElementById('editor');
  var tab = 'bank';
  var STAGE_NAMES = { s1: 'S1 숨의 숲', s2: 'S2 플라스크 군도', s3: 'S3 인과의 탑', s4: 'S4 판의 대지', duel: 'FINAL 맞대결' };
  var TYPE_NAMES = { mc: '객관식', ox: 'O/X', short: '단답', open: '공개 판정' };
  var filter = { stage: '', cat: '', text: '' };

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
  /* 진행 상태를 최신으로 읽어 고치고 저장한다(게임 창이 바로 반영) */
  function mutate(fn) {
    SL.state = store.loadState();
    if (!SL.state || !SL.state.teams.length) { msg('진행 중인 게임이 없습니다. 게임 화면에서 탐험대를 먼저 결성하세요.', true); return false; }
    var out = fn(SL.state);
    var r = store.saveState(SL.state);
    if (!r.ok) { msg('저장 실패: 브라우저 저장 공간이 부족합니다.', true); return false; }
    render();
    return out === undefined ? true : out;
  }
  function saveBank(bank) {
    var r = store.saveBank(bank);
    if (!r.ok) {
      msg('저장하지 못했습니다 — 브라우저 저장 공간(약 5MB)을 넘었습니다. 이미지를 줄이거나 지운 뒤 다시 저장하세요.', true);
      return false;
    }
    return true;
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
    main.innerHTML = '';
    ({ bank: renderBank, config: renderConfig, live: renderLive, data: renderData })[tab]();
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
    main.appendChild(h('h2', '문제 은행 ', h('span.tag' + (store.bankIsCustom() ? '.cus' : ''), store.bankIsCustom() ? '이 브라우저에 저장된 수정본 사용 중' : (store.usingFallback() ? '더미 문제 (data/questions.js 없음)' : '기본 문제 (data/questions.js)'))));
    main.appendChild(h('p.help', '여기서 고친 내용은 이 브라우저에만 저장됩니다. 다른 PC로 옮기려면 [데이터 · 초기화] 탭에서 내보내기를 쓰세요.'));
    main.appendChild(stats);

    var stageSel = h('select', { 'aria-label': '스테이지 필터' }, h('option', { value: '' }, '모든 스테이지'),
      Object.keys(STAGE_NAMES).map(function (s) { return h('option', { value: s, selected: filter.stage === s }, STAGE_NAMES[s]); }));
    var catSel = h('select', { 'aria-label': '카테고리 필터' }, h('option', { value: '' }, '모든 카테고리'),
      cats.map(function (c) { return h('option', { value: c, selected: filter.cat === c }, c); }));
    var search = h('input', { type: 'search', placeholder: '문제·정답 검색', value: filter.text, 'aria-label': '검색' });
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
      function sync() {
        q.category = cat.value.trim(); q.text = text.value; q.explanation = expl.value; q.note = note.value;
        q.time = Number(time.value) || 30; q.points = Number(points.value) || 0; q.penalty = Math.max(0, Number(penalty.value) || 0); q.enabled = enabled.checked;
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
        imgText, h('p.help', '파일은 긴 변 900px 이하 JPEG로 줄여서 저장합니다.')));

      editor.appendChild(h('div.ed',
        h('h2', isNew ? '새 문제' : '문제 수정 — ' + q.id),
        h('div.inline', field('스테이지', stage), field('유형', type), field('카테고리', h('span', cat, cats))),
        field('문제', text), ansBox, field('그림', imgBox), field('해설 (정답 공개 때 함께 표시)', expl),
        h('div.inline', field('제한 시간(초)', time), field('배점', points), field('오답 감점 (0보다 크면 "위험 문제")', penalty), field('사용', h('label', enabled, ' 켜기'))),
        field('교사 메모 (학생 화면에 나오지 않음)', note),
        h('div.foot', B('취소', function () { editor.close(); }), B('저장', function () {
          sync();
          if (!q.text.trim()) return msg('문제 문장을 입력하세요.', true);
          if (q.type === 'mc' && q.choices.filter(function (c) { return c.trim(); }).length < 2) return msg('보기를 2개 이상 입력하세요.', true);
          var b = getBank(), norm;
          if (isNew) { q.id = newId(b, q.stage); norm = store.normQ(q); b.push(norm); }
          else { norm = store.normQ(q); var i = b.indexOf(find(b, q.id)); if (i < 0) b.push(norm); else b[i] = norm; }
          if (!saveBank(b)) return; // 실패하면 창을 닫지 않는다
          editor.close(); msg('저장했습니다'); render();
        }, 'pri', { 'data-act': 'q-save' }))));
    }
    paint();
    if (!editor.open) editor.showModal();
  }
  /* 이미지 줄이기: 긴 변 900px 이하 JPEG dataURL */
  function shrinkImage(file, cb) {
    var fr = new FileReader();
    fr.onerror = function () { cb('파일을 열 수 없습니다'); };
    fr.onload = function () {
      var img = new Image();
      img.onerror = function () { cb('이미지 형식이 아닙니다'); };
      img.onload = function () {
        var k = Math.min(1, 900 / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); // 투명 배경은 흰색으로
        ctx.drawImage(img, 0, 0, c.width, c.height);
        cb(null, c.toDataURL('image/jpeg', 0.82));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  /* ════════ 게임 설정 ════════ */
  function renderConfig() {
    var C = store.getConfig(), bank = store.getBank();
    function save() { var r = store.saveConfig(C); if (!r.ok) msg('저장 실패', true); else msg('저장했습니다'); }
    function numInput(val, on, attrs) {
      var i = h('input', Object.assign({ type: 'number', value: val }, attrs || {}));
      i.addEventListener('change', function () { on(Number(i.value)); save(); render(); });
      return i;
    }
    main.appendChild(h('h2', '게임 설정'));
    main.appendChild(h('p.help', '바꾸면 바로 저장됩니다. 미션 구성은 다음에 그 스테이지에 입장할 때, 능력 횟수는 다음 새 게임부터 적용됩니다(진행 중인 게임은 [진행 관리]에서 팀별로 조정).'));

    var rules = h('div.panel', h('h3', '규칙'));
    rules.appendChild(h('div.row', h('label.l', '팀당 능력 사용 횟수'), numInput(C.abilityUses, function (v) { C.abilityUses = SL.clamp(Math.round(v) || 0, 0, 9); }, { min: 0, max: 9, 'data-cfg': 'abilityUses' })));
    var mp = h('div.row', h('label.l', '미니게임 순위별 조각'));
    C.miniPoints.forEach(function (p, i) {
      mp.appendChild(h('label', (i + 1) + '위 ', numInput(p, function (v) { C.miniPoints[i] = Math.max(0, Math.round(v) || 0); }, { min: 0, step: 10, 'data-cfg': 'mini' + i })));
    });
    rules.appendChild(mp);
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
    main.appendChild(rules);

    ['s1', 's2', 's3', 's4'].forEach(function (sid) {
      var p = h('div.panel', h('h3', STAGE_NAMES[sid] + ' — 미션'));
      C.missions[sid].forEach(function (m) {
        var on = h('input', { type: 'checkbox', checked: m.on, 'data-mission': m.id });
        on.addEventListener('change', function () { m.on = on.checked; save(); });
        var row = h('div.row', h('label', { style: 'min-width:260px' }, on, ' ' + m.name));
        if (m.type === 'quiz') {
          var avail = bank.filter(function (q) { return q.enabled && q.stage === sid; }).length;
          row.appendChild(h('label', '문항 수 ', numInput(m.count, function (v) { m.count = SL.clamp(Math.round(v) || 0, 0, 50); }, { min: 0, max: 50, 'data-count': m.id })));
          row.appendChild(h('span.tag' + (avail < m.count ? '.pen' : ''), '켜진 문제 ' + avail + '개' + (avail < m.count ? ' — 부족' : '')));
        } else row.appendChild(h('span.tag', C.games[m.type].digital ? '디지털 미니게임' : '교실 실물 게임'));
        p.appendChild(row);
      });
      main.appendChild(p);
    });
    main.appendChild(B('설정을 기본값으로 되돌리기', function () {
      if (!confirm('게임 설정을 기본값으로 되돌릴까요?')) return;
      store.resetConfig(); msg('기본 설정으로 되돌렸습니다'); render();
    }, 'danger'));
  }

  /* ════════ 진행 관리 ════════ */
  var SCREEN_NAMES = { prologue: '프롤로그', setup: '탐험대 결성', map: '월드맵', intro: '스테이지 인트로', mission: '미션 진행 중', clear: '스테이지 클리어', bracket: '대진표', match: '맞대결', reveal: '우승 발표', ending: '엔딩', results: '최종 결과' };
  function renderLive() {
    var S = SL.state = store.loadState();
    main.appendChild(h('h2', '진행 관리'));
    if (!S || !S.teams.length) {
      main.appendChild(h('div.panel', '진행 중인 게임이 없습니다. 게임 화면에서 [새 게임] → 탐험대 결성까지 마치면 여기에 나타납니다.'));
      return;
    }
    var sid = S.cur ? S.cur.stageId : E.stageId(), m = E.mission();
    main.appendChild(h('div.panel.where', '현재: ', h('b', story.stages[sid].no + ' ' + story.stages[sid].name), ' · ' + (SCREEN_NAMES[S.screen] || S.screen) + (m && S.screen === 'mission' ? ' — ' + m.name : ''),
      h('p.help', '여기서 바꾸면 게임 창에 바로 반영됩니다. 미니게임을 하는 도중에 바꾸면 그 팀의 도전이 처음부터 다시 시작됩니다.')));

    // 팀
    main.appendChild(h('h3', '팀 · 점수 · 능력 · 아이템'));
    var grid = h('div.grid2');
    S.teams.forEach(function (t) {
      var c = E.charOf(t);
      var name = h('input', { type: 'text', value: t.name, maxlength: 8, 'aria-label': '팀 이름', 'data-team-name': t.id });
      name.addEventListener('change', function () { var v = name.value.trim(); if (!v) return render(); mutate(function () { E.team(t.id).name = v.slice(0, 8); }); });
      var score = h('input', { type: 'number', value: t.score, min: 0, 'aria-label': '점수', 'data-team-score': t.id });
      score.addEventListener('change', function () { mutate(function () { E.pushUndo('점수 수동 조정'); E.team(t.id).score = Math.max(0, Math.round(Number(score.value)) || 0); }); });
      var p = h('div.panel.team', { style: '--c:' + c.color },
        h('div.row', name, h('span.tag', c.name + ' · ' + c.ability.name)),
        h('div.row', h('label.l', '에너지 조각'), score, [-50, -10, 10, 50].map(function (d) {
          return B((d > 0 ? '+' : '') + d, function () { mutate(function () { E.pushUndo('점수 수동 조정'); E.addScore(t.id, d); }); }, 'sm');
        })),
        h('div.row', h('label.l', '능력 남은 횟수'), h('b', String(t.abilityLeft)),
          B('−', function () { mutate(function () { var x = E.team(t.id); x.abilityLeft = Math.max(0, x.abilityLeft - 1); }); }, 'sm'),
          B('+', function () { mutate(function () { E.team(t.id).abilityLeft++; }); }, 'sm')));
      var items = h('div.row', h('label.l', '아이템'));
      E.ITEM_IDS.forEach(function (id) {
        var n = t.items.filter(function (x) { return x === id; }).length;
        items.appendChild(h('span', { style: 'white-space:nowrap' }, story.items[id].icon + ' ' + story.items[id].name + ' ' + n + ' ',
          B('−', function () { mutate(function () { E.takeItem(t.id, id); }); }, 'sm', n ? {} : { disabled: '' }),
          B('+', function () { mutate(function () { E.giveItem(t.id, id); }); }, 'sm', { 'data-give': t.id + ':' + id })));
      });
      p.appendChild(items);
      grid.appendChild(p);
    });
    main.appendChild(grid);
    var last = S.undo[S.undo.length - 1];
    main.appendChild(h('div.bar', B('↩ 되돌리기' + (last ? ' — ' + last.label : ''), function () { mutate(function () { E.undo(); }); }, '', last ? {} : { disabled: '' })));

    // 스테이지
    main.appendChild(h('h3', '스테이지 이동 · 건너뛰기'));
    var st = h('div.panel');
    var jump = h('div.bar', h('span', '바로 이동:'));
    E.ORDER.forEach(function (id) {
      jump.appendChild(B(story.stages[id].no + ' ' + story.stages[id].name, function () {
        if (!confirm(story.stages[id].name + ' 앞(월드맵)으로 이동할까요? 점수는 그대로 둡니다.')) return;
        mutate(function () { E.jumpStage(id); });
      }, E.stageId() === id ? 'on' : '', { 'data-jump': id }));
    });
    st.appendChild(jump);
    st.appendChild(h('div.bar',
      B('⏭ 지금 미션 건너뛰기', function () { mutate(function () { E.skipMission(); }); }, '', (S.screen === 'mission' || S.screen === 'intro') ? { 'data-act': 'skip' } : { disabled: '' }),
      B('🏁 이 스테이지 끝내기', function () { if (confirm('남은 미션을 건너뛰고 스테이지를 끝낼까요?')) mutate(function () { E.clearStage(); }); }, '', (S.screen === 'mission' && S.cur) ? {} : { disabled: '' })));
    main.appendChild(st);

    // 미니게임 결과
    main.appendChild(h('h3', '미니게임 결과 직접 입력'));
    var mg = h('div.panel');
    if (S.screen === 'mission' && S.cur && S.cur.mini) {
      var mini = S.cur.mini, info = E.gameInfo(mini.type);
      mg.appendChild(h('p.help', info.name + ' — 단위: ' + info.unit + ' · ' + (info.better === 'low' ? '작을수록' : '클수록') + ' 높은 순위' + (mini.applied ? ' · 이미 점수에 반영됨' : '')));
      S.teams.forEach(function (t) {
        var r = mini.results[t.id] || {};
        var inp = h('input', { type: 'number', step: 'any', min: 0, value: r.v != null ? r.v : '', 'data-mini': t.id, 'aria-label': t.name + ' 기록' });
        inp.disabled = !!mini.applied;
        inp.addEventListener('change', function () { mutate(function () { E.miniSet(t.id, inp.value === '' ? null : Number(inp.value), false); }); });
        var dq = h('input', { type: 'checkbox', checked: !!r.dq }); dq.disabled = !!mini.applied;
        dq.addEventListener('change', function () { mutate(function (S2) { var cur = S2.cur.mini.results[t.id] || {}; E.miniSet(t.id, cur.v != null ? cur.v : null, dq.checked); }); });
        mg.appendChild(h('div.row', h('label.l', t.name), inp, h('label', dq, ' 실격')));
      });
      mg.appendChild(h('div.bar',
        B('게임 창을 결과 표로', function () { mutate(function (S2) { if (!S2.cur.mini.applied) S2.cur.mini.phase = 'result'; }); }, '', mini.applied ? { disabled: '' } : { 'data-act': 'mini-result' }),
        B('점수 반영', function () { mutate(function () { E.miniApply(); }); }, 'pri', mini.applied ? { disabled: '' } : { 'data-act': 'mini-apply' })));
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
          row.appendChild(B(E.team(tid).name + (mt.winner === tid ? ' ✓ 승' : '') + ' (' + mt.wins[i] + ')', function () { mutate(function () { E.setMatchWinner(mid, tid); }); }, mt.winner === tid ? 'on' : '', { 'data-win': tid }));
        });
        row.appendChild(B('결과 지움', function () { mutate(function () { E.setMatchWinner(mid, null); }); }, 'sm'));
        tp.appendChild(row);
      });
      // 대진 변경
      var labels = f.n >= 4 ? ['준결승 1 — A', '준결승 1 — B', '준결승 2 — A', '준결승 2 — B'] : f.n === 3 ? ['결승 직행(부전승)', '준결승 — A', '준결승 — B'] : ['결승 — A', '결승 — B'];
      var curIds = f.n >= 4 ? [f.matches.sf1.a, f.matches.sf1.b, f.matches.sf2.a, f.matches.sf2.b] : f.n === 3 ? [f.matches.final.a, f.matches.sf1.a, f.matches.sf1.b] : [f.matches.final.a, f.matches.final.b];
      var sels = labels.map(function (lb, i) {
        return h('select', { 'aria-label': lb, 'data-slot': i }, S.teams.map(function (t) { return h('option', { value: t.id, selected: curIds[i] === t.id }, t.name); }));
      });
      var pr = h('div.row', h('label.l', '대진 변경'));
      labels.forEach(function (lb, i) { pr.appendChild(h('label', lb + ' ', sels[i])); });
      pr.appendChild(B('대진 적용 (경기 결과 모두 지움)', function () {
        var ids = sels.map(function (s) { return Number(s.value); });
        if (ids.some(function (v, i) { return ids.indexOf(v) !== i; })) return msg('같은 팀을 두 자리에 넣을 수 없습니다.', true);
        if (!confirm('대진을 바꾸면 지금까지의 토너먼트 결과가 모두 지워집니다. 계속할까요?')) return;
        mutate(function () { E.setPairing(ids); });
      }, 'danger', { 'data-act': 'pairing' }));
      tp.appendChild(pr);
    } else tp.appendChild(h('span', 'FINAL(코어 아레나)에 입장하면 대진표가 만들어지고, 여기서 승자 지정·대진 변경을 할 수 있습니다.'));
    main.appendChild(tp);
  }

  /* ════════ 데이터 · 초기화 ════════ */
  function renderData() {
    main.appendChild(h('h2', '데이터 · 초기화'));
    var p1 = h('div.panel', h('h3', '문제 은행 내보내기 / 가져오기'),
      h('p.help', 'JSON 파일로 저장해 두었다가 다른 PC·브라우저에서 가져올 수 있습니다. 그림(dataURL)도 함께 들어갑니다.'));
    var file = h('input', { type: 'file', accept: '.json,.js,application/json,text/javascript', style: 'display:none', 'data-f': 'import-file' });
    file.addEventListener('change', function () {
      if (!file.files[0]) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var txt = String(fr.result).trim();
          // questions.js 형식(window.SL_QUESTIONS = [...];)도 받는다
          var i = txt.indexOf('['), j = txt.lastIndexOf(']');
          var data = JSON.parse(txt[0] === '{' ? txt : txt.slice(i, j + 1));
          if (!Array.isArray(data) && data && Array.isArray(data.questions)) data = data.questions;
          if (!Array.isArray(data) || !data.length) throw new Error('문제 목록이 비어 있습니다');
          var norm = data.map(store.normQ);
          if (!confirm('문제 ' + norm.length + '개를 가져옵니다. 지금 문제 은행을 이것으로 바꿀까요?')) return;
          if (saveBank(norm)) { msg('문제 ' + norm.length + '개를 가져왔습니다'); render(); }
        } catch (e) { msg('가져오기 실패: JSON 형식이 올바르지 않습니다 (' + e.message + ')', true); }
        file.value = '';
      };
      fr.readAsText(file.files[0]);
    });
    p1.appendChild(h('div.bar',
      B('JSON 내보내기', function () { download('science-league-questions.json', JSON.stringify(store.getBank(), null, 2)); }, 'pri', { 'data-act': 'export' }),
      B('questions.js 형식으로 내보내기', function () {
        download('questions.js', '/* SCIENCE LEAGUE 문제 은행 (관리 화면에서 내보냄) */\nwindow.SL_QUESTIONS = ' + JSON.stringify(store.getBank(), null, 2) + ';\n', 'text/javascript');
      }),
      h('label.b', 'JSON 가져오기', file)));
    p1.appendChild(h('p.help', '「questions.js 형식」으로 받은 파일을 data/questions.js 에 덮어쓰면 그 내용이 새 기본값이 됩니다.'));
    main.appendChild(p1);

    main.appendChild(h('div.panel', h('h3', '문제 은행 기본값으로 되돌리기'),
      h('p.help', '이 브라우저에 저장된 수정본을 지우고 data/questions.js 의 문제로 돌아갑니다. ' + (store.bankIsCustom() ? '(지금 수정본 사용 중)' : '(지금 기본 문제 사용 중)')),
      B('문제 은행 기본값으로', function () {
        if (!confirm('관리 화면에서 고친 문제가 모두 사라집니다. 기본값으로 되돌릴까요?')) return;
        store.resetBank(); msg('기본 문제로 되돌렸습니다'); render();
      }, 'danger', store.bankIsCustom() ? { 'data-act': 'bank-reset' } : { disabled: '' })));

    main.appendChild(h('div.panel', h('h3', '게임 초기화'),
      h('p.help', '진행 중인 게임(팀·점수·진행 위치)을 지웁니다. 문제 은행과 설정은 그대로 둡니다. 게임 창은 타이틀로 돌아갑니다.'),
      B('게임 초기화', function () {
        if (!confirm('진행 중인 게임을 지울까요? 되돌릴 수 없습니다.')) return;
        store.clearState(); msg('게임을 초기화했습니다'); render();
      }, 'danger', { 'data-act': 'game-reset' })));

    var used = 0;
    try { Object.keys(store.K).forEach(function (k) { used += (localStorage.getItem(store.K[k]) || '').length; }); } catch (e) { used = 0; }
    main.appendChild(h('p.help', '브라우저 저장 공간 사용량: 약 ' + Math.round(used / 1024) + 'KB (브라우저 한도는 보통 5MB 안팎)'));
  }

  // 게임 창에서 바뀐 내용 반영(입력 중인 칸이 있으면 건드리지 않는다)
  window.addEventListener('storage', function () {
    if (editor.open) return;
    var a = document.activeElement;
    if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && main.contains(a)) return;
    render();
  });

  render();
})();
