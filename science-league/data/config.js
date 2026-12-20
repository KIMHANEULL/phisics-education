/* SCIENCE LEAGUE 기본 설정
 * 여기 값은 "기본값"이다. 교사용 관리 화면(admin.html)에서 바꾼 값은 브라우저(localStorage)에 따로 저장된다.
 */
window.SL_CONFIG = {
  abilityUses: 2,                 // 팀당 능력 사용 횟수
  miniPoints: [150, 100, 60, 30], // 미니게임 순위별 에너지 조각
  winsNeeded: 2,                  // 토너먼트 한 경기: 3판 2선승
  magnetAmount: 50,               // 에너지 자석이 끌어오는 조각
  bonusAmount: 50,                // 공명 칩 추가 조각
  stoneSeconds: 15,               // 시간의 모래가 늘리는 시간(초)
  finalItemPoints: 30,            // FINAL 입장 때 남은 아이템 1개를 바꿔 주는 조각(0이면 바꾸지 않음)
  useVideo: true,                 // 오프닝·엔딩 영상 재생(영상 파일은 data/assets.js 의 video). false 면 재생하지 않는다

  /* 조각 상점: 스테이지 클리어 뒤(S1~S3) 조각으로 아이템·능력 횟수를 산다. FINAL 직전(S4 뒤)에는 열지 않는다 */
  shopOn: true,                   // 상점 사용
  shopPrices: { lens: 60, stone: 40, bonus: 80, magnet: 120, ability: 100 }, // 가격(조각). ability = 능력 +1회
  shopMagnet: false,              // 에너지 자석도 팔기(너무 세서 기본은 팔지 않음)
  shopMaxItems: 3,                // 팀당 가질 수 있는 아이템 최대(상점에서 살 때만 막는다)
  /* 최다 조각상: FINAL 시작 때 조각이 가장 많은 팀(동점이면 모두)은 첫 경기를 1승 안고 시작 */
  perkOn: true,
  perkWins: 1,                    // 머리 승수(0~1). 1판 1선승이면 주지 않는다

  /* 스테이지별 미션 목록. on:false 면 건너뛴다. quiz 는 count 문항. */
  missions: {
    s1: [
      { id: 's1-quiz', type: 'quiz', name: '선생님 TMI 퀴즈', on: true, count: 5 }
    ],
    s2: [
      { id: 's2-quiz', type: 'quiz', name: '넌센스 · 추리 퀴즈', on: true, count: 5 },
      { id: 's2-memory', type: 'memory', name: '기억력', on: true },
      { id: 's2-reaction', type: 'reaction', name: '반응 속도', on: true }
    ],
    s3: [
      { id: 's3-quiz', type: 'quiz', name: '역학과 에너지 퀴즈', nameBySubject: { research: '탐구 퀴즈' }, on: true, count: 6 } // nameBySubject: 과목별로 다르게 보일 이름
    ],
    s4: [
      { id: 's4-ten', type: 'ten', name: '정확히 10초', on: true },
      { id: 's4-predict', type: 'predict', name: '도착 시각 예측', on: true },
      // mode: 'digital' = 전자칠판에서 새총처럼 당겨서 하는 게임, 'real' = 교실에서 실물로 하고 선생님이 기록 입력
      // (관리 화면 → [게임 설정]에서도 바꿀 수 있다. 다음에 그 미션이 시작될 때부터 적용)
      { id: 's4-curling', type: 'curling', name: '병뚜껑 컬링', on: true, mode: 'digital' },
      { id: 's4-basket', type: 'basket', name: '종이공 농구', on: true, mode: 'digital' },
      { id: 's4-quiz', type: 'quiz', name: '실험 결과 예측', on: true, count: 3 }
    ]
  },

  /* 토너먼트 맞대결에서 무작위로 나오는 종목 */
  duelKinds: { quiz: true, reaction: true, ten: true, predict: true },

  /* 미니게임 설명. better: 'low' = 값이 작을수록 좋음, 'high' = 클수록 좋음 */
  games: {
    ten: {
      name: '정확히 10초', unit: '초 차이', better: 'low', digital: true,
      rules: ['대표 1명이 [시작]을 누른다.', '3초 뒤 숫자가 가려진다.', '10.00초라고 생각하는 순간 [멈춤]!', '10초와의 차이가 가장 작은 팀이 1위.']
    },
    reaction: {
      name: '반응 속도', unit: 'ms', better: 'low', digital: true,
      rules: ['화면이 초록으로 바뀌는 순간 터치! 신호가 뜬 뒤 누를 때까지 걸린 시간(ms)을 잰다.', '3번 도전해서 가장 빠른 기록.', '미리 누르면 부정 출발. 한 번은 봐주고, 두 번째는 실격.', '신호 뒤 0.1초(100 ms) 안에 누른 것은 찍은 것으로 보고 부정 출발과 같이 처리.']
    },
    memory: {
      name: '기억력', unit: '단계', better: 'high', digital: true,
      rules: ['타일이 빛나는 순서를 기억한다.', '같은 순서로 터치!', '3개부터 시작해서 하나씩 늘어난다.', '가장 길게 성공한 길이가 기록.']
    },
    predict: {
      name: '도착 시각 예측', unit: '초 오차', better: 'low', digital: true,
      rules: ['공이 등속 또는 등가속도로 직선 운동하다 터널로 들어간다(운동 방향이 +).', '공은 터널 안에서도 같은 가속도로 같은 운동을 계속한다. 처음 속도와 가속도를 보고 예측!', '공의 앞면이 목표선에 닿는다고 생각하는 순간 [지금!]', '모든 팀이 같은 문제에 도전한다. 실제 도착 시각은 마지막 팀이 끝난 뒤 공개.', '실제 도착 시각과의 차이가 가장 작은 팀이 1위.']
    },
    /* 병뚜껑 컬링 · 종이공 농구는 진행 방식(위 미션의 mode)에 따라 단위·순위 방향·규칙 카드가 달라진다 */
    curling: {
      name: '병뚜껑 컬링',
      modes: {
        digital: {
          unit: 'cm', better: 'low',
          rules: ['병뚜껑을 손가락으로 잡고 뒤로 당겼다 놓으면 반대쪽으로 미끄러진다(새총). 많이 당길수록 빠르게 출발!', '병뚜껑은 마찰력 때문에 일정하게 느려지다가 멈춘다. 과녁 중심은 출발선에서 3 m.', '멈춘 병뚜껑의 중심과 과녁 중심 사이 거리(cm)가 기록. 판 밖으로 나가면 아웃.', '팀당 2번 던져서 더 좋은 쪽이 기록. 거리가 가장 짧은 팀이 1위.']
        },
        real: {
          unit: '점', better: 'high',
          rules: ['책상 끝에서 병뚜껑을 손가락으로 밀어 보낸다.', '과녁 중심 3점 · 가운데 2점 · 바깥 1점 · 떨어지면 0점.', '팀당 3번, 점수를 모두 더한다.', '준비물: 병뚜껑, 과녁 종이.']
        }
      }
    },
    basket: {
      name: '종이공 농구',
      modes: {
        digital: {
          unit: '개', better: 'high',
          rules: ['종이공을 손가락으로 잡고 뒤·아래로 당겼다 놓으면 반대쪽으로 날아간다(새총). 많이 당길수록 빠르게!', '날아가는 동안 공은 중력만 받아(공기 저항 무시) 포물선을 그린다. 백보드·림·바닥에 맞으면 튕긴다.', '공이 림을 위에서 아래로 통과하면 성공. 아래에서 위로 지나가는 것은 성공이 아니다.', '팀당 5번. 3번째 슛부터는 골대가 1 m 멀어진다.', '성공한 개수가 기록. 가장 많이 넣은 팀이 1위.']
        },
        real: {
          unit: '개', better: 'high',
          rules: ['이면지를 뭉쳐 종이공을 만든다.', '선 뒤에서 바구니에 던져 넣는다.', '30초 동안 들어간 개수가 기록.', '준비물: 이면지, 바구니(상자).']
        }
      }
    }
  },

  /* ── 디지털 「병뚜껑 컬링」 조정값 ── (길이 m, 시간 s. 물리 계산은 js/physics.js 의 curlingShot)
   * 병뚜껑은 운동 마찰력만 받아 a = mu × g 로 느려진다. 처음 속력 v0 = k × 당긴 길이.
   * 기본값: a = 0.98 m/s², 과녁 중심까지 3 m → 딱 맞는 v0 ≈ 2.42 m/s(당김 약 0.35 m, 약 2.5초 동안 미끄러짐),
   *         최대 세기 v0 = 3.5 m/s → 6.25 m 를 가므로 판(출발선에서 오른쪽 끝까지 3.5 m)을 넘어 아웃. */
  curling: {
    mu: 0.1,        // 운동 마찰 계수
    g: 9.8,         // 중력 가속도 (m/s²)
    pxPerM: 400,    // 화면 축척: 1 m = 400 px (1920×1080 무대 기준)
    length: 4,      // 판의 길이 (m) — 화면 가로
    width: 1,       // 판의 폭 (m) — 화면 세로
    startX: 0.5,    // 출발 지점: 판 왼쪽 끝에서 (m)
    targetX: 3.5,   // 과녁 중심: 판 왼쪽 끝에서 (m) → 출발 지점에서 3 m
    rings: [0.1, 0.2, 0.3], // 과녁 링 반지름 (m), 안쪽부터
    k: 7,           // 세기: v0 = k × 당긴 길이 (1/s)
    pullMin: 0.075, // 이보다 덜 당기고 놓으면 취소 (m) = 30 px
    pullMax: 0.5,   // 최대 당김 길이 (m) = 200 px
    throws: 2,      // 팀당 던지는 횟수(좋은 쪽이 기록)
    capR: 0.08      // 화면에 그리는 병뚜껑 반지름 (m) — 잡기 쉽게 크게 그린 것. 판정은 중심 기준이라 계산과 무관
  },

  /* ── 디지털 「종이공 농구」 조정값 ── (길이 m. 물리 계산은 js/physics.js 의 hoopShot)
   * 공기 저항 없는 포물선 운동. 처음 속력 v0 = k × 당긴 길이(최대 9 m/s). x 는 화면 왼쪽 끝에서, y 는 바닥에서 위로. */
  hoop: {
    g: 9.8,          // 중력 가속도 (m/s²)
    e: 0.5,          // 반발 계수(바닥·백보드·림)
    pxPerM: 160,     // 화면 축척: 1 m = 160 px
    worldW: 11.25,   // 화면 가로 (m) = 1800 px
    launchX: 1.5,    // 던지는 자리 (m)
    launchY: 1,      // 던지는 높이 (m)
    rimY: 1.5,       // 림 높이 (m)
    rimW: 0.7,       // 림 안쪽 폭 (m)
    rimDist: [4, 4, 5, 5, 5], // 슛마다 던지는 자리에서 림 중심까지 수평 거리 (m) — 3번째부터 멀어진다
    boardBottom: 1.4, // 백보드 아래 끝 높이 (m). 백보드는 림의 뒤 끝에 서 있다
    boardTop: 2.3,   // 백보드 위 끝 높이 (m)
    ballR: 0.12,     // 종이공 반지름 (m)
    rimR: 0.02,      // 림 끝 점(작은 원)의 반지름 (m)
    k: 7.2,          // 세기: v0 = k × 당긴 길이 (1/s)
    pullMin: 0.15,   // 이보다 덜 당기고 놓으면 취소 (m) = 24 px
    pullMax: 1.25,   // 최대 당김 길이 (m) = 200 px
    shots: 5         // 팀당 슛 횟수(성공한 개수가 기록)
  }
};
