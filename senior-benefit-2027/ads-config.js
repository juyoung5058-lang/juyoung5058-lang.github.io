/* =========================================================
   수익화(광고) 설정 — 기본은 모두 OFF
   - 애드센스 승인 후 enabled: true, adsenseClient 입력
   - 카카오애드핏 등 다른 광고는 customScript 또는 placeholders로 연결
   - 제휴 추천은 affiliate.enabled: true 일 때만 표시
   ========================================================= */
window.ADS_CONFIG = {
  enabled: false, // true로 바꾸면 광고 스크립트를 불러옵니다
  showPlaceholders: false, // 개발 중 자리 확인용 회색 박스 (배포 시 false)

  provider: "adsense", // "adsense" | "custom"
  adsenseClient: "ca-pub-0000000000000000", // 승인 후 실제 발급 ID로 교체
  slots: {
    top: "0000000000", // 글 상단 배너
    mid: "0000000000", // 혜택 목록 사이
    bottom: "0000000000" // FAQ 아래
  },

  // 애드핏 등 맞춤 스크립트를 직접 넣을 때 사용 (HTML 문자열)
  customScript: "",

  // 제휴 추천 자리 (기본 OFF)
  affiliate: {
    enabled: false,
    title: "이런 것도 챙겨보세요",
    items: [
      // { name: "예: 파크골프 용품", text: "한 줄 설명", url: "https://...", badge: "제휴" }
    ]
  }
};
