/* 소리: 전부 WebAudio 합성(음원 파일 없음). 첫 터치 뒤에 시작된다.
 *
 * 배경음악 — 잔잔하지만 웅장한 판타지 RPG 마을·필드 음악. 장면마다 테마가 있고(타이틀·월드맵·네 세계·FINAL·엔딩·코어),
 *   테마 하나는 8마디 × 4단(A – A' – B – A'') = 32마디다. 같은 선율이라도 단마다 편성이 달라진다.
 * 음색 — 사인·삼각파만 쓴다(사각파·톱니파 생소리 없음). 느린 어택의 스트링 패드, 하프·첼레스타풍 아르페지오,
 *   약한 비브라토의 플루트풍 리드, 낮은 현과 부드러운 팀파니. 모든 음에 어택·릴리즈가 있어 음 사이에 딱 소리가 나지 않는다.
 * 귀 보호 — 악기별 저역 통과 필터 → 3 kHz 위를 깎는 셸프 + 저역 통과 → 리버브(만든 임펄스) → 컴프레서 → 전체 음량.
 * 장면이 바뀌면 약 1초 동안 교차 페이드하고, 타이머·미니게임이 달리는 동안에는 배경음악을 살짝 낮춘다(덕킹).
 */
(function () {
  var SL = window.SL;
  var A = { ctx: null, master: null, bgmGain: null, sfxGain: null, muted: false, theme: null, want: null, _ahead: 0.7 };
  var LEVEL = 0.17, BGM = 0.62, SFX = 1.6, DUCK = 0.5, XF = 1.0; // 전체 음량 · 배경음악 · 효과음 · 덕킹 비율 · 교차 페이드(초)
  var timer = null, deck = null, ducked = false, rev = null;

  A.muted = SL.store.getMuted();

  /* 리버브 임펄스: 뒤로 갈수록 어두워지는(고음이 먼저 사라지는) 2.6초 잔향 */
  function impulse(c) {
    var len = Math.floor(c.sampleRate * 2.6), pre = Math.floor(c.sampleRate * 0.018), buf = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch), lp = 0;
      for (var i = pre; i < len; i++) {
        var t = (i - pre) / (len - pre), a = 0.42 - 0.34 * t;
        lp += a * ((Math.random() * 2 - 1) - lp);
        d[i] = lp * Math.pow(1 - t, 2.4);
      }
    }
    return buf;
  }
  function ensure() {
    if (A.ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      var c = A.ctx = new AC();
      A.master = c.createGain(); A.master.gain.value = A.muted ? 0 : 1; A.master.connect(c.destination); // 켜짐/꺼짐
      var out = c.createGain(); out.gain.value = LEVEL; out.connect(A.master);
      var comp = c.createDynamicsCompressor();
      comp.threshold.value = -22; comp.knee.value = 14; comp.ratio.value = 4; comp.attack.value = 0.008; comp.release.value = 0.28;
      comp.connect(out);
      var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6200; lp.Q.value = 0.5; lp.connect(comp);
      var shelf = c.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 3000; shelf.gain.value = -6; shelf.connect(lp);
      A.bgmGain = c.createGain(); A.bgmGain.gain.value = BGM; A.bgmGain.connect(shelf);
      A.sfxGain = c.createGain(); A.sfxGain.gain.value = SFX; A.sfxGain.connect(shelf);
      rev = c.createConvolver(); rev.buffer = impulse(c);
      var revOut = c.createGain(); revOut.gain.value = 0.9; rev.connect(revOut); revOut.connect(shelf);
      var s1 = c.createGain(); s1.gain.value = 0.34; A.bgmGain.connect(s1); s1.connect(rev);
      var s2 = c.createGain(); s2.gain.value = 0.14; A.sfxGain.connect(s2); s2.connect(rev);
    } catch (e) { A.ctx = null; return false; }
    return true;
  }
  /* 첫 사용자 입력에서 호출 */
  A.unlock = function () {
    if (A.halted) return; // 물러난 창은 소리를 내지 않는다
    if (!ensure()) return;
    var again = function () { if (A.want && A.want !== A.theme) A.bgm(A.want); };
    if (A.ctx.state === 'suspended') { var p = A.ctx.resume(); if (p && p.then) p.then(again, function () {}); }
    again();
  };
  A.setMuted = function (m) {
    A.muted = !!m; SL.store.setMuted(A.muted);
    if (A.master) A.master.gain.setTargetAtTime(A.muted ? 0 : 1, A.ctx.currentTime, 0.03);
  };
  /* 덕킹: 타이머·미니게임이 달리는 동안 배경음악을 낮춘다 */
  A.duck = function (on) {
    on = !!on;
    if (on === ducked) return;
    ducked = on;
    if (A.bgmGain && A.ctx && !A.hushed) { try { A.bgmGain.gain.setTargetAtTime(BGM * (ducked ? DUCK : 1), A.ctx.currentTime, 0.2); } catch (e) { /* 무시 */ } }
  };
  /* 영상 재생 중: 게임의 배경음악·효과음을 페이드아웃해 멈춰 둔다. 끝나면 원래 음량으로 */
  A.hushed = false;
  A.hush = function (on) {
    on = !!on;
    if (on === A.hushed) return;
    A.hushed = on;
    if (!A.ctx || !A.bgmGain) return;
    try {
      A.bgmGain.gain.setTargetAtTime(on ? 0 : BGM * (ducked ? DUCK : 1), A.ctx.currentTime, on ? 0.12 : 0.25);
      A.sfxGain.gain.setTargetAtTime(on ? 0 : SFX, A.ctx.currentTime, 0.05);
    } catch (e) { /* 무시 */ }
  };

  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); } // MIDI 번호 → 주파수

  /* ── 소리의 재료 ── 모든 음: 0 에서 선형 어택 → (유지) → 지수 릴리즈. 충분히 작아진 뒤에 멈춘다(딱 소리 없음) */
  function envGain(t0, att, peak, hold, tau) {
    var g = A.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + att);
    g.gain.setTargetAtTime(0, t0 + att + hold, tau);
    g._end = t0 + att + hold + tau * 8;
    return g;
  }
  function osc(type, f, t0, t1, dest, cents) {
    var o = A.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (cents) o.detune.setValueAtTime(cents, t0);
    o.connect(dest); o.start(t0); o.stop(t1);
    return o;
  }
  /* 한 음(효과음용). slide: 끝 주파수 */
  function tone(dest, f, t0, dur, vol, type, slide) {
    var att = Math.min(0.012, dur / 3), g = envGain(t0, att, vol, Math.max(0, dur * 0.35 - att), dur * 0.16);
    g.connect(dest);
    var o = osc(type || 'sine', f, t0, g._end, g);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + dur);
  }
  /* 종소리(첼레스타풍): 기음 + 빨리 사라지는 배음 */
  function bell(dest, f, t0, vol, tau) {
    var g = envGain(t0, 0.006, vol, 0, tau || 0.32); g.connect(dest);
    osc('sine', f, t0, g._end, g);
    var g2 = envGain(t0, 0.004, vol * 0.22, 0, (tau || 0.32) * 0.35); g2.connect(dest);
    osc('sine', f * 3, t0, g2._end, g2);
  }
  var noiseBuf = null;
  /* 걸러 낸 잡음(바람·부서지는 소리). type: lowpass | bandpass */
  function noise(dest, t0, dur, vol, f1, f2, type) {
    var c = A.ctx;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    var f = c.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(f1, t0);
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    var att = Math.min(0.03, dur / 3), g = envGain(t0, att, vol, Math.max(0, dur * 0.4 - att), dur * 0.15);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t0, Math.random() * 0.5); s.stop(g._end);
  }

  /* ── 효과음: 부드럽게, 하지만 정답(밝게 올라감)과 오답(낮게 내려감)은 분명히 다르게 ── */
  var SFX_LIST = {
    click: function (d, t) { tone(d, 660, t, 0.07, 0.085); tone(d, 990, t + 0.028, 0.06, 0.045); },
    type: function (d, t) { tone(d, 520 + Math.random() * 90, t, 0.04, 0.03, 'triangle'); },
    next: function (d, t) { tone(d, 523, t, 0.1, 0.085, 'triangle'); },
    start: function (d, t) { [60, 67, 72].forEach(function (n, i) { tone(d, hz(n), t + i * 0.08, 0.2, 0.09, 'triangle'); }); },
    tick: function (d, t) { tone(d, 880, t, 0.06, 0.07); },
    tickHot: function (d, t) { tone(d, 1046, t, 0.07, 0.09); tone(d, 1046, t + 0.1, 0.07, 0.07); },
    timeup: function (d, t) { [523, 440, 330].forEach(function (f, i) { tone(d, f, t + i * 0.17, 0.3, 0.11, 'triangle'); }); },
    reveal: function (d, t) { noise(d, t, 0.36, 0.07, 300, 2200); bell(d, hz(72), t + 0.3, 0.1, 0.3); bell(d, hz(79), t + 0.3, 0.08, 0.3); },
    ok: function (d, t) { [72, 76, 79, 84].forEach(function (n, i) { bell(d, hz(n), t + i * 0.085, 0.13, 0.22); }); },
    bad: function (d, t) { tone(d, 233, t, 0.34, 0.15, 'triangle', 150); tone(d, 185, t + 0.2, 0.46, 0.14, 'triangle', 104); },
    mark: function (d, t) { tone(d, 784, t, 0.1, 0.09); },
    coin: function (d, t) { tone(d, hz(88), t, 0.08, 0.06); tone(d, hz(93), t + 0.07, 0.22, 0.06); },
    item: function (d, t) { [76, 81, 88].forEach(function (n, i) { bell(d, hz(n), t + i * 0.06, 0.09, 0.2); }); },
    power: function (d, t) { tone(d, 196, t, 0.48, 0.09, 'triangle', 784); noise(d, t, 0.46, 0.045, 400, 1800); },
    shield: function (d, t) { tone(d, 147, t, 0.36, 0.13, 'triangle'); tone(d, hz(67), t + 0.05, 0.5, 0.1); noise(d, t, 0.14, 0.05, 900); },
    whoosh: function (d, t) { noise(d, t, 0.42, 0.085, 250, 1400); },
    crack: function (d, t) { for (var i = 0; i < 3; i++) tone(d, 1500 + Math.random() * 800, t + i * 0.07 + Math.random() * 0.03, 0.06, 0.045); noise(d, t, 0.1, 0.035, 1800); },
    shatter: function (d, t) {
      noise(d, t, 0.9, 0.2, 2400, 400, 'lowpass'); tone(d, 110, t, 0.8, 0.2, 'sine', 45);
      for (var i = 0; i < 7; i++) tone(d, 900 + Math.random() * 1400, t + 0.05 + Math.random() * 0.6, 0.16, 0.05);
    },
    step: function (d, t) { tone(d, 240, t, 0.09, 0.07, 'triangle', 330); },
    go: function (d, t) { tone(d, 784, t, 0.3, 0.1); tone(d, 1175, t, 0.3, 0.07); },
    foul: function (d, t) { tone(d, 160, t, 0.5, 0.14, 'triangle', 118); tone(d, 113, t + 0.02, 0.5, 0.1); },
    drum: function (d, t) { for (var i = 0; i < 26; i++) { tone(d, 98, t + i * 0.075, 0.11, 0.05 + i * 0.006, 'sine', 70); noise(d, t + i * 0.075, 0.06, 0.012 + i * 0.0012, 260, 0, 'lowpass'); } },
    fanfare: function (d, t) {
      var seq = [[60, 0], [64, 0.14], [67, 0.28], [72, 0.42], [67, 0.62], [72, 0.76], [76, 0.9], [79, 1.04]];
      seq.forEach(function (s) { tone(d, hz(s[0]), t + s[1], 0.32, 0.1, 'triangle'); tone(d, hz(s[0] + 12), t + s[1], 0.32, 0.05); });
      [60, 72, 76, 79, 84].forEach(function (n) { tone(d, hz(n), t + 1.25, 1.5, 0.075, 'triangle'); });
    },
    /* 새총 미니게임(병뚜껑 컬링 · 종이공 농구) */
    pluck: function (d, t) { tone(d, 196, t, 0.16, 0.1, 'triangle', 392); noise(d, t, 0.12, 0.03, 700, 1600); },
    slide: function (d, t, dur) { dur = Math.min(6, Math.max(0.3, Number(dur) || 1.5)); noise(d, t, dur, 0.05, 1500, 320); noise(d, t, dur, 0.025, 420, 160, 'lowpass'); }, // dur: 미끄러지는 시간(초)
    settle: function (d, t) { tone(d, 174, t, 0.14, 0.1, 'triangle', 130); bell(d, hz(60), t + 0.02, 0.06, 0.2); },
    ring: function (d, t) { [79, 84, 91].forEach(function (n, i) { bell(d, hz(n), t + i * 0.07, 0.1, 0.3); }); },
    thud: function (d, t) { tone(d, 150, t, 0.1, 0.09, 'triangle', 100); noise(d, t, 0.07, 0.03, 500, 0, 'lowpass'); },
    rim: function (d, t) { tone(d, 520, t, 0.12, 0.06, 'triangle', 470); bell(d, hz(81), t, 0.04, 0.12); },
    swish: function (d, t) { noise(d, t, 0.3, 0.07, 2400, 700); [76, 79, 84].forEach(function (n, i) { bell(d, hz(n), t + 0.1 + i * 0.07, 0.11, 0.26); }); },
    /* 최종 결과: 폭죽 두 번(펑!) + 짧고 밝은 축하 가락(약 1.3초) */
    cheers: function (d, t) {
      noise(d, t, 0.16, 0.09, 1400, 5200); noise(d, t + 0.22, 0.14, 0.07, 1800, 6000);
      [[72, 0.08], [76, 0.2], [79, 0.32], [84, 0.48]].forEach(function (s) { bell(d, hz(s[0]), t + s[1], 0.12, 0.3); tone(d, hz(s[0]), t + s[1], 0.18, 0.05, 'triangle'); });
      [76, 79, 84].forEach(function (n) { bell(d, hz(n), t + 0.7, 0.09, 0.6); });
    },
    clear: function (d, t) { [67, 72, 76, 79, 84].forEach(function (n, i) { bell(d, hz(n), t + i * 0.1, 0.12, 0.3); }); },
    register: function (d, t) { noise(d, t, 0.05, 0.05, 2600); bell(d, hz(91), t + 0.05, 0.1, 0.35); bell(d, hz(96), t + 0.12, 0.08, 0.4); } // [shop hook] 상점 구입(계산대 띵)
  };
  /* 짧은 소리는 같은 크기라도 작게 들리므로 소리마다 보정한다(측정값 기준: 가장 큰 소리도 -16 dBFS 아래) */
  var TRIM = { pluck: 1.6, slide: 2.2, settle: 1.8, thud: 2, rim: 2, click: 1.9, type: 2.8, next: 2, tick: 3, tickHot: 2.1, timeup: 1.3, bad: 1.3, mark: 2.2, coin: 1.8, power: 1.5, whoosh: 2.8, crack: 2.5, step: 2.2, go: 1.25, drum: 0.75 };
  A.sfx = function (name, arg) {
    if (!A.ctx || A.ctx.state !== 'running' || A.muted || !SFX_LIST[name]) return;
    try {
      var g = A.ctx.createGain(); g.gain.value = TRIM[name] || 1; g.connect(A.sfxGain); // 소리마다 음량 보정
      SFX_LIST[name](g, A.ctx.currentTime + 0.005, arg);
      setTimeout(function () { try { g.disconnect(); } catch (e) { /* 무시 */ } }, 8000);
    } catch (e) { /* 소리 실패는 진행에 영향 없음 */ }
  };
  /* 기억력 타일 음 */
  A.note = function (i) {
    if (!A.ctx || A.ctx.state !== 'running' || A.muted) return;
    var scale = [60, 62, 64, 67, 69, 72, 74, 76, 79];
    try { bell(A.sfxGain, hz(scale[i % scale.length]), A.ctx.currentTime + 0.005, 0.15, 0.24); } catch (e) { /* 무시 */ }
  };

  /* ── 배경음악: 악기 ── (d: 테마 하나가 쓰는 버스 묶음) */
  var INS = {
    /* 스트링 패드: 살짝 어긋난 삼각파 두 줄, 느린 어택 */
    pad: function (d, n, t, dur, v) {
      var att = Math.min(0.9, dur * 0.4), g = envGain(t, att, v, dur - att, 0.5); g.connect(d.pad);
      osc('triangle', hz(n), t, g._end, g, -6); osc('triangle', hz(n), t, g._end, g, 7);
      var g2 = envGain(t, att * 1.2, v * 0.3, dur - att, 0.4); g2.connect(d.pad); osc('sine', hz(n) * 2, t, g2._end, g2, 3); // 옥타브 위 배음(작은 스피커에서도 들리게)
    },
    /* 하프: 뜯는 소리 */
    harp: function (d, n, t, dur, v) {
      v *= 1.3;
      var g = envGain(t, 0.006, v, 0, 0.3 + 0.12 * Math.min(2, dur)); g.connect(d.harp); osc('triangle', hz(n), t, g._end, g);
      var g2 = envGain(t, 0.005, v * 0.3, 0, 0.12); g2.connect(d.harp); osc('sine', hz(n) * 2, t, g2._end, g2); // 뜯는 순간의 밝은 배음
    },
    bell: function (d, n, t, dur, v) { bell(d.bell, hz(n), t, v, 0.26 + 0.14 * Math.min(2, dur)); },
    /* 플루트: 사인 + 옅은 삼각파, 긴 음에는 늦게 걸리는 약한 비브라토 */
    flute: function (d, n, t, dur, v) {
      v *= 1.35;
      var c = A.ctx, f = hz(n), g = envGain(t, 0.07, v, Math.max(0.02, dur - 0.09), 0.09); g.connect(d.lead);
      var o1 = osc('sine', f, t, g._end, g), g2 = c.createGain(); g2.gain.value = 0.3; g2.connect(g);
      var o2 = osc('triangle', f, t, g._end, g2);
      var g3 = c.createGain(); g3.gain.value = 0.16; g3.connect(g); osc('sine', f * 2, t, g._end, g3); // 숨결 같은 2배음
      if (dur > 0.45) {
        var lfo = c.createOscillator(), lg = c.createGain();
        lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t + 0.2); lg.gain.linearRampToValueAtTime(f * 0.0055, t + 0.55);
        lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency); lfo.start(t); lfo.stop(g._end);
      }
    },
    /* 낮은 현(길게) */
    low: function (d, n, t, dur, v) {
      v *= 0.5;
      var att = Math.min(0.16, dur * 0.3), g = envGain(t, att, v, dur - att, 0.26); g.connect(d.low);
      osc('sine', hz(n), t, g._end, g); osc('triangle', hz(n), t, g._end, g, 4); osc('triangle', hz(n) * 2, t, g._end, g, -3);
    },
    /* 낮은 현(짧게 뜯음) */
    pizz: function (d, n, t, dur, v) { v *= 0.55; var g = envGain(t, 0.008, v, 0, 0.2); g.connect(d.low); osc('sine', hz(n), t, g._end, g); osc('triangle', hz(n), t, g._end, g); osc('triangle', hz(n) * 2, t, g._end, g); },
    /* 부드러운 팀파니: 살짝 내려앉는 낮은 사인 */
    timp: function (d, n, t, dur, v) {
      v *= 0.7;
      var g = envGain(t, 0.006, v, 0.02, 0.36); g.connect(d.perc);
      var o = osc('sine', hz(n) * 1.35, t, g._end, g); o.frequency.exponentialRampToValueAtTime(hz(n), t + 0.07);
      var g2 = envGain(t, 0.004, v * 0.35, 0, 0.07); g2.connect(d.perc); osc('triangle', hz(n) * 2, t, g2._end, g2);
    }
  };

  /* ── 배경음악: 악보 ──
   * ch  : 마디마다 화음 하나(예: D A/C# Bm Gmaj7 Asus4)
   * mel : 가락. 음계의 몇째 음(1~7)인지로 적는다. ' = 한 옥타브 위, , = 아래, # b = 반음, _ = 쉼, :길이(박, 기본 1). 마디는 | 로 나눈다
   * arr : 단마다의 편성 — pad(패드 음량) hi(높은 패드) arp(아르페지오 무늬) bass(long·pizz·pulse) timp(bar·two·heart·drive) lead(flute·bell·both) echo */
  var ARP = { // 8분음표 무늬(화음 구성음의 번호, null = 쉼)
    up: [0, 1, 2, 3, 4, 3, 2, 1], wave: [0, 2, 1, 3, 2, 4, 3, 2], broken: [0, 2, 4, 2, 1, 2, 4, 2], tick: [0, 2, 1, 2, 0, 2, 1, 2],
    off: [null, 1, null, 2, null, 1, null, 3], slow: [0, null, 2, null, 1, null, 3, null], sparse: [null, null, 2, null, null, null, 3, null],
    w1: [null, null, 1, 2, 1, 2], w2: [0, 1, 2, 3, 2, 1], w3: [null, null, 2, null, 3, null]
  };
  var THEMES = {
    /* 타이틀: 넓고 느린 서곡 */
    title: {
      bpm: 76, beats: 4, key: 62, minor: false,
      sec: {
        A: { ch: 'D A/C# Bm G D/F# G Em7 Asus4', mel: "3:2 5 1' | 7:2 5:2 | 6:2 1' 2' | 1':2 6 5 | 5:2 1' 3' | 1':1.5 2':.5 6:2 | 4:2 2 4 | 5:3 _" },
        B: { ch: 'Bm G D A Bm G Em7 A', mel: "3' 2' 1' 6 | 1':3 6 | 5 6 1' 3' | 2':3 _ | 3' 2' 1' 6 | 6:2 1' 6 | 4 5 6 1' | 2':2 7:2" }
      },
      arr: {
        a1: { pad: 0.05, arp: 'up', av: 0.05, bass: 'long', bv: 0.1, lead: 'flute', lv: 0.085 },
        a2: { pad: 0.05, hi: 0.02, arp: 'wave', av: 0.05, bass: 'long', bv: 0.11, timp: 'two', tv: 0.13, lead: 'both', lv: 0.08 },
        b: { pad: 0.055, hi: 0.022, arp: 'broken', av: 0.045, bass: 'long', bv: 0.11, timp: 'bar', tv: 0.12, lead: 'flute', lv: 0.09, echo: true },
        a3: { pad: 0.055, hi: 0.024, arp: 'wave', av: 0.05, bass: 'long', bv: 0.12, timp: 'bar', tv: 0.14, lead: 'both', lv: 0.085, echo: true }
      },
      form: [['A', 'a1'], ['A', 'a2'], ['B', 'b'], ['A', 'a3']]
    },
    /* 월드맵: 가볍게 걷는 모험 */
    map: {
      bpm: 100, beats: 4, key: 67, minor: false,
      sec: {
        A: { ch: 'G D/F# Em C G/B C Am7 D', mel: "5:1.5 3:.5 1 3 | 2:1.5 7,:.5 5, 7, | 3:1.5 5:.5 6 5 | 6:2 4 3 | 1':1.5 7:.5 5 3 | 4:1.5 6:.5 1' 6 | 2' 1' 6 1' | 2':2 7 5" },
        B: { ch: 'Em C G D Em C Am7 D', mel: "3' 3':.5 2':.5 3' 5' | 1':3 6 | 1' 1':.5 7:.5 1' 2' | 2':3 _ | 3' 3':.5 2':.5 3' 5' | 4':2 1' 3' | 2' 1' 6 1' | 7:2 2':2" }
      },
      arr: {
        a1: { pad: 0.04, arp: 'wave', av: 0.055, bass: 'pizz', bv: 0.11, lead: 'flute', lv: 0.085 },
        a2: { pad: 0.045, arp: 'up', av: 0.055, bass: 'pizz', bv: 0.11, lead: 'both', lv: 0.08, echo: true },
        b: { pad: 0.05, hi: 0.018, arp: 'broken', av: 0.05, bass: 'pizz', bv: 0.11, timp: 'two', tv: 0.1, lead: 'flute', lv: 0.085 },
        a3: { pad: 0.05, hi: 0.018, arp: 'wave', av: 0.055, bass: 'pizz', bv: 0.12, timp: 'two', tv: 0.1, lead: 'both', lv: 0.08, echo: true }
      },
      form: [['A', 'a1'], ['A', 'a2'], ['B', 'b'], ['A', 'a3']]
    },
    /* 숨의 숲(생명과학): 따뜻한 왈츠 */
    forest: {
      bpm: 112, beats: 3, key: 65, minor: false,
      sec: {
        A: { ch: 'F C/E Dm Bb F/A Bb Gm7 C', mel: "5:2 6 | 5:2 2 | 6:2 1' | 1':3 | 3':2 1' | 4':2 2' | 2' 1' 6 | 5:3" },
        B: { ch: 'Dm Am Bb F Gm Dm Bb C', mel: "6 1' 3' | 3':2 2' | 4' 3' 2' | 1':3 | 2' 4' 2' | 1':2 6 | 4 6 1' | 2':2 7" }
      },
      arr: {
        a1: { pad: 0.045, arp: 'w1', av: 0.055, bass: 'pizz', bv: 0.11, lead: 'flute', lv: 0.085 },
        a2: { pad: 0.045, arp: 'w2', av: 0.05, bass: 'pizz', bv: 0.11, lead: 'both', lv: 0.08 },
        b: { pad: 0.05, hi: 0.018, arp: 'w1', av: 0.055, bass: 'pizz', bv: 0.11, lead: 'flute', lv: 0.085, echo: true },
        a3: { pad: 0.05, hi: 0.018, arp: 'w2', av: 0.05, bass: 'pizz', bv: 0.12, lead: 'both', lv: 0.08, echo: true }
      },
      form: [['A', 'a1'], ['A', 'a2'], ['B', 'b'], ['A', 'a3']]
    },
    /* 플라스크 군도(화학): 톡톡 튀는 첼레스타, 가운데는 플루트로 풀어 준다 */
    lab: {
      bpm: 104, beats: 4, key: 69, minor: true,
      sec: {
        A: { ch: 'Am F C E Am F Dm E', mel: "1:.5 3:.5 5:.5 3:.5 1' _ | 6:.5 1':.5 3':.5 1':.5 6 _ | 5:.5 3:.5 5:.5 7:.5 5 _ | #7:.5 5:.5 2:.5 5:.5 #7 _ | 1':.5 5:.5 3:.5 5:.5 1' 3' | 1':.5 6:.5 3:.5 6:.5 1' _ | 4:.5 6:.5 1':.5 6:.5 4 2 | 5 #7 2' _" },
        B: { ch: 'C G Am Em F C Dm E', mel: "5:2 3' 2' | 7:3 2' | 1':2 5 3 | 5:3 _ | 6:2 1' 3' | 3':2 7 5 | 4:2 6 1' | 2':2 #7:2" }
      },
      arr: {
        a1: { pad: 0.04, arp: 'off', av: 0.05, bass: 'pizz', bv: 0.11, lead: 'bell', lv: 0.075 },
        a2: { pad: 0.045, arp: 'off', av: 0.05, bass: 'pizz', bv: 0.11, lead: 'bell', lv: 0.075, echo: true },
        b: { pad: 0.05, hi: 0.016, arp: 'wave', av: 0.045, bass: 'long', bv: 0.1, lead: 'flute', lv: 0.085 },
        a3: { pad: 0.045, hi: 0.016, arp: 'tick', av: 0.04, bass: 'pizz', bv: 0.11, timp: 'two', tv: 0.09, lead: 'bell', lv: 0.075, echo: true }
      },
      form: [['A', 'a1'], ['A', 'a2'], ['B', 'b'], ['A', 'a3']]
    },
    /* 인과의 탑(물리): 시계태엽처럼 고른 아르페지오 위의 곧은 선율 */
    tower: {
      bpm: 100, beats: 4, key: 64, minor: true,
      sec: {
        A: { ch: 'Em D C D Em G Am B', mel: "1:2 5:2 | 4 2 7,:2 | 3:2 6 1' | 7:2 4:2 | 5:2 1':2 | 7 5 7:2 | 1':2 6 4 | 5:3 _" },
        B: { ch: 'C D Em Em C D G B', mel: "6:1.5 1':.5 3':2 | 2':1.5 4':.5 2':2 | 3':2 1' 5 | 5:3 _ | 6:1.5 1':.5 3':2 | 4':2 2' 7 | 7:2 3' 5' | 5':2 2':2" }
      },
      arr: {
        a1: { pad: 0.04, arp: 'tick', av: 0.05, bass: 'long', bv: 0.1, lead: 'flute', lv: 0.085 },
        a2: { pad: 0.045, arp: 'tick', av: 0.05, bass: 'pizz', bv: 0.11, lead: 'both', lv: 0.08 },
        b: { pad: 0.05, hi: 0.018, arp: 'up', av: 0.048, bass: 'long', bv: 0.11, timp: 'two', tv: 0.1, lead: 'flute', lv: 0.085, echo: true },
        a3: { pad: 0.05, hi: 0.018, arp: 'tick', av: 0.05, bass: 'pizz', bv: 0.12, timp: 'two', tv: 0.1, lead: 'both', lv: 0.08, echo: true }
      },
      form: [['A', 'a1'], ['A', 'a2'], ['B', 'b'], ['A', 'a3']]
    },
    /* 판의 대지(지구과학): 느리고 묵직하게 — 낮은 현과 심장 박동 같은 팀파니 */
    earth: {
      bpm: 72, beats: 4, key: 62, minor: true,
      sec: {
        A: { ch: 'Dm Bb F C Dm Bb Gm A', mel: "1:2 3 5 | 3:3 1 | 5:2 7 5 | 4:3 _ | 5:2 1' 5 | 1':2 6 3 | 4:2 6 4 | 5:3 _" },
        B: { ch: 'F C Dm Am Bb F Gm A', mel: "3':2 7 5 | 2':2 7 4 | 1':2 5 3 | 5:3 _ | 6:2 1' 3' | 5':2 3' 7 | 4':2 1' 6 | 5:2 #7:2" }
      },
      arr: {
        a1: { pad: 0.05, arp: 'slow', av: 0.045, bass: 'long', bv: 0.12, timp: 'heart', tv: 0.12, lead: 'flute', lv: 0.09 },
        a2: { pad: 0.05, arp: 'slow', av: 0.045, bass: 'long', bv: 0.12, timp: 'heart', tv: 0.13, lead: 'flute', lv: 0.09, echo: true },
        b: { pad: 0.055, hi: 0.018, arp: 'up', av: 0.042, bass: 'long', bv: 0.12, timp: 'heart', tv: 0.12, lead: 'both', lv: 0.08 },
        a3: { pad: 0.055, hi: 0.018, arp: 'wave', av: 0.042, bass: 'long', bv: 0.13, timp: 'heart', tv: 0.14, lead: 'both', lv: 0.08, echo: true }
      },
      form: [['A', 'a1'], ['A', 'a2'], ['B', 'b'], ['A', 'a3']]
    },
    /* FINAL · 맞대결: 낮은 현의 고른 맥박 위로 긴 선율 — 긴장감 */
    final: {
      bpm: 126, beats: 4, key: 60, minor: true,
      sec: {
        A: { ch: 'Cm Ab Eb Bb Cm Ab Fm G', mel: "1:1.5 3:.5 5:2 | 6:3 5 | 5:1.5 7:.5 3':2 | 2':3 _ | 1':1.5 7:.5 5:2 | 6:1.5 1':.5 3':2 | 4':2 1' 6 | 5:2 #7:2" },
        B: { ch: 'Fm Cm Ab Eb Fm Cm G G', mel: "4:2 6 1' | 3':2 1' 5 | 6:2 1' 3' | 5':3 _ | 4':2 6 4' | 3':2 5' 3' | 2':2 #7 2' | 5':4" }
      },
      arr: {
        a1: { pad: 0.04, bass: 'pulse', bv: 0.085, timp: 'two', tv: 0.11, lead: 'flute', lv: 0.085 },
        a2: { pad: 0.045, arp: 'tick', av: 0.035, bass: 'pulse', bv: 0.09, timp: 'drive', tv: 0.11, lead: 'flute', lv: 0.085, echo: true },
        b: { pad: 0.05, hi: 0.016, arp: 'off', av: 0.04, bass: 'pulse', bv: 0.09, timp: 'drive', tv: 0.12, lead: 'both', lv: 0.075 },
        a3: { pad: 0.05, hi: 0.018, arp: 'tick', av: 0.038, bass: 'pulse', bv: 0.095, timp: 'drive', tv: 0.13, lead: 'both', lv: 0.08, echo: true }
      },
      form: [['A', 'a1'], ['A', 'a2'], ['B', 'b'], ['A', 'a3']]
    },
    /* 엔딩: 타이틀 선율이 한 음 높여 돌아온다(벅차게), 가운데는 새 가락 */
    ending: {
      bpm: 84, beats: 4, key: 63, minor: false,
      sec: {
        A: { ch: 'Eb Bb/D Cm Ab Eb/G Ab Fm7 Bbsus4', mel: "3:2 5 1' | 7:2 5:2 | 6:2 1' 2' | 1':2 6 5 | 5:2 1' 3' | 1':1.5 2':.5 6:2 | 4:2 2 4 | 5:3 _" },
        B: { ch: 'Ab Bb Gm Cm Ab Bb Eb Bb', mel: "6:2 1' 3' | 2':3 7 | 7:2 5 7 | 1':3 _ | 6 1' 4':2 | 5':2 2' 7 | 3':2 5' 3' | 2':2 7:2" }
      },
      arr: {
        a1: { pad: 0.055, hi: 0.022, arp: 'wave', av: 0.05, bass: 'long', bv: 0.11, timp: 'two', tv: 0.13, lead: 'both', lv: 0.085 },
        a2: { pad: 0.055, hi: 0.024, arp: 'up', av: 0.05, bass: 'long', bv: 0.12, timp: 'bar', tv: 0.13, lead: 'both', lv: 0.085, echo: true },
        b: { pad: 0.06, hi: 0.024, arp: 'broken', av: 0.048, bass: 'long', bv: 0.12, timp: 'bar', tv: 0.14, lead: 'flute', lv: 0.095, echo: true },
        a3: { pad: 0.06, hi: 0.026, arp: 'wave', av: 0.05, bass: 'long', bv: 0.12, timp: 'bar', tv: 0.15, lead: 'both', lv: 0.09, echo: true }
      },
      form: [['A', 'a1'], ['A', 'a2'], ['B', 'b'], ['A', 'a3']]
    },
    /* 코어(프롤로그 · 발표 직전): 느리고 신비롭게 — 긴 패드와 드문드문한 종소리 */
    core: {
      bpm: 60, beats: 4, key: 69, minor: true,
      sec: {
        A: { ch: 'Am Fmaj7 C G Am Fmaj7 Dm7 Esus4', mel: "_ 5:2 1' | 5:3 _ | _ 3:2 5 | 2:3 _ | _ 1':2 5 | 6:2 3':2 | 4:2 1':2 | 2':3 _" },
        B: { ch: 'Dm7 Am Fmaj7 C Dm7 Am F E', mel: "6:2 4:2 | 5:3 _ | 1':2 6:2 | 7:3 _ | 4':2 3':2 | 1':2 5:2 | 6:2 1':2 | #7:3 _" }
      },
      arr: {
        a1: { pad: 0.055, arp: 'sparse', av: 0.045, bass: 'long', bv: 0.1, lead: 'bell', lv: 0.07 },
        a2: { pad: 0.055, hi: 0.018, arp: 'slow', av: 0.042, bass: 'long', bv: 0.1, lead: 'bell', lv: 0.07, echo: true },
        b: { pad: 0.06, hi: 0.02, arp: 'slow', av: 0.042, bass: 'long', bv: 0.11, lead: 'flute', lv: 0.075 },
        a3: { pad: 0.06, hi: 0.02, arp: 'slow', av: 0.045, bass: 'long', bv: 0.11, timp: 'two', tv: 0.09, lead: 'bell', lv: 0.07, echo: true }
      },
      form: [['A', 'a1'], ['A', 'a2'], ['B', 'b'], ['A', 'a3']]
    }
  };

  var PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var QUAL = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6] };
  function acc(s) { return s === '#' ? 1 : s === 'b' ? -1 : 0; }
  function chord(name) {
    var m = /^([A-G])([#b]?)(maj7|m7|m|7|sus4|sus2|dim)?(?:\/([A-G])([#b]?))?$/.exec(name);
    if (!m) throw new Error('화음을 읽을 수 없습니다: ' + name);
    var root = (PC[m[1]] + acc(m[2]) + 12) % 12, iv = QUAL[m[3] || ''];
    return { root: root, bass: m[4] ? (PC[m[4]] + acc(m[5]) + 12) % 12 : root, pcs: iv.map(function (i) { return (root + i) % 12; }) };
  }
  function place(pc, lo) { return lo + ((pc - lo) % 12 + 12) % 12; } // lo 이상에서 가장 낮은 그 음
  /* 가락 한 마디 → [{pos, n(MIDI, 쉼이면 null), d}] */
  function parseBar(str, th) {
    var scale = th.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], pos = 0, out = [];
    str.trim().split(/\s+/).forEach(function (tok) {
      var m = /^(_|([#b]?)([1-7])([',]*))(?::([\d.]+))?$/.exec(tok);
      if (!m) throw new Error('가락을 읽을 수 없습니다: ' + tok);
      var d = m[5] ? parseFloat(m[5]) : 1, n = null;
      if (m[1] !== '_') {
        n = th.key + scale[+m[3] - 1] + acc(m[2]);
        for (var i = 0; i < m[4].length; i++) n += m[4][i] === "'" ? 12 : -12;
      }
      out.push({ pos: pos, n: n, d: d }); pos += d;
    });
    if (Math.abs(pos - th.beats) > 1e-6) throw new Error('마디 길이가 맞지 않습니다(' + pos + '박): ' + str);
    return out;
  }
  /* 악보 → 박마다의 음 목록 */
  function compile(name) {
    var th = THEMES[name];
    if (th._c) return th._c;
    var beats = [], bpb = th.beats;
    function add(beat, k, n, off, dur, v) { beats[beat].push({ k: k, n: n, off: off, d: dur, v: v }); }
    th.form.forEach(function (f) {
      var sec = th.sec[f[0]], arr = th.arr[f[1]], chords = sec.ch.trim().split(/\s+/), bars = sec.mel.split('|');
      if (bars.length !== chords.length) throw new Error(name + ': 화음과 가락의 마디 수가 다릅니다');
      chords.forEach(function (cn, b) {
        var base = beats.length, ch = chord(cn), i;
        for (i = 0; i < bpb; i++) beats.push([]);
        var bassN = place(ch.bass, 36), padN = ch.pcs.map(function (pc) { return place(pc, 52); }).sort(function (x, y) { return x - y; });
        var arpN = []; // 화음 구성음을 아래에서 위로 두 옥타브
        for (var o = 0; o < 2; o++) ch.pcs.slice(0, 3).forEach(function (pc) { arpN.push(place(pc, 59) + o * 12); });
        arpN.sort(function (x, y) { return x - y; });
        if (arr.pad) padN.forEach(function (n) { add(base, 'pad', n, 0, bpb, arr.pad); });
        if (arr.hi) add(base, 'pad', place(ch.pcs[b % 2 ? 1 : 2], 67), 0, bpb, arr.hi);
        if (arr.bass === 'long') add(base, 'low', bassN, 0, bpb, arr.bv);
        else if (arr.bass === 'pizz') { add(base, 'pizz', bassN, 0, 1, arr.bv); if (bpb === 4) add(base + 2, 'pizz', place(ch.root + 7, 36), 0, 1, arr.bv * 0.8); }
        else if (arr.bass === 'pulse') for (i = 0; i < bpb * 2; i++) add(base + (i >> 1), 'pizz', bassN + (i % 4 === 3 ? 12 : 0), (i % 2) * 0.5, 0.5, arr.bv * (i % 2 ? 0.62 : 1));
        if (arr.arp) ARP[arr.arp].forEach(function (ix, e) {
          if (ix == null || e >= bpb * 2) return;
          add(base + (e >> 1), 'harp', arpN[ix % arpN.length], (e % 2) * 0.5, 1, arr.av * (e === 0 ? 1.15 : e % 2 ? 0.8 : 1));
        });
        if (arr.timp === 'bar' || (arr.timp === 'two' && b % 2 === 0)) add(base, 'timp', bassN, 0, 1, arr.tv);
        else if (arr.timp === 'heart') { add(base, 'timp', bassN, 0, 1, arr.tv); add(base + 2, 'timp', bassN, 0.5, 1, arr.tv * 0.55); }
        else if (arr.timp === 'drive') { add(base, 'timp', bassN, 0, 1, arr.tv); add(base + bpb - 1, 'timp', bassN, 0.5, 1, arr.tv * 0.6); if (b % 2) add(base + 2, 'timp', bassN, 0, 1, arr.tv * 0.7); }
        parseBar(bars[b], th).forEach(function (nt) {
          if (nt.n == null) return;
          var bt = base + Math.floor(nt.pos + 1e-6), off = nt.pos - Math.floor(nt.pos + 1e-6);
          if (arr.lead === 'flute' || arr.lead === 'both') add(bt, 'flute', nt.n, off, nt.d, arr.lv);
          if (arr.lead === 'bell') add(bt, 'bell', nt.n, off, nt.d, arr.lv);
          if (arr.lead === 'both') add(bt, 'bell', nt.n + 12, off, nt.d, arr.lv * 0.5);
          if (arr.echo && nt.d >= 1) { // 메아리: 반 박 뒤, 한 옥타브 위의 하프
            var ep = nt.pos + 0.5, eb = base + Math.floor(ep + 1e-6);
            if (eb < base + bpb) add(eb, 'harp', nt.n + 12, ep - Math.floor(ep + 1e-6), 1, arr.lv * 0.34);
          }
        });
      });
    });
    th._c = { beats: beats, spb: 60 / th.bpm };
    return th._c;
  }
  A._themes = THEMES; A._compile = compile; A._chord = chord; A._parseBar = parseBar; // 악보 검사용(tools)

  /* ── 배경음악: 재생 ── */
  function makeDeck(name) {
    var c = A.ctx, now = c.currentTime, cp = compile(name);
    var d = { name: name, beats: cp.beats, spb: cp.spb, i: 0, t: now + 0.15, g: c.createGain() };
    d.g.gain.setValueAtTime(0, now); d.g.gain.linearRampToValueAtTime(1, now + XF); // 페이드 인
    d.g.connect(A.bgmGain);
    function bus(freq) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = 0.6; f.connect(d.g); return f; }
    d.pad = bus(1700); d.harp = bus(3200); d.bell = bus(3600); d.lead = bus(3200); d.low = bus(700); d.perc = bus(420);
    return d;
  }
  function dropDeck(d, hard) {
    if (!d) return;
    var c = A.ctx, now = c.currentTime;
    try {
      d.g.gain.cancelScheduledValues(now);
      if (hard) d.g.gain.setValueAtTime(0, now);
      else { d.g.gain.setValueAtTime(Math.min(1, Math.max(0, d.g.gain.value)), now); d.g.gain.linearRampToValueAtTime(0, now + XF); } // 페이드 아웃
    } catch (e) { /* 무시 */ }
    setTimeout(function () { try { d.g.disconnect(); } catch (e) { /* 무시 */ } }, hard ? 50 : (XF + 3) * 1000);
  }
  function tick() {
    var d = deck;
    if (!d || !A.ctx || A.ctx.state !== 'running') return;
    var now = A.ctx.currentTime;
    if (d.t < now - 0.02) { // 뒤처졌다(창이 가려져 타이머가 느려진 경우): 밀린 박은 건너뛴다
      var skip = Math.ceil((now + 0.05 - d.t) / d.spb);
      d.i += skip; d.t += skip * d.spb;
    }
    while (d.t < now + A._ahead) {
      var evs = d.beats[d.i % d.beats.length];
      for (var k = 0; k < evs.length; k++) {
        var e = evs[k];
        INS[e.k](d, e.n, d.t + e.off * d.spb, e.d * d.spb, e.v);
      }
      d.i++; d.t += d.spb;
    }
  }
  A.bgm = function (theme) {
    A.want = theme;
    if (!A.ctx || A.ctx.state !== 'running') return;
    if (theme === A.theme) return;
    A.theme = theme;
    dropDeck(deck); deck = null;
    if (!theme || !THEMES[theme]) return;
    try { deck = makeDeck(theme); } catch (e) { deck = null; return; } // 소리 실패는 진행에 영향 없음
    if (!timer) timer = setInterval(function () { try { tick(); } catch (e) { /* 무시 */ } }, 110);
    try { tick(); } catch (e) { /* 무시 */ }
  };

  /* 이 창이 물러날 때: 배경음악과 남은 효과음을 모두 멈춘다. 다시 이어받을 때(A.wake)까지 켜지지 않는다 */
  A.halt = function () {
    A.halted = true; A.want = null; A.theme = null;
    if (timer) { clearInterval(timer); timer = null; }
    try { dropDeck(deck, true); } catch (e) { /* 무시 */ }
    deck = null;
    try { if (A.master) A.master.gain.value = 0; if (A.ctx && A.ctx.state === 'running') A.ctx.suspend(); } catch (e) { /* 무시 */ }
  };
  A.wake = function () {
    if (!A.halted) return;
    A.halted = false;
    try { if (A.master) A.master.gain.value = A.muted ? 0 : 1; } catch (e) { /* 무시 */ }
    A.unlock();
  };
  SL.audio = A;
})();
