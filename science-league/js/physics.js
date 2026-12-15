/* 물리 계산 (UI와 분리 — 따로 검증할 수 있게 순수 함수만 둔다)
 * 「위치 예측」 미니게임: 일직선 위 등가속도 운동.
 *   x(t) = x0 + v0·t + ½·a·t²
 *   v(t) = v0 + a·t
 * 단위: 위치 m, 속도 m/s, 가속도 m/s², 시간 s
 */
window.SL = window.SL || {};
(function () {
  var P = {};

  /* 시각 t 에서의 위치 */
  P.position = function (x0, v0, a, t) { return x0 + v0 * t + 0.5 * a * t * t; };

  /* 시각 t 에서의 속도 */
  P.velocity = function (v0, a, t) { return v0 + a * t; };

  /* 위치 x 에 처음 도달하는 시각(t ≥ 0). 도달하지 못하면 null.
   * ½·a·t² + v0·t − (x − x0) = 0 의 해 중 가장 작은 음이 아닌 값. */
  P.timeToReach = function (x0, v0, a, x) {
    var d = x - x0;
    if (Math.abs(d) < 1e-12) return 0;
    if (Math.abs(a) < 1e-12) {
      if (Math.abs(v0) < 1e-12) return null;
      var t = d / v0;
      return t >= 0 ? t : null;
    }
    var disc = v0 * v0 + 2 * a * d;
    if (disc < 0) return null; // 감속해서 닿기 전에 되돌아감
    var s = Math.sqrt(disc);
    var t1 = (-v0 - s) / a, t2 = (-v0 + s) / a;
    var lo = Math.min(t1, t2), hi = Math.max(t1, t2);
    if (lo >= -1e-12) return Math.max(0, lo);
    if (hi >= -1e-12) return Math.max(0, hi);
    return null;
  };

  /* 「위치 예측」 문제 목록: 처음 속도 v0, 가속도 a, 목표선 위치 goal (x0 = 0)
   * 모두 목표선에 닿을 때까지 앞으로만 움직이도록(속도 > 0) 고른 값이다. */
  P.PREDICT_CASES = [
    { v0: 4, a: 0, goal: 20 },
    { v0: 5, a: 0, goal: 20 },
    { v0: 2, a: 1, goal: 20 },
    { v0: 0, a: 2, goal: 16 },
    { v0: 3, a: 0.5, goal: 20 },
    { v0: 1, a: 1.5, goal: 18 },
    { v0: 6, a: -0.5, goal: 20 },
    { v0: 8, a: -1, goal: 24 }
  ];

  /* 문제 하나를 풀어 화면에 필요한 값으로 만든다.
   * tunnelFrom: 터널(가림막)이 시작되는 위치 = 목표까지 거리의 45% */
  P.buildPredict = function (c) {
    var tGoal = P.timeToReach(0, c.v0, c.a, c.goal);
    var tunnelFrom = c.goal * 0.45;
    return {
      v0: c.v0, a: c.a, goal: c.goal,
      tunnelFrom: tunnelFrom,
      tTunnel: P.timeToReach(0, c.v0, c.a, tunnelFrom),
      tGoal: tGoal,
      vGoal: P.velocity(c.v0, c.a, tGoal),
      trackLen: c.goal / 0.86 // 목표선 뒤로 여유 구간
    };
  };

  /* 「정확히 10초」 오차 */
  P.tenError = function (seconds) { return Math.abs(seconds - 10); };

  window.SL.physics = P;
})();
