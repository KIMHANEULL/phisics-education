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
      { id: 's3-quiz', type: 'quiz', name: '역학과 에너지 퀴즈', on: true, count: 6 }
    ],
    s4: [
      { id: 's4-ten', type: 'ten', name: '정확히 10초', on: true },
      { id: 's4-predict', type: 'predict', name: '도착 시각 예측', on: true },
      { id: 's4-curling', type: 'curling', name: '병뚜껑 컬링', on: true },
      { id: 's4-basket', type: 'basket', name: '종이공 농구', on: true },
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
    curling: {
      name: '병뚜껑 컬링', unit: '점', better: 'high', digital: false,
      rules: ['책상 끝에서 병뚜껑을 손가락으로 밀어 보낸다.', '과녁 중심 3점 · 가운데 2점 · 바깥 1점 · 떨어지면 0점.', '팀당 3번, 점수를 모두 더한다.', '준비물: 병뚜껑, 과녁 종이.']
    },
    basket: {
      name: '종이공 농구', unit: '개', better: 'high', digital: false,
      rules: ['이면지를 뭉쳐 종이공을 만든다.', '선 뒤에서 바구니에 던져 넣는다.', '30초 동안 들어간 개수가 기록.', '준비물: 이면지, 바구니(상자).']
    }
  }
};
