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

  /* ═════════ 「병뚜껑 컬링」(디지털) ═════════
   * 위에서 내려다본 판. 좌표는 m: x 는 판의 왼쪽 끝에서 오른쪽으로, y 는 판의 가운데 선에서 화면 아래쪽으로.
   * 병뚜껑은 출발 지점 (startX, 0) 에서 처음 속력 v0 로 출발해 운동 마찰력만 받는다(등가속도 직선 운동).
   *   감속 크기  a = μ·g
   *   간 거리    s(t) = v0·t − ½·a·t²      (0 ≤ t ≤ v0/a)
   *   정지 시각  t = v0/a ,  정지 거리  d = v0²/(2a)
   * 발사: 당긴 벡터(출발 지점 → 손가락, m)의 반대 방향으로, v0 = k × 당긴 길이.
   * 화면에 보이는 수치끼리 맞아떨어지게 v0 는 0.01 m/s, a 는 0.0001 m/s² 단위로 맞춘 값으로 계산한다. */
  function r2(x) { return Math.round(x * 100) / 100; }
  function need(c, keys, what) {
    keys.forEach(function (k) { if (!c || typeof c[k] !== 'number' || !isFinite(c[k])) throw new Error(what + ': ' + k + ' 은(는) 유한한 숫자여야 합니다'); });
  }
  P.curlingDecel = function (c) { return Math.round(c.mu * c.g * 1e4) / 1e4; };
  /* 당긴 벡터 (px, py) [m] → 투구 하나. 최소 당김 길이 미만이면 null(취소). 최대 길이를 넘으면 최대 길이로 본다. */
  P.curlingShot = function (c, px, py) {
    need(c, ['mu', 'g', 'k', 'length', 'width', 'startX', 'targetX', 'pullMin', 'pullMax'], '병뚜껑 컬링');
    if (!(c.mu > 0 && c.g > 0 && c.k > 0)) throw new Error('병뚜껑 컬링: mu·g·k 는 0보다 커야 합니다');
    var L = Math.sqrt(px * px + py * py);
    if (!isFinite(L) || L < c.pullMin) return null;
    var pull = Math.min(L, c.pullMax);
    var v0 = r2(c.k * pull), a = P.curlingDecel(c);
    if (!(v0 > 0)) return null;
    var ux = -px / L, uy = -py / L;
    var tStop = v0 / a, dStop = v0 * v0 / (2 * a);
    // 진행 방향으로 판의 가장자리까지 거리(왼쪽 끝 x=0, 오른쪽 끝 x=length, 위·아래 벽 y=±width/2)
    var sx = ux > 1e-12 ? (c.length - c.startX) / ux : (ux < -1e-12 ? c.startX / -ux : Infinity);
    var sy = Math.abs(uy) > 1e-12 ? (c.width / 2) / Math.abs(uy) : Infinity;
    var sWall = Math.min(sx, sy), out = dStop > sWall + 1e-9;
    var sEnd = out ? sWall : dStop;
    var tEnd = out ? (v0 - Math.sqrt(Math.max(0, v0 * v0 - 2 * a * sWall))) / a : tStop;
    var x = c.startX + ux * sEnd, y = uy * sEnd;
    var miss = out ? null : Math.sqrt((x - c.targetX) * (x - c.targetX) + y * y);
    return {
      pull: pull, v0: v0, a: a, ux: ux, uy: uy, tStop: tStop, dStop: dStop,
      out: out, wall: out ? (sx <= sy ? (ux > 0 ? 'right' : 'left') : (uy > 0 ? 'bottom' : 'top')) : null,
      sEnd: sEnd, tEnd: tEnd, x: x, y: y,
      miss: miss, missCm: out ? null : Math.round(miss * 100) // 기록: 과녁 중심까지 거리(cm, 정수)
    };
  };
  /* 발사 뒤 t 초에 간 거리 [m]. clip=false 면 가장자리를 넘어서도 계속 간 거리(아웃 연출용) */
  P.curlingS = function (shot, t, clip) {
    var tt = Math.min(Math.max(0, t), clip === false ? shot.tStop : shot.tEnd);
    return shot.v0 * tt - 0.5 * shot.a * tt * tt;
  };
  P.curlingPos = function (c, shot, t, clip) {
    var s = P.curlingS(shot, t, clip);
    return { x: c.startX + shot.ux * s, y: shot.uy * s, s: s, v: Math.max(0, shot.v0 - shot.a * Math.min(Math.max(0, t), shot.tStop)) };
  };
  /* 검산표(검증용): 과녁 중심에 딱 서는 v0, 최대 세기의 v0·정지 거리 등 */
  P.checkCurling = function (c) {
    var a = P.curlingDecel(c), D = c.targetX - c.startX, vMax = r2(c.k * c.pullMax);
    return { a: a, targetDist: D, v0ForTarget: Math.sqrt(2 * a * D), tForTarget: Math.sqrt(2 * D / a), pullForTarget: Math.sqrt(2 * a * D) / c.k,
      v0Min: r2(c.k * c.pullMin), v0Max: vMax, tStopMax: vMax / a, dStopMax: vMax * vMax / (2 * a), toRightEnd: c.length - c.startX };
  };

  /* ═════════ 「종이공 농구」(디지털) ═════════
   * 옆에서 본 화면. 좌표는 m: x 는 오른쪽, y 는 바닥에서 위쪽. 공기 저항 없는 포물선 운동.
   *   x(t) = x0 + vx·t ,  y(t) = y0 + vy·t − ½·g·t²
   * 부딪힐 때마다 그 순간의 위치·속도에서 새 구간을 시작한다(구간마다 위 식 그대로).
   * 충돌: 바닥(y = 공 반지름), 백보드(수직 선분, 양면), 점 4개(림의 앞 끝·뒤 끝, 백보드 위 끝·아래 끝 — 작은 원).
   *   면 충돌: 면에 수직인 속도 성분만 −e 배.  점 충돌: 중심을 잇는 방향 성분만 −e 배.
   *   바닥·백보드 면·득점선 통과 시각은 식으로(이차·일차 방정식) 구한다 → 아무리 빨라도 백보드를 뚫지 못한다.
   *   점 충돌 시각은 0.5 ms 간격으로 훑어 찾고 이분법으로 좁힌다(최대 속력에서도 한 걸음 < 1 cm ≪ 반지름 합).
   * 득점: 공 중심이 림의 안쪽 구간(앞 끝 x < x < 뒤 끝 x)에서 높이 rimY 를 "위에서 아래로" 지날 때. 아래에서 위로는 득점이 아니다.
   * 끝: 바닥에 두 번째로 닿을 때, 득점한 뒤 바닥에 닿을 때, 화면 좌우 밖으로 나갈 때(위로 나간 공은 다시 내려온다). */
  P.HOOP_STEP = 0.0005;
  /* n 번째(0부터) 슛의 골대 위치 */
  P.hoopGeom = function (c, n) {
    need(c, ['g', 'e', 'worldW', 'launchX', 'launchY', 'rimY', 'rimW', 'boardBottom', 'boardTop', 'ballR', 'rimR', 'k', 'pullMin', 'pullMax'], '종이공 농구');
    var list = c.rimDist, d = list[Math.min(Math.max(0, n | 0), list.length - 1)];
    if (typeof d !== 'number' || !isFinite(d)) throw new Error('종이공 농구: rimDist 는 숫자 목록이어야 합니다');
    var xc = c.launchX + d;
    return { dist: d, xc: xc, xF: xc - c.rimW / 2, xB: xc + c.rimW / 2, rimY: c.rimY, boardBottom: c.boardBottom, boardTop: c.boardTop };
  };
  /* 처음 위치·속도에서 슛이 끝날 때까지. 돌려주는 값: {segs, events, scored, tScore, tEnd, why}
   * segs[i] = {t0, t1, x0, y0, vx, vy} (t0~t1 동안 위 포물선 식), events[i] = {t, type, x, y} */
  P.hoopFly = function (c, geo, x0, y0, vx, vy) {
    var g = c.g, e = c.e, r = c.ballR, R = c.ballR + c.rimR, xb = geo.xB;
    var pts = [{ x: geo.xF, y: geo.rimY, k: 'rim' }, { x: geo.xB, y: geo.rimY, k: 'rim' }, { x: xb, y: geo.boardTop, k: 'board' }, { x: xb, y: geo.boardBottom, k: 'board' }];
    var segs = [], events = [], t0 = 0, floors = 0, scored = false, tScore = null, why = 'limit';
    for (var n = 0; n < 80 && t0 < 12; n++) {
      var X = function (t) { return x0 + vx * t; }, Y = function (t) { return y0 + vy * t - 0.5 * g * t * t; };
      var tEnd = Infinity, kind = null, hit = null, t;
      // 바닥
      var disc = vy * vy + 2 * g * (y0 - r);
      t = (vy + Math.sqrt(Math.max(0, disc))) / g;
      if (t > 1e-9) { tEnd = t; kind = 'floor'; } else { tEnd = 0; kind = 'floor'; }
      // 좌우 밖
      if (vx > 1e-12) t = (c.worldW + r - x0) / vx; else if (vx < -1e-12) t = (x0 + r) / -vx; else t = Infinity;
      if (t < tEnd) { tEnd = Math.max(0, t); kind = 'exit'; }
      // 백보드 면(왼쪽 면 / 오른쪽 면)
      if (vx > 1e-12 && x0 <= xb - r) t = (xb - r - x0) / vx;
      else if (vx < -1e-12 && x0 >= xb + r) t = (x0 - xb - r) / -vx;
      else t = Infinity;
      if (t < tEnd && Y(t) >= geo.boardBottom && Y(t) <= geo.boardTop) { tEnd = t; kind = 'board'; }
      // 점(작은 원) 충돌: 촘촘히 훑는다
      var h = P.HOOP_STEP, prev = [], i, tt, steps = Math.ceil(tEnd / h);
      for (i = 0; i < pts.length; i++) prev.push(Math.sqrt((x0 - pts[i].x) * (x0 - pts[i].x) + (y0 - pts[i].y) * (y0 - pts[i].y)) - R);
      scan: for (var s = 1; s <= steps; s++) {
        tt = Math.min(s * h, tEnd);
        var cx = X(tt), cy = Y(tt), cvy = vy - g * tt;
        for (i = 0; i < pts.length; i++) {
          var dx = cx - pts[i].x, dy = cy - pts[i].y, f = Math.sqrt(dx * dx + dy * dy) - R;
          if (f < 0 && dx * vx + dy * cvy < 0) {
            var th = tt;
            if (prev[i] >= 0) { // 닿는 순간으로 좁힌다
              var lo = tt - h < 0 ? 0 : tt - h, hi = tt;
              for (var b = 0; b < 40; b++) {
                var mid = (lo + hi) / 2, mx = X(mid) - pts[i].x, my = Y(mid) - pts[i].y;
                if (Math.sqrt(mx * mx + my * my) - R < 0) hi = mid; else lo = mid;
              }
              th = hi;
            }
            tEnd = th; kind = pts[i].k; hit = pts[i];
            break scan;
          }
          prev[i] = f;
        }
      }
      // 득점: 이 구간에서 림 높이를 내려가며 지나는 순간
      if (!scored) {
        var d2 = vy * vy + 2 * g * (y0 - geo.rimY);
        if (d2 > 1e-12) {
          t = (vy + Math.sqrt(d2)) / g;
          if (t > 1e-9 && t <= tEnd && X(t) > geo.xF && X(t) < geo.xB) {
            scored = true; tScore = t0 + t;
            events.push({ t: tScore, type: 'score', x: X(t), y: geo.rimY });
          }
        }
      }
      segs.push({ t0: t0, t1: t0 + tEnd, x0: x0, y0: y0, vx: vx, vy: vy });
      var ex = X(tEnd), ey = Y(tEnd), evy = vy - g * tEnd;
      events.push({ t: t0 + tEnd, type: kind, x: ex, y: ey });
      t0 += tEnd;
      if (kind === 'exit') { why = 'exit'; break; }
      if (kind === 'floor') {
        floors++;
        if (scored || floors >= 2) { why = scored ? 'score' : 'floor'; break; }
        x0 = ex; y0 = r; vy = -e * evy;
      } else if (kind === 'board' && !hit) {
        x0 = ex; y0 = ey; vx = -e * vx; vy = evy;
      } else { // 점 충돌: 중심을 잇는 방향 성분만 뒤집는다
        var nx = ex - hit.x, ny = ey - hit.y, nl = Math.sqrt(nx * nx + ny * ny) || 1;
        nx /= nl; ny /= nl;
        var vn = vx * nx + evy * ny;
        x0 = ex; y0 = ey; vx = vx - (1 + e) * vn * nx; vy = evy - (1 + e) * vn * ny;
      }
    }
    events.sort(function (p, q) { return p.t - q.t; });
    return { segs: segs, events: events, scored: scored, tScore: tScore, tEnd: t0, why: why };
  };
  /* 당긴 벡터 (px, py) [m, y 는 위쪽이 +] → 슛 하나. 최소 당김 길이 미만이면 null(취소).
   * 화면에 보이는 수치끼리 맞게 v0 는 0.01 m/s, 각도는 1° 단위로 맞춘 값으로 계산한다.
   * apex: 처음 포물선의 최고 높이(바닥 기준) = launchY + (v0·sinθ)²/(2g)  (아래로 던졌으면 launchY) */
  P.hoopShot = function (c, n, px, py) {
    var geo = P.hoopGeom(c, n);
    var L = Math.sqrt(px * px + py * py);
    if (!isFinite(L) || L < c.pullMin) return null;
    var pull = Math.min(L, c.pullMax), v0 = r2(c.k * pull);
    if (!(v0 > 0)) return null;
    var deg = Math.round(Math.atan2(-py, -px) * 180 / Math.PI), th = deg * Math.PI / 180;
    var vx = v0 * Math.cos(th), vy = v0 * Math.sin(th);
    if (deg === 90 || deg === -90) vx = 0;
    var fly = P.hoopFly(c, geo, c.launchX, c.launchY, vx, vy);
    var up = Math.max(0, vy);
    return { n: n, geo: geo, pull: pull, v0: v0, deg: deg, vx: vx, vy: vy, apex: c.launchY + up * up / (2 * c.g), tApex: up / c.g,
      segs: fly.segs, events: fly.events, scored: fly.scored, tScore: fly.tScore, tEnd: fly.tEnd, why: fly.why };
  };
  /* 발사 뒤 t 초의 공 중심 위치(해당 구간의 포물선 식) */
  P.hoopAt = function (shot, t, g) {
    var segs = shot.segs, tt = Math.min(Math.max(0, t), shot.tEnd), sg = segs[segs.length - 1];
    for (var i = 0; i < segs.length; i++) if (tt <= segs[i].t1) { sg = segs[i]; break; }
    var u = tt - sg.t0;
    return { x: sg.x0 + sg.vx * u, y: sg.y0 + sg.vy * u - 0.5 * g * u * u, vx: sg.vx, vy: sg.vy - g * u };
  };
  /* 검산표(검증용): 장애물이 없을 때의 공식 값 */
  P.checkHoop = function (c, v0, deg) {
    var th = deg * Math.PI / 180, vx = v0 * Math.cos(th), vy = v0 * Math.sin(th), r = c.ballR;
    var tLand = (vy + Math.sqrt(vy * vy + 2 * c.g * (c.launchY - r))) / c.g;
    return { vx: vx, vy: vy, apex: c.launchY + Math.max(0, vy) * Math.max(0, vy) / (2 * c.g), tApex: Math.max(0, vy) / c.g, tLand: tLand, xLand: c.launchX + vx * tLand, v0Max: r2(c.k * c.pullMax) };
  };

  /* 「정확히 10초」 오차 */
  P.tenError = function (seconds) { return Math.abs(seconds - 10); };

  window.SL.physics = P;
})();
