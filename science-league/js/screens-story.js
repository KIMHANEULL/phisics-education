/* 화면: 타이틀 · 프롤로그 · 탐험대 결성 · 월드맵 · 스테이지 인트로 · 스테이지 클리어 */
(function () {
  var SL = window.SL, h = SL.h, E = SL.engine, ui = SL.ui, fx = SL.fx;
  var story = window.SL_STORY;
  var CHAR_IDS = ['newdong', 'molbing', 'banaroong', 'muam'];

  function logo(small) {
    var el = h('div.logo', { class: small ? 'small' : '' });
    var line = h('div.logo-main');
    story.title.split('').forEach(function (ch, i) {
      line.appendChild(ch === ' ' ? h('span.sp') : h('span.ch', { 'data-t': ch, style: 'animation-delay:' + (i * 0.06).toFixed(2) + 's' }, h('b', ch)));
    });
    el.appendChild(line);
    el.appendChild(h('div.logo-sub', h('i'), h('span', story.subtitle), h('i')));
    return el;
  }
  SL.logo = logo;

  /* ── 타이틀 ── */
  SL.screens.title = function (root) {
    var S = SL.state;
    var canResume = !!(S && S.started && S.teams.length && S.screen !== 'prologue' && S.screen !== 'setup');
    var lineup = h('div.title-cast');
    CHAR_IDS.forEach(function (id, i) { lineup.appendChild(h('div.tc.tc' + i, ui.charImg(id))); });
    var soundBtn = ui.btn('', 'ghost small', function () {
      SL.audio.setMuted(!SL.audio.muted); paintSound();
    }, { 'data-act': 'sound' });
    function paintSound() { soundBtn.innerHTML = SL.audio.muted ? '🔇 소리 꺼짐' : '🔊 소리 켜짐'; }
    paintSound();
    function newGame() {
      SL.go(function () {
        SL.state = E.newState(); SL.hud.reset(); SL.atTitle = false;
      });
    }
    var menu = h('div.title-menu',
      canResume ? ui.btn('이어 하기', 'gold huge', function () { SL.go(function () { SL.atTitle = false; }); }, { 'data-act': 'resume' }) : null,
      ui.btn('새 게임', (canResume ? 'blue' : 'gold') + ' huge', function () {
        if (canResume) ui.confirm('진행 중인 게임을 지우고 새로 시작할까요?', newGame, '새로 시작');
        else newGame();
      }, { 'data-act': 'new' }),
      h('div.title-sub', soundBtn, ui.btn('⛶ 전체화면', 'ghost small', function () { ui.fullscreen(); }, { 'data-act': 'full' }))
    );
    root.appendChild(h('div.title-wrap', logo(), lineup, menu));
    if (canResume) {
      var sid = S.cur ? S.cur.stageId : E.stageId();
      root.appendChild(h('div.title-save', '저장된 게임: ' + story.stages[sid].no + ' ' + story.stages[sid].name + ' · ' + S.teams.length + '팀'));
    }
    if (SL.store.usingFallback()) root.appendChild(h('div.title-warn', 'data/questions.js 를 찾지 못해 더미 문제로 실행 중입니다'));
  };

  /* ── 프롤로그 ── */
  SL.screens.prologue = function (root) {
    var S = SL.state;
    SL.dialog(root, story.prologue, {
      start: S.dlg, cast: ['arche'].concat(CHAR_IDS), cls: 'pro',
      onIndex: function (i) { S.dlg = i; SL.save(); },
      onDone: function () { SL.go(function () { S.screen = 'setup'; S.dlg = 0; }); }
    });
  };

  /* ── 탐험대 결성 ── */
  var draft = null; // {n, teams:[{name,char}], active, view}
  SL.screens.setup = function (root) {
    if (!draft) draft = { n: 4, teams: [0, 1, 2, 3].map(function (i) { return { name: (i + 1) + '팀', char: null }; }), active: 0, view: 'newdong' };
    var d = draft;
    function owner(charId) { for (var i = 0; i < d.n; i++) if (d.teams[i].char === charId) return i; return -1; }
    function ready() { for (var i = 0; i < d.n; i++) if (!d.teams[i].char || !d.teams[i].name.trim()) return false; return true; }
    function rerender() { SL.render(); }

    var head = h('div.setup-head', h('h1.h-title', '탐험대 결성'),
      h('div.seg', h('span', '팀 수'), [2, 3, 4].map(function (n) {
        return ui.btn(String(n), 'seg-b' + (d.n === n ? ' on' : ''), function () {
          d.n = n;
          for (var i = n; i < 4; i++) d.teams[i].char = null;
          if (d.active >= n) d.active = 0;
          rerender();
        }, { 'data-n': n });
      })));

    // 캐릭터 선택
    var roster = h('div.roster');
    CHAR_IDS.forEach(function (id) {
      var c = story.characters[id], own = owner(id);
      var pod = h('button.pod', { type: 'button', 'data-char': id, class: (d.view === id ? 'view ' : '') + (own >= 0 ? 'taken' : ''), style: '--c:' + c.color + ';--d:' + c.dark },
        h('div.pod-glow'), ui.charImg(id),
        h('div.pod-name', c.name), h('div.pod-sci', c.science),
        own >= 0 ? h('div.pod-owner', d.teams[own].name) : null);
      pod.addEventListener('click', function () {
        SL.audio.sfx('click');
        d.view = id;
        if (own < 0) {
          d.teams[d.active].char = id;
          // 다음 빈 팀으로 넘어간다
          for (var k = 1; k <= d.n; k++) { var j = (d.active + k) % d.n; if (!d.teams[j].char) { d.active = j; break; } }
        } else d.active = own;
        rerender();
      });
      roster.appendChild(pod);
    });

    // 소개 카드
    var c = story.characters[d.view];
    var card = h('div.intro-card', { style: '--c:' + c.color + ';--d:' + c.dark },
      h('div.ic-top', h('b', c.name), h('span', c.science + ' · ' + c.world)),
      h('div.ic-tag', '“' + c.tagline + '”'),
      h('p.ic-per', c.personality),
      h('p.ic-quote', c.quote),
      h('div.ic-ab', h('span.ic-ico', c.ability.icon), h('div', h('b', c.ability.name + '  ×' + SL.store.getConfig().abilityUses), h('p', c.ability.desc), h('small', '쓸 수 있는 때: ' + c.ability.when))));

    // 팀 칸
    var slots = h('div.slots.n' + d.n);
    for (var i = 0; i < d.n; i++) (function (i) {
      var t = d.teams[i], cc = t.char ? story.characters[t.char] : null;
      var input = h('input.slot-name', { type: 'text', maxlength: '8', value: t.name, 'aria-label': (i + 1) + '번째 팀 이름', 'data-slot': i });
      input.addEventListener('input', function () { t.name = input.value; go.disabled = !ready(); });
      input.addEventListener('click', function (e) { e.stopPropagation(); });
      var slot = h('div.slot', { class: (d.active === i ? 'active ' : '') + (cc ? 'has' : ''), 'data-slot': i, style: cc ? '--c:' + cc.color + ';--d:' + cc.dark : '' },
        h('div.slot-no', String(i + 1)),
        h('div.slot-pic', cc ? ui.charImg(t.char) : h('span', '?')),
        h('div.slot-mid', input, h('div.slot-char', cc ? cc.name : '캐릭터를 골라 주세요')),
        cc ? ui.btn('✕', 'ghost tiny', function (e) { e.stopPropagation(); t.char = null; d.active = i; rerender(); }, { 'aria-label': '캐릭터 선택 취소' }) : null);
      slot.addEventListener('click', function () { d.active = i; rerender(); });
      slots.appendChild(slot);
    })(i);

    var go = ui.btn('출발! ▶', 'gold huge', function () {
      if (!ready()) return;
      var list = d.teams.slice(0, d.n).map(function (t) { return { name: t.name.trim().slice(0, 8), char: t.char }; });
      draft = null;
      SL.go(function () {
        E.createTeams(list);
        SL.hud.reset();
        SL.state.stageIdx = 0; SL.state.mapFrom = -1; SL.state.screen = 'map';
      });
    }, { 'data-act': 'depart' });
    go.disabled = !ready();

    root.appendChild(h('div.setup', head, h('div.setup-mid', roster, card), h('div.setup-bottom', slots, go)));
  };

  /* ── 월드맵 ── */
  var NODES = [ // 지도 위 다섯 지역 좌표
    { id: 's1', x: 250, y: 610 }, { id: 's2', x: 640, y: 420 }, { id: 's3', x: 1040, y: 600 },
    { id: 's4', x: 1430, y: 410 }, { id: 'final', x: 1700, y: 630 }
  ];
  var START = { x: 60, y: 800 };
  function nodeArt(id) {
    switch (id) {
      case 's1': return '<circle r="96" fill="#0c5a4b"/><circle cx="-36" cy="10" r="40" fill="#128064"/><circle cx="34" cy="-4" r="50" fill="#19a078"/><rect x="26" y="30" width="14" height="50" fill="#06302f"/><rect x="-42" y="36" width="12" height="44" fill="#06302f"/><circle cx="-6" cy="-40" r="26" fill="#22c58f"/><path d="M-70,70 Q0,40 70,70 L60,96 H-60z" fill="#06302f"/>';
      case 's2': return '<circle r="96" fill="#3a1c78"/><path d="M-16,-70 h32 v44 l44,74 a10,10 0 0 1 -9,16 h-102 a10,10 0 0 1 -9,-16 l44,-74z" fill="#e9e4ff" opacity=".25" stroke="#d6ccff" stroke-width="6"/><path d="M-40,10 h80 l20,38 a10,10 0 0 1 -9,16 h-102 a10,10 0 0 1 -9,-16z" fill="#5eead4"/><circle cx="-10" cy="-10" r="8" fill="#5eead4"/><circle cx="12" cy="-34" r="6" fill="#f472b6"/>';
      case 's3': return '<circle r="96" fill="#0b2a78"/><path d="M-50,80 l10,-44 h80 l10,44z" fill="#1746b3"/><path d="M-36,36 l8,-44 h56 l8,44z" fill="#1e5ad8"/><path d="M-24,-8 l6,-40 h36 l6,40z" fill="#1746b3"/><path d="M-20,-48 l20,-40 l20,40z" fill="#ff8a1f"/><ellipse rx="92" ry="22" fill="none" stroke="#7cb4ff" stroke-width="5" stroke-dasharray="14 10"/>';
      case 's4': return '<circle r="96" fill="#5c2410"/><path d="M-84,60 L-20,-50 L16,-50 L84,60z" fill="#3a120c"/><path d="M-20,-50 L16,-50 L26,-30 L4,-38 L-8,-20 L-18,-36 L-34,-28z" fill="#ff7a1a"/><circle cx="0" cy="-66" r="20" fill="#ff7a1a" opacity=".5"/><path d="M-90,60 q90,-18 180,0 v40 h-180z" fill="#8f4a1c"/>';
      default: return '<circle r="96" fill="#2a1670"/><polygon points="0,-74 44,-26 30,54 0,80 -34,50 -44,-22" fill="#67e8f9" stroke="#fff" stroke-width="5"/><polygon points="0,-74 44,-26 4,-12" fill="#fff" opacity=".7"/><polygon points="4,-12 44,-26 30,54 0,80" fill="#a855f7" opacity=".5"/>';
    }
  }
  SL.screens.map = function (root) {
    var S = SL.state, cur = S.stageIdx, from = S.mapFrom;
    var pts = [START].concat(NODES);
    // 길: 부드러운 곡선
    var d = 'M' + pts[0].x + ',' + pts[0].y;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], mx = (a.x + b.x) / 2;
      d += ' C' + mx + ',' + a.y + ' ' + mx + ',' + b.y + ' ' + b.x + ',' + b.y;
    }
    var svgNodes = '';
    NODES.forEach(function (n, i) {
      var st = story.stages[n.id], state = S.done[n.id] ? 'done' : (i === cur ? 'cur' : (i < cur ? 'done' : 'locked'));
      svgNodes += '<g class="node ' + state + '" data-node="' + n.id + '" transform="translate(' + n.x + ',' + n.y + ')">' +
        '<ellipse cy="96" rx="120" ry="26" fill="#000" opacity=".45"/>' +
        '<circle class="ring" r="118" fill="none" stroke="#fde047" stroke-width="8" stroke-dasharray="26 16"/>' +
        '<circle r="106" fill="#0b0824" stroke="#fff" stroke-width="8"/><g clip-path="url(#node-clip)"><g class="art">' + nodeArt(n.id) + '</g></g>' +
        (state === 'locked' ? '<circle r="100" fill="#06051a" opacity=".78"/><g class="lock"><rect x="-30" y="-10" width="60" height="50" rx="10" fill="#cbd5e1"/><path d="M-18,-10 v-18 a18,18 0 0 1 36,0 v18" fill="none" stroke="#cbd5e1" stroke-width="10"/><circle cy="14" r="7" fill="#0b0824"/></g>' : '') +
        (state === 'done' ? '<g transform="translate(74,-78)"><circle r="34" fill="#22c55e" stroke="#fff" stroke-width="6"/><path d="M-15,0 l10,11 l20,-22" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>' : '') +
        '</g>';
    });
    var map = h('div.map', {
      html: '<svg viewBox="0 0 1920 900" class="map-svg" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><clipPath id="node-clip"><circle r="98"/></clipPath></defs>' +
        '<path d="' + d + '" fill="none" stroke="#0b0824" stroke-width="44" stroke-linecap="round"/>' +
        '<path id="map-path" d="' + d + '" fill="none" stroke="#3b3486" stroke-width="30" stroke-linecap="round"/>' +
        '<path class="road-dash" d="' + d + '" fill="none" stroke="#fde047" stroke-width="7" stroke-linecap="round" stroke-dasharray="4 34"/>' +
        svgNodes + '</svg>'
    });
    // 지역 이름표
    NODES.forEach(function (n, i) {
      var st = story.stages[n.id], locked = !(S.done[n.id] || i <= cur);
      map.appendChild(h('div.node-label', { class: (i === cur ? 'cur ' : '') + (locked ? 'locked' : ''), style: 'left:' + n.x + 'px;top:' + (n.y + 158) + 'px' },
        h('small', st.no), h('b', st.name)));
    });
    // 팀 말
    var tokens = h('div.tokens');
    var tokenEls = S.teams.map(function (t, i) {
      var c = E.charOf(t);
      var el = h('div.token', { style: '--c:' + c.color, 'data-tid': t.id }, h('div.tk-base'), ui.charImg(t.char), h('div.tk-name', t.name));
      tokens.appendChild(el);
      return el;
    });
    map.appendChild(tokens);
    root.appendChild(map);

    var pathEl = map.querySelector('#map-path');
    var total = pathEl.getTotalLength();
    // 각 지점의 길이 위치 찾기(가장 가까운 점)
    var lens = pts.map(function (p) {
      var best = 0, bd = 1e9;
      for (var l = 0; l <= total; l += 6) {
        var q = pathEl.getPointAtLength(l), dd = (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y);
        if (dd < bd) { bd = dd; best = l; }
      }
      return best;
    });
    function place(len) {
      tokenEls.forEach(function (el, i) {
        var n = tokenEls.length, off = (i - (n - 1) / 2) * 92;
        var p = pathEl.getPointAtLength(SL.clamp(len, 0, total));
        el.style.left = (p.x + off) + 'px'; el.style.top = (p.y + 16) + 'px';
      });
    }
    var target = lens[cur + 1], startLen = lens[SL.clamp(from + 1, 0, pts.length - 1)];
    var stage = story.stages[E.ORDER[cur]];
    var enter = ui.btn('▶ ' + stage.name + ' 입장', 'gold huge map-enter', function () {
      SL.go(function () { E.enterStage(E.ORDER[cur]); });
    }, { 'data-act': 'enter', 'data-primary': true });
    var panel = h('div.map-panel', h('div', h('small', stage.no + ' · ' + stage.mission), h('b', stage.name), h('p', stage.blurb)), enter);
    root.appendChild(panel);
    root.appendChild(h('div.map-title', h('b', 'WORLD MAP'), h('span', '에너지 조각을 모아 코어 아레나로!')));

    if (from !== cur && startLen !== target) {
      // 말 이동 연출
      place(startLen);
      panel.classList.add('wait');
      var t0 = null, dur = 1700, lastStep = 0;
      tokens.classList.add('moving');
      ui.later(function () {
        ui.frame(function (now) {
          if (t0 == null) t0 = now;
          var k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          place(startLen + (target - startLen) * e);
          if (now - lastStep > 220) { lastStep = now; SL.audio.sfx('step'); }
          if (k >= 1) {
            tokens.classList.remove('moving'); panel.classList.remove('wait');
            S.mapFrom = cur; SL.save();
            return false;
          }
        });
      }, 500);
    } else place(target);
  };

  /* ── 스테이지 인트로 대화 ── */
  SL.screens.intro = function (root) {
    var S = SL.state, sid = S.cur.stageId, st = story.stages[sid];
    var banner = h('div.stage-banner', h('small', st.no), h('b', st.name), h('span', st.mission));
    root.appendChild(banner);
    SL.dialog(root, story.stageIntro[sid] || [], {
      start: S.dlg,
      onIndex: function (i) { S.dlg = i; SL.save(); },
      onDone: function () { SL.go(function () { E.afterIntro(); }); }
    });
  };

  /* ── 스테이지 클리어 ── */
  SL.screens.clear = function (root) {
    var S = SL.state, c = S.cur, sid = c.stageId, st = story.stages[sid], line = story.stageClear[sid];
    var host = st.host;
    var rows = h('div.clear-rank');
    E.sorted().forEach(function (t, i) {
      var cc = E.charOf(t), before = c.clear.before[t.id], after = c.clear.after[t.id], gained = t.score - (c.startScores[t.id] || 0);
      var move = before > after ? h('span.mv.up', '▲' + (before - after)) : before < after ? h('span.mv.down', '▼' + (after - before)) : h('span.mv.same', '–');
      rows.appendChild(h('div.cr-row', { style: '--c:' + cc.color + ';--d:' + cc.dark + ';animation-delay:' + (0.3 + i * 0.15) + 's' },
        h('span.cr-rank', String(after)), h('div.cr-pic', ui.charImg(t.char)), h('b.cr-name', t.name), move,
        h('span.cr-gain', (gained >= 0 ? '+' : '') + gained), h('span.cr-score', h('i.gem'), String(t.score))));
    });
    var gifts = h('div.clear-gifts');
    if (c.clear.gifts.length) {
      gifts.appendChild(h('small', '추격 아이템'));
      c.clear.gifts.forEach(function (g) {
        var it = story.items[g.item];
        gifts.appendChild(h('div.gift', h('span.g-ico', it.icon), h('div', h('b', E.team(g.tid).name + ' ← ' + it.name), h('p', it.desc))));
      });
    }
    var hostBox = h('div.clear-host', ui.charImg(host),
      h('div.say', { style: '--c:' + story.characters[host].color }, h('b', story.characters[host].name), h('p', line ? line.text : '')));
    var next = ui.btn('지도로 ▶', 'gold huge', function () { SL.go(function () { E.toMap(); }); }, { 'data-act': 'to-map', 'data-primary': true });
    root.appendChild(h('div.clear',
      h('div.clear-title', h('small', st.no + ' · ' + st.name), h('b', 'STAGE CLEAR!')),
      h('div.clear-body', hostBox, h('div.clear-right', rows, gifts)), next));
    if (!c.clear.seen) {
      c.clear.seen = true; SL.save();
      SL.audio.sfx('clear'); fx.flash('gold');
      ui.later(function () { fx.burst(960, 200, ['#fde047', '#fff', '#67e8f9', '#f472b6'], 40); }, 250);
    }
  };
})();
