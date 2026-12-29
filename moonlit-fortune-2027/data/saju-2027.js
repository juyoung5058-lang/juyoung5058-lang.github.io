/* =========================================================
   달빛아카이브 · 2027 — 2027 정미년(丁未年 · 붉은 양의 해) 생존 리포트
   · 출생 연도의 천간/지지 → 2027 정(丁·화) 미(未·토)와의 관계로 결정론적 계산
   · 같은 생년월일(+시간/성별) → 항상 같은 결과
   · compute() : 신년운세 / computeCompat() : 두 사람 2027 궁합
   ========================================================= */
window.MOONLIT_SAJU = (function () {
  const YEAR = 2027;

  const stems = [
    { ko: '갑', hanja: '甲', el: '목', yin: false }, { ko: '을', hanja: '乙', el: '목', yin: true },
    { ko: '병', hanja: '丙', el: '화', yin: false }, { ko: '정', hanja: '丁', el: '화', yin: true },
    { ko: '무', hanja: '戊', el: '토', yin: false }, { ko: '기', hanja: '己', el: '토', yin: true },
    { ko: '경', hanja: '庚', el: '금', yin: false }, { ko: '신', hanja: '辛', el: '금', yin: true },
    { ko: '임', hanja: '壬', el: '수', yin: false }, { ko: '계', hanja: '癸', el: '수', yin: true }
  ];
  const branches = [
    { ko: '자', hanja: '子', animal: '쥐', el: '수' }, { ko: '축', hanja: '丑', animal: '소', el: '토' },
    { ko: '인', hanja: '寅', animal: '호랑이', el: '목' }, { ko: '묘', hanja: '卯', animal: '토끼', el: '목' },
    { ko: '진', hanja: '辰', animal: '용', el: '토' }, { ko: '사', hanja: '巳', animal: '뱀', el: '화' },
    { ko: '오', hanja: '午', animal: '말', el: '화' }, { ko: '미', hanja: '未', animal: '양', el: '토' },
    { ko: '신', hanja: '申', animal: '원숭이', el: '금' }, { ko: '유', hanja: '酉', animal: '닭', el: '금' },
    { ko: '술', hanja: '戌', animal: '개', el: '토' }, { ko: '해', hanja: '亥', animal: '돼지', el: '수' }
  ];
  const TIME_LABELS = ['모름', '자시 (23:30–01:30)', '축시 (01:30–03:30)', '인시 (03:30–05:30)', '묘시 (05:30–07:30)', '진시 (07:30–09:30)', '사시 (09:30–11:30)', '오시 (11:30–13:30)', '미시 (13:30–15:30)', '신시 (15:30–17:30)', '유시 (17:30–19:30)', '술시 (19:30–21:30)', '해시 (21:30–23:30)'];
  const elNames = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };

  /* ---------- 2027 정미년과 내 출생 천간(오행)의 관계 ---------- */
  const stemRelations = {
    목: {
      code: '목생화', name: '불 지피는 타입', energy: '내 나무 기운으로 2027의 불을 지펴요',
      verdicts: ['상반기 번아웃 주의 · 하반기 이름값 하는 타입', '아이디어는 넘치는데 체력이 먼저 꺼지는 타입', '남들 눈에 띄지만 정작 내 통장은 얇은 타입'],
      warmVerdicts: ['바쁠수록 빛나는 한 해예요. 다만 나를 태우지 않는 선을 기억해 주세요.', '재능을 꺼내 보여 주기 좋은 해예요. 쉬는 것도 실력이에요.', '표현할수록 길이 열려요. 에너지 관리를 곁들여요.'],
      keywords: ['표현력', '재능 발휘', '바쁨 주의', '번아웃 경계', '재충전', '눈에 띄는 한 해'],
      d: { wallet: 0, mental: -7, noble: 5, urge: 6, hogu: 2 },
      monthBias: { 4: 6, 6: 4, 10: 5, 3: -4 }
    },
    화: {
      code: '화비화', name: '겹불 타입', energy: '2027의 불과 내 불이 겹쳐요',
      verdicts: ['템포는 최고인데 감정 기복이 일정표를 갈아엎는 타입', '하는 건 많은데 마무리가 늘 다음 달로 밀리는 타입', '열정으로 밀어붙이다 지갑도 같이 활활 타는 타입'],
      warmVerdicts: ['의욕이 넘치는 해예요. 속도를 조금만 낮추면 오래 갈 수 있어요.', '하고 싶은 일이 많은 한 해예요. 순서만 정하면 됩니다.', '열기가 좋아요. 식히는 시간을 꼭 곁들여요.'],
      keywords: ['열정', '경쟁', '과열 주의', '감정 조절', '추진력', '속도 조절'],
      d: { wallet: -4, mental: -4, noble: 4, urge: 8, hogu: 3 },
      monthBias: { 5: 5, 6: -2, 8: 4, 12: 3 }
    },
    토: {
      code: '화생토', name: '불이 데워 주는 타입', energy: '2027의 불이 내 흙을 따뜻하게 데워요',
      verdicts: ['주변에서 알아서 챙겨 주는 · 눈치 안 봐도 되는 타입', '상반기 조용히 쌓고 하반기 조용히 버는 타입', '큰 욕심은 없는데 왜 자꾸 여윳돈이 붙는 타입'],
      warmVerdicts: ['주변의 도움이 자연스럽게 들어오는 해예요. 받을 건 받으세요.', '차분히 쌓은 게 결실로 돌아오는 한 해예요.', '무리하지 않아도 흐름이 따라와요. 지금 리듬을 지켜요.'],
      keywords: ['후원', '안정', '결실', '귀인', '느긋함', '내 편'],
      d: { wallet: 8, mental: 6, noble: 10, urge: -4, hogu: -3 },
      monthBias: { 7: 5, 8: 4, 11: 4, 2: 3 }
    },
    금: {
      code: '화극금', name: '불에 달궈지는 타입', energy: '2027의 불이 내 쇠를 단련해요',
      verdicts: ['상반기 멘탈 갈리고 하반기 단단해지는 타입', '카드값과 이직 고민이 동시에 찾아오는 타입', '오늘까진 버티고 내일 또 버티는 타입'],
      warmVerdicts: ['압박이 있지만 그만큼 단단해지는 해예요. 한 번에 다 하지 않아도 돼요.', '지치는 순간이 와도 괜찮아요. 버틴 만큼 내 것이 됩니다.', '조금 빡센 한 해예요. 그래서 작은 성취가 더 크게 느껴져요.'],
      keywords: ['단련', '절제', '체력 주의', '지갑 잠금', '멘탈 관리', '내공'],
      d: { wallet: -9, mental: -10, noble: -5, urge: 10, hogu: 5 },
      monthBias: { 9: 4, 10: 3, 5: -4, 11: -3 }
    },
    수: {
      code: '수극화', name: '흐름을 쥐는 타입', energy: '내 물 기운이 2027의 불을 다스려요',
      verdicts: ['판은 내가 짜는데 정작 내가 제일 지치는 타입', '머리로는 다 알면서 결정만 못 하는 타입', '남의 일엔 쿨한데 내 일엔 예민한 타입'],
      warmVerdicts: ['주도권을 쥘 수 있는 해예요. 다만 남을 누르지 않게만 조심해요.', '균형을 잡을 줄 아는 당신이 빛나는 한 해예요.', '흐름을 읽는 눈이 있어요. 그 눈으로 내 일부터 챙겨요.'],
      keywords: ['주도권', '지혜', '균형', '결정 장애 주의', '쿨함', '관리'],
      d: { wallet: 3, mental: -2, noble: 2, urge: 3, hogu: 0 },
      monthBias: { 12: 4, 1: 3, 3: 3, 6: -3 }
    }
  };

  /* ---------- 2027 미(未·양)와 12띠의 관계 ---------- */
  const branchRelations = {
    미: { type: '같은 띠', label: '양띠 × 양띠 = 자기복제', score: 3, note: '2027이 내 띠랑 같은 해요. 욕심도 두 배, 고집도 두 배.' },
    해: { type: '삼합', label: '해묘미 삼합', score: 8, note: '돼지·토끼·양 삼합이에요. 사람과 기회가 알아서 모여요.' },
    묘: { type: '삼합', label: '해묘미 삼합', score: 8, note: '돼지·토끼·양 삼합이에요. 사람과 기회가 알아서 모여요.' },
    오: { type: '육합', label: '오미 육합', score: 6, note: '말과 양은 손을 맞잡는 육합이에요. 귀인이 옆에서 챙겨 줘요.' },
    축: { type: '충', label: '축미충', score: -9, note: '소와 양은 정면으로 부딪히는 충이에요. 변동·이동·말다툼이 잦아요.' },
    술: { type: '형·파', label: '미술형', score: -6, note: '개와 양은 틀어지는 형·파예요. 고집이 부딪히면 일이 꼬여요.' },
    자: { type: '해', label: '자미해', score: -5, note: '쥐와 양은 은근히 어긋나는 해예요. 오해·소문을 조심해요.' },
    인: { type: '무난', label: '평지풍파', score: 1, note: '크게 부딪힐 일은 없지만, 먼저 다가가야 좋은 쪽이에요.' },
    진: { type: '무난', label: '잔잔한 흐름', score: 0, note: '잔잔해요. 특별한 일 없이 흘러가는 대신 선택이 중요해요.' },
    사: { type: '무난', label: '지지의 불꽃', score: 0, note: '지지가 서로 불이에요. 열정은 솟는데 지치기 쉬워요.' },
    신: { type: '무난', label: '머리 굴리는 해', score: 0, note: '머리 굴릴 일이 많아요. 계산보다 직관이 맞아요.' },
    유: { type: '무난', label: '깔끔한 흐름', score: 0, note: '정리정돈이 잘 되는 해예요. 루틴을 지키면 이득이에요.' }
  };

  /* ---------- 2027 월별 흐름 ---------- */
  const months = [
    { m: 1, el: '수', hook: '새해 다짐이 3일천하로 끝나는 달' },
    { m: 2, el: '수', hook: '카드값 명세서 열어보는 달' },
    { m: 3, el: '목', hook: '괜히 새 프로젝트 벌이고 싶어지는 달' },
    { m: 4, el: '목', hook: '봄바람 타고 연락 오는 사람들' },
    { m: 5, el: '화', hook: '지출이 갑자기 가속 페달 밟는 달' },
    { m: 6, el: '화', hook: '체력 방전 경고등 켜지는 달' },
    { m: 7, el: '토', hook: '휴가철 지갑 구멍 조심' },
    { m: 8, el: '토', hook: '뜨거운 만큼 말조심해야 하는 달' },
    { m: 9, el: '금', hook: '수확 시즌, 첫 결실이 보이는 달' },
    { m: 10, el: '금', hook: '연말 계획이 몰아치는 달' },
    { m: 11, el: '수', hook: '블랙프라이데이 참기 시험' },
    { m: 12, el: '수', hook: '보너스와 카드값의 최후의 전쟁' }
  ];
  const elMonthScore = { 목: 4, 화: 1, 토: 4, 금: -5, 수: -4 };
  const monthBandText = {
    good: {
      blunt: ['물 들어오는 달. 기회·연락·돈 얘기가 오면 “생각해 볼게요” 금지, 바로 답장하세요.', '흐름 좋은 달. 미뤄 둔 제안·지원·연락 한 번씩은 시도해 볼 만해요.', '상승 구간. 카드값 걱정 덜고, 창고 정리하듯 사람·일 정리하면 이득.'],
      warm: ['흐름이 좋아요. 떠오른 기회에 한 번쯤 응답해 보세요.', '작은 실행이 결실로 이어지는 달이에요. 무리만 하지 않으면 충분해요.', '주변이 따뜻하게 반응해 줘요. 받을 것은 기분 좋게 받아요.']
    },
    caution: {
      blunt: ['지갑·입조심 달. “그냥 하나만” 소비와 “내가 맞다” 한마디가 참사 만듭니다.', '속도 낮추는 달. 큰 계약·큰 지출·감정적 통보는 여기서 하지 마세요.', '현타 오기 쉬운 달. 남 인스타 보지 말고 내 할 일만 하세요.'],
      warm: ['잠깐 속도를 줄여도 괜찮아요. 쓸데없는 고민을 덜어내면 내 편이 보여요.', '조용히 지나가는 달이에요. 무리하지 말고 체력을 먼저 챙겨요.', '결정을 미뤄도 괜찮은 달이에요. 대신 지갑은 가까이 둬요.']
    },
    mid: {
      blunt: ['평타 치는 달. 특별한 건 없는데 딴짓 하면 바로 티 나요.', '애매한 달. “좀 더 생각해 보자”는 말은 핑계가 되기 쉬워요.', '잔잔한 달. 남 따라 투자하지 말고 지출표만 관리해도 성공.'],
      warm: ['편안히 쉬어 가도 좋은 달이에요. 작은 루틴 하나면 충분해요.', '무난하게 흐르는 달이에요. 서두르지 않아도 돼요.', '조용한 달이에요. 내 리듬을 지키는 것이 가장 좋아요.']
    }
  };

  /* ---------- 지표 정의 ---------- */
  // kind: 'good' = 높을수록 좋음, 'risk' = 높을수록 위험
  const metrics = [
    { id: 'wallet', name: '지갑 방어력', kind: 'good', sub: '충동결제·호구 지출을 막아내는 힘' },
    { id: 'mental', name: '멘탈 체력', kind: 'good', sub: '현타·번아웃·새벽 감성 참는 힘' },
    { id: 'urge', name: '퇴사/이직 충동', kind: 'risk', sub: '사직서 쓰고 싶어지는 강도' },
    { id: 'hogu', name: '호구 경보', kind: 'risk', sub: '“나중에 갚을게”에 흔들리는 정도' },
    { id: 'noble', name: '귀인 확률', kind: 'good', sub: '나를 도와줄 사람이 등장할 확률' }
  ];

  const metricText = {
    wallet: {
      high: { blunt: '지갑 단속 잘 됩니다. ‘이거 하나만’ 참는 힘이 있어요.', warm: '쓸 것과 아낄 것을 잘 가려내는 한 해예요.' },
      mid: { blunt: '평균치예요. 배달·구독료 자동결제가 범인입니다.', warm: '무리하지 않는 소비면 충분히 괜찮아요.' },
      low: { blunt: '카드값 보고 멍때리는 달이 두 번쯤 옵니다. 한도부터 낮추세요.', warm: '지출을 조금만 들여다봐도 금방 안정돼요.' }
    },
    mental: {
      high: { blunt: '정신력 방탄. 새벽 감성에도 흔들림 없어요.', warm: '마음이 단단한 한 해예요. 흔들려도 금방 돌아와요.' },
      mid: { blunt: '평균 멘탈. 인스타만 30분 보면 흔들리는 정도예요.', warm: '평범하지만 괜찮은 멘탈이에요. 잘 쉬어 주면 충분해요.' },
      low: { blunt: '현타·번아웃 조심. 남 인스타 보고 우울해할 시간에 잠을 주무세요.', warm: '조금 예민해지는 해예요. 나를 몰아붙이지 않아도 돼요.' }
    },
    urge: {
      high: { blunt: '사직서 쓰고 싶은 날이 많아요. 준비 없이 던지면 다음 달이 더 무서워요.', warm: '바꾸고 싶은 마음이 커지는 해예요. 계획만 세워 두면 괜찮아요.' },
      mid: { blunt: '그럭저럭 다니는 정도. 연초·연말에 충동이 몰려와요.', warm: '하고 싶은 일을 고민해 보는 정도로 적당해요.' },
      low: { blunt: '이직 충동은 낮아요. 그냥 지금 자리에서 실력이나 쌓으세요.', warm: '지금 자리에서 차근차근 쌓기 좋은 한 해예요.' }
    },
    hogu: {
      high: { blunt: '호구 경보大发. “나중에 갚을게” 지인 대출, 오늘부터 단호히 거절하세요.', warm: '남의 부탁에 마음이 약해지기 쉬워요. 안 되는 건 안 된다고 해요.' },
      mid: { blunt: '중간 경보. 부탁 들어주기 전에 “나 돈 있어?” 한 번만 생각하세요.', warm: '베푸는 마음은 좋지만, 내 한도는 지켜 주세요.' },
      low: { blunt: '호구 경보 해제. 돈 얘기할 때 쿨한 편이라 안 잃어요.', warm: '관계에서 건강한 선을 그을 수 있는 한 해예요.' }
    },
    noble: {
      high: { blunt: '귀인 만날 확률 높음. 모임·소개·카톡 한 통 놓치지 마세요.', warm: '나를 알아봐 주는 사람이 곁에 와요. 좋은 인연을 귀하게 여겨요.' },
      mid: { blunt: '귀인은 있는데 네가 눈치를 못 챌 수 있어요. 남 말 잘 들어 보세요.', warm: '주변에서 작은 도움을 주는 사람이 있어요.' },
      low: { blunt: '귀인은 커녕 “나중에 연락할게” 하는 사람만 꼬여요. 혼자 준비하세요.', warm: '스스로를 믿는 시간이 필요한 해예요. 혼자서도 충분히 해낼 수 있어요.' }
    }
  };

  /* ---------- 끊어야 할 것 / 타이밍 ---------- */
  const cuts = {
    wallet: { label: '구독료·배달앱·‘한 번만 사자’ 자동결제', blunt: '안 쓰는 구독 세 개만 정리해도 커피값은 나옵니다.', warm: '작은 것부터 정리하면 마음도 가벼워져요.' },
    mental: { label: '새벽 2시 폰 스크롤 + 남 인스타 비교', blunt: '그 시간에 잔 게 진짜 이득. 남 프로필 볼 때마다 네 밤이 사라집니다.', warm: '잠자기 전 폰을 조금 멀리 두는 것만으로도 하루가 달라져요.' },
    urge: { label: '‘말만 하는’ 이직 준비 + 감정적 퇴사 통보', blunt: '사직서 쓰기 전에 이력서부터. 말만 하면 팀에서도 ‘나가는 사람’으로 찍혀요.', warm: '바꾸고 싶다면 준비부터 천천히 해요. 서두르지 않아도 돼요.' },
    hogu: { label: '‘나중에 갚을게’ 하는 지인 대출·보증', blunt: '돈 빌려주고 친구 잃는 세트, 올해는 건너뛰세요. 거절은 한 문장이면 됩니다.', warm: '친구를 아끼는 마음과 돈은 분리해도 괜찮아요.' },
    noble: { label: '모임·소개·연락을 “바빠서” 넘기는 습관', blunt: '귀인이 와도 닫힌 문 앞에서 돌아갑니다. 카톡 한 통만 보내세요.', warm: '누가 먼저 다가온다면 한 번쯤 문을 열어 줘요.' }
  };

  const colors = ['버밀리온 코랄', '소프트 코발트', '버터 옐로', '라벤더', '민트 그린', '크림 화이트', '포레스트 그린', '오트밀 베이지', '체리 레드', '스카이 블루'];
  const colorHex = { '버밀리온 코랄': '#E04631', '소프트 코발트': '#3456D1', '버터 옐로': '#F2C94C', '라벤더': '#B9A7F2', '민트 그린': '#7CC7A4', '크림 화이트': '#FAF8F3', '포레스트 그린': '#2E6B4F', '오트밀 베이지': '#E6D7B8', '체리 레드': '#C42C3B', '스카이 블루': '#9CCBF5' };
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 14, 17, 21, 22, 24, 27, 28, 31, 33, 36, 42, 48];
  const directions = ['동쪽', '서쪽', '남쪽', '북쪽', '남동쪽', '북동쪽', '남서쪽', '북서쪽'];
  const items = ['손에 들고 다니는 텀블러', '빨간 립/빨간 카드지갑', '새 노트 한 권', '카페 대신 만원 저축', '새 운동화', '향 좋은 핸드크림', '이어폰 충전 케이스', '작은 화분', '명함 넣는 카드집', '보조배터리', '부드러운 수건', '좋아하는 향초'];

  /* ---------- 유틸 ---------- */
  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return h >>> 0;
  }
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(n))); }
  function pick(arr, rnd) { return arr[Math.floor(rnd() * arr.length) % arr.length]; }

  function pillarOfYear(y) {
    const si = ((y - 4) % 10 + 10) % 10;
    const bi = ((y - 4) % 12 + 12) % 12;
    return { stem: stems[si], branch: branches[bi] };
  }
  function elRelation(a, b) {
    // a가 기준(2027). 반환: b가 a에게 어떤 관계인지
    const sheng = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
    const ke = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
    if (a === b) return 'same';
    if (sheng[b] === a) return 'generate'; // b가 a를 생함
    if (sheng[a] === b) return 'drain';    // a가 b를 생함
    if (ke[a] === b) return 'control';     // a가 b를 극함
    if (ke[b] === a) return 'resist';      // b가 a를 극함
    return 'neutral';
  }
  // 두 사람 사이 오행: +면 상생
  function pairElScore(ea, eb) {
    const sheng = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
    const ke = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
    if (ea === eb) return 3;
    if (sheng[ea] === eb || sheng[eb] === ea) return 9;
    if (ke[ea] === eb || ke[eb] === ea) return -9;
    return 1;
  }
  function pairBranch(a, b) {
    const key = [a, b].sort().join('');
    const good3 = ['해묘', '묘미', '미해'];
    const yukhap = ['오미', '자축', '인해', '묘술', '진유', '사신'];
    const chung = ['자오', '축미', '인신', '묘유', '진술', '사해'];
    const hyung = ['인사', '사신', '축술', '축미', '미술', '자묘', '묘진', '진진', '오오', '유유', '해해', '술술'];
    const hae = ['자미', '축오', '인사', '묘진', '신해', '유술'];
    const k = [a, b].sort().join('');
    if (good3.includes(k)) return { type: '삼합', score: 14, tag: '찰떡 삼합' };
    if (yukhap.includes(k)) return { type: '육합', score: 11, tag: '손발 척척 육합' };
    if (a === b) return { type: '같은 띠', score: 5, tag: '같은 띠 = 자기복제' };
    if (chung.includes(k)) return { type: '충', score: -15, tag: '정면 충돌' };
    if (hyung.includes(k)) return { type: '형', score: -9, tag: '살짝 틀어지는 형' };
    if (hae.includes(k)) return { type: '해', score: -6, tag: '은근히 어긋나는 해' };
    return { type: '무난', score: 2, tag: '평범한 케미' };
  }

  function normalizeInput(inp) {
    const y = parseInt(inp.y, 10), m = parseInt(inp.m, 10), d = parseInt(inp.d, 10);
    return {
      name: (inp.name || '').trim().slice(0, 12),
      y: y, m: m, d: d,
      calendar: inp.calendar === 'lunar' ? 'lunar' : 'solar',
      time: clamp(parseInt(inp.time, 10) || 0, 0, 12),
      gender: inp.gender === 'm' || inp.gender === 'f' ? inp.gender : ''
    };
  }
  function validate(inp) {
    const n = normalizeInput(inp);
    const errs = [];
    if (!n.y || n.y < 1930 || n.y > 2026) errs.push('출생 연도는 1930~2026년 사이로 골라 주세요.');
    if (!n.m || n.m < 1 || n.m > 12) errs.push('출생 월을 골라 주세요.');
    const maxD = new Date(n.y, n.m, 0).getDate() || 31;
    if (!n.d || n.d < 1 || n.d > maxD) errs.push('출생 일을 확인해 주세요.');
    return { n, errs };
  }

  /* =========================================================
     compute : 2027 신년운세
     ========================================================= */
  function compute(rawInput) {
    const n = normalizeInput(rawInput);
    const { stem, branch } = pillarOfYear(n.y);
    const st = stemRelations[stem.el];
    const br = branchRelations[branch.ko] || branchRelations.진;
    const seedKey = [n.y, n.m, n.d, n.time, n.gender, n.calendar].join('|');
    const seed = hashStr(seedKey);
    const rnd = makeRng(seed);
    const jit = (r) => (rnd() * 2 - 1) * r;

    const wallet = clamp(62 + st.d.wallet + br.score + jit(9), 22, 98);
    const mental = clamp(65 + st.d.mental + br.score * 0.65 + jit(10), 20, 98);
    const noble = clamp(56 + st.d.noble + br.score * 1.15 + jit(10), 15, 98);
    const urge = clamp(46 + st.d.urge - br.score * 0.75 + jit(11), 5, 96);
    const hogu = clamp(44 + st.d.hogu - br.score * 0.7 + jit(11), 5, 96);
    const scores = { wallet, mental, urge, hogu, noble };

    const survival = clamp(0.34 * wallet + 0.28 * mental + 0.2 * noble + 0.1 * (100 - urge) + 0.08 * (100 - hogu), 30, 97);

    // 총평
    const verdictIdx = seed % st.verdicts.length;
    const verdict = { blunt: st.verdicts[verdictIdx], warm: st.warmVerdicts[(verdictIdx + seed >> 3) % st.warmVerdicts.length] };

    // 키워드 3개 (중복 없이)
    const kwPool = st.keywords.slice();
    const keywords = [];
    for (let i = 0; i < 3 && kwPool.length; i++) {
      const r = Math.floor(rnd() * kwPool.length);
      keywords.push(kwPool.splice(r, 1)[0]);
    }

    // 지표별 등급
    const metricRows = metrics.map((mt) => {
      const sc = scores[mt.id];
      const goodScore = mt.kind === 'good' ? sc : 100 - sc; // 높을수록 좋은 기준
      const tier = goodScore >= 68 ? 'high' : goodScore >= 46 ? 'mid' : 'low';
      const t = metricText[mt.id][tier];
      return { id: mt.id, name: mt.name, kind: mt.kind, sub: mt.sub, score: sc, tier: tier, text: { blunt: t.blunt, warm: t.warm } };
    });

    // 월별 흐름
    const mScores = months.map((mo) => {
      const bias = (st.monthBias && st.monthBias[mo.m]) || 0;
      const base = 55 + (survival - 70) * 0.45 + elMonthScore[mo.el] + bias;
      return clamp(base + jit(13), 32, 97);
    });
    // 상위 3 / 하위 3 보정
    const order = mScores.map((s, i) => ({ i, s })).sort((a, b) => b.s - a.s);
    const goodSet = new Set(order.slice(0, 3).map(o => o.i));
    const cautionSet = new Set(order.slice(-3).map(o => o.i));
    const monthly = months.map((mo, i) => {
      const band = goodSet.has(i) ? 'good' : cautionSet.has(i) ? 'caution' : 'mid';
      const txt = monthBandText[band];
      const pickIdx = (seed + mo.m * 7) % txt.blunt.length;
      return {
        m: mo.m, el: mo.el, hook: mo.hook, score: mScores[i], band: band,
        text: { blunt: txt.blunt[pickIdx], warm: txt.warm[pickIdx] }
      };
    });
    const goodMonths = monthly.filter(x => x.band === 'good').map(x => x.m);
    const cautionMonths = monthly.filter(x => x.band === 'caution').map(x => x.m);

    // 끊어야 할 것 2개: 가장 위험한 지표 기준
    const riskRank = [
      { id: 'hogu', v: hogu }, { id: 'urge', v: urge }, { id: 'wallet', v: 100 - wallet },
      { id: 'mental', v: 100 - mental }, { id: 'noble', v: 100 - noble }
    ].sort((a, b) => b.v - a.v);
    const cutIds = [riskRank[0].id, riskRank[1].id];
    const cutList = cutIds.map(id => ({ id: id, label: cuts[id].label, text: { blunt: cuts[id].blunt, warm: cuts[id].warm } }));

    // 타이밍
    const gMonth = goodMonths[0] || 3;
    const gMonth2 = goodMonths[1] || 9;
    const timing = {
      blunt: `${gMonth}월 — 떠오르는 제안·연락·지원에 “생각해 볼게요” 하면 끝나요. 48시간 안에 답장. ${gMonth2}월엔 미뤄 둔 신청·지원 하나를 실제로 넣으세요.`,
      warm: `${gMonth}월에 찾아오는 작은 기회를 가볍게 잡아 보세요. ${gMonth2}월에는 미뤄 둔 일을 다시 꺼내 보면 좋아요.`
    };

    // 행운 아이템
    const lucky = {
      color: colors[Math.floor(rnd() * colors.length)],
      colorHex: '',
      number: numbers[Math.floor(rnd() * numbers.length)],
      direction: directions[Math.floor(rnd() * directions.length)],
      item: items[Math.floor(rnd() * items.length)]
    };
    lucky.colorHex = colorHex[lucky.color] || '#E04631';

    return {
      year: YEAR, name: n.name || '', input: n,
      pillar: { stem: stem, branch: branch, label: `${stem.ko}${branch.ko}년`, hanja: `${stem.hanja}${branch.hanja}`, animal: branch.animal },
      relation: { stemEl: stem.el, stemName: elNames[stem.el], code: st.code, name: st.name, energy: st.energy,
        branchType: br.type, branchLabel: br.label, branchNote: br.note, branchScore: br.score },
      scores: scores, survival: survival,
      verdict: verdict, keywords: keywords,
      metrics: metricRows,
      monthly: monthly, goodMonths: goodMonths, cautionMonths: cautionMonths,
      cuts: cutList, timing: timing, lucky: lucky
    };
  }

  /* =========================================================
     computeCompat : 두 사람의 2027 궁합
     A = 코드 주인(초대한 사람), B = 응답자
     ========================================================= */
  const compatTypes = [
    { min: 88, names: ['같이 있으면 카드값 폭발', '말 안 해도 텔레파시', '합이 기가 막힌 팀'], mood: 'best' },
    { min: 78, names: ['서로가 서로의 충전기', '같이 놀면 시간 가는 줄 모름', '넘사벽 찰떡 케미'], mood: 'best' },
    { min: 68, names: ['무난한 찰떡', '취향은 다른데 자꾸 보게 됨', '편한데 은근 중독됨'], mood: 'good' },
    { min: 57, names: ['서로 잔소리만 100번', '친한데 자꾸 투닥투닥', '좋다가도 한 대 때리고 싶은 사이'], mood: 'mid' },
    { min: 46, names: ['서로 지갑 조심', '불꽃 튀는 라이벌', '같이 있으면 현타 오는 사이'], mood: 'risky' },
    { min: 0, names: ['동업 금지 조합', '같이 사업하면 사이 끝', '거리 두고 만나는 게 서로 이로움'], mood: 'risky' }
  ];
  const compatText = {
    best: {
      blunt: ['둘이 있으면 텐션 두 배, 지출도 두 배. 같이 놀되 결제는 각자 카드로 하세요.', '말 안 해도 통하는 사이인데, 그거에 기대서 말을 생략하면 오해가 생깁니다.', '주변에 “둘 어디 갔냐” 소리 들을 조합. 뭐 하나 같이 해 보세요.'],
      warm: ['함께 있으면 마음이 편해지는 사이예요. 작은 것도 같이 나눠 보세요.', '서로의 좋은 면을 잘 끌어내 주는 조합이에요.', '같이 있으면 웃음이 생기는 사이예요. 그 마음을 오래 지켜요.']
    },
    good: {
      blunt: ['편한데 가끔 “왜 저래?” 하는 순간이 옵니다. 그때 조용히 폰 보세요.', '큰 싸움 없이 지나가지만, 한쪽이 참는 게 쌓이면 나중에 터져요.', '같이 밥 먹기 좋은 사이. 돈 문제만 미리 말로 정하세요.'],
      warm: ['편하게 기댈 수 있는 사이예요. 무리하지 않아도 오래갑니다.', '작은 배려가 서로에게 잘 통하는 조합이에요.', '부담 없이 오래갈 수 있는 사이예요. 감사한 마음을 잊지 마세요.']
    },
    mid: {
      blunt: ['투닥거리지만 남은 사이. “또 왜 그래” 나오는 순간이 이 관계의 하이라이트입니다.', '말 안 해도 서운한 건 상대가 모릅니다. 한 번은 말로 하세요.', '같이 있으면 잔소리 100번, 그래도 밥은 먹게 되는 사이.'],
      warm: ['조금 다르지만 그래서 서로를 알아 가는 사이예요. 서두르지 않아요.', '서운할 때가 있지만 잘 말하면 충분히 풀려요.', '천천히 맞춰 나가는 사이예요. 오늘 한 마디만 다정하게.'],
    },
    risky: {
      blunt: ['같이 있으면 기가 빨리고 지갑도 얇아집니다. 만나면 각자 돈 내고, 험담은 금지.', '둘이 동업하면 사이도 돈도 끝난다는 말이 딱 맞는 조합.', '좋을 때는 좋은데 싸우면 끝까지 가는 사이. 한 박자 쉬고 말하세요.'],
      warm: ['서로 다른 색을 가진 사이예요. 거리를 조금 두면 더 편안해질 수 있어요.', '많이 다르다는 건 서로에게 배울 점이 그만큼 있다는 뜻이에요.', '힘들 때도 있지만, 솔직하게 말하면 관계가 더 단단해져요.']
    }
  };

  function computeCompat(aRaw, bRaw) {
    const A = normalizeInput(aRaw), B = normalizeInput(bRaw);
    const pa = pillarOfYear(A.y), pb = pillarOfYear(B.y);
    const br = pairBranch(pa.branch.ko, pb.branch.ko);
    const elScore = pairElScore(pa.stem.el, pb.stem.el);
    const ra = stemRelations[pa.stem.el], rb = stemRelations[pb.stem.el];
    // 2027년과의 케미(두 사람 각자의 2027 친화력)
    const affinity = ((ra.d.noble + ra.d.wallet) + (rb.d.noble + rb.d.wallet)) / 2 * 0.45;
    const seedKey = 'compat|' + [A.y, A.m, A.d, B.y, B.m, B.d].sort().join('-');
    const seed = hashStr(seedKey);
    const rnd = makeRng(seed);
    const jitter = (rnd() * 2 - 1) * 6;

    const score = clamp(52 + br.score * 1.15 + elScore * 0.9 + affinity + jitter, 18, 98);
    const typeDef = compatTypes.find(c => score >= c.min);
    const nickIdx = seed % typeDef.names.length;
    const nickname = typeDef.names[nickIdx];
    const mood = typeDef.mood;
    const textIdx = (seed >> 4) % 3;
    const texts = { blunt: compatText[mood].blunt[textIdx], warm: compatText[mood].warm[textIdx] };

    // 2027 월별 흐름: 각자 월별 점수 평균 + 관계 바이어스
    const ca = compute(A), cb = compute(B);
    const monthScores = months.map((mo, i) => ({ m: mo.m, s: (ca.monthly[i].score + cb.monthly[i].score) / 2 + br.score * 0.5 + (rnd() * 2 - 1) * 5 }));
    const sorted = monthScores.slice().sort((x, y) => y.s - x.s);
    const goodM = sorted.slice(0, 3).sort((x, y) => x.m - y.m);
    const badM = sorted.slice(-3).sort((x, y) => x.m - y.m);
    const monthHooks = {}; months.forEach(mo => monthHooks[mo.m] = mo.hook);

    const goodMonths = goodM.map(x => ({ m: x.m, hook: monthHooks[x.m] }));
    const cautionMonths = badM.map(x => ({ m: x.m, hook: monthHooks[x.m] }));

    const yearTip = {
      blunt: `${goodM[0].m}월·${goodM[1].m}월에 같이 뭔가 해 보세요. ${badM[0].m}월·${badM[1].m}월엔 돈 얘기와 “너는 왜 그래”는 금지.`,
      warm: `${goodM[0].m}월과 ${goodM[1].m}월엔 함께하는 시간을 늘려 보세요. ${badM[0].m}월엔 서로 조금 여유를 줘요.`
    };
    const warning = {
      blunt: br.score < 0
        ? `두 분 띠가 ${br.tag}(${br.type}) — 부딪힐 일이 생겨도 “한 박자 쉬고 말하기”만 지키면 됩니다.`
        : `두 분 띠는 ${br.tag}(${br.type}). 좋을 때일수록 서로 당연하게 여기지 않기.`,
      warm: br.score < 0
        ? `띠 궁합은 ${br.tag}이지만, 말 한마디의 온도만 바꾸면 충분히 잘 지낼 수 있어요.`
        : `띠 궁합도 ${br.tag}이에요. 편안함에 기대되 고마움은 표현해요.`
    };

    return {
      a: { name: A.name || '나', input: A, pillar: { label: `${pa.stem.ko}${pa.branch.ko}년`, animal: pa.branch.animal, el: elNames[pa.stem.el], branch: pa.branch.ko } },
      b: { name: B.name || '친구', input: B, pillar: { label: `${pb.stem.ko}${pb.branch.ko}년`, animal: pb.branch.animal, el: elNames[pb.stem.el], branch: pb.branch.ko } },
      score: score,
      mood: mood,
      nickname: nickname,
      relation: { branch: br, elScore: elScore, code: `${pa.stem.el}×${pb.stem.el}` },
      texts: texts,
      goodMonths: goodMonths,
      cautionMonths: cautionMonths,
      yearTip: yearTip,
      warning: warning
    };
  }

  /* ---- 공유 코드 인코딩/디코딩 (URL ?compat=... , 서버 저장 0) ---- */
  function b64urlEncode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach(b => bin += String.fromCharCode(b));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(code) {
    try {
      let s = code.replace(/-/g, '+').replace(/_/g, '/');
      while (s.length % 4) s += '=';
      const bin = atob(s);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    } catch (e) { return null; }
  }
  function encodeCompatCode(person) {
    const p = normalizeInput(person);
    const payload = { v: 1, n: p.name || '', b: `${p.y}-${p.m}-${p.d}` };
    return b64urlEncode(JSON.stringify(payload));
  }
  function decodeCompatCode(code) {
    const json = b64urlDecode(code || '');
    if (!json) return null;
    try {
      const p = JSON.parse(json);
      if (!p || !p.b) return null;
      const parts = String(p.b).split('-').map(Number);
      if (parts.length !== 3 || parts.some(isNaN)) return null;
      if (parts[0] < 1930 || parts[0] > 2026) return null;
      return { name: String(p.n || '').slice(0, 12), y: parts[0], m: parts[1], d: parts[2] };
    } catch (e) { return null; }
  }

  return {
    YEAR, stems, branches, TIME_LABELS, elNames, stemRelations, branchRelations, months, metrics,
    colors, numbers, directions, items,
    pillarOfYear, compute, computeCompat, validate, normalizeInput,
    encodeCompatCode, decodeCompatCode, hashStr, makeRng
  };
})();
