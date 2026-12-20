/* 배경 장면: 지역별로 SVG 레이어를 직접 그린다. 컷신·코어 장면은 여러 겹(하늘·먼 세계·코어·가까운 세계·전경)으로 쌓고
 * 천천히 움직이는 카메라를 얹는다. data/assets.js 의 story 그림이 있으면 그 그림을 배경으로 쓴다. */
(function () {
  var SL = window.SL;
  var SC = {};

  /* 장면마다 같은 모양이 나오도록 고정 난수 */
  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function stars(seed, n, yMax, color) {
    var r = rng(seed), out = '';
    for (var i = 0; i < n; i++) {
      var x = r() * 1920, y = r() * yMax, rad = 0.8 + r() * 2.4;
      out += '<circle class="tw" style="animation-delay:' + (-r() * 5).toFixed(2) + 's" cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + rad.toFixed(1) + '" fill="' + (color || '#fff') + '"/>';
    }
    return out;
  }
  function svg(inner) {
    return '<svg class="scene" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>';
  }
  /* 떠다니는 입자(HTML). kind 별 모양·움직임은 CSS 에서. 「연출 줄이기」가 켜져 있으면 만들지 않는다 */
  function motes(kind, n, seed) {
    if (SL.art.low) return '';
    var r = rng(seed), out = '<div class="motes m-' + kind + '">';
    for (var i = 0; i < n; i++) {
      var size = 6 + r() * 16;
      out += '<i style="left:' + (r() * 100).toFixed(1) + '%;top:' + (r() * 100).toFixed(1) + '%;width:' + size.toFixed(0) + 'px;height:' + size.toFixed(0) +
        'px;animation-duration:' + (7 + r() * 11).toFixed(1) + 's;animation-delay:' + (-r() * 18).toFixed(1) + 's"></i>';
    }
    return out + '</div>';
  }

  /* 숨의 숲 */
  function forest() {
    var r = rng(11), far = '', mid = '', front = '', shrooms = '';
    for (var i = 0; i < 26; i++) {
      var x = i * 80 - 20 + r() * 40, hgt = 240 + r() * 200;
      far += '<ellipse cx="' + x + '" cy="' + (760 - hgt / 2) + '" rx="' + (90 + r() * 60) + '" ry="' + hgt / 1.6 + '" fill="#0d4a4a"/>';
    }
    for (i = 0; i < 12; i++) {
      x = i * 175 - 40 + r() * 70; hgt = 420 + r() * 260;
      var w = 26 + r() * 22;
      mid += '<rect x="' + (x - w / 2) + '" y="' + (900 - hgt) + '" width="' + w + '" height="' + hgt + '" rx="12" fill="#06302f"/>' +
        '<circle cx="' + x + '" cy="' + (900 - hgt) + '" r="' + (120 + r() * 70) + '" fill="#0f6b55"/>' +
        '<circle cx="' + (x - 80) + '" cy="' + (960 - hgt) + '" r="' + (80 + r() * 40) + '" fill="#0c5a4b"/>' +
        '<circle cx="' + (x + 85) + '" cy="' + (950 - hgt) + '" r="' + (85 + r() * 40) + '" fill="#128064"/>' +
        '<circle cx="' + (x + 20) + '" cy="' + (860 - hgt) + '" r="' + (60 + r() * 30) + '" fill="#19a078" opacity=".55"/>';
    }
    for (i = 0; i < 9; i++) {
      x = 60 + i * 230 + r() * 90;
      var c = ['#5eead4', '#fde047', '#f0abfc'][i % 3], s = 0.7 + r() * 0.9, y = 960 + r() * 50;
      shrooms += '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><rect x="-9" y="-40" width="18" height="48" rx="8" fill="#d9f7ee"/>' +
        '<path d="M-46,-36 Q0,-110 46,-36 Q0,-22 -46,-36Z" fill="' + c + '"/><circle cx="-14" cy="-60" r="6" fill="#fff" opacity=".8"/><circle cx="14" cy="-48" r="4" fill="#fff" opacity=".8"/>' +
        '<ellipse cx="0" cy="-50" rx="70" ry="50" fill="' + c + '" opacity=".16"/></g>';
    }
    for (i = 0; i < 16; i++) {
      x = i * 130 - 30 + r() * 50;
      front += '<ellipse cx="' + x + '" cy="1090" rx="' + (110 + r() * 60) + '" ry="' + (90 + r() * 70) + '" fill="#031b1c"/>';
    }
    return svg(
      '<defs><linearGradient id="fo-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#031425"/><stop offset=".55" stop-color="#0a3b46"/><stop offset="1" stop-color="#11684f"/></linearGradient>' +
      '<radialGradient id="fo-moon"><stop offset="0" stop-color="#eafff4"/><stop offset=".7" stop-color="#b6f5d8"/><stop offset="1" stop-color="#7be0b8"/></radialGradient></defs>' +
      '<rect width="1920" height="1080" fill="url(#fo-sky)"/>' + stars(1, 90, 520) +
      '<circle cx="1500" cy="230" r="260" fill="#8ff5cf" opacity=".10"/><circle cx="1500" cy="230" r="190" fill="#8ff5cf" opacity=".12"/><circle cx="1500" cy="230" r="130" fill="url(#fo-moon)"/>' +
      '<circle cx="1455" cy="200" r="22" fill="#9be8c8" opacity=".6"/><circle cx="1540" cy="270" r="14" fill="#9be8c8" opacity=".6"/>' +
      '<g class="lay l1">' + far + '<rect y="720" width="1920" height="400" fill="#0d4a4a"/></g>' +
      '<g class="lay l2">' + mid + '<rect x="-100" y="880" width="2200" height="220" fill="#06302f"/></g>' +
      '<g class="lay l3">' + shrooms + front + '</g>'
    ) + motes('firefly', 18, 5) + motes('leaf', 9, 6);
  }

  /* 플라스크 군도 */
  function lab() {
    var r = rng(23), isl = '', waves = '';
    function flask(x, y, s, c) {
      return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')">' +
        '<path d="M-22,-190 h44 v70 l62,104 a16,16 0 0 1 -14,26 h-140 a16,16 0 0 1 -14,-26 l62,-104z" fill="#e9e4ff" opacity=".16" stroke="#d6ccff" stroke-width="6"/>' +
        '<path d="M-52,-60 h104 l32,54 a16,16 0 0 1 -14,26 h-140 a16,16 0 0 1 -14,-26z" fill="' + c + '" opacity=".85"/>' +
        '<ellipse cx="0" cy="-60" rx="52" ry="9" fill="#fff" opacity=".45"/><rect x="-30" y="-204" width="60" height="16" rx="8" fill="#d6ccff"/>' +
        '<circle cx="-20" cy="-25" r="7" fill="#fff" opacity=".6"/><circle cx="18" cy="-8" r="5" fill="#fff" opacity=".6"/>' +
        '<ellipse cx="0" cy="-40" rx="120" ry="110" fill="' + c + '" opacity=".12"/></g>';
    }
    function island(x, y, w, cols) {
      var s = '<ellipse cx="' + x + '" cy="' + (y + 16) + '" rx="' + (w * 0.62) + '" ry="20" fill="#5eead4" opacity=".25"/>' +
        '<path d="M' + (x - w / 2) + ',' + y + ' q' + (w * 0.25) + ',-70 ' + (w / 2) + ',-70 q' + (w * 0.25) + ',0 ' + (w / 2) + ',70z" fill="#2a1a5e"/>' +
        '<path d="M' + (x - w / 2) + ',' + y + ' q' + (w * 0.25) + ',-70 ' + (w / 2) + ',-70 q' + (w * 0.1) + ',0 ' + (w * 0.2) + ',22 q-' + (w * 0.3) + ',10 -' + (w * 0.7) + ',48z" fill="#3b2580"/>';
      cols.forEach(function (c, i) {
        s += flask(x - w * 0.22 + i * w * 0.3 + r() * 10, y - 52 + (i % 2) * 8, 0.75 + r() * 0.5, c);
      });
      return s;
    }
    isl += '<g class="bob" style="animation-delay:-1s">' + island(330, 760, 420, ['#5eead4', '#f472b6']) + '</g>';
    isl += '<g class="bob" style="animation-delay:-3s">' + island(1560, 720, 480, ['#a3e635', '#5eead4', '#c084fc']) + '</g>';
    var isl2 = '<g opacity=".7">' + island(880, 640, 260, ['#f472b6']) + island(1180, 610, 200, ['#fde047']) + '</g>';
    for (var i = 0; i < 6; i++) {
      var y = 780 + i * 52, c = ['#1b4f8f', '#1a6a9a', '#1583a0', '#12989f', '#0fa79b', '#0b6f78'][i];
      waves += '<path class="wave" style="animation-duration:' + (7 + i * 2) + 's" d="M-200,' + y + ' q60,-26 120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 t120,0 V1100 H-200z" fill="' + c + '"/>';
    }
    return svg(
      '<defs><linearGradient id="la-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e0630"/><stop offset=".5" stop-color="#3a1c78"/><stop offset=".8" stop-color="#7a3fa0"/><stop offset="1" stop-color="#1a6a9a"/></linearGradient></defs>' +
      '<rect width="1920" height="1080" fill="url(#la-sky)"/>' + stars(2, 110, 600, '#e9d5ff') +
      '<path d="M0,260 Q480,120 960,250 T1920,200" stroke="#5eead4" stroke-width="70" fill="none" opacity=".10"/>' +
      '<path d="M0,340 Q520,200 1000,330 T1920,300" stroke="#f472b6" stroke-width="50" fill="none" opacity=".10"/>' +
      '<circle cx="300" cy="210" r="90" fill="#f5d0fe" opacity=".85"/><circle cx="270" cy="190" r="90" fill="#3a1c78" opacity=".0"/><circle cx="340" cy="180" r="18" fill="#e9b8f5"/>' +
      '<g class="lay l1">' + isl2 + '</g>' +
      '<g class="lay l2">' + waves.slice(0) + '</g>' +
      '<g class="lay l3">' + isl + '</g>'
    ) + motes('bubble', 22, 7) + motes('drop', 6, 8);
  }

  /* 인과의 탑 */
  function tower() {
    var r = rng(37), grid = '', blocks = '', far = '';
    for (var i = -12; i <= 12; i++) grid += '<line x1="960" y1="640" x2="' + (960 + i * 260) + '" y2="1080" stroke="#3b82f6" stroke-width="3" opacity=".35"/>';
    for (i = 0; i < 8; i++) { var y = 660 + i * i * 7 + i * 10; grid += '<line x1="0" y1="' + y + '" x2="1920" y2="' + y + '" stroke="#3b82f6" stroke-width="3" opacity="' + (0.15 + i * 0.05) + '"/>'; }
    for (i = 0; i < 14; i++) {
      var x = i * 150 + r() * 60, h = 120 + r() * 260, w = 70 + r() * 60;
      far += '<rect x="' + x + '" y="' + (660 - h) + '" width="' + w + '" height="' + h + '" fill="#0c2a6e"/>';
      for (var k = 0; k < 4; k++) far += '<rect x="' + (x + 12 + (k % 2) * 30) + '" y="' + (680 - h + Math.floor(k / 2) * 40 + r() * 30) + '" width="14" height="18" fill="#60a5fa" opacity=".5"/>';
    }
    var tx = 1500, ty = 900;
    for (i = 0; i < 9; i++) {
      var bw = 330 - i * 26, bh = 86;
      var by = ty - (i + 1) * bh, off = (i % 2 ? 14 : -14);
      blocks += '<path d="M' + (tx - bw / 2 + off) + ',' + (by + bh) + ' l18,-' + bh + ' h' + (bw - 36) + ' l18,' + bh + 'z" fill="' + (i % 2 ? '#1746b3' : '#1e5ad8') + '" stroke="#071a52" stroke-width="6"/>' +
        '<path d="M' + (tx - bw / 2 + off + 18) + ',' + by + ' h' + (bw - 36) + ' l-6,14 h-' + (bw - 48) + 'z" fill="#7cb4ff" opacity=".7"/>';
      for (k = 0; k < 3; k++) blocks += '<rect x="' + (tx + off - 60 + k * 50) + '" y="' + (by + 30) + '" width="22" height="34" rx="11" fill="#ffd27a"/>';
    }
    blocks += '<path d="M' + (tx - 50) + ',' + (ty - 9 * 86) + ' l50,-130 l50,130z" fill="#ff8a1f" stroke="#071a52" stroke-width="6"/><circle cx="' + tx + '" cy="' + (ty - 9 * 86 - 150) + '" r="22" fill="#fff"/><circle cx="' + tx + '" cy="' + (ty - 9 * 86 - 150) + '" r="60" fill="#7cb4ff" opacity=".25"/>';
    var rings = '<g class="spin" style="transform-origin:' + tx + 'px 420px"><ellipse cx="' + tx + '" cy="420" rx="330" ry="80" fill="none" stroke="#7cb4ff" stroke-width="5" stroke-dasharray="30 22" opacity=".7"/></g>' +
      '<ellipse cx="' + tx + '" cy="600" rx="400" ry="96" fill="none" stroke="#ff8a1f" stroke-width="4" stroke-dasharray="6 20" opacity=".6"/>';
    var arcs = '<path d="M80,900 Q420,180 760,900" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="4 26" stroke-linecap="round" opacity=".45"/>' +
      '<path d="M200,900 Q640,380 1080,900" fill="none" stroke="#7cb4ff" stroke-width="5" stroke-dasharray="4 26" stroke-linecap="round" opacity=".4"/>' +
      '<circle cx="420" cy="540" r="26" fill="#ff8a1f"/><circle cx="412" cy="532" r="8" fill="#ffd9a8"/>';
    return svg(
      '<defs><linearGradient id="to-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030820"/><stop offset=".6" stop-color="#0b2a78"/><stop offset=".61" stop-color="#051238"/><stop offset="1" stop-color="#0a1e5a"/></linearGradient></defs>' +
      '<rect width="1920" height="1080" fill="url(#to-sky)"/>' + stars(3, 120, 620, '#bfdbfe') +
      '<g class="lay l1">' + far + '</g>' + grid +
      '<g class="lay l2">' + arcs + '</g>' +
      '<g class="lay l3"><ellipse cx="' + tx + '" cy="910" rx="300" ry="40" fill="#000" opacity=".4"/>' + blocks + rings + '</g>'
    ) + motes('pixel', 14, 9) + motes('vec', 9, 10);
  }

  /* 판의 대지 */
  function earth() {
    var r = rng(41), strata = '', rocks = '';
    var cols = ['#7a2e12', '#5c2410', '#8f4a1c', '#4a1c0c', '#6b3316', '#2e1108'];
    for (var i = 0; i < 6; i++) {
      var y = 760 + i * 56;
      strata += '<path d="M-100,' + y + ' q240,' + (-30 + r() * 20) + ' 480,0 t480,0 t480,0 t480,0 t480,0 V1100 H-100z" fill="' + cols[i] + '"/>';
    }
    for (i = 0; i < 10; i++) {
      var x = 80 + i * 190 + r() * 60;
      strata += '<path d="M' + x + ',' + (850 + (i % 4) * 50) + ' a18,18 0 1 1 30,10 a10,10 0 1 0 -14,-4" fill="none" stroke="#f2c38a" stroke-width="5" opacity=".5"/>';
    }
    for (i = 0; i < 7; i++) {
      x = i * 300 + r() * 120;
      var h = 60 + r() * 110;
      rocks += '<path d="M' + x + ',780 l' + (30 + r() * 30) + ',-' + h + ' l' + (40 + r() * 40) + ',' + (h * 0.3) + ' l' + (30 + r() * 30) + ',' + (h * 0.7) + 'z" fill="#33110a"/>';
    }
    var volcano = '<path d="M820,770 L1150,300 L1250,300 L1600,770z" fill="#3a120c"/><path d="M1150,300 L1250,300 L1290,360 L1235,340 L1200,380 L1165,345 L1110,362z" fill="#ff7a1a"/>' +
      '<path d="M1200,360 q-20,120 -70,200 q-20,40 -10,110" stroke="#ff7a1a" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M1215,360 q50,140 100,210" stroke="#ffb020" stroke-width="10" fill="none" stroke-linecap="round"/>' +
      '<ellipse class="glow" cx="1200" cy="290" rx="170" ry="90" fill="#ff7a1a"/>' +
      '<g class="smoke"><circle cx="1180" cy="210" r="60" fill="#5a2a22" opacity=".8"/><circle cx="1240" cy="150" r="78" fill="#4a211c" opacity=".7"/><circle cx="1170" cy="80" r="92" fill="#3d1a17" opacity=".6"/></g>';
    return svg(
      '<defs><linearGradient id="ea-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12040a"/><stop offset=".45" stop-color="#4a0f12"/><stop offset=".7" stop-color="#b8360c"/><stop offset=".78" stop-color="#ff8a1f"/></linearGradient></defs>' +
      '<rect width="1920" height="1080" fill="url(#ea-sky)"/>' + stars(4, 70, 380, '#fed7aa') +
      '<circle cx="420" cy="700" r="210" fill="#ffd27a" opacity=".9"/><circle cx="420" cy="700" r="300" fill="#ff8a1f" opacity=".25"/>' +
      '<g class="lay l1"><path d="M-100,780 L200,520 L420,700 L640,470 L900,780z" fill="#5a1a10"/><path d="M1300,780 L1640,480 L1800,640 L2020,500 V780z" fill="#5a1a10"/>' + volcano + '</g>' +
      '<g class="lay l2">' + rocks + '</g>' +
      '<g class="lay l3">' + strata + '</g>'
    ) + motes('ember', 20, 13) + motes('ash', 9, 14);
  }

  /* ── 코어 장면 · 컷신 ──────────────────────────────────────────
   * 네 세계(떠 있는 섬)가 코어를 둘러싸고, 에너지 줄기가 코어로 흐른다.
   * 겹: 하늘 → (story 그림) → 빛줄기 → 먼 섬 → 줄기·고리·코어 → 가까운 섬 → 전경 → 입자 */
  var WORLD = { // 섬의 자리(코어 장면 기준)와 색
    lab:    { x: 330,  y: 270, s: 0.78, far: true,  flow: '#c084fc' },
    tower:  { x: 1590, y: 270, s: 0.78, far: true,  flow: '#60a5fa' },
    forest: { x: 250,  y: 600, s: 1,    far: false, flow: '#4ade80' },
    earth:  { x: 1670, y: 600, s: 1,    far: false, flow: '#fb923c' }
  };
  var DIM = ['#120e33', '#1a1546', '#221c55', '#2b2468'];
  /* 섬 하나. mode: lit(제 색) | dim(빛을 잃음) | ghost(어둠 속 윤곽) */
  function island(kind, mode) {
    var w = WORLD[kind], lit = mode === 'lit';
    function c(col, tone) { return lit ? col : DIM[tone]; }
    var top = '', glow = '';
    if (kind === 'forest') {
      [[-110, .9], [-40, 1.25], [40, 1.05], [112, .85]].forEach(function (t, i) {
        top += '<g transform="translate(' + t[0] + ',-30) scale(' + t[1] + ')"><rect x="-6" y="-10" width="12" height="40" fill="' + c('#06302f', 0) + '"/><circle cy="-44" r="40" fill="' + c(i % 2 ? '#19a078' : '#128064', 2) + '"/>' +
          '<circle cx="-22" cy="-24" r="26" fill="' + c('#0f6b55', 1) + '"/><circle cx="20" cy="-28" r="28" fill="' + c('#22c58f', 3) + '"/></g>';
      });
      if (lit) top += '<circle cx="-70" cy="-120" r="5" fill="#fde047"/><circle cx="20" cy="-150" r="4" fill="#fde047"/><circle cx="90" cy="-110" r="5" fill="#fde047"/>';
      glow = '#5eead4';
    } else if (kind === 'lab') {
      [[-96, .95, '#5eead4'], [0, 1.3, '#f472b6'], [100, .9, '#a3e635']].forEach(function (f) {
        top += '<g transform="translate(' + f[0] + ',-28) scale(' + f[1] + ')"><path d="M-22,4 l14,-24 h16 l14,24 a8,8 0 0 1 -7,12 h-30 a8,8 0 0 1 -7,-12z" fill="' + c(f[2], 3) + '"/>' +
          '<path d="M-10,-74 h20 v28 l26,46 a9,9 0 0 1 -8,14 h-56 a9,9 0 0 1 -8,-14 l26,-46z" fill="' + c('#e9e4ff', 2) + '" fill-opacity="' + (lit ? '.16' : '.5') + '" stroke="' + c('#d6ccff', 3) + '" stroke-width="5"/>' +
          '<rect x="-14" y="-82" width="28" height="10" rx="4" fill="' + c('#d6ccff', 3) + '"/></g>';
      });
      if (lit) top += '<circle cx="-96" cy="-128" r="7" fill="#a5f3fc" opacity=".8"/><circle cx="6" cy="-170" r="9" fill="#f5d0fe" opacity=".8"/><circle cx="22" cy="-196" r="5" fill="#f5d0fe" opacity=".7"/>';
      glow = '#a78bfa';
    } else if (kind === 'tower') {
      top += '<path d="M-64,-18 l12,-58 h104 l12,58z" fill="' + c('#1746b3', 1) + '"/><path d="M-48,-76 l10,-56 h76 l10,56z" fill="' + c('#1e5ad8', 2) + '"/><path d="M-34,-132 l8,-50 h52 l8,50z" fill="' + c('#1746b3', 1) + '"/>' +
        '<path d="M-30,-182 l30,-62 l30,62z" fill="' + c('#ff8a1f', 3) + '"/>' +
        '<rect x="-8" y="-58" width="16" height="24" rx="8" fill="' + c('#ffd27a', 3) + '"/><rect x="-7" y="-116" width="14" height="22" rx="7" fill="' + c('#ffd27a', 3) + '"/><rect x="-6" y="-168" width="12" height="18" rx="6" fill="' + c('#ffd27a', 3) + '"/>' +
        '<ellipse cy="-110" rx="150" ry="34" fill="none" stroke="' + c('#7cb4ff', 2) + '" stroke-width="4" stroke-dasharray="14 12" opacity="' + (lit ? '.8' : '.5') + '"/>';
      glow = '#3b82f6';
    } else {
      top += '<path d="M-150,-14 L-40,-170 H30 L150,-14z" fill="' + c('#3a120c', 1) + '"/><path d="M-40,-170 H30 L50,-132 L14,-148 L-8,-112 L-28,-144 L-60,-128z" fill="' + c('#ff7a1a', 3) + '"/>' +
        '<path d="M-6,-124 q14,46 -10,78 q-10,16 2,34" fill="none" stroke="' + c('#ffb020', 3) + '" stroke-width="9" stroke-linecap="round"/>';
      if (lit) top += '<circle cx="-6" cy="-196" r="34" fill="#ff7a1a" opacity=".3"/>';
      glow = '#ff7a1a';
    }
    var rock = '<path d="M-180,0 Q-150,-30 0,-34 Q150,-30 180,0 Q150,54 70,92 Q30,150 0,186 Q-34,130 -86,92 Q-150,50 -180,0Z" fill="' + c({ forest: '#06302f', lab: '#1d1150', tower: '#061a52', earth: '#2a0e08' }[kind], 0) + '"/>' +
      '<ellipse cy="-8" rx="170" ry="30" fill="' + c({ forest: '#0c5a4b', lab: '#3a1c78', tower: '#0b2a78', earth: '#5c2410' }[kind], 1) + '"/>';
    if (kind === 'earth') rock += '<path d="M-150,22 q150,26 300,0 M-112,52 q112,26 224,0" fill="none" stroke="' + c('#8f4a1c', 2) + '" stroke-width="7" stroke-linecap="round"/>';
    return '<g class="bob" style="animation-delay:' + (-(w.x % 5)) + 's;animation-duration:' + (5 + (w.x % 3)) + 's"' + (mode === 'ghost' ? ' opacity=".4"' : '') + '><g transform="translate(' + w.x + ',' + w.y + ') scale(' + w.s + ')">' +
      (lit ? '<ellipse cy="-70" rx="250" ry="170" fill="' + glow + '" opacity=".13"/>' : '') + rock + top + '</g></g>';
  }
  /* 섬에서 코어로 흐르는 에너지 줄기. mode: on | cut(끊겨서 섬 쪽에만 남음) */
  function stream(kind, C, mode) {
    var w = WORLD[kind], x0 = w.x + (w.x < 960 ? 120 : -120) * w.s, y0 = w.y - 40 * w.s;
    var mx = (x0 + C[0]) / 2, my = Math.min(y0, C[1]) - 90 + (w.far ? 0 : 150);
    if (mode === 'cut') { // 섬 쪽 1/4 만 남기고 끊는다
      var tx = x0 + (mx - x0) * 0.5, ty = y0 + (my - y0) * 0.5;
      return '<path d="M' + x0 + ',' + y0 + ' Q' + ((x0 + tx) / 2) + ',' + ((y0 + ty) / 2 - 10) + ' ' + tx + ',' + ty + '" fill="none" stroke="#3b3486" stroke-width="7" stroke-linecap="round" stroke-dasharray="4 30" opacity=".7"/>';
    }
    var d = 'M' + x0 + ',' + y0 + ' Q' + mx + ',' + my + ' ' + C[0] + ',' + C[1];
    return '<path d="' + d + '" fill="none" stroke="' + w.flow + '" stroke-width="30" stroke-linecap="round" opacity=".10"/>' +
      '<path class="flow" d="' + d + '" fill="none" stroke="' + w.flow + '" stroke-width="8" stroke-linecap="round" stroke-dasharray="4 34"/>';
  }
  function sky(kind) {
    var g = {
      night: ['#2f1a78', '#120a3a', '#04030d'], cold: ['#1a2046', '#0a0c22', '#030309'], dark: ['#0f0a2c', '#060414', '#04030d'],
      dawn: ['#3a1f86', '#150c40', '#05030f'], lit: ['#5b34b8', '#1d1264', '#05030f'], arena: ['#2a1670', '#120a3a', '#04030d']
    }[kind];
    var extra = '';
    if (kind === 'dawn' || kind === 'lit') extra = '<ellipse cx="960" cy="1010" rx="1500" ry="' + (kind === 'lit' ? 520 : 400) + '" fill="url(#sk-warm)"/>';
    if (kind !== 'dark' && kind !== 'cold') extra += '<path d="M-100,250 Q480,110 960,240 T2020,190" stroke="#67e8f9" stroke-width="80" fill="none" opacity=".05"/><path d="M-100,360 Q520,210 1000,350 T2020,310" stroke="#f472b6" stroke-width="60" fill="none" opacity=".05"/>';
    return '<defs><radialGradient id="sk-' + kind + '" cx=".5" cy=".38" r=".8"><stop offset="0" stop-color="' + g[0] + '"/><stop offset=".55" stop-color="' + g[1] + '"/><stop offset="1" stop-color="' + g[2] + '"/></radialGradient>' +
      '<radialGradient id="sk-warm"><stop offset="0" stop-color="#ffb46b" stop-opacity=".75"/><stop offset=".45" stop-color="#e2569a" stop-opacity=".3"/><stop offset="1" stop-color="#e2569a" stop-opacity="0"/></radialGradient></defs>' +
      '<rect x="-160" y="-90" width="2240" height="1260" fill="url(#sk-' + kind + ')"/>' + stars(6, kind === 'dark' ? 70 : 130, 1080, kind === 'cold' ? '#94a3b8' : '#c7d2fe') + extra;
  }
  function rings(C, dim, n) {
    var out = '';
    [220, 330, 450, 590].slice(0, n).forEach(function (rad, i) {
      out += '<g class="' + (i % 2 ? 'spin rev' : 'spin') + '" style="transform-origin:' + C[0] + 'px ' + C[1] + 'px;animation-duration:' + (50 + i * 26) + 's">' +
        '<circle cx="' + C[0] + '" cy="' + C[1] + '" r="' + rad + '" fill="none" stroke="' + ['#67e8f9', '#c084fc', '#f472b6', '#60a5fa'][i] + '" stroke-width="' + (6 - i) + '" stroke-dasharray="' + (40 + i * 30) + ' ' + (26 + i * 12) + '" opacity="' + (dim ? 0.12 : 0.46 - i * 0.07) + '"/></g>';
    });
    return out;
  }
  /* 흩어진 파편. fly: 가운데에서 터져 나감(코어가 깨지는 순간) · 아니면 그 자리에서 떠다님 */
  function shards(C, n, fly, dim) {
    var r = rng(53), out = '<div class="shards' + (fly ? ' fly' : '') + (dim ? ' dim' : '') + '" style="left:' + C[0] + 'px;top:' + C[1] + 'px">';
    var pic = SL.art.get('core', 'shard');
    for (var i = 0; i < n; i++) {
      var a = r() * Math.PI * 2, d = 190 + r() * 560, s = 22 + r() * 40;
      out += '<i class="shd' + (pic ? ' pic' : ' c' + (i % 4)) + '" style="--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d * 0.62).toFixed(0) + 'px;--r:' + (r() * 540 - 270).toFixed(0) + 'deg;width:' + s.toFixed(0) + 'px;height:' + (s * 1.5).toFixed(0) +
        'px;--d1:' + (0.5 + r() * 0.12).toFixed(2) + 's;--d2:' + (-r() * 6).toFixed(1) + 's' + (pic ? ';background-image:url(&quot;' + SL.esc(pic) + '&quot;)' : '') + '"></i>';
    }
    return out + '</div>';
  }
  function layer(cls, inner) { return '<div class="cut-l ' + cls + '">' + inner + '</div>'; }
  /* 컷 하나.
   * o: {sky, isl: lit|dim|ghost|null, flow: on|cut|null, core: intact|cracked|shattered|lit|null, coreCls, rings, rays, cam, c:[x,y] 코어 자리,
   *     shards:{n,fly,dim}, floor·beams(아레나), motes:[kind,n,seed], cls,
   *     pic: story 그림 키, pre: 깨지기 직전까지 보여 줄 그림 키, keep: 그림 위에도 얹을 것들 ['core','rays'], pc:[x,y] 그림 속 코어(빛) 자리, veil: 그림을 어둡게}
   * story 그림이 있으면 그 그림이 배경이 되고(하늘·섬·줄기·고리는 그리지 않는다), 같은 카메라·입자·파편 연출을 그 위에 얹는다.
   * 그림에 코어가 이미 그려져 있으므로 코어는 keep 에 'core' 가 있을 때만 겹쳐 그린다. */
  function cut(o) {
    var low = SL.art.low, pic = SL.art.story(o.pic), keep = o.keep || [];
    var C = (pic && o.pc) || o.c || [960, 400];
    function on(what) { return !pic || keep.indexOf(what) >= 0; }
    var html = '<div class="cut cam-' + (o.cam || 'in') + (pic ? ' has-pic' : '') + (o.cls ? ' ' + o.cls : '') + '">';
    if (pic) {
      var pre = SL.art.story(o.pre);
      html += layer('l-pic', '<i style="background-image:url(&quot;' + SL.esc(pic) + '&quot;)"></i>' + (pre ? '<i class="pre" style="background-image:url(&quot;' + SL.esc(pre) + '&quot;)"></i>' : '') +
        '<b class="pic-shade' + (o.veil ? ' veil' : '') + '"></b>');
    } else html += layer('l-sky', svg(sky(o.sky || 'night')));
    if (o.rays && on('rays') && !low) html += '<div class="cut-rays' + (o.rays === 'gold' ? ' gold' : '') + '" style="left:' + C[0] + 'px;top:' + C[1] + 'px"></div>';
    var far = '', near = '', flows = '';
    if (o.isl && !pic) Object.keys(WORLD).forEach(function (k) {
      if (WORLD[k].far) far += island(k, o.isl); else near += island(k, o.isl);
    });
    if (o.flow && !pic) Object.keys(WORLD).forEach(function (k) { flows += stream(k, C, o.flow); });
    if (o.beams && !pic) [['forest', 230], ['lab', 660], ['tower', 1260], ['earth', 1690]].forEach(function (b) { // 아레나: 네 세계의 빛이 바닥에서 코어로
      var d = 'M' + b[1] + ',900 Q' + (b[1] + (960 - b[1]) * 0.25) + ',' + (C[1] + 160) + ' ' + C[0] + ',' + C[1];
      flows += '<path d="' + d + '" fill="none" stroke="' + WORLD[b[0]].flow + '" stroke-width="34" stroke-linecap="round" opacity=".08"/>' +
        '<path class="flow" d="' + d + '" fill="none" stroke="' + WORLD[b[0]].flow + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="4 34" opacity=".8"/>';
    });
    if (far) html += layer('l-far', svg(far));
    var mid = (o.floor && !pic ? '<ellipse cx="960" cy="930" rx="900" ry="150" fill="#1b1147" stroke="#67e8f9" stroke-width="6" opacity=".9"/><ellipse cx="960" cy="930" rx="640" ry="100" fill="none" stroke="#c084fc" stroke-width="5" stroke-dasharray="40 24"/>' : '') +
      flows + (o.rings && !pic ? rings(C, o.rings === 'dim', o.rings === 'dim' ? 3 : (o.rings === true ? 4 : o.rings)) : '');
    var coreHtml = '';
    if (o.core && on('core')) {
      coreHtml = '<div class="core-pos' + (o.coreCls ? ' ' + o.coreCls : '') + '" style="left:' + C[0] + 'px;top:' + C[1] + 'px">' + SL.art.core(o.core, o.coreCls || '') + '</div>';
      // 깨지는 순간: 금 간 코어가 사라지는 자리에 산산조각 난 모습이 터져 나온다
      if (o.cls === 'shatter') coreHtml += '<div class="core-pos burst" style="left:' + C[0] + 'px;top:' + C[1] + 'px">' + SL.art.core('shattered', 'burst') + '</div>';
    }
    html += layer('l-mid', (mid ? svg(mid) : '') + coreHtml);
    if (near) html += layer('l-near', svg(near));
    if (!pic && o.fore !== false) html += layer('l-fore', svg('<path d="M-160,1120 V770 Q-40,690 50,790 Q110,860 190,900 Q260,950 300,1120Z" fill="#04030d" opacity=".92"/><path d="M2080,1120 V790 Q1960,700 1870,800 Q1810,870 1730,910 Q1660,960 1620,1120Z" fill="#04030d" opacity=".92"/>'));
    if (o.shards && !(low && !o.shards.fly)) html += shards(C, pic && o.shards.np ? o.shards.np : o.shards.n, o.shards.fly, o.shards.dim);
    if (o.cls === 'shatter') html += '<i class="shat-wave" style="left:' + C[0] + 'px;top:' + C[1] + 'px"></i><i class="shat-flash" style="left:' + C[0] + 'px;top:' + C[1] + 'px"></i>';
    html += '</div>';
    if (o.motes) html += motes(o.motes[0], o.motes[1], o.motes[2]);
    return html;
  }

  var LIT = { sky: 'lit', pic: 'ending', keep: ['core'], pc: [960, 360], isl: 'lit', flow: 'on', core: 'lit', rings: 3, rays: 'gold', cam: 'rise', c: [960, 360], motes: ['spark', 26, 31], cls: 'lit' };
  var CUTS = {
    /* 프롤로그 (story.js 대사 줄의 bg) */
    pro1: { pic: 'pro1', keep: ['core'], pc: [960, 300], sky: 'night', isl: 'lit', core: 'intact', rings: 3, rays: true, cam: 'in', motes: ['spark', 18, 17] },
    pro2: { pic: 'pro2', keep: ['core'], pc: [960, 300], sky: 'night', isl: 'lit', flow: 'on', core: 'intact', rings: 3, rays: true, cam: 'pan', motes: ['spark', 22, 19] },
    pro3: { pic: 'pro3', keep: ['core'], pc: [960, 330], sky: 'cold', isl: 'dim', flow: 'cut', core: 'cracked', rings: 'dim', cam: 'out', motes: ['dust', 12, 21] },
    pro4: { pic: 'pro4', pre: 'pro3', keep: ['core'], pc: [960, 350], sky: 'cold', isl: 'dim', core: 'cracked', cls: 'shatter', cam: 'hit', shards: { n: 24, np: 12, fly: true } },
    pro5: { pic: 'pro5', veil: true, pc: [960, 520], sky: 'dark', isl: 'ghost', rings: 'dim', cam: 'drift', shards: { n: 24, np: 12, dim: true }, motes: ['spark', 10, 17] },
    pro6: { pic: 'pro6', keep: ['rays'], pc: [960, 560], sky: 'dawn', isl: 'lit', rings: 'dim', rays: 'gold', cam: 'rise', c: [960, 1010], shards: { n: 14, np: 10, dim: true }, motes: ['spark', 20, 23], cls: 'heroes' },
    /* 엔딩: 첫 줄(점화 직전)은 되살아난 코어, 그 뒤는 불이 붙은 코어 */
    restored: Object.assign({}, LIT, { pic: 'restored', cam: 'in' }),
    ending: LIT,
    /* 타이틀 · 지도 · FINAL */
    hub: { pic: 'title', keep: ['core', 'rays'], pc: [960, 466], sky: 'night', isl: 'lit', flow: 'on', core: 'intact', coreCls: 'tl', rings: 2, rays: true, cam: 'still', c: [960, 470], motes: ['spark', 20, 17], cls: 'hub', fore: false },
    map: { sky: 'dark', rings: 'dim', cam: 'still', c: [960, 470], motes: ['spark', 10, 17], fore: false },
    arena: { pic: 'final', keep: ['core'], pc: [960, 250], sky: 'arena', beams: true, core: 'shattered', coreCls: 'small', rings: 2, rays: true, cam: 'still', c: [960, 290], floor: true, motes: ['spark', 16, 17], cls: 'arena', fore: false },
    mend: { pic: 'restored', keep: ['core'], pc: [960, 330], sky: 'night', isl: 'lit', flow: 'on', core: 'cracked', rings: 3, rays: true, cam: 'in', motes: ['spark', 22, 29] },
    lit: LIT
  };

  var MAKERS = {
    forest: forest, lab: lab, tower: tower, earth: earth,
    hub: function () { return cut(CUTS.hub); },
    arena: function () { return cut(CUTS.arena); },
    mend: function () { return cut(CUTS.mend); },
    lit: function () { return cut(CUTS.lit); },
    /* story.js 의 scene 이름(배경 키 bg 가 없을 때의 기본 대응) */
    core: function () { return cut(CUTS.pro1); },
    crack: function () { return cut(CUTS.pro3); },
    shatter: function () { return cut(CUTS.pro4); },
    dark: function () { return cut(CUTS.map); },
    heroes: function () { return cut(CUTS.pro6); }
  };
  /* theme: 장면 이름, bg: 컷 키(story.js 대사 줄의 bg — pro1~pro6) */
  SC.html = function (theme, bg) {
    if (bg && CUTS[bg]) return cut(CUTS[bg]);
    return (MAKERS[theme] || MAKERS.core)();
  };

  /* 배경 바꾸기(같은 장면이면 그대로 둔다 — 애니메이션이 끊기지 않게). 바뀔 때는 앞 장면 위로 새 장면이 떠오른다 */
  var current = null, curArgs = null;
  SC.set = function (theme, bg, force) {
    var key = theme + '|' + (bg || '');
    if (key === current && !force) return;
    var bgEl = document.getElementById('bg'), first = current === null, hard = !!force || first || SL.art.low || bg === 'pro4';
    current = key; curArgs = [theme, bg];
    bgEl.className = 'bg-' + theme;
    var old = [].slice.call(bgEl.children);
    var el = document.createElement('div');
    el.className = 'bgl' + (hard ? '' : ' in');
    el.innerHTML = SC.html(theme, bg);
    bgEl.appendChild(el);
    if (hard) old.forEach(function (o) { o.remove(); });
    else setTimeout(function () { old.forEach(function (o) { o.remove(); }); el.classList.remove('in'); }, 720);
  };
  /* 그림이 새로 읽혔거나 「연출 줄이기」가 바뀌었을 때: 지금 장면을 다시 만든다 */
  SC.refresh = function () { if (curArgs) SC.set(curArgs[0], curArgs[1], true); };

  /* 진행자 아르케: 빛나는 결정 조각 아바타 (이미지 없음) */
  SC.arche = function () {
    var pic = SL.art.get('core', 'shard'); // 조각 그림이 있으면 아르케(코어의 마지막 파편)도 그 그림으로
    if (pic) return '<span class="arche-pic"><i class="ar-glow"></i><img src="' + SL.esc(pic) + '" alt="" draggable="false"></span>';
    return '<svg class="arche" viewBox="-150 -170 300 340" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="ar-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ecfeff"/><stop offset=".45" stop-color="#67e8f9"/><stop offset="1" stop-color="#a855f7"/></linearGradient>' +
      '<radialGradient id="ar-h"><stop offset="0" stop-color="#a5f3fc" stop-opacity=".8"/><stop offset="1" stop-color="#a5f3fc" stop-opacity="0"/></radialGradient></defs>' +
      '<circle class="ar-halo" r="145" fill="url(#ar-h)"/>' +
      '<g class="ar-body"><polygon points="10,-140 78,-30 40,120 -20,140 -70,40 -50,-70" fill="url(#ar-g)" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>' +
      '<polygon points="10,-140 78,-30 6,-10" fill="#fff" opacity=".6"/><polygon points="10,-140 -50,-70 6,-10" fill="#cffafe" opacity=".5"/>' +
      '<polygon points="6,-10 78,-30 40,120 -20,140" fill="#c084fc" opacity=".35"/>' +
      '<circle cx="-12" cy="10" r="9" fill="#12062e"/><circle cx="32" cy="2" r="9" fill="#12062e"/><circle cx="-9" cy="7" r="3" fill="#fff"/><circle cx="35" cy="-1" r="3" fill="#fff"/></g>' +
      '<polygon class="ar-s1" points="-110,-60 -96,-40 -112,-18 -122,-42" fill="#67e8f9"/><polygon class="ar-s2" points="108,60 122,82 106,104 96,80" fill="#f0abfc"/><polygon class="ar-s3" points="96,-110 106,-96 96,-80 88,-96" fill="#fff"/>' +
      '</svg>';
  };

  SL.scenes = SC;
})();
