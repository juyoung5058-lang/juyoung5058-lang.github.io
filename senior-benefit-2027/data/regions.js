/* =========================================================
   거주 지역 16개 시·도 (2026년 7월 전남·광주 통합으로 16개 체제)
   - portal: 시·도 공식 누리집 (모두 2026-12-25 확인)
   - subwayUrl / subwayNote: 지하철 무임 카드 안내용
   ========================================================= */
window.SENIOR_REGIONS = [
  {
    id: "seoul",
    name: "서울특별시",
    short: "서울",
    portalLabel: "서울특별시청 누리집",
    portal: "https://www.seoul.go.kr",
    subwayUrl: "https://news.seoul.go.kr/traffic/archives/1791",
    subwayUrlLabel: "서울시 우대용 교통카드 안내",
    subwayNote:
      "서울은 만 65세 이상 지하철 무임이 확정돼 있어요. 70세로 올리는 방안은 논의 중일 뿐 아직 확정되지 않았어요. 우대용 교통카드는 동주민센터(단순무임카드), 신한은행(신용·체크카드), 모바일티머니 앱(모바일 어르신교통카드)에서 만들 수 있어요. 만 65세 생일 2개월 전부터 신청할 수 있어요."
  },
  {
    id: "busan",
    name: "부산광역시",
    short: "부산",
    portalLabel: "부산광역시청 누리집",
    portal: "https://www.busan.go.kr",
    subwayUrl: "https://www.busan.go.kr",
    subwayUrlLabel: "부산광역시청 누리집",
    subwayNote:
      "부산은 만 65세 이상 도시철도 무임이에요. 우대용 교통카드 발급처와 준비물은 관할 구청·동 행정복지센터 안내를 확인하세요."
  },
  {
    id: "daegu",
    name: "대구광역시",
    short: "대구",
    portalLabel: "대구광역시청 누리집",
    portal: "https://www.daegu.go.kr",
    subwayUrl: "https://www.daegu.go.kr",
    subwayUrlLabel: "대구광역시청 누리집",
    subwayNote:
      "대구는 조례에 따라 무임 나이가 단계적으로 바뀌고 있어요. 2027년에는 도시철도·대경선이 만 69세 이상, 시내버스가 만 71세 이상부터 무료예요. 다른 지역보다 기준이 높으니 꼭 확인하세요."
  },
  {
    id: "incheon",
    name: "인천광역시",
    short: "인천",
    portalLabel: "인천광역시청 누리집",
    portal: "https://www.incheon.go.kr",
    subwayUrl: "https://www.incheon.go.kr",
    subwayUrlLabel: "인천광역시청 누리집",
    subwayNote:
      "인천은 만 65세 이상 도시철도 무임이에요. 우대용 교통카드 발급은 관할 행정복지센터·시 안내를 확인하세요."
  },
  {
    id: "daejeon",
    name: "대전광역시",
    short: "대전",
    portalLabel: "대전광역시청 누리집",
    portal: "https://www.daejeon.go.kr",
    subwayUrl: "https://www.daejeon.go.kr",
    subwayUrlLabel: "대전광역시청 누리집",
    subwayNote: "대전은 만 65세 이상 도시철도 무임이에요. 우대용 교통카드는 가까운 행정복지센터에서 문의하세요."
  },
  {
    id: "ulsan",
    name: "울산광역시",
    short: "울산",
    portalLabel: "울산광역시청 누리집",
    portal: "https://www.ulsan.go.kr",
    subwayUrl: "https://www.ulsan.go.kr",
    subwayUrlLabel: "울산광역시청 누리집",
    subwayNote: "울산은 도시철도가 없어 지하철 무임 대상 지역이 아니에요. 시내버스·택시 할인 등 시 자체 사업을 확인하세요."
  },
  {
    id: "sejong",
    name: "세종특별자치시",
    short: "세종",
    portalLabel: "세종특별자치시청 누리집",
    portal: "https://www.sejong.go.kr",
    subwayUrl: "https://www.sejong.go.kr",
    subwayUrlLabel: "세종특별자치시청 누리집",
    subwayNote: "세종은 도시철도가 없어 지하철 무임 대상 지역이 아니에요. 시내버스 무료·할인 등 시 자체 사업을 확인하세요."
  },
  {
    id: "gyeonggi",
    name: "경기도",
    short: "경기",
    portalLabel: "경기도청 누리집",
    portal: "https://www.gg.go.kr",
    subwayUrl: "https://www.gg.go.kr",
    subwayUrlLabel: "경기도청 누리집",
    subwayNote:
      "경기도는 수도권 전철·도시철도 무임(만 65세 이상)이 적용돼요. 우대용 교통카드는 거주 시·군 안내를 확인하세요. 경기도형 어르신 교통비 지원은 시·군마다 달라요."
  },
  {
    id: "gangwon",
    name: "강원특별자치도",
    short: "강원",
    portalLabel: "강원특별자치도청 누리집",
    portal: "https://state.gwd.go.kr",
    subwayUrl: "https://state.gwd.go.kr",
    subwayUrlLabel: "강원특별자치도청 누리집",
    subwayNote: "강원은 도시철도가 없어 지하철 무임 대상 지역이 아니에요. 시·군의 시내버스 무료·할인 사업을 확인하세요."
  },
  {
    id: "chungbuk",
    name: "충청북도",
    short: "충북",
    portalLabel: "충청북도청 누리집",
    portal: "https://www.chungbuk.go.kr",
    subwayUrl: "https://www.chungbuk.go.kr",
    subwayUrlLabel: "충청북도청 누리집",
    subwayNote: "충북은 도시철도가 없어 지하철 무임 대상 지역이 아니에요. 시·군의 버스·목욕·틀니 지원 등 자체 사업을 확인하세요."
  },
  {
    id: "chungnam",
    name: "충청남도",
    short: "충남",
    portalLabel: "충청남도청 누리집",
    portal: "https://www.chungnam.go.kr",
    subwayUrl: "https://www.chungnam.go.kr",
    subwayUrlLabel: "충청남도청 누리집",
    subwayNote: "충남은 도시철도가 없어 지하철 무임 대상 지역이 아니에요. 시·군의 버스·어르신 지원 사업을 확인하세요."
  },
  {
    id: "jeonbuk",
    name: "전북특별자치도",
    short: "전북",
    portalLabel: "전북특별자치도청 누리집",
    portal: "https://www.jeonbuk.go.kr",
    subwayUrl: "https://www.jeonbuk.go.kr",
    subwayUrlLabel: "전북특별자치도청 누리집",
    subwayNote: "전북은 도시철도가 없어 지하철 무임 대상 지역이 아니에요. 시·군의 버스·어르신 지원 사업을 확인하세요."
  },
  {
    id: "jeonnamgwangju",
    name: "전남광주통합특별시",
    short: "전남·광주",
    portalLabel: "전남광주통합특별시 안내(전남도 누리집)",
    portal: "https://www.jeonnam.go.kr",
    subwayUrl: "https://www.jeonnam.go.kr",
    subwayUrlLabel: "전남광주통합특별시 안내",
    subwayNote:
      "광주는 만 65세 이상 도시철도 무임이에요. 2026년 7월 전남·광주가 전남광주통합특별시로 통합됐어요. 통합특별시 새 누리집은 jeonnam-gwangju.go.kr이며, 기존 전남·광주 누리집도 함께 운영되고 있어요."
  },
  {
    id: "gyeongbuk",
    name: "경상북도",
    short: "경북",
    portalLabel: "경상북도청 누리집",
    portal: "https://www.gb.go.kr",
    subwayUrl: "https://www.gb.go.kr",
    subwayUrlLabel: "경상북도청 누리집",
    subwayNote: "경북은 도시철도가 없어 지하철 무임 대상 지역이 아니에요. 시·군의 버스·어르신 지원 사업을 확인하세요."
  },
  {
    id: "gyeongnam",
    name: "경상남도",
    short: "경남",
    portalLabel: "경남복지랑 (경남통합복지플랫폼 노인복지)",
    portal: "https://welfare.gyeongnam.go.kr/index.gsnd?menuId=0000000013",
    subwayUrl: "https://welfare.gyeongnam.go.kr/index.gsnd?menuId=0000000013",
    subwayUrlLabel: "경남복지랑 노인복지 안내",
    subwayNote: "경남은 도시철도가 없어 지하철 무임 대상 지역이 아니에요(부산·김해 경전철 등은 해당 지자체 안내 확인). 시·군의 어르신 교통비 지원 사업을 확인하세요."
  },
  {
    id: "jeju",
    name: "제주특별자치도",
    short: "제주",
    portalLabel: "제주특별자치도청 누리집",
    portal: "https://www.jeju.go.kr",
    subwayUrl: "https://www.jeju.go.kr",
    subwayUrlLabel: "제주특별자치도청 누리집",
    subwayNote: "제주는 도시철도가 없어 지하철 무임 대상 지역이 아니에요. 제주의 버스·어르신 지원 사업을 확인하세요."
  }
];
