/* 물리 계산 (UI와 분리 — 따로 검증할 수 있게 순수 함수만 둔다)
 * 「도착 시각 예측」 미니게임: 일직선 위 등속·등가속도 운동.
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

  /* 「도착 시각 예측」 문제 목록: 처음 속도 v0, 가속도 a, 목표선 위치 goal (x0 = 0)
   * 위치 x 는 공의 "앞면"이다(시작할 때 앞면이 0 m 눈금, 앞면이 목표선에 닿는 시각이 tGoal).
   * 고른 기준: 도착 시각이 2~8초에 퍼져 있을 것, 감속 문제는 목표선을 양(+)의 속도로 지나고
   * 화면이 끝나는 시각(tGoal + 3초)까지 되돌아가지 않을 것(v0 + a·(tGoal+3) ≥ 0).
   * tGoal 은 아래 주석 값이며 buildPredict 가 식으로 다시 계산한다(검산: node 로 P.checkCases()). */
  P.PREDICT_CASES = [
    { v0: 10, a: -2, goal: 16 },   // tGoal = 2.00 s (목표선 속도 6 m/s, 5.00 s 에 정지)
    { v0: 1, a: 2, goal: 12 },     // tGoal = 3.00 s
    { v0: 0, a: 2, goal: 16 },     // tGoal = 4.00 s
    { v0: 4, a: 0, goal: 20 },     // tGoal = 5.00 s
    { v0: 6, a: -0.4, goal: 25 },  // tGoal = 5.00 s (목표선 속도 4 m/s, 15.00 s 에 정지)
    { v0: 0, a: 1, goal: 18 },     // tGoal = 6.00 s
    { v0: 3, a: 0, goal: 21 },     // tGoal = 7.00 s
    { v0: 2, a: 0, goal: 16 }      // tGoal = 8.00 s
  ];
  P.PREDICT_SHOW_AFTER = 3;   // 목표 시각 뒤에도 화면이 이어지는 시간(초)
  P.PREDICT_MIN_WATCH = 1.5;  // 터널에 들어가기 전에 지켜볼 수 있는 최소 시간(초)

  /* 문제 하나를 풀어 화면에 필요한 값으로 만든다.
   * 터널(가림막)은 앞면이 tTunnel 에 닿는 위치에서 시작한다:
   *   tTunnel = min( max(1.5초, 도착 시각의 45%), 도착 시각의 80% )
   * 터널 안에서도 같은 가속도로 같은 운동을 계속한다(가려질 뿐 운동은 바뀌지 않는다).
   * 잘못 넣은 문제는 바로 예외를 던진다 — 숨기지 않는다:
   *   v0·a·goal 이 유한한 숫자(number)가 아님(문자열 '10', NaN, Infinity, 빠진 값),
   *   goal ≤ 0, 처음 속도 v0 < 0(뒤로 출발), 닿을 수 없음(a ≠ 0 이고 판별식 v0² + 2·a·goal ≤ 0, 또는 a = 0 이고 v0 = 0),
   *   목표선을 양(+)의 속도로 지나지 않음. */
  P.buildPredict = function (c) {
    ['v0', 'a', 'goal'].forEach(function (k) {
      if (!c || typeof c[k] !== 'number' || !isFinite(c[k])) throw new Error('도착 시각 예측: ' + k + ' 은(는) 유한한 숫자여야 합니다 ' + JSON.stringify(c));
    });
    if (!(c.goal > 0)) throw new Error('도착 시각 예측: goal 은 0보다 커야 합니다 ' + JSON.stringify(c));
    if (!(c.v0 >= 0)) throw new Error('도착 시각 예측: 처음 속도 v0 은 0 이상이어야 합니다 ' + JSON.stringify(c));
    if (c.a !== 0 && c.v0 * c.v0 + 2 * c.a * c.goal <= 0) throw new Error('도착 시각 예측: 목표선에 닿지 못하는 문제입니다 ' + JSON.stringify(c));
    var tGoal = P.timeToReach(0, c.v0, c.a, c.goal);
    if (tGoal === null || !(tGoal > 0)) throw new Error('도착 시각 예측: 목표선에 닿지 못하는 문제입니다 ' + JSON.stringify(c));
    var vGoal = P.velocity(c.v0, c.a, tGoal);
    if (!(vGoal > 0)) throw new Error('도착 시각 예측: 목표선을 양의 속도로 지나지 않습니다 ' + JSON.stringify(c));
    var tTunnel = Math.min(Math.max(P.PREDICT_MIN_WATCH, tGoal * 0.45), tGoal * 0.8);
    return {
      v0: c.v0, a: c.a, goal: c.goal,
      tunnelFrom: P.position(0, c.v0, c.a, tTunnel),
      tTunnel: tTunnel,
      tGoal: tGoal,
      vGoal: vGoal,
      vEnd: P.velocity(c.v0, c.a, tGoal + P.PREDICT_SHOW_AFTER),
      trackLen: c.goal / 0.86 // 목표선 뒤로 여유 구간
    };
  };
  /* 문제 목록 전체 검산표(검증용) */
  P.checkCases = function () {
    return P.PREDICT_CASES.map(function (c) {
      var b = P.buildPredict(c);
      return { v0: c.v0, a: c.a, goal: c.goal, tGoal: +b.tGoal.toFixed(3), vGoal: +b.vGoal.toFixed(3), vEnd: +b.vEnd.toFixed(3),
        tTunnel: +b.tTunnel.toFixed(3), tunnelFrom: +b.tunnelFrom.toFixed(3), xCheck: +P.position(0, c.v0, c.a, b.tGoal).toFixed(6) };
    });
  };

  /* 「정확히 10초」 오차 */
  P.tenError = function (seconds) { return Math.abs(seconds - 10); };

  window.SL.physics = P;
})();
