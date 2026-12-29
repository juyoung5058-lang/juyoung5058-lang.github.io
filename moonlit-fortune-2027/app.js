/* =========================================================
   달빛아카이브 · 2027 — 메인 앱 (순수 클라이언트 사이드)
   탭 · 타로 처방전 · 2027 생존 리포트 · 궁합 영수증 · 오늘의 처방
   톤 전환(팩폭/위로) · PNG 결과 카드(캔버스) · 광고 슬롯 · 모달
   ========================================================= */
(function () {
  'use strict';

  const CFG = window.MOONLIT_CONFIG || {};
  const ADS = window.ADS_CONFIG || {};
  const TAROT = window.MOONLIT_TAROT;
  const ART = window.MOONLIT_TAROT_ART;
  const PUNCH = window.MOONLIT_TAROT_PUNCH || {};
  const ZOD = window.MOONLIT_ZODIAC;
  const SAJU = window.MOONLIT_SAJU;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad2 = (n) => String(n).padStart(2, '0');
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  const state = {
    tab: 'tarot',
    tone: (function () {
      try { const t = localStorage.getItem('moonlit-tone'); if (t === 'warm' || t === 'blunt') return t; } catch (e) {}
      return CFG.toneDefault === 'warm' ? 'warm' : 'blunt';
    })(),
    tarot: { mode: 'one', theme: 'general', phase: 'idle', deck: [], picks: [], shuffling: false },
    saju: null, sajuSelMonth: null,
    compat: { inviter: null, receiver: null, result: null },
    daily: { type: 'animals', sel: null, dateKey: '' },
    modalCard: { spec: null, imgUrl: '' }
  };

  /** 팩폭/위로 톤 선택 */
  function toneText(obj) {
    if (!obj) return '';
    return state.tone === 'blunt' ? (obj.blunt != null ? obj.blunt : obj.warm) : (obj.warm != null ? obj.warm : obj.blunt);
  }
  function toneLabel() { return state.tone === 'blunt' ? '팩폭 ver.' : '위로 ver.'; }
  function todayLabel() { const d = new Date(); return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`; }
  function dateKeyOf(d) { d = d || new Date(); return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`; }
  function dateKo(d) { d = d || new Date(); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`; }

  /* =========================================================
     토스트 · 복사 · 공유
     ========================================================= */
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('is-show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('is-show'), 2400);
  }
  function copyText(text, okMsg) {
    const done = () => toast(okMsg || '클립보드에 복사했어요');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta); cb();
  }
  async function shareURL(title, text, url) {
    try {
      if (navigator.share) { await navigator.share({ title: title, text: text, url: url }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    copyText(url, '공유 링크를 복사했어요');
  }

  /* =========================================================
     타로 카드 SVG (에디토리얼 미니멀)
     ========================================================= */
  function cardSVG(card, opts) {
    opts = opts || {};
    const bg = ART.bgs[card.id];
    const nm = card.ko.length > 5 ? 21 : card.ko.length > 4 ? 24 : 27;
    return `<svg viewBox="0 0 240 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(card.ko)} 타로 카드${opts.rev ? ' 역방향' : ''}">
      <rect x="0" y="0" width="240" height="384" rx="16" fill="#FFFDF8"/>
      <rect x="4.5" y="4.5" width="231" height="375" rx="13" fill="none" stroke="#161618" stroke-width="2.5"/>
      <text x="20" y="37" font-family="Gowun Batang, Noto Serif KR, serif" font-weight="700" font-size="19" fill="#161618">${esc(card.roman)}</text>
      <text x="220" y="35" text-anchor="end" font-family="Noto Sans KR, sans-serif" font-weight="700" font-size="9" letter-spacing="1.4" fill="#63636B">NO.${esc(card.roman)} · ${esc(card.element)}</text>
      <rect x="16" y="48" width="208" height="254" rx="10" fill="${bg}"/>
      <svg x="24" y="56" width="192" height="238" viewBox="0 0 184 230">${ART.arts[card.id] || ''}</svg>
      <text x="120" y="334" text-anchor="middle" font-family="Gowun Batang, Noto Serif KR, serif" font-weight="700" font-size="${nm}" fill="#161618">${esc(card.ko)}</text>
      <text x="120" y="357" text-anchor="middle" font-family="Noto Sans KR, sans-serif" font-weight="500" font-size="9" letter-spacing="1.6" fill="#63636B">${esc(card.en.toUpperCase())}</text>
    </svg>`;
  }

  function cardBackSVG() {
    let deco = '';
    const cols = ['#FFFDF8', '#F2C94C', '#3456D1', '#FFFDF8'];
    let k = 0;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 4; c++) {
        const x = 32 + c * 58 + (r % 2 ? 29 : 0);
        const y = 40 + r * 52;
        if (x > 214) continue;
        const rad = (k % 3) + 4;
        deco += ART.star(x, y, rad, cols[k % cols.length], 0.4 * (k % 2));
        k++;
      }
    }
    return `<svg viewBox="0 0 240 384" xmlns="http://www.w3.org/2000/svg" class="tc-svg" aria-hidden="true">
      <rect x="0" y="0" width="240" height="384" rx="16" fill="#E04631"/>
      <rect x="6" y="6" width="228" height="372" rx="12" fill="none" stroke="#FFFDF8" stroke-width="2"/>
      ${deco}
      <circle cx="120" cy="192" r="66" fill="#FFFDF8"/>
      <circle cx="120" cy="192" r="56" fill="none" stroke="#161618" stroke-width="2.5"/>
      ${ART.star(120, 150, 11, '#E04631')}
      <text x="120" y="196" text-anchor="middle" font-family="Gowun Batang, Noto Serif KR, serif" font-weight="700" font-size="30" fill="#161618">달빛</text>
      <text x="120" y="222" text-anchor="middle" font-family="Noto Sans KR, sans-serif" font-weight="700" font-size="12" letter-spacing="3" fill="#E04631">2027</text>
    </svg>`;
  }

  function renderHeroArt() {
    const host = $('#heroArt'); if (!host) return;
    const cards = [18, 17, 19].map((id) => TAROT.cards[id]);
    host.innerHTML = cards.map((c, i) => `<div class="hero-card hc${i + 1}">${cardSVG(c)}</div>`).join('') +
      `<span class="hero-sticker hs1">팩폭 ver.</span><span class="hero-sticker hs2">위로 ver.</span><span class="hero-sticker hs3">무료 · 로그인 X</span>`;
  }

  /* =========================================================
     탭 · 라우팅
     ========================================================= */
  function switchTab(tab, opts) {
    opts = opts || {};
    const valid = ['tarot', 'saju', 'compat', 'daily'];
    if (!valid.includes(tab)) tab = 'tarot';
    state.tab = tab;
    $$('.tab').forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    $$('.panel').forEach((p) => { const on = p.dataset.panel === tab; p.classList.toggle('is-active', on); if (on) p.removeAttribute('hidden'); else p.setAttribute('hidden', ''); });
    if (opts.scroll !== false) {
      const y = $('.tabs-wrap').getBoundingClientRect().top + window.scrollY - 66;
      window.scrollTo({ top: Math.max(0, y), behavior: opts.instant ? 'auto' : 'smooth' });
    }
    if (opts.silent) return;
    try {
      const url = new URL(location.href);
      if (!url.searchParams.get('compat')) { url.hash = tab; history.replaceState(null, '', url.toString()); }
    } catch (e) {}
  }

  /* =========================================================
     톤 전환
     ========================================================= */
  function toneSwitchHTML() {
    return `<div class="tone-switch" role="group" aria-label="톤 전환">
      <button type="button" class="tone-btn ${state.tone === 'warm' ? 'is-active' : ''}" data-tone="warm" aria-pressed="${state.tone === 'warm'}">위로 ver.</button>
      <button type="button" class="tone-btn ${state.tone === 'blunt' ? 'is-active' : ''}" data-tone="blunt" aria-pressed="${state.tone === 'blunt'}">팩폭 ver.</button>
    </div>`;
  }
  function setTone(t) {
    if (t !== 'warm' && t !== 'blunt') return;
    if (state.tone === t) return;
    state.tone = t;
    try { localStorage.setItem('moonlit-tone', t); } catch (e) {}
    refreshTone();
    toast(t === 'blunt' ? '팩폭 ver.로 전환했어요. 마음 단단히 먹으세요.' : '위로 ver.로 전환했어요. 다독다독.');
  }
  function refreshTone() {
    $$('.tone-switch .tone-btn').forEach((b) => { const on = b.dataset.tone === state.tone; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('#dailyToneToggle .mini-seg-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.tone === state.tone));
    if (state.tarot.phase === 'result') renderTarotStage(false);
    if (state.saju) renderSajuResult();
    if (state.compat.result) renderCompatResult();
    renderDailyGrid(); renderDailyDetail();
    if (state.modalCard.spec && !$('#cardModal').hidden) regenerateModalCard();
  }

  /* =========================================================
     광고 (ads-config.js)
     ========================================================= */
  function initAds() {
    const slots = $$('.ad-slot');
    const client = (ADS.ADSENSE_CLIENT_ID || '').trim();
    const adfit = (ADS.KAKAO_ADFIT_UNIT || '').trim();
    const slotIds = ADS.ADSENSE_SLOTS || {};
    let adsenseLoaded = false;
    slots.forEach((slot) => {
      const key = slot.dataset.ad;
      const sid = (slotIds[key] || '').trim();
      if (client && sid) {
        slot.innerHTML = `<ins class="adsbygoogle" style="display:block;width:100%;max-width:${key === 'sticky' ? '728px' : '970px'}" data-ad-client="${esc(client)}" data-ad-slot="${esc(sid)}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
        slot.removeAttribute('hidden');
        if (!adsenseLoaded) {
          adsenseLoaded = true;
          const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous';
          s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client);
          document.head.appendChild(s);
        }
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
        if (key === 'sticky') document.body.classList.add('has-sticky-ad');
      } else if (adfit && (ADS.KAKAO_ADFIT_SLOT || 'mid') === key) {
        slot.innerHTML = `<ins class="kakao_ad_area" style="display:none;" data-ad-unit="${esc(adfit)}" data-ad-width="320" data-ad-height="100"></ins>`;
        slot.removeAttribute('hidden');
        if (!document.querySelector('script[data-adfit]')) {
          const s = document.createElement('script'); s.async = true; s.setAttribute('data-adfit', '1'); s.src = '//t1.daumcdn.net/kas/static/ba.min.js';
          document.head.appendChild(s);
        }
        if (key === 'sticky') document.body.classList.add('has-sticky-ad');
      } else if (ADS.SHOW_AD_PLACEHOLDERS) {
        slot.classList.add('is-placeholder');
        slot.textContent = 'AD · 광고 자리 (' + key + ') — ads-config.js에서 켜기';
        slot.removeAttribute('hidden');
        if (key === 'sticky') document.body.classList.add('has-sticky-ad');
      }
    });
    // 쿠팡 파트너스 추천 카드
    const cc = $('#coupangCard');
    if (cc && (ADS.COUPANG_PARTNERS_URL || '').trim()) {
      cc.innerHTML = `<div><h3>${esc(ADS.COUPANG_CARD_TITLE || '2027 행운 아이템 보기')}</h3><p>${esc(ADS.COUPANG_CARD_DESC || '')}</p><small>${esc(ADS.COUPANG_DISCLOSURE || '')}</small></div><a class="btn btn-ghost btn-sm" href="${esc(ADS.COUPANG_PARTNERS_URL)}" target="_blank" rel="sponsored noopener">아이템 구경하기 →</a>`;
      cc.removeAttribute('hidden');
    }
  }

  /* =========================================================
     1) 타로 처방전
     ========================================================= */
  function tarotNeed() { return state.tarot.mode === 'three' ? 3 : 1; }
  function themeById(id) { return TAROT.themes.find((t) => t.id === id) || TAROT.themes[0]; }
  function pickView(p) {
    const card = TAROT.cards[p.id];
    const o = p.rev ? card.reversed : card.upright;
    const b = o.blunt || {};
    const t = state.tone === 'blunt' ? {
      summary: b.summary || o.summary, love: b.love || o.love, wealth: b.wealth || o.wealth, career: b.career || o.career, relation: b.relation || o.relation, action: b.action || o.action
    } : { summary: o.summary, love: o.love, wealth: o.wealth, career: o.career, relation: o.relation, action: o.action };
    return { card, o, k: o.keywords, text: t, punch: PUNCH[p.id + (p.rev ? 'r' : 'u')] || o.keywords[0] };
  }
  function shuffleDeck() {
    const arr = TAROT.cards.map((c) => c.id);
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }

  function renderTarotStage(animateFlip) {
    const host = $('#tarotStage'); if (!host) return;
    const t = state.tarot;
    if (t.phase === 'idle') {
      host.innerHTML = `<div class="stage-idle">
        <div class="deck-stack"><div class="tc">${cardBackSVG()}</div><div class="tc">${cardBackSVG()}</div><div class="tc">${cardBackSVG()}</div></div>
        <h3>${t.mode === 'three' ? '과거·현재·미래, 카드 세 장을 뽑아볼까요?' : '오늘 하루, 카드 한 장 뽑아볼까요?'}</h3>
        <p>${t.mode === 'three' ? '세 장을 차례로 고르면 과거·현재·미래 순서로 처방전이 나와요.' : '마음이 가는 카드 한 장이면 충분해요. 결과는 바로 나와요.'} <b>${esc(themeById(t.theme).label)}</b> 테마로 볼게요.</p>
        <button type="button" class="btn btn-primary btn-lg" id="tarotShuffleBtn">카드 섞고 시작하기 <span aria-hidden="true">→</span></button>
        <span class="stage-note">22장 메이저 아르카나 · 정/역방향 · 무료</span>
      </div>`;
      return;
    }
    if (t.phase === 'shuffling') {
      host.innerHTML = `<div class="stage-idle">
        <div class="deck-stack is-shuffling"><div class="tc">${cardBackSVG()}</div><div class="tc">${cardBackSVG()}</div><div class="tc">${cardBackSVG()}</div></div>
        <h3>카드를 섞는 중…</h3><p>잠깐만요, 질문을 마음속에 한 번 더 새겨 보세요.</p>
      </div>`;
      return;
    }
    if (t.phase === 'pick') {
      const count = t.mode === 'three' ? 9 : 7;
      const off = (count - 1) / 2;
      let fan = '';
      for (let i = 0; i < count; i++) fan += `<button type="button" class="fan-card" data-idx="${i}" style="--o:${i - off}" aria-label="카드 ${i + 1} 선택">${cardBackSVG()}</button>`;
      host.innerHTML = `<div class="fan-wrap">
        <p class="fan-title">${t.mode === 'three' ? '카드 세 장을 골라 주세요' : '카드 한 장을 골라 주세요'}</p>
        <p class="fan-sub">직관을 따라, 끌리는 카드부터 차례로. (${esc(themeById(t.theme).label)})</p>
        <p class="fan-counter">선택 <b id="fanCount">0</b> / ${tarotNeed()}${t.mode === 'three' ? ' <span style="color:var(--muted);font-weight:500">과거 → 현재 → 미래</span>' : ''}</p>
        <div class="fan" id="tarotFan">${fan}</div>
        <div class="fan-actions"><button type="button" class="btn btn-ghost btn-sm" id="tarotReshuffle">다시 섞기</button></div>
      </div>`;
      return;
    }
    // result
    const picks = t.picks;
    const labels = t.mode === 'three' ? ['과거', '현재', '미래'] : ['오늘의 카드'];
    let cardsHTML = '';
    picks.forEach((p, i) => {
      const v = pickView(p);
      cardsHTML += `<div class="tr-slot ${t.mode === 'one' ? 'one' : ''}">
        <span class="slot-label">${t.mode === 'three' ? '<b>' + labels[i] + '</b>' : '오늘의 카드'}</span>
        <div class="flip ${p.rev ? 'is-rev' : ''} ${animateFlip ? '' : 'is-flipped'}" data-flip="${i}">
          <div class="flip-inner">
            <div class="flip-face flip-backface">${cardBackSVG()}</div>
            <div class="flip-face flip-front">${cardSVG(v.card, { rev: p.rev })}</div>
          </div>
        </div>
        <div class="tr-name">${esc(v.card.ko)}</div>
        <div class="tr-meta"><span class="orient-tag ${p.rev ? 'orient-rev' : 'orient-up'}">${p.rev ? '역방향 ↓' : '정방향 ↑'}</span> <span class="tr-en">${esc(v.card.en)}</span></div>
      </div>`;
    });
    const field = themeById(t.theme).field;
    let interpHTML = '';
    picks.forEach((p, i) => {
      const v = pickView(p);
      interpHTML += `<div class="tr-block">
        <div class="tr-block-head"><span class="tr-block-no">${t.mode === 'three' ? labels[i].toUpperCase() + ' · ' : ''}${esc(v.card.roman)}</span><span class="tr-block-name">${esc(v.card.ko)}</span><span class="orient-tag ${p.rev ? 'orient-rev' : 'orient-up'}">${p.rev ? '역방향' : '정방향'}</span></div>
        <p class="tr-punch">${esc(v.punch)}</p>
        <p class="tr-theme">${esc(v.text[field])}</p>
        <div class="tr-keys">${v.k.map((k) => `<span class="tr-key">#${esc(k)}</span>`).join('')}</div>
        <div class="tr-tip"><span class="tr-tip-ico">✦</span><div><strong>오늘의 현실 행동 팁</strong><p>${esc(v.text.action)}</p></div></div>
      </div>`;
    });
    host.innerHTML = `<div class="tarot-result">
      <div class="tone-bar">
        <span class="result-label">TAROT PRESCRIPTION · <b>${t.mode === 'three' ? '3카드 스프레드 (과거·현재·미래)' : '오늘의 원카드'}</b> · ${esc(themeById(t.theme).label)}</span>
        ${toneSwitchHTML()}
      </div>
      <div class="tr-cards">${cardsHTML}</div>
      <div class="tr-interp">${interpHTML}</div>
      <div class="result-actions">
        <button type="button" class="btn btn-primary" id="tarotSavePng">결과 카드 PNG 저장</button>
        <button type="button" class="btn btn-ghost" id="tarotCopyLink">링크 복사</button>
        <button type="button" class="btn btn-ghost" id="tarotShare">공유하기</button>
        <button type="button" class="btn btn-ghost" id="tarotAgain">다시 뽑기</button>
        <button type="button" class="btn btn-ghost" id="tarotToSaju">2027 생존 리포트도 보기 →</button>
      </div>
      <p class="share-note">카드 이미지는 지금 선택한 톤(${toneLabel()})으로 만들어져요. 결과는 오락·참고용!</p>
    </div>`;
    if (animateFlip) {
      requestAnimationFrame(() => {
        $$('.flip[data-flip]', host).forEach((el, i) => setTimeout(() => el.classList.add('is-flipped'), 180 + i * 260));
      });
    }
  }

  function revealTarot() {
    state.tarot.phase = 'result';
    renderTarotStage(true);
  }

  function tarotShareURL() {
    const t = state.tarot;
    const base = location.origin + location.pathname;
    return `${base}?tarot=${t.mode}.${t.theme}.${t.picks.map((p) => p.id + (p.rev ? 'r' : 'u')).join('-')}`;
  }

  function bindTarot() {
    $('#tarotModes').addEventListener('click', (e) => {
      const b = e.target.closest('[data-mode]'); if (!b) return;
      state.tarot.mode = b.dataset.mode; state.tarot.phase = 'idle'; state.tarot.picks = [];
      $$('#tarotModes .seg-btn').forEach((x) => x.classList.toggle('is-active', x === b));
      renderTarotStage();
    });
    $('#tarotThemes').addEventListener('click', (e) => {
      const b = e.target.closest('[data-theme]'); if (!b) return;
      state.tarot.theme = b.dataset.theme;
      $$('#tarotThemes .chip').forEach((x) => x.classList.toggle('is-active', x === b));
      if (state.tarot.phase === 'idle' || state.tarot.phase === 'pick') renderTarotStage();
      else if (state.tarot.phase === 'result') renderTarotStage(false);
    });
    $('#tarotStage').addEventListener('click', (e) => {
      if (e.target.closest('#tarotShuffleBtn')) { startTarotShuffle(); return; }
      if (e.target.closest('#tarotReshuffle')) { startTarotShuffle(); return; }
      const fan = e.target.closest('.fan-card');
      if (fan) { pickCard(fan); return; }
      if (e.target.closest('#tarotAgain')) { state.tarot.phase = 'idle'; state.tarot.picks = []; renderTarotStage(); return; }
      if (e.target.closest('#tarotSavePng')) { openCardModal(tarotCardSpec()); return; }
      if (e.target.closest('#tarotCopyLink')) { copyText(tarotShareURL(), '타로 결과 링크를 복사했어요. 친구가 같은 카드를 바로 볼 수 있어요.'); return; }
      if (e.target.closest('#tarotShare')) { const v0 = pickView(state.tarot.picks[0]); shareURL('오늘의 타로 처방전', `${v0.card.ko} — ${v0.punch}`, tarotShareURL()); return; }
      if (e.target.closest('#tarotToSaju')) { switchTab('saju'); return; }
    });
  }
  function startTarotShuffle() {
    state.tarot.phase = 'shuffling'; state.tarot.picks = [];
    renderTarotStage();
    setTimeout(() => {
      state.tarot.deck = shuffleDeck();
      state.tarot.phase = 'pick';
      renderTarotStage();
    }, 850);
  }
  function pickCard(btn) {
    const t = state.tarot;
    if (t.phase !== 'pick' || t.picks.length >= tarotNeed() || btn.classList.contains('is-picked')) return;
    t.picks.push({ id: t.deck[t.picks.length], rev: Math.random() < 0.32 });
    btn.classList.add('is-picked');
    const c = $('#fanCount'); if (c) c.textContent = String(t.picks.length);
    if (t.picks.length === tarotNeed()) setTimeout(revealTarot, 420);
  }

  /* =========================================================
     2) 2027 생존 리포트
     ========================================================= */
  function fillBirthSelects(ySel, mSel, dSel) {
    const curY = Number(new Date().getFullYear());
    let yOpts = '<option value="">연도</option>';
    for (let y = curY; y >= 1930; y--) yOpts += `<option value="${y}">${y}년</option>`;
    let mOpts = '<option value="">월</option>';
    for (let m = 1; m <= 12; m++) mOpts += `<option value="${m}">${m}월</option>`;
    ySel.innerHTML = yOpts; mSel.innerHTML = mOpts;
    const updD = (keep) => {
      const y = parseInt(ySel.value, 10) || 2000, m = parseInt(mSel.value, 10) || 1;
      const max = new Date(y, m, 0).getDate();
      let dOpts = '<option value="">일</option>';
      for (let d = 1; d <= max; d++) dOpts += `<option value="${d}">${d}일</option>`;
      dSel.innerHTML = dOpts;
      if (keep && keep <= max) dSel.value = String(keep);
    };
    ySel.addEventListener('change', () => updD(dSel.value));
    mSel.addEventListener('change', () => updD(dSel.value));
    updD(0);
  }

  function initSajuForm() {
    fillBirthSelects($('#sajuYear'), $('#sajuMonth'), $('#sajuDay'));
    const ts = $('#sajuTime');
    ts.innerHTML = SAJU.TIME_LABELS.map((l, i) => `<option value="${i}">${esc(i === 0 ? '모름' : l)}</option>`).join('');
    $('#sajuCalendar').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cal]'); if (!b) return;
      $$('#sajuCalendar .mini-seg-btn').forEach((x) => x.classList.toggle('is-active', x === b));
    });
    $('#sajuForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = readSajuForm();
      const v = SAJU.validate(input);
      const err = $('#sajuErr');
      if (v.errs.length) { err.textContent = v.errs.join(' '); err.hidden = false; return; }
      err.hidden = true;
      const res = SAJU.compute(input);
      state.saju = res; state.sajuSelMonth = res.goodMonths[0] || 3;
      renderSajuResult();
      try { history.replaceState(null, '', sajuShareURL(res.input)); } catch (e2) {}
      const el = $('#sajuResult'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#sajuReset').addEventListener('click', () => {
      $('#sajuForm').reset(); state.saju = null; state.sajuSelMonth = null; $('#sajuResult').innerHTML = ''; $('#sajuErr').hidden = true;
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
    });
    $('#sajuResult').addEventListener('click', (e) => {
      const col = e.target.closest('.b-col');
      if (col) { state.sajuSelMonth = Number(col.dataset.m); updateMonthDetail(); return; }
      if (e.target.closest('#sajuSavePng')) { if (state.saju) openCardModal(sajuCardSpec(state.saju)); return; }
      if (e.target.closest('#sajuCopyLink')) { if (state.saju) copyText(sajuShareURL(state.saju.input), '생존 리포트 링크를 복사했어요. 같은 생일이면 같은 결과!'); return; }
      if (e.target.closest('#sajuShare')) { if (state.saju) { const sr = state.saju; shareURL('2027 생존 리포트', `${sr.name ? sr.name + '님' : '나'}의 2027 생존 확률 ${sr.survival}% · ${toneText(sr.verdict)}`, sajuShareURL(sr.input)); } return; }
      if (e.target.closest('#sajuToCompat')) { prefillCompatFromSaju(); return; }
    });
  }
  function readSajuForm() {
    return {
      name: $('#sajuName').value, y: $('#sajuYear').value, m: $('#sajuMonth').value, d: $('#sajuDay').value,
      calendar: ($('#sajuCalendar .is-active') || {}).dataset ? $('#sajuCalendar .is-active').dataset.cal : 'solar',
      time: $('#sajuTime').value, gender: $('#sajuGender').value
    };
  }
  function sajuShareURL(input) {
    if (!input) return location.origin + location.pathname;
    const base = location.origin + location.pathname;
    return `${base}?saju=${input.y}-${input.m}-${input.d}-${input.time}-${input.gender || 'x'}-${input.calendar}`;
  }
  function parseSajuParam(str) {
    const p = String(str).split('-');
    if (p.length < 6) return null;
    const y = Number(p[0]), m = Number(p[1]), d = Number(p[2]), time = Number(p[3]), g = p[4] === 'x' ? '' : p[4], cal = p[5] === 'lunar' ? 'lunar' : 'solar';
    const input = { name: '', y, m, d, time, gender: g, calendar: cal };
    const v = SAJU.validate(input); return v.errs.length ? null : input;
  }

  function tierBadge(m) {
    const good = m.kind === 'good' ? m.score : 100 - m.score;
    return good >= 68 ? '여유' : good >= 46 ? '평타' : '위험';
  }

  function renderSajuResult() {
    const r = state.saju; const host = $('#sajuResult'); if (!r || !host) return;
    const g = (x) => x; // noop
    const nm = r.name ? `${esc(r.name)}님` : '이름 없는 당신';
    const timeTxt = r.input.time ? SAJU.TIME_LABELS[r.input.time].split(' ')[0] : '';
    const meta = [
      `${r.input.y}년 ${esc(r.pillar.label)} · ${esc(r.pillar.animal)}띠`,
      `${esc(SAJU.elNames[r.relation.stemEl])}(${esc(r.relation.stemEl)}) 기운`,
      timeTxt ? timeTxt + '생' : '태어난 시간 모름',
      r.input.calendar === 'lunar' ? '음력 기준' : '양력 기준'
    ];
    const relBad = r.relation.branchScore < 0;
    host.innerHTML = `<article class="report">
      <header class="report-cover">
        <div class="cover-top">
          <span class="cover-badge"><i></i>2027 정미년 생존 리포트</span>
          ${toneSwitchHTML()}
        </div>
        <div class="cover-main">
          <div>
            <p class="cover-name"><b>${nm}</b>의 2027</p>
            <h3 class="cover-verdict">${esc(toneText(r.verdict))}</h3>
          </div>
          <div class="cover-survival"><span>2027 생존 확률</span><b>${r.survival}<small>%</small></b></div>
        </div>
        <div class="cover-meta">${meta.map((m) => `<span class="pill">${m}</span>`).join('')}${r.keywords.map((k, i) => `<span class="pill ${i === 0 ? 'pill-butter' : i === 1 ? 'pill-coral' : 'pill-cobalt'}">#${esc(k)}</span>`).join('')}</div>
        <div class="cover-rel ${relBad ? 'coral' : ''}">
          <b>${esc(r.relation.code)} · ${esc(r.relation.name)}</b> — ${esc(r.relation.energy)}.<br />
          <b>${esc(r.relation.branchLabel)} (${esc(r.relation.branchType)})</b> — ${esc(r.relation.branchNote)}
        </div>
      </header>
      <div class="report-body">
        <section>
          <div class="r-sec-head"><h3>2027 핵심 지표 5</h3><span>SCORE 0–100</span></div>
          <div class="metrics">
            ${r.metrics.map((m) => `<div class="metric ${m.kind === 'good' ? 'good' : 'risk'} ${m.id === 'noble' ? 'wide' : ''}">
              <div class="metric-top"><span class="metric-name">${esc(m.name)} <small>${esc(m.sub)}</small></span><span class="metric-val">${m.score}<small>${m.kind === 'risk' ? '위험도' : ''}</small></span></div>
              <div class="metric-bar"><div class="metric-fill" data-w="${m.score}"></div></div>
              <p class="metric-text"><span class="metric-tier">${tierBadge(m)}</span> ${esc(toneText(m.text))}</p>
            </div>`).join('')}
          </div>
        </section>

        <section>
          <div class="r-sec-head"><h3>2027 월별 흐름</h3><span>막대를 눌러 달별 처방 보기</span></div>
          <div class="chart-legend">
            <span class="legend-chip lg-good"><i></i>물 들어오는 달 ${r.goodMonths.join('·')}월</span>
            <span class="legend-chip lg-caution"><i></i>지갑·입조심 달 ${r.cautionMonths.join('·')}월</span>
            <span class="legend-chip lg-mid"><i></i>무난한 달</span>
          </div>
          <div class="b-chart" role="group" aria-label="2027 월별 흐름 차트">
            ${r.monthly.map((mo) => `<button type="button" class="b-col ${mo.band === 'good' ? 'is-good' : mo.band === 'caution' ? 'is-caution' : ''} ${state.sajuSelMonth === mo.m ? 'is-sel' : ''}" data-m="${mo.m}" aria-label="${mo.m}월 ${mo.band === 'good' ? '물 들어오는 달' : mo.band === 'caution' ? '지갑 입조심 달' : '무난한 달'}">
              <div class="b-bar" style="height:${Math.max(8, Math.round((mo.score - 25) * 1.55))}%"></div>
              <span class="b-month">${mo.m}<i>${mo.band === 'good' ? '▲' : mo.band === 'caution' ? '▼' : '·'}</i></span>
            </button>`).join('')}
          </div>
          <div id="monthDetail"></div>
        </section>

        <section>
          <div class="r-sec-head"><h3>2027년에 꼭 끊어야 할 것</h3><span>DO NOT</span></div>
          <div class="cut-list">
            ${r.cuts.map((c, i) => `<div class="cut-item"><span class="cut-no">CUT 0${i + 1}</span><h4>${esc(c.label)}</h4><p>${esc(toneText(c.text))}</p></div>`).join('')}
          </div>
        </section>

        <section>
          <div class="r-sec-head"><h3>절대 놓치면 안 될 타이밍</h3><span>TIMING</span></div>
          <div class="timing-box"><strong>✦ ${r.goodMonths.join('월 · ')}월에 시선을 고정</strong><p>${esc(toneText(r.timing))}</p></div>
        </section>

        <section>
          <div class="r-sec-head"><h3>2027 행운 아이템</h3><span>LUCKY</span></div>
          <div class="lucky-grid">
            <div class="lucky-item"><span>행운의 색</span><b><i class="lucky-swatch" style="background:${r.lucky.colorHex}"></i>${esc(r.lucky.color)}</b></div>
            <div class="lucky-item"><span>행운의 숫자</span><b>${r.lucky.number}</b></div>
            <div class="lucky-item"><span>행운의 방향</span><b>${esc(r.lucky.direction)}</b></div>
            <div class="lucky-item"><span>행운의 아이템</span><b>${esc(r.lucky.item)}</b></div>
          </div>
        </section>

        <div class="report-actions">
          <button type="button" class="btn btn-primary" id="sajuSavePng">결과 카드 PNG 저장</button>
          <button type="button" class="btn btn-ghost" id="sajuCopyLink">링크 복사</button>
          <button type="button" class="btn btn-ghost" id="sajuShare">공유하기</button>
          <button type="button" class="btn btn-cobalt" id="sajuToCompat">💞 친구랑 2027 궁합 보기 →</button>
          <span class="share-note">현재 톤: <b>${toneLabel()}</b> · 결과 카드는 지금 선택한 톤으로 만들어져요. 결과는 오락·참고용입니다.</span>
        </div>
      </div>
    </article>`;
    // 바 애니메이션
    requestAnimationFrame(() => {
      $$('.metric-fill', host).forEach((f) => { f.style.width = f.dataset.w + '%'; });
    });
    updateMonthDetail();
  }

  function updateMonthDetail() {
    const r = state.saju; if (!r) return;
    const host = $('#monthDetail'); if (!host) return;
    const mo = r.monthly.find((x) => x.m === state.sajuSelMonth) || r.monthly[0];
    const tag = mo.band === 'good' ? '물 들어오는 달' : mo.band === 'caution' ? '지갑·입조심 달' : '무난한 달';
    host.innerHTML = `<div class="month-detail band-${mo.band}">
      <span class="md-tag">${mo.m}월 · ${tag}</span>
      <div><h4>${esc(mo.hook)}</h4><p>${esc(toneText(mo.text))}</p></div>
    </div>`;
    $$('#sajuResult .b-col').forEach((c) => c.classList.toggle('is-sel', Number(c.dataset.m) === mo.m));
  }

  /* =========================================================
     3) 2027 궁합 영수증 (URL ?compat= 코드)
     ========================================================= */
  function compatLink(code) {
    const base = location.origin + location.pathname;
    return `${base}?compat=${code}`;
  }
  function initialOf(name) { const n = (name || '').trim(); return n ? n[0] : '?'; }

  function initCompat() {
    fillBirthSelects($('#compatYear'), $('#compatMonth'), $('#compatDay'));
    $('#compatInviteForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = { name: $('#compatName').value, y: $('#compatYear').value, m: $('#compatMonth').value, d: $('#compatDay').value };
      const v = SAJU.validate(input); const err = $('#compatInviteErr');
      if (v.errs.length) { err.textContent = v.errs.join(' '); err.hidden = false; return; }
      err.hidden = true;
      const code = SAJU.encodeCompatCode(input);
      const link = compatLink(code);
      state.compat.inviter = SAJU.normalizeInput(input);
      const box = $('#compatLinkBox');
      box.innerHTML = `<div class="link-box">
        <h3>궁합 코드 완성! 이 링크를 친구에게 보내세요</h3>
        <p>친구가 링크를 열고 자기 생년월일만 넣으면 우리 둘의 2027 궁합 영수증이 바로 나와요. 링크에는 내 별명과 생년월일만 담기고, 서버에는 아무것도 저장되지 않아요.</p>
        <div class="link-row">
          <input type="text" class="link-input" id="compatLinkInput" readonly value="${esc(link)}" aria-label="궁합 공유 링크" />
          <button type="button" class="btn btn-ghost btn-sm" id="compatCopyLink">링크 복사</button>
          <button type="button" class="btn btn-primary btn-sm" id="compatShareLink">공유하기</button>
        </div>
        <p style="margin-top:10px;font-size:12px;color:#a9a9b4">※ 받은 링크를 여기 붙여 넣으면 내가 먼저 미리 볼 수도 있어요. <button type="button" class="link-btn" id="compatPreviewOwn" style="font-size:12px">내 코드로 미리 보기 →</button></p>
      </div>`;
      box.hidden = false;
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    $('#compatLinkBox').addEventListener('click', (e) => {
      if (e.target.closest('#compatCopyLink')) { copyText($('#compatLinkInput').value, '궁합 링크를 복사했어요. 친구에게 보내 보세요!'); return; }
      if (e.target.closest('#compatShareLink')) {
        const inv = state.compat.inviter || {};
        const who = inv.name ? `${inv.name}이(가)` : '친구가';
        shareURL('우리 둘 2027 궁합 영수증', `${who} 보낸 2027 궁합 코드 — 네 생일만 넣으면 바로 나와!`, $('#compatLinkInput').value);
        return;
      }
      if (e.target.closest('#compatPreviewOwn')) {
        const inv = state.compat.inviter; if (!inv) return;
        openCompatAccept({ name: inv.name, y: inv.y, m: inv.m, d: inv.d }, true);
        return;
      }
    });
  }

  // 링크를 받은 사람 화면
  function openCompatAccept(inviter, previewSelf) {
    state.compat.inviter = inviter;
    $('#compatInvite').hidden = true;
    const box = $('#compatAccept'); box.hidden = false;
    const nm = inviter.name || '친구';
    box.innerHTML = `<div class="accept-card">
      <div class="invite-from"><span class="invite-avatar">${esc(initialOf(inviter.name))}</span>
        <div><p class="eyebrow"><span class="dot dot-coral"></span>2027 궁합 코드 도착</p><h3>${esc(nm)}님이 보낸 2027 궁합 초대장</h3></div></div>
      <p>${previewSelf ? '내가 만든 코드를 미리 보는 중이에요. 상대 생일만 넣으면 우리 궁합이 나와요.' : '네 별명과 생년월일만 넣으면 두 사람의 2027 궁합 영수증이 바로 나와요. 입력값은 서버로 전송·저장되지 않아요.'}</p>
    </div>
    <form class="form-card" id="compatAcceptForm" novalidate>
      <div class="form-head"><h3>내 정보 입력</h3><span class="pill pill-cobalt">서버 저장 0</span></div>
      <div class="form-grid">
        <label class="field"><span class="field-label">내 별명 <em>선택</em></span><input type="text" id="acceptName" maxlength="10" placeholder="예: 친구, 남편, 베프" autocomplete="off" /></label>
        <div class="field"><span class="field-label">내 생년월일</span>
          <div class="birth-row"><select id="acceptYear" aria-label="출생 연도"><option value="">연도</option></select><select id="acceptMonth" aria-label="출생 월"><option value="">월</option></select><select id="acceptDay" aria-label="출생 일"><option value="">일</option></select></div>
        </div>
      </div>
      <p class="form-err" id="acceptErr" role="alert" hidden></p>
      <div class="form-actions"><button type="submit" class="btn btn-primary btn-lg">우리 2027 궁합 영수증 뽑기 →</button><button type="button" class="btn btn-ghost" id="acceptBack">내 궁합 코드 만들기로</button></div>
    </form>`;
    fillBirthSelects($('#acceptYear'), $('#acceptMonth'), $('#acceptDay'));
    $('#compatAcceptForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = { name: $('#acceptName').value, y: $('#acceptYear').value, m: $('#acceptMonth').value, d: $('#acceptDay').value };
      const v = SAJU.validate(input); const err = $('#acceptErr');
      if (v.errs.length) { err.textContent = v.errs.join(' '); err.hidden = false; return; }
      err.hidden = true;
      state.compat.receiver = SAJU.normalizeInput(input);
      state.compat.result = SAJU.computeCompat(state.compat.inviter, state.compat.receiver);
      renderCompatResult();
      const el = $('#compatResult'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#acceptBack').addEventListener('click', () => resetCompatInviteView());
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function resetCompatInviteView() {
    $('#compatAccept').hidden = true; $('#compatAccept').innerHTML = '';
    $('#compatInvite').hidden = false; $('#compatResult').innerHTML = '';
    state.compat.result = null;
    try { history.replaceState(null, '', location.pathname + '#compat'); } catch (e) {}
  }

  function moodLabel(m) { return m === 'best' ? '찰떡 케미' : m === 'good' ? '편한 케미' : m === 'mid' ? '투닥 케미' : '주의 케미'; }

  function renderCompatResult() {
    const r = state.compat.result; const host = $('#compatResult'); if (!r || !host) return;
    const seed = SAJU.hashStr([r.a.input.y, r.a.input.m, r.a.input.d, r.b.input.y, r.b.input.m, r.b.input.d].join('-'));
    const no = `NO. 2027-${String(seed % 9000 + 1000)}`;
    const a = r.a, b = r.b;
    host.innerHTML = `<article class="receipt">
      <div class="receipt-head">
        <div><p class="receipt-brand">MOONLIT ARCHIVE · 2027</p><p class="receipt-title">우리 둘 2027 궁합 영수증</p></div>
        <div class="receipt-no">${no}<br/>${todayLabel()} 발행 · 서버 저장 0건</div>
      </div>
      <div class="receipt-hero">
        <div class="tone-bar" style="justify-content:center;margin-bottom:8px">${toneSwitchHTML()}</div>
        <div class="receipt-score">${r.score}<small>/100</small></div>
        <h3 class="receipt-nick">${esc(r.nickname)}</h3>
        <div class="receipt-people">
          <span class="person-chip"><i>${esc(initialOf(a.name))}</i>${esc(a.name)} · ${esc(a.pillar.animal)}띠 · ${esc(a.pillar.el)}</span>
          <span class="heart" aria-hidden="true">♥</span>
          <span class="person-chip"><i>${esc(initialOf(b.name))}</i>${esc(b.name)} · ${esc(b.pillar.animal)}띠 · ${esc(b.pillar.el)}</span>
        </div>
      </div>
      <div class="receipt-body">
        <div>
          <div class="receipt-line"><span>띠 궁합</span><b>${esc(r.relation.branch.type)} · ${esc(r.relation.branch.tag)}</b></div>
          <div class="receipt-line"><span>오행 케미</span><b>${esc(r.relation.code)} · ${r.relation.elScore > 0 ? '서로 살려 주는 상생' : r.relation.elScore < 0 ? '서로 눌러 주는 상극' : '같은 결'}</b></div>
          <div class="receipt-line"><span>2027 궁합 등급</span><b>${moodLabel(r.mood)}</b></div>
        </div>
        <p class="r-punch">${esc(toneText(r.texts))}</p>
        <div class="r-month-grid">
          <div class="r-month-box good"><strong>💙 물 들어오는 달 · 같이 해 보세요</strong><ul>${r.goodMonths.map((m) => `<li><b>${m.m}월</b><span>${esc(m.hook)}</span></li>`).join('')}</ul></div>
          <div class="r-month-box bad"><strong>❤️ 같이 만나면 싸우기/지갑 털리는 달</strong><ul>${r.cautionMonths.map((m) => `<li><b>${m.m}월</b><span>${esc(m.hook)}</span></li>`).join('')}</ul></div>
        </div>
        <div class="timing-box" style="background:var(--butter-soft);border-color:var(--ink)"><strong style="color:var(--ink)">✦ 2027년 우리 둘 처방</strong><p>${esc(toneText(r.yearTip))}</p></div>
        <p class="r-text" style="font-size:14px;color:var(--muted)">${esc(toneText(r.warning))}</p>
        <div class="report-actions" style="border-top:1px dashed var(--line);padding-top:16px">
          <button type="button" class="btn btn-primary" id="compatSavePng">궁합 영수증 PNG 저장</button>
          <button type="button" class="btn btn-ghost" id="compatCopyResult">결과 링크 복사</button>
          <button type="button" class="btn btn-ghost" id="compatShare">공유하기</button>
          <button type="button" class="btn btn-ghost" id="compatAgain">다른 생일로 해보기</button>
          <span class="share-note">현재 톤: <b>${toneLabel()}</b> · 결과 카드도 같은 톤으로 만들어져요.</span>
        </div>
      </div>
    </article>`;
  }

  function prefillCompatFromSaju() {
    const r = state.saju;
    switchTab('compat');
    resetCompatInviteView();
    if (r) {
      $('#compatName').value = r.name || '';
      $('#compatYear').value = String(r.input.y);
      $('#compatMonth').value = String(r.input.m);
      $('#compatDay').innerHTML = $('#compatDay').innerHTML; // noop
      $('#compatYear').dispatchEvent(new Event('change'));
      $('#compatMonth').dispatchEvent(new Event('change'));
      $('#compatDay').value = String(r.input.d);
    }
    const f = $('#compatInviteForm'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function bindCompatResultActions() {
    $('#compatResult').addEventListener('click', (e) => {
      const r = state.compat.result; if (!r) return;
      if (e.target.closest('#compatSavePng')) { openCardModal(compatCardSpec(r)); return; }
      if (e.target.closest('#compatCopyResult')) { copyText(compatLink(SAJU.encodeCompatCode(r.a.input)), '내 궁합 코드 링크를 복사했어요'); return; }
      if (e.target.closest('#compatShare')) { shareURL('우리 둘 2027 궁합 영수증', `${r.a.name} ♥ ${r.b.name} — ${r.nickname} (${r.score}점)`, compatLink(SAJU.encodeCompatCode(r.a.input))); return; }
      if (e.target.closest('#compatAgain')) {
        $('#compatResult').innerHTML = ''; state.compat.result = null;
        const box = $('#compatAccept');
        if (box && !box.hidden) {
          $('#acceptName').value = ''; $('#acceptYear').value = ''; $('#acceptMonth').value = ''; $('#acceptDay').value = '';
        }
      }
    });
  }

  /* =========================================================
     4) 오늘의 띠·별자리 처방
     ========================================================= */
  const ACCENTS = { coral: ['#E04631', '#fff'], cobalt: ['#3456D1', '#fff'], butter: ['#F2C94C', '#161618'], lav: ['#B9A7F2', '#161618'] };
  function getDailyPool() { return state.daily.type === 'stars' ? ZOD.stars : ZOD.animals; }

  function dailyFortuneFor(type, idx, dk) {
    const pool = type === 'stars' ? ZOD.stars : ZOD.animals;
    const item = pool[idx];
    const seed = SAJU.hashStr(dk + '|' + type + '|' + idx);
    const rnd = SAJU.makeRng(seed);
    const score = 55 + Math.floor(rnd() * 43);
    const lineWarm = item.lines[Math.floor(rnd() * item.lines.length) % item.lines.length];
    const lineBlunt = item.blunt[Math.floor(rnd() * item.blunt.length) % item.blunt.length];
    const color = ZOD.colors[Math.floor(rnd() * ZOD.colors.length)];
    const number = ZOD.numbers[Math.floor(rnd() * ZOD.numbers.length)];
    const luckyItem = ZOD.items[Math.floor(rnd() * ZOD.items.length)];
    return { item: item, score: score, warm: lineWarm, blunt: lineBlunt, color: color, number: number, luckyItem: luckyItem };
  }

  function dailyGridHTML() {
    const dk = dateKeyOf();
    const pool = getDailyPool();
    const type = state.daily.type;
    return pool.map((it, idx) => {
      const f = dailyFortuneFor(type, idx, dk);
      const acc = ACCENTS[it.accent] || ACCENTS.coral;
      const sym = type === 'stars' ? it.symbol : it.hanja;
      return `<button type="button" class="daily-card ${state.daily.sel === idx ? 'is-active' : ''}" data-idx="${idx}">
        <span class="dc-top"><span class="dc-name"><span class="dc-sym" style="background:${acc[0]};color:${acc[1]}">${esc(sym)}</span>${esc(it.name)}</span><span class="dc-score">${f.score}<small>점</small></span></span>
        <span class="dc-line">${esc(toneText({ blunt: f.blunt, warm: f.warm }))}</span>
        <span class="dc-lucky">행운 ${esc(f.number)} · ${esc(f.color)}</span>
      </button>`;
    }).join('');
  }
  function renderDailyGrid() {
    const host = $('#dailyGrid'); if (!host) return;
    if (!state.daily.dateKey || state.daily.dateKey !== dateKeyOf()) { state.daily.dateKey = dateKeyOf(); state.daily.sel = null; }
    host.innerHTML = dailyGridHTML();
    const dd = $('#dailyDate'); if (dd) dd.textContent = dateKo();
  }
  function dailyDetailHTML() {
    if (state.daily.sel == null) return '';
    const it = getDailyPool()[state.daily.sel];
    const f = dailyFortuneFor(state.daily.type, state.daily.sel, dateKeyOf());
    const acc = ACCENTS[it.accent] || ACCENTS.coral;
    const sym = state.daily.type === 'stars' ? it.symbol : it.hanja;
    const sub = state.daily.type === 'stars' ? `${it.en} · ${it.range} · ${it.traits}` : `${it.hanja}(${it.element}) · ${it.traits} · ${it.years.slice(-4).join(', ')}년생`;
    const line = toneText({ blunt: f.blunt, warm: f.warm });
    return `<div class="dd-card">
      <div class="dd-head">
        <span class="dd-sym" style="background:${acc[0]};color:${acc[1]}">${esc(sym)}</span>
        <div><h3 class="dd-title">오늘의 ${esc(it.name)}</h3><p class="dd-sub">${esc(sub)}</p></div>
        <div class="dd-score-big">${f.score}<small>/100</small></div>
      </div>
      <div class="tone-bar" style="margin-bottom:10px"><span class="result-label">${dateKo()} · <b>${toneLabel()}</b></span>${toneSwitchHTML()}</div>
      <p class="dd-text">${esc(line)}</p>
      <div class="dd-tips"><span class="dd-tip"><b>행운의 숫자</b> ${f.number}</span><span class="dd-tip"><b>행운의 색</b> ${esc(f.color)}</span><span class="dd-tip"><b>행운의 아이템</b> ${esc(f.luckyItem)}</span></div>
      <div class="dd-actions"><button type="button" class="btn btn-primary" id="dailySavePng">오늘의 처방 PNG 저장</button><button type="button" class="btn btn-ghost" id="dailyCopyLink">링크 복사</button><button type="button" class="btn btn-ghost" id="dailyShare">공유하기</button></div>
    </div>`;
  }
  function renderDailyDetail() { const host = $('#dailyDetail'); if (host) host.innerHTML = dailyDetailHTML(); }

  function bindDaily() {
    $('#dailyTypeTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-type]'); if (!b) return;
      state.daily.type = b.dataset.type; state.daily.sel = null;
      $$('#dailyTypeTabs .seg-btn').forEach((x) => x.classList.toggle('is-active', x === b));
      renderDailyGrid(); renderDailyDetail();
    });
    $('#dailyGrid').addEventListener('click', (e) => {
      const c = e.target.closest('.daily-card'); if (!c) return;
      state.daily.sel = Number(c.dataset.idx);
      renderDailyGrid(); renderDailyDetail();
      const d = $('#dailyDetail'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    $('#dailyDetail').addEventListener('click', (e) => {
      if (e.target.closest('#dailySavePng')) { openCardModal(dailyCardSpec()); return; }
      if (e.target.closest('#dailyCopyLink')) {
        const url = `${location.origin}${location.pathname}?daily=${state.daily.type}.${state.daily.sel}`;
        copyText(url, '오늘의 처방 링크를 복사했어요');
      }
      if (e.target.closest('#dailyShare')) {
        const url = `${location.origin}${location.pathname}?daily=${state.daily.type}.${state.daily.sel}`;
        const it = getDailyPool()[state.daily.sel];
        const line = $('#dailyDetail .dd-text') ? $('#dailyDetail .dd-text').textContent : '';
        shareURL('오늘의 처방', `${it.name} — ${line}`, url);
      }
    });
    $('#dailyToneToggle').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tone]'); if (!b) return;
      setTone(b.dataset.tone);
    });
    // 자정 갱신 체크
    setInterval(() => {
      const dk = dateKeyOf();
      if (state.daily.dateKey && state.daily.dateKey !== dk) { state.daily.dateKey = dk; state.daily.sel = null; renderDailyGrid(); renderDailyDetail(); }
    }, 60000);
  }

  /* =========================================================
     PNG 결과 카드 (Canvas · 1080×1350 피드 / 1080×1920 스토리)
     ========================================================= */
  const C = { bg: '#FAF8F3', paper: '#FFFFFF', sub: '#F2EFE9', ink: '#161618', muted: '#63636B', line: '#E5E0D5', coral: '#E04631', coralSoft: '#FBE7E3', cobalt: '#3456D1', cobaltSoft: '#E6EBFB', butter: '#F2C94C', butterSoft: '#FBF1CF', lav: '#B9A7F2', lavSoft: '#EEE9FC', green: '#1F8A5B' };

  function setFont(ctx, weight, size, family) { ctx.font = `${weight} ${size}px "${family || 'Noto Sans KR'}", "Noto Sans KR", sans-serif`; }

  function wrapLines(ctx, text, maxWidth) {
    const out = [];
    String(text == null ? '' : text).split('\n').forEach((par) => {
      let line = '';
      for (const ch of par) {
        if (ctx.measureText(line + ch).width > maxWidth && line) { out.push(line); line = ch; }
        else line += ch;
      }
      out.push(line);
    });
    return out;
  }
  function drawWrapped(ctx, text, x, y, maxWidth, lh, align, maxLines) {
    const lines = wrapLines(ctx, text, maxWidth);
    const ls = maxLines ? lines.slice(0, maxLines) : lines;
    if (maxLines && lines.length > maxLines) ls[ls.length - 1] = ls[ls.length - 1].slice(0, -1) + '…';
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    ls.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
    return y + ls.length * lh;
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function fillRR(ctx, x, y, w, h, r, fill, stroke, lw) {
    roundRect(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 3; ctx.stroke(); }
  }
  function drawPill(ctx, text, x, y, opts) {
    opts = opts || {};
    const size = opts.size || 26, h = opts.h || Math.round(size * 1.9), px = opts.px || Math.round(size * 0.72);
    setFont(ctx, 700, size, opts.family || 'Noto Sans KR');
    const w = Math.ceil(ctx.measureText(text).width) + px * 2;
    const xx = opts.align === 'right' ? x - w : x;
    fillRR(ctx, xx, y, w, h, h / 2, opts.bg || C.ink, opts.stroke || null, 2);
    ctx.fillStyle = opts.fg || '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, xx + px, y + h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    return w;
  }
  function starPath(ctx, cx, cy, r, fill, rot) {
    const k = r * 0.26; const pts = [];
    for (let i = 0; i < 8; i++) { const a = (Math.PI / 4) * i + (rot || 0); const rad = i % 2 === 0 ? r : k; pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); }
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  // 공통 배경/프레임. 반환: 콘텐츠 시작 y
  function drawFrame(ctx, W, H, opts) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(22,22,24,.07)';
    for (let x = 30; x < W; x += 54) for (let y = 30; y < H; y += 54) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
    const pad = 40;
    fillRR(ctx, pad, pad, W - pad * 2, H - pad * 2, 40, null, C.ink, 6);
    // 상단 장식 (작게)
    ctx.beginPath(); ctx.arc(W - 126, 174, 46, 0, Math.PI * 2); ctx.fillStyle = opts.deco || C.butter; ctx.fill();
    starPath(ctx, W - 190, 118, 11, C.coral, 0.2);
    starPath(ctx, W - 86, 136, 9, C.ink, 0.1);
    // 브랜드 pill + 톤 배지
    drawPill(ctx, '달빛아카이브 · 2027', 80, 84, { size: 25, h: 50, bg: C.ink, fg: '#fff' });
    const isBlunt = state.tone === 'blunt';
    drawPill(ctx, isBlunt ? '팩폭 ver.' : '위로 ver.', W - 80, 84, { size: 25, h: 50, bg: isBlunt ? C.coral : C.cobalt, fg: '#fff', align: 'right' });
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    return 176;
  }
  function drawFooter(ctx, W, H, note) {
    ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(80, H - 118); ctx.lineTo(W - 80, H - 118); ctx.stroke();
    setFont(ctx, 700, 21, 'Noto Sans KR'); ctx.fillStyle = C.ink; ctx.textAlign = 'left';
    ctx.fillText('MOONLIT ARCHIVE · 2027', 80, H - 80);
    setFont(ctx, 400, 19, 'Noto Sans KR'); ctx.fillStyle = C.muted; ctx.textAlign = 'right';
    ctx.fillText(note || '결과는 오락·참고용 · juyoung5058-lang.github.io/moonlit-fortune-2027', W - 80, H - 80);
    ctx.textAlign = 'left';
  }

  /* ----- 타로 카드 PNG ----- */
  function drawTarotCardPNG(ctx, W, H) {
    const t = state.tarot; if (!t.picks.length) return;
    const story = H > 1400;
    drawFrame(ctx, W, H, { deco: C.butter });
    const views = t.picks.map(pickView);
    const theme = themeById(t.theme);
    const field = theme.field;
    const n = views.length;
    let y = 178;
    setFont(ctx, 700, 24, 'Noto Sans KR'); ctx.fillStyle = C.coral; ctx.textAlign = 'left';
    ctx.fillText(`오늘의 타로 처방전 · ${todayLabel()} · ${theme.label} · ${n === 3 ? '3카드 스프레드' : '오늘의 원카드'}`, 80, y + 8);
    y += 44;
    const tSize = story ? 68 : 54, tLh = story ? 88 : 70;
    setFont(ctx, 700, tSize, 'Gowun Batang'); ctx.fillStyle = C.ink; ctx.textAlign = 'left';
    const titleLines = wrapLines(ctx, '“' + views[0].punch + '”', W - 160).slice(0, 2);
    titleLines.forEach((l, i) => ctx.fillText(l, 80, y + tSize + i * tLh));
    y += tSize + titleLines.length * tLh - 6;

    // 미니 카드들
    const cw = n === 1 ? (story ? 240 : 192) : (story ? 170 : 136);
    const ch = Math.round(cw * 1.6), gap = n === 1 ? 0 : (story ? 30 : 22);
    const total = cw * n + gap * (n - 1);
    let cx = (W - total) / 2; const cy = y + (story ? 34 : 20);
    const slotLabels = n === 3 ? ['과거', '현재', '미래'] : ['오늘의 카드'];
    views.forEach((v, i) => {
      const bg = ART.bgs[v.card.id];
      fillRR(ctx, cx, cy, cw, ch, 16, bg, C.ink, 5);
      const dark = v.card.id === 16;
      setFont(ctx, 700, n === 1 ? 36 : 26, 'Gowun Batang'); ctx.fillStyle = dark ? '#FFFDF8' : C.ink; ctx.textAlign = 'left';
      ctx.fillText(v.card.roman, cx + 14, cy + 36);
      starPath(ctx, cx + cw / 2, cy + ch * 0.45, n === 1 ? 40 : 26, dark ? C.butter : (v.card.id % 3 === 0 ? C.coral : C.cream), 0.2);
      setFont(ctx, 700, n === 1 ? 30 : 21, 'Gowun Batang'); ctx.fillStyle = dark ? '#FFFDF8' : C.ink; ctx.textAlign = 'center';
      ctx.fillText(v.card.ko.length > 5 ? v.card.ko.slice(0, 5) : v.card.ko, cx + cw / 2, cy + ch - 18);
      setFont(ctx, 700, n === 1 ? 26 : 22, 'Noto Sans KR'); ctx.fillStyle = C.ink; ctx.textAlign = 'center';
      ctx.fillText(`${slotLabels[i]} · ${v.card.ko} ${v.rev ? '↓ 역' : '↑ 정'}`, cx + cw / 2, cy + ch + 34);
      cx += cw + gap;
    });
    y = cy + ch + 58;

    // 3카드(스토리)면 각 카드 짤판정 목록
    if (n === 3 && story) {
      views.forEach((v, i) => {
        setFont(ctx, 700, 26, 'Noto Sans KR'); ctx.fillStyle = C.coral; ctx.textAlign = 'left';
        ctx.fillText(`0${i + 1}`, 80, y + 10);
        setFont(ctx, 700, 32, 'Gowun Batang'); ctx.fillStyle = C.ink;
        y = drawWrapped(ctx, v.punch, 132, y + 10, W - 212, 42, 'left', 1) + 18;
      });
      y += 10;
    }
    const mainView = n === 3 ? views[1] : views[0];
    setFont(ctx, 700, 23, 'Noto Sans KR'); ctx.fillStyle = C.ink; ctx.textAlign = 'left';
    ctx.fillText(`[${theme.label}] 해석${n === 3 ? ' · 현재 카드 기준' : ''}`, 80, y + 12); y += 28;
    setFont(ctx, 400, story ? 34 : 29, 'Noto Sans KR'); ctx.fillStyle = '#2c2c32';
    const body = drawWrapped(ctx, mainView.text[field], 80, y + 30, W - 160, story ? 52 : 44, 'left', story ? 4 : 3);
    y = body + 22;

    // 행동 팁 박스
    const tipTextSize = story ? 30 : 27, tipLh = story ? 42 : 38;
    setFont(ctx, 500, tipTextSize, 'Noto Sans KR');
    const tipLines = wrapLines(ctx, mainView.text.action, W - 160 - 42).slice(0, 2);
    const tipH = 70 + tipLines.length * tipLh + 18;
    fillRR(ctx, 80, y, W - 160, tipH, 22, C.butterSoft, C.ink, 4);
    fillRR(ctx, 102, y + 18, 40, 40, 11, C.ink, null, 0);
    setFont(ctx, 700, 26, 'Noto Sans KR'); ctx.fillStyle = C.butter; ctx.textAlign = 'center'; ctx.fillText('✦', 122, y + 46);
    setFont(ctx, 700, 24, 'Noto Sans KR'); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText('오늘의 현실 행동 팁', 156, y + 45);
    setFont(ctx, 500, tipTextSize, 'Noto Sans KR'); ctx.fillStyle = C.ink;
    tipLines.forEach((l, i) => ctx.fillText(l, 102, y + 86 + i * tipLh));
    ctx.textAlign = 'left';
    y += tipH + 22;

    // 키워드 칩
    let kx = 80;
    views[0].k.forEach((k) => { const w = drawPill(ctx, '#' + k, kx, y, { size: 22, h: 44, bg: C.paper, fg: C.ink, stroke: C.ink }); kx += w + 9; });
    drawFooter(ctx, W, H, '오늘의 타로 처방전 · 결과는 오락·참고용');
  }

  /* ----- 2027 생존 리포트 PNG ----- */
  function drawSajuCardPNG(ctx, W, H) {
    const r = state.saju; if (!r) return;
    const story = H > 1400;
    const k = story ? 1.16 : 1;
    drawFrame(ctx, W, H, { deco: C.butter });
    let y = 174;
    ctx.textAlign = 'left';
    setFont(ctx, 700, 23, 'Noto Sans KR'); ctx.fillStyle = C.coral;
    ctx.fillText(`2027 정미년 생존 리포트 · ${r.input.y} ${r.pillar.label} · ${r.pillar.animal}띠`, 80, y + 8);
    y += 40;
    setFont(ctx, 700, Math.round(34 * k), 'Gowun Batang'); ctx.fillStyle = C.ink;
    ctx.fillText((r.name ? r.name + '님의 ' : '') + '2027 생존 확률', 80, y + 34);
    y += Math.round(98 * k);
    setFont(ctx, 700, Math.round(104 * k), 'Gowun Batang'); ctx.fillStyle = C.coral;
    ctx.fillText(String(r.survival), 80, y + 24);
    const sw = ctx.measureText(String(r.survival)).width;
    setFont(ctx, 700, Math.round(44 * k), 'Gowun Batang'); ctx.fillText('%', 80 + sw + 8, y + 24);
    y += Math.round(26 * k);
    setFont(ctx, 700, Math.round(38 * k), 'Gowun Batang'); ctx.fillStyle = C.ink;
    const vLines = wrapLines(ctx, toneText(r.verdict), W - 160).slice(0, 2);
    vLines.forEach((l, i) => ctx.fillText(l, 80, y + 40 + i * Math.round(52 * k)));
    y += 40 + vLines.length * Math.round(52 * k) - 8;
    let kx = 80; r.keywords.forEach((kw, i) => { kx += drawPill(ctx, '#' + kw, kx, y, { size: 23, h: 44, bg: [C.butter, C.coral, C.cobalt][i], fg: i === 0 ? C.ink : '#fff' }) + 9; });
    y += 64;

    // 지표 5
    ctx.textAlign = 'left';
    setFont(ctx, 700, 26, 'Noto Sans KR'); ctx.fillStyle = C.ink; ctx.fillText('2027 핵심 지표 5', 80, y + 22); y += 30;
    const rowH = Math.round((story ? 70 : 60) * 1);
    r.metrics.forEach((m) => {
      const good = m.kind === 'good';
      ctx.textAlign = 'left'; setFont(ctx, 700, 28, 'Noto Sans KR'); ctx.fillStyle = C.ink; ctx.fillText(m.name, 80, y + 24);
      ctx.textAlign = 'right'; setFont(ctx, 700, 30, 'Gowun Batang'); ctx.fillStyle = good ? C.cobalt : C.coral; ctx.fillText(String(m.score), W - 80, y + 24);
      fillRR(ctx, 80, y + 34, W - 160, 15, 8, C.line, null, 0);
      fillRR(ctx, 80, y + 34, Math.max(14, (W - 160) * m.score / 100), 15, 8, good ? C.cobalt : C.coral, null, 0);
      y += rowH;
    });
    ctx.textAlign = 'left';
    y += 14;

    // 끊어야 할 것
    const cutH = story ? 196 : 148;
    fillRR(ctx, 80, y, W - 160, cutH, 22, C.paper, C.ink, 4);
    ctx.textAlign = 'left'; setFont(ctx, 700, 22, 'Noto Sans KR'); ctx.fillStyle = C.coral; ctx.fillText('CUT 01 · 2027년에 꼭 끊어야 할 것', 106, y + 36);
    setFont(ctx, 700, story ? 32 : 29, 'Gowun Batang'); ctx.fillStyle = C.ink;
    drawWrapped(ctx, r.cuts[0].label, 106, y + 76, W - 212, 40, 'left', 1);
    setFont(ctx, 500, story ? 27 : 24, 'Noto Sans KR'); ctx.fillStyle = '#3a3a41';
    drawWrapped(ctx, toneText(r.cuts[0].text), 106, y + (story ? 118 : 112), W - 212, story ? 36 : 33, 'left', 2);
    ctx.textAlign = 'left';
    y += cutH + 20;

    // 달 흐름 요약
    const bw = (W - 160 - 16) / 2, bh = story ? 120 : 96;
    fillRR(ctx, 80, y, bw, bh, 20, C.cobaltSoft, C.cobalt, 4);
    fillRR(ctx, 80 + bw + 16, y, bw, bh, 20, C.coralSoft, C.coral, 4);
    ctx.textAlign = 'left'; setFont(ctx, 700, 22, 'Noto Sans KR'); ctx.fillStyle = C.cobalt; ctx.fillText('물 들어오는 달', 104, y + 36);
    setFont(ctx, 700, 36, 'Gowun Batang'); ctx.fillText(r.goodMonths.join(' · ') + '월', 104, y + 82);
    setFont(ctx, 700, 22, 'Noto Sans KR'); ctx.fillStyle = C.coral; ctx.fillText('지갑·입조심 달', 104 + bw + 16, y + 36);
    setFont(ctx, 700, 36, 'Gowun Batang'); ctx.fillText(r.cautionMonths.join(' · ') + '월', 104 + bw + 16, y + 82);
    ctx.textAlign = 'left';
    y += bh + 20;

    if (story) {
      fillRR(ctx, 80, y, W - 160, 160, 22, C.butterSoft, C.ink, 4);
      ctx.textAlign = 'left'; setFont(ctx, 700, 22, 'Noto Sans KR'); ctx.fillStyle = C.ink; ctx.fillText('✦ 절대 놓치면 안 될 타이밍', 106, y + 38);
      setFont(ctx, 500, 27, 'Noto Sans KR');
      drawWrapped(ctx, toneText(r.timing), 106, y + 80, W - 212, 36, 'left', 2);
      ctx.textAlign = 'left';
      y += 178;
      const items = [['행운의 색', r.lucky.color], ['숫자', String(r.lucky.number)], ['방향', r.lucky.direction], ['아이템', r.lucky.item]];
      const iw = (W - 160 - 3 * 12) / 4;
      items.forEach((it, i) => {
        const bx = 80 + i * (iw + 12);
        fillRR(ctx, bx, y, iw, 112, 18, C.paper, C.line, 3);
        ctx.textAlign = 'left'; setFont(ctx, 700, 20, 'Noto Sans KR'); ctx.fillStyle = C.muted; ctx.fillText(it[0], bx + 14, y + 34);
        setFont(ctx, 700, 25, 'Gowun Batang'); ctx.fillStyle = C.ink;
        drawWrapped(ctx, it[1], bx + 14, y + 72, iw - 24, 30, 'left', 2);
      });
      ctx.textAlign = 'left';
      y += 124;
    }
    drawFooter(ctx, W, H, '2027 생존 리포트 · 결과는 오락·참고용');
  }

  /* ----- 궁합 영수증 PNG ----- */
  function drawCompatCardPNG(ctx, W, H) {
    const r = state.compat.result; if (!r) return;
    const story = H > 1400;
    const k = story ? 1.12 : 1;
    drawFrame(ctx, W, H, { deco: C.coral });
    let y = 174;
    ctx.textAlign = 'left';
    setFont(ctx, 700, 22, 'Noto Sans KR'); ctx.fillStyle = C.muted; ctx.fillText('MOONLIT ARCHIVE · 2027', 80, y + 8);
    setFont(ctx, 700, Math.round(36 * k), 'Gowun Batang'); ctx.fillStyle = C.ink; ctx.fillText('우리 둘 2027 궁합 영수증', 80, y + 52);
    setFont(ctx, 500, 21, 'Noto Sans KR'); ctx.fillStyle = C.muted; ctx.fillText(`${todayLabel()} 발행 · 서버 저장 0건`, 80, y + 86);
    y += 104;
    ctx.setLineDash([12, 10]); ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(W - 80, y); ctx.stroke(); ctx.setLineDash([]);
    y += 20;
    const scoreSize = Math.round(168 * k);
    setFont(ctx, 700, scoreSize, 'Gowun Batang'); ctx.fillStyle = C.coral; ctx.textAlign = 'center';
    ctx.fillText(String(r.score), W / 2 - 40, y + scoreSize * 0.86);
    const sw = ctx.measureText(String(r.score)).width;
    setFont(ctx, 700, 50, 'Gowun Batang'); ctx.fillStyle = C.muted; ctx.textAlign = 'left';
    ctx.fillText('/100', W / 2 - 40 + sw / 2 + 10, y + scoreSize * 0.86 - 4);
    y += scoreSize * 0.86 + 10;
    ctx.textAlign = 'center';
    setFont(ctx, 700, Math.round(56 * k), 'Gowun Batang'); ctx.fillStyle = C.ink;
    ctx.fillText(r.nickname, W / 2, y + 44);
    y += 78;
    setFont(ctx, 700, 26, 'Noto Sans KR'); ctx.fillStyle = C.muted;
    ctx.fillText(`${r.a.name} (${r.a.pillar.animal}띠·${r.a.pillar.el})  ♥  ${r.b.name} (${r.b.pillar.animal}띠·${r.b.pillar.el})`, W / 2, y + 18);
    y += 36;
    ctx.textAlign = 'left';
    ctx.setLineDash([12, 10]); ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(W - 80, y); ctx.stroke(); ctx.setLineDash([]);
    y += 38;
    const rows = [['띠 궁합', `${r.relation.branch.type} · ${r.relation.branch.tag}`], ['오행 케미', `${r.relation.code} · ${r.relation.elScore > 0 ? '상생' : r.relation.elScore < 0 ? '상극' : '같은 결'}`], ['2027 등급', moodLabel(r.mood)]];
    rows.forEach((row) => {
      ctx.textAlign = 'left'; setFont(ctx, 500, 25, 'Noto Sans KR'); ctx.fillStyle = C.muted; ctx.fillText(row[0], 80, y);
      ctx.textAlign = 'right'; setFont(ctx, 700, 25, 'Noto Sans KR'); ctx.fillStyle = C.ink; ctx.fillText(row[1], W - 80, y);
      y += 42;
    });
    ctx.textAlign = 'left'; y += 8;
    setFont(ctx, 700, Math.round(33 * k), 'Gowun Batang'); ctx.fillStyle = C.ink;
    y = drawWrapped(ctx, '“' + toneText(r.texts) + '”', 80, y + 26, W - 160, Math.round(46 * k), 'left', 3) + 20;
    // 월 박스
    const bw = (W - 160 - 16) / 2, bh = story ? 250 : 178;
    fillRR(ctx, 80, y, bw, bh, 20, C.cobaltSoft, C.cobalt, 4);
    fillRR(ctx, 80 + bw + 16, y, bw, bh, 20, C.coralSoft, C.coral, 4);
    ctx.textAlign = 'left'; setFont(ctx, 700, 22, 'Noto Sans KR'); ctx.fillStyle = C.cobalt; ctx.fillText('💙 물 들어오는 달', 102, y + 40);
    ctx.fillStyle = C.coral; ctx.fillText('❤️ 싸우기·지갑 털리는 달', 102 + bw + 16, y + 40);
    r.goodMonths.forEach((m, i) => {
      setFont(ctx, 700, 26, 'Gowun Batang'); ctx.fillStyle = C.ink; ctx.fillText(m.m + '월', 102, y + 82 + i * (story ? 52 : 42));
      setFont(ctx, 500, 20, 'Noto Sans KR'); ctx.fillStyle = '#3a3a41';
      drawWrapped(ctx, m.hook, 154, y + 82 + i * (story ? 52 : 42), bw - 76, 25, 'left', 1);
    });
    r.cautionMonths.forEach((m, i) => {
      setFont(ctx, 700, 26, 'Gowun Batang'); ctx.fillStyle = C.ink; ctx.fillText(m.m + '월', 102 + bw + 16, y + 82 + i * (story ? 52 : 42));
      setFont(ctx, 500, 20, 'Noto Sans KR'); ctx.fillStyle = '#3a3a41';
      drawWrapped(ctx, m.hook, 154 + bw + 16, y + 82 + i * (story ? 52 : 42), bw - 76, 25, 'left', 1);
    });
    ctx.textAlign = 'left';
    y += bh + 20;
    fillRR(ctx, 80, y, W - 160, story ? 150 : 108, 20, C.butterSoft, C.ink, 4);
    ctx.textAlign = 'left'; setFont(ctx, 700, 22, 'Noto Sans KR'); ctx.fillStyle = C.ink; ctx.fillText('✦ 2027년 우리 둘 처방', 104, y + 38);
    setFont(ctx, 500, 25, 'Noto Sans KR');
    drawWrapped(ctx, toneText(r.yearTip), 104, y + 76, W - 208, 34, 'left', 2);
    y += (story ? 150 : 108) + 18;
    if (story) {
      ctx.textAlign = 'left'; setFont(ctx, 500, 25, 'Noto Sans KR'); ctx.fillStyle = C.muted;
      drawWrapped(ctx, toneText(r.warning), 80, y + 22, W - 160, 36, 'left', 2);
    }
    drawFooter(ctx, W, H, '우리 둘 2027 궁합 영수증 · 오락·참고용');
  }

  /* ----- 오늘의 처방 PNG ----- */
  function drawDailyCardPNG(ctx, W, H) {
    if (state.daily.sel == null) return;
    const story = H > 1400;
    const k = story ? 1.15 : 1;
    const isStar = state.daily.type === 'stars';
    const it = getDailyPool()[state.daily.sel];
    const f = dailyFortuneFor(state.daily.type, state.daily.sel, dateKeyOf());
    const acc = ACCENTS[it.accent] || ACCENTS.coral;
    drawFrame(ctx, W, H, { deco: acc[0] });
    let y = 176;
    ctx.textAlign = 'left';
    setFont(ctx, 700, 23, 'Noto Sans KR'); ctx.fillStyle = C.coral;
    ctx.fillText(`오늘의 처방 · ${dateKo()} · ${toneLabel()}`, 80, y + 8);
    y += Math.round(56 * k);
    const box = Math.round(140 * k);
    fillRR(ctx, 80, y, box, box, 36, acc[0], C.ink, 5);
    setFont(ctx, 700, Math.round(74 * k), 'Gowun Batang'); ctx.fillStyle = acc[1]; ctx.textAlign = 'center';
    ctx.fillText(isStar ? it.symbol : it.hanja, 80 + box / 2, y + box * 0.67);
    ctx.textAlign = 'left';
    setFont(ctx, 700, Math.round(72 * k), 'Gowun Batang'); ctx.fillStyle = C.ink;
    ctx.fillText('오늘의 ' + it.name, 80 + box + 24, y + box * 0.56);
    setFont(ctx, 500, Math.round(25 * k), 'Noto Sans KR'); ctx.fillStyle = C.muted;
    drawWrapped(ctx, isStar ? `${it.en} · ${it.range} · ${it.traits}` : `${it.element} 기운 · ${it.traits}`, 80 + box + 26, y + box * 0.56 + 42, W - 160 - box - 26, 32, 'left', 1);
    y += box + 24;
    setFont(ctx, 700, Math.round(160 * k), 'Gowun Batang'); ctx.fillStyle = C.coral; ctx.textAlign = 'left';
    ctx.fillText(String(f.score), 80, y + Math.round(130 * k));
    const sw = ctx.measureText(String(f.score)).width;
    setFont(ctx, 700, 44, 'Gowun Batang'); ctx.fillStyle = C.muted; ctx.fillText('/100', 80 + sw + 14, y + Math.round(130 * k));
    y += Math.round(168 * k);
    setFont(ctx, 700, Math.round(42 * k), 'Gowun Batang'); ctx.fillStyle = C.ink;
    y = drawWrapped(ctx, toneText({ blunt: f.blunt, warm: f.warm }), 80, y, W - 160, Math.round(62 * k), 'left', 5) + 26;
    const tips = [['행운의 숫자', String(f.number)], ['행운의 색', f.color], ['행운의 아이템', f.luckyItem]];
    tips.forEach((tp) => { drawPill(ctx, `${tp[0]} · ${tp[1]}`, 80, y, { size: 25, h: 52, bg: C.paper, fg: C.ink, stroke: C.ink }); y += 64; });
    drawFooter(ctx, W, H, '오늘의 처방 · 매일 자정에 새로워져요');
  }

  /* ----- 캔버스 생성 & 모달 ----- */
  function buildCardCanvas(spec, W, H) {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (spec === 'tarot') drawTarotCardPNG(ctx, W, H);
    else if (spec === 'saju') drawSajuCardPNG(ctx, W, H);
    else if (spec === 'compat') drawCompatCardPNG(ctx, W, H);
    else if (spec === 'daily') drawDailyCardPNG(ctx, W, H);
    return canvas;
  }
  async function ensureFonts() {
    try {
      await document.fonts.ready;
      await Promise.all([
        document.fonts.load('700 64px "Gowun Batang"', '가나다2027'),
        document.fonts.load('400 40px "Noto Sans KR"', '가나다2027'),
        document.fonts.load('700 40px "Noto Sans KR"', '가나다2027'),
        document.fonts.load('500 40px "Noto Sans KR"', '가나다2027')
      ]);
    } catch (e) {}
  }
  function tarotCardSpec() { return 'tarot'; }
  function sajuCardSpec() { return 'saju'; }
  function compatCardSpec() { return 'compat'; }
  function dailyCardSpec() { return 'daily'; }

  async function cardDataURL(spec, format) {
    await ensureFonts();
    const W = 1080, H = format === 'story' ? 1920 : 1350;
    const cv = buildCardCanvas(spec, W, H);
    return cv.toDataURL('image/png');
  }
  async function cardBlob(spec, format) {
    await ensureFonts();
    const W = 1080, H = format === 'story' ? 1920 : 1350;
    const cv = buildCardCanvas(spec, W, H);
    return new Promise((res) => cv.toBlob((b) => res(b), 'image/png'));
  }
  async function downloadCard(spec, format) {
    const blob = await cardBlob(spec, format);
    if (!blob) { toast('이미지 생성에 실패했어요. 다시 시도해 주세요.'); return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const names = { tarot: '타로처방전', saju: '2027생존리포트', compat: '2027궁합영수증', daily: '오늘의처방' };
    a.href = url; a.download = `달빛아카이브2027_${names[spec] || '결과'}_${state.tone === 'blunt' ? '팩폭' : '위로'}_${format === 'story' ? '스토리' : '피드'}.png`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(`PNG 카드를 저장했어요 (${format === 'story' ? '1080×1920' : '1080×1350'} · ${toneLabel()})`);
  }
  async function openCardModal(spec) {
    state.modalCard.spec = spec;
    const modal = $('#cardModal'); modal.hidden = false; document.body.classList.add('no-scroll');
    $('#cardPreview').innerHTML = '<p style="padding:30px;color:#63636B">카드를 만드는 중…</p>';
    const url = await cardDataURL(spec, 'feed');
    state.modalCard.imgUrl = url;
    $('#cardPreview').innerHTML = `<img src="${url}" alt="결과 카드 미리보기 (${toneLabel()})" />`;
  }
  async function regenerateModalCard() {
    const spec = state.modalCard.spec; if (!spec) return;
    const url = await cardDataURL(spec, 'feed');
    state.modalCard.imgUrl = url;
    const img = $('#cardPreview img'); if (img) img.src = url;
  }

  /* =========================================================
     모달 · 전역 이벤트
     ========================================================= */
  function closeModals() {
    $$('.modal').forEach((m) => { m.hidden = true; });
    document.body.classList.remove('no-scroll');
  }
  function bindGlobal() {
    document.addEventListener('click', (e) => {
      const tb = e.target.closest('.tone-switch [data-tone]');
      if (tb) { setTone(tb.dataset.tone); return; }
      const tab = e.target.closest('.tab'); if (tab) { switchTab(tab.dataset.tab); return; }
      const go = e.target.closest('.js-goto'); if (go) { switchTab(go.dataset.goto); return; }
      const mb = e.target.closest('[data-modal]'); if (mb) { const m = $('#modal' + mb.dataset.modal.charAt(0).toUpperCase() + mb.dataset.modal.slice(1)); if (m) { m.hidden = false; document.body.classList.add('no-scroll'); } return; }
      if (e.target.closest('[data-close-modal]')) { closeModals(); return; }
      if (e.target.classList && e.target.classList.contains('modal')) { closeModals(); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModals(); });
    $('#cardDlFeed').addEventListener('click', () => { if (state.modalCard.spec) downloadCard(state.modalCard.spec, 'feed'); });
    $('#cardDlStory').addEventListener('click', () => { if (state.modalCard.spec) downloadCard(state.modalCard.spec, 'story'); });
    window.addEventListener('hashchange', () => {
      const h = location.hash.replace('#', '');
      if (['tarot', 'saju', 'compat', 'daily'].includes(h) && h !== state.tab) switchTab(h, { scroll: false, silent: true });
    });
  }

  /* =========================================================
     딥링크 (?compat= / ?tarot= / ?saju= / ?daily=)
     ========================================================= */
  function applyDeepLink() {
    const p = new URLSearchParams(location.search);
    // 1) 궁합 코드
    if (p.get('compat')) {
      const inviter = SAJU.decodeCompatCode(p.get('compat'));
      if (inviter) { switchTab('compat', { scroll: false, silent: true }); openCompatAccept(inviter, false); return true; }
      toast('궁합 코드가 올바르지 않아요. 새 코드를 만들어 보세요.');
      switchTab('compat', { scroll: false, silent: true });
      return true;
    }
    // 2) 타로 공유
    if (p.get('tarot')) {
      const parts = String(p.get('tarot')).split('.');
      const mode = parts[0] === 'three' ? 'three' : 'one';
      const theme = TAROT.themes.some((t) => t.id === parts[1]) ? parts[1] : 'general';
      const toks = (parts[2] || '').split('-').map((s) => { const m = /^(\d{1,2})([ru])$/.exec(s); return m && TAROT.cards[Number(m[1])] ? { id: Number(m[1]), rev: m[2] === 'r' } : null; }).filter(Boolean);
      const need = mode === 'three' ? 3 : 1;
      if (toks.length === need) {
        state.tarot.mode = mode; state.tarot.theme = theme; state.tarot.picks = toks; state.tarot.phase = 'result';
        $$('#tarotModes .seg-btn').forEach((x) => x.classList.toggle('is-active', x.dataset.mode === mode));
        $$('#tarotThemes .chip').forEach((x) => x.classList.toggle('is-active', x.dataset.theme === theme));
        switchTab('tarot', { scroll: false, silent: true });
        renderTarotStage(true);
        return true;
      }
    }
    // 3) 생존 리포트 공유
    if (p.get('saju')) {
      const input = parseSajuParam(p.get('saju'));
      if (input) {
        state.saju = SAJU.compute(input); state.sajuSelMonth = state.saju.goodMonths[0] || 3;
        switchTab('saju', { scroll: false, silent: true });
        renderSajuResult();
        return true;
      }
    }
    // 4) 오늘의 처방
    if (p.get('daily')) {
      const parts = String(p.get('daily')).split('.');
      const type = parts[0] === 'stars' ? 'stars' : 'animals';
      const idx = parseInt(parts[1], 10);
      state.daily.type = type; state.daily.sel = (idx >= 0 && idx < 12) ? idx : null; state.daily.dateKey = dateKeyOf();
      $$('#dailyTypeTabs .seg-btn').forEach((x) => x.classList.toggle('is-active', x.dataset.type === type));
      switchTab('daily', { scroll: false, silent: true });
      renderDailyGrid(); renderDailyDetail();
      return true;
    }
    // 5) 해시 탭
    const h = location.hash.replace('#', '');
    if (['saju', 'compat', 'daily'].includes(h)) { switchTab(h, { scroll: false, silent: true }); return true; }
    return false;
  }

  /* =========================================================
     초기화
     ========================================================= */
  function applyConfig() {
    const bn = $('#brandName'), bs = $('#brandSuffix');
    if (bn && CFG.brandName) bn.textContent = CFG.brandName;
    if (bs && CFG.brandSuffix) bs.textContent = CFG.brandSuffix;
    $$('.js-contact').forEach((el) => { if (CFG.contactEmail) el.textContent = CFG.contactEmail; });
  }

  function init() {
    applyConfig();
    renderHeroArt();
    bindGlobal();
    bindTarot();
    initSajuForm();
    initCompat();
    bindCompatResultActions();
    bindDaily();
    initAds();
    renderTarotStage();
    renderDailyGrid();
    renderDailyDetail();
    const linked = applyDeepLink();
    if (!linked) {
      const h = location.hash.replace('#', '');
      if (['saju', 'compat', 'daily'].includes(h)) switchTab(h, { scroll: false, silent: true });
    }
    // 탭 전환 시 톤 버튼 동기화(이미 렌더된 것 포함)
    $$('.tone-switch .tone-btn').forEach((b) => { const on = b.dataset.tone === state.tone; b.classList.toggle('is-active', on); });
    // ?compat= 진입 시 헤더/타이틀 등 그대로 유지
    document.documentElement.dataset.appReady = '1';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 테스트/디버그용 공개 API */
  window.MoonlitApp = {
    state: state,
    switchTab: switchTab,
    setTone: setTone,
    renderTarotStage: renderTarotStage,
    cardDataURL: cardDataURL,
    cardBlob: cardBlob,
    downloadCard: downloadCard,
    openCardModal: openCardModal,
    computeSaju: function (input) { return SAJU.compute(input); },
    computeCompat: function (a, b) { return SAJU.computeCompat(a, b); },
    encodeCompatCode: SAJU.encodeCompatCode,
    decodeCompatCode: SAJU.decodeCompatCode,
    openCompatAccept: openCompatAccept,
    tarotShareURL: tarotShareURL,
    sajuShareURL: sajuShareURL
  };
})();
