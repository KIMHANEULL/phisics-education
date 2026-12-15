/* 공통 도우미 */
window.SL = window.SL || {};
(function () {
  var SL = window.SL;

  /* DOM 만들기: h('div.cls#id', {onclick:fn, html:'..', style:'..'}, 자식...) */
  SL.h = function (sel, attrs) {
    var parts = sel.split(/(?=[.#])/);
    var el = document.createElement(parts[0] || 'div');
    for (var i = 1; i < parts.length; i++) {
      if (parts[i][0] === '.') el.classList.add(parts[i].slice(1));
      else el.id = parts[i].slice(1);
    }
    var start = 1;
    if (attrs && typeof attrs === 'object' && !(attrs instanceof Node) && !Array.isArray(attrs)) {
      start = 2;
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'class') String(v).split(/\s+/).forEach(function (c) { if (c) el.classList.add(c); });
        else if (k === 'style') el.style.cssText = v;
        else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else if (k === 'value') el.value = v;
        else if (k === 'checked' || k === 'disabled' || k === 'selected') el[k] = !!v;
        else el.setAttribute(k, v);
      });
    }
    for (var j = start; j < arguments.length; j++) append(el, arguments[j]);
    return el;
  };
  function append(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { append(el, x); }); return; }
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }

  SL.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  SL.rand = function (n) { return Math.floor(Math.random() * n); };
  SL.rnd = function (a, b) { return a + Math.random() * (b - a); };
  SL.pick = function (arr) { return arr[SL.rand(arr.length)]; };
  SL.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = SL.rand(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  SL.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  SL.clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  /* 문제 이미지: 인라인 SVG / dataURL / 상대경로 → 요소 */
  SL.qImage = function (image) {
    if (!image) return null;
    var s = String(image).trim();
    if (!s) return null;
    var box = SL.h('div.qimg');
    if (s.slice(0, 4) === '<svg') {
      // 스크립트·이벤트 속성은 걸러 낸다
      var doc = new DOMParser().parseFromString(s, 'image/svg+xml');
      var svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return null;
      Array.prototype.slice.call(svg.querySelectorAll('script,foreignObject')).forEach(function (n) { n.remove(); });
      Array.prototype.slice.call(svg.querySelectorAll('*')).concat([svg]).forEach(function (n) {
        Array.prototype.slice.call(n.attributes).forEach(function (a) {
          if (/^on/i.test(a.name) || (/href$/i.test(a.name) && !/^#/.test(a.value))) n.removeAttribute(a.name);
        });
      });
      box.appendChild(document.importNode(svg, true));
    } else if (/^https?:/i.test(s) || /^\/\//.test(s)) {
      return null; // 외부 주소는 쓰지 않는다(오프라인 원칙)
    } else {
      var img = SL.h('img', { src: s, alt: '' });
      // 불러오지 못하면 조용히 빼지 않고 문제판에 알린다(그림을 봐야 풀 수 있는 문제일 수 있다)
      img.onerror = function () { box.innerHTML = ''; box.classList.add('broken'); box.appendChild(SL.h('span', '그림을 불러오지 못했습니다')); };
      box.appendChild(img);
    }
    return box;
  };
})();
