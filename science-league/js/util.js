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

  /* 숫자를 부호와 함께: 음수 부호는 하이픈(-)이 아니라 수학 기호 −(U+2212) 로 쓴다 */
  SL.signed = function (n, plus) {
    n = Number(n) || 0;
    return (n < 0 ? '−' : (n > 0 && plus !== false ? '+' : '')) + Math.abs(n);
  };

  /* 문제 이미지: 인라인 SVG / dataURL / 상대경로 → 요소.
   * 그릴 수 없는 그림(깨진 SVG, 외부 주소, 없는 파일)은 조용히 빼지 않고 "불러오지 못했습니다" 상자를 돌려준다
   * (그림을 봐야 풀 수 있는 문제일 수 있다). */
  SL.qImage = function (image) {
    if (!image) return null;
    var s = String(image).trim();
    if (!s) return null;
    var box = SL.h('div.qimg');
    function broken(why) {
      box.innerHTML = ''; box.classList.add('broken');
      box.appendChild(SL.h('span', '그림을 불러오지 못했습니다', why ? SL.h('small', { style: 'display:block;opacity:.8' }, why) : null));
      return box;
    }
    if (s.slice(0, 4) === '<svg') {
      /* SVG 는 <img src="data:image/svg+xml,…"> 로 그린다: 그림으로만 그려지므로 그 안의 스크립트·iframe·링크·애니메이션·style 이
       * 이 화면에 닿지 않는다(문제 은행은 다른 PC 에서 가져온 파일일 수 있다). 그 위에 위험한 요소·속성도 미리 걸러 낸다. */
      if (!/^<svg[^>]*\sxmlns\s*=/.test(s)) s = s.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
      var doc = new DOMParser().parseFromString(s, 'image/svg+xml');
      var svg = doc.documentElement, NS = 'http://www.w3.org/2000/svg';
      if (!svg || svg.localName !== 'svg' || svg.namespaceURI !== NS || doc.querySelector('parsererror')) return broken('SVG 그림의 형식이 올바르지 않습니다');
      Array.prototype.slice.call(svg.querySelectorAll('*')).forEach(function (n) {
        if (n.namespaceURI !== NS || /^(script|foreignObject|style|a|animate|animateMotion|animateTransform|set|discard|iframe|image|use|feImage|handler|listener)$/i.test(n.localName)) {
          if (n.parentNode) n.parentNode.removeChild(n);
        }
      });
      Array.prototype.slice.call(svg.querySelectorAll('*')).concat([svg]).forEach(function (n) {
        Array.prototype.slice.call(n.attributes).forEach(function (a) {
          if (/^on/i.test(a.localName) || /href$/i.test(a.localName) || /^(style|src|srcdoc)$/i.test(a.localName) ||
            (a.namespaceURI && a.namespaceURI !== 'http://www.w3.org/2000/xmlns/' && a.namespaceURI !== 'http://www.w3.org/XML/1998/namespace') ||
            /url\s*\(\s*['"]?\s*(?!#)/i.test(a.value) || /javascript:/i.test(a.value)) n.removeAttribute(a.name);
        });
      });
      var pic = SL.h('img', { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg)), alt: '' });
      pic.onerror = function () { broken('SVG 그림을 그리지 못했습니다'); };
      box.appendChild(pic);
    } else if (/^https?:/i.test(s) || /^\/\//.test(s)) {
      return broken('인터넷 주소의 그림은 쓰지 않습니다(오프라인)'); // 외부 주소는 요청하지 않는다
    } else {
      var img = SL.h('img', { src: s, alt: '' });
      // 불러오지 못하면 조용히 빼지 않고 문제판에 알린다(그림을 봐야 풀 수 있는 문제일 수 있다)
      img.onerror = function () { broken(''); };
      box.appendChild(img);
    }
    return box;
  };
})();
