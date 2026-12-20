/* SCIENCE LEAGUE – 그림 교체 슬롯 (선생님이 그려 온 그림을 넣는 곳)
 *
 * ■ 쓰는 법 (세 단계)
 *   1) 그림 파일(캐릭터·코어는 배경이 투명한 PNG, 장면 배경은 JPG/PNG)을 아래 폴더에 넣는다. 폴더가 없으면 새로 만든다.
 *        캐릭터 포즈   → science-league/assets/characters/poses/
 *        코어(보석)    → science-league/assets/core/
 *        컷신 배경     → science-league/assets/story/
 *   2) 이 파일에서 해당하는 줄의 '' 안에 경로를 적는다.
 *        예)  happy: 'assets/characters/poses/newdong-happy.webp',
 *      그림을 빼고 싶으면 그 줄의 경로를 지우고 '' 만 남긴다.
 *   3) 저장하고 게임 창을 새로고침(F5)한다. 끝.
 *
 * ■ 비워 두면('') 기본 그림(코드로 그린 그림 · 원본 캐릭터)이 나온다. 파일 이름이 틀렸거나 그림을 못 읽어도 게임은 멈추지 않고
 *   기본 그림으로 돌아간다(개발자 도구 콘솔에 "그림 n개를 불러오지 못해 기본 그림을 씁니다" 한 줄이 남는다).
 * ■ 인터넷 주소(http://…)는 쓰지 않는다. 반드시 science-league 폴더 안의 파일 경로로 적는다.
 * ■ 기존 기본 그림(assets/characters/뉴동이·몰빙이·바나룽·무암이 원본 4장)은 지우거나 덮어쓰지 않는다.
 *
 * ■ 캐릭터 포즈 — 캐릭터마다 8장까지. 일부만 넣어도 된다(없는 포즈는 기본 자세 그림이 대신 움직인다).
 *   배경 투명, 발이 그림 맨 아래에 닿게. 포즈마다 그림 크기가 달라도 된다 — 단, 한 캐릭터의 포즈들은 "같은 배율"로 잘라야 한다
 *   (게임은 idle 그림이 칸에 맞는 배율을 구해 나머지 포즈를 같은 배율로, 발 밑 가운데를 기준으로 그린다).
 *     idle      기본 자세. 채우면 이 캐릭터는 어디서나 이 그림체로 나온다. 비우면('') 기본 그림(assets/characters/<이름>.webp — 새 그림체의 「결의」 자세)으로 돌아간다
 *     happy     정답 · 점수를 얻었을 때           sad    오답 · 감점
 *     think     문제를 읽는 동안(진행 캐릭터)      surprised  시간 종료 · 정답 공개 순간
 *     cheer     스테이지 클리어 · 우승             side   지도 위를 걸을 때(오른쪽을 보는 옆모습 — 왼쪽으로 갈 때는 자동으로 뒤집는다)
 *     back      엔딩에서 코어를 바라보는 뒷모습
 *     wave      손 흔들기 — 수업 마무리 「다음 시간에 만나요」 장면용으로 준비만 해 둔 그림(아직 게임에서 쓰지 않는다)
 *
 * ■ 코어(보석) — 배경 투명.
 *     intact  깨지기 전      cracked  금이 간 뒤      shattered  산산조각 난 모습(FINAL 아레나 위에 떠 있다)
 *     lit     다시 불이 붙은 모습
 *     shard   에너지 조각 아이콘(점수 옆 작은 보석 · 진행자 아르케 · 흩어지는 파편)
 *     rot     회전 프레임. 같은 크기로 조금씩 돌려 그린 그림을 순서대로 적으면 천천히 겹쳐 넘기며 도는 것처럼 보여 준다(2장 이상).
 *
 * ■ 장면 배경 — 가로 1920 × 세로 1080 (16:9), 인물 없이. 가장자리가 조금 잘리며 천천히 움직이므로 중요한 것은 가운데에.
 *   pro1~pro4 · restored · ending · title · final 칸에는 코어가 없는 그림을 넣는다(게임이 그 위에 코어 그림을 따로 띄운다). 같은 그림을 여러 칸에 적어도 된다.
 *     pro1  프롤로그 ① "네 세계 한가운데에는 코어가 있었다"                (대사 1번째)
 *     pro2  프롤로그 ② "네 세계의 에너지는 코어를 지나며 하나로 이어졌다"   (대사 2번째)
 *     pro3  프롤로그 ③ "서로에게 말을 걸지 않게 되었다 … 에너지는 오가지 않았다" (대사 3~4번째)
 *     pro4  프롤로그 ④ "코어가, 산산조각 났다"                              (대사 5번째)
 *     pro5  프롤로그 ⑤ 어둠 속, 마지막 파편 아르케                          (대사 6~9번째)
 *     pro6  프롤로그 ⑥ 네 캐릭터가 모여 탐험대 결성                         (대사 10~14번째)
 *     title    타이틀 · 탐험대 결성 화면
 *     final    FINAL 코어 아레나(대진표 · 맞대결)
 *     restored 우승 발표 · 엔딩 첫 대사(코어가 되살아난 모습)
 *     ending   엔딩 둘째 대사부터 · 최종 결과(코어에 불이 붙어 빛이 퍼지는 모습)
 *
 * ■ 영상(오프닝·엔딩) — MP4(H.264 + AAC), 가로 1920 × 세로 1080 권장. science-league/assets/video/ 폴더에 넣는다.
 *     opening  타이틀에서 [새 게임]을 누르면 프롤로그 앞에 재생          ending  우승 발표 뒤 [엔딩 보기]를 누르면 엔딩 대화 앞에 재생
 *   끝나면 저절로 다음 장면으로 넘어간다. 오른쪽 위 [건너뛰기] 또는 스페이스·엔터·Esc 로 건너뛸 수 있다.
 *   경로를 비우거나('') 파일이 없거나 재생할 수 없으면 영상 없이 그대로 진행한다. 영상을 아예 끄려면 관리 화면 → [게임 설정] → 「오프닝 · 엔딩 영상」.
 *
 * ■ 이 그림 파일들은 공개 저장소에 올리지 않는다(로컬에만 둔다). 그림이 없는 사본에서는 아래 경로를 읽지 못해 기본 그림으로 열린다.
 */
