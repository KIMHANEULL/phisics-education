/* 게임 방법(첫 튜토리얼) + 처음 한 번만 뜨는 도움말 말풍선.
 * - 게임 상태(SL.state)는 읽기만 하고 절대 바꾸지 않는다. "봤음" 기록은 반마다 따로 sl.tut.v1(@반) 에 둔다.
 * - 말풍선은 누르는 것을 막지 않는다(pointer-events 없음). 아무 곳이나 누르면 그 터치는 그대로 통과하고 말풍선만 사라진다.
 * - 테스트용: sessionStorage 'sl.tut.off' = '1' 이면 자동 튜토리얼·말풍선을 띄우지 않는다([게임 방법] 버튼은 그대로 된다). */
(function () {
  var SL = window.SL, h = SL.h;
  var story = window.SL_STORY;
  var BASE = 'sl.tut.v1';
  var tut = {};

  function off() { try { return sessionStorage.getItem('sl.tut.off') === '1'; } catch (e) { return false; } }
  /* 반마다 다른 키: 진행 상태 키와 같은 꼬리표(1반은 없음, 그 밖은 @c2·@c3)를 붙인다 */
  function key() {
    var cid = (SL.store.cls && SL.store.cls.id) || 'c1';
    var st = SL.store.keysOf(cid).state, base = 'sl.state.v1';
    return BASE + (st.indexOf(base) === 0 ? st.slice(base.length) : '@' + cid);
  }
  function seen() {
    try { var v = JSON.parse(localStorage.getItem(key()) || 'null'); if (v && typeof v === 'object' && v.tips && typeof v.tips === 'object') return v; } catch (e) { /* 새로 */ }
    return { v: 1, intro: false, tips: {} };
  }
  function mark(fn) { var v = seen(); fn(v); try { localStorage.setItem(key(), JSON.stringify(v)); } catch (e) { /* 저장하지 못하면 다음에 한 번 더 뜰 뿐 */ } }

  /* ── 그림(이모지 대신 인라인 SVG) ── */
  var ICON = {
    double: '<svg viewBox="0 0 48 48"><path d="M28 3 8 27h14l-4 18 22-26H26z" fill="#fde047" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/></svg>',
    swap: '<svg viewBox="0 0 48 48"><path d="M18 5h12M20 5v12L8 38a4 4 0 0 0 3.5 6h25a4 4 0 0 0 3.5-6L28 17V5" fill="#e9e4ff" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/><path d="M13 31h22l4 7a3 3 0 0 1-2.6 4H11.6A3 3 0 0 1 9 38z" fill="#c084fc"/></svg>',
    retry: '<svg viewBox="0 0 48 48"><path d="M24 44V22" stroke="#12062e" stroke-width="4"/><path d="M24 26C10 26 6 14 8 8c10 0 17 6 16 18zM24 22c0-10 7-16 17-15 1 8-5 16-17 15z" fill="#4ade80" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/></svg>',
    shield: '<svg viewBox="0 0 48 48"><path d="M24 3 6 10v12c0 12 8 19 18 23 10-4 18-11 18-23V10z" fill="#a8a29e" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/><path d="M24 9v30c7-3 12-9 12-17v-8z" fill="#78716c"/></svg>',
    lens: '<svg viewBox="0 0 48 48"><circle cx="20" cy="20" r="13" fill="#bae6fd" stroke="#12062e" stroke-width="4"/><path d="M30 30 43 43" stroke="#12062e" stroke-width="7" stroke-linecap="round"/></svg>',
    stone: '<svg viewBox="0 0 48 48"><path d="M11 4h26M11 44h26M14 4c0 12 10 14 10 20S14 32 14 44h20c0-12-10-14-10-20S34 16 34 4z" fill="#fde68a" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/><path d="M17 41c2-6 5-8 7-8s5 2 7 8z" fill="#f59e0b"/></svg>',
    magnet: '<svg viewBox="0 0 48 48"><path d="M8 8v16a16 16 0 0 0 32 0V8h-10v16a6 6 0 0 1-12 0V8z" fill="#ef4444" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/><path d="M8 8h10v7H8zM30 8h10v7H30z" fill="#e5e7eb" stroke="#12062e" stroke-width="3"/></svg>',
    bonus: '<svg viewBox="0 0 48 48"><path d="M24 3 44 24 24 45 4 24z" fill="#67e8f9" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/><path d="M24 13 35 24 24 35 13 24z" fill="#a855f7"/></svg>',
    gem: '<svg viewBox="0 0 48 48"><path d="M24 2 40 18 32 44H16L8 18z" fill="#67e8f9" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/><path d="M24 2 40 18 24 22z" fill="#fff" opacity=".7"/><path d="M24 22 40 18 32 44z" fill="#a855f7" opacity=".55"/></svg>',
    crown: '<svg viewBox="0 0 48 48"><path d="M5 38 8 12l10 12 6-16 6 16 10-12 3 26z" fill="#fde047" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/></svg>',
    hand: '<svg viewBox="0 0 48 48"><path d="M17 26V8a3 3 0 0 1 6 0v14V5a3 3 0 0 1 6 0v17V8a3 3 0 0 1 6 0v22c0 8-5 14-12 14-6 0-9-3-13-10l-4-7a3 3 0 0 1 5-3z" fill="#fcd9b6" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/></svg>',
    no: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="none" stroke="#ef4444" stroke-width="6"/><path d="M10 10 38 38" stroke="#ef4444" stroke-width="6"/></svg>',
    talk: '<svg viewBox="0 0 48 48"><path d="M6 8h36v24H20l-10 9v-9H6z" fill="#fff" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/><path d="M13 17h22M13 24h14" stroke="#12062e" stroke-width="3" stroke-linecap="round"/></svg>',
    shop: '<svg viewBox="0 0 48 48"><path d="M5 18 9 6h30l4 12z" fill="#f472b6" stroke="#12062e" stroke-width="3" stroke-linejoin="round"/><path d="M8 18h32v24H8z" fill="#fde68a" stroke="#12062e" stroke-width="3"/><path d="M19 42V28h10v14" fill="#a16207" stroke="#12062e" stroke-width="3"/></svg>'
  };
  function ico(name, cls) { return h('span.tt-ico', { class: cls || '', html: ICON[name] || '' }); }
  function chr(id) { return story.characters[id] || { name: id, color: '#a5b4fc', dark: '#12062e' }; }
  var ABIL = ['double', 'swap', 'retry', 'shield'];
  var CHARS = ['newdong', 'molbing', 'banaroong', 'muam'];
  function uses() { try { return SL.store.getConfig().abilityUses; } catch (e) { return story.abilityUses || 2; } }

  /* 작은 팀 카드 그림(실제 팀 카드 모양을 흉내 낸다) */
  function mockPlate(cid, name, score, opts) {
    opts = opts || {};
    var c = chr(cid), pips = h('span.tt-pips');
    for (var i = 0; i < (opts.pips != null ? opts.pips : 2); i++) pips.appendChild(h('i'));
    return h('div.tt-plate', { class: opts.cls || '', style: '--c:' + c.color + ';--d:' + c.dark },
      opts.rank ? h('b.tt-rank', String(opts.rank)) : null,
      h('div.tt-ppic', SL.ui.charImg(cid, '', 'idle')),
      h('div.tt-pinfo', h('div.tt-pname', name), h('div.tt-pscore', ico('gem'), h('b', String(score)))),
      h('div.tt-pside', h('span.tt-abil', { class: opts.can ? 'can' : '' }, ico(ABIL[CHARS.indexOf(cid)]), pips),
        h('span.tt-items', (opts.items || []).map(function (it) { return h('span.tt-item', { class: opts.tapItem === it ? 'tap' : '' }, ico(it)); }))));
  }

  /* ── 쪽 ── 각 쪽: 발표 캐릭터, 포즈, 제목, 문장 1~2개, 그림 */
  function pages() {
    var I = story.items;
    return [
      { who: 'newdong', pose: 'happy', title: '참여 방법', lines: ['손을 들지 않아요!', '팀끼리 상의해서 미니보드에 쓰거나 말로 답해요.'],
        art: function () {
          return h('div.tt-d.tt-join',
            h('div.tt-board', h('div.tt-board-top', '2팀'), h('div.tt-board-ink', 'F = ma')),
            h('div.tt-join-side', h('div.tt-say', ico('talk'), h('span', '말로 답하기')), h('div.tt-nohand', ico('hand'), ico('no', 'over'), h('span', '손 들기 X'))));
        } },
      { who: 'molbing', pose: 'happy', title: '에너지 조각 = 점수', lines: ['맞히면 에너지 조각을 얻어요.', '선생님이 팀 카드를 한 번 누르면 O, 두 번 누르면 X예요.'],
        art: function () {
          return h('div.tt-d.tt-score',
            h('div.tt-markwrap', mockPlate('molbing', '1팀', 120, { rank: 1, cls: 'm-o' }), h('div.tt-stamp.o', 'O'), h('small', '한 번 누르면')),
            h('div.tt-markwrap', mockPlate('muam', '2팀', 80, { rank: 2, cls: 'm-x' }), h('div.tt-stamp.x', 'X'), h('small', '두 번 누르면')),
            h('div.tt-plus', ico('gem'), h('b', '+10')));
        } },
      { who: 'banaroong', pose: 'think', title: '캐릭터 능력', lines: ['팀마다 고른 캐릭터의 능력이 달라요.', '능력은 한 게임에 ' + uses() + '번 쓸 수 있어요.'],
        art: function () {
          return h('div.tt-d.tt-abils', CHARS.map(function (id, i) {
            var c = chr(id), ab = c.ability || {};
            return h('div.tt-ab', { style: '--c:' + c.color + ';--d:' + c.dark },
              h('div.tt-ab-pic', SL.ui.charImg(id, '', 'idle')), h('b', c.name), h('div.tt-ab-row', ico(ABIL[i]), h('span', ab.name || '')),
              h('div.tt-ab-uses', '×' + uses()));
          }));
        } },
      { who: 'muam', pose: 'happy', title: '아이템', lines: ['아이템을 얻으면 팀 카드에 아이콘이 생겨요.', '쓰고 싶을 때 그 아이콘을 눌러요.'],
        art: function () {
          return h('div.tt-d.tt-items-d',
            h('div.tt-tapwrap', mockPlate('muam', '3팀', 90, { items: ['lens', 'stone'], tapItem: 'lens' }), h('div.tt-finger', ico('hand'))),
            h('div.tt-itemlist', ['lens', 'stone', 'magnet', 'bonus'].map(function (id) {
              return h('div.tt-it', ico(id), h('b', (I[id] && I[id].name) || id));
            })));
        } },
      { who: 'newdong', pose: 'think', title: '상점', lines: ['스테이지 사이에 상점이 열려요.', '조각으로 아이템이나 능력 1회를 살 수 있지만, 쓰면 순위가 내려가요.'],
        art: function () {
          return h('div.tt-d.tt-shop',
            h('div.tt-shopbox', ico('shop', 'big'), h('b', '상점')),
            h('div.tt-shoprows',
              h('div.tt-buy', ico('lens'), h('span', '아이템'), h('em', ico('gem'), '−조각')),
              h('div.tt-buy', ico('double'), h('span', '능력 +1회'), h('em', ico('gem'), '−조각'))),
            h('div.tt-down', h('b', '순위'), h('span', '▼')));
        } },
      { who: 'molbing', pose: 'happy', title: 'FINAL 대진과 최다 조각상', lines: ['조각 순위로 대진이 정해져요: 1위와 4위, 2위와 3위.', '조각이 가장 많은 팀은 첫 경기를 1승 안고 시작해요!'],
        art: function () {
          return h('div.tt-d.tt-final',
            h('div.tt-bracket',
              h('div.tt-m', h('span.tt-seed.s1', '1위'), h('i', 'VS'), h('span.tt-seed', '4위')),
              h('div.tt-m', h('span.tt-seed', '2위'), h('i', 'VS'), h('span.tt-seed', '3위'))),
            h('div.tt-award', ico('crown', 'big'), h('b', '최다 조각상'), h('span', '첫 경기 1승 먼저!')));
        } }
    ];
  }

  /* ── 튜토리얼 창 ── */
  var layer = null, idx = 0, list = null;
  function stage() { return document.getElementById('stage'); }
  function paint() {
    var p = list[idx], c = chr(p.who);
    layer.innerHTML = '';
    var dots = h('div.tt-dots');
    list.forEach(function (_, i) { dots.appendChild(h('i', { class: i === idx ? 'on' : '' })); });
    var prev = h('button.tt-nav.prev', { type: 'button', 'data-act': 'tut-prev', 'aria-label': '이전', disabled: idx === 0, html: '<svg viewBox="0 0 40 40"><path d="M27 6 11 20l16 14z" fill="currentColor"/></svg>' });
    var last = idx === list.length - 1;
    var next = h('button.tt-nav.next', { type: 'button', 'data-act': 'tut-next', 'aria-label': last ? '시작하기' : '다음', class: last ? 'go' : '',
      html: last ? '<span>시작!</span>' : '<svg viewBox="0 0 40 40"><path d="M13 6l16 14-16 14z" fill="currentColor"/></svg>' });
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    var skip = h('button.tt-skip', { type: 'button', 'data-act': 'tut-skip' }, last ? '닫기' : '건너뛰기');
    skip.addEventListener('click', close);
    var box = h('div.tt-box', { style: '--c:' + c.color + ';--d:' + c.dark, 'data-page': String(idx) },
      h('div.tt-head', h('span.tt-tag', '게임 방법 ' + (idx + 1) + ' / ' + list.length), skip),
      h('div.tt-main',
        h('div.tt-host', SL.ui.charImg(p.who, '', p.pose), h('div.tt-hname', c.name)),
        h('div.tt-right', h('h2.tt-title', p.title), h('div.tt-art', p.art()),
          h('div.tt-lines', p.lines.map(function (s) { return h('p', s); })))),
      h('div.tt-foot', prev, dots, next));
    layer.appendChild(box);
  }
  function go(d) {
    if (!layer) return;
    var n = idx + d;
    if (n < 0) return;
    if (n >= list.length) { close(); return; }
    idx = n; if (SL.audio) SL.audio.sfx('click'); paint();
  }
  function onKey(e) {
    if (!layer) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === ' ' || k === 'Enter') go(1);
    else if (k === 'ArrowLeft') go(-1);
    else if (k === 'Escape') close();
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  function onKeyUp(e) { if (layer && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); } }
  tut.isOpen = function () { return !!layer; };
  tut.open = function () {
    if (layer) return;
    hideTip();
    list = pages(); idx = 0;
    layer = h('div#tut', { role: 'dialog', 'aria-label': '게임 방법' });
    stage().appendChild(layer);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);
    paint();
  };
  function close() {
    if (!layer) return;
    mark(function (v) { v.intro = true; });
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('keyup', onKeyUp, true);
    if (layer.parentNode) layer.parentNode.removeChild(layer);
    layer = null;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    setTimeout(pump, 400);
  }
  tut.close = close;
  /* 새 게임의 탐험대 결성 화면에서: 이 반에서 아직 본 적 없으면 자동으로 연다 */
  tut.auto = function () {
    if (off() || layer || seen().intro) return;
    setTimeout(function () { if (!layer && !seen().intro && SL.screenName && SL.screenName() === 'setup') tut.open(); }, 0);
  };
  tut.titleButton = function () {
    var b = SL.ui.btn('게임 방법', 'ghost small', function () { tut.open(); }, { 'data-act': 'tutorial' });
    b.insertBefore(h('span.tt-qi', { html: '<svg viewBox="0 0 40 40" width="30" height="30"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="4"/><path d="M14 15a6 6 0 1 1 8 5.6c-1.4.6-2 1.4-2 3V25" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="31" r="2.6" fill="currentColor"/></svg>' }), b.firstChild);
    return b;
  };
  tut.teacherBtn = function (tbtn) {
    var b = tbtn('게임 방법 다시 보기', function () { SL.ui.toggleTeacher(false); tut.open(); }, 'wide');
    b.setAttribute('data-act', 'tutorial');
    return b;
  };

  /* ── 처음 한 번만 뜨는 말풍선 ── */
  var TIPS = {
    quiz: { who: 'newdong', pose: 'think', text: '손 들기 없이! 팀끼리 미니보드에 쓰거나 말로 답해요.' },
    ability: { who: 'banaroong', pose: 'happy', text: '능력을 쓸 수 있어요! 팀 카드에서 빛나는 능력 아이콘을 눌러요.' },
    item: { who: 'muam', pose: 'happy', text: '아이템을 얻었어요! 쓰고 싶을 때 팀 카드의 아이콘을 눌러요.' },
    shop: { who: 'molbing', pose: 'happy', text: '상점이 열렸어요! 조각을 쓰면 순위가 내려가니 잘 골라요.' },
    final: { who: 'molbing', pose: 'think', text: '1위와 4위, 2위와 3위가 맞붙어요. 최다 조각상 팀은 1승을 안고 시작!' }
  };
  var queue = [], tipEl = null, tipTimer = null;
  function hideTip() {
    clearTimeout(tipTimer); tipTimer = null;
    if (tipEl && tipEl.parentNode) tipEl.parentNode.removeChild(tipEl);
    tipEl = null;
  }
  function pump() {
    if (tipEl || layer || !queue.length) return;
    if (SL.video && SL.video.active) { setTimeout(pump, 800); return; }
    var id = queue.shift(), t = TIPS[id], c = chr(t.who);
    tipEl = h('div#tut-tip', { 'data-tip': id, role: 'status', style: '--c:' + c.color + ';--d:' + c.dark },
      h('div.tp-pic', SL.ui.charImg(t.who, '', t.pose)),
      h('div.tp-say', h('b', c.name), h('p', t.text)));
    stage().appendChild(tipEl);
    tipTimer = setTimeout(function () { hideTip(); setTimeout(pump, 500); }, 6000);
  }
  // 아무 곳이나 누르면 말풍선만 닫는다(그 터치는 막지 않고 원래 버튼으로 그대로 간다)
  window.addEventListener('pointerdown', function () { if (tipEl) { hideTip(); setTimeout(pump, 700); } }, true);

  /* 그 반에서 처음일 때만 띄운다. 다른 곳(상점 등)에서 SL.tutorial.tip('shop') 처럼 부른다 */
  tut.tip = function (id) {
    if (!TIPS[id] || off()) return false;
    if (seen().tips[id] || queue.indexOf(id) >= 0 || (tipEl && tipEl.getAttribute('data-tip') === id)) return false;
    mark(function (v) { v.tips[id] = true; });
    queue.push(id);
    setTimeout(pump, 0);
    return true;
  };
  /* 화면을 그린 뒤마다 불린다: 상태를 읽기만 해서 처음 일어난 일을 찾는다 */
  var itemBase = null, lastCls = null;
  tut.watch = function (name) {
    try {
      var S = SL.state, E = SL.engine;
      if (!S || SL.atTitle) return;
      var cls = SL.store.cls && SL.store.cls.id;
      var n = 0;
      (S.teams || []).forEach(function (t) { n += (t.items || []).length; });
      if (itemBase == null || cls !== lastCls) { itemBase = n; lastCls = cls; }
      else if (n > itemBase) tut.tip('item');
      itemBase = n;
      if (off()) return;
      var qc = name === 'mission' && S.cur && S.cur.q && S.cur.q.cur;
      if (qc) {
        tut.tip('quiz');
        if (S.teams.some(function (t) { return E.canAbility(t.id).ok; })) tut.tip('ability');
      }
      if (name === 'bracket') tut.tip('final');
    } catch (e) { /* 도움말 때문에 게임이 멈추면 안 된다 */ }
  };
  tut.key = key;

  SL.tutorial = tut;
})();
