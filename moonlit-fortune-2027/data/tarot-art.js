/* =========================================================
   달빛아카이브 · 2027 — 모던 에디토리얼 타로 카드 아트
   크림 · 차콜 · 버밀리온 코랄 · 소프트 코발트 (+버터/라벤더) 3~4색 절제
   ========================================================= */
window.MOONLIT_TAROT_ART = (function () {
  const INK = '#161618', CORAL = '#E04631', COBALT = '#3456D1', BUTTER = '#F2C94C', LAV = '#B9A7F2', CREAM = '#FFFDF8';

  function star(cx, cy, r, fill, rot) {
    const k = r * 0.26;
    const a = rot || 0;
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI / 4) * i + a;
      const rad = i % 2 === 0 ? r : k;
      pts.push((cx + Math.cos(ang) * rad).toFixed(1) + ',' + (cy + Math.sin(ang) * rad).toFixed(1));
    }
    return `<path d="M${pts.join('L')}Z" fill="${fill}"/>`;
  }
  function rays(cx, cy, r1, r2, n, stroke, w, a0) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 / n) * i + (a0 || 0);
      d += `M${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)}L${(cx + Math.cos(a) * r2).toFixed(1)} ${(cy + Math.sin(a) * r2).toFixed(1)}`;
    }
    return `<path d="${d}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
  }

  const S = (fill) => `fill="${fill}"`;
  const G = `fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;

  const arts = {
    0: // 바보 — 생각보다 먼저 질러버리는 날
      `<circle cx="140" cy="44" r="26" fill="${CORAL}"/>
       ${star(40, 48, 14, INK)}
       <path d="M0 210L64 210L84 160L0 150Z" fill="${INK}"/>
       <circle cx="100" cy="108" r="15" fill="${INK}"/>
       <path d="M100 124L92 168M92 168L72 200M92 168L112 200M100 136L132 120" stroke="${INK}" stroke-width="6" stroke-linecap="round" fill="none"/>
       <path d="M132 120L156 98" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
       <path d="M156 98C170 86 176 100 162 106" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    1: // 마법사 — 말만 하지 말고 하나는 보여 주세요
      `<path d="M46 112C46 78 92 78 92 112C92 146 138 146 138 112C138 78 92 78 92 112C92 146 46 146 46 112Z" fill="none" stroke="${CREAM}" stroke-width="7" stroke-linecap="round"/>
       <path d="M58 186H126" stroke="${BUTTER}" stroke-width="7" stroke-linecap="round"/>
       <path d="M62 172L118 84" stroke="${CREAM}" stroke-width="6" stroke-linecap="round"/>
       ${star(124, 74, 16, BUTTER)}
       <circle cx="148" cy="176" r="12" fill="${BUTTER}"/>`,
    2: // 여사제 — 직감이 잘 맞는 날, 근데 추측만 하지 마세요
      `<rect x="26" y="58" width="24" height="140" rx="12" fill="${CREAM}"/>
       <rect x="134" y="58" width="24" height="140" rx="12" fill="${CREAM}"/>
       <circle cx="92" cy="110" r="36" fill="${BUTTER}"/>
       <circle cx="104" cy="102" r="32" fill="${CORAL}"/>
       ${star(92, 176, 12, CREAM)}
       <path d="M80 196H104" stroke="${CREAM}" stroke-width="5" stroke-linecap="round"/>`,
    3: // 여황제 — 다 퍼주고 나서 “나만 없어” 하지 마세요
      `<circle cx="92" cy="116" r="50" fill="${BUTTER}"/>
       <circle cx="92" cy="116" r="26" fill="${CORAL}"/>
       ${star(62, 52, 12, BUTTER)}${star(92, 42, 16, CORAL)}${star(122, 52, 12, BUTTER)}
       <path d="M26 196C46 176 62 206 82 188M102 188C122 206 138 176 158 196" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    4: // 황제 — 기준은 세우되 사람은 풀어 주세요
      `<rect x="54" y="92" width="76" height="96" rx="10" fill="${CREAM}"/>
       <rect x="64" y="58" width="56" height="42" rx="8" fill="${CREAM}"/>
       <path d="M50 64C30 56 30 84 48 82M134 64C154 56 154 84 136 82" fill="none" stroke="${BUTTER}" stroke-width="6" stroke-linecap="round"/>
       <path d="M142 60V186" stroke="${BUTTER}" stroke-width="7" stroke-linecap="round"/>
       <circle cx="142" cy="52" r="12" fill="${BUTTER}"/>
       <path d="M70 118H114M70 138H100" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    5: // 교황 — 검색 30분보다 선배 전화 3분
      `<path d="M92 42V190" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
       <path d="M66 74H118M58 100H126M50 126H134" stroke="${CORAL}" stroke-width="8" stroke-linecap="round"/>
       <circle cx="140" cy="168" r="18" fill="none" stroke="${INK}" stroke-width="6"/>
       <path d="M140 168H172M152 180V196" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
       ${star(36, 52, 11, INK)}`,
    6: // 연인 — 카톡 밀당하면 지는 싸움
      `<circle cx="72" cy="122" r="40" fill="none" stroke="${CREAM}" stroke-width="6"/>
       <circle cx="112" cy="122" r="40" fill="none" stroke="${CREAM}" stroke-width="6"/>
       <path d="M40 66L144 178" stroke="${CORAL}" stroke-width="6" stroke-linecap="round"/>
       ${star(144, 66, 14, CORAL)}${star(38, 178, 10, BUTTER)}
       <path d="M144 178C158 168 162 190 150 194" stroke="${BUTTER}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    7: // 전차 — 방향 정하고 달려요
      `<circle cx="92" cy="146" r="44" fill="none" stroke="${CREAM}" stroke-width="7"/>
       <circle cx="92" cy="146" r="10" fill="${BUTTER}"/>
       <path d="M92 102V190M48 146H136M61 114L123 178M123 114L61 178" stroke="${CREAM}" stroke-width="5" stroke-linecap="round"/>
       <path d="M46 64C46 32 138 32 138 64" fill="none" stroke="${BUTTER}" stroke-width="8" stroke-linecap="round"/>
       ${star(46, 72, 10, BUTTER)}${star(138, 72, 10, BUTTER)}`,
    8: // 힘 — 참는 것과 무시당하는 것은 달라요
      `${rays(92, 124, 54, 78, 16, INK, 7)}
       <circle cx="92" cy="124" r="48" fill="${CORAL}"/>
       <circle cx="74" cy="114" r="8" fill="${INK}"/><circle cx="110" cy="114" r="8" fill="${INK}"/>
       <path d="M78 140C86 150 98 150 106 140" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
       <path d="M92 156V168M70 140L54 150M114 140L130 150" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
       <path d="M46 46C56 34 74 34 84 46C74 58 56 58 46 46ZM84 46C94 34 112 34 122 46C112 58 94 58 84 46Z" fill="none" stroke="${INK}" stroke-width="4"/>`,
    9: // 은둔자 — 혼자 고민 3시간, 물어보면 3초
      `<path d="M56 34L128 196" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
       <path d="M92 70L126 104L92 138L58 104Z" fill="${BUTTER}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
       <path d="M92 88V120" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
       ${rays(92, 104, 46, 62, 8, INK, 4, 0.39)}
       ${star(40, 70, 11, CORAL)}`,
    10: // 운명의 수레바퀴 — 바퀴가 돌 때 잡아야
      `<circle cx="92" cy="116" r="58" fill="${BUTTER}"/>
       <circle cx="92" cy="116" r="44" fill="none" stroke="${COBALT}" stroke-width="7"/>
       <circle cx="92" cy="116" r="12" fill="${COBALT}"/>
       <path d="M92 62V170M38 116H146M54 78L130 154M130 78L54 154" stroke="${COBALT}" stroke-width="5"/>
       ${star(32, 36, 13, CREAM)}${star(152, 36, 13, CREAM)}${star(32, 200, 11, CORAL)}${star(152, 200, 11, CORAL)}`,
    11: // 정의 — 뿌린 대로 거두는 해
      `<path d="M92 46V188M92 188H120M92 188H64" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
       <path d="M38 80H146" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
       <path d="M38 80L18 128H58Z" fill="${CORAL}"/><path d="M146 80L126 128H166Z" fill="${CORAL}"/>
       <path d="M38 80V96M146 80V96" stroke="${INK}" stroke-width="4"/>
       <circle cx="92" cy="46" r="10" fill="${BUTTER}" stroke="${INK}" stroke-width="4"/>
       ${star(150, 186, 12, INK)}`,
    12: // 매달린 사람 — 기다리면 언젠가…는 없어요
      `<path d="M36 48H148" stroke="${BUTTER}" stroke-width="8" stroke-linecap="round"/>
       <path d="M92 48V84" stroke="${INK}" stroke-width="6"/>
       <circle cx="92" cy="100" r="26" fill="none" stroke="${CORAL}" stroke-width="6"/>
       <circle cx="92" cy="140" r="16" fill="${CREAM}"/>
       <path d="M92 156V186M92 162L68 142M92 162L116 142" stroke="${CREAM}" stroke-width="7" stroke-linecap="round"/>
       ${star(44, 190, 11, BUTTER)}`,
    13: // 죽음 — 안 끝내고 붙들고 있으면 더 오래 아파요
      `<circle cx="82" cy="104" r="40" fill="${CREAM}"/>
       <rect x="68" y="132" width="28" height="22" rx="5" fill="${CREAM}"/>
       <circle cx="68" cy="104" r="9" fill="${COBALT}"/><circle cx="96" cy="104" r="9" fill="${COBALT}"/>
       <path d="M82 122V134M74 140V148M90 140V148" stroke="${COBALT}" stroke-width="4" stroke-linecap="round"/>
       <path d="M150 150C170 142 172 172 152 178C138 182 128 168 138 158C146 150 158 156 156 166" fill="none" stroke="${CORAL}" stroke-width="7" stroke-linecap="round"/>
       <path d="M132 34C156 44 168 58 172 74" fill="none" stroke="${BUTTER}" stroke-width="8" stroke-linecap="round"/>
       ${star(36, 50, 12, CREAM)}`,
    14: // 절제 — 일·술·쇼핑·연애 과속 금지
      `<path d="M40 96C40 128 78 128 78 96" fill="${BUTTER}" stroke="${INK}" stroke-width="5"/>
       <path d="M44 78H74" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
       <path d="M108 138C108 170 146 170 146 138" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>
       <path d="M112 120H142" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
       <path d="M74 90C86 70 114 150 112 132" fill="none" stroke="${CORAL}" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 12"/>
       <path d="M40 54C54 34 80 36 92 52C104 36 130 34 144 54" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
       ${star(92, 190, 12, CORAL)}`,
    15: // 악마 — 야식·충동결제·전연인 3대 함정
      `<path d="M58 70L44 34L76 56M126 70L140 34L108 56" fill="${INK}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
       <circle cx="92" cy="122" r="54" fill="${CORAL}"/>
       <path d="M92 80L112 146H64ZM70 104H114M66 138H118" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
       <path d="M40 190C52 176 68 202 80 188C92 176 108 202 120 188C132 176 148 202 160 188" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    16: // 탑 — 미루던 일 한 번에 터지는 타이밍
      `<path d="M104 22L76 70H100L72 112" fill="none" stroke="${BUTTER}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
       <rect x="70" y="92" width="48" height="110" rx="4" fill="${CREAM}"/>
       <path d="M94 92L84 124H100L88 158H104L92 196" fill="none" stroke="${CORAL}" stroke-width="7" stroke-linejoin="round"/>
       <path d="M64 92L92 72L120 92L92 84Z" fill="${BUTTER}"/>
       <path d="M150 150L160 164L174 152L164 140Z" fill="${CORAL}"/>
       ${star(36, 60, 12, CREAM)}${star(150, 70, 10, CREAM)}`,
    17: // 별 — 희망만 키우고 발은 안 뗀 거 아니죠
      `${star(92, 100, 54, BUTTER)}
       ${star(36, 54, 13, CREAM)}${star(150, 48, 16, CREAM)}${star(150, 150, 12, CREAM)}${star(34, 150, 10, CORAL)}
       <path d="M14 186C34 170 54 202 74 186C94 170 114 202 134 186C150 174 164 190 172 184" fill="none" stroke="${CREAM}" stroke-width="6" stroke-linecap="round"/>
       <path d="M14 208C34 192 54 224 74 208C94 192 114 224 134 208C150 196 164 212 172 206" fill="none" stroke="${CORAL}" stroke-width="5" stroke-linecap="round"/>`,
    18: // 달 — 밤새 추측 3시간, 물어보면 3초
      `<circle cx="92" cy="98" r="48" fill="${BUTTER}"/>
       <circle cx="110" cy="86" r="40" fill="${LAV}"/>
       <rect x="24" y="128" width="18" height="64" rx="3" fill="${CREAM}"/>
       <rect x="142" y="128" width="18" height="64" rx="3" fill="${CREAM}"/>
       <path d="M34 120L42 128L34 136L26 128Z" fill="${CORAL}"/><path d="M142 120L150 128L142 136L134 128Z" fill="${CORAL}"/>
       <path d="M50 190C66 176 78 204 92 190C106 176 118 204 134 190" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 10"/>
       ${star(148, 44, 12, CORAL)}${star(34, 44, 10, CREAM)}`,
    19: // 태양 — 고백은 타이밍, 어기적거리면 남이 가져감
      `${rays(92, 114, 58, 84, 12, BUTTER, 8, 0.26)}
       <circle cx="92" cy="114" r="46" fill="${BUTTER}"/>
       <circle cx="76" cy="106" r="7" fill="${INK}"/><circle cx="108" cy="106" r="7" fill="${INK}"/>
       <path d="M74 128C84 140 100 140 110 128" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
    20: // 심판 — 그만두지 말고 다시 도전하세요
      `<path d="M36 74C36 50 68 50 68 74M68 74C68 50 100 50 100 74" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
       <path d="M92 74L36 132H84Z" fill="${BUTTER}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
       <path d="M84 104L152 84V124L84 132Z" fill="${CORAL}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
       <path d="M128 82V188" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
       <path d="M108 188H148" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
       ${star(42, 168, 13, CORAL)}${star(158, 160, 10, INK)}`,
    21: // 세계 — 90% 해 놓고 마지막 10% 안 하면 미완성
      `<circle cx="92" cy="118" r="42" fill="${CREAM}"/>
       <path d="M50 118H134M92 76V160M62 92C84 104 100 104 122 92M62 144C84 132 100 132 122 144" fill="none" stroke="${COBALT}" stroke-width="4"/>
       <path d="M36 186C18 130 34 70 78 46M148 50C192 76 206 134 188 186" fill="none" stroke="${BUTTER}" stroke-width="8" stroke-linecap="round"/>
       <path d="M30 166C20 150 22 130 32 116M196 166C206 150 204 130 194 116" fill="none" stroke="${BUTTER}" stroke-width="7" stroke-linecap="round"/>
       ${star(26, 40, 12, CORAL)}${star(158, 40, 12, CORAL)}${star(26, 204, 10, CREAM)}${star(158, 204, 10, CREAM)}`
  };

  const bgs = {
    0: BUTTER, 1: COBALT, 2: CORAL, 3: LAV, 4: CORAL, 5: BUTTER, 6: COBALT, 7: CORAL,
    8: BUTTER, 9: LAV, 10: COBALT, 11: BUTTER, 12: CORAL, 13: COBALT, 14: LAV, 15: BUTTER,
    16: INK, 17: COBALT, 18: LAV, 19: CORAL, 20: BUTTER, 21: COBALT
  };

  return { INK, CORAL, COBALT, BUTTER, LAV, CREAM, star, rays, arts, bgs };
})();