window.SL_ASSETS = {
  poses: {
    newdong: { // 뉴동이(물리)
      idle: 'assets/characters/poses/newdong-idle.webp', happy: 'assets/characters/poses/newdong-happy.webp',
      surprised: 'assets/characters/poses/newdong-surprised.webp', sad: 'assets/characters/poses/newdong-sad.webp',
      think: 'assets/characters/poses/newdong-think.webp', cheer: 'assets/characters/poses/newdong-cheer.webp',
      side: 'assets/characters/poses/newdong-side.webp', back: 'assets/characters/poses/newdong-back.webp',
      wave: 'assets/characters/poses/newdong-wave.png' // 손 흔들기: 「다음 시간에 만나요」 장면용(아직 쓰지 않음)
    },
    molbing: { // 몰빙이(화학)
      idle: 'assets/characters/poses/molbing-idle.webp', happy: 'assets/characters/poses/molbing-happy.webp',
      surprised: 'assets/characters/poses/molbing-surprised.webp', sad: 'assets/characters/poses/molbing-sad.webp',
      think: 'assets/characters/poses/molbing-think.webp', cheer: 'assets/characters/poses/molbing-cheer.webp',
      side: 'assets/characters/poses/molbing-side.webp', back: 'assets/characters/poses/molbing-back.webp',
      wave: 'assets/characters/poses/molbing-wave.png' // 손 흔들기: 「다음 시간에 만나요」 장면용(아직 쓰지 않음)
    },
    banaroong: { // 바나룽(생명과학)
      idle: 'assets/characters/poses/banaroong-idle.webp', happy: 'assets/characters/poses/banaroong-happy.webp',
      surprised: 'assets/characters/poses/banaroong-surprised.webp', sad: 'assets/characters/poses/banaroong-sad.webp',
      think: 'assets/characters/poses/banaroong-think.webp', cheer: 'assets/characters/poses/banaroong-cheer.webp',
      side: 'assets/characters/poses/banaroong-side.webp', back: 'assets/characters/poses/banaroong-back.webp',
      wave: 'assets/characters/poses/banaroong-wave.png' // 손 흔들기: 「다음 시간에 만나요」 장면용(아직 쓰지 않음)
    },
    muam: { // 무암이(지구과학)
      idle: 'assets/characters/poses/muam-idle.webp', happy: 'assets/characters/poses/muam-happy.webp',
      surprised: 'assets/characters/poses/muam-surprised.webp', sad: 'assets/characters/poses/muam-sad.webp',
      think: 'assets/characters/poses/muam-think.webp', cheer: 'assets/characters/poses/muam-cheer.webp',
      side: 'assets/characters/poses/muam-side.webp', back: 'assets/characters/poses/muam-back.webp',
      wave: 'assets/characters/poses/muam-wave.png' // 손 흔들기: 「다음 시간에 만나요」 장면용(아직 쓰지 않음)
    }
  },
  core: { // 선생님이 다시 그려 준 코어(고리·작은 보석 포함) · 분해도 · 분해도의 가운데 조각(아르케)
    intact: 'assets/core/core-intact.webp',
    cracked: 'assets/core/core-cracked.webp',
    shattered: 'assets/core/core-shattered.webp',
    shard: 'assets/core/core-shard.webp',
    lit: 'assets/core/core-lit.webp',
    rot: [] // 새 코어는 회전 프레임이 없다(옛 회전 그림: assets/core/core-rot1~4.png.old)
  },
  story: { // 코어가 없는 배경(nc-*) 위에 새 코어 그림을 따로 띄운다(js/scenes.js 의 keep: ['core'])
    pro1: 'assets/story/nc-pro1.jpg',     // 코어가 네 세계를 비추는 평화로운 전경
    pro2: 'assets/story/nc-pro1.jpg',     // (같은 그림을 다른 카메라로)
    pro3: 'assets/story/nc-dark.jpg',     // 다리가 끊기고 문이 닫혀 코어 빛이 약해짐
    pro4: 'assets/story/nc-shatter.jpg',  // 코어가 깨져 파편이 흩어지는 순간
    pro5: 'assets/story/arena.jpg',       // 코어가 사라진 어두운 경기장
    pro6: 'assets/story/arena.jpg',
    title: 'assets/story/arena.jpg',
    final: 'assets/story/arena.jpg',
    restored: 'assets/story/nc-restored.jpg', // 경기장 위에 코어가 되살아남(점화자 발표)
    ending: 'assets/story/nc-ending.jpg'      // 코어가 점화돼 빛이 하늘로 퍼짐
  },
  video: {
    opening: 'assets/video/opening.mp4',    // [새 게임] → 프롤로그 앞
    ending: 'assets/video/ending.mp4'       // [엔딩 보기] → 엔딩 대화 앞
  }
};
