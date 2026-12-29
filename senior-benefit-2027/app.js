/* =========================================================
   2027 어르신 혜택 계산기 — app.js
   100% 클라이언트 사이드 (서버·개인정보 저장 없음)
   ========================================================= */
(function () {
  "use strict";

  var CONFIG = window.SENIOR_CONFIG || {};
  var BENEFITS = window.SENIOR_BENEFITS || [];
  var REGIONS = window.SENIOR_REGIONS || [];
  var ADS = window.ADS_CONFIG || {};

  var CATEGORIES = {
    cash: { name: "현금·연금", icon: "💰" },
    health: { name: "병원·건강", icon: "🩺" },
    living: { name: "생활비·요금", icon: "🔥" },
    culture: { name: "교통·문화", icon: "🚇" }
  };

  var HOUSEHOLD_LABEL = { solo: "혼자 살아요", couple: "부부가 같이 살아요" };
  var INCOME_LABEL = {
    recipient: "기초연금을 이미 받아요",
    low: "소득·재산이 적은 편",
    unknown: "잘 모르겠어요",
    high: "평균 이상·해당 안 돼요"
  };
  var INCOME_SHORT = {
    recipient: "기초연금 수령 중",
    low: "소득·재산 적은 편",
    unknown: "소득 잘 모름",
    high: "평균 이상·해당 안 됨"
  };

  var STORAGE_FONT = "senior2027.font";
  var STORAGE_CHECKS = "senior2027.checks";

  var state = {
    font: "normal",
    step: 1,
    answers: { birthYear: null, household: null, region: null, income: null },
    result: null,
    filter: "all",
    query: ""
  };

  var lastFocus = null;
  var toastTimer = null;

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function escapeHTML(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function escapeAttr(s) { return escapeHTML(s).replace(/`/g, "&#96;"); }

  function getBenefit(id) {
    for (var i = 0; i < BENEFITS.length; i++) if (BENEFITS[i].id === id) return BENEFITS[i];
    return null;
  }
  function getRegion(id) {
    for (var i = 0; i < REGIONS.length; i++) if (REGIONS[i].id === id) return REGIONS[i];
    return null;
  }

  function loadChecks() {
    try { return JSON.parse(localStorage.getItem(STORAGE_CHECKS) || "{}") || {}; } catch (e) { return {}; }
  }
  function saveChecks(obj) {
    try { localStorage.setItem(STORAGE_CHECKS, JSON.stringify(obj)); } catch (e) { /* ignore */ }
  }

  function showToast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-show"); }, 3200);
  }

  function formatMan(n) {
    n = Math.round(Number(n) || 0);
    if (!n) return "0만원";
    var man = Math.round(n / 10000);
    if (man >= 10000) {
      var eok = Math.floor(man / 10000);
      var rem = man % 10000;
      return rem ? eok + "억 " + rem.toLocaleString("ko-KR") + "만원" : eok + "억원";
    }
    return man.toLocaleString("ko-KR") + "만원";
  }

  function formatWon(n) {
    return (Math.round(Number(n) || 0)).toLocaleString("ko-KR") + "원";
  }

  function phoneDigits(s) { return String(s || "").replace(/[^0-9+]/g, ""); }

  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) { /* ignore */ }
      ta.remove();
      showToast(okMsg || "복사했어요");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(okMsg || "복사했어요"); }, fallback);
    } else {
      fallback();
    }
  }

  /* ---------- font size ---------- */
  function applyFont(size, save) {
    if (!CONFIG.fontSizes || !CONFIG.fontSizes[size]) size = "normal";
    state.font = size;
    document.documentElement.setAttribute("data-font", size);
    $$(".font-btn").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-font-size") === size ? "true" : "false");
    });
    if (save !== false) {
      try { localStorage.setItem(STORAGE_FONT, size); } catch (e) { /* ignore */ }
    }
  }

  /* ---------- KST date / D-day ---------- */
  function kstTodayUTC() {
    var now = new Date();
    var kst = new Date(now.getTime() + 9 * 3600 * 1000);
    return Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate());
  }
  function daysUntil(dateStr) {
    if (!dateStr) return null;
    var p = dateStr.split("-").map(Number);
    return Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - kstTodayUTC()) / 86400000);
  }
  function formatReminderDate(localStr) {
    var m = String(localStr).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!m) return "";
    return m[1] + "년 " + Number(m[2]) + "월 " + Number(m[3]) + "일 오전 " + Number(m[4]) + "시";
  }

  /* ---------- alert banner ---------- */
  var ALERTS = [
    {
      id: "energyVoucher",
      kicker: "마감 임박",
      deadline: "2026-12-31",
      dateText: "2026.12.31(목)까지",
      title: "에너지바우처 신청 마감",
      sub: "1인 29만 5,200원~ · 기초생활수급 노인 세대"
    },
    {
      id: "seniorJobs",
      kicker: "집중모집 마감",
      deadline: "2026-12-24",
      dateText: "집중모집 2026.11.27~12.24 마감",
      title: "2027년 노인일자리 모집",
      sub: "추가모집·대기는 거주지 주민센터에 확인"
    },
    {
      id: "basicPension",
      kicker: "연중 상시",
      deadline: null,
      dateText: "연중 상시 · 생일 1개월 전부터",
      title: "기초연금 신청",
      sub: "1~3월 월 최대 34만 9,700원 (4월 개편안 심사 중)"
    },
    {
      id: "vaccines",
      kicker: "접종 중",
      deadline: "2027-04-30",
      dateText: "2027.4.30(금)까지 · 65세 이상",
      title: "독감·폐렴구균 무료접종",
      sub: "독감 매년 1번 · 폐렴구균 평생 1번 무료"
    }
  ];

  function alertBadge(alert) {
    var days = daysUntil(alert.deadline);
    if (days === null) return { cls: "is-open", text: alert.kicker };
    if (days < 0) {
      if (alert.id === "seniorJobs") return { cls: "is-done", text: "마감 · 추가모집 확인" };
      return { cls: "is-done", text: "마감 (D+" + Math.abs(days) + ")" };
    }
    if (days === 0) return { cls: "is-urgent", text: "오늘 마감" };
    if (days <= 7) return { cls: "is-urgent", text: "마감 임박 D-" + days };
    return { cls: "is-open", text: "접수 중 D-" + days };
  }

  function renderAlerts() {
    var list = $("#alertList");
    if (!list) return;
    list.innerHTML = ALERTS.map(function (a) {
      var badge = alertBadge(a);
      var b = getBenefit(a.id);
      var icon = b ? b.icon : "📅";
      return (
        '<article class="alert-card" role="listitem" data-alert="' + escapeAttr(a.id) + '">' +
          '<div class="alert-card-top">' +
            '<span class="alert-badge ' + badge.cls + '">' + escapeHTML(badge.text) + "</span>" +
          "</div>" +
          '<h3 class="alert-title">' + icon + " " + escapeHTML(a.title) + "</h3>" +
          '<p class="alert-info"><strong class="alert-date">' + escapeHTML(a.dateText) + "</strong> " + escapeHTML(a.sub) + "</p>" +
          '<div class="alert-actions">' +
            '<button type="button" class="btn btn-green" data-action="ics" data-benefit="' + escapeAttr(a.id) + '">📅 알림 저장</button>' +
            '<button type="button" class="btn btn-outline" data-action="alert-detail" data-benefit="' + escapeAttr(a.id) + '">혜택 보기</button>' +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  /* ---------- amount / eligibility / estimate ---------- */
  function amountFor(b, ctx) {
    if (b.amountTable) {
      var key = ctx && ctx.household === "couple" ? "couple" : "solo";
      return b.amountTable[key];
    }
    return b.amount;
  }

  function eligibilityFor(id, ctx, age) {
    var inc = ctx.income;
    switch (id) {
      case "basicPension":
        if (age < 65) return { applicable: false, conditional: false, reason: "만 65세 생일이 지나면 신청할 수 있어요." };
        if (inc === "high") return { applicable: false, conditional: false, reason: "소득·재산 기준을 넘으면 받기 어려워요." };
        return { applicable: true, conditional: false };
      case "seniorJobs":
        if (age >= 65) return { applicable: true, conditional: false };
        if (age >= 60) return { applicable: false, conditional: true, reason: "60세 이상은 공동체사업단·취업지원 일부에 참여할 수 있어요." };
        return { applicable: false, conditional: false };
      case "basicLivelihood":
        if (inc === "low") return { applicable: true, conditional: false };
        if (inc === "unknown") return { applicable: false, conditional: true, reason: "소득·재산이 기준 이하인지 확인해 보세요." };
        return { applicable: false, conditional: false };
      case "energyVoucher":
        if (age >= 60 && inc === "low") return { applicable: true, conditional: false };
        if (age >= 60 && inc === "unknown") return { applicable: false, conditional: true, reason: "기초생활수급자 중 노인 등이 있는 세대만 받아요." };
        return { applicable: false, conditional: false };
      case "telecom":
        if (age >= 65 && inc === "recipient") return { applicable: true, conditional: false };
        if (age >= 65 && (inc === "low" || inc === "unknown")) return { applicable: false, conditional: true, reason: "기초연금을 받게 되면 신청할 수 있어요." };
        return { applicable: false, conditional: false };
      case "healthCheckup":
        if (age < 20) return { applicable: false, conditional: false };
        if (ctx.birthYear % 2 === 1) return { applicable: true, conditional: false };
        return { applicable: false, conditional: false, reason: "2027년은 짝수년생 차례가 아니에요. (2028년 검진)" };
      case "dental":
        return { applicable: age >= 65, conditional: false, reason: age < 65 ? "만 65세 생일이 지나면 건강보험이 적용돼요." : "" };
      case "dementia":
        return { applicable: age >= 60, conditional: false };
      case "vaccines":
        return { applicable: age >= 65, conditional: false };
      case "subway":
        if (ctx.region === "daegu") {
          if (age >= 69) return { applicable: true, conditional: false };
          if (age >= 65) return { applicable: false, conditional: false, reason: "대구는 2027년 만 69세 이상부터 도시철도 무료예요." };
          return { applicable: false, conditional: false };
        }
        return { applicable: age >= 65, conditional: false };
      case "train":
        return { applicable: age >= 65, conditional: false };
      case "palaces":
        return { applicable: age >= 65, conditional: false };
      case "parks":
        return { applicable: age >= 60, conditional: false };
      case "cinema":
        return { applicable: age >= 65, conditional: false };
      default:
        return { applicable: false, conditional: false };
    }
  }

  function estimateFor(id, ctx, age, elig) {
    var couple = ctx.household === "couple";
    var inc = ctx.income;
    var counts = elig.applicable || elig.conditional;
    if (!counts) return { confirmed: 0, max: 0 };
    switch (id) {
      case "basicPension": {
        return {
          confirmed: couple ? 1733100 : 1076370,
          max: couple ? 7889100 : 4496370,
          confirmedLabel: couple ? "기초연금 1~3월 부부 합계(물가 소급 포함)" : "기초연금 1~3월(물가 소급 포함)",
          maxLabel: couple ? "기초연금 4월 개편안(하위 30% 부부, 국회 심사 중)" : "기초연금 4월 개편안(하위 30%, 국회 심사 중)"
        };
      }
      case "seniorJobs": {
        if (age < 65) return { confirmed: 0, max: 0 };
        return {
          confirmed: 3190000,
          max: 7700000,
          confirmedLabel: "노인일자리 공익활동형(월 29만원×11개월)",
          maxLabel: "노인일자리 역량활용형(월 77만원×10개월)"
        };
      }
      case "basicLivelihood": {
        return { confirmed: 0, max: couple ? 17205672 : 10506396, maxLabel: "생계급여 최대(" + (couple ? "2인" : "1인") + ")" };
      }
      case "energyVoucher": {
        return { confirmed: 0, max: couple ? 407500 : 295200, maxLabel: "에너지바우처 2026년 기준(" + (couple ? "2인" : "1인") + ")" };
      }
      case "telecom": {
        if (age < 65) return { confirmed: 0, max: 0 };
        return {
          confirmed: inc === "recipient" ? 145200 : 0,
          max: 145200,
          confirmedLabel: "통신요금 감면(월 12,100원×12개월)",
          maxLabel: "통신요금 감면(기초연금 수급 시 월 12,100원×12개월)"
        };
      }
      case "dementia": {
        if (inc === "high") return { confirmed: 0, max: 0 };
        return { confirmed: 0, max: 360000, maxLabel: "치매치료관리비(월 최대 3만원×12개월)" };
      }
      default:
        return { confirmed: 0, max: 0 };
    }
  }

  function calculate() {
    var ctx = {
      birthYear: Number(state.answers.birthYear),
      household: state.answers.household,
      region: state.answers.region,
      income: state.answers.income
    };
    var age = 2027 - ctx.birthYear;
    var items = BENEFITS.map(function (b) {
      var elig = eligibilityFor(b.id, ctx, age);
      var est = estimateFor(b.id, ctx, age, elig);
      return {
        b: b,
        elig: elig,
        amount: amountFor(b, ctx),
        estimate: est
      };
    });
    var applicable = items.filter(function (it) { return it.elig.applicable; });
    var conditional = items.filter(function (it) { return it.elig.conditional && !it.elig.applicable; });

    var confirmedTotal = 0;
    var maxTotal = 0;
    var confirmedList = [];
    var maxList = [];
    items.forEach(function (it) {
      if (!(it.elig.applicable || it.elig.conditional)) return;
      var e = it.estimate;
      if (it.elig.applicable && e.confirmed > 0) {
        confirmedTotal += e.confirmed;
        confirmedList.push({ label: e.confirmedLabel || it.b.title, amount: e.confirmed });
      }
      if (e.max > 0) {
        var extra = Math.max(0, e.max - (it.elig.applicable ? e.confirmed : 0));
        if (extra > 0) {
          maxTotal += extra;
          maxList.push({ label: e.maxLabel || it.b.title, amount: extra });
        }
      }
    });
    maxTotal += confirmedTotal;

    var future = [];
    if (age < 65) {
      future = BENEFITS.filter(function (b) {
        if (items.some(function (it) { return it.b.id === b.id && it.elig.applicable; })) return false;
        var at65 = eligibilityFor(b.id, ctx, 65);
        return at65.applicable;
      });
    }

    return {
      ctx: ctx,
      age: age,
      region: getRegion(ctx.region),
      items: items,
      applicable: applicable,
      conditional: conditional,
      confirmedTotal: confirmedTotal,
      maxTotal: maxTotal,
      confirmedList: confirmedList,
      maxList: maxList,
      future: future
    };
  }

  /* ---------- card rendering ---------- */
  function linkChipHTML(link, region) {
    var url = link.url;
    var label = link.label;
    if (link.region) {
      if (region) {
        url = region.subwayUrl || region.portal;
        label = region.subwayUrlLabel || region.portalLabel || link.label;
      } else {
        url = "https://news.seoul.go.kr/traffic/archives/1791";
        label = "서울시 우대용 교통카드 안내 (지역을 고르면 내 지역 안내로 바뀌어요)";
      }
    }
    if (!url) return "";
    return '<a class="link-chip" href="' + escapeAttr(url) + '" target="_blank" rel="noopener noreferrer">' +
      "<span>" + escapeHTML(label) + '</span><span class="arrow" aria-hidden="true">↗</span></a>';
  }

  function primaryLinkFor(b, region) {
    var primary = null;
    for (var i = 0; i < b.links.length; i++) if (b.links[i].primary) { primary = b.links[i]; break; }
    if (!primary) primary = b.links[0];
    if (primary && primary.region) {
      if (region) {
        return { url: region.subwayUrl || region.portal, label: region.subwayUrlLabel || region.portalLabel || primary.label };
      }
      return { url: "https://news.seoul.go.kr/traffic/archives/1791", label: "서울시 우대용 교통카드 안내" };
    }
    return { url: primary.url, label: primary.label };
  }

  function docsHTML(b, checks) {
    return b.docs.map(function (doc, i) {
      var key = b.id + "-" + i;
      var checked = checks && checks[key] ? " checked" : "";
      return '<label class="doc-check"><input type="checkbox" data-check-key="' + escapeAttr(key) + '"' + checked + "><span>" + escapeHTML(doc) + "</span></label>";
    }).join("");
  }

  function detailsHTML(b, item, opts, region, checks) {
    var docs = docsHTML(b, checks);
    var cautions = b.cautions.map(function (c) { return "<li>" + escapeHTML(c) + "</li>"; }).join("");
    var links = b.links.map(function (l) { return linkChipHTML(l, region); }).join("");
    var sources = b.sources.map(function (s) {
      return '<li><a href="' + escapeAttr(s.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(s.label) + "</a></li>";
    }).join("");
    var regionBlock = "";
    if (b.id === "subway" && region) {
      regionBlock = '<div class="detail-block"><h4>📍 ' + escapeHTML(region.name) + " 안내</h4><p>" + escapeHTML(region.subwayNote || "") + "</p></div>";
    }
    return (
      '<div class="detail-block"><p>' + escapeHTML(b.explain) + "</p></div>" +
      '<div class="detail-block"><h4>신청 방법</h4><p>' + escapeHTML(b.how) + "</p></div>" +
      '<div class="detail-block"><h4>📋 준비물</h4><div class="doc-list">' + docs + "</div></div>" +
      '<div class="detail-block"><h4>⚠️ 꼭 알아두세요</h4><ul class="caution-list">' + cautions + "</ul></div>" +
      regionBlock +
      '<div class="detail-block"><h4>공식 안내</h4><div class="link-list">' + links + "</div></div>" +
      '<div class="detail-block"><button type="button" class="btn btn-outline btn-ics" data-action="ics" data-benefit="' + escapeAttr(b.id) + '">📅 내 휴대폰 알림 저장 (.ics)</button></div>' +
      '<div class="detail-block"><h4>출처 · 기준일</h4><ul class="source-list">' + sources + "</ul>" +
        '<p class="checked">확인일: ' + escapeHTML(CONFIG.updatedLabel || "2026년 12월 25일 기준") + " · " + escapeHTML(b.statusDetail) + "</p></div>"
    );
  }

  function cardHTML(item, opts) {
    opts = opts || {};
    var b = item.b;
    var prefix = opts.prefix || "card";
    var region = opts.region || null;
    var checks = loadChecks();
    var amount = item.amount || amountFor(b, null);
    var statusClass = b.status === "confirmed_2027" ? "badge-confirmed" : "badge-ref";
    var detailsId = prefix + "-details-" + b.id;
    var attrs = opts.attrs || "";
    var conditionalBadge = item.elig && item.elig.conditional && !item.elig.applicable ? '<span class="badge badge-conditional">조건부</span>' : "";
    var eligNote = item.elig && item.elig.reason && !item.elig.applicable ? '<p class="elig-note">' + escapeHTML(item.elig.reason) + "</p>" : "";

    return (
      '<article class="benefit-card" id="' + escapeAttr(prefix + "-" + b.id) + '" data-benefit="' + escapeAttr(b.id) + '"' + attrs + ">" +
        '<div class="card-head">' +
          '<div class="card-icon" aria-hidden="true">' + b.icon + "</div>" +
          '<div class="card-title-wrap">' +
            '<h3 class="card-title">' + escapeHTML(b.title) + "</h3>" +
            '<span class="badge ' + statusClass + '">' + escapeHTML(b.statusText) + "</span>" +
            conditionalBadge +
          "</div>" +
        "</div>" +
        '<div class="amount-line">' +
          '<span class="line-label">얼마 받나</span>' +
          '<strong class="amount-value"><span class="amount-pre">' + escapeHTML(amount.label) + "</span> " + escapeHTML(amount.value) + "</strong>" +
          (amount.sub ? '<span class="amount-sub">' + escapeHTML(amount.sub) + "</span>" : "") +
        "</div>" +
        '<p class="who-line"><span class="line-label">누가 받나</span> <span>' + escapeHTML(b.who) + "</span></p>" +
        eligNote +
        '<div class="card-actions">' +
          '<button type="button" class="btn btn-orange btn-apply" data-action="apply" data-benefit="' + escapeAttr(b.id) + '">신청하러 가기</button>' +
          '<a class="btn btn-green btn-call" href="tel:' + escapeAttr(phoneDigits(b.phone.number)) + '" data-action="call" data-benefit="' + escapeAttr(b.id) + '">전화 문의하기</a>' +
        "</div>" +
        '<button type="button" class="details-toggle" data-action="toggle-details" aria-expanded="false" aria-controls="' + escapeAttr(detailsId) + '">준비물·자세히 보기 <span class="chev" aria-hidden="true">▾</span></button>' +
        '<div class="card-details" id="' + escapeAttr(detailsId) + '" hidden>' + detailsHTML(b, item, opts, region, checks) + "</div>" +
      "</article>"
    );
  }

  /* ---------- results ---------- */
  function renderResults(result, opts) {
    opts = opts || {};
    state.result = result;
    var ctx = result.ctx;
    var region = result.region;
    var age = result.age;

    $("#resultContext").textContent =
      ctx.birthYear + "년생 (2027년 만 " + age + "세) · " + (region ? region.name : "") + " · " +
      HOUSEHOLD_LABEL[ctx.household] + " · " + INCOME_SHORT[ctx.income];

    $("#resultCount").textContent = String(result.applicable.length);
    $("#sumConfirmed").textContent = "연 약 " + formatMan(result.confirmedTotal);
    $("#sumMax").textContent = "연 약 " + formatMan(result.maxTotal);
    $("#sumNote").textContent =
      "확정·현행 금액은 2027년 확정·현행 기준만 더한 값이에요(기초연금은 1~3월분만 포함). ‘최대’에는 4월 기초연금 개편안(국회 심사 중)과 생계급여·에너지바우처 같은 조건부 혜택을 넣었어요. 실제 금액은 소득·재산과 이용량에 따라 달라져요.";

    // breakdown
    var bd = "";
    if (result.confirmedList.length) {
      bd += "<h4>확정·현행 기준에 넣은 금액</h4><ul>" + result.confirmedList.map(function (x) {
        return "<li>" + escapeHTML(x.label) + " <strong>" + escapeHTML(formatWon(x.amount)) + "</strong></li>";
      }).join("") + "</ul>";
    }
    if (result.maxList.length) {
      bd += "<h4>‘최대’에 더한 금액 (조건 충족·국회 통과 가정)</h4><ul>" + result.maxList.map(function (x) {
        return "<li>" + escapeHTML(x.label) + " <strong>" + escapeHTML(formatWon(x.amount)) + "</strong></li>";
      }).join("") + "</ul>";
    }
    if (!bd) bd = "<p>현금으로 계산된 혜택이 없어요. 무료 혜택은 아래 카드에서 확인하세요.</p>";
    $("#sumBreakdown").innerHTML = bd;

    // notices
    var notices = [];
    notices.push("‘2027 확정’은 2026년 12월 25일까지 발표된 공식 자료 기준이에요. 12월 29일 국회 본회의(기초연금 개편안)와 12월 31일 고시 결과에 따라 달라질 수 있어요.");
    if (age < 65) {
      var futureNames = result.future.map(function (b) { return b.title; });
      notices.push("2027년에는 만 " + age + "세예요. 만 65세 생일이 지나면 " + (futureNames.length ? futureNames.join(", ") + " 등 " + futureNames.length + "가지 혜택이 더해져요." : "더 많은 혜택을 받을 수 있어요."));
    }
    if (ctx.birthYear % 2 === 0) {
      notices.push("2027년 국가건강검진은 홀수년생 차례예요. " + ctx.birthYear + "년생은 2028년에 받아요. (사무직이 아닌 직장가입자는 해마다 받아요.)");
    }
    if (region && region.id === "daegu" && age >= 65 && age < 69) {
      notices.push("대구는 2027년 도시철도 무료가 만 69세 이상부터예요. (시내버스는 만 71세 이상) 다른 혜택은 그대로 확인하세요.");
    }
    $("#resultNotices").innerHTML = notices.length
      ? '<div class="notice-box"><ul>' + notices.map(function (n) { return "<li>" + escapeHTML(n) + "</li>"; }).join("") + "</ul></div>"
      : "";

    // conditional + categories
    var html = "";
    if (result.conditional.length) {
      html += '<div class="conditional-box">' +
        "<h3>조건을 채우면 받을 수 있어요 (" + result.conditional.length + "가지)</h3>" +
        "<p>아래 혜택은 소득·재산 기준을 확인하거나 기초연금을 받게 되면 신청할 수 있어요. ‘챙길 수 있는 혜택’ 숫자에는 넣지 않았어요.</p>" +
        result.conditional.map(function (it, idx) {
          it.amount = amountFor(it.b, ctx);
          return cardHTML(it, { prefix: "cond" + idx, region: region });
        }).join("") +
      "</div>";
    }

    var order = ["cash", "health", "living", "culture"];
    order.forEach(function (cat) {
      var list = result.applicable.filter(function (it) { return it.b.category === cat; });
      if (!list.length) return;
      html += '<section class="result-group" aria-label="' + escapeAttr(CATEGORIES[cat].name) + '">' +
        '<div class="group-head"><h3>' + CATEGORIES[cat].icon + " " + escapeHTML(CATEGORIES[cat].name) + "</h3>" +
        '<span class="group-count">' + list.length + "가지</span></div>" +
        list.map(function (it) { return cardHTML(it, { prefix: "res", region: region }); }).join("") +
      "</section>";
    });
    $("#resultContent").innerHTML = html;

    // regional box
    if (region) {
      $("#regionalBox").innerHTML =
        "<h3>📍 " + escapeHTML(region.short) + " 어르신 혜택 더 보기</h3>" +
        "<p>지역마다 <strong>시내버스 무료·할인, 목욕비, 틀니·임플란트 지원, 어르신 교통카드</strong> 같은 자체 사업이 있어요. 아래에서 " + escapeHTML(region.name) + " 안내를 확인하거나, 가까운 주민센터에 물어보세요.</p>" +
        '<a class="btn btn-outline btn-block" href="' + escapeAttr(region.portal) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(region.portalLabel || region.name + " 누리집") + ' <span aria-hidden="true">↗</span></a>';
    } else {
      $("#regionalBox").innerHTML = "";
    }

    // show results view
    $("#hero").hidden = true;
    $("#alertBanner").hidden = true;
    $("#calculator").hidden = true;
    $("#results").hidden = false;

    if (opts.scroll !== false) scrollToEl($("#results"), false);
    updateUrl();
  }

  function showCalculator() {
    $("#results").hidden = true;
    $("#hero").hidden = false;
    $("#alertBanner").hidden = false;
    $("#calculator").hidden = false;
    goStep(state.step || 3);
    scrollToEl($("#calculator"), true);
  }

  function scrollToEl(el, smooth) {
    if (!el) return;
    var header = $(".site-header");
    var off = (header ? header.getBoundingClientRect().height : 0) + 10;
    var y = el.getBoundingClientRect().top + window.pageYOffset - off;
    window.scrollTo({ top: Math.max(0, y), behavior: smooth ? "smooth" : "instant" });
  }

  function updateUrl() {
    if (!state.result) return;
    try {
      var ctx = state.result.ctx;
      var url = new URL(window.location.href);
      url.search = "";
      url.searchParams.set("y", ctx.birthYear);
      url.searchParams.set("h", ctx.household);
      url.searchParams.set("r", ctx.region);
      url.searchParams.set("i", ctx.income);
      url.hash = "";
      history.replaceState(null, "", url.toString());
    } catch (e) { /* ignore */ }
  }

  /* ---------- calculator steps ---------- */
  function goStep(n) {
    n = Number(n);
    if (n < 1 || n > 3) return;
    state.step = n;
    $$(".step-panel").forEach(function (p) {
      p.hidden = Number(p.getAttribute("data-step")) !== n;
    });
    $("#progressText").textContent = n + " / 3";
    $$(".progress-dots .dot").forEach(function (d) {
      d.classList.toggle("is-active", Number(d.getAttribute("data-dot")) <= n);
    });
  }

  function setFieldError(id, msg) {
    var el = $(id);
    if (!el) return;
    if (msg) { el.textContent = msg; el.hidden = false; }
    else { el.textContent = ""; el.hidden = true; }
  }

  function validateBirth() {
    var raw = ($("#birthYear").value || "").replace(/\D/g, "");
    var y = Number(raw);
    if (raw.length !== 4 || !y) return { ok: false, msg: "태어난 해 4자리를 넣어 주세요. (예: 1960)" };
    if (y > 1967) return { ok: false, msg: "2027년에 만 60세 미만이면 이 계산기의 대상이 아니에요. 1967년생 이상(만 60세 이상)만 이용할 수 있어요." };
    if (y < 1920) return { ok: false, msg: "출생연도를 다시 확인해 주세요. (1920년~1967년)" };
    return { ok: true, year: y };
  }

  function updateBirthHint() {
    var raw = ($("#birthYear").value || "").replace(/\D/g, "");
    var y = Number(raw);
    var hint = $("#birthHint");
    if (raw.length === 4 && y >= 1920 && y <= 1967) {
      hint.textContent = y + "년생이면 2027년에 만 " + (2027 - y) + "세예요.";
    } else {
      hint.textContent = "예: 1960년생이면 2027년에 만 67세예요.";
    }
  }

  function stepNext() {
    if (state.step === 1) {
      var v = validateBirth();
      if (!v.ok) { setFieldError("#birthError", v.msg); $("#birthYear").focus(); return; }
      setFieldError("#birthError", "");
      state.answers.birthYear = v.year;
      goStep(2);
      return;
    }
    if (state.step === 2) {
      var h = $('input[name="household"]:checked');
      var r = $("#region").value;
      var msgs = [];
      if (!h) msgs.push("가구 형태를 골라 주세요.");
      if (!r) msgs.push("사는 지역을 골라 주세요.");
      if (msgs.length) { setFieldError("#step2Error", msgs.join(" ")); return; }
      setFieldError("#step2Error", "");
      state.answers.household = h.value;
      state.answers.region = r;
      goStep(3);
      return;
    }
    if (state.step === 3) {
      var inc = $('input[name="income"]:checked');
      if (!inc) { setFieldError("#step3Error", "가장 비슷한 것을 하나 골라 주세요."); return; }
      setFieldError("#step3Error", "");
      state.answers.income = inc.value;
      calculateAndShow();
    }
  }

  function calculateAndShow(opts) {
    state.step = 3;
    var result = calculate();
    renderResults(result, opts || {});
  }

  /* ---------- apply modal ---------- */
  function openApplyModal(id) {
    var b = getBenefit(id);
    if (!b) return;
    var region = state.result ? state.result.region : null;
    var ctx = state.result ? state.result.ctx : null;
    var amount = amountFor(b, ctx);
    var primary = primaryLinkFor(b, region);
    var checks = loadChecks();
    var docs = docsHTML(b, checks);
    var cautions = b.cautions.filter(function (c) {
      return c.indexOf("계좌 비밀번호") === -1 && c.indexOf("온라인이 어려우시면") === -1;
    }).map(function (c) { return "<li>" + escapeHTML(c) + "</li>"; }).join("");
    var alt = "";
    if (b.phone2) {
      alt = '<p class="alt-phone">다른 상담번호: <a href="tel:' + escapeAttr(phoneDigits(b.phone2.number)) + '">' + escapeHTML(b.phone2.number) + " " + escapeHTML(b.phone2.label) + "</a></p>";
    }
    var regionNote = "";
    if (b.id === "subway") {
      regionNote = region
        ? "내 지역(" + region.name + ") 안내로 연결됩니다. " + (region.subwayNote || "")
        : "지역을 고르면 내 지역 안내로 바뀌어요. 지금은 서울 기준 안내예요.";
    }

    $("#applyModalBody").innerHTML =
      '<p class="modal-kicker">' + b.icon + " " + escapeHTML(b.statusText) + "</p>" +
      '<h2 class="modal-title" id="applyModalTitle">' + escapeHTML(b.title) + " 신청 전 이것만 챙기세요!</h2>" +
      '<div class="modal-amount"><span>' + escapeHTML(amount.label) + "</span><strong>" + escapeHTML(amount.value) + "</strong>" +
        (amount.sub ? "<small>" + escapeHTML(amount.sub) + "</small>" : "") + "</div>" +
      '<p class="modal-status">' + escapeHTML(b.statusDetail) + "</p>" +
      '<section class="modal-section">' +
        "<h3>📋 미리 챙기실 서류</h3>" +
        '<p class="section-help">준비한 것에 체크해 보세요. 주민센터에 가면 대부분 양식을 받을 수 있어요.</p>' +
        '<div class="doc-checks">' + docs + "</div>" +
      "</section>" +
      '<section class="modal-section">' +
        "<h3>⚠️ 꼭 알아두실 유의사항</h3>" +
        '<ul class="caution-list">' + cautions + "</ul>" +
        '<div class="scam-box">🚨 문자·전화로 계좌 비밀번호나 인증번호(OTP)를 묻는 곳은 사기입니다. 절대 알려주지 마세요.</div>' +
        '<p class="help-box">💡 온라인이 어려우시면 가까운 주민센터를 방문하거나 전화로 물어보셔도 됩니다.</p>' +
      "</section>" +
      '<section class="modal-section">' +
        "<h3>📅 잊지 않게 알림 받기</h3>" +
        "<p class=\"section-help\">캘린더 파일(.ics)을 내려받아 열면 <strong>하루 전 오전 9시</strong>에 알려드려요. " +
          (b.id === "energyVoucher" || b.id === "vaccines" ? "이 알림은 공식 마감일이에요." : "이 알림은 공식 마감일이 아니라 미리 확인해 보시라고 넣어드리는 알림이에요.") +
        "</p>" +
        '<button type="button" class="btn btn-outline btn-ics" data-action="ics" data-benefit="' + escapeAttr(b.id) + '">📅 내 휴대폰 알림 저장 (.ics)</button>' +
      "</section>" +
      alt +
      '<p class="modal-foot">새 창으로 공식 사이트가 열립니다.<br>' + escapeHTML(primary.label) + (regionNote ? "<br>" + escapeHTML(regionNote) : "") + "</p>";

    $("#applyModalFooter").innerHTML =
      '<a class="btn btn-orange" id="applyPrimaryLink" href="' + escapeAttr(primary.url) + '" target="_blank" rel="noopener noreferrer">준비됐어요 · 신청 사이트 열기</a>' +
      '<div class="footer-row">' +
        '<a class="btn btn-green" href="tel:' + escapeAttr(phoneDigits(b.phone.number)) + '">전화해서 물어보기 (' + escapeHTML(b.phone.number) + ")</a>" +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">닫기</button>' +
      "</div>";

    openModal("applyModal");
  }

  /* ---------- modals ---------- */
  function openModal(id) {
    lastFocus = document.activeElement;
    var el = document.getElementById(id);
    if (!el) return;
    el.hidden = false;
    document.body.classList.add("modal-open");
    var modal = $(".modal", el);
    if (modal) {
      modal.scrollTop = 0;
      var body = $(".modal-body", modal);
      if (body) body.scrollTop = 0;
      setTimeout(function () { try { modal.focus({ preventScroll: true }); } catch (e) { modal.focus(); } }, 20);
    }
  }

  function closeModals() {
    var open = $$(".modal-backdrop").filter(function (el) { return !el.hidden; });
    if (!open.length) return;
    open.forEach(function (el) { el.hidden = true; });
    document.body.classList.remove("modal-open");
    if (lastFocus && typeof lastFocus.focus === "function") {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }

  function trapFocus(e) {
    if (e.key !== "Tab") return;
    var open = $$(".modal-backdrop").filter(function (el) { return !el.hidden; })[0];
    if (!open) return;
    var focusable = $$('a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])', open)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- ICS ---------- */
  function icsEscape(s) {
    return String(s == null ? "" : s)
      .replace(/\\/g, "\\\\")
      .replace(/\r/g, "")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }

  function foldLine(line) {
    var enc = new TextEncoder();
    function bytes(ch) { return enc.encode(ch).length; }
    if (bytes(line) <= 75) return line;
    var parts = [];
    var cur = "";
    var curBytes = 0;
    var first = true;
    Array.from(line).forEach(function (ch) {
      var b = bytes(ch);
      var limit = first ? 75 : 74;
      if (curBytes + b > limit) {
        parts.push(first ? cur : " " + cur);
        first = false;
        cur = "";
        curBytes = 0;
      }
      cur += ch;
      curBytes += b;
    });
    if (cur) parts.push(first ? cur : " " + cur);
    return parts.join("\r\n");
  }

  function parseLocal(localStr) {
    var m = String(localStr).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
    if (!m) return null;
    return {
      y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5], s: m[6] ? +m[6] : 0
    };
  }
  function icsDateTime(p) {
    function p2(n) { return String(n).padStart(2, "0"); }
    return String(p.y) + p2(p.mo) + p2(p.d) + "T" + p2(p.h) + p2(p.mi) + p2(p.s);
  }
  function addHour(p) {
    var dt = new Date(Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) + 3600 * 1000);
    return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate(), h: dt.getUTCHours(), mi: dt.getUTCMinutes(), s: dt.getUTCSeconds() };
  }
  function utcStampNow() {
    return new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }

  function buildICS(id) {
    var b = getBenefit(id);
    if (!b || !b.reminder) return "";
    var p = parseLocal(b.reminder.date);
    if (!p) return "";
    var end = addHour(p);
    var region = state.result ? state.result.region : null;
    var primary = primaryLinkFor(b, region);
    var desc = (b.reminder.desc || b.explain || "") + "\n\n정확한 날짜와 조건은 공식 사이트·주민센터에서 꼭 다시 확인하세요. (2027 어르신 혜택 계산기)";
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//2027 Senior Benefit Calculator//KO",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:2027 어르신 혜택 알림",
      "X-WR-TIMEZONE:Asia/Seoul",
      "BEGIN:VTIMEZONE",
      "TZID:Asia/Seoul",
      "BEGIN:STANDARD",
      "DTSTART:19700101T000000",
      "TZOFFSETFROM:+0900",
      "TZOFFSETTO:+0900",
      "TZNAME:KST",
      "END:STANDARD",
      "END:VTIMEZONE",
      "BEGIN:VEVENT",
      "UID:senior2027-" + b.id + "-" + icsDateTime(p) + "@senior-benefit-2027",
      "DTSTAMP:" + utcStampNow(),
      "DTSTART;TZID=Asia/Seoul:" + icsDateTime(p),
      "DTEND;TZID=Asia/Seoul:" + icsDateTime(end),
      "SUMMARY:" + icsEscape(b.reminder.title),
      "DESCRIPTION:" + icsEscape(desc),
      "URL:" + primary.url,
      "CATEGORIES:혜택,2027",
      "TRANSP:OPAQUE",
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      "DESCRIPTION:" + icsEscape(b.reminder.title + " 하루 전 알림"),
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR"
    ];
    return lines.map(foldLine).join("\r\n") + "\r\n";
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      a.remove();
      URL.revokeObjectURL(url);
    }, 5000);
  }

  function downloadICS(id) {
    var b = getBenefit(id);
    if (!b) return;
    var ics = buildICS(id);
    if (!ics) { showToast("알림 정보를 만들 수 없어요."); return; }
    downloadFile("2027-" + id + "-알림.ics", ics, "text/calendar;charset=utf-8");
    showToast("캘린더 파일을 내려받았어요. 파일을 열면 하루 전 오전 9시에 알려드려요.");
  }

  /* ---------- share ---------- */
  function shareUrl() {
    var base;
    try {
      if (/^https?:/.test(window.location.protocol)) {
        base = window.location.origin + window.location.pathname;
      } else {
        base = CONFIG.siteUrl || "https://juyoung5058-lang.github.io/senior-benefit-2027/";
      }
    } catch (e) {
      base = CONFIG.siteUrl || "https://juyoung5058-lang.github.io/senior-benefit-2027/";
    }
    var url = new URL(base);
    if (state.result) {
      url.searchParams.set("y", state.result.ctx.birthYear);
      url.searchParams.set("h", state.result.ctx.household);
      url.searchParams.set("r", state.result.ctx.region);
      url.searchParams.set("i", state.result.ctx.income);
    }
    return url.toString();
  }

  function buildShareText(kind) {
    var r = state.result;
    if (!r) return "";
    var ctx = r.ctx;
    var region = r.region;
    var url = shareUrl();
    var count = r.applicable.length;
    var confirmed = "연 약 " + formatMan(r.confirmedTotal);
    var max = "연 약 " + formatMan(r.maxTotal);
    if (kind === "family") {
      return "[2027년 부모님 혜택 정리]\n" +
        ctx.birthYear + "년생 · " + (region ? region.name : "") + " 기준으로 2027년에 챙길 수 있는 혜택 " + count + "가지를 찾았어요.\n" +
        "확정·현행 기준 " + confirmed + ", 조건까지 맞으면 최대 " + max + "이에요.\n" +
        "받을 수 있는 것은 같이 신청해 드릴게요. 아래 링크에서 준비물과 유의사항을 확인해 주세요.\n" +
        url;
    }
    return "[2027 어르신 혜택 계산기]\n" +
      ctx.birthYear + "년생(" + (region ? region.short : "") + ")이 2027년에 챙길 수 있는 혜택은 " + count + "가지예요.\n" +
      "확정·현행 기준 " + confirmed + ", 조건까지 맞으면 최대 " + max + "!\n" +
      "10초 만에 내 혜택도 확인해 보세요 👉 " + url;
  }

  function openShare(kind) {
    if (!state.result) return;
    var text = buildShareText(kind || "friend");
    $("#shareText").value = text;
    var nativeBtn = $("#shareNativeBtn");
    if (navigator.share) nativeBtn.hidden = false;
    else nativeBtn.hidden = true;
    openModal("shareModal");
  }

  function nativeShare() {
    var text = $("#shareText").value;
    if (!navigator.share) return;
    navigator.share({ title: "2027 어르신 혜택 계산기", text: text }).catch(function () { /* 사용자가 취소 */ });
  }

  /* ---------- summary PNG ---------- */
  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function fitFont(ctx, text, maxWidth, size, weight, minSize) {
    weight = weight || 700;
    minSize = minSize || 22;
    var s = size;
    while (s > minSize) {
      ctx.font = weight + " " + s + 'px "Noto Sans KR", sans-serif';
      if (ctx.measureText(text).width <= maxWidth) break;
      s -= 2;
    }
    ctx.font = weight + " " + s + 'px "Noto Sans KR", sans-serif';
    return s;
  }

  function truncateText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    var t = text;
    while (t.length > 1 && ctx.measureText(t + "…").width > maxWidth) t = t.slice(0, -1);
    return t + "…";
  }

  function generateSummaryImage() {
    if (!state.result) return Promise.resolve(null);
    var r = state.result;
    var ctx = r.ctx;
    var region = r.region;
    var W = 1080;
    var H = 1350;

    return Promise.all([
      document.fonts.ready,
      document.fonts.load('700 60px "Noto Sans KR"'),
      document.fonts.load('500 30px "Noto Sans KR"'),
      document.fonts.load('400 26px "Noto Sans KR"')
    ]).catch(function () { /* ignore */ }).then(function () {
      var canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      var c = canvas.getContext("2d");

      // background
      c.fillStyle = "#FAF8F3";
      c.fillRect(0, 0, W, H);

      // top band
      c.fillStyle = "#14453D";
      c.fillRect(0, 0, W, 180);
      c.fillStyle = "#D95D24";
      c.fillRect(0, 180, W, 10);

      c.textBaseline = "alphabetic";
      c.textAlign = "left";
      c.fillStyle = "#FFFFFF";
      c.font = '700 42px "Noto Sans KR", sans-serif';
      c.fillText("2027 어르신 혜택 계산기", 64, 94);
      c.font = '500 28px "Noto Sans KR", sans-serif';
      c.fillStyle = "#CFE6E0";
      c.fillText("2027년 내 혜택 결과 · 2026.12.25 기준", 64, 142);

      // title
      c.fillStyle = "#14453D";
      fitFont(c, "2027년에 챙길 수 있는 혜택", 952, 56, 700, 40);
      c.fillText("2027년에 챙길 수 있는 혜택", 64, 292);

      // count
      var countText = r.applicable.length + "가지";
      var countSize = fitFont(c, countText, 640, 124, 700, 80);
      var countWidth = c.measureText(countText).width;
      c.fillStyle = "#D95D24";
      c.fillText(countText, 60, 452);
      c.font = '700 44px "Noto Sans KR", sans-serif';
      c.fillStyle = "#14453D";
      c.fillText("받을 수 있어요", 60 + countWidth + 24, 448);

      // context pill
      var contextText = ctx.birthYear + "년생 · 만 " + r.age + "세 · " + (region ? region.short : "") + " · " + HOUSEHOLD_LABEL[ctx.household];
      var pillSize = fitFont(c, contextText, 900, 30, 700, 22);
      var pillW = Math.min(952, c.measureText(contextText).width + 56);
      c.fillStyle = "#E6F0ED";
      roundRectPath(c, 64, 486, pillW, 56, 28);
      c.fill();
      c.fillStyle = "#14453D";
      c.textBaseline = "middle";
      c.fillText(contextText, 92, 516);
      c.textBaseline = "alphabetic";

      // amount boxes
      var boxY = 570;
      var boxH = 196;
      var boxW = 464;
      var gap = 24;

      roundRectPath(c, 64, boxY, boxW, boxH, 24);
      c.fillStyle = "#E6F0ED";
      c.fill();
      c.fillStyle = "#14453D";
      c.font = '700 28px "Noto Sans KR", sans-serif';
      c.fillText("확정·현행 기준", 92, boxY + 54);
      fitFont(c, "연 약 " + formatMan(r.confirmedTotal), boxW - 56, 52, 700, 34);
      c.fillText("연 약 " + formatMan(r.confirmedTotal), 92, boxY + 124);
      c.font = '500 24px "Noto Sans KR", sans-serif';
      c.fillStyle = "#35504A";
      c.fillText("2027 확정·현행 금액만 더했어요", 92, boxY + 168);

      var x2 = 64 + boxW + gap;
      roundRectPath(c, x2, boxY, boxW, boxH, 24);
      c.fillStyle = "#FFF4D8";
      c.fill();
      c.fillStyle = "#14453D";
      c.font = '700 28px "Noto Sans KR", sans-serif';
      c.fillText("조건까지 맞으면 최대", x2 + 28, boxY + 54);
      fitFont(c, "연 약 " + formatMan(r.maxTotal), boxW - 56, 52, 700, 34);
      c.fillText("연 약 " + formatMan(r.maxTotal), x2 + 28, boxY + 124);
      c.font = '500 24px "Noto Sans KR", sans-serif';
      c.fillStyle = "#5B4A25";
      c.fillText("4월 기초연금 개편안 등 포함", x2 + 28, boxY + 168);

      // list heading
      c.fillStyle = "#14453D";
      c.font = '700 36px "Noto Sans KR", sans-serif';
      c.fillText("내가 챙길 수 있는 혜택", 64, 840);

      // list rows (max 6, or 5 + "외 N가지")
      var maxRows = r.applicable.length > 6 ? 5 : 6;
      var list = r.applicable.slice(0, maxRows);
      var startY = 898;
      var step = 60;
      list.forEach(function (it, i) {
        var y = startY + i * step;
        var b = it.b;
        c.fillStyle = "#D95D24";
        c.beginPath();
        c.arc(84, y - 9, 16, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#FFFFFF";
        c.font = '700 20px "Noto Sans KR", sans-serif';
        c.textAlign = "center";
        c.fillText(String(i + 1), 84, y - 2);
        c.textAlign = "left";

        c.fillStyle = "#14453D";
        var titleSize = fitFont(c, b.title, 560, 32, 700, 24);
        c.fillText(truncateText(c, b.title, 560), 116, y);

        var amount = amountFor(b, ctx);
        var amtText = amount.value;
        fitFont(c, amtText, 300, 28, 700, 20);
        c.fillStyle = "#35504A";
        c.textAlign = "right";
        c.fillText(truncateText(c, amtText, 300), 1016, y);
        c.textAlign = "left";
      });
      if (r.applicable.length > 6) {
        c.fillStyle = "#35504A";
        c.font = '700 28px "Noto Sans KR", sans-serif';
        c.fillText("+ 그 밖에 " + (r.applicable.length - 6) + "가지 더 있어요", 116, startY + list.length * step);
      }

      // footer
      c.strokeStyle = "#DCD5C6";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(64, 1262);
      c.lineTo(1016, 1262);
      c.stroke();
      c.fillStyle = "#35504A";
      c.font = '500 22px "Noto Sans KR", sans-serif';
      c.fillText("참고용 예상 계산 · 실제 수급 여부는 복지로·주민센터에서 확인하세요", 64, 1298);
      c.fillStyle = "#14453D";
      c.font = '700 26px "Noto Sans KR", sans-serif';
      c.fillText("2027 어르신 혜택 계산기", 64, 1336);

      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) {
          if (!blob) { resolve(null); return; }
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          a.download = "2027-내-혜택-요약.png";
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { a.remove(); }, 1000);

          var img = $("#imagePreview");
          img.src = url;
          $("#imageDownloadLink").href = url;
          openModal("imageModal");
          showToast("요약 이미지를 저장했어요.");
          resolve(url);
        }, "image/png");
      });
    });
  }

  /* ---------- all benefits ---------- */
  function filteredBenefits() {
    var q = (state.query || "").trim().toLowerCase();
    return BENEFITS.filter(function (b) {
      if (state.filter !== "all" && b.category !== state.filter) return false;
      if (!q) return true;
      var hay = [b.title, b.who, b.explain, b.how, b.docs.join(" "), CATEGORIES[b.category].name].join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function renderAllBenefits() {
    var list = filteredBenefits();
    $("#allCount").textContent = "전체 " + BENEFITS.length + "가지 중 " + list.length + "가지를 보여드려요.";
    if (!list.length) {
      $("#allBenefitList").innerHTML = '<div class="empty-result">찾는 혜택이 없어요. 다른 말로 검색해 보세요.<br><button type="button" class="btn btn-outline" id="resetSearchBtn" style="margin-top:12px">검색 비우기</button></div>';
      return;
    }
    $("#allBenefitList").innerHTML = list.map(function (b) {
      var item = { b: b, amount: amountFor(b, null), elig: null };
      return cardHTML(item, { prefix: "all", region: state.result ? state.result.region : null });
    }).join("");
  }

  function showBenefitDetail(id) {
    state.filter = "all";
    state.query = "";
    $("#benefitSearch").value = "";
    $$(".filter-chips .chip").forEach(function (c) {
      c.classList.toggle("is-active", c.getAttribute("data-filter") === "all");
    });
    renderAllBenefits();
    var card = document.getElementById("all-" + id);
    if (!card) return;
    var toggle = $(".details-toggle", card);
    var details = $(".card-details", card);
    if (toggle && details && details.hidden) {
      details.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
    }
    scrollToEl(card, true);
    if (toggle) setTimeout(function () { try { toggle.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 350);
  }

  /* ---------- static modals ---------- */
  function initPolicyModals() {
    var contact = CONFIG.contactEmail || "contact@senior-benefit-2027.example";
    $("#privacyModalBody").innerHTML =
      '<h2 class="modal-title" id="privacyModalTitle">개인정보처리방침</h2>' +
      '<p class="policy-date">시행일: 2026년 12월 25일</p>' +
      '<div class="modal-policy">' +
        "<p>‘2027 어르신 혜택 계산기’(이하 ‘사이트’)는 이용자의 개인정보를 소중히 여기며, 서버를 두지 않고 이용자의 브라우저 안에서만 계산하는 정적 웹사이트로 운영됩니다.</p>" +
        "<h3>1. 수집하는 정보</h3>" +
        "<ul><li>사이트는 회원가입·로그인·문의 폼이 없으며, <strong>이름·전화번호·주민등록번호·주소를 수집하지 않습니다.</strong></li>" +
        "<li>계산기에 입력한 출생연도·가구 형태·거주 지역·소득 구분은 이용자의 브라우저 안에서만 사용되고 서버로 전송되지 않습니다.</li>" +
        "<li>글씨 크기 설정과 준비물 체크 표시는 이용자의 브라우저 저장소(localStorage)에만 저장되며, 언제든 브라우저 설정에서 지울 수 있습니다.</li>" +
        "<li>결과 공유 링크를 만들면 주소(URL)에 출생연도·가구 형태·지역·소득 구분만 담깁니다. 이름 등 다른 개인정보는 담지 않습니다.</li></ul>" +
        "<h3>2. 이용 목적</h3>" +
        "<p>입력한 정보는 2027년 혜택 가능성을 안내하는 계산 결과를 보여드리는 목적으로만 브라우저 안에서 사용됩니다.</p>" +
        "<h3>3. 쿠키·광고</h3>" +
        "<p>사이트에 광고(예: Google AdSense)나 제휴 링크를 켜는 경우, 광고 사업자가 쿠키·광고 식별자를 사용할 수 있습니다. 이 경우 해당 사업자의 개인정보처리방침이 적용됩니다. 2026년 12월 25일 현재 광고와 제휴는 꺼져 있습니다.</p>" +
        "<h3>4. 외부 링크</h3>" +
        "<p>‘신청하러 가기’ 등으로 연결되는 정부·공공기관·민간 사이트는 각 기관의 개인정보처리방침을 따릅니다.</p>" +
        "<h3>5. 이용자의 권리</h3>" +
        "<ul><li>브라우저의 ‘사이트 데이터 삭제’로 저장된 글씨 크기·체크 표시를 지울 수 있습니다.</li>" +
        "<li>계산 결과는 참고용이며, 실제 수급 여부는 공식 기관의 조사·결정에 따릅니다.</li></ul>" +
        "<h3>6. 문의</h3>" +
        "<p>개인정보 관련 문의: " + escapeHTML(contact) + "</p>" +
        '<p class="policy-date">이 방침은 2026년 12월 25일부터 적용됩니다.</p>' +
      "</div>" +
      '<div class="modal-actions"><a class="btn btn-outline" href="privacy.html">전체 페이지로 보기</a><button type="button" class="btn btn-orange" data-action="close-modal">닫기</button></div>';

    $("#termsModalBody").innerHTML =
      '<h2 class="modal-title" id="termsModalTitle">이용약관</h2>' +
      '<p class="policy-date">시행일: 2026년 12월 25일</p>' +
      '<div class="modal-policy">' +
        "<h3>1. 서비스의 성격</h3>" +
        "<p>이 사이트는 2026년 12월 25일까지 발표된 정부·공공기관 자료를 바탕으로 2027년 어르신 혜택을 <strong>참고용으로 계산</strong>해 보여드리는 무료 정보 서비스입니다. 정부·공공기관의 공식 사이트가 아니며, 어떤 기관과도 제휴하거나 대리하지 않습니다.</p>" +
        "<h3>2. 기준일과 변경 가능성</h3>" +
        "<p>금액·대상·신청 기간은 법령·고시·예산·지자체 조례에 따라 바뀔 수 있습니다. 특히 2027년 기초연금 4월 개편안(국회 심사 중)과 2027년 선정기준액(12월 31일 고시 예정)은 확정 전 내용을 포함하고 있습니다. 신청 전에 공식 기관의 최신 안내를 꼭 확인하세요.</p>" +
        "<h3>3. 책임의 한계</h3>" +
        "<p>이 사이트의 계산 결과는 실제 수급 여부·금액을 보장하지 않습니다. 이용자가 이 정보를 바탕으로 한 행동이나 결정에 대해 사이트 운영자는 법적 책임을 지지 않습니다.</p>" +
        "<h3>4. 금지 행위</h3>" +
        "<p>사이트를 사칭하거나, 공식 기관으로 오인하게 하는 행위, 자동화된 방법으로 과도하게 접속하는 행위를 금지합니다.</p>" +
        "<h3>5. 지적재산</h3>" +
        "<p>사이트의 디자인·문구·코드는 운영자의 것이며, 공공기관의 상호·로고·자료는 각 기관에 권리가 있습니다. 출처를 밝히고 공익 목적으로 인용했습니다.</p>" +
        "<h3>6. 광고·제휴</h3>" +
        "<p>사이트 운영 비용을 위해 광고나 제휴 링크를 표시할 수 있으며, 표시되는 경우 ‘광고·제휴’임을 알려드립니다. 2026년 12월 25일 현재 광고·제휴는 꺼져 있습니다.</p>" +
        "<h3>7. 준거법</h3>" +
        "<p>이 약관은 대한민국 법률에 따릅니다.</p>" +
        '<p class="policy-date">이 약관은 2026년 12월 25일부터 적용됩니다.</p>' +
      "</div>" +
      '<div class="modal-actions"><a class="btn btn-outline" href="terms.html">전체 페이지로 보기</a><button type="button" class="btn btn-orange" data-action="close-modal">닫기</button></div>';
  }

  /* ---------- ads ---------- */
  function renderAds() {
    var slots = $$(".ad-slot");
    if (!ADS.enabled && !ADS.showPlaceholders) {
      slots.forEach(function (s) { s.hidden = true; s.innerHTML = ""; });
      return;
    }
    if (ADS.enabled && ADS.provider === "adsense" && ADS.adsenseClient) {
      if (!document.querySelector("script[data-adsense]")) {
        var sc = document.createElement("script");
        sc.async = true;
        sc.setAttribute("data-adsense", "1");
        sc.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(ADS.adsenseClient);
        sc.crossOrigin = "anonymous";
        document.head.appendChild(sc);
      }
      slots.forEach(function (s) {
        var name = s.getAttribute("data-ad");
        var slot = (ADS.slots && ADS.slots[name]) || "";
        s.hidden = false;
        s.innerHTML = '<ins class="adsbygoogle" style="display:block" data-ad-client="' + escapeAttr(ADS.adsenseClient) + '" data-ad-slot="' + escapeAttr(slot) + '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* ignore */ }
      });
    } else if (ADS.showPlaceholders) {
      slots.forEach(function (s) {
        s.hidden = false;
        s.innerHTML = '<div class="ad-placeholder">광고 자리 (개발용) — ads-config.js에서 켜고 끌 수 있어요</div>';
      });
    }
    if (ADS.customScript) {
      var holder = document.createElement("div");
      holder.innerHTML = ADS.customScript;
      var scripts = holder.querySelectorAll("script");
      scripts.forEach(function (old) {
        var s2 = document.createElement("script");
        if (old.src) s2.src = old.src; else s2.textContent = old.textContent;
        document.body.appendChild(s2);
      });
    }
  }

  /* ---------- URL params ---------- */
  function applyUrlParams() {
    var params = new URLSearchParams(window.location.search);
    var y = Number(params.get("y"));
    var h = params.get("h");
    var r = params.get("r");
    var inc = params.get("i");
    if (!(y >= 1920 && y <= 1967)) return false;
    if (!(h === "solo" || h === "couple")) return false;
    if (!getRegion(r)) return false;
    if (!(inc === "recipient" || inc === "low" || inc === "unknown" || inc === "high")) return false;

    state.answers = { birthYear: y, household: h, region: r, income: inc };
    $("#birthYear").value = String(y);
    var hh = $('input[name="household"][value="' + h + '"]');
    if (hh) hh.checked = true;
    $("#region").value = r;
    var ii = $('input[name="income"][value="' + inc + '"]');
    if (ii) ii.checked = true;
    updateBirthHint();
    return true;
  }

  /* ---------- events ---------- */
  function bindEvents() {
    // font
    $$(".font-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { applyFont(btn.getAttribute("data-font-size")); });
    });

    // hero
    var heroStart = $("#heroStart");
    if (heroStart) heroStart.addEventListener("click", function () {
      scrollToEl($("#calculator"), true);
      setTimeout(function () { var bi = $("#birthYear"); if (bi) bi.focus({ preventScroll: true }); }, 450);
    });

    // birth input
    var birth = $("#birthYear");
    if (birth) {
      birth.addEventListener("input", function () {
        var digits = birth.value.replace(/\D/g, "").slice(0, 4);
        if (birth.value !== digits) birth.value = digits;
        $$(".quick-btn").forEach(function (q) { q.classList.remove("is-active"); });
        setFieldError("#birthError", "");
        updateBirthHint();
      });
      birth.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); stepNext(); }
      });
    }
    $$(".quick-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var y = btn.getAttribute("data-birth");
        birth.value = y;
        $$(".quick-btn").forEach(function (q) { q.classList.toggle("is-active", q === btn); });
        setFieldError("#birthError", "");
        updateBirthHint();
      });
    });

    // next / prev / submit
    $$("[data-next]").forEach(function (btn) {
      btn.addEventListener("click", stepNext);
    });
    $$("[data-prev]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var n = Number(btn.getAttribute("data-prev"));
        var h = $('input[name="household"]:checked');
        var r = $("#region").value;
        if (h) state.answers.household = h.value;
        if (r) state.answers.region = r;
        goStep(n);
      });
    });
    var submit = $("#calcSubmit");
    if (submit) submit.addEventListener("click", stepNext);

    // restart / print / share / image
    ["restartBtn", "restartBtn2"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", showCalculator);
    });
    var printBtn = $("#printBtn");
    if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
    ["shareBtn", "shareBtn2"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", function () { openShare("friend"); });
    });
    var familyBtn = $("#familyBtn");
    if (familyBtn) familyBtn.addEventListener("click", function () { openShare("family"); });
    var saveImageBtn = $("#saveImageBtn");
    if (saveImageBtn) saveImageBtn.addEventListener("click", function () {
      saveImageBtn.disabled = true;
      var original = saveImageBtn.innerHTML;
      saveImageBtn.innerHTML = "이미지를 만드는 중...";
      generateSummaryImage().then(function () {
        saveImageBtn.disabled = false;
        saveImageBtn.innerHTML = original;
      }, function () {
        saveImageBtn.disabled = false;
        saveImageBtn.innerHTML = original;
        showToast("이미지를 만들지 못했어요. 다시 눌러 주세요.");
      });
    });

    // share modal buttons
    var shareNativeBtn = $("#shareNativeBtn");
    if (shareNativeBtn) shareNativeBtn.addEventListener("click", nativeShare);
    var copyTextBtn = $("#copyTextBtn");
    if (copyTextBtn) copyTextBtn.addEventListener("click", function () { copyText($("#shareText").value, "공유 문구를 복사했어요"); });
    var copyLinkBtn = $("#copyLinkBtn");
    if (copyLinkBtn) copyLinkBtn.addEventListener("click", function () { copyText(shareUrl(), "링크를 복사했어요"); });

    // notify info
    var notifyInfoBtn = $("#notifyInfoBtn");
    if (notifyInfoBtn) notifyInfoBtn.addEventListener("click", function () { openModal("notifyModal"); });

    // search & filters
    var search = $("#benefitSearch");
    if (search) search.addEventListener("input", function () {
      state.query = search.value;
      renderAllBenefits();
    });
    $$(".filter-chips .chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.filter = chip.getAttribute("data-filter");
        $$(".filter-chips .chip").forEach(function (c) { c.classList.toggle("is-active", c === chip); });
        renderAllBenefits();
      });
    });

    // delegation
    document.addEventListener("click", function (e) {
      var actionEl = e.target.closest("[data-action]");
      if (actionEl) {
        var action = actionEl.getAttribute("data-action");
        var id = actionEl.getAttribute("data-benefit");
        if (action === "apply") { openApplyModal(id); return; }
        if (action === "toggle-details") {
          var card = actionEl.closest(".benefit-card");
          var targetId = actionEl.getAttribute("aria-controls");
          var details = targetId ? document.getElementById(targetId) : null;
          if (details) {
            var willOpen = details.hidden;
            details.hidden = !willOpen;
            actionEl.setAttribute("aria-expanded", willOpen ? "true" : "false");
          }
          return;
        }
        if (action === "ics") { downloadICS(id); return; }
        if (action === "alert-detail") { showBenefitDetail(id); return; }
        if (action === "open-privacy") { openModal("privacyModal"); return; }
        if (action === "open-terms") { openModal("termsModal"); return; }
        if (action === "close-modal") { closeModals(); return; }
      }
      var reset = e.target.closest("#resetSearchBtn");
      if (reset) {
        state.filter = "all";
        state.query = "";
        $("#benefitSearch").value = "";
        $$(".filter-chips .chip").forEach(function (c) { c.classList.toggle("is-active", c.getAttribute("data-filter") === "all"); });
        renderAllBenefits();
        return;
      }
      if (e.target.classList && e.target.classList.contains("modal-backdrop")) {
        closeModals();
      }
    });

    // checkboxes persist
    document.addEventListener("change", function (e) {
      var t = e.target;
      if (t && t.matches && t.matches("[data-check-key]")) {
        var checks = loadChecks();
        if (t.checked) checks[t.getAttribute("data-check-key")] = true;
        else delete checks[t.getAttribute("data-check-key")];
        saveChecks(checks);
        // sync same key in other cards/modal
        var key = t.getAttribute("data-check-key");
        $$('[data-check-key="' + key + '"]').forEach(function (other) {
          if (other !== t) other.checked = t.checked;
        });
      }
    });

    // modal close on escape + focus trap
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeModals();
      trapFocus(e);
    });
  }

  /* ---------- init ---------- */
  function init() {
    // font from storage
    var savedFont = null;
    try { savedFont = localStorage.getItem(STORAGE_FONT); } catch (e) { /* ignore */ }
    applyFont(savedFont && CONFIG.fontSizes && CONFIG.fontSizes[savedFont] ? savedFont : (CONFIG.defaultFont || "normal"), false);

    // regions
    var sel = $("#region");
    if (sel) {
      REGIONS.forEach(function (r) {
        var opt = document.createElement("option");
        opt.value = r.id;
        opt.textContent = r.name;
        sel.appendChild(opt);
      });
    }

    // footer date
    if (CONFIG.updatedLabel && $("#footerUpdated")) {
      $("#footerUpdated").textContent = CONFIG.updatedLabel + " 공식 자료로 확인한 참고용 안내예요.";
    }

    renderAlerts();
    renderAllBenefits();
    initPolicyModals();
    renderAds();
    bindEvents();

    // URL params → auto result
    if (applyUrlParams()) {
      calculateAndShow({ scroll: false, instant: true });
    } else {
      goStep(1);
    }
  }

  // expose for QA / debugging
  window.SeniorApp = {
    calculate: calculate,
    buildICS: buildICS,
    generateSummaryImage: generateSummaryImage,
    state: state,
    applyFont: applyFont
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
