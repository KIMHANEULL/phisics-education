/* 배경 장면: 지역별로 SVG 레이어를 직접 그린다 (이미지 파일 없음) */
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
  /* 떠다니는 입자(HTML). kind 별 모양은 CSS 에서 */
  function motes(kind, n, seed) {
    var r = rng(seed), out = '<div class="motes ' + kind + '">';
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
    ) + motes('firefly', 26, 5);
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
    ) + motes('bubble', 28, 7);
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
    ) + motes('pixel', 24, 9);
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
      '<ellipse class="pulse" cx="1200" cy="290" rx="170" ry="90" fill="#ff7a1a" opacity=".35"/>' +
      '<g class="smoke"><circle cx="1180" cy="210" r="60" fill="#5a2a22" opacity=".8"/><circle cx="1240" cy="150" r="78" fill="#4a211c" opacity=".7"/><circle cx="1170" cy="80" r="92" fill="#3d1a17" opacity=".6"/></g>';
    return svg(
      '<defs><linearGradient id="ea-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12040a"/><stop offset=".45" stop-color="#4a0f12"/><stop offset=".7" stop-color="#b8360c"/><stop offset=".78" stop-color="#ff8a1f"/></linearGradient></defs>' +
      '<rect width="1920" height="1080" fill="url(#ea-sky)"/>' + stars(4, 70, 380, '#fed7aa') +
      '<circle cx="420" cy="700" r="210" fill="#ffd27a" opacity=".9"/><circle cx="420" cy="700" r="300" fill="#ff8a1f" opacity=".25"/>' +
      '<g class="lay l1"><path d="M-100,780 L200,520 L420,700 L640,470 L900,780z" fill="#5a1a10"/><path d="M1300,780 L1640,480 L1800,640 L2020,500 V780z" fill="#5a1a10"/>' + volcano + '</g>' +
      '<g class="lay l2">' + rocks + '</g>' +
      '<g class="lay l3">' + strata + '</g>'
    ) + motes('ember', 30, 13);
  }

  /* 코어 아레나 (mode: full | crack | shatter | dark) */
  function crystal(cx, cy, s, broken) {
    var g = '<g transform="translate(' + cx + ',' + cy + ') scale(' + s + ')">';
    g += '<polygon points="0,-200 120,-70 80,150 0,220 -90,140 -120,-60" fill="url(#co-cr)" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>' +
      '<polygon points="0,-200 120,-70 10,-30" fill="#fff" opacity=".55"/><polygon points="0,-200 -120,-60 10,-30" fill="#a5f3fc" opacity=".5"/>' +
      '<polygon points="10,-30 120,-70 80,150 0,220" fill="#c084fc" opacity=".35"/><polygon points="10,-30 -120,-60 -90,140 0,220" fill="#38bdf8" opacity=".3"/>';
    if (broken) g += '<path d="M-10,-200 l30,90 l-50,60 l60,80 l-40,70 l20,120" fill="none" stroke="#12062e" stroke-width="10" stroke-linejoin="round"/><path d="M20,-110 l70,30 M-30,-50 l-70,40 M30,30 l60,50" stroke="#12062e" stroke-width="7"/>';
    return g + '</g>';
  }
  function core(mode) {
    var r = rng(53), rings = '', shards = '', beams = '';
    var dim = mode === 'dark';
    [220, 330, 450, 590].forEach(function (rad, i) {
      rings += '<g class="' + (i % 2 ? 'spin rev' : 'spin') + '" style="transform-origin:960px 470px;animation-duration:' + (40 + i * 22) + 's">' +
        '<circle cx="960" cy="470" r="' + rad + '" fill="none" stroke="' + ['#67e8f9', '#c084fc', '#f472b6', '#60a5fa'][i] + '" stroke-width="' + (6 - i) + '" stroke-dasharray="' + (40 + i * 30) + ' ' + (26 + i * 12) + '" opacity="' + (dim ? 0.12 : 0.5 - i * 0.07) + '"/></g>';
    });
    for (var i = 0; i < 12; i++) {
      var a = i * 30 * Math.PI / 180;
      beams += '<polygon points="960,470 ' + (960 + Math.cos(a - 0.05) * 1400) + ',' + (470 + Math.sin(a - 0.05) * 1400) + ' ' + (960 + Math.cos(a + 0.05) * 1400) + ',' + (470 + Math.sin(a + 0.05) * 1400) + '" fill="#a5b4fc" opacity=".07"/>';
    }
    var n = mode === 'shatter' ? 26 : 12;
    for (i = 0; i < n; i++) {
      a = r() * Math.PI * 2;
      var d = (mode === 'shatter' ? 160 : 300) + r() * 520, x = 960 + Math.cos(a) * d, y = 470 + Math.sin(a) * d * 0.7, s = 14 + r() * 30;
      shards += '<polygon class="' + (mode === 'shatter' ? 'fly' : 'bob') + '" style="animation-delay:' + (-r() * 5).toFixed(1) + 's;--dx:' + (Math.cos(a) * 260).toFixed(0) + 'px;--dy:' + (Math.sin(a) * 200).toFixed(0) + 'px" points="' + x + ',' + (y - s) + ' ' + (x + s * 0.6) + ',' + y + ' ' + x + ',' + (y + s * 1.2) + ' ' + (x - s * 0.5) + ',' + (y + s * 0.1) + '" fill="' + ['#67e8f9', '#c084fc', '#f472b6', '#fff'][i % 4] + '" opacity="' + (dim ? 0.35 : 0.85) + '"/>';
    }
    var mid = '';
    if (mode === 'full') mid = '<circle class="pulse" cx="960" cy="470" r="260" fill="url(#co-glow)"/>' + crystal(960, 470, 0.95);
    else if (mode === 'crack') mid = '<circle cx="960" cy="470" r="200" fill="url(#co-glow)" opacity=".5"/>' + crystal(960, 470, 0.95, true);
    else if (mode === 'shatter') mid = '<circle class="boom" cx="960" cy="470" r="300" fill="#fff"/>';
    else if (mode === 'arena') mid = '<circle class="pulse" cx="960" cy="300" r="170" fill="url(#co-glow)"/>' + crystal(960, 300, 0.5, true) +
      '<ellipse cx="960" cy="930" rx="900" ry="150" fill="#1b1147" stroke="#67e8f9" stroke-width="6" opacity=".9"/><ellipse cx="960" cy="930" rx="640" ry="100" fill="none" stroke="#c084fc" stroke-width="5" stroke-dasharray="40 24"/>';
    return svg(
      '<defs><radialGradient id="co-bg" cx=".5" cy=".43" r=".75"><stop offset="0" stop-color="' + (dim ? '#0c0826' : '#2a1670') + '"/><stop offset=".55" stop-color="' + (dim ? '#060414' : '#120a3a') + '"/><stop offset="1" stop-color="#04030d"/></radialGradient>' +
      '<radialGradient id="co-glow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".4" stop-color="#67e8f9" stop-opacity=".45"/><stop offset="1" stop-color="#67e8f9" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="co-cr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ecfeff"/><stop offset=".5" stop-color="#67e8f9"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs>' +
      '<rect width="1920" height="1080" fill="url(#co-bg)"/>' + stars(6, dim ? 60 : 130, 1080, '#c7d2fe') +
      (dim ? '' : '<g class="spin" style="transform-origin:960px 470px;animation-duration:120s">' + beams + '</g>') +
      rings + mid + '<g>' + shards + '</g>'
    ) + motes('spark', dim ? 10 : 22, 17);
  }

  var MAKERS = {
    forest: forest, lab: lab, tower: tower, earth: earth,
    core: function () { return core('full'); },
    arena: function () { return core('arena'); },
    crack: function () { return core('crack'); },
    shatter: function () { return core('shatter'); },
    dark: function () { return core('dark'); },
    heroes: function () { return core('full'); }
  };
  SC.html = function (theme) { return (MAKERS[theme] || MAKERS.core)(); };

  /* 배경 바꾸기(같은 장면이면 그대로 둔다 — 애니메이션이 끊기지 않게) */
  var current = null;
  SC.set = function (theme) {
    if (theme === current) return;
    current = theme;
    var bg = document.getElementById('bg');
    bg.className = 'bg-' + theme;
    bg.innerHTML = SC.html(theme);
  };

  /* 진행자 아르케: 빛나는 결정 조각 아바타 (이미지 없음) */
  SC.arche = function () {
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
