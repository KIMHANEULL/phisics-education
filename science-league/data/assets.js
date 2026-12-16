/* SCIENCE LEAGUE – 그림 교체 슬롯 (선생님이 그려 온 그림을 넣는 곳)
 *
 * ■ 쓰는 법 (세 단계)
 *   1) 그림 파일(PNG 권장, 배경이 투명한 것)을 아래 폴더에 넣는다. 폴더가 없으면 새로 만든다.
 *        캐릭터 포즈   → science-league/assets/characters/poses/
 *        코어(보석)    → science-league/assets/core/
 *        컷신 배경     → science-league/assets/story/
 *   2) 이 파일에서 해당하는 줄의 '' 안에 경로를 적는다.
 *        예)  happy: 'assets/characters/poses/newdong-happy.png',
 *   3) 저장하고 게임 창을 새로고침(F5)한다. 끝.
 *
 * ■ 비워 두면('') 지금 화면 그대로 나온다. 파일 이름이 틀렸거나 그림을 못 읽어도 게임은 멈추지 않고
 *   기본 그림으로 돌아간다(개발자 도구 콘솔에 "그림을 불러오지 못해 기본 그림을 씁니다" 한 줄이 남는다).
 * ■ 인터넷 주소(http://…)는 쓰지 않는다. 반드시 science-league 폴더 안의 파일 경로로 적는다.
 * ■ 기존 기본 그림(assets/characters/뉴동이·몰빙이·바나룽·무암이 원본 4장)은 지우거나 덮어쓰지 않는다.
 *
 * ■ 캐릭터 포즈 — 캐릭터마다 7장까지. 일부만 넣어도 된다(없는 포즈는 기본 그림이 대신 움직인다).
 *   그림 크기는 기본 그림과 비슷한 세로 760px 안팎, 발이 그림 맨 아래에 닿게, 배경 투명.
 *     happy     정답 · 점수를 얻었을 때           sad    오답 · 감점
 *     think     문제를 읽는 동안(진행 캐릭터)      surprised  정답 공개 순간
 *     cheer     스테이지 클리어 · 우승             side   지도 위를 걸을 때(오른쪽을 보는 옆모습 — 왼쪽으로 갈 때는 자동으로 뒤집는다)
 *     back      엔딩에서 코어를 바라보는 뒷모습
 *
 * ■ 코어(보석) — 가로세로 비슷한 정사각형에 가깝게, 배경 투명.
 *     intact  깨지기 전      cracked  금이 간 뒤      lit  엔딩에서 다시 불이 붙은 모습
 *     shard   에너지 조각 아이콘(점수 옆 작은 보석. 작게 보이므로 단순한 모양이 좋다)
 *     rot     회전 프레임. 같은 크기로 조금씩 돌려 그린 그림을 순서대로 적으면 천천히 도는 것처럼 넘겨 보여 준다.
 *             예)  rot: ['assets/core/rot-1.png', 'assets/core/rot-2.png', 'assets/core/rot-3.png', 'assets/core/rot-4.png'],
 *
 * ■ 컷신 배경 — 가로 1920 × 세로 1080 (16:9). 가장자리가 조금 잘리며 천천히 움직이므로 중요한 것은 가운데에.
 *     pro1  프롤로그 ① 네 세계 한가운데의 코어             (대사 1번째)
 *     pro2  프롤로그 ② 네 세계의 에너지가 코어로 이어짐      (대사 2번째)
 *     pro3  프롤로그 ③ 서로 말을 걸지 않게 된 네 세계        (대사 3~4번째)
 *     pro4  프롤로그 ④ 코어가 산산조각 나는 순간             (대사 5번째)
 *     pro5  프롤로그 ⑤ 어둠 속, 마지막 파편 아르케           (대사 6~9번째)
 *     pro6  프롤로그 ⑥ 네 캐릭터가 모여 탐험대 결성          (대사 10~14번째)
 *     final   FINAL 코어 아레나(대진표·맞대결·우승 발표 배경)
 *     ending  엔딩 · 최종 결과(코어에 다시 불이 붙은 세계)
 */
window.SL_ASSETS = {
  poses: {
    newdong:   { happy: '', surprised: '', sad: '', think: '', cheer: '', side: '', back: '' },   // 뉴동이(물리)
    molbing:   { happy: '', surprised: '', sad: '', think: '', cheer: '', side: '', back: '' },   // 몰빙이(화학)
    banaroong: { happy: '', surprised: '', sad: '', think: '', cheer: '', side: '', back: '' },   // 바나룽(생명과학)
    muam:      { happy: '', surprised: '', sad: '', think: '', cheer: '', side: '', back: '' }    // 무암이(지구과학)
  },
  core: {
    intact: '',
    cracked: '',
    shard: '',
    lit: '',
    rot: []
  },
  story: {
    pro1: '',
    pro2: '',
    pro3: '',
    pro4: '',
    pro5: '',
    pro6: '',
    final: '',
    ending: ''
  }
};
