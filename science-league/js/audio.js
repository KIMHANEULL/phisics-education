/* 소리: 전부 WebAudio 합성(파일 없음). 첫 터치 뒤에 시작된다. */
(function () {
  var SL = window.SL;
  var A = { ctx: null, master: null, bgmGain: null, sfxGain: null, muted: false, theme: null, want: null };
  var timer = null, step = 0, nextT = 0;

  A.muted = SL.store.getMuted();

  function ensure() {
    if (A.ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      A.ctx = new AC();
      A.master = A.ctx.createGain(); A.master.gain.value = A.muted ? 0 : 1; A.master.connect(A.ctx.destination);
      A.bgmGain = A.ctx.createGain(); A.bgmGain.gain.value = 0.5; A.bgmGain.connect(A.master);
      A.sfxGain = A.ctx.createGain(); A.sfxGain.gain.value = 0.9; A.sfxGain.connect(A.master);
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

  function tone(dest, freq, t0, dur, type, vol, slide) {
    var c = A.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  var noiseBuf = null;
  function noise(dest, t0, dur, vol, f1, f2) {
    var c = A.ctx;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(f1, t0);
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t0); s.stop(t0 + dur + 0.05);
  }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); } // MIDI 번호 → 주파수

  var SFX = {
    click: function (d, t) { tone(d, 720, t, 0.06, 'square', 0.06); tone(d, 1080, t + 0.03, 0.05, 'square', 0.04); },
    type: function (d, t) { tone(d, 900 + Math.random() * 200, t, 0.025, 'triangle', 0.035); },
    next: function (d, t) { tone(d, 520, t, 0.07, 'triangle', 0.1); },
    start: function (d, t) { [60, 67, 72].forEach(function (n, i) { tone(d, hz(n), t + i * 0.07, 0.16, 'square', 0.09); }); },
    tick: function (d, t) { tone(d, 1200, t, 0.04, 'square', 0.05); },
    tickHot: function (d, t) { tone(d, 1500, t, 0.07, 'square', 0.1); },
    timeup: function (d, t) { tone(d, 440, t, 0.18, 'sawtooth', 0.12); tone(d, 330, t + 0.18, 0.4, 'sawtooth', 0.12); },
    reveal: function (d, t) { noise(d, t, 0.35, 0.12, 400, 4000); tone(d, hz(72), t + 0.3, 0.4, 'triangle', 0.14); tone(d, hz(79), t + 0.3, 0.4, 'triangle', 0.1); },
    ok: function (d, t) { [72, 76, 79, 84].forEach(function (n, i) { tone(d, hz(n), t + i * 0.08, 0.22, 'triangle', 0.16); }); },
    bad: function (d, t) { tone(d, 220, t, 0.3, 'sawtooth', 0.14, 90); tone(d, 160, t + 0.05, 0.35, 'square', 0.07, 70); },
    mark: function (d, t) { tone(d, 880, t, 0.08, 'triangle', 0.12); },
    coin: function (d, t) { tone(d, hz(88), t, 0.08, 'square', 0.07); tone(d, hz(93), t + 0.07, 0.22, 'square', 0.07); },
    item: function (d, t) { [76, 81, 88, 93].forEach(function (n, i) { tone(d, hz(n), t + i * 0.05, 0.18, 'sine', 0.14); }); },
    power: function (d, t) { tone(d, 200, t, 0.45, 'sawtooth', 0.1, 1600); noise(d, t, 0.45, 0.08, 500, 6000); },
    shield: function (d, t) { tone(d, 180, t, 0.3, 'square', 0.12); tone(d, hz(67), t + 0.05, 0.5, 'triangle', 0.12); noise(d, t, 0.15, 0.1, 2500); },
    whoosh: function (d, t) { noise(d, t, 0.45, 0.14, 300, 3500); },
    shatter: function (d, t) {
      noise(d, t, 0.9, 0.3, 5000, 600); tone(d, 90, t, 0.8, 'sawtooth', 0.2, 40);
      for (var i = 0; i < 9; i++) tone(d, 1800 + Math.random() * 3000, t + 0.05 + Math.random() * 0.7, 0.12, 'triangle', 0.07);
    },
    step: function (d, t) { tone(d, 300, t, 0.08, 'triangle', 0.1, 500); },
    go: function (d, t) { tone(d, hz(84), t, 0.3, 'square', 0.14); },
    foul: function (d, t) { tone(d, 150, t, 0.5, 'square', 0.14); },
    drum: function (d, t) { for (var i = 0; i < 28; i++) noise(d, t + i * 0.07, 0.06, 0.05 + i * 0.006, 220); },
    fanfare: function (d, t) {
      var seq = [[60, 0], [64, 0.14], [67, 0.28], [72, 0.42], [67, 0.62], [72, 0.76], [76, 0.9], [79, 1.04]];
      seq.forEach(function (s) { tone(d, hz(s[0]), t + s[1], 0.3, 'square', 0.1); tone(d, hz(s[0] + 12), t + s[1], 0.3, 'triangle', 0.08); });
      [72, 76, 79, 84].forEach(function (n) { tone(d, hz(n), t + 1.25, 1.4, 'triangle', 0.1); });
    },
    clear: function (d, t) { [67, 72, 76, 79, 84].forEach(function (n, i) { tone(d, hz(n), t + i * 0.1, 0.35, 'triangle', 0.14); }); }
  };
  A.sfx = function (name) {
    if (!A.ctx || A.ctx.state !== 'running' || A.muted || !SFX[name]) return;
    try { SFX[name](A.sfxGain, A.ctx.currentTime + 0.005); } catch (e) { /* 소리 실패는 진행에 영향 없음 */ }
  };
  /* 기억력 타일 음 */
  A.note = function (i) {
    if (!A.ctx || A.ctx.state !== 'running' || A.muted) return;
    var scale = [60, 62, 64, 67, 69, 72, 74, 76, 79];
    tone(A.sfxGain, hz(scale[i % scale.length]), A.ctx.currentTime + 0.005, 0.3, 'triangle', 0.18);
  };

  /* ── 배경음: 지역별 코드 진행 + 아르페지오 ── */
  var THEMES = {
    core:   { bpm: 84,  wave: 'triangle', chords: [[50, 57, 62, 65], [46, 53, 58, 62], [41, 53, 57, 60], [48, 55, 60, 64]], pat: [0, 2, 3, 2, 1, 2, 3, 2], oct: 12, vol: 0.05, pad: 0.03 },
    forest: { bpm: 92,  wave: 'triangle', chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 53, 57, 60], [43, 55, 59, 62]], pat: [0, 1, 2, 3, 2, 1, 2, 3], oct: 12, vol: 0.055, pad: 0.03 },
    lab:    { bpm: 116, wave: 'square',   chords: [[45, 57, 60, 64], [44, 56, 60, 63], [43, 55, 59, 62], [42, 54, 58, 61]], pat: [0, 3, 1, 3, 2, 3, 1, 3], oct: 12, vol: 0.028, pad: 0.022 },
    tower:  { bpm: 126, wave: 'sawtooth', chords: [[40, 52, 55, 59], [36, 52, 55, 60], [43, 50, 55, 59], [38, 50, 54, 57]], pat: [0, 1, 2, 3, 0, 1, 2, 3], oct: 12, vol: 0.024, pad: 0.025 },
    earth:  { bpm: 100, wave: 'triangle', chords: [[38, 50, 53, 57], [39, 51, 55, 58], [38, 50, 53, 57], [36, 48, 52, 55]], pat: [0, 2, 1, 2, 3, 2, 1, 2], oct: 0, vol: 0.07, pad: 0.03, drum: true },
    final:  { bpm: 138, wave: 'sawtooth', chords: [[38, 50, 53, 57], [34, 50, 53, 58], [36, 48, 52, 55], [33, 49, 52, 57]], pat: [0, 3, 2, 3, 1, 3, 2, 3], oct: 12, vol: 0.026, pad: 0.028, drum: true }
  };
  function schedule() {
    var th = THEMES[A.theme];
    if (!th || !A.ctx) return;
    var spb = 60 / th.bpm / 2; // 8분음표
    while (nextT < A.ctx.currentTime + 0.35) {
      var bar = Math.floor(step / 8) % th.chords.length, i = step % 8, ch = th.chords[bar];
      tone(A.bgmGain, hz(ch[th.pat[i]] + th.oct), nextT, spb * 1.6, th.wave, th.vol);
      if (i === 0) {
        tone(A.bgmGain, hz(ch[0] - 12), nextT, spb * 7.5, 'sine', th.vol * 2.2);
        tone(A.bgmGain, hz(ch[1]), nextT, spb * 8, 'sine', th.pad);
        tone(A.bgmGain, hz(ch[2]) * 1.004, nextT, spb * 8, 'sine', th.pad);
      }
      if (th.drum) {
        if (i % 4 === 0) tone(A.bgmGain, 110, nextT, 0.16, 'sine', 0.12, 45);
        if (i % 4 === 2) noise(A.bgmGain, nextT, 0.06, 0.03, 3000);
      }
      nextT += spb; step++;
    }
  }
  A.bgm = function (theme) {
    A.want = theme;
    if (!A.ctx || A.ctx.state !== 'running') return;
    if (theme === A.theme) return;
    A.theme = theme;
    if (timer) { clearInterval(timer); timer = null; }
    if (!theme || !THEMES[theme]) return;
    step = 0; nextT = A.ctx.currentTime + 0.25;
    timer = setInterval(schedule, 100);
  };

  /* 이 창이 물러날 때: 배경음악과 남은 효과음을 모두 멈춘다. 다시 이어받을 때(A.wake)까지 켜지지 않는다 */
  A.halt = function () {
    A.halted = true; A.want = null; A.theme = null;
    if (timer) { clearInterval(timer); timer = null; }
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
