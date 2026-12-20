/* 조각 상점(스테이지 클리어 → 상점 → 지도) · 최다 조각상 안내 · 관리 화면 설정 칸
 * 규칙(가격·한도·되돌리기·기록)은 js/engine.js 의 E.shop* / E.canBuy / E.shopBuy, 최다 조각상은 E.buildBracket·applyPerk.
 * 이 파일은 화면만 그린다. 게임 화면(index.html)과 관리 화면(admin.html)이 함께 읽는다(관리 화면에는 SL.ui 가 없다).
 */
(function () {
  var SL = window.SL, E = SL.engine, h = SL.h;
  var story = window.SL_STORY;
  var shop = {};

  /* 상품 표시 정보 {icon, name, desc}. 능력 +1회는 그 팀 캐릭터의 능력 이름으로 */
  shop.info = function (key, team) {
    if (key === 'ability') {
      var ab = team ? E.abilityOf(team) : null;
      return { icon: ab ? ab.icon : '✨', name: '능력 +1회', desc: (ab ? ab.name + ' ' : '') + '사용 횟수 +1 (최대 ' + SL.store.LIMITS.ability + '회)' };
    }
    var it = story.items[key];
    return { icon: it.icon, name: it.name, desc: it.desc };
  };

  /* 이 팀이 price 를 쓰면 몇 위가 되는지 */
  function rankAfter(tid, price) {
    var sc = {};
    SL.state.teams.forEach(function (t) { sc[t.id] = t.score - (t.id === tid ? price : 0); });
    return E.ranks(sc)[tid];
  }
  /* 조각이 가장 많은 팀인지(동점 포함) — 최다 조각상 후보 */
  function isTop(tid, scores) {
    var t = SL.state.teams, max = Math.max.apply(null, t.map(function (x) { return scores ? scores[x.id] : x.score; }));
    return (scores ? scores[tid] : E.team(tid).score) === max;
  }

  /* ── 상점 화면 ── */
  if (SL.screens) SL.screens.shop = function (root) {
    var ui = SL.ui, fx = SL.fx, S = SL.state, c = S.cur, C = SL.store.getConfig();
    var sid = c.stageId, st = story.stages[sid];
    var ranks = E.ranks();
    // 선택한 팀: 처음에는 조각이 가장 적은 팀부터(차례 진행)
    var order = S.teams.slice().sort(function (a, b) { return a.score - b.score || a.id - b.id; }).map(function (t) { return t.id; });
    if (c.shop.sel == null || !E.team(c.shop.sel)) c.shop.sel = order[0];
    var sel = E.team(c.shop.sel);
    var perkOn = C.perkOn && C.perkWins > 0;

    // 팀 카드(누르면 그 팀 차례)
    var teams = h('div.shop-teams');
    S.teams.forEach(function (t) {
      var cc = E.charOf(t), ab = E.abilityOf(t);
      var card = h('button.shop-team', { type: 'button', 'data-shop-team': t.id, class: t.id === sel.id ? 'on' : '', style: '--c:' + cc.color + ';--d:' + cc.dark },
        h('span.st-rank', { 'data-rank': ranks[t.id] }, ranks[t.id] + '위'),
        h('div.st-pic', ui.charImg(t.char)),
        h('div.st-mid', h('b', t.name),
          h('div.st-score', h('i.gem'), h('span', { 'data-score': '' }, String(t.score))),
          h('div.st-own', h('span', ab.icon + ' ×' + t.abilityLeft), h('span', { 'data-items': t.items.length },
            t.items.length ? t.items.map(function (x) { return story.items[x].icon; }).join('') : '아이템 없음'), h('small', t.items.length + '/' + C.shopMaxItems))),
        perkOn && isTop(t.id) ? h('span.st-top', '◆ 최다') : null);
      card.addEventListener('click', function () { SL.audio.sfx('click'); c.shop.sel = t.id; SL.commit(); });
      teams.appendChild(card);
    });

    // 상품
    var goods = h('div.shop-goods');
    E.shopList().forEach(function (g) {
      var inf = shop.info(g.key, sel), chk = E.canBuy(sel.id, g.key);
      var after = chk.ok ? rankAfter(sel.id, g.price) : null, drop = after != null && after > ranks[sel.id];
      var loseTop = chk.ok && perkOn && isTop(sel.id) && !(function () {
        var sc = {}; S.teams.forEach(function (t) { sc[t.id] = t.score - (t.id === sel.id ? g.price : 0); }); return isTop(sel.id, sc);
      })();
      var b = h('button.shop-good', { type: 'button', 'data-buy': g.key, class: chk.ok ? '' : 'off', 'aria-disabled': chk.ok ? 'false' : 'true' },
        h('span.sg-ico', inf.icon), h('b.sg-name', inf.name), h('p.sg-desc', inf.desc),
        h('span.sg-price', h('i.gem'), String(g.price)),
        chk.ok ? h('small.sg-after', { class: drop || loseTop ? 'warn' : '' },
          (drop ? '사면 ' + ranks[sel.id] + '위 → ' + after + '위' : '사도 ' + ranks[sel.id] + '위 그대로') + (loseTop ? ' · 최다 조각상 놓침' : ''))
          : h('small.sg-why', chk.why));
      b.addEventListener('click', function () {
        if (ui.justSwitched()) return;
        var at = SL.where(), r = E.shopBuy(sel.id, g.key);
        if (!r.ok) { SL.audio.sfx('bad'); return ui.toast(r.why); }
        SL.audio.sfx('register');
        ui.toast(sel.name + ' — ' + inf.name + ' 구입 (−' + r.price + ')');
        var rect = b.getBoundingClientRect(), sr = document.getElementById('stage').getBoundingClientRect(), k = sr.width / 1920 || 1;
        fx.burst((rect.left + rect.width / 2 - sr.left) / k, (rect.top - sr.top) / k + 40, ['#fde047', '#fff', '#67e8f9'], 18);
        if (SL.where() === at) SL.commit();
      });
      goods.appendChild(b);
    });

    // 이번 상점의 구입 기록
    var log = S.shopLog.filter(function (x) { return x.stage === sid && x.at >= (c.shop.opened || 0); });
    var logEl = h('div.shop-log', h('small', '구입 기록'),
      log.length ? log.slice(-6).map(function (x) {
        var t = E.team(x.tid); return h('span', (t ? t.name : '?') + ' ' + shop.info(x.key, t).icon + ' −' + x.price);
      }) : h('span.none', '아직 없음'),
      log.length ? h('em', '잘못 샀으면 교사 메뉴(T) ↩ 되돌리기') : null);

    var nextBtn = ui.btn('다음 팀 ▶', 'blue', function () {
      var i = order.indexOf(sel.id); c.shop.sel = order[(i + 1) % order.length]; SL.commit();
    }, { 'data-act': 'shop-next' });
    var close = ui.btn('상점 닫기 ▶', 'gold huge', function () { SL.go(function () { E.shopClose(); }); }, { 'data-act': 'shop-close', 'data-primary': true });

    root.appendChild(h('div.shop',
      h('div.shop-head', h('div.shop-title', h('small', st.no + ' · ' + st.name + ' 클리어'), h('b', '🛒 조각 상점')),
        h('p.shop-warn', { 'data-shop-warn': '' }, '⚠ 조각을 쓰면 FINAL 대진 순위(시드)가 내려갈 수 있습니다' +
          (perkOn ? ' · FINAL 시작 때 조각 1위 팀은 「최다 조각상 +1승」' : ''))),
      h('div.shop-body', teams, h('div.shop-right',
        h('div.shop-turn', h('b', sel.name), h('span', ' 차례 — 살 것을 누르세요'), nextBtn), goods, logEl)),
      close));

    if (!c.shop.seen) {
      c.shop.seen = true; SL.save();
      SL.audio.sfx('item');
      if (SL.tutorial && SL.tutorial.tip) { try { SL.tutorial.tip('shop'); } catch (e) { console.error(e); } }
    }
  };

  /* ── 교사 메뉴: [상점 건너뛰기] (ui.js 의 진행 줄에서 부른다) ── */
  shop.teacherButtons = function (row, tbtn) {
    var S = SL.state, ui = SL.ui;
    if (S.screen === 'shop' || (S.screen === 'clear' && E.shopWanted())) {
      var b = tbtn('⏭ 상점 건너뛰기 (지도로)', function () { ui.toggleTeacher(false); SL.go(function () { E.shopClose(); }); }, 'wide');
      b.setAttribute('data-act', 'shop-skip');
      row.appendChild(b);
    }
  };

  /* ── 대진표: 최다 조각상 표시(screens-final.js 의 팀 줄에서 부른다) ── */
  shop.perkTag = function (m, side) {
    var p = m.perk;
    if (!p) return null;
    if (p.side === side && p.n > 0) return h('span.br-perk', { 'data-perk': side }, '◆ 최다 조각상 +' + p.n + '승');
    if (p.side === side && p.why === 'need1') return h('span.br-perk.off', { 'data-perk-off': side, title: '1판 1선승에서는 머리 승을 주지 않습니다' }, '◆ 최다 조각상 (1선승이라 +승 없음)');
    if (p.why === 'cancel' && side === 1) return h('span.br-perk.off', { 'data-perk-cancel': '' }, '◆ 둘 다 최다 조각상 — 머리 승 없음');
    return null;
  };

  /* ── 관리 화면 [게임 설정]의 상점 칸 (admin.js 에서 부른다) ── */
  shop.adminPanel = function (C, save, numInput) {
    var p = h('div.panel', { 'data-panel': 'shop' }, h('h3', '조각 상점 · 최다 조각상'));
    function check(key, label, note) {
      var i = h('input', { type: 'checkbox', checked: !!C[key], 'data-cfg': key });
      i.addEventListener('change', function () { C[key] = i.checked; save(); });
      return h('div.row', h('label.l', label), h('label', i, ' ' + note));
    }
    p.appendChild(check('shopOn', '상점 사용', '켜기 (S1~S3 클리어 뒤에 열림. FINAL 직전에는 열지 않음)'));
    var pr = h('div.row', h('label.l', '가격 (조각)'));
    E.SHOP_KEYS.forEach(function (k) {
      var name = k === 'ability' ? '능력 +1회' : story.items[k].name;
      pr.appendChild(h('label', name + ' ', numInput(C.shopPrices[k], function (v) { C.shopPrices[k] = v; }, { min: 0, max: 5000, step: 10, 'data-cfg': 'shop-' + k }, name + ' 가격')));
    });
    p.appendChild(pr);
    p.appendChild(check('shopMagnet', '에너지 자석 팔기', '켜기 (세고 얄미운 아이템이라 기본은 꺼짐)'));
    p.appendChild(h('div.row', h('label.l', '팀당 아이템 최대'), numInput(C.shopMaxItems, function (v) { C.shopMaxItems = v; }, { min: 1, max: 10, 'data-cfg': 'shopMaxItems' }, '팀당 아이템 최대'), h('span', '개 (상점에서 살 때만 막음. 능력은 ' + SL.store.LIMITS.ability + '회까지)')));
    p.appendChild(check('perkOn', '최다 조각상 머리 승', '켜기 (FINAL 시작 때 조각 1위 팀이 첫 경기를 +승 안고 시작. 동점이면 모두, 맞붙으면 서로 없음)'));
    p.appendChild(h('div.row', h('label.l', '머리 승수'), numInput(C.perkWins, function (v) { C.perkWins = v; }, { min: 0, max: 1, 'data-cfg': 'perkWins' }, '최다 조각상 머리 승수'), h('span', '승 (0~1. 1판 1선승이면 주지 않음)')));
    return p;
  };

  SL.shop = shop;
})();
