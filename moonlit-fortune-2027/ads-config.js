/* =========================================================
   달빛아카이브 · 2027 — 수익화(광고) 설정
   값만 채우면 사이트 어디에도 손대지 않고 바로 광고가 켜집니다.
   비어 있으면 광고 자리는 완전히 숨겨집니다(레이아웃 영향 0).
   ========================================================= */
window.ADS_CONFIG = {
  /* 1) Google AdSense — https://adsense.google.com > 사이트 > 광고 단위 ID */
  ADSENSE_CLIENT_ID: '',            // 예: 'ca-pub-1234567890123456'
  ADSENSE_SLOTS: {
    top: '',                        // 본문 상단 네이티브 배너 (반응형)
    mid: '',                        // 결과 확인 직후 추천 배너 (반응형)
    sticky: ''                      // 하단 고정 배너 (모바일 320×50 / 데스크톱 728×90)
  },

  /* 2) 카카오 애드핏 — https://adfit.kakao.com > 매체 > 광고단위 생성 */
  KAKAO_ADFIT_UNIT: '',             // 예: 'DAN-abcdefghijk'  (비워 두면 AdSense만 사용)
  KAKAO_ADFIT_SLOT: 'mid',          // 애드핏을 붙일 자리: 'top' | 'mid' | 'sticky'

  /* 3) 쿠팡 파트너스 — 추천 카드 '2027 행운 아이템 보기' 링크 */
  COUPANG_PARTNERS_URL: '',         // 예: 'https://link.coupang.com/a/abcdef'
  COUPANG_CARD_TITLE: '2027 행운 아이템, 진짜 있나 보기',
  COUPANG_CARD_DESC: '행운 아이템은 쇼핑이 아니라 의지력이라는 점, 참고하세요.',
  COUPANG_DISCLOSURE: '파트너스 활동의 일환으로 일정액의 수수료를 제공받을 수 있습니다.',

  /* 4) 광고 자리 표시(개발/시안 확인용). 배포 시 false 권장 */
  SHOW_AD_PLACEHOLDERS: false
};
