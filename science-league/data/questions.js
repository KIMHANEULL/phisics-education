/* SCIENCE LEAGUE – 4개의 세계 : 문제 은행
 * 시험 문항이 아니라 게임용 퀴즈다. 문장·정답·배점은 이 파일에서 바로 고치면 된다.
 *
 * id        스테이지-일련번호 (중복 금지)
 * stage     's1' | 's2' | 's3' | 's4' | 'duel'
 * type      'mc'(객관식 4지) | 'ox' | 'short'(단답) | 'open'(교사가 말로 정답 공개·판정)
 * answer    mc: 0부터 세는 보기 번호 / ox: 'O' 또는 'X' / short·open: 문자열
 * penalty   0보다 크면 "위험 문제"(오답 감점)
 * note      교사만 보는 메모(인정 답안, 시연 주의점 등)
 *
 * s1 'TMI' 문항은 선생님이 note 안내대로 정답을 넣거나, 그대로 두고 말로 공개하면 된다.
 */
window.SL_QUESTIONS = [

  /* ───────────── STAGE 01 숨의 숲 : TMI (선생님 관찰 일지) ───────────── */
  { id: 's1-001', stage: 's1', category: 'TMI', type: 'open',
    text: '선생님이 학창 시절 가장 어려워했던 과목은?',
    image: '', choices: [], answer: '선생님이 직접 공개!', explanation: '',
    time: 30, points: 100, penalty: 0, enabled: true, note: '교사용 화면에서 정답을 입력하세요' },
  { id: 's1-002', stage: 's1', category: 'TMI', type: 'open',
    text: '선생님이 아침에 출근해서 제일 먼저 하는 일은?',
    image: '', choices: [], answer: '선생님이 직접 공개!', explanation: '',
    time: 30, points: 100, penalty: 0, enabled: true, note: '교사용 화면에서 정답을 입력하세요' },
  { id: 's1-003', stage: 's1', category: 'TMI', type: 'open',
    text: '선생님이 물리를 전공한 이유를 한 단어로 말하면?',
    image: '', choices: [], answer: '선생님이 직접 공개!', explanation: '',
    time: 30, points: 100, penalty: 0, enabled: true, note: '교사용 화면에서 정답을 입력하세요' },
  { id: 's1-004', stage: 's1', category: 'TMI', type: 'open',
    text: '급식 메뉴판에서 선생님이 가장 반가워하는 메뉴는?',
    image: '', choices: [], answer: '선생님이 직접 공개!', explanation: '',
    time: 30, points: 100, penalty: 0, enabled: true, note: '교사용 화면에서 정답을 입력하세요' },
  { id: 's1-005', stage: 's1', category: 'TMI', type: 'open',
    text: '선생님이 수업 시간에 가장 자주 하는 말(입버릇)은?',
    image: '', choices: [], answer: '선생님이 직접 공개!', explanation: '',
    time: 30, points: 100, penalty: 0, enabled: true, note: '교사용 화면에서 정답을 입력하세요' },
  { id: 's1-006', stage: 's1', category: 'TMI', type: 'open',
    text: '선생님이 교사가 되지 않았다면 지금쯤 하고 있을 것 같은 일은?',
    image: '', choices: [], answer: '선생님이 직접 공개!', explanation: '',
    time: 30, points: 100, penalty: 0, enabled: true, note: '교사용 화면에서 정답을 입력하세요' },
  { id: 's1-007', stage: 's1', category: 'TMI', type: 'open',
    text: '선생님이 가장 아끼는 물리 법칙(또는 공식)은?',
    image: '', choices: [], answer: '선생님이 직접 공개!', explanation: '',
    time: 30, points: 100, penalty: 0, enabled: true, note: '교사용 화면에서 정답을 입력하세요' },
  { id: 's1-008', stage: 's1', category: 'TMI', type: 'open',
    text: '선생님이 학교에서 가장 자주 마시는 음료는?',
    image: '', choices: [], answer: '선생님이 직접 공개!', explanation: '',
    time: 30, points: 100, penalty: 0, enabled: true, note: '교사용 화면에서 정답을 입력하세요' },
  { id: 's1-009', stage: 's1', category: 'TMI', type: 'open',
    text: '선생님이 고등학생이었을 때 장래 희망은?',
    image: '', choices: [], answer: '선생님이 직접 공개!', explanation: '',
    time: 30, points: 100, penalty: 0, enabled: true, note: '교사용 화면에서 정답을 입력하세요' },
  { id: 's1-010', stage: 's1', category: 'TMI', type: 'open',
    text: '올해 우리 반 수업 중 선생님이 가장 기억에 남는 것은?',
    image: '', choices: [], answer: '선생님이 직접 공개!', explanation: '',
    time: 30, points: 100, penalty: 0, enabled: true, note: '교사용 화면에서 정답을 입력하세요' },

  /* ───────────── STAGE 02 플라스크 군도 : 넌센스 ───────────── */
  { id: 's2-001', stage: 's2', category: '넌센스', type: 'short',
    text: '세상에서 가장 뜨거운 과일은?',
    image: '', choices: [], answer: '천도복숭아',
    explanation: '무려 1000도(천도)나 되니까.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '"천도복숭아"까지 말해야 정답. "천도"만 말하면 불인정.' },
  { id: 's2-002', stage: 's2', category: '넌센스', type: 'mc',
    text: '왕이 넘어지면?',
    image: '', choices: ['킹콩', '왕꽈당', '킹받네', '왕자'], answer: 0,
    explanation: '킹(King)이 "콩" 하고 넘어져서 킹콩.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-003', stage: 's2', category: '넌센스', type: 'short',
    text: '물고기의 반대말은?',
    image: '', choices: [], answer: '불고기',
    explanation: '물 ↔ 불. 그래서 불고기.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-004', stage: 's2', category: '넌센스', type: 'mc',
    text: '아몬드가 죽으면?',
    image: '', choices: ['아몬드 가루', '다이아몬드', '땅콩', '아몬드 유령'], answer: 1,
    explanation: '다이(die) + 아몬드 = 다이아몬드.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-005', stage: 's2', category: '넌센스', type: 'short',
    text: '오리가 얼면?',
    image: '', choices: [], answer: '언덕',
    explanation: '언(얼어붙은) + 덕(duck) = 언덕.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-006', stage: 's2', category: '넌센스', type: 'mc',
    text: '"반성문"을 영어로 하면?',
    image: '', choices: ['쏘리 레터', '리플렉션', '글로벌', '미안 페이퍼'], answer: 2,
    explanation: '글로 받는 벌, 글로벌.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-007', stage: 's2', category: '넌센스', type: 'short',
    text: '세상에서 가장 억울한 도형은?',
    image: '', choices: [], answer: '원통',
    explanation: '너무 원통해서… 원통(원기둥).',
    time: 30, points: 100, penalty: 0, enabled: true, note: '"원기둥"이라고 답하면 한 번 더 기회를 줘도 좋다.' },
  { id: 's2-008', stage: 's2', category: '넌센스', type: 'mc',
    text: '칼이 정색하면?',
    image: '', choices: ['은색', '칼라', '빨간색', '검정색'], answer: 3,
    explanation: '검(칼)이 정색해서 검정색.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-009', stage: 's2', category: '넌센스', type: 'short',
    text: '도둑이 가장 싫어하는 아이스크림은?',
    image: '', choices: [], answer: '누가바',
    explanation: '"누가 봐!" 하면 도둑은 곤란하니까.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-010', stage: 's2', category: '넌센스', type: 'mc',
    text: '소금의 유통 기한은 며칠일까?',
    image: '', choices: ['1000일', '100일', '10일', '1일'], answer: 0,
    explanation: '천일염이니까 1000일.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-011', stage: 's2', category: '넌센스', type: 'short',
    text: '세상에서 가장 가난한 왕은?',
    image: '', choices: [], answer: '최저임금',
    explanation: '임금님 중에 가장 낮은 임금, 최저임금.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-012', stage: 's2', category: '넌센스', type: 'mc',
    text: '신데렐라가 잠을 못 자면?',
    image: '', choices: ['피곤데렐라', '모짜렐라', '안잤데렐라', '리코타'], answer: 1,
    explanation: '못 자렐라… 모짜렐라.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '' },

  /* ───────────── STAGE 02 플라스크 군도 : 추리 ───────────── */
  { id: 's2-013', stage: 's2', category: '추리', type: 'short',
    text: '다음에 올 수는?   2, 6, 12, 20, 30, ?',
    image: '', choices: [], answer: '42',
    explanation: '차이가 4, 6, 8, 10으로 늘어난다. 다음은 30 + 12 = 42. (1×2, 2×3, 3×4, … 6×7)',
    time: 60, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-014', stage: 's2', category: '추리', type: 'short',
    text: '깊이 10 m인 우물 바닥의 달팽이가 낮에는 3 m 올라가고 밤에는 2 m 미끄러진다. 며칠째 낮에 우물 밖으로 나올까?',
    image: '', choices: [], answer: '8일째',
    explanation: '하루에 1 m씩 올라 7일 밤이 지나면 7 m. 8일째 낮에 3 m를 올라 10 m에 닿는다.',
    time: 60, points: 150, penalty: 50, enabled: true, note: '위험 문제. "8일"도 인정. "10일째"가 흔한 오답.' },
  { id: 's2-015', stage: 's2', category: '추리', type: 'short',
    text: '깜깜한 방에 빨간 양말 10짝, 파란 양말 10짝이 섞여 있다. 같은 색 한 켤레를 확실히 얻으려면 최소 몇 짝을 꺼내야 할까?',
    image: '', choices: [], answer: '3짝',
    explanation: '색이 두 가지뿐이라 3짝을 꺼내면 적어도 2짝은 반드시 같은 색이다.',
    time: 60, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-016', stage: 's2', category: '추리', type: 'short',
    text: '어느 집에 딸이 5명 있고, 다섯 딸 모두에게 남동생이 1명 있다. 이 집의 자녀는 최소 몇 명일까?',
    image: '', choices: [], answer: '6명',
    explanation: '남동생 1명이 다섯 딸 모두의 남동생이다. 5 + 1 = 6명.',
    time: 60, points: 100, penalty: 0, enabled: true, note: '"10명"이 흔한 오답.' },
  { id: 's2-017', stage: 's2', category: '추리', type: 'short',
    text: '연못의 연잎은 하루마다 넓이가 2배가 된다. 30일째에 연못 전체를 덮었다면, 연못의 절반을 덮은 날은 며칠째일까?',
    image: '', choices: [], answer: '29일째',
    explanation: '하루에 2배가 되므로, 전체를 덮기 바로 전날이 절반이다.',
    time: 60, points: 150, penalty: 50, enabled: true, note: '위험 문제. "29일"도 인정. "15일째"가 흔한 오답.' },
  { id: 's2-018', stage: 's2', category: '추리', type: 'short',
    text: '기계 5대가 5분 동안 장난감 5개를 만든다. 같은 기계 100대가 장난감 100개를 만드는 데 걸리는 시간은?',
    image: '', choices: [], answer: '5분',
    explanation: '기계 1대가 장난감 1개를 만드는 데 5분. 100대가 동시에 1개씩 만들면 5분이다.',
    time: 60, points: 150, penalty: 50, enabled: true, note: '위험 문제. "100분"이 흔한 오답.' },
  { id: 's2-019', stage: 's2', category: '추리', type: 'short',
    text: '야구 방망이와 공을 합쳐 1100원이다. 방망이가 공보다 1000원 더 비싸다면 공은 얼마일까?',
    image: '', choices: [], answer: '50원',
    explanation: '공 50원, 방망이 1050원. 합 1100원, 차 1000원. (공이 100원이면 합이 1200원이 된다.)',
    time: 60, points: 150, penalty: 50, enabled: true, note: '위험 문제. "100원"이 흔한 오답.' },
  { id: 's2-020', stage: 's2', category: '추리', type: 'short',
    text: '규칙을 찾아 ? 에 들어갈 자음을 맞혀라.   ㅇ, ㅇ, ㅅ, ㅅ, ㅇ, ㅇ, ㅊ, ?',
    image: '', choices: [], answer: 'ㅍ',
    explanation: '일, 이, 삼, 사, 오, 육, 칠, 팔의 첫 자음이다. 팔 → ㅍ.',
    time: 60, points: 100, penalty: 0, enabled: true, note: '' },

  /* ───────────── STAGE 02 플라스크 군도 : 순발력 ───────────── */
  { id: 's2-021', stage: 's2', category: '순발력', type: 'short',
    text: '달리기에서 2등을 따라잡아 앞질렀다. 나는 지금 몇 등?',
    image: '', choices: [], answer: '2등',
    explanation: '2등을 제쳤으니 내가 2등. 1등은 아직 앞에 있다.',
    time: 10, points: 100, penalty: 0, enabled: true, note: '' },
  { id: 's2-022', stage: 's2', category: '순발력', type: 'short',
    text: '1년 열두 달 중 28일이 들어 있는 달은 모두 몇 개?',
    image: '', choices: [], answer: '12개',
    explanation: '모든 달에 28일이 들어 있다. 2월만이 아니다!',
    time: 10, points: 150, penalty: 50, enabled: true, note: '위험 문제. "1개"가 흔한 오답.' },
  { id: 's2-023', stage: 's2', category: '순발력', type: 'short',
    text: '3 + 3 × 3 = ?',
    image: '', choices: [], answer: '12',
    explanation: '곱셈 먼저! 3 + 9 = 12.',
    time: 10, points: 150, penalty: 50, enabled: true, note: '위험 문제. "18"이 흔한 오답.' },
  { id: 's2-024', stage: 's2', category: '순발력', type: 'short',
    text: '"빨주노초파남보"에서 한가운데 색은?',
    image: '', choices: [], answer: '초록',
    explanation: '일곱 색 중 네 번째, 초록.',
    time: 10, points: 100, penalty: 0, enabled: true, note: '"초록색", "초록", "녹색" 모두 인정.' },
  { id: 's2-025', stage: 's2', category: '순발력', type: 'short',
    text: '사람 10명의 손가락은 모두 몇 개?',
    image: '', choices: [], answer: '100개',
    explanation: '한 사람에 10개씩, 10 × 10 = 100개.',
    time: 10, points: 100, penalty: 0, enabled: true, note: '손가락만, 100개. 급하면 "50개"가 튀어나온다.' },
  { id: 's2-026', stage: 's2', category: '순발력', type: 'short',
    text: '"사이언스 리그"를 한 글자씩 거꾸로 읽으면?',
    image: '', choices: [], answer: '그리 스언이사',
    explanation: '그 · 리 · 스 · 언 · 이 · 사.',
    time: 10, points: 100, penalty: 0, enabled: true, note: '띄어쓰기·속도 무관, 6글자 순서만 맞으면 정답.' },

  /* ───────────── STAGE 03 인과의 탑 : 개념 ───────────── */
  { id: 's3-001', stage: 's3', category: '개념', type: 'ox',
    text: '물체에 작용하는 알짜힘이 0이면, 그 물체는 반드시 정지해 있다.',
    image: '', choices: [], answer: 'X',
    explanation: '알짜힘이 0이면 속도가 변하지 않을 뿐이다. 움직이던 물체는 등속 직선 운동을 계속한다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '뉴턴 제1법칙(관성)' },
  { id: 's3-002', stage: 's3', category: '개념', type: 'mc',
    text: '책상 위에 사과가 놓여 있다. "지구가 사과를 당기는 힘"의 반작용은?',
    image: '', choices: ['책상이 사과를 떠받치는 힘', '사과가 지구를 당기는 힘', '사과가 책상을 누르는 힘', '공기가 사과를 밀어 올리는 힘'], answer: 1,
    explanation: '작용·반작용은 두 물체가 서로에게 주고받는 힘이다. 지구→사과의 짝은 사과→지구.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '뉴턴 제3법칙. "책상이 떠받치는 힘"은 평형 관계(오답).' },
  { id: 's3-003', stage: 's3', category: '개념', type: 'mc',
    text: '케플러 제3법칙에 따르면, 태양에서 더 먼 궤도를 도는 행성일수록 공전 주기는?',
    image: '', choices: ['짧다', '모두 같다', '행성의 질량에 따라 다르다', '길다'], answer: 3,
    explanation: '공전 주기의 제곱은 궤도 긴반지름의 세제곱에 비례한다. 멀수록 한 바퀴가 오래 걸린다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '조화 법칙 T² ∝ a³' },
  { id: 's3-004', stage: 's3', category: '개념', type: 'ox',
    text: '등속 원운동하는 물체에 작용하는 알짜힘의 방향은 항상 원의 중심을 향한다.',
    image: '', choices: [], answer: 'O',
    explanation: '속력은 같아도 운동 방향이 계속 바뀐다. 방향을 바꾸는 알짜힘(구심력)은 늘 중심을 향한다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '구심력' },
  { id: 's3-005', stage: 's3', category: '개념', type: 'short',
    text: '「흡수한 열을 전부 일로 바꾸는, 효율 100 %인 열기관은 만들 수 없다.」 이것은 열역학 몇 번째 법칙?',
    image: '', choices: [], answer: '제2법칙',
    explanation: '열역학 제2법칙. 열기관은 흡수한 열의 일부를 반드시 저열원으로 내보내야 한다.',
    time: 30, points: 150, penalty: 50, enabled: true, note: '위험 문제. "2", "두 번째", "제2법칙" 모두 인정. "제1법칙(에너지 보존)"과 헷갈리기 쉽다.' },
  { id: 's3-006', stage: 's3', category: '개념', type: 'mc',
    text: '일정한 음의 사이렌을 울리는 구급차가 일정한 속력으로 나에게 다가온다. 가만히 서 있는 내게 들리는 소리는 원래 소리보다?',
    image: '', choices: ['높게 들린다', '낮게 들린다', '똑같은 높이로 들린다', '높아졌다 낮아졌다를 반복한다'], answer: 0,
    explanation: '도플러 효과. 음원이 다가오면 파장이 짧아져 진동수가 큰(높은) 소리로 들린다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '도플러 효과' },
  { id: 's3-007', stage: 's3', category: '개념', type: 'mc',
    text: '용수철에 매달려 단진동하는 물체의 속력이 가장 빠른 곳은?',
    image: '', choices: ['용수철이 가장 많이 늘어난 곳', '용수철이 가장 많이 줄어든 곳', '진동의 중심(평형 위치)', '어디서나 같다'], answer: 2,
    explanation: '양 끝에서는 순간적으로 멈추고, 진동 중심을 지날 때 운동 에너지가 최대라 가장 빠르다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '단진동' },
  { id: 's3-008', stage: 's3', category: '개념', type: 'mc',
    text: '문 손잡이를 경첩에서 가장 먼 쪽에 다는 까닭은?',
    image: '', choices: ['같은 힘으로도 돌림힘이 커져서', '문의 질량이 줄어들어서', '경첩의 마찰이 사라져서', '문의 무게중심이 낮아져서'], answer: 0,
    explanation: '돌림힘은 회전축에서 힘의 작용점까지의 거리에 비례한다. 멀리서 밀수록 작은 힘으로 열린다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '돌림힘' },

  /* ───────────── STAGE 03 인과의 탑 : 현상 예측 ───────────── */
  { id: 's3-009', stage: 's3', category: '현상 예측', type: 'mc',
    text: '같은 높이에서 총알 하나는 수평으로 쏘고, 동시에 하나는 가만히 떨어뜨렸다. 평평한 땅에 먼저 닿는 것은? (공기 저항 무시)',
    image: '', choices: ['떨어뜨린 총알', '수평으로 쏜 총알', '동시에 닿는다', '총알의 질량에 따라 다르다'], answer: 2,
    explanation: '수평으로 아무리 빨라도 연직 방향으로는 둘 다 똑같이 자유 낙하한다. 그래서 동시에 닿는다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '포물선 운동의 수평·연직 독립성' },
  { id: 's3-010', stage: 's3', category: '현상 예측', type: 'mc',
    text: '일정한 속도로 똑바로 달리는 기차 안에서 제자리높이뛰기를 하면, 어디에 내려앉을까? (공기 저항 무시)',
    image: '', choices: ['뛴 곳보다 뒤쪽', '뛴 바로 그 자리', '뛴 곳보다 앞쪽', '기차의 속력에 따라 다르다'], answer: 1,
    explanation: '뛰어오른 뒤에도 나는 관성 때문에 기차와 같은 수평 속도로 계속 움직인다. 그래서 제자리에 내려온다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '관성' },
  { id: 's3-011', stage: 's3', category: '현상 예측', type: 'mc',
    text: '실에 매단 추가 작은 폭으로 흔들린다. 실 길이는 그대로, 크기가 같고 2배 무거운 추로 바꾸면 주기는? (공기 저항 무시)',
    image: '', choices: ['2배로 길어진다', '절반으로 짧아진다', '약 1.4배로 길어진다', '변하지 않는다'], answer: 3,
    explanation: '진자의 주기는 실의 길이와 중력 가속도로 정해진다. 추의 질량과는 관계가 없다.',
    time: 30, points: 150, penalty: 50, enabled: true, note: '위험 문제. 단진자 주기 T = 2π√(L/g)' },
  { id: 's3-012', stage: 's3', category: '현상 예측', type: 'mc',
    text: '마찰이 없는 수평면에서 줄에 묶인 공이 원운동을 한다. 줄이 갑자기 끊어지면 공은 어떻게 될까?',
    image: '', choices: ['접선 방향으로 똑바로 나아간다', '중심에서 멀어지는 쪽으로 튀어 나간다', '점점 커지는 나선을 그리며 돈다', '그 자리에 멈춘다'], answer: 0,
    explanation: '구심력 역할을 하던 줄의 힘이 사라지면 알짜힘이 0이다. 공은 그 순간의 속도 그대로 등속 직선 운동을 한다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '원운동과 관성' },
  { id: 's3-013', stage: 's3', category: '현상 예측', type: 'mc',
    text: '지표면에서 약 400 km 높이를 도는 우주 정거장에 올라가면, 내게 작용하는 중력은 지표면에서의 약 몇 %가 될까?',
    image: '', choices: ['0 % (무중력)', '약 10 %', '약 90 %', '약 200 %'], answer: 2,
    explanation: '지구 반지름(약 6400 km)에 비하면 400 km는 조금 멀어진 것뿐이다. 둥둥 뜨는 것은 정거장과 함께 계속 떨어지는 중이라서다.',
    time: 30, points: 150, penalty: 50, enabled: true, note: '위험 문제. (6400/6800)² ≈ 0.89' },
  { id: 's3-014', stage: 's3', category: '현상 예측', type: 'mc',
    text: '열이 드나들지 않는 밀폐된 방에서 냉장고 문을 활짝 열어 둔 채 계속 켜 두면, 방 전체의 온도는? (전기는 방 밖에서 공급된다)',
    image: '', choices: ['점점 내려간다', '변하지 않는다', '내려갔다 올라갔다를 반복한다', '점점 올라간다'], answer: 3,
    explanation: '냉장고는 안에서 빼앗은 열에 전기가 한 일까지 더해 뒤쪽으로 내보낸다. 방 전체로 보면 전기 에너지만큼 계속 데워진다.',
    time: 30, points: 150, penalty: 50, enabled: true, note: '위험 문제. 열역학 제1법칙(방 전체가 받은 일만큼 내부 에너지 증가)' },
  { id: 's3-015', stage: 's3', category: '현상 예측', type: 'mc',
    text: '높이가 같은 가파른 빗면과 완만한 빗면 꼭대기에서 썰매를 가만히 놓았다. 바닥에 도착할 때의 속력은? (마찰·공기 저항 무시)',
    image: '', choices: ['가파른 쪽이 더 빠르다', '두 쪽이 같다', '완만한 쪽이 더 빠르다', '썰매의 질량에 따라 다르다'], answer: 1,
    explanation: '역학적 에너지 보존. 내려온 높이가 같으면 줄어든 퍼텐셜 에너지가 같아서 바닥 속력도 같다. (걸리는 시간은 다르다.)',
    time: 30, points: 100, penalty: 0, enabled: true, note: '역학적 에너지 보존' },

  /* ───────────── STAGE 03 인과의 탑 : 그래프·그림 ───────────── */
  { id: 's3-016', stage: 's3', category: '그래프·그림', type: 'mc',
    text: '직선 도로를 달리는 자동차의 속도–시간 그래프이다. 0초부터 4초까지 자동차가 이동한 거리는?',
    image: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" font-family="sans-serif">
<rect x="0" y="0" width="800" height="500" fill="#ffffff"/>
<g stroke="#cccccc" stroke-width="2" stroke-dasharray="8 8" fill="none">
<line x1="120" y1="100" x2="720" y2="100"/><line x1="420" y1="100" x2="420" y2="420"/><line x1="720" y1="100" x2="720" y2="420"/>
</g>
<g stroke="#222222" stroke-width="4" fill="none">
<line x1="120" y1="420" x2="760" y2="420"/><line x1="120" y1="420" x2="120" y2="50"/>
<polyline points="745,410 760,420 745,430"/><polyline points="110,65 120,50 130,65"/>
<line x1="270" y1="412" x2="270" y2="428"/><line x1="420" y1="412" x2="420" y2="428"/><line x1="570" y1="412" x2="570" y2="428"/><line x1="720" y1="412" x2="720" y2="428"/>
<line x1="112" y1="340" x2="128" y2="340"/><line x1="112" y1="260" x2="128" y2="260"/><line x1="112" y1="180" x2="128" y2="180"/><line x1="112" y1="100" x2="128" y2="100"/>
</g>
<polyline points="120,420 420,100 720,100" fill="none" stroke="#1e7bff" stroke-width="7" stroke-linejoin="round"/>
<g font-size="26" fill="#222222" text-anchor="middle">
<text x="105" y="455">0</text><text x="270" y="458">1</text><text x="420" y="458">2</text><text x="570" y="458">3</text><text x="720" y="458">4</text>
<text x="88" y="349">2</text><text x="88" y="269">4</text><text x="88" y="189">6</text><text x="88" y="109">8</text>
</g>
<g font-size="28" fill="#222222">
<text x="630" y="492">시간 (s)</text><text x="20" y="36">속도 (m/s)</text>
</g>
</svg>`,
    choices: ['24 m', '32 m', '40 m', '48 m'], answer: 0,
    explanation: '속도–시간 그래프 아래 넓이가 이동 거리다. 삼각형 ½×2×8 = 8 m, 사각형 2×8 = 16 m, 합 24 m.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '등가속도 운동. 0~2초 가속(8 m), 2~4초 등속(16 m).' },
  { id: 's3-017', stage: 's3', category: '그래프·그림', type: 'mc',
    text: '상자를 운동 방향으로 미는 힘 F를 이동 거리에 따라 나타낸 그래프이다. 0 m부터 4 m까지 힘 F가 한 일은?',
    image: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" font-family="sans-serif">
<rect x="0" y="0" width="800" height="500" fill="#ffffff"/>
<g stroke="#cccccc" stroke-width="2" stroke-dasharray="8 8" fill="none">
<line x1="420" y1="120" x2="420" y2="420"/>
</g>
<g stroke="#222222" stroke-width="4" fill="none">
<line x1="120" y1="420" x2="760" y2="420"/><line x1="120" y1="420" x2="120" y2="50"/>
<polyline points="745,410 760,420 745,430"/><polyline points="110,65 120,50 130,65"/>
<line x1="270" y1="412" x2="270" y2="428"/><line x1="420" y1="412" x2="420" y2="428"/><line x1="570" y1="412" x2="570" y2="428"/><line x1="720" y1="412" x2="720" y2="428"/>
<line x1="112" y1="270" x2="128" y2="270"/><line x1="112" y1="120" x2="128" y2="120"/>
</g>
<polyline points="120,120 420,120 720,420" fill="none" stroke="#ff8a1f" stroke-width="7" stroke-linejoin="round"/>
<g font-size="26" fill="#222222" text-anchor="middle">
<text x="105" y="455">0</text><text x="270" y="458">1</text><text x="420" y="458">2</text><text x="570" y="458">3</text><text x="720" y="458">4</text>
<text x="88" y="279">5</text><text x="82" y="129">10</text>
</g>
<g font-size="28" fill="#222222">
<text x="580" y="492">이동 거리 (m)</text><text x="20" y="36">힘 F (N)</text>
</g>
</svg>`,
    choices: ['15 J', '30 J', '40 J', '60 J'], answer: 1,
    explanation: '힘–이동 거리 그래프 아래 넓이가 한 일이다. 사각형 10×2 = 20 J, 삼각형 ½×2×10 = 10 J, 합 30 J.',
    time: 30, points: 150, penalty: 50, enabled: true, note: '위험 문제. "40 J"(10 N × 4 m)이 흔한 오답.' },
  { id: 's3-018', stage: 's3', category: '그래프·그림', type: 'mc',
    text: '태양 둘레를 타원 궤도로 도는 행성이다. A~D 중 행성의 속력이 가장 빠른 곳은?',
    image: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" font-family="sans-serif">
<rect x="0" y="0" width="800" height="500" fill="#ffffff"/>
<ellipse cx="400" cy="250" rx="300" ry="180" fill="none" stroke="#222222" stroke-width="4"/>
<circle cx="640" cy="250" r="26" fill="#ff8a1f" stroke="#b45309" stroke-width="3"/>
<text x="640" y="315" font-size="26" fill="#222222" text-anchor="middle">태양</text>
<g fill="#1e7bff" stroke="#0b2f7a" stroke-width="3">
<circle cx="100" cy="250" r="13"/><circle cx="400" cy="70" r="13"/><circle cx="700" cy="250" r="13"/><circle cx="400" cy="430" r="13"/>
</g>
<g font-size="34" font-weight="bold" fill="#222222" text-anchor="middle">
<text x="55" y="262">A</text><text x="400" y="45">B</text><text x="750" y="262">C</text><text x="400" y="482">D</text>
</g>
</svg>`,
    choices: ['A', 'B', 'C', 'D'], answer: 2,
    explanation: '케플러 제2법칙(면적 속도 일정). 태양에 가장 가까운 곳(C)에서 가장 빠르고, 가장 먼 곳(A)에서 가장 느리다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: 'C가 근일점, A가 원일점.' },
  { id: 's3-019', stage: 's3', category: '그래프·그림', type: 'mc',
    text: '줄을 따라 진행하는 파동의 어느 순간 모습이다. 이 파동의 진동수가 2 Hz라면 파동의 속력은?',
    image: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" font-family="sans-serif">
<rect x="0" y="0" width="800" height="500" fill="#ffffff"/>
<g stroke="#cccccc" stroke-width="2" stroke-dasharray="8 8" fill="none">
<line x1="120" y1="150" x2="720" y2="150"/><line x1="120" y1="350" x2="720" y2="350"/>
</g>
<g stroke="#222222" stroke-width="4" fill="none">
<line x1="120" y1="250" x2="770" y2="250"/><line x1="120" y1="450" x2="120" y2="50"/>
<polyline points="755,240 770,250 755,260"/><polyline points="110,65 120,50 130,65"/>
<line x1="270" y1="242" x2="270" y2="258"/><line x1="420" y1="242" x2="420" y2="258"/><line x1="570" y1="242" x2="570" y2="258"/><line x1="720" y1="242" x2="720" y2="258"/>
<line x1="112" y1="150" x2="128" y2="150"/><line x1="112" y1="350" x2="128" y2="350"/>
</g>
<path d="M120,250 C184,117 206,117 270,250 C334,383 356,383 420,250 C484,117 506,117 570,250 C634,383 656,383 720,250" fill="none" stroke="#7c3aed" stroke-width="7"/>
<g font-size="26" fill="#222222" text-anchor="middle">
<text x="98" y="259">0</text><text x="284" y="236">2</text><text x="434" y="290">4</text><text x="584" y="236">6</text><text x="734" y="290">8</text>
<text x="90" y="159">2</text><text x="84" y="359">−2</text>
</g>
<g font-size="28" fill="#222222">
<text x="650" y="225">위치 (m)</text><text x="20" y="36">변위 (cm)</text>
</g>
</svg>`,
    choices: ['0.5 m/s', '2 m/s', '4 m/s', '8 m/s'], answer: 3,
    explanation: '그림에서 파장은 4 m다. 파동의 속력 = 진동수 × 파장 = 2 Hz × 4 m = 8 m/s.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '파장 4 m(마루~마루), 진폭 2 cm.' },
  { id: 's3-020', stage: 's3', category: '그래프·그림', type: 'mc',
    text: '비스듬히 던진 공이 그리는 길이다. 공이 최고점 P를 지나는 순간, 공의 가속도 방향은? (공기 저항 무시)',
    image: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" font-family="sans-serif">
<rect x="0" y="0" width="800" height="500" fill="#ffffff"/>
<line x1="40" y1="420" x2="760" y2="420" stroke="#222222" stroke-width="5"/>
<path d="M100,420 Q400,-180 700,420" fill="none" stroke="#1e7bff" stroke-width="5" stroke-dasharray="14 10"/>
<circle cx="100" cy="420" r="12" fill="#888888"/>
<circle cx="400" cy="120" r="20" fill="#ff8a1f" stroke="#b45309" stroke-width="3"/>
<text x="400" y="80" font-size="30" font-weight="bold" fill="#222222" text-anchor="middle">최고점 P</text>
<g font-size="26" fill="#222222" text-anchor="middle">
<text x="100" y="465">던진 곳</text><text x="700" y="465">떨어진 곳</text><text x="400" y="465">지면</text>
</g>
</svg>`,
    choices: ['위쪽', '아래쪽', '오른쪽(진행 방향)', '가속도가 0이다'], answer: 1,
    explanation: '공에 작용하는 힘은 내내 중력뿐이다. 최고점에서도 가속도는 아래쪽으로 g다. (연직 속도만 0이 된다.)',
    time: 30, points: 100, penalty: 0, enabled: true, note: '"최고점에서 가속도 0"이 흔한 오개념.' },

  /* ───────────── STAGE 03 인과의 탑 : 계산 ───────────── */
  { id: 's3-021', stage: 's3', category: '계산', type: 'short',
    text: '높이 5 m에서 공을 가만히 놓았다. 바닥에 닿기 직전 공의 속력은 몇 m/s일까? (g = 10 m/s², 공기 저항 무시)',
    image: '', choices: [], answer: '10 m/s',
    explanation: 'mgh = ½mv² 에서 v² = 2gh = 2×10×5 = 100. 따라서 v = 10 m/s.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '낙하 시간 1초로 풀어도 v = gt = 10 m/s.' },
  { id: 's3-022', stage: 's3', category: '계산', type: 'short',
    text: '시소 한가운데가 받침점이다. 30 kg인 친구가 받침점에서 왼쪽 2 m에 앉으면, 20 kg인 친구는 오른쪽 몇 m에 앉아야 수평이 될까?',
    image: '', choices: [], answer: '3 m',
    explanation: '돌림힘의 평형. 30×2 = 20×x 이므로 x = 3 m. (양쪽에 g가 똑같이 곱해져 지워진다.)',
    time: 30, points: 100, penalty: 0, enabled: true, note: '시소 자체의 무게는 받침점(가운데)에 작용하므로 돌림힘이 0.' },
  { id: 's3-023', stage: 's3', category: '계산', type: 'short',
    text: '어떤 열기관이 한 번 순환하는 동안 500 J의 열을 흡수하고 300 J의 열을 내보낸다. 이 열기관의 열효율은 몇 %일까?',
    image: '', choices: [], answer: '40 %',
    explanation: '한 일 = 500 − 300 = 200 J. 열효율 = 한 일 ÷ 흡수한 열 = 200 ÷ 500 = 0.4, 즉 40 %.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '"60 %"(300/500)가 흔한 오답.' },
  { id: 's3-024', stage: 's3', category: '계산', type: 'short',
    text: '높이 20 m에서 공을 수평으로 5 m/s로 던졌다. 땅에 닿을 때까지 수평으로 몇 m 갈까? (g = 10 m/s², 공기 저항 무시)',
    image: '', choices: [], answer: '10 m',
    explanation: '20 = ½×10×t² 에서 떨어지는 시간 t = 2 s. 그동안 수평으로 5 m/s × 2 s = 10 m 간다.',
    time: 60, points: 150, penalty: 50, enabled: true, note: '위험 문제. 두 단계 계산(낙하 시간 → 수평 거리).' },

  /* ───────────── STAGE 04 판의 대지 : 실험 예측 ───────────── */
  { id: 's4-001', stage: 's4', category: '실험 예측', type: 'mc',
    text: '두꺼운 책 위에 책보다 작은 종이 한 장을 올리고, 책을 수평으로 든 채 그대로 떨어뜨리면 종이는?',
    image: '', choices: ['공중에 남아 팔랑팔랑 천천히 떨어진다', '옆으로 날아가 버린다', '책에 붙은 채 함께 떨어진다', '책보다 먼저 바닥에 닿는다'], answer: 2,
    explanation: '책이 앞장서서 공기를 헤치고 내려가므로 종이는 공기 저항을 거의 받지 않는다. 공기 저항이 없으면 가벼운 종이도 책과 똑같이 떨어진다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '준비물: 두꺼운 책, 책보다 작은 종이. 방법: 먼저 책과 종이를 나란히 따로 떨어뜨려 비교한 뒤, 종이를 책 위에 올려 다시 떨어뜨린다. 주의: 종이가 책 밖으로 삐져나오면 실패한다. 허리 높이에서 수평으로 놓기.' },
  { id: 's4-002', stage: 's4', category: '실험 예측', type: 'mc',
    text: '컵 위에 카드를 얹고 그 위에 동전을 올렸다. 카드를 손가락으로 옆으로 세게 튕겨 내면 동전은?',
    image: '', choices: ['컵 속으로 쏙 떨어진다', '카드와 함께 날아간다', '카드와 반대쪽으로 날아간다', '컵 가장자리에 걸쳐 선다'], answer: 0,
    explanation: '카드가 아주 짧은 시간에 빠져나가 마찰력이 동전을 움직일 틈이 거의 없다. 동전은 관성 때문에 거의 제자리에 남았다가 컵 속으로 떨어진다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '준비물: 컵, 빳빳한 카드, 동전. 방법: 컵 위에 카드, 카드 가운데에 동전을 놓고 카드 옆을 손가락으로 빠르게 튕긴다. 주의: 천천히 밀면 동전이 딸려 간다. "세게, 수평으로"가 핵심. 비교 시연으로 써도 좋다.' },
  { id: 's4-003', stage: 's4', category: '실험 예측', type: 'mc',
    text: '1 m 자를 두 검지에 올린다. 한 손가락은 0 cm 쪽 끝에, 다른 손가락은 60 cm 눈금쯤에 두고 천천히 모으면 어디서 만날까?',
    image: '', choices: ['끝에서 출발한 손가락 쪽에 치우친 곳', '처음 두 손가락 사이의 딱 중간', '할 때마다 달라진다', '자의 한가운데'], answer: 3,
    explanation: '손가락을 어디서 출발시켜도 자의 무게중심인 한가운데(50 cm)에서 만난다. 무게중심에서 먼 손가락은 덜 눌려 마찰이 작아서 먼저 미끄러지기 때문이다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '준비물: 1 m 자(또는 굵기가 고른 긴 막대). 방법: 두 검지로 자를 받치고 천천히 모은다. 두 손가락이 번갈아 미끄러지며 무게중심으로 모인다. 주의: 한쪽에 쇠붙이·고리가 달린 자는 쓰지 말 것.' },
  { id: 's4-004', stage: 's4', category: '실험 예측', type: 'mc',
    text: '책상 끝에서 동전 하나는 수평으로 튕겨 내고, 같은 순간 다른 동전은 그대로 떨어뜨린다. 바닥에 닿는 소리는?',
    image: '', choices: ['떨어뜨린 동전이 먼저 "딱"', '동시에 "딱" 한 번', '튕겨 낸 동전이 먼저 "딱"', '튕기는 세기에 따라 달라진다'], answer: 1,
    explanation: '수평으로 아무리 빨리 튕겨 내도 연직 방향으로는 두 동전이 똑같이 자유 낙하한다. 그래서 소리는 한 번!',
    time: 30, points: 100, penalty: 0, enabled: true, note: '준비물: 자, 같은 동전 2개. 방법: 자를 책상 모서리 밖으로 내밀어 그 끝에 동전 A를 올리고, 책상 모서리 바로 끝, 자 옆에 동전 B를 둔다. 자를 수평으로 빠르게 쳐서 돌리면 B는 날아가고 A는 그대로 떨어진다. 주의: 바닥이 평평하고 딱딱해야 소리가 잘 들린다. 눈보다 귀로 확인하게 한다. 미리 한두 번 연습 권장.' },
  { id: 's4-005', stage: 's4', category: '실험 예측', type: 'mc',
    text: '"삐—" 하고 일정한 음을 내는 버저를 끈에 매달아 머리 위에서 빙빙 돌린다. 교실에 앉은 사람에게 들리는 소리의 높이는?',
    image: '', choices: ['계속 높아지기만 한다', '변하지 않고 일정하다', '계속 낮아지기만 한다', '높아졌다 낮아졌다를 반복한다'], answer: 3,
    explanation: '도플러 효과. 버저가 듣는 사람 쪽으로 다가올 때는 높게, 멀어질 때는 낮게 들린다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '준비물: 버저(또는 일정한 음을 내는 소형 스피커), 양말이나 주머니, 튼튼한 끈. 방법: 주머니에 넣어 단단히 묶고 머리 위에서 수평으로 돌린다. 끈 길이 약 1 m, 초당 2바퀴 이상으로 빠르게. 듣는 사람은 회전면과 같은 높이·옆쪽에. 소리의 "크기"가 아니라 "높이"에 집중하게 안내. 안전: 끈 매듭 확인, 주변 2 m 비우기. 돌리는 사람 자신에게는 변화가 거의 안 들린다.' },
  { id: 's4-006', stage: 's4', category: '실험 예측', type: 'mc',
    text: '옆면 아래쪽에 구멍을 뚫어 물줄기가 새어 나오는 페트병(뚜껑 열림)을 손에서 놓아 떨어뜨리면, 떨어지는 동안 물줄기는?',
    image: '', choices: ['멈춘다', '더 세게 뿜어져 나온다', '똑같이 나온다', '위쪽으로 솟는다'], answer: 0,
    explanation: '병과 물이 같은 가속도로 함께 떨어지면 물이 서로 누르지 않아(수압이 사라져) 구멍으로 밀려 나오지 않는다.',
    time: 30, points: 100, penalty: 0, enabled: true, note: '준비물: 페트병, 송곳, 물, 큰 대야. 방법: 병 아래쪽 옆면에 구멍을 내고 물을 채워 물줄기를 확인한 뒤 대야 위에서 떨어뜨린다. 주의: 바닥에 물이 튄다. 대야·수건 준비, 가능하면 복도나 창가에서. 슬로 모션 촬영하면 더 잘 보인다.' },

  /* ───────────── FINAL 코어 아레나 : 스피드 맞대결 ───────────── */
  { id: 'duel-001', stage: 'duel', category: '스피드', type: 'short',
    text: '힘의 단위는?',
    image: '', choices: [], answer: '뉴턴 (N)', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '"N"(기호)만 말해도 인정.' },
  { id: 'duel-002', stage: 'duel', category: '스피드', type: 'short',
    text: '일과 에너지의 단위는?',
    image: '', choices: [], answer: '줄 (J)', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '"J"(기호)만 말해도 인정.' },
  { id: 'duel-003', stage: 'duel', category: '스피드', type: 'short',
    text: '물의 화학식은?',
    image: '', choices: [], answer: 'H₂O', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-004', stage: 'duel', category: '스피드', type: 'short',
    text: '진동수의 단위는?',
    image: '', choices: [], answer: '헤르츠 (Hz)', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '"Hz"(기호)만 말해도 인정.' },
  { id: 'duel-005', stage: 'duel', category: '스피드', type: 'short',
    text: '진공에서 빛은 1초에 약 몇 km를 갈까?',
    image: '', choices: [], answer: '약 30만 km', explanation: '초속 약 300,000 km. 1초에 지구를 일곱 바퀴 반 돈다.',
    time: 10, points: 0, penalty: 0, enabled: true, note: '"30만"만 말해도 인정. "3×10⁸ m"도 인정.' },
  { id: 'duel-006', stage: 'duel', category: '스피드', type: 'short',
    text: '태양계에서 가장 큰 행성은?',
    image: '', choices: [], answer: '목성', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-007', stage: 'duel', category: '스피드', type: 'short',
    text: '지표면 근처에서 중력 가속도는 약 몇 m/s²?',
    image: '', choices: [], answer: '약 9.8 m/s²', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '"10"도 인정.' },
  { id: 'duel-008', stage: 'duel', category: '스피드', type: 'short',
    text: '물속, 쇠막대 속, 진공 속. 소리가 전달되지 않는 곳은?',
    image: '', choices: [], answer: '진공 속', explanation: '소리는 매질이 있어야 전달된다.',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-009', stage: 'duel', category: '스피드', type: 'short',
    text: '절대 영도(0 K)는 섭씨 약 몇 도?',
    image: '', choices: [], answer: '약 −273 ℃', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '"영하 273도"로 답하면 정답. "−273.15"도 인정.' },
  { id: 'duel-010', stage: 'duel', category: '스피드', type: 'short',
    text: '원소 기호 Fe는 어떤 원소?',
    image: '', choices: [], answer: '철', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-011', stage: 'duel', category: '스피드', type: 'short',
    text: '전구에 적힌 "W"는 뭐라고 읽을까?',
    image: '', choices: [], answer: '와트', explanation: '일률(전력)의 단위. 1 W = 1 J/s.',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-012', stage: 'duel', category: '스피드', type: 'short',
    text: '[넌센스] 세상에서 가장 빠른 닭은?',
    image: '', choices: [], answer: '후다닥', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-013', stage: 'duel', category: '스피드', type: 'short',
    text: 'F = ma 에서 a는 무엇?',
    image: '', choices: [], answer: '가속도', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-014', stage: 'duel', category: '스피드', type: 'short',
    text: '12 × 12 = ?',
    image: '', choices: [], answer: '144', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-015', stage: 'duel', category: '스피드', type: 'short',
    text: '[넌센스] 자동차를 톡 하고 치면?',
    image: '', choices: [], answer: '카톡', explanation: '카(car)를 톡!',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-016', stage: 'duel', category: '스피드', type: 'short',
    text: '식물이 빛 에너지로 양분을 만드는 과정은?',
    image: '', choices: [], answer: '광합성', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-017', stage: 'duel', category: '스피드', type: 'short',
    text: '지구에서 가장 가까운 별(항성)은?',
    image: '', choices: [], answer: '태양', explanation: '달은 위성, 금성은 행성. 스스로 빛나는 별 중 가장 가까운 것은 태양이다.',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-018', stage: 'duel', category: '스피드', type: 'short',
    text: '공기 중에 가장 많이 들어 있는 기체는?',
    image: '', choices: [], answer: '질소', explanation: '질소 약 78 %, 산소 약 21 %.',
    time: 10, points: 0, penalty: 0, enabled: true, note: '"산소"가 흔한 오답.' },
  { id: 'duel-019', stage: 'duel', category: '스피드', type: 'short',
    text: '[넌센스] 깨가 죽으면?',
    image: '', choices: [], answer: '주근깨', explanation: '죽은 깨… 주근깨.',
    time: 10, points: 0, penalty: 0, enabled: true, note: '' },
  { id: 'duel-020', stage: 'duel', category: '스피드', type: 'short',
    text: '달이 태양을 가리는 현상은?',
    image: '', choices: [], answer: '일식', explanation: '',
    time: 10, points: 0, penalty: 0, enabled: true, note: '"월식"이 흔한 오답.' }
];
