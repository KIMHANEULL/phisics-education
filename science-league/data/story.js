/* SCIENCE LEAGUE – 4개의 세계 : 세계관·캐릭터·대사 데이터
 * 대사를 고치고 싶으면 이 파일의 text 만 바꾸면 된다.
 * speaker: 'arche'(진행자, 코어의 파편) | 캐릭터 id | null(내레이션)
 * bg: 컷신 배경 키(pro1~pro6 — data/assets.js 의 story 그림과 짝) · pose: 그 대사를 말할 때의 포즈(think·happy·sad·surprised·cheer)
 */
window.SL_STORY = {
  title: 'SCIENCE LEAGUE',
  subtitle: '4개의 세계',
  creed: '네 세계가 깨진 코어를 되살리는 리그', // 타이틀·월드맵·FINAL 에 한 줄로 보이는 컨셉 문구

  narrator: { id: 'arche', name: '아르케', role: '코어의 마지막 파편' },

  characters: {
    newdong: {
      id: 'newdong', name: '뉴동이', science: '물리학', world: '인과의 탑',
      img: 'assets/characters/newdong.webp',
      color: '#1e7bff', dark: '#0b2f7a', accent: '#ff8a1f',
      tagline: '법칙은 배신하지 않는다',
      personality: '원칙주의 열혈파. 말보다 식이 먼저 나온다.',
      quote: '힘을 주면, 가속한다. 세상에 이것보다 정직한 약속은 없어.',
      ability: {
        key: 'double', name: '가속 부스트', icon: '⚡',
        desc: '정답 공개 전에 선언! 이번 문제에서 얻는 점수가 2배.',
        when: '문제를 풀기 전(정답 공개 전)'
      }
    },
    molbing: {
      id: 'molbing', name: '몰빙이', science: '화학', world: '플라스크 군도',
      img: 'assets/characters/molbing.webp',
      color: '#a78bfa', dark: '#4c2a8a', accent: '#5eead4',
      tagline: '일단 섞어 보면 안다',
      personality: '무표정한 실험광. 표정은 없는데 팔은 여섯 개다.',
      quote: '폭발은 실패가 아니야. 데이터지.',
      ability: {
        key: 'swap', name: '치환 반응', icon: '🧪',
        desc: '마음에 안 드는 문제를 새 문제로 바꾼다. (모든 팀에게 적용)',
        when: '문제가 나온 직후(정답 공개 전)'
      }
    },
    banaroong: {
      id: 'banaroong', name: '바나룽', science: '생명과학', world: '숨의 숲',
      img: 'assets/characters/banaroong.webp',
      color: '#ffc21a', dark: '#8a5a00', accent: '#ef4444',
      tagline: '살아 있으면 다시 할 수 있지',
      personality: '끈질긴 긍정왕. 웃는 얼굴로 끝까지 살아남는다.',
      quote: '틀렸어? 괜찮아, 세포도 매일 다시 만들어지는걸.',
      ability: {
        key: 'retry', name: '재생', icon: '🌱',
        desc: '오답이어도 한 번 더 도전할 수 있다.',
        when: '오답 판정 직후'
      }
    },
    muam: {
      id: 'muam', name: '무암이', science: '지구과학', world: '판의 대지',
      img: 'assets/characters/muam.webp',
      color: '#b4622d', dark: '#4a2410', accent: '#6cc04a',
      tagline: '46억 년을 버텼다',
      personality: '무뚝뚝한 버팀목. 투덜대지만 제일 먼저 막아선다.',
      quote: '그 정도 충격은 풍화도 안 돼.',
      ability: {
        key: 'shield', name: '암석 방패', icon: '🛡️',
        desc: '감점과 점수 빼앗기를 한 번 막아 낸다.',
        when: '감점 직전 / 자석 아이템에 당했을 때'
      }
    }
  },

  /* 능력 기본 사용 횟수 (교사용 화면에서 바꿀 수 있다) */
  abilityUses: 2,

  items: {
    lens:   { id: 'lens',   name: '힌트 렌즈',   icon: '🔍', desc: '객관식 보기 2개를 지운다.' },
    stone:  { id: 'stone',  name: '시간의 모래', icon: '⏳', desc: '제한 시간을 15초 늘린다.' },
    magnet: { id: 'magnet', name: '에너지 자석', icon: '🧲', desc: '1위 팀의 에너지 조각 50개를 끌어온다.' },
    bonus:  { id: 'bonus',  name: '공명 칩',     icon: '💠', desc: '이번 문제 정답 시 +50.' }
  },

  stages: {
    s1:    { id: 's1',    no: 'STAGE 01', name: '숨의 숲',       host: 'banaroong', theme: 'forest',
             mission: '관찰 일지', blurb: '1년 동안 관찰한 그 생명체 — 선생님 — 에 대하여.' },
    s2:    { id: 's2',    no: 'STAGE 02', name: '플라스크 군도', host: 'molbing',   theme: 'lab',
             mission: '뒤섞인 논리', blurb: '넌센스 · 추리 · 순발력 · 기억력. 상식이 녹아내린 섬.' },
    s3:    { id: 's3',    no: 'STAGE 03', name: '인과의 탑',     host: 'newdong',   theme: 'tower',
             mission: '새어 나간 법칙', blurb: '역학과 에너지. 예측하면, 법칙이 돌아온다.' },
    s4:    { id: 's4',    no: 'STAGE 04', name: '판의 대지',     host: 'muam',      theme: 'earth',
             mission: '몸으로 증명', blurb: '말로 하는 과학은 반쪽. 손과 눈으로 증명하라.' },
    final: { id: 'final', no: 'FINAL',    name: '코어 아레나',   host: 'arche',     theme: 'core',
             mission: '점화자 결정전', blurb: '준결승 · 결승. 코어에 불을 붙일 단 한 팀.' }
  },

  prologue: [
    { speaker: null, scene: 'core', bg: 'pro1', text: '네 개의 세계 한가운데에는 「코어」가 있었다.' },
    { speaker: null, scene: 'core', bg: 'pro2', text: '힘과 운동, 물질과 반응, 생명과 유전, 땅과 하늘. 서로 다른 네 세계의 에너지는 코어를 지나며 하나로 이어졌다.' },
    { speaker: null, scene: 'crack', bg: 'pro3', text: '그런데 언제부턴가, 네 세계는 서로에게 말을 걸지 않게 되었다.' },
    { speaker: null, scene: 'crack', bg: 'pro3', text: '"우리 과목이 제일 중요하지." "그건 우리 범위가 아닌데." …에너지는 더 이상 오가지 않았다.' },
    { speaker: null, scene: 'shatter', bg: 'pro4', text: '그리고 어느 날. 코어가, 산산조각 났다.', sfx: 'shatter' },
    { speaker: 'arche', scene: 'dark', bg: 'pro5', text: '…들리나? 나는 아르케. 코어의 마지막 파편이다.' },
    { speaker: 'arche', scene: 'dark', bg: 'pro5', text: '범인을 찾지 마라. 범인은 없다. 닫힌 계 안에서 무질서는 늘어날 뿐. 교류가 끊긴 순간부터 예정된 결말이었지.' },
    { speaker: 'arche', scene: 'dark', bg: 'pro5', text: '지금 네 세계에선 법칙이 새고 있다. 탑에서는 마찰이 사라졌고, 군도에서는 반응이 멈췄고, 숲은 자라기를 잊었고, 대지는 낮과 밤을 헷갈린다.' },
    { speaker: 'arche', scene: 'dark', bg: 'pro5', text: '흩어진 「에너지 조각」을 모아 아레나로 와라. 코어에 다시 불을 붙일 「점화자」는 한 팀뿐이다.' },
    { speaker: 'newdong', scene: 'heroes', bg: 'pro6', pose: 'think', text: '조건이 명확하군. 조각을 가장 많이 모으면 된다. 계산 끝났어.' },
    { speaker: 'molbing', scene: 'heroes', bg: 'pro6', text: '…넷을 한 플라스크에 넣으면 무슨 색이 될까. 궁금하네.' },
    { speaker: 'banaroong', scene: 'heroes', bg: 'pro6', pose: 'happy', text: '와, 다 같이 가는 거야? 소풍 같다! 도시락은 누가 싸 와?' },
    { speaker: 'muam', scene: 'heroes', bg: 'pro6', pose: 'sad', text: '…시끄럽군. 빨리 끝내고 눕자. 나는 누워 있을 때가 제일 안정적이야.' },
    { speaker: 'arche', scene: 'heroes', bg: 'pro6', text: '좋다. 탐험대를 결성하라. 리그를 시작한다.' }
  ],

  stageIntro: {
    s1: [
      { speaker: 'banaroong', text: '어서 와! 여기는 숨의 숲이야. 요즘 나무들이 자라는 걸 깜빡해서 큰일이지만~' },
      { speaker: 'banaroong', text: '생명과학의 시작은 관찰! 너희, 1년 동안 아주 특이한 생명체 하나를 관찰했잖아?' },
      { speaker: 'muam', pose: 'think', text: '…선생님 말이군.' },
      { speaker: 'banaroong', pose: 'happy', text: '정답! 서식지는 교무실, 주식은 커피. 얼마나 잘 관찰했는지 볼까?' }
    ],
    s2: [
      { speaker: 'molbing', text: '플라스크 군도에 온 걸 환영해. 지난주에 실험을 하나 했는데.' },
      { speaker: 'newdong', pose: 'surprised', text: '…섬이 하나 없는데.' },
      { speaker: 'molbing', text: '응. 데이터가 됐어. 그 여파로 이 섬에선 상식이 좀 녹았거든.' },
      { speaker: 'molbing', text: '넌센스, 추리, 순발력, 기억력. 머리를 말랑하게 풀어. 굳은 머리는 여기서 침전돼.' }
    ],
    s3: [
      { speaker: 'newdong', text: '인과의 탑이다. 원인이 있으면 결과가 있는 곳. …원래는.' },
      { speaker: 'banaroong', pose: 'surprised', text: '어? 저 공, 굴러가다가 그냥 멈췄는데? 아무도 안 건드렸어!' },
      { speaker: 'newdong', text: '법칙이 새고 있어. 너희가 결과를 정확히 예측하면, 법칙이 제자리로 돌아온다.' },
      { speaker: 'newdong', text: '시험이 아니야. 긴장 풀어. 다만… 관성으로 졸지는 마라.' }
    ],
    s4: [
      { speaker: 'muam', text: '판의 대지다. 앉아라. …아니, 일어나라.' },
      { speaker: 'molbing', pose: 'think', text: '어느 쪽이야.' },
      { speaker: 'muam', text: '말로 하는 과학은 반쪽이다. 손으로 던지고, 눈으로 재고, 몸으로 맞혀라.' },
      { speaker: 'muam', text: '대충 하면 티 난다. 지층은 거짓말을 안 해.' }
    ],
    final: [
      { speaker: 'arche', text: '조각이 모였다. 여기가 코어 아레나다.' },
      { speaker: 'arche', text: '규칙은 단순하다. 맞붙고, 이긴 쪽이 올라간다. 마지막에 서 있는 팀이 점화자다.' },
      { speaker: 'newdong', pose: 'cheer', text: '반작용 없는 작용은 없지. 전력으로 간다.' },
      { speaker: 'banaroong', pose: 'cheer', text: '누가 이겨도 박수 치기! …근데 내가 이길 거야~' }
    ]
  },

  stageClear: {
    s1: { speaker: 'banaroong', text: '관찰 일지 완성! 숲이 다시 숨을 쉬기 시작했어.' },
    s2: { speaker: 'molbing',   text: '반응 재개 확인. …섬은 안 돌아왔지만, 그건 넘어가자.' },
    s3: { speaker: 'newdong',   text: '마찰 복구. 인과 정상. 역시 법칙은 배신하지 않아.' },
    s4: { speaker: 'muam',      text: '…나쁘지 않군. 대지가 낮과 밤을 다시 구분한다.' }
  },

  finalReveal: [
    { speaker: 'arche', text: '점화자가 정해졌다.' },
    { speaker: 'arche', text: '하나 알려 주지. 코어를 다시 채운 건 우승팀의 조각만이 아니다.' },
    { speaker: 'arche', text: '너희가 서로 겨루고, 떠들고, 웃는 동안 — 네 세계 사이로 에너지가 다시 오갔다. 그게 코어의 연료였다.' }
  ],

  endings: {
    newdong: {
      title: '정확한 세계',
      lines: [
        { speaker: 'newdong', pose: 'cheer', text: '점화 완료. 오차 범위 내.' },
        { speaker: null, text: '뉴동이가 불을 붙인 코어는 한 치의 흔들림 없이 돌기 시작했다. 네 세계를 잇는 길에는 반듯한 좌표가 새겨졌다.' },
        { speaker: 'molbing', pose: 'think', text: '길이 너무 직선이야. 재미없게.' },
        { speaker: 'newdong', text: '가장 빠른 길이니까. …가끔은 돌아가도 좋다. 포물선도 아름다우니.' },
        { speaker: null, text: '이제 네 세계에서는 무엇이든 예측할 수 있다. 단, 다음 시험 점수만은 예외다.' }
      ]
    },
    molbing: {
      title: '뒤섞인 세계',
      lines: [
        { speaker: 'molbing', pose: 'happy', text: '점화. …아, 색이 예쁘네.' },
        { speaker: null, text: '몰빙이가 불을 붙인 코어는 무지갯빛으로 끓어올랐다. 네 세계의 경계가 녹아, 서로의 것이 조금씩 섞이기 시작했다.' },
        { speaker: 'muam', pose: 'surprised', text: '내 대지에 왜 거품이 나는 거지.' },
        { speaker: 'molbing', text: '새 화합물이야. 이름은 아직 없어. 같이 지을래?' },
        { speaker: null, text: '섞이기 전에는 아무도 몰랐다. 넷이 만나면 이런 색이 된다는 것을.' }
      ]
    },
    banaroong: {
      title: '자라나는 세계',
      lines: [
        { speaker: 'banaroong', pose: 'cheer', text: '점화~! 와, 따뜻해!' },
        { speaker: null, text: '바나룽이 불을 붙인 코어에서 새싹이 돋았다. 뿌리는 탑을 감고, 군도를 건너, 대지 깊이 내려갔다.' },
        { speaker: 'newdong', pose: 'surprised', text: '탑에 덩굴이… 구조 계산을 다시 해야겠군.' },
        { speaker: 'banaroong', text: '괜찮아, 같이 자라면 되지! 살아 있는 건 원래 조금씩 변하는 거야.' },
        { speaker: null, text: '네 세계는 하나의 생태계가 되었다. 누구 하나 빠지면 안 되는, 그런 생태계.' }
      ]
    },
    muam: {
      title: '단단한 세계',
      lines: [
        { speaker: 'muam', pose: 'think', text: '…붙였다. 됐지?' },
        { speaker: null, text: '무암이가 불을 붙인 코어는 느리게, 아주 느리게 돌기 시작했다. 대신 다시는 깨지지 않을 만큼 단단했다.' },
        { speaker: 'banaroong', pose: 'happy', text: '무암이 지금 웃었지? 방금 웃었어!' },
        { speaker: 'muam', text: '…풍화야. 얼굴이 좀 깎인 거다.' },
        { speaker: null, text: '46억 년도 기다릴 수 있는 세계가 되었다. 방학만 빼고.' }
      ]
    }
  }
};
