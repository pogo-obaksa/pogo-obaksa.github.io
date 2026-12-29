/* =========================================================
   오박사의 포켓몬 백과사전 — app.js (포켓몬고 허브)
   의존: data/types.js (window.PGO), data/events.js (HUB_EVENTS), data/raids.js (HUB_BOSSES, HUB_COUNTERS)
   ========================================================= */
(function () {
  'use strict';

  var PGO = window.PGO;
  var EVENTS = window.HUB_EVENTS || [];
  var BOSSES = window.HUB_BOSSES || [];
  var COUNTERS = window.HUB_COUNTERS || {};
  var MAX_COUNTERS = window.HUB_MAX_COUNTERS || [];
  var MAX_TANKS = window.HUB_MAX_TANKS || [];
  var MAX_TIPS = window.HUB_MAX_TIPS || {};
  var DEX = window.HUB_POKEDEX || [];
  var DEX_MOVES = (window.HUB_DEX_MOVES || []).concat(window.HUB_DEX_MOVES_EXTRA || []);
  var GUIDES = window.HUB_GUIDES || [];
  var RAID_TOP = window.HUB_RAID_TOP || {};
  var PVP_TIER = window.HUB_PVP_TIER || {};
  var PVE_TIER = window.HUB_PVE_TIER || {};
  var RECOMMENDED = window.HUB_RECOMMENDED || {};
  var CPM_TABLE = window.HUB_CPM || {};
  var SPRITE_MAP = window.HUB_SPRITE_MAP || {};
  var CATCH_DEX = window.HUB_CATCH_DEX || {};
  var CATCH_STATS = window.HUB_CATCH_STATS || {};
  var DEX_NOTES = window.HUB_DEX_NOTES || {};

  /* ── 도감에 폼을 붙인다 ─────────────────────────────────────
     data/pokedex-forms.js 의 HUB_DEX_FORMS(지역 폼·특수 폼)를 기본 종 바로 뒤에 넣는다.
     폼 항목은 b(기본 종 도감번호)·k(폼 종류)·fm(이름표)를 들고 있어서
     도감번호·이로치 체크·진화 계열이 기본 종을 따라간다. */
  var DEX_FORM_INDEX = {};      /* '744|dusk' → 폼 항목 id (진화 계열에서 같은 폼으로 잇기) */
  var DEX_FORMS_BY_BASE = {};   /* 기본 종 id → [폼, …] */
  (function mergeDexForms() {
    var forms = window.HUB_DEX_FORMS || [];
    if (!forms.length || !DEX.length) return;
    var def = window.HUB_DEX_FORM_DEFAULT || {};
    var byId = {};
    DEX.forEach(function (p) { byId[p.id] = p; });
    Object.keys(def).forEach(function (id) { var p = byId[id]; if (p) p.dl = def[id]; });
    forms.forEach(function (f) {
      (DEX_FORMS_BY_BASE[f.b] = DEX_FORMS_BY_BASE[f.b] || []).push(f);
      DEX_FORM_INDEX[f.b + '|' + f.k] = f.id;
    });
    var merged = [];
    DEX.forEach(function (p) {
      merged.push(p);
      (DEX_FORMS_BY_BASE[p.id] || []).forEach(function (f) { merged.push(f); });
    });
    DEX = merged;
  })();

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var num = function (n) { return Number(n || 0).toLocaleString('ko-KR'); };

  /* 받침에 맞춰 조사를 고른다 — '레지드래고란다' / '마기라스이란다' */
  function josa(word, withJong, withoutJong) {
    var s = String(word || '');
    if (!s) return withoutJong;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return withJong;
    return (c - 0xAC00) % 28 ? withJong : withoutJong;
  }
  var DAY = 86400000;

  /* ─────────────── 이미지 호스트 · 폴백 ───────────────
     국내 PC 네트워크에서 raw.githubusercontent.com 이 막히는 경우가 있어
     기본은 jsDelivr CDN(같은 PokeAPI/sprites 저장소)으로 받고,
     1차 실패 시 raw.githubusercontent.com 으로 한 번만 돌아간 뒤,
     그마저 실패하면 각 자리의 기존 폴백(이모지 · 👾 · 숨김)이 이어서 동작한다. */
  var CDN_HOST = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/';
  var RAW_HOST = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/';

  /* 인라인 onerror 에서 부르는 전역 폴백 — true 를 돌려주면 '아직 시도할 게 남아 있다'는 뜻 */
  function spriteFallback(img) {
    var cur = img.getAttribute('src') || '';
    var step = parseInt(img.getAttribute('data-fallback-tried') || '0', 10) || 0;
    var alt = img.getAttribute('data-alt-src') || '';
    if (step === 0 && cur.indexOf(CDN_HOST) === 0) {
      img.setAttribute('data-fallback-tried', '1');
      img.src = RAW_HOST + cur.slice(CDN_HOST.length);
      return true;
    }
    if (step <= 1 && alt && cur !== alt) {
      img.setAttribute('data-fallback-tried', '2');
      img.src = alt;
      return true;
    }
    if (step === 2 && cur.indexOf(CDN_HOST) === 0) {
      img.setAttribute('data-fallback-tried', '3');
      img.src = RAW_HOST + cur.slice(CDN_HOST.length);
      return true;
    }
    img.setAttribute('data-fallback-tried', '4');
    return false;
  }
  window.__spriteFallback = spriteFallback;

  /* ─────────────── 사이트 공용 게임풍 아이콘 ───────────────
     이모지 대신 index.html 의 <symbol id="ico-…"> 를 <use> 로 불러 쓴다.
     색은 CSS(.ui-ico{stroke:currentColor})를 따라가므로 어느 배경에서든 톤이 맞는다. */
  function uiIco(name, cls) {
    return '<svg class="ui-ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false">' +
      '<use href="#ico-' + name + '"></use></svg>';
  }
  window.__monFallback = function (el) {
    if (!el || !el.parentNode) return;
    el.parentNode.innerHTML = uiIco('ball');
  };

  /* ─────────────── 포켓몬 아이콘 (이름  도감번호) ───────────────
     배틀리그 티어·레이드 카운터 데이터에는 한글 이름만 있어서, data/sprites.js 의
     이름→도감번호 표를 먼저 찾고, 없으면 메가·그림자 접두어와 괄호 폼을 떼고 다시 찾는다. */
  var DEX_BY_NAME = null;

  /* 한글 이름  도감번호 — 데이터 이름이 도감 표기와 조금 달라도 찾아낸다.
     (라이코우→라이코, 볼카로나→불카모스 같은 표기 차이, 거다이맥스·다이맥스 접두어, X/Y 폼)
     여기서 못 찾으면 카운터 카드의 포켓몬 그림이 빈 네모로 남기 때문이다. */
  var DEX_ALIAS = {
    '라이코우': '라이코',
    '볼카로나': '불카모스',
    '메가리자몽 X': '리자몽',
    '메가리자몽 Y': '리자몽',
    '메가뮤츠 X': '뮤츠',
    '메가뮤츠 Y': '뮤츠',
    '리자몽 X': '리자몽',
    '리자몽 Y': '리자몽',
    '뮤츠 X': '뮤츠',
    '뮤츠 Y': '뮤츠'
  };

  function dexIdOfName(name) {
    if (!name) return 0;
    if (SPRITE_MAP[name]) return SPRITE_MAP[name];
    if (!DEX.length) return 0;
    if (!DEX_BY_NAME) {
      DEX_BY_NAME = {};
      DEX.forEach(function (p) { if (!DEX_BY_NAME[p.n]) DEX_BY_NAME[p.n] = p.id; });
    }
    var strip = function (s) {
      return String(s)
        .replace(/^(그림자|거다이맥스|다이맥스|메가|원시)\s*/, '')
        .replace(/\s*[\(（][^\)）]*[\)）]\s*$/, '')
        .trim();
    };
    var cands = [
      name, DEX_ALIAS[name],
      name.replace('그림자 ', ''),
      name.replace(/^메가/, ''),
      name.replace(/\s*[\(（][^\)）]*[\)）]\s*$/, ''),
      strip(name),
      DEX_ALIAS[strip(name)],
      strip(name).replace(/\s+[XY]$/, '')
    ];
    for (var i = 0; i < cands.length; i++) if (cands[i] && DEX_BY_NAME[cands[i]]) return DEX_BY_NAME[cands[i]];
    return 0;
  }

  /* 도감 카드·보스 카드와 같은 CDN 스프라이트를 작은 아이콘으로 */
  function monSpriteHTML(name, cls, size) {
    var dex = typeof name === 'number' ? name : dexIdOfName(name);
    var px = size || 40;
    var klass = 'mon-sprite' + (cls ? ' ' + cls : '') + (dex ? '' : ' is-empty');
    if (!dex) return '<span class="' + klass + '" aria-hidden="true"></span>';
    return '<img class="' + klass + '" src="' + SPRITE(dex) + '" alt="" loading="lazy" decoding="async" ' +
      'width="' + px + '" height="' + px + '" ' +
      'onerror="__spriteFallback(this)||(this.style.visibility=\'hidden\')">';
  }

  /* ─────────────── 내 체크리스트 (브라우저에만 저장) ───────────────
     서버가 없는 정적 사이트라 '내 이로치 체크'는 localStorage 에만 남긴다.
     시크릿 모드처럼 저장이 막힌 브라우저에서도 화면이 멈추지 않게 전부 감싸 둔다. */
  var LS_KEY_SHINY = 'pgoHub.myShiny.v1';

  function lsGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }

  function lsSet(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  var myShiny = {};
  (function () {
    var arr = lsGet(LS_KEY_SHINY, []);
    if (Object.prototype.toString.call(arr) === '[object Array]') {
      arr.forEach(function (id) { if (Number(id) > 0) myShiny[Number(id)] = 1; });
    }
  })();

  function shinyOwned(id) { return !!myShiny[id]; }

  function shinyCount() {
    var n = 0;
    for (var k in myShiny) if (myShiny.hasOwnProperty(k)) n++;
    return n;
  }

  function shinySave() {
    var ids = Object.keys(myShiny).map(Number).filter(function (n) { return n > 0; })
      .sort(function (a, b) { return a - b; });
    lsSet(LS_KEY_SHINY, ids);
    var el = $('#dex-own-count');
    if (el) el.textContent = ids.length;
    /* 도감에서 체크를 바꿀 때마다 맨 위 달성률도 같이 움직인다 */
    renderShinyTrack();
  }

  function shinySet(id, on) {
    id = Number(id);
    if (!id) return;
    if (on) myShiny[id] = 1; else delete myShiny[id];
    shinySave();
  }

  /* ─────────────── GA4 이벤트 ───────────────
     gtag.js가 없거나(오프라인·광고차단) 로드에 실패해도 절대 에러가 나지 않게 감싼다. */
  function track(name, params) {
    try {
      if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    } catch (e) { /* 통계는 실패해도 화면은 그대로 둔다 */ }
  }

  /* ─────────────── 시간 유틸 (전부 KST 고정) ─────────────── */
  var KST_OFFSET = 9 * 60 * 60 * 1000;

  function parse(iso) { return iso ? new Date(iso).getTime() : null; }

  /* KST 자정 기준 날짜 키 */
  function kstDateKey(ms) {
    var d = new Date(ms + KST_OFFSET);
    return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  }

  function kstHM(ms) {
    var d = new Date(ms + KST_OFFSET);
    return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
  }

  function kstMD(ms) {
    var d = new Date(ms + KST_OFFSET);
    return (d.getUTCMonth() + 1) + '/' + d.getUTCDate();
  }

  function kstClock(ms) {
    var d = new Date(ms + KST_OFFSET);
    return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds());
  }

  /* 남은 시간 → "3일 04:12:09" / "04:12:09" */
  function formatRemain(ms) {
    if (ms === null || ms === undefined || isNaN(ms)) return '--:--:--';
    if (ms <= 0) return '00:00:00';
    var total = Math.floor(ms / 1000);
    var d = Math.floor(total / 86400);
    var h = Math.floor((total % 86400) / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    var clock = pad(h) + ':' + pad(m) + ':' + pad(s);
    return d > 0 ? d + '일 ' + clock : clock;
  }

  /* D-day 라벨 */
  function dday(startMs) {
    if (!startMs) return '';
    var today = kstDateKey(Date.now());
    var target = kstDateKey(startMs);
    var diff = Math.round(
      (Date.UTC(Math.floor(target / 10000), Math.floor(target % 10000 / 100) - 1, target % 100) -
       Date.UTC(Math.floor(today / 10000), Math.floor(today % 10000 / 100) - 1, today % 100)) / DAY
    );
    if (diff === 0) return 'D-DAY';
    return diff > 0 ? 'D-' + diff : 'D+' + Math.abs(diff);
  }

  /* 이벤트 상태 */
  function eventState(ev, now) {
    var s = parse(ev.start), e = parse(ev.end);
    if (e !== null && now >= e) return 'past';
    if (s !== null && now < s) return 'upcoming';
    return 'ongoing';
  }

  /* ─────────────── 탭 ─────────────── */
  var TABS = ['events', 'raids', 'pokedex', 'tier', 'powerup', 'guide'];

  /* 홈(첫 화면)의 대표 제목 — index.html <title> 한 곳에서만 정한다.
     앱이 공략을 열며 document.title 을 바꾸더라도 홈으로 돌아오면 이 값으로 되돌린다.
     GA4 홈 제목이 여러 줄로 갈라지지 않게, 기능 이름은 이 제목에 덧붙이지 않는다. */
  var HOME_TITLE = document.title || '오박사의 포켓몬 백과사전';

  /* ─────────────── GA4 가상 페이지뷰 ───────────────
     이 사이트는 해시로 탭을 바꾸기 때문에 GA4 는 첫 로드에서 page_view 를 한 번만 센다.
     그래서 탭·공략 글 전환 때 바뀐 주소를 page_view 로 한 번 더 보낸다.
     같은 주소는 다시 보내지 않아 한 번의 클릭이 두 번 잡히지 않는다.
     주의: 해시(#raids)는 GA4 가 page_location 에서 잘라 내 '페이지 경로'가 늘 '/' 로 남는다.
     (11/30 가상 page_view 를 넣은 뒤에도 경로 보고서가 '/' 하나였던 이유)
     그래서 GA4 에 보내는 주소는 해시 대신 쿼리로 만든다 — /?tab=raids, /?tab=guide&guide=<슬러그>.
     주소창은 지금처럼 해시를 쓰고, ?tab= 주소로 들어와도 같은 탭이 열린다. */
  var TAB_LABEL = {
    events: '일정', raids: '레이드 카운터', pokedex: '한글 도감',
    tier: '배틀리그 티어', powerup: '육성 계산기', guide: '공략 22편'
  };
  /* 첫 로드 때는 GA4 의 config 가 이미 page_view 를 한 번 보냈으니,
     주소창에 이미 들어 있는 경로를 '이미 보낸 것'으로 시작해 이중 집계를 막는다. */
  var lastPagePath = (function () {
    var h = (location.hash || '').replace(/^#/, '');
    if (h.indexOf('guide/') === 0) return '#guide/' + h.slice(6).split('/')[0];
    if (TABS.indexOf(h) >= 0) return '#' + h;
    try {
      var sp = new URLSearchParams(location.search);
      var q = sp.get('guide');
      if (q) return '#guide/' + q;
      var qt = sp.get('tab');
      if (qt) {
        if (qt.indexOf('guide/') === 0) return '#guide/' + qt.slice(6).split('/')[0];
        if (TABS.indexOf(qt) >= 0) return '#' + qt;
      }
    } catch (e) { /* URL API 가 막히면 해시만 본다 */ }
    return '#events';
  })();

  function pageTitleOf(tab, slug) {
    if (tab === 'guide') {
      var g = slug ? guideBySlug(slug) : null;
      return (g ? 'GUIDE ' + guidePad(g.no) + ' · ' + g.title : '공략 22편') + ' | 오박사의 포켓몬 백과사전';
    }
    return (TAB_LABEL[tab] || tab) + ' | 오박사의 포켓몬 백과사전';
  }

  /* 해시 주소(#raids · #guide/<슬러그>)를 GA4 가 경로로 살려 두는 쿼리 주소로 바꾼다 */
  function virtualLocation(path) {
    var base = location.origin + location.pathname;
    var m = /^#guide\/(.+)$/.exec(path || '');
    if (m) return base + '?tab=guide&guide=' + encodeURIComponent(m[1]);
    return base + '?tab=' + encodeURIComponent((path || '').replace(/^#/, '') || 'events');
  }

  function virtualPageView(path, title) {
    if (!path || path === lastPagePath) return;
    lastPagePath = path;
    try {
      if (typeof window.gtag !== 'function') return;
      window.gtag('event', 'page_view', {
        page_location: virtualLocation(path),
        page_title: title
      });
    } catch (e) { /* 통계 실패는 화면과 상관없다 */ }
  }

  /* 주소창의 해시를 그대로 가상 페이지뷰로 (뒤로가기·앞으로가기 때) */
  function sendCurrentPageView() {
    var hash = location.hash || '#events';
    var m = /^#guide\/([^/]+)/.exec(hash);
    if (m) { virtualPageView('#guide/' + m[1], pageTitleOf('guide', m[1])); return; }
    var tab = hash.replace(/^#/, '');
    if (TABS.indexOf(tab) < 0) tab = 'events';
    virtualPageView('#' + tab, pageTitleOf(tab, null));
  }

  function switchTab(name, opts) {
    if (TABS.indexOf(name) < 0) name = 'events';
    TABS.forEach(function (t) {
      var btn = document.getElementById('tabbtn-' + t);
      var panel = document.getElementById('tab-' + t);
      var on = t === name;
      if (btn) {
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
        btn.tabIndex = on ? 0 : -1;
      }
      if (panel) panel.hidden = !on;
    });
    if (name === 'guide') {
      if (opts && opts.guide) openGuide(opts.guide, { nav: 'none' });
      else showGuideIndex({ nav: 'none' });
    }
    if (!opts || !opts.silent) {
      var hash = '#' + name;
      if (name === 'guide' && guideState.slug) hash = '#guide/' + guideState.slug;
      if (history.replaceState) history.replaceState(null, '', hash);
      track('tab_switch', { tab_name: name });
      virtualPageView(hash, pageTitleOf(name, name === 'guide' ? guideState.slug : null));
    }
    /* 브라우저 탭 제목도 지금 보는 화면에 맞춘다. 공략을 읽다가 탭으로 나왔는데
       공략 제목이 그대로 남으면 그 화면의 GA4 제목도 엉뚱한 줄로 잡힌다.
       홈(일정 탭)은 대표 제목 하나로 되돌린다. */
    if (name !== 'guide') {
      document.title = name === 'events' ? HOME_TITLE : pageTitleOf(name, null);
    }
    if (name === 'events') renderEvents();
    if (name === 'pokedex') renderDex();
    if (name === 'powerup') updatePowerUp();
  }

  function initTabs() {
    var bar = $('.tabbar');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('.tab');
      if (!btn) return;
      var prev = document.querySelector('.tab.is-active');
      switchTab(btn.getAttribute('data-tab'));
      /* 다른 탭으로 넘어갈 때는 그 탭 맨 위부터 보여 준다(긴 일정 탭 끝에서 넘어가도 첫 화면이 보이게) */
      if (prev !== btn) window.scrollTo(0, 0);
    });
    bar.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var idx = TABS.indexOf(document.querySelector('.tab.is-active').getAttribute('data-tab'));
      var next = TABS[(idx + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
      switchTab(next);
      window.scrollTo(0, 0);
      document.getElementById('tabbtn-' + next).focus();
    });
  }

  /* ─────────────── 홈(상단 브랜드) 클릭 ───────────────
     어느 탭·글·상세창에 있든 첫 화면(일정 탭) 맨 위로 돌아간다. */
  function goHome() {
    var activeBtn = document.querySelector('.tab.is-active');
    var fromTab = activeBtn ? activeBtn.getAttribute('data-tab') : '';
    if (guideState.slug) fromTab = 'guide/' + guideState.slug;
    var dex = $('#dex-backdrop'), modal = $('#modal-backdrop');
    var evBd = $('#ev-sheet-backdrop');
    if (evBd && !evBd.hidden) closeEventSheet({ history: 'keep' });
    if (dex && !dex.hidden) closeDex({ history: 'keep' });
    if (modal && !modal.hidden) closeModal();
    if (guideState.slug) showGuideIndex({ nav: 'none' });
    switchTab('events');
    track('home_click', { from_tab: fromTab || 'events' });
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (e) { window.scrollTo(0, 0); }
  }

  function initBrand() {
    var brand = $('#brand-home');
    if (!brand) return;
    brand.addEventListener('click', function (e) {
      /* 자바스크립트가 살아 있으면 해시를 직접 정리하고, 아니면 href="#events" 기본 동작에 맡긴다 */
      e.preventDefault();
      goHome();
    });
  }

  /* ─────────────── 일정 탭 ─────────────── */
  var eventFilter = 'all';
  var renderedEventIds = {};
  /* '곧 시작'은 가까운 8장만 먼저 보여 주고 나머지는 단추로 펼친다.
     35장이 한 번에 펼쳐져 모바일 문서가 1만 6천 px까지 길어지던 것을 줄인다.
     필터를 고르면 그 결과는 접지 않고 전부 보여 준다. */
  var ONGOING_PREVIEW = 3;
  var ongoingExpanded = false;
  var UPCOMING_PREVIEW = 4;
  var upcomingExpanded = false;

  /* 포켓몬이 주인공인 일정은 공식 일러스트를 아이콘으로 쓰고, 실패하면 기존 이모지로 돌아간다.
     주인공 포켓몬이 없는 시즌·메인 이벤트·GO패스는 공식 배너 썸네일(ev.thumb)을 쓴다. */
  function eventIconHTML(ev) {
    var fallback = '<span class="event-emoji-fallback"' + ((ev.pokemonId || ev.thumb || ev.icon) ? ' style="display:none"' : '') + '>' +
      ev.emoji + '</span>';
    if (ev.thumb) return '<div class="event-emoji has-thumb" aria-hidden="true">' +
      '<img src="' + ev.thumb + '" alt="" loading="lazy" width="48" height="48" ' +
        'onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'block\'">' +
      fallback + '</div>';
    /* 주인공 포켓몬도, 공식 배너도 아직 없는 일정(보스 미발표 등)은 게임풍 아이콘으로 */
    if (ev.icon) return '<div class="event-emoji has-ico" aria-hidden="true">' + uiIco(ev.icon) + '</div>';
    if (!ev.pokemonId) return '<div class="event-emoji" aria-hidden="true">' + fallback + '</div>';
    return '<div class="event-emoji has-mon" aria-hidden="true">' +
      '<img src="' + dexArt(ev.pokemonId) + '" alt="" loading="lazy" ' +
        'onerror="__spriteFallback(this)||(this.style.display=\'none\',this.nextElementSibling.style.display=\'block\')">' +
      fallback + '</div>';
  }

  function cardHTML(ev, now) {
    var st = eventState(ev, now);
    var s = parse(ev.start), e = parse(ev.end);
    var timeText;
    if (st === 'upcoming') timeText = kstMD(s) + ' ' + kstHM(s) + ' 시작' + (e ? ' · ' + kstMD(e) + ' ' + kstHM(e) + ' 종료' : '');
    else if (st === 'ongoing') timeText = (s ? kstMD(s) + ' ' + kstHM(s) + ' ~ ' : '') + kstMD(e) + ' ' + kstHM(e) + ' 종료';
    else timeText = kstMD(e) + ' ' + kstHM(e) + ' 종료';

    var badgeClass = st === 'ongoing' ? ' is-live' : (ev.hot ? ' is-hot' : '');
    var cardClass = 'event-card' + (st === 'ongoing' ? ' is-live' : '') + (ev.hot ? ' is-hot' : '');
    var timerAttr = st === 'upcoming' ? 'data-count-start="' + ev.start + '"' : 'data-count-end="' + ev.end + '"';
    var ddayText = st === 'upcoming' && s ? dday(s) : (st === 'ongoing' ? '진행 중' : '종료');

    /* 카드 단추 — '카운터 바로가기'와 '정리 검색식 복사'만.
       카운터 탭에 있는 보스(ev.boss)만 카운터 단추를 달고, 지난 일정에는 달지 않는다. */
    var actions = '';
    if (st !== 'past') {
      if (ev.boss && bossExists(ev.boss)) {
        actions += '<button class="event-cta" type="button" data-open-boss="' + ev.boss +
          '" data-event-id="' + ev.id + '">' + uiIco('target') + ' 추천 카운터 보기</button>';
      }
      /* 이벤트에 맞춘 박스 정리 검색식이 있으면 카드 안에서 바로 복사한다 */
      if (resolveEventPreset(ev)) {
        actions += '<button class="event-cta is-copy" type="button" data-copy-preset="' + ev.id +
          '" data-event-id="' + ev.id + '" title="이 이벤트에 맞춘 검색식을 복사한단다">' + uiIco('copy') + ' 정리 검색식 복사</button>';
      }
    }

    return '' +
      '<article class="' + cardClass + '" data-event-id="' + ev.id + '">' +
        eventIconHTML(ev) +
        '<div class="event-body">' +
          '<div class="event-top">' +
            '<span class="event-badge' + badgeClass + '">' + (ev.badge || '일정') + '</span>' +
            '<span class="event-badge' + (st === 'ongoing' ? ' is-live' : '') + '">' + ddayText + '</span>' +
            '<button class="event-more" type="button" data-open-event="' + ev.id + '" ' +
              'aria-label="' + escHTML(ev.title) + ' 상세 보기">자세히 <span aria-hidden="true">›</span></button>' +
          '</div>' +
          '<h4 class="event-title">' + ev.title + '</h4>' +
          (ev.tags && ev.tags.length
            ? '<div class="event-tags">' + ev.tags.map(function (t) {
                return '<span class="event-tag">' + escHTML(t) + '</span>';
              }).join('') + '</div>'
            : '') +
          '<p class="event-desc">' + ev.desc + '</p>' +
          '<div class="event-foot">' +
            '<span class="event-time">' + timeText + '</span>' +
            '<span class="event-timer' + (st === 'ongoing' ? ' is-live' : '') + '" ' + timerAttr + '>' +
              (st === 'past' ? '종료' : '--:--:--') +
            '</span>' +
          '</div>' +
          (actions ? '<div class="event-actions">' + actions + '</div>' : '') +
          (ev.tip ? '<p class="event-tip">' + uiIco('bulb', 'tip-ico') + ' ' + ev.tip + '</p>' : '') +
        '</div>' +
      '</article>';
  }

  function bossExists(id) {
    for (var i = 0; i < BOSSES.length; i++) if (BOSSES[i].id === id) return true;
    return false;
  }

  /* 일정 카드의 '추천 카운터 보기' — 카운터 탭으로 넘어가 그 보스를 바로 고른다 */
  function openBossFromEvent(bossId, eventId) {
    if (!bossExists(bossId)) return;
    track('event_to_counter', { event_id: eventId || '', boss_id: bossId });
    switchTab('raids');
    var chip = document.querySelector('.boss-chip[data-boss="' + bossId + '"]');
    if (chip) {
      var det = chip.closest ? chip.closest('details') : null;
      if (det) det.open = true;
    }
    selectBoss(bossId);
    var panel = $('#boss-panel');
    if (panel && panel.scrollIntoView) {
      try { panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { window.scrollTo(0, 0); }
    } else { window.scrollTo(0, 0); }
  }

  function renderEvents() {
    var now = Date.now();
    var lists = { ongoing: [], upcoming: [], past: [] };

    EVENTS.forEach(function (ev) {
      var st = eventState(ev, now);
      if (eventFilter !== 'all' && ev.category !== eventFilter && !(eventFilter === 'raid' && ev.category === 'raid')) return;
      lists[st].push(ev);
    });

    lists.ongoing.sort(function (a, b) { return parse(a.end) - parse(b.end); });
    lists.upcoming.sort(function (a, b) { return parse(a.start) - parse(b.start); });
    lists.past.sort(function (a, b) { return parse(b.end) - parse(a.end); });

    var cardListHTML = function (arr) { return arr.map(function (ev) { return cardHTML(ev, now); }).join(''); };

    /* '진행 중' — 전체 보기에서는 앞 3장만 두고, 나머지는 #ongoing-extra 로 접는다 */
    var collapseOngoing = eventFilter === 'all' && lists.ongoing.length > ONGOING_PREVIEW;
    var onHead = collapseOngoing ? lists.ongoing.slice(0, ONGOING_PREVIEW) : lists.ongoing;
    var onTail = collapseOngoing ? lists.ongoing.slice(ONGOING_PREVIEW) : [];

    $('#ongoing-list').innerHTML = onHead.length
      ? cardListHTML(onHead)
      : '<p class="fineprint">이 조건에 진행 중인 일정이 없단다.</p>';

    var ongoingExtra = $('#ongoing-extra');
    if (ongoingExtra) {
      ongoingExtra.innerHTML = cardListHTML(onTail);
      ongoingExtra.hidden = !(onTail.length && ongoingExpanded);
    }
    var ongoingMoreBtn = $('#ongoing-more');
    if (ongoingMoreBtn) {
      ongoingMoreBtn.hidden = !collapseOngoing;
      ongoingMoreBtn.setAttribute('aria-expanded', ongoingExpanded ? 'true' : 'false');
      ongoingMoreBtn.setAttribute('aria-controls', 'ongoing-extra');
      ongoingMoreBtn.querySelector('.more-toggle-label').textContent = ongoingExpanded ? '진행 중인 일정 접기' : '진행 중인 일정 더 보기';
      ongoingMoreBtn.querySelector('.more-toggle-n').textContent = ongoingExpanded ? '' : onTail.length + '개';
    }

    /* '곧 시작' — 전체 보기에서는 앞 4장만 두고, 나머지는 #upcoming-extra 로 접는다 */
    var collapseUpcoming = eventFilter === 'all' && lists.upcoming.length > UPCOMING_PREVIEW;
    var upHead = collapseUpcoming ? lists.upcoming.slice(0, UPCOMING_PREVIEW) : lists.upcoming;
    var upTail = collapseUpcoming ? lists.upcoming.slice(UPCOMING_PREVIEW) : [];

    $('#upcoming-list').innerHTML = upHead.length
      ? cardListHTML(upHead)
      : '<p class="fineprint">이 조건에 예정된 일정이 없단다.</p>';

    var extra = $('#upcoming-extra');
    if (extra) {
      extra.innerHTML = cardListHTML(upTail);
      extra.hidden = !(upTail.length && upcomingExpanded);
    }
    var moreBtn = $('#upcoming-more');
    if (moreBtn) {
      moreBtn.hidden = !collapseUpcoming;
      moreBtn.setAttribute('aria-expanded', upcomingExpanded ? 'true' : 'false');
      moreBtn.setAttribute('aria-controls', 'upcoming-extra');
      moreBtn.querySelector('.more-toggle-label').textContent = upcomingExpanded ? '예정 일정 접기' : '예정 일정 더 보기';
      moreBtn.querySelector('.more-toggle-n').textContent = upcomingExpanded ? '' : upTail.length + '개';
    }

    $('#ongoing-count').textContent = lists.ongoing.length;
    $('#upcoming-count').textContent = lists.upcoming.length;

    var pastWrap = $('#past-wrap');
    if (lists.past.length) {
      pastWrap.hidden = false;
      $('#past-count').textContent = '(' + lists.past.length + ')';
      $('#past-list').innerHTML = lists.past.map(function (ev) { return cardHTML(ev, now); }).join('');
    } else {
      pastWrap.hidden = true;
    }

    var meta = window.HUB_META || {};
    $('#events-fineprint').textContent = '일정 최종 확인: ' + (meta.verifiedAt || '-') + ' · 출처: ' + (meta.verifiedFrom || '') +
      '. ' + (meta.disclaimer || '');

    renderWeek(now);
    updateHero(now);
    updateTimers(now);
    renderFrontDesk();
  }

  /* ─────────────── 이번 주 요일별 한눈 (미니 주간 달력) ───────────────
     목록을 내려 보기 전에 이번 주 월~일 어느 날에 무슨 일정이 걸렸는지 한 줄로 보여 준다.
     요일 칸을 누르면 그 날 일정만 모은 시트가 열리고, 일정을 누르면 기존 상세 시트로 이어진다.
     요일 계산은 전부 KST 고정(KST_OFFSET)이라 기기 시간대와 무관하단다. */
  var WEEK_DOW = ['월', '화', '수', '목', '금', '토', '일'];
  var WEEK_CATS = {
    community: { cls: 'is-community', label: '커뮤니티' },
    spotlight: { cls: 'is-spotlight', label: '스포트라이트' },
    max: { cls: 'is-max', label: '맥스배틀' },
    raid: { cls: 'is-raid', label: '레이드' },
    gbl: { cls: 'is-gbl', label: '배틀리그' },
    event: { cls: 'is-event', label: '이벤트' }
  };
  var WEEK_ORDER = ['community', 'spotlight', 'max', 'raid', 'gbl', 'event'];

  /* KST 날짜 키(YYYY-MM-DD) — kstDateKey 의 숫자 키를 문자열로 */
  function dayKey(ms) {
    var k = kstDateKey(ms);
    return String(Math.floor(k / 10000)) + '-' + pad(Math.floor(k % 10000 / 100)) + '-' + pad(k % 100);
  }

  /* 이번 주 월요일 00:00(KST)부터 7일 */
  function weekDays(now) {
    var d = new Date(now + KST_OFFSET);
    var sinceMon = (d.getUTCDay() + 6) % 7;
    var monday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - KST_OFFSET - sinceMon * DAY;
    var days = [];
    for (var i = 0; i < 7; i++) {
      var start = monday + i * DAY;
      days.push({ key: dayKey(start), ms: start, date: new Date(start + KST_OFFSET), i: i });
    }
    return days;
  }

  /* 그 날(KST 00:00~24:00)에 조금이라도 걸쳐 있는 일정 — 시작·종료가 없는 일정은 열린 쪽으로 본다 */
  function weekDayEvents(day) {
    var end = day.ms + DAY;
    return EVENTS.filter(function (ev) {
      var s = parse(ev.start), e = parse(ev.end);
      if (s === null && e === null) return false;
      if (s === null) s = -Infinity;
      if (e === null) e = Infinity;
      return s < end && e > day.ms;
    }).sort(function (a, b) {
      var pa = WEEK_ORDER.indexOf(a.category), pb = WEEK_ORDER.indexOf(b.category);
      pa = pa < 0 ? 9 : pa;
      pb = pb < 0 ? 9 : pb;
      if (pa !== pb) return pa - pb;
      return (parse(a.start) || 0) - (parse(b.start) || 0);
    });
  }

  function renderWeek(now) {
    var host = $('#week-grid');
    if (!host) return;
    var days = weekDays(now);
    var todayKey = dayKey(now);
    var html = '';
    days.forEach(function (day) {
      var evs = weekDayEvents(day);
      var cats = [], seen = {};
      evs.forEach(function (ev) {
        if (!seen[ev.category] && cats.length < 4) { seen[ev.category] = 1; cats.push(ev.category); }
      });
      var dots = cats.map(function (c) {
        return '<span class="wk-dot ' + (WEEK_CATS[c] ? WEEK_CATS[c].cls : 'is-event') + '"></span>';
      }).join('');
      var isToday = day.key === todayKey;
      var isPast = day.ms + DAY <= now;
      var label = (day.date.getUTCMonth() + 1) + '월 ' + day.date.getUTCDate() + '일 ' + WEEK_DOW[day.i] + '요일' +
        (evs.length ? ' — 일정 ' + evs.length + '개' : ' — 일정 없음');
      html += '<button class="week-cell' + (isToday ? ' is-today' : '') + (isPast ? ' is-past' : '') + '" type="button"' +
        ' data-week-day="' + day.key + '" aria-label="' + label + '"' + (isToday ? ' aria-current="date"' : '') + '>' +
        '<span class="wk-dow">' + WEEK_DOW[day.i] + '</span>' +
        '<span class="wk-date">' + day.date.getUTCDate() + '</span>' +
        '<span class="wk-dotrow">' + (dots || '<span class="wk-dot is-none"></span>') + '</span>' +
        '<span class="wk-n">' + (evs.length ? evs.length : '–') + '</span>' +
      '</button>';
    });
    host.innerHTML = html;
    var range = $('#week-range');
    if (range) {
      range.textContent = (days[0].date.getUTCMonth() + 1) + '/' + days[0].date.getUTCDate() + ' ~ ' +
        (days[6].date.getUTCMonth() + 1) + '/' + days[6].date.getUTCDate() + ' (KST)';
    }
  }

  function weekTimeText(ev) {
    var s = parse(ev.start), e = parse(ev.end);
    if (s && e && kstDateKey(s) === kstDateKey(e)) return kstHM(s) + ' ~ ' + kstHM(e);
    if (s && e) return kstMD(s) + ' ' + kstHM(s) + ' ~ ' + kstMD(e) + ' ' + kstHM(e);
    if (e) return kstMD(e) + ' ' + kstHM(e) + ' 종료';
    if (s) return kstMD(s) + ' ' + kstHM(s) + ' 시작';
    return '';
  }

  /* 요일 칸을 눌렀을 때 — 그 날 일정만 모은 시트 (일정 상세 시트를 그대로 빌려 쓴다) */
  function openWeekDay(key, opts) {
    opts = opts || {};
    var day = null;
    weekDays(Date.now()).forEach(function (d) { if (d.key === key) day = d; });
    if (!day) return;
    var body = $('#ev-sheet-body');
    if (!body) return;
    var now = Date.now();
    var evs = weekDayEvents(day);
    var dateLabel = (day.date.getUTCMonth() + 1) + '월 ' + day.date.getUTCDate() + '일 (' + WEEK_DOW[day.i] + ')';
    var items = evs.map(function (ev) {
      var cat = WEEK_CATS[ev.category] || WEEK_CATS.event;
      var st = eventState(ev, now);
      var stLabel = st === 'ongoing' ? '진행 중' : st === 'upcoming' ? '예정' : '종료';
      return '<button class="week-day-item" type="button" data-sheet-event="' + ev.id + '">' +
        '<span class="wd-badge ' + cat.cls + '">' + cat.label + '</span>' +
        '<span class="wd-body">' +
          '<span class="wd-title">' + ev.title + '</span>' +
          '<span class="wd-time">' + weekTimeText(ev) +
            ' <em class="wd-state' + (st === 'ongoing' ? ' is-live' : '') + '">' + stLabel + '</em></span>' +
        '</span>' +
      '</button>';
    }).join('');
    body.innerHTML = '<div class="week-day">' +
      '<h2 class="ev-sheet-title" id="ev-sheet-title">' + dateLabel + ' 일정</h2>' +
      '<p class="ev-sheet-when">' + (evs.length
        ? '이 날에 걸린 일정 ' + evs.length + '개란다. 누르면 자세히 볼 수 있단다.'
        : '이 날은 걸린 일정이 없단다. 위아래 날짜를 눌러 보렴.') + '</p>' +
      (items ? '<div class="week-day-list">' + items + '</div>' : '') +
    '</div>';
    body.scrollTop = 0;
    var kicker = document.querySelector('.ev-sheet-kicker');
    if (kicker) kicker.textContent = '이번주 일정 한눈에 보기';
    $('#ev-sheet-backdrop').hidden = false;
    document.body.style.overflow = 'hidden';
    evSheet.id = null;
    evSheet.pushed = false;
    if (opts.restore) {
      evSheet.pushed = true;
    } else if (history.pushState) {
      try { history.pushState({ weekDay: key }, '', location.href); evSheet.pushed = true; }
      catch (err) { /* 파일 주소·보안 설정으로 막히면 기록 없이 동작 */ }
    }
    if (!opts.restore) {
      var box = document.querySelector('.ev-sheet');
      if (box) { try { box.focus({ preventScroll: true }); } catch (err2) { box.focus(); } }
      track('week_day_open', { day: key, events: evs.length });
    }
  }

  function initWeek() {
    var grid = $('#week-grid');
    if (!grid) return;
    grid.addEventListener('click', function (e) {
      var cell = e.target.closest('.week-cell');
      if (!cell) return;
      openWeekDay(cell.getAttribute('data-week-day'));
    });
  }

  /* ─────────────── 첫 화면 '바로 활용하기' 카드 ───────────────
     일정만 보고 나가지 않도록 레이드 카운터·한글 검색식·IV 계산기·공략으로 바로 보낸다. */
  function initHubQuick() {
    var root = $('#tab-events');
    if (!root) return;
    root.addEventListener('click', function (e) {
      var card = e.target.closest('[data-hub-goto]');
      if (!card) return;
      var tab = card.getAttribute('data-hub-goto');
      if (TABS.indexOf(tab) < 0) return;
      track('hub_quick_click', { target_tab: tab, card: card.getAttribute('data-hub-card') || '' });
      switchTab(tab);
      var anchor = card.getAttribute('data-hub-anchor');
      var el = anchor ? document.getElementById(anchor) : null;
      /* 접혀 있는 패널(내 레이드 덱 진단·검색식 생성기)로 들어갈 때는 펼쳐서 보여 준다 */
      if (el && el.tagName === 'DETAILS') el.open = true;
      /* 다른 계산기·파티 진단 안의 목적지면 그 칩을 먼저 켜야 화면에 있다 */
      revealContaining(el);
      if (el && el.scrollIntoView) {
        try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { window.scrollTo(0, 0); }
      } else { window.scrollTo(0, 0); }
    });
  }

  /* ─────────────── 첫 화면 3갈래 입구 (보소 카운터 · 도감 검색 · 배틀리그) ───────────────
     방문자가 일정보다 먼저 찾는 세 가지를 히어로 바로 아래에 두고, 실시간 보스 스프라이트로
     지금 몇 개가 열렸는지 보여 준다. 누르면 해당 탭의 그 자리로 바로 내려간다. */
  function fdSprites(ids) {
    return ids.map(function (id) {
      return '<img class="fd-sprite" src="' + SPRITE(id) + '" alt="" loading="lazy" width="44" height="44" ' +
        'onerror="__spriteFallback(this)||(this.style.visibility=\'hidden\')">';
    }).join('');
  }

  function renderFrontDesk() {
    var art = $('#fd-art-raid');
    if (!art) return;

    var now = [], soon = [], rot = [];
    BOSSES.forEach(function (b) {
      var p = bossPhase(b);
      if (p === 'now') now.push(b);
      else if (p === 'rot') rot.push(b);
      else if (p === 'soon') soon.push(b);
    });
    now.sort(function (a, b) { return (parse(a.end) || 0) - (parse(b.end) || 0); });
    soon.sort(function (a, b) { return (parse(a.start) || 0) - (parse(b.start) || 0); });

    var picks = [], seenDex = {};
    now.concat(soon).forEach(function (b) {
      if (picks.length >= 3 || seenDex[b.dex]) return;
      seenDex[b.dex] = 1;
      picks.push(b);
    });
    art.innerHTML = picks.length ? fdSprites(picks.map(function (b) { return b.dex; })) : uiIco('ball');
    var raidDesc = $('#fd-desc-raid');
    if (raidDesc) {
      raidDesc.textContent = now.length
        ? '지금 ' + now.length + '개 · 예정 ' + soon.length + '개' + (rot.length ? ' · 로테이션 ' + rot.length + '종' : '')
        : '예정 ' + soon.length + '개 · 지금은 없음' + (rot.length ? ' · 로테이션 ' + rot.length + '종' : '');
    }

    var dexArt = $('#fd-art-dex');
    if (dexArt && DEX.length) {
      dexArt.innerHTML = fdSprites([150, 448, 6].filter(function (id) {
        return DEX.some(function (p) { return p.id === id; });
      }));
      var dexDesc = $('#fd-desc-dex');
      if (dexDesc) {
        /* 폼은 빼고 종 수로 센다 — '1,024종 · 폼 100' */
        var baseCount = DEX.filter(function (p) { return !p.b; }).length;
        var formCount = DEX.length - baseCount;
        dexDesc.textContent = baseCount.toLocaleString('ko-KR') + '종' + (formCount ? ' · 폼 ' + formCount : '') + ' 수록';
      }
    }

    var pvpArt = $('#fd-art-pvp');
    var top = (PVP_TIER['1500'] || []).slice(0, 3);
    if (pvpArt && top.length) {
      pvpArt.innerHTML = fdSprites(top.map(function (r) { return dexIdOfName(r.n); }));
    }
  }

  /* ─────────────── 일정 카드 단추 (카운터 바로가기 · 검색식 복사 · 상세 시트) ───────────────
     카드 몸통을 눌러도 상세 시트가 열린다. 다만 카드 안의 단추·링크([추천 카운터 보기]·[검색식 복사])를
     누를 때는 그 단추의 일만 하고 시트는 열지 않는다 — e.target.closest('button, a') 로 먼저 거른다. */
  function toggleOngoingMore() {
    ongoingExpanded = !ongoingExpanded;
    track('events_ongoing_more', { expanded: ongoingExpanded ? 1 : 0, total: $('#ongoing-count') ? $('#ongoing-count').textContent : '' });
    renderEvents();
    if (!ongoingExpanded) {
      var title = $('#ongoing-title');
      if (title && title.getBoundingClientRect().top < 0) {
        try { title.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { window.scrollTo(0, 0); }
      }
    }
  }

  function toggleUpcomingMore() {
    upcomingExpanded = !upcomingExpanded;
    track('events_show_more', { expanded: upcomingExpanded ? 1 : 0, total: $('#upcoming-count') ? $('#upcoming-count').textContent : '' });
    renderEvents();
    /* 접을 때는 목록 제목이 화면 위로 올라가 있으면 제목 자리로 데려온다 —
       펼쳐진 카드가 사라지면서 엉뚱한 곳에 남지 않게. */
    if (!upcomingExpanded) {
      var title = $('#upcoming-title');
      if (title && title.getBoundingClientRect().top < 0) {
        try { title.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { window.scrollTo(0, 0); }
      }
    }
  }

  function initEventCards() {
    var root = $('#tab-events');
    if (!root) return;
    root.addEventListener('click', function (e) {
      if (e.target.closest('#ongoing-more')) { toggleOngoingMore(); return; }
      if (e.target.closest('#upcoming-more')) { toggleUpcomingMore(); return; }
      var cta = e.target.closest('[data-open-boss]');
      if (cta) {
        openBossFromEvent(cta.getAttribute('data-open-boss'), cta.getAttribute('data-event-id'));
        return;
      }
      var cpBtn = e.target.closest('[data-copy-preset]');
      if (cpBtn) {
        var cid = cpBtn.getAttribute('data-copy-preset');
        var cev = EVENTS.filter(function (x) { return x.id === cid; })[0];
        var cres = cev ? resolveEventPreset(cev) : null;
        if (cres) esCopy(cres.code, { btn: cpBtn, presetId: cres.id, source: 'event_card', eventId: cid });
        return;
      }
      var moreBtn = e.target.closest('[data-open-event]');
      if (moreBtn) {
        openEventSheet(moreBtn.getAttribute('data-open-event'));
        return;
      }
      /* 카드 안 단추·링크는 각자 할 일이 있으니 여기서 멈춘다 */
      if (e.target.closest('button, a')) return;
      var card = e.target.closest('.event-card');
      if (card) openEventSheet(card.getAttribute('data-event-id'));
    });
  }

  /* ─────────────── 일정 카드 상세 시트 ───────────────
     카드 겉면은 짧게 두고, 등장 포켓몬·핵심 보너스·관련 공략은 이 시트에서 보여 준다.
     모바일은 아래에서 올라오는 시트, 넓은 화면은 가운데 모달식으로 뜨다(styles.css). */
  var WDAY = ['일', '월', '화', '수', '목', '금', '토'];

  /* 12.01(화) 10:00 — 상세 시트용 KST 표기 */
  function kstFull(ms) {
    if (ms === null || ms === undefined) return '';
    var d = new Date(ms + KST_OFFSET);
    return pad(d.getUTCMonth() + 1) + '.' + pad(d.getUTCDate()) + '(' + WDAY[d.getUTCDay()] + ') ' +
      pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
  }

  var evSheet = { id: null, pushed: false };

  function eventSheetMonHTML(m) {
    if (!m || !m.dex) return '';
    var p = dexById(m.dex);
    var label = m.name || (p ? p.n : '#' + m.dex);
    /* 도감에 있는 종만 눌러서 도감 상세로 보낸다 — 지역 폼·영물폼은 도감에 있어서 눌리고,
       메가진화·거다이맥스는 도감 항목이 아니라 정적인 칩으로 둔다 */
    var tag = p ? 'button' : 'div';
    var attrs = p
      ? ' type="button" data-ev-dex="' + m.dex + '" aria-label="' + escHTML(label) + ' 도감 상세 보기"'
      : '';
    return '<' + tag + ' class="ev-mon' + (p ? '' : ' is-static') + '"' + attrs + '>' +
      '<span class="ev-mon-art">' +
        '<img src="' + SPRITE(m.dex) + '" alt="" loading="lazy" width="52" height="52" ' +
          'onerror="__spriteFallback(this)||(this.style.visibility=\'hidden\')">' +
      '</span>' +
      '<span class="ev-mon-name">' + label +
        (m.shiny ? '<span class="ev-mon-shiny" title="이로치" aria-label="이로치">✨</span>' : '') +
      '</span>' +
      (m.role ? '<span class="ev-mon-role">' + m.role + '</span>' : '') +
    '</' + tag + '>';
  }

  /* group 이 붙은 일정은 '포켓스톱 / 야생 / 1성 · 3성 · 5성 레이드'처럼
     묶음 소제목으로 나눠 한눈에 들어오게 보여 준다. group 이 없으면 예전처럼 한 그리드. */
  function eventSheetMonGroupsHTML(list) {
    var out = '', group = null, mons = [];
    var flush = function () {
      if (!mons.length) return;
      var head = group
        ? '<h4 class="ev-mon-group-h">' + escHTML(group.name) +
          '<span class="ev-mon-group-n">' + mons.length + '종</span>' +
          (group.note ? '<span class="ev-mon-group-note">' + escHTML(group.note) + '</span>' : '') +
          '</h4>'
        : '';
      out += '<section class="ev-mon-group">' + head +
        '<div class="ev-mon-grid">' + mons.join('') + '</div></section>';
      mons = [];
    };
    list.forEach(function (m) {
      if (!m || !m.dex) return;
      var g = m.group || '';
      if (g !== (group ? group.name : '')) {
        flush();
        group = g ? { name: g, note: m.groupNote || '' } : null;
      }
      mons.push(eventSheetMonHTML(m));
    });
    flush();
    return out;
  }

  function eventSheetHTML(ev, now) {
    var st = eventState(ev, now);
    var s = parse(ev.start), e = parse(ev.end);
    var stLabel = st === 'ongoing' ? '진행 중' : (st === 'upcoming' ? '예정' : '종료');
    var when = s ? kstFull(s) + ' ~ ' + kstFull(e) : kstFull(e) + ' 종료';
    var timerAttr = st === 'upcoming' ? 'data-count-start="' + ev.start + '"' : 'data-count-end="' + ev.end + '"';

    var monList = (ev.featuredMons || []).filter(function (m) { return !!(m && m.dex); });
    var monGrouped = monList.some(function (m) { return !!m.group; });
    var mons = monList.length
      ? (monGrouped
          ? '<div class="ev-mon-groups">' + eventSheetMonGroupsHTML(monList) + '</div>'
          : '<div class="ev-mon-grid">' + monList.map(eventSheetMonHTML).join('') + '</div>')
      : '';
    var hasDexMon = monList.some(function (m) { return !!dexById(m.dex); });

    var bonusHTML = (ev.bonuses && ev.bonuses.length)
      ? '<h3 class="ev-sheet-h">' + uiIco('gift', 'ev-sheet-h-ico') + ' 핵심 보너스</h3>' +
        '<ul class="ev-sheet-bonus">' + ev.bonuses.map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul>'
      : '';

    var monHTML = mons
      ? '<h3 class="ev-sheet-h">' + uiIco('ball', 'ev-sheet-h-ico') + ' 등장 포켓몬' +
        (hasDexMon ? '<span class="ev-sheet-h-sub">누르면 도감 상세로</span>' : '') + '</h3>' + mons
      : '';

    /* 하단 단추 — 있는 것만 단다 */
    var acts = '';
    if (ev.blogUrl) {
      acts += '<a class="ev-sheet-btn is-blog" href="' + escHTML(ev.blogUrl) + '" target="_blank" rel="noopener">' +
        uiIco('book') + ' 오박사 블로그 공략 보기 <span aria-hidden="true">↗</span></a>';
    }
    if (st !== 'past' && ev.boss && bossExists(ev.boss)) {
      acts += '<button class="ev-sheet-btn" type="button" data-open-boss="' + ev.boss + '" data-event-id="' + ev.id + '">' +
        uiIco('target') + ' 추천 카운터 보기</button>';
    }
    if (st !== 'past' && resolveEventPreset(ev)) {
      acts += '<button class="ev-sheet-btn is-copy" type="button" data-copy-preset="' + ev.id + '" data-event-id="' + ev.id + '">' +
        uiIco('copy') + ' 정리 검색식 복사</button>';
    }
    if (ev.guideSlug) {
      acts += '<a class="ev-sheet-btn is-guide" href="guide/' + encodeURIComponent(ev.guideSlug) + '.html">' +
        uiIco('compass') + ' 관련 공략 보기</a>';
    }
    /* 이 일정을 글로 정리한 정적 페이지(events/<id>.html) — 카톡·검색으로 들어온 사람도 같은 내용을 본다 */
    if (ev.page && st !== 'past') {
      acts += '<a class="ev-sheet-btn is-guide" href="' + escHTML(ev.page) + '">' +
        uiIco('book') + ' 이벤트 정리 보기</a>';
    }
    /* 같은 콜라보·같은 기간의 다른 일정으로 넘어가는 단추 */
    if (ev.relatedEvent) {
      var relEv = null;
      for (var ri = 0; ri < EVENTS.length; ri++) if (EVENTS[ri].id === ev.relatedEvent) { relEv = EVENTS[ri]; break; }
      if (relEv) {
        acts += '<button class="ev-sheet-btn is-rel" type="button" data-sheet-event="' + ev.relatedEvent + '">' +
          uiIco('calendar') + ' ' + escHTML(ev.relatedLabel || '관련 일정 보기') + '</button>';
      }
    }
    if (ev.tabLink && ev.tabLink.href) {
      if (ev.tabLink.href.charAt(0) === '#') {
        acts += '<button class="ev-sheet-btn is-guide" type="button" data-sheet-tab="' +
          escHTML(ev.tabLink.href.slice(1)) + '">' + uiIco('compass') + ' ' + ev.tabLink.label + '</button>';
      } else {
        acts += '<a class="ev-sheet-btn is-guide" href="' + escHTML(ev.tabLink.href) + '">' +
          uiIco('compass') + ' ' + ev.tabLink.label + '</a>';
      }
    }

    return '' +
      '<div class="ev-sheet-top">' +
        '<span class="event-badge' + (st === 'ongoing' ? ' is-live' : '') + '">' + (ev.badge || '일정') + '</span>' +
        '<span class="ev-sheet-state' + (st === 'ongoing' ? ' is-live' : '') + '">' + stLabel + '</span>' +
        (st !== 'past'
          ? '<span class="ev-sheet-timer-wrap">' +
              '<span class="ev-sheet-timer-lead">' + (st === 'upcoming' ? '시작까지' : '종료까지') + '</span>' +
              '<span class="ev-sheet-timer' + (st === 'ongoing' ? ' is-live' : '') + '" ' + timerAttr + '></span>' +
            '</span>'
          : '') +
      '</div>' +
      '<h2 class="ev-sheet-title" id="ev-sheet-title">' + ev.title + '</h2>' +
      '<p class="ev-sheet-when">' + uiIco('clock', 'ev-sheet-when-ico') + ' ' + when + ' <span class="ev-sheet-kst">KST</span></p>' +
      /* 단톡방 요약 복사 · 카드 저장 — js/event-share.js 가 문구와 PNG 를 만든다.
         긴 목록을 스크롤하지 않아도 누를 수 있게 시트 머리 바로 아래에 둔다. */
      '<div class="ev-sheet-share">' +
        '<button class="ev-sheet-btn is-copy" type="button" data-event-share="copy" data-event-id="' + ev.id +
          '">' + uiIco('copy') + ' 단톡방 요약 복사</button>' +
        '<button class="ev-sheet-btn is-card" type="button" data-event-share="card" data-event-id="' + ev.id +
          '">' + uiIco('image') + ' 카드 저장 (PNG)</button>' +
      '</div>' +
      '<div class="ev-sheet-hero">' +
        eventIconHTML(ev) +
        '<p class="ev-sheet-desc">' + ev.desc + '</p>' +
      '</div>' +
      bonusHTML +
      monHTML +
      (ev.tip ? '<p class="event-tip ev-sheet-tip">' + uiIco('bulb', 'tip-ico') + ' ' + ev.tip + '</p>' : '') +
      (acts ? '<div class="ev-sheet-actions">' + acts + '</div>' : '') +
      (ev.source
        ? '<p class="ev-sheet-src">출처 <a href="' + escHTML(ev.source) + '" target="_blank" rel="noopener">LeekDuck 일정 원문 ↗</a>' +
          ' · 해외 공지 시각을 한국 시간으로 옮긴 값이라 게임 안 공지와 다르면 게임이 우선이란다.</p>'
        : '');
  }

  function evSheetPushHistory(id) {
    evSheet.pushed = false;
    if (!history.pushState) return;
    try {
      history.pushState({ evModal: id }, '', location.href);
      evSheet.pushed = true;
    } catch (err) { /* 파일 주소·보안 설정으로 막히면 기록 없이 동작 */ }
  }

  function openEventSheet(id, opts) {
    opts = opts || {};
    var ev = null;
    for (var i = 0; i < EVENTS.length; i++) if (EVENTS[i].id === id) { ev = EVENTS[i]; break; }
    var body = $('#ev-sheet-body');
    if (!ev || !body) return;
    evSheet.id = id;
    var kicker2 = document.querySelector('.ev-sheet-kicker');
    if (kicker2) kicker2.textContent = '일정 상세';
    body.innerHTML = eventSheetHTML(ev, Date.now());
    body.scrollTop = 0;
    $('#ev-sheet-backdrop').hidden = false;
    document.body.style.overflow = 'hidden';
    updateTimers();
    if (opts.restore) evSheet.pushed = true;
    else evSheetPushHistory(id);
    var closeBtn = $('#ev-sheet-close');
    /* 열자마자 닫기(✕) 단추에 포커스가 가면 브라우저 기본 검은 사각 아웃라인이 뜬다.
       시트 상자(tabindex="-1")로 포커스를 옮겨 두고, 탭으로 닫기 단추에 갈 때만 링을 보인다. */
    var sheetBox = document.querySelector('.ev-sheet');
    if (!opts.restore) {
      var focusTarget = sheetBox || closeBtn;
      if (focusTarget) {
        try { focusTarget.focus({ preventScroll: true }); } catch (err2) { focusTarget.focus(); }
      }
    }
    if (!opts.restore) track('event_sheet_open', { event_id: id, category: ev.category || '' });
  }

  function closeEventSheet(opts) {
    opts = opts || {};
    var bd = $('#ev-sheet-backdrop');
    if (!bd || bd.hidden) { evSheet.id = null; return; }
    bd.hidden = true;
    document.body.style.overflow = '';
    evSheet.id = null;
    var pushed = evSheet.pushed;
    evSheet.pushed = false;
    if (opts.history === 'keep') return;
    if (pushed && history.back) history.back();   /* 방금 넣은 기록을 되돌려 뒤로가기가 엉키지 않게 */
  }

  /* 상세 시트 안의 누름 — 도감·카운터·검색식 복사·탭 이동 */
  function initEventSheet() {
    var bd = $('#ev-sheet-backdrop');
    if (!bd) return;
    bd.addEventListener('click', function (e) {
      if (e.target === bd) { closeEventSheet(); return; }
      if (e.target.closest('#ev-sheet-close')) { closeEventSheet(); return; }

      var mon = e.target.closest('[data-ev-dex]');
      if (mon) {
        var dex = parseInt(mon.getAttribute('data-ev-dex'), 10);
        var fromId = evSheet.id;
        closeEventSheet({ history: 'keep' });
        openDex(dex);
        track('event_sheet_to_dex', { pokemon_no: dex, event_id: fromId || '' });
        return;
      }
      var bossBtn = e.target.closest('[data-open-boss]');
      if (bossBtn) {
        var bid = bossBtn.getAttribute('data-open-boss');
        var eid = bossBtn.getAttribute('data-event-id');
        closeEventSheet({ history: 'keep' });
        openBossFromEvent(bid, eid);
        return;
      }
      var cpBtn = e.target.closest('[data-copy-preset]');
      if (cpBtn) {
        var cid = cpBtn.getAttribute('data-copy-preset');
        var cev = EVENTS.filter(function (x) { return x.id === cid; })[0];
        var cres = cev ? resolveEventPreset(cev) : null;
        if (cres) esCopy(cres.code, { btn: cpBtn, presetId: cres.id, source: 'event_sheet', eventId: cid });
        return;
      }
      /* 이벤트 상세 시트의 '단톡방 요약 복사' · '카드 저장 (PNG)' */
      var shBtn = e.target.closest('[data-event-share]');
      if (shBtn) {
        var shEv = EVENTS.filter(function (x) { return x.id === shBtn.getAttribute('data-event-id'); })[0];
        if (shEv) shareEvent(shEv, shBtn.getAttribute('data-event-share'), shBtn);
        return;
      }
      var relBtn = e.target.closest('[data-sheet-event]');
      if (relBtn) {
        /* 시트를 닫지 않고 그 자리에서 다른 일정 상세로 바꿔 끼운다 */
        var relId = relBtn.getAttribute('data-sheet-event');
        var fromEventId = evSheet.id || '';
        openEventSheet(relId, { restore: true });
        track('event_sheet_to_event', { from_event_id: fromEventId, to_event_id: relId || '' });
        var relBody = $('#ev-sheet-body');
        if (relBody) relBody.scrollTop = 0;
        return;
      }
      var tabBtn = e.target.closest('[data-sheet-tab]');
      if (tabBtn) {
        var tab = tabBtn.getAttribute('data-sheet-tab');
        closeEventSheet({ history: 'keep' });
        switchTab(tab);
        window.scrollTo(0, 0);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var el = $('#ev-sheet-backdrop');
      if (el && !el.hidden) closeEventSheet();
    });
  }

  function updateHero(now) {
    var best = null;
    EVENTS.forEach(function (ev) {
      var s = parse(ev.start), e = parse(ev.end);
      var boundary, mode;
      if (s !== null && now < s) { boundary = s; mode = 'start'; }
      else if (e !== null && now < e) { boundary = e; mode = 'end'; }
      else return;
      var gap = boundary - now;
      // 20분 이내 임박 이벤트 우선, 그 외엔 가까운 순
      var score = gap - (ev.priority || 0) * 60000 * (gap < 3 * 3600000 ? 3 : 0);
      if (!best || score < best.score) best = { ev: ev, boundary: boundary, mode: mode, score: score };
    });

    if (!best) return;
    var ev = best.ev;
    var label = $('#hero-label'), title = $('#hero-title'), sub = $('#hero-sub'), bar = $('#hero-progress');
    var urgent = best.boundary - now < 3600000;

    label.textContent = best.mode === 'end' ? '종료까지' : '시작까지';
    label.className = 'hero-label' + (best.mode === 'end' ? ' is-ongoing' : '') + (urgent ? ' is-soon' : '');
    title.textContent = ev.title;
    sub.textContent = (ev.badge ? ev.badge + ' · ' : '') +
      (parse(ev.start) ? kstMD(parse(ev.start)) + ' ' + kstHM(parse(ev.start)) + ' ~ ' : '~ ') +
      kstMD(parse(ev.end)) + ' ' + kstHM(parse(ev.end)) + ' (KST)';

    renderHeroMon(ev);

    var timer = $('#hero-timer');
    timer.textContent = formatRemain(best.boundary - now);
    timer.classList.toggle('is-urgent', urgent);

    if (best.mode === 'end' && parse(ev.start)) {
      var total = parse(ev.end) - parse(ev.start);
      var done = now - parse(ev.start);
      bar.style.width = Math.max(0, Math.min(100, (done / total) * 100)).toFixed(1) + '%';
    } else {
      bar.style.width = '0%';
    }

    renderHeroNext(now, ev.id);
  }

  /* ─────────────── 히어로 배너 주인공 포켓몬 ───────────────
     가장 가까운 일정의 주인공 포켓몬을 배너 오른쪽에 띄운다. PokeAPI Showdown 움직이는 GIF 를
     먼저 쓰고 안 되면 공식 일러스트(정지)로 넘어간다. 같은 포켓몬일 때는 다시 그리지 않아서
     GIF 가 매초 처음부터 재생되지 않는다.
     누르면 공격/애교 모션이 번갈아 나가고, 가끔 이로치로 잠깐 변한다. */
  var HERO_MON_SHOWDOWN = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/showdown/';
  var HERO_MON_CRY = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/';
  var HERO_MON_CRY_MIRROR = 'https://cdn.jsdelivr.net/gh/PokeAPI/cries@main/cries/pokemon/latest/';
  var HERO_ATTACK_LINES = [
    '크아앙! 힘 좀 써볼까!',
    '슥—! 한 방 먹어보겠다!',
    '오늘 배틀은 내가 나간다!',
    '으라차! 약점만 찌르면 돼!'
  ];
  var HERO_CHARM_LINES = [
    '쓰다듬어 줘서 기분 좋아!',
    '히히, 한 번 더 불러줬구나!',
    '같이 레이드하러 갈까?',
    '오늘도 만나서 반가워!'
  ];
  var HERO_MON_MASCOT = 25;   /* 일정에 주인공이 하나도 없을 때 띄우는 기본 마스코트(피카츄) */
  /* 주인공 포켓몬 대신 공식 로고 그림을 띄우는 일정(새해 2027 — data/events.js 의 heroLogo)이 누르면 하는 말 */
  var HERO_LOGO_LINES = [
    '새해 2027! 다 같이 반짝이자!',
    '확정 반짝 55회, 준비됐구나?',
    '3갈래 리서치 중 뭘 고를까?',
    '2027년 새해 복 많이 받으렴!'
  ];
  var heroMonDex = null, heroMonLogo = '', heroMonEventId = null;
  var heroMonTaps = 0, heroMonLastLine = '', heroMonShinySeen = false;
  var heroMonEngaged = false;  /* 한 번이라도 눌렀으면 '나를 눌러봐' 힌트는 다시 띄우지 않는다 */
  var heroMonClassTimer = 0, heroMonBubbleTimer = 0, heroMonShinyTimer = 0, heroMonFxTimer = 0;

  function heroMonName(dex) {
    var p = dexById(dex);
    return p && p.n ? p.n : '히어로 포켓몬';
  }

  /* 같은 대사가 연달아 나오지 않게 한 줄 고른다 */
  function heroMonLine(pool) {
    var line = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && line === heroMonLastLine) {
      line = pool[(pool.indexOf(line) + 1) % pool.length];
    }
    heroMonLastLine = line;
    return line;
  }

  /* 모션·말풍선·이로치를 원래대로 되돌린다 — 포켓몬이 바뀌거나 화면을 다시 그릴 때 */
  function heroMonReset(box) {
    if (heroMonClassTimer) { clearTimeout(heroMonClassTimer); heroMonClassTimer = 0; }
    if (heroMonBubbleTimer) { clearTimeout(heroMonBubbleTimer); heroMonBubbleTimer = 0; }
    if (heroMonShinyTimer) { clearTimeout(heroMonShinyTimer); heroMonShinyTimer = 0; }
    if (heroMonFxTimer) { clearTimeout(heroMonFxTimer); heroMonFxTimer = 0; }
    if (!box) box = $('#hero-mon');
    if (!box) return;
    box.classList.remove('is-attack', 'is-charm', 'is-shiny');
    var fx = box.querySelector('.hero-mon-fx');
    var bubble = box.querySelector('.hero-mon-bubble');
    var img = box.querySelector('.hero-mon-img');
    if (fx) fx.innerHTML = '';
    if (bubble) { bubble.classList.remove('is-on'); bubble.textContent = ''; }
    if (img && img.getAttribute('data-shiny')) {
      img.src = img.getAttribute('data-src-normal') || (heroMonDex ? HERO_MON_SHOWDOWN + heroMonDex + '.gif' : img.src);
      img.removeAttribute('data-shiny');
      img.removeAttribute('data-src-normal');
    }
  }

  /* 어떤 일정이 히어로 배너에 올라오든(새 이벤트 추가·업데이트 포함) 옆 포켓몬이 비지 않게
     도감번호를 정한다. 1) pokemonId 2) featuredMons 첫 마리 3) boss 의 도감번호 4) 기본 마스코트(피카츄). */
  function heroMonDexFor(ev) {
    if (!ev) return 0;
    var dex = Number(ev.pokemonId) || 0;
    if (dex) return dex;
    var fm = ev.featuredMons;
    if (fm && fm.length) {
      for (var i = 0; i < fm.length; i++) {
        var fd = fm[i] ? Number(fm[i].dex) || 0 : 0;
        if (fd) return fd;
      }
    }
    if (ev.boss) {
      for (var j = 0; j < BOSSES.length; j++) {
        if (BOSSES[j].id === ev.boss) {
          var bd = Number(BOSSES[j].dex) || 0;
          if (bd) return bd;
        }
      }
    }
    return HERO_MON_MASCOT;
  }

  function renderHeroMon(ev) {
    var card = $('#hero-card'), box = $('#hero-mon');
    if (!box) return;
    /* heroLogo 가 있는 일정은 주인공 포켓몬 대신 그 로고(공식 Pokémon GO 로고 타일)를 띄운다 */
    var logo = ev && ev.heroLogo ? String(ev.heroLogo) : '';
    var dex = logo ? 0 : heroMonDexFor(ev);
    if (dex === heroMonDex && logo === heroMonLogo) return;
    heroMonDex = dex;
    heroMonLogo = logo;
    heroMonEventId = ev ? ev.id : null;
    heroMonReset(box);
    if (card) card.classList.toggle('has-mon', !!(dex || logo));
    box.classList.toggle('is-logo', !!logo);
    if (!dex && !logo) {
      box.hidden = true;
      box.innerHTML = '';
      box.removeAttribute('aria-label');
      return;
    }
    box.hidden = false;
    box.classList.toggle('is-engaged', heroMonEngaged);
    if (logo) {
      box.setAttribute('aria-label', 'Pokémon GO 공식 로고 — 눌러보면 반응한단다');
      box.innerHTML =
        '<span class="hero-mon-glow"></span>' +
        '<span class="hero-mon-ring" aria-hidden="true"></span>' +
        '<img class="hero-mon-img hero-mon-logo" src="' + logo + '" alt="" width="160" height="160" decoding="async">' +
        '<span class="hero-mon-sparkles" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
        '<span class="hero-mon-fx" aria-hidden="true"></span>' +
        '<span class="hero-mon-hint" aria-hidden="true">눌러봐!</span>' +
        '<span class="hero-mon-bubble" aria-hidden="true"></span>';
      track('hero_mon_view', { event_id: ev.id, hero_logo: logo });
      return;
    }
    box.setAttribute('aria-label', heroMonName(dex) + ' — 눌러보면 반응한단다');
    box.innerHTML =
      '<span class="hero-mon-glow"></span>' +
      '<span class="hero-mon-ring" aria-hidden="true"></span>' +
      '<img class="hero-mon-img" src="' + HERO_MON_SHOWDOWN + dex + '.gif" alt="" width="160" height="160" ' +
        'data-alt-src="' + ART_BASE + dex + '.png" ' +
        'onerror="__spriteFallback(this)||(this.style.visibility=\'hidden\')">' +
      '<span class="hero-mon-sparkles" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
      '<span class="hero-mon-fx" aria-hidden="true"></span>' +
      '<span class="hero-mon-hint" aria-hidden="true">나를 눌러봐!</span>' +
      '<span class="hero-mon-bubble" aria-hidden="true"></span>';
    track('hero_mon_view', { event_id: ev.id, dex_id: dex });
  }

  /* 모션은 클래스를 한 번 뗐다 붙여야 연타해도 처음부터 다시 돈다 */
  function heroMonAnimate(box, cls, ms) {
    box.classList.remove('is-attack', 'is-charm');
    void box.offsetWidth;
    box.classList.add(cls);
    if (heroMonClassTimer) clearTimeout(heroMonClassTimer);
    heroMonClassTimer = setTimeout(function () {
      box.classList.remove(cls);
      heroMonClassTimer = 0;
    }, ms);
  }

  function heroMonSay(box, text, ms) {
    var bubble = box.querySelector('.hero-mon-bubble');
    if (!bubble) return;
    bubble.textContent = text;
    bubble.classList.remove('is-on');
    void bubble.offsetWidth;
    bubble.classList.add('is-on');
    if (heroMonBubbleTimer) clearTimeout(heroMonBubbleTimer);
    heroMonBubbleTimer = setTimeout(function () {
      bubble.classList.remove('is-on');
      heroMonBubbleTimer = 0;
    }, ms || 1800);
  }

  function heroMonBurst(box, kind) {
    var fx = box.querySelector('.hero-mon-fx');
    if (!fx) return;
    var pool = kind === 'attack' ? ['⚡', '💥', '✨']
      : kind === 'shiny' ? ['✨', '⭐', '🌟']
      : kind === 'festival' ? ['🎆', '🎇', '✨']
      : ['💖', '🎵', '✨'];
    var reduce = false;
    try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { reduce = false; }
    fx.innerHTML = '';
    var n = reduce ? 0 : 5;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      s.className = 'hm-fx';
      s.textContent = pool[i % pool.length];
      s.style.setProperty('--dx', (Math.random() * 2 - 1).toFixed(2));
      s.style.setProperty('--dy', (-(0.55 + Math.random() * 0.75)).toFixed(2));
      s.style.setProperty('--rot', Math.round(Math.random() * 70 - 35) + 'deg');
      s.style.setProperty('--delay', Math.round(Math.random() * 110) + 'ms');
      fx.appendChild(s);
    }
    if (heroMonFxTimer) clearTimeout(heroMonFxTimer);
    heroMonFxTimer = setTimeout(function () { fx.innerHTML = ''; heroMonFxTimer = 0; }, 1500);
  }

  /* 울음소리 — 자동재생 차단·코덱·네트워크 실패는 조용히 넘긴다 */
  function heroMonCry(dex) {
    try {
      var audio = new Audio(HERO_MON_CRY + dex + '.ogg');
      audio.volume = 0.3;
      audio.addEventListener('error', function () {
        try {
          var alt = new Audio(HERO_MON_CRY_MIRROR + dex + '.ogg');
          alt.volume = 0.3;
          var p2 = alt.play();
          if (p2 && p2.catch) p2.catch(function () {});
        } catch (e2) { /* 무시 */ }
      });
      var p = audio.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) { /* 무시 */ }
  }

  /* 이로치 — 새 이미지 미리 받기에 성공했을 때만 그림을 바꾼다 */
  function heroMonShiny(box, dex) {
    var img = box.querySelector('.hero-mon-img');
    var url = HERO_MON_SHOWDOWN + 'shiny/' + dex + '.gif';
    var finish = function (ok) {
      if (ok && img && !img.getAttribute('data-shiny')) {
        img.setAttribute('data-src-normal', img.getAttribute('src') || '');
        img.setAttribute('data-shiny', '1');
        img.src = url;
        box.classList.add('is-shiny');
        if (heroMonShinyTimer) clearTimeout(heroMonShinyTimer);
        heroMonShinyTimer = setTimeout(function () {
          heroMonShinyTimer = 0;
          if (img.getAttribute('data-shiny')) {
            img.src = img.getAttribute('data-src-normal') || (HERO_MON_SHOWDOWN + dex + '.gif');
            img.removeAttribute('data-shiny');
            img.removeAttribute('data-src-normal');
          }
          box.classList.remove('is-shiny');
        }, 2600);
      }
      /* 그림을 못 받아도 반짝이·말풍선은 띄운다 */
      heroMonBurst(box, 'shiny');
      heroMonSay(box, '✨ 앗! 색이 다른 모습?!', 2200);
    };
    var finishShiny = finish;
    try {
      var probe = new Image();
      probe.onload = function () { finishShiny(true); };
      /* jsDelivr 가 일부 파일을 막아 두면 raw.githubusercontent.com 으로 한 번 더 시도한다 */
      probe.onerror = function () {
        var retry = new Image();
        retry.onload = function () { finishShiny(true); };
        retry.onerror = function () { finishShiny(false); };
        try { retry.src = RAW_HOST + 'sprites/pokemon/other/showdown/shiny/' + dex + '.gif'; }
        catch (e3) { finishShiny(false); }
      };
      probe.src = url;
    } catch (e) { finishShiny(false); }
  }

  function heroMonTap(box) {
    var dex = heroMonDex, logo = heroMonLogo;
    if (!dex && !logo) return;
    box = box || $('#hero-mon');
    if (!box) return;
    heroMonTaps++;
    if (!heroMonEngaged) {
      heroMonEngaged = true;
      box.classList.add('is-engaged');
    }

    var reaction = heroMonTaps % 2 ? 'attack' : 'charm';
    heroMonAnimate(box, reaction === 'attack' ? 'is-attack' : 'is-charm', 820);
    if (logo) {
      /* 로고에는 울음소리·이로치가 없으니 불꽃놀이 반짝임과 한마디만 */
      heroMonBurst(box, 'festival');
      heroMonSay(box, heroMonLine(HERO_LOGO_LINES));
      track('hero_mon_tap', {
        event_id: heroMonEventId,
        hero_logo: logo,
        reaction: reaction,
        tap_count: heroMonTaps
      });
      return;
    }
    heroMonBurst(box, reaction);

    /* 10% 확률, 그리고 아직 못 본 사람은 8번째 탭에서 한 번은 확정으로 */
    var forceShiny = !heroMonShinySeen && heroMonTaps >= 8;
    var lucky = Math.random() < 0.1;
    if (forceShiny || lucky) {
      heroMonShinySeen = true;
      heroMonShiny(box, dex);
    } else {
      heroMonSay(box, heroMonLine(reaction === 'attack' ? HERO_ATTACK_LINES : HERO_CHARM_LINES));
    }

    heroMonCry(dex);
    track('hero_mon_tap', {
      event_id: heroMonEventId,
      dex_id: dex,
      reaction: (forceShiny || lucky) ? 'shiny' : reaction,
      tap_count: heroMonTaps
    });
  }

  function initHeroMon() {
    var box = $('#hero-mon');
    if (!box) return;
    box.addEventListener('click', function () { heroMonTap(box); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        heroMonTap(box);
      }
    });
  }

  /* ─────────────── 다음 일정 ───────────────
     이미 진행 중인 이벤트는 여기 넣지 않는다 — 아래 '진행 중' 섹션에만 둔다. */
  var heroNextSig = '';
  function nextUpcoming(now, excludeId, limit) {
    var items = [];
    EVENTS.forEach(function (ev) {
      if (excludeId && ev.id === excludeId) return;
      var s = parse(ev.start);
      if (s === null || s <= now) return;
      items.push({ when: s, ev: ev, mode: 'start' });
    });
    items.sort(function (a, b) { return a.when - b.when || (b.ev.priority || 0) - (a.ev.priority || 0); });
    return items.slice(0, limit || 3);
  }

  function renderHeroNext(now, excludeId) {
    var el = $('#hero-next');
    if (!el) return;
    var items = nextUpcoming(now, excludeId, 3);
    var sig = items.map(function (it) { return it.ev.id + it.when; }).join('|');
    if (sig === heroNextSig) return;
    heroNextSig = sig;
    el.innerHTML = items.map(function (it) {
      return '<li><span class="hn-when">' + kstMD(it.when) + ' ' + kstHM(it.when) +
        '</span><span class="hn-title">' + it.ev.title + '</span></li>';
    }).join('');
  }

  function updateTimers(now) {
    now = now || Date.now();
    $$('[data-count-end]').forEach(function (el) {
      var end = parse(el.getAttribute('data-count-end'));
      var left = end - now;
      el.textContent = left > 0 ? formatRemain(left) : '종료';
    });
    $$('[data-count-start]').forEach(function (el) {
      var start = parse(el.getAttribute('data-count-start'));
      var left = start - now;
      el.textContent = left > 0 ? formatRemain(left) : '시작';
    });
    var heroTimer = $('#hero-timer');
    var heroEnd = $('#hero-timer');
    if (heroTimer) {
      // 히어로는 매초 갱신 (가장 임박한 경계 기준)
      var best = null;
      EVENTS.forEach(function (ev) {
        var s = parse(ev.start), e = parse(ev.end);
        var b = null;
        if (s !== null && now < s) b = s; else if (e !== null && now < e) b = e;
        if (b === null) return;
        var gap = b - now;
        var score = gap - (ev.priority || 0) * 60000 * (gap < 3 * 3600000 ? 3 : 0);
        if (!best || score < best.score) best = { boundary: b, score: score };
      });
      if (best) {
        heroEnd.textContent = formatRemain(best.boundary - now);
        heroEnd.classList.toggle('is-urgent', best.boundary - now < 3600000);
      }
    }
  }

  function initFilterChips() {
    var row = $('.chip-row');
    if (!row) return;
    row.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      $$('.chip', row).forEach(function (c) { c.classList.remove('is-active'); });
      chip.classList.add('is-active');
      eventFilter = chip.getAttribute('data-filter');
      renderEvents();
    });
  }

  /* ─────────────── 카운터 탭 ─────────────── */
  var activeBossId = null;
  var SPRITE = function (dex) {
    return CDN_HOST + 'sprites/pokemon/' + dex + '.png';
  };

  function tierWeight(tier) { return tier === 'S' ? 1 : tier === 'A' ? 0.93 : 0.86; }

  function allCounters() {
    var seen = {}, out = [];
    Object.keys(COUNTERS).forEach(function (k) {
      COUNTERS[k].forEach(function (c) {
        if (seen[c.en]) return;
        seen[c.en] = 1;
        out.push(c);
      });
    });
    return out;
  }

  var COUNTER_POOL = allCounters();

  function computeCounters(boss, limit) {
    limit = limit || 6;
    var defs = boss.types;
    var scored = COUNTER_POOL.map(function (c) {
      var effC = PGO.multi(c.charged.type, defs);
      var effF = PGO.multi(c.fast.type, defs);
      var eff = Math.max(effC, effF);
      var score = (effC * 1.0 + effF * 0.3) * tierWeight(c.tier);
      return { c: c, eff: eff, effC: effC, score: score };
    });

    var byScore = function (a, b) { return b.score - a.score; };
    var picks = [];
    var used = {};

    /* 1) 약점 타입별로 최대 2마리씩 고르게 뽑기 (상위 타입부터) */
    var weakList = PGO.weaknesses(defs).map(function (w) {
      var best = 0;
      scored.forEach(function (x) { if (x.c.charged.type === w.type && x.score > best) best = x.score; });
      return { type: w.type, best: best };
    }).sort(function (a, b) { return b.best - a.best; });

    weakList.forEach(function (w) {
      if (picks.length >= limit) return;
      var list = scored.filter(function (x) { return x.c.charged.type === w.type && x.effC >= 1.5; }).sort(byScore);
      var n = 0;
      for (var i = 0; i < list.length && n < 2; i++) {
        if (used[list[i].c.en]) continue;
        used[list[i].c.en] = 1;
        picks.push(list[i]);
        n++;
      }
    });

    /* 2) 남는 자리는 배율 높은 순으로 채우기 */
    scored.filter(function (x) { return !used[x.c.en] && x.eff >= 1.5; }).sort(byScore).forEach(function (x) {
      if (picks.length >= limit || used[x.c.en]) return;
      used[x.c.en] = 1;
      picks.push(x);
    });

    /* 3) 약점 딜러가 모자라면 중립 최상위로 채우기 */
    if (picks.length < limit) {
      scored.filter(function (x) { return !used[x.c.en] && x.eff >= 0.99 && x.eff < 1.5; })
        .sort(function (a, b) { return (b.c.tier === 'S') - (a.c.tier === 'S') || b.score - a.score; })
        .forEach(function (x) {
          if (picks.length >= limit || used[x.c.en]) return;
          used[x.c.en] = 1;
          picks.push(x);
        });
    }

    return picks.slice(0, limit).sort(byScore);
  }

  /* ─────────────── 맥스배틀(다이맥스·거다이맥스) 전용 카운터 ───────────────
     맥스배틀에는 다이맥스·거다이맥스 포켓몬만 나갈 수 있다(자시안·자마젠타·무한다이노 예외).
     그래서 일반 레이드 카운터 풀(메가·전설 포함)을 쓰면 엉뚱한 포켓몬이 나온다.
       · 데미지 = 공격 종족값 × 맥스무브 위력 × 자속 1.2 × 상성
       · 위력은 맥스무브 레벨에 따라 G-Max 350/400/450 · Max 250/300/350
       · 나누기 336 은 40레벨·맥스무브 MAX 기준으로 공개 시뮬레이터 수치
         (거다이맥스 고릴타 614 · 스트린더 578 · 이상해꽃 515 …)와 맞춘 계수다. */
  var MAX_DMG_DIV = 336;
  var MAX_MOVE_POWER = { gmax: [350, 400, 450], dmax: [250, 300, 350] };
  var maxState = { level: 3, weather: 0, friend: 'none', people: 10 };

  function maxPower(form, level) {
    var arr = MAX_MOVE_POWER[form === 'gmax' || form === 'special' ? 'gmax' : 'dmax'];
    var i = Math.max(0, Math.min(arr.length - 1, (Number(level) || 3) - 1));
    return arr[i];
  }

  function maxShortName(c) {
    return String(c.n || '').replace(/^(거다이맥스|다이맥스)\s*/, '');
  }

  function maxMoveLabel(c) {
    if (c.form === 'gmax' || c.form === 'special') return c.mv.en;
    return '맥스무브';
  }

  function maxDamage(c, boss, level, boosted) {
    var entry = dexById(c.dex);
    var atk = entry ? entry.a : 0;
    var power = maxPower(c.form, level);
    var stab = (c.types || []).indexOf(c.mv.type) >= 0 ? 1.2 : 1;
    var eff = PGO.multi(c.mv.type, boss.types || []);
    var dmg = atk * power * stab * eff / MAX_DMG_DIV * (boosted ? 1.2 : 1);
    return { atk: atk, power: power, eff: eff, dmg: Math.floor(dmg) };
  }

  function maxBoostTypes(boss) {
    var weak = PGO.weaknesses(boss.types || []).map(function (w) { return w.type; });
    var out = {};
    PGO.weatherFor(weak).forEach(function (w) {
      w.types.forEach(function (t) { out[t] = 1; });
    });
    return out;
  }

  function computeMaxCounters(boss, limit) {
    limit = limit || 6;
    var boost = maxBoostTypes(boss);
    var scored = MAX_COUNTERS.map(function (c) {
      var isBoosted = !!(maxState.weather && boost[c.mv.type]);
      var d = maxDamage(c, boss, maxState.level, isBoosted);
      return { c: c, eff: d.eff, dmg: d.dmg, power: d.power, atk: d.atk, boosted: isBoosted, score: d.dmg };
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    var picks = scored.filter(function (x) { return x.eff >= 1.5; });
    if (picks.length < limit) {
      scored.forEach(function (x) {
        if (picks.length >= limit) return;
        if (x.eff < 1.5 && picks.indexOf(x) < 0) picks.push(x);
      });
    }
    return picks.slice(0, limit);
  }

  /* 보스 공격 타입을 반감하는 탱커·체력이 큰 힐러를 골라 준다 */
  function maxRolePicks(boss, want) {
    var defs = boss.types || [];
    var tanks = [], healers = [];
    var seen = {};
    MAX_TANKS.forEach(function (t) {
      var entry = dexById(t.dex);
      if (!entry || seen[t.dex]) return;
      seen[t.dex] = 1;
      var incoming = 1;
      defs.forEach(function (dt) { incoming *= PGO.multi(dt, entry.t || []); });
      var bulk = (entry.d * entry.s) / (incoming || 1);
      var row = { n: t.n, dex: t.dex, role: t.role, note: t.note, incoming: incoming, bulk: bulk };
      if (t.role === '힐러') healers.push(row);
      else if (incoming < 0.999) tanks.push(row);
    });
    tanks.sort(function (a, b) { return b.bulk - a.bulk; });
    healers.sort(function (a, b) {
      var ea = dexById(a.dex), eb = dexById(b.dex);
      return (eb ? eb.s : 0) - (ea ? ea.s : 0);
    });
    return {
      tanks: tanks.slice(0, want || 3),
      healers: healers.slice(0, 2),
      noTank: !tanks.length
    };
  }

  function maxNameTag(c) {
    if (c.form === 'gmax') return '<span class="ctag is-gmax">거다이맥스</span>';
    if (c.form === 'special') return '<span class="ctag is-gmax">특수 참가</span>';
    return '<span class="ctag is-dmax">다이맥스</span>';
  }


  /* ─────────────── 레이드 카운터 TOP 6 (data/raid-counters.js) ─────────────── */
  var TAG_CLASS = { '메가': 'is-mega', '원시': 'is-primal', '그림자': 'is-shadow', '일반': 'is-normal' };

  function effText(v) {
    var s = Number(v || 0);
    return '×' + (Math.abs(s - Math.round(s)) < 0.001 ? String(Math.round(s)) : s.toFixed(2).replace(/0+$/, '').replace(/\.$/, ''));
  }

  function renderBossCounters(boss) {
    var el = $('#boss-counters');
    if (!el) return;
    /* 맥스배틀 보스는 RAID_TOP(일반 레이드 데이터)을 쓰지 않고, 다이맥스·거다이맥스 풀에서만 고른다 */
    if (boss.max) {
      var maxPicks = computeMaxCounters(boss, 6);
      if (maxPicks.length) {
        el.innerHTML = maxPicks.map(function (p, i) {
          var c = p.c;
          var effClass = p.eff > 1.001 ? '' : ' is-normal';
          return '<div class="counter-card is-max">' +
            '<span class="counter-rank">' + (i + 1) + '</span>' +
            monSpriteHTML(c.dex, 'counter-sprite', 40) +
            '<div class="counter-info">' +
              '<p class="counter-name">' + maxShortName(c) + ' ' + maxNameTag(c) + '</p>' +
              '<p class="counter-moves" title="' + PGO.typeKo(c.mv.type) + ' ' + p.power + ' · ' + maxMoveLabel(c) + '">' +
                '<span class="mv-tag">' + PGO.typeKo(c.mv.type) + ' ' + p.power + '</span> <em>' + maxMoveLabel(c) + '</em></p>' +
            '</div>' +
            '<span class="counter-eff' + effClass + '">' + effText(p.eff) +
              '<span class="counter-dps">' + num(p.dmg) + ' 딜' + (p.boosted ? ' ↑' : '') + '</span></span>' +
          '</div>';
        }).join('');
      } else {
        el.innerHTML = '<p class="rc-empty">맥스배틀 카운터 자료를 찾지 못했단다.</p>';
      }
      return;
    }
    var rows = RAID_TOP[boss.id];
    if (rows && rows.length) {
      el.innerHTML = rows.map(function (c, i) {
        var effClass = c.eff > 1.001 ? '' : ' is-normal';
        var elite = (c.fe || c.ce) ? ' <span class="ctag is-elite">ⓔ 엘리트</span>' : '';
        return '<div class="counter-card">' +
          '<span class="counter-rank">' + (i + 1) + '</span>' +
          monSpriteHTML(c.n, 'counter-sprite', 40) +
          '<div class="counter-info">' +
            '<p class="counter-name">' + c.n +
              ' <span class="ctag ' + (TAG_CLASS[c.tag] || '') + '">' + c.tag + '</span>' + elite + '</p>' +
            '<p class="counter-moves" title="' + c.f + ' / ' + c.c + ' (' + c.fEn + ' · ' + c.cEn + ')">' +
              '<span class="mv-tag">졸업</span> <em>' + c.f + '</em> / <em>' + c.c + '</em>' +
              ' <span class="counter-mvs-en">(' + c.fEn + ' · ' + c.cEn + ')</span></p>' +
          '</div>' +
          '<span class="counter-eff' + effClass + '">' + effText(c.eff) +
            '<span class="counter-dps">' + c.dps + ' DPS</span></span>' +
        '</div>';
      }).join('');
      return;
    }
    /* 데이터가 없는 새 보스는 기존 타입 기반 추천으로 대체 */
    var picks = computeCounters(boss, 6);
    el.innerHTML = picks.map(function (p, i) {
      var c = p.c;
      var effClass = p.eff > 1.001 ? '' : ' is-normal';
      return '<div class="counter-card">' +
        '<span class="counter-rank">' + (i + 1) + '</span>' +
        monSpriteHTML(c.kr, 'counter-sprite', 40) +
        '<div class="counter-info">' +
          '<p class="counter-name">' + c.kr + ' <span style="font-weight:600;color:var(--muted);font-size:11px">' + c.tier + '</span></p>' +
          '<p class="counter-moves"><em>' + c.fast.kr + '</em> / <em>' + c.charged.kr + '</em>' +
            ' <span style="opacity:.65">(' + c.fast.en + ' · ' + c.charged.en + ')</span></p>' +
        '</div>' +
        '<span class="counter-eff' + effClass + '">×' + p.eff.toFixed(2) + '</span>' +
      '</div>';
    }).join('');
  }

  function typeChipHTML(id) {
    return '<span class="type-chip" style="background:' + PGO.typeColor(id) + ';color:' + PGO.typeText(id) + '">' +
      PGO.typeKo(id) + '</span>';
  }

  /* 보스 등장 기간(start·end, KST)으로 '지금 / 로테이션 / 곧 시작 / 지난'을 계산한다.
     날짜가 없는 참고 항목은 status 그대로 — 'ref'.
     이렇게 해 두면 레이드가 끝난 뒤에 데이터를 바로 고치지 않아도 카운터 선택 목록에서
     지난 보스가 '지난 레이드' 묶음으로 내려간다.
     rot: true 는 기간은 같지만 하루 한 종만 열리는 로테이션 보스라서 'now' 대신 'rot'으로 둔다
     (여덟 종이 동시에 진행 중으로 보이면 오늘 열린 보스를 알 수 없다). */
  function bossPhase(b) {
    if (!b) return 'ref';
    var now = Date.now();
    var s = parse(b.start), e = parse(b.end);
    if (e !== null && now >= e) return 'past';
    if (s !== null && now < s) return 'soon';
    if (s !== null && e !== null) return b.rot ? 'rot' : 'now';
    return b.status || 'ref';
  }

  function bossChipHTML(b) {
    var phase = bossPhase(b);
    var past = phase === 'past' || phase === 'ref';
    return '<button class="boss-chip' + (past ? ' is-ref' : '') + '" type="button" data-boss="' + b.id + '" data-phase="' + phase + '">' +
      '<img src="' + SPRITE(b.dex) + '" alt="" loading="lazy" onerror="__spriteFallback(this)||(this.style.display=\'none\',this.nextElementSibling.style.display=\'grid\')">' +
      '<span class="bc-fallback" style="display:none">' + uiIco('ball') + '</span>' +
      '<span class="bc-text"><span class="bc-name">' + b.kr + '</span><span class="bc-tier">' + b.tier + '</span>' +
        (RAID_TOP[b.id] && RAID_TOP[b.id][0] ? '<span class="bc-top1">1위 ' + RAID_TOP[b.id][0].n + '</span>' : '') +
      '</span>' +
    '</button>';
  }

  function renderBossGrid() {
    var wrap = $('#boss-grid');
    if (!wrap) return;
    var groups = { now: [], rot: [], soon: [], past: [], ref: [] };
    BOSSES.forEach(function (b) {
      var p = bossPhase(b);
      (groups[p] || groups.ref).push(b);
    });
    groups.now.sort(function (a, b) { return (parse(a.end) || 0) - (parse(b.end) || 0); });
    groups.rot.sort(function (a, b) { return a.kr.localeCompare(b.kr, 'ko'); });
    groups.soon.sort(function (a, b) { return (parse(a.start) || 0) - (parse(b.start) || 0); });
    groups.past.sort(function (a, b) { return (parse(b.end) || 0) - (parse(a.end) || 0); });

    var active = groups.now.concat(groups.rot).concat(groups.soon);
    wrap.innerHTML = active.length
      ? (groups.now.length ? '<p class="boss-group-label is-now">지금 레이드 <span>' + groups.now.length + '</span></p>' + groups.now.map(bossChipHTML).join('') : '') +
        (groups.rot.length ? '<p class="boss-group-label is-soon">챔피언스 5성 로테이션 <span>' + groups.rot.length + '</span><em>매일 06:00 교대 — 그날 열린 보스만 진행 중이란다</em></p>' + groups.rot.map(bossChipHTML).join('') : '') +
        (groups.soon.length ? '<p class="boss-group-label is-soon">곧 시작 <span>' + groups.soon.length + '</span></p>' + groups.soon.map(bossChipHTML).join('') : '')
      : '<p class="fineprint" style="grid-column:1/-1">지금 열린 레이드 보스가 없단다.<br>아래 지난 레이드에서 카운터를 확인하렴.</p>';

    var pastWrap = $('#boss-past'), pastGrid = $('#boss-past-grid');
    if (!pastWrap || !pastGrid) return;
    var rest = groups.past.concat(groups.ref);
    if (rest.length) {
      pastWrap.hidden = false;
      var cnt = $('#boss-past-count');
      if (cnt) cnt.textContent = '(' + rest.length + ')';
      pastGrid.innerHTML = rest.map(bossChipHTML).join('');
    } else {
      pastWrap.hidden = true;
      pastGrid.innerHTML = '';
    }
  }

  /* ─────────────── 레이드 보스 포획 CP ───────────────
     포획 CP = floor((공격+IV) × √(방어+IV) × √(체력+IV) × CPM² / 10)
     · 레이드 포획은 Lv.20, 날씨 부스트를 받으면 Lv.25 (맥스배틀은 날씨와 무관하게 Lv.20 고정)
     · 개체값 바닥은 10/10/10, 그림자 레이드만 6/6/6
     · 메가 레이드에서 잡히는 건 메가진화 전 기본 폼이라, 메가 종족값으로 계산하면 안 된다
     · 도감이 기본 폼만 담고 있어서 폼별 종족값은 data/catch-cp.js 로 보정한다 */
  function catchCP(a, d, s, iv, cpm) {
    if (!(a > 0 && d > 0 && s > 0 && cpm > 0)) return 0;
    return Math.max(10, Math.floor((a + iv) * Math.sqrt(d + iv) * Math.sqrt(s + iv) * cpm * cpm / 10));
  }

  /* '거다이맥스 알로라 모래두지 (…)' → '모래두지' 처럼 기본 종 이름만 남긴다 */
  function catchBaseName(kr) {
    return String(kr || '')
      .replace(/[\(（][^\)）]*[\)）]/g, '')
      .replace(/^(메가|원시|그림자|거다이맥스|다이맥스)\s*/, '')
      .replace(/^알로라\s*/, '')
      .trim();
  }

  /* 보스 → 잡히는 포켓몬의 종족값과 Lv.20·Lv.25 CP 범위 */
  function bossCatchInfo(boss) {
    if (!boss) return null;
    var ov = CATCH_STATS[boss.id] || null;
    var entry = ov ? null : dexById(CATCH_DEX[boss.id] || boss.dex);
    if (!entry && !ov) {
      var fallbackId = dexIdOfName(catchBaseName(boss.kr));
      entry = fallbackId ? dexById(fallbackId) : null;
    }
    var a = ov ? ov.a : entry && entry.a;
    var d = ov ? ov.d : entry && entry.d;
    var s = ov ? ov.s : entry && entry.s;
    if (!(a > 0 && d > 0 && s > 0)) return null;
    var caught = (ov && ov.name) ? ov.name : (entry ? entry.n : catchBaseName(boss.kr));
    var isShadow = /그림자/.test(boss.kr || '') || /그림자/.test(boss.tier || '');
    var isMega = /메가/.test(boss.tier || '') || /^메가/.test(boss.kr || '') || /^(mega|primal)-/.test(boss.id || '');
    var isMax = !!boss.max;
    var minIV = isShadow ? 6 : 10;
    var cpm20 = CPM_TABLE[20], cpm25 = CPM_TABLE[25];
    var low = function (cpm) { return catchCP(a, d, s, minIV, cpm); };
    var high = function (cpm) { return catchCP(a, d, s, 15, cpm); };
    return {
      a: a, d: d, s: s, caught: caught,
      isShadow: isShadow, isMega: isMega, isMax: isMax, minIV: minIV,
      lv20: { min: low(cpm20), max: high(cpm20) },
      lv25: { min: low(cpm25), max: high(cpm25) }
    };
  }

  function renderBossCatch(boss) {
    var wrap = $('#boss-catch');
    var noteEl = $('#boss-catch-note');
    if (!wrap) return;
    var info = bossCatchInfo(boss);
    if (!info) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      if (noteEl) { noteEl.hidden = true; noteEl.textContent = ''; }
      return;
    }
    var floorText = info.minIV + '/' + info.minIV + '/' + info.minIV;
    var catchCardHTML = function (label, block, boost) {
      return '<div class="catch-card' + (boost ? ' is-boost' : '') + '">' +
        '<span class="catch-label">' + label + '</span>' +
        '<span class="catch-val"><b>' + num(block.max) + '</b><span class="catch-pct">100%</span></span>' +
        '<span class="catch-range">최저 ' + num(block.min) + ' (' + floorText + ')</span>' +
      '</div>';
    };
    if (info.isMax) {
      /* 맥스배틀은 포획 레벨이 Lv.20 고정 — 날씨 부스트 칸을 두지 않는다 */
      wrap.classList.add('is-single');
      wrap.innerHTML = catchCardHTML('포획 CP · Lv.20 고정', info.lv20, false);
    } else {
      wrap.classList.remove('is-single');
      wrap.innerHTML = catchCardHTML('포획 CP · Lv.20', info.lv20, false) +
        catchCardHTML('날씨 부스트 · Lv.25', info.lv25, true);
    }
    wrap.hidden = false;

    var notes = [];
    if (info.isMega) notes.push('메가 레이드에서 잡히는 건 기본 폼이란다 — ' + info.caught + ' 종족값으로 계산했단다.');
    if (info.isShadow) notes.push('그림자 레이드는 최저 개체값이 6/6/6이라 최저 CP가 일반보다 낮단다.');
    if (info.isMax) notes.push('맥스배틀에서 잡히는 포켓몬은 날씨와 상관없이 Lv.20 고정이란다 — 날씨 부스트는 기술 위력에만 붙고 포획 레벨에는 붙지 않는다란다.');
    else {
      var cw = catchBoostWeather(boss);
      if (cw.length) notes.push('포획 Lv.25는 잡히는 ' + info.caught + '의 타입(' + PGO.typeKoList(boss.types || []).join('·') + ')을 부스트하는 <b>' + cw.join('·') + '</b> 날씨일 때만 붙는단다.');
    }
    if (noteEl) {
      noteEl.innerHTML = notes.join(' ');
      noteEl.hidden = !notes.length;
    }
  }

  /* 보스가 잡힐 때 포획 레벨(Lv.25)을 올려 주는 날씨 — 잡히는 포켓몬의 타입 기준이다.
     카운터 쪽 날씨(약점 타입 딜 +20%)와 다른 값이라 섞지 않는다. */
  function catchBoostWeather(boss) {
    return PGO.weatherFor((boss && boss.types) || []).map(function (w) { return w.ko; });
  }

  /* ─────────────── 단톡방 공유용 보스 요약 ─────────────── */
  function bossWeakText(boss) {
    var weak = PGO.weaknesses(boss.types || []);
    if (!weak.length) return '약점 없음';
    var dbl = [], single = [];
    weak.forEach(function (w) { (w.mult > 2.5 ? dbl : single).push(w.ko); });
    var parts = [];
    if (dbl.length) parts.push(dbl.join('·') + ' (2.56배)');
    if (single.length) parts.push(single.join('·') + ' (1.6배)');
    return parts.join(' / ');
  }

  function bossDealers(boss, n) {
    /* 맥스배틀은 다이맥스·거다이맥스만 나갈 수 있으니 전용 풀에서 고른다 */
    if (boss.max) return computeMaxCounters(boss, n).map(function (x) { return x.c.n; });
    var rows = RAID_TOP[boss.id];
    if (rows && rows.length) return rows.slice(0, n).map(function (r) { return r.n; });
    return computeCounters(boss, n).map(function (x) { return x.c.kr; });
  }

  function bossShareText(boss) {
    if (!boss) return '';
    var info = bossCatchInfo(boss);
    var cpLine;
    if (info) {
      cpLine = '• 포획 100% CP: ' + num(info.lv20.max);
      if (info.isMax) cpLine += ' (Lv.20 고정 · 날씨 부스트 미적용)';
      else {
        var sw = catchBoostWeather(boss).join('·');
        cpLine += ' (' + (sw ? sw + ' 날씨 Lv.25 ' : '날씨 부스트 Lv.25 ') + num(info.lv25.max) + ')';
      }
      if (info.isShadow) cpLine += ' · 그림자 최저 ' + info.minIV + '/' + info.minIV + '/' + info.minIV;
    } else {
      cpLine = '• 포획 100% CP: 자료 없음';
    }
    var dealers = bossDealers(boss, 3);
    var lines = [
      '[' + boss.kr + (boss.max ? ' 맥스배틀 요약]' : ' 레이드 요약]'),
      '• 약점: ' + bossWeakText(boss),
      cpLine
    ];
    if (info && info.isMega) lines.push('• 잡히는 포켓몬: ' + info.caught + ' (기본 폼)');
    if (boss.max) {
      lines.push('• 출전: 다이맥스·거다이맥스만 (4인 1팀 · 딜러 2·탱커 1·힐러 1)');
      lines.push('• 인원: 숙련 4인~ · 일반 파티 10~15명 이상 권장 (로비 최대 100명)');
    }
    if (dealers.length) lines.push((boss.max ? '• 추천 맥스 딜러: ' : '• 추천 딜러: ') + dealers.join(' / '));
    /* 단톡방에서 눌러 들어온 유입을 GA4 에서 kakao / share 로 구분한다.
       ?tab=raids 는 boot 의 라우팅이 레이드 탭을 바로 열고, 나머지 쿼리(utm_* · boss)는 주소에 남는다.
       &boss=<id> 는 그 보스의 약점·카운터·인원 계산을 바로 띄운다(첫 보스가 아니라). */
    lines.push('👉 상세 카운터·인원 계산: https://pogo-obaksa.github.io/?utm_source=kakao&utm_medium=share&tab=raids&boss=' + encodeURIComponent(boss.id));
    return lines.join('\n');
  }

  function shareBoss(btn) {
    var boss = BOSSES.filter(function (b) { return b.id === activeBossId; })[0];
    if (!boss) return;
    copyPlainText(bossShareText(boss), '단톡방에 붙여넣을 요약을 복사했단다', function () {
      if (!btn) return;
      var before = btn.innerHTML;
      btn.classList.add('is-copied');
      btn.innerHTML = '✓ 복사됨';
      setTimeout(function () {
        btn.classList.remove('is-copied');
        btn.innerHTML = before;
      }, 1800);
    }, '복사가 막혔구나. 브라우저 클립보드 권한을 확인해 보렴');
    track('raid_share_copy', { boss_id: boss.id, boss_name: boss.kr });
  }

  /* ─────────────── 이벤트 단톡방 요약 · 카드 저장 ───────────────
     일정 상세 시트의 두 단추. 문구 조립과 <canvas> PNG 는 js/event-share.js 한 곳에서 하고,
     여기서는 이벤트 데이터를 그 모듈이 아는 모양으로 넘기고 알림·통계만 맡는다.
     링크는 정적 이벤트 페이지가 있으면 그 주소, 없으면 일정 탭(#events). */
  function eventShareUrl(ev) {
    var page = ev && ev.page ? String(ev.page) : '';
    if (!page) return 'https://pogo-obaksa.github.io/#events';
    if (/^https?:/i.test(page)) return page;
    return 'https://pogo-obaksa.github.io/' + page.replace(/^\/+/, '');
  }

  function eventSharePayload(ev) {
    return {
      id: ev.id,
      title: ev.title,
      badge: ev.badge || '',
      category: ev.category || 'event',
      start: ev.start || '',
      end: ev.end || '',
      desc: ev.desc || '',
      tip: ev.tip || '',
      url: eventShareUrl(ev),
      pokemonId: ev.pokemonId || 0,
      thumb: ev.thumb || ''
    };
  }

  function shareEvent(ev, kind, btn) {
    if (!ev) return;
    var S = window.OBAKEventShare;
    if (!S) {
      toast('요약 도구를 아직 못 불러왔구나. 잠시 뒤 새로고침해 보렴');
      return;
    }
    var payload = eventSharePayload(ev);
    if (kind === 'card') {
      S.saveCard(payload, btn, { toast: toast, track: track });
    } else {
      S.copySummary(payload, btn, { toast: toast, track: track });
    }
  }

  /* ─────────────── 레이드·티어 이미지 저장 (단톡방 공유용 PNG) ───────────────
     외부 라이브러리 없이 <canvas> 로만 그린다.
     · 스프라이트는 CORS 를 열어 둔 jsDelivr 에서 crossOrigin='anonymous' 로 받는다
     · 못 받은 자리는 도감번호 배지(도감번호도 없으면 몬스터볼)로 채워 그림이 비지 않게 한다
     · 그래도 캔버스가 오염돼 toBlob 이 null(SecurityError) 이면 그림 없이 한 번 더 그려
       저장 자체는 어떤 브라우저에서도 막히지 않게 한다
     · 모든 PNG 맨 아래에는 '오박사의 포켓몬 백과사전' + 'pogo-obaksa.github.io' 푸터가 들어간다 */
  var CARD_W = 1080;
  var CARD_BRAND = { title: '오박사의 포켓몬 백과사전', url: 'pogo-obaksa.github.io' };
  var CARD_FONT = "'Pretendard Variable',Pretendard,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Noto Sans CJK KR','Segoe UI',sans-serif";
  var CARD_C = {
    bg: '#EDF4FC', panel: '#FFFFFF', line: '#D9E6F3',
    ink: '#0F172A', dim: '#3F4E63', muted: '#5B6B7F',
    sky: '#0284C7', skySoft: '#E8F5FE', skyLine: '#BAE6FD',
    mint: '#047857', mintSoft: '#ECFDF5', mintLine: '#A7F3D0',
    danger: '#B91C1C', dangerSoft: '#FEF2F2',
    gold: '#92400E', goldSoft: '#FEF9C3', goldLine: '#FDE68A',
    mega: '#A21CAF', megaSoft: '#FDF4FF', megaLine: '#F5D0FE',
    shadow: '#4C1D95', shadowSoft: '#F5F3FF', shadowLine: '#DDD6FE',
    max: '#3730A3', maxSoft: '#EEF2FF', maxLine: '#C7D2FE'
  };

  function cardFont(size, weight) { return (weight || 700) + ' ' + size + 'px ' + CARD_FONT; }

  function cardRoundRect(ctx, x, y, w, h, r) {
    r = Math.min(typeof r === 'number' ? r : 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* 한 줄에 들어가게 줄이고, 넘치면 … 로 자른다 */
  function cardFit(ctx, text, maxW) {
    text = String(text == null ? '' : text);
    if (ctx.measureText(text).width <= maxW) return text;
    var s = text;
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
  }

  function cardWrap(ctx, text, maxW, maxLines) {
    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [], cur = '';
    words.forEach(function (w) {
      var next = cur ? cur + ' ' + w : w;
      if (ctx.measureText(next).width <= maxW || !cur) { cur = next; return; }
      lines.push(cur);
      cur = w;
    });
    if (cur) lines.push(cur);
    if (!lines.length) lines = [''];
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = cardFit(ctx, lines[maxLines - 1] + '…', maxW);
    }
    return lines.map(function (ln) { return cardFit(ctx, ln, maxW); });
  }

  function cardSectionLabel(ctx, text, x, y) {
    ctx.fillStyle = CARD_C.sky;
    cardRoundRect(ctx, x, y + 2, 8, 34, 4);
    ctx.fill();
    ctx.font = cardFont(31, 800);
    ctx.fillStyle = CARD_C.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x + 24, y + 30);
    return y + 34 + 24;
  }

  /* 이미지가 없을 때 자리 — 사이트의 몬스터볼과 같은 모양 */
  function cardBallIcon(ctx, cx, cy, r) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = '#E9534C'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = '#F8FBFF'; ctx.fill();
    ctx.strokeStyle = '#1E293B'; ctx.lineWidth = Math.max(6, r * 0.09);
    ctx.beginPath(); ctx.arc(cx, cy, r - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r + 8, cy); ctx.lineTo(cx + r - 8, cy); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  /* 스프라이트를 상자 안에 맞춰 그리고, 없으면 도감번호(또는 몬스터볼) 배지를 그린다 */
  function cardDrawSprite(ctx, img, cx, cy, box, fallbackText) {
    if (img && img.width) {
      var k = Math.min(box / img.width, box / img.height);
      ctx.drawImage(img, cx - (img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k);
      return;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, box * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = CARD_C.skySoft;
    ctx.fill();
    if (fallbackText) {
      ctx.fillStyle = CARD_C.sky;
      ctx.font = cardFont(Math.max(15, Math.round(box * 0.28)), 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fallbackText, cx, cy + 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    } else {
      cardBallIcon(ctx, cx, cy, box * 0.3);
    }
  }

  /* 작은 알약 배지 — 폭을 돌려준다 */
  function cardPill(ctx, x, y, h, text, fg, bg, line, size, weight) {
    ctx.font = cardFont(size || 24, weight || 800);
    var w = Math.round(ctx.measureText(text).width + (h * 0.86));
    if (bg) {
      ctx.fillStyle = bg;
      cardRoundRect(ctx, x, y, w, h, h / 2);
      ctx.fill();
      if (line) {
        ctx.strokeStyle = line;
        ctx.lineWidth = 2;
        cardRoundRect(ctx, x + 1, y + 1, w - 2, h - 2, h / 2 - 1);
        ctx.stroke();
      }
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    return w;
  }

  /* 모든 PNG 맨 아래 브랜드 푸터 — 위쪽 작은 제목, 아래 또렷한 주소 */
  var CARD_FOOTER_BAR = 112;
  function cardBrandFooter(ctx, W, top) {
    var PX = 36, PAD = 52;
    var left = PX + PAD, right = W - PX - PAD, cw = right - left;
    ctx.save();
    ctx.fillStyle = CARD_C.skySoft;
    cardRoundRect(ctx, left, top, cw, CARD_FOOTER_BAR, 22);
    ctx.fill();
    ctx.strokeStyle = CARD_C.skyLine;
    ctx.lineWidth = 2;
    cardRoundRect(ctx, left + 1, top + 1, cw - 2, CARD_FOOTER_BAR - 2, 21);
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = cardFont(23, 800);
    ctx.fillStyle = CARD_C.sky;
    ctx.fillText(CARD_BRAND.title, left + 30, top + 42);
    ctx.font = cardFont(41, 900);
    ctx.fillStyle = CARD_C.ink;
    ctx.fillText(CARD_BRAND.url, left + 30, top + 93);
    cardBallIcon(ctx, right - 52, top + CARD_FOOTER_BAR / 2, 27);
    return top + CARD_FOOTER_BAR;
  }

  /* ── 보스 등급 배지 (5성 / 메가 / 그림자 / 맥스배틀) ── */
  function bossBadge(boss) {
    var t = String(boss.tier || '');
    if (t.indexOf('참고') === 0) t = '';
    if (boss.max) {
      return { label: t || '맥스배틀', fg: CARD_C.max, bg: CARD_C.maxSoft, line: CARD_C.maxLine };
    }
    if (/메가/.test(t) || /^메가/.test(boss.kr || '')) {
      return { label: t || '메가 레이드', fg: CARD_C.mega, bg: CARD_C.megaSoft, line: CARD_C.megaLine };
    }
    if (/그림자/.test(t)) {
      return { label: t || '그림자 레이드', fg: CARD_C.shadow, bg: CARD_C.shadowSoft, line: CARD_C.shadowLine };
    }
    return { label: t || '레이드', fg: CARD_C.gold, bg: CARD_C.goldSoft, line: CARD_C.goldLine };
  }

  /* 카드에 적는 추천 인원 — 기본 조건(레벨 40·날씨 없음·프렌드 없음)으로 계산한 최소 인원.
     카운터 DPS 자료가 없는 보스(RAID_TOP 미수록 20종)는 사이트 인원 계산기가 '계산 불가'라고 하니,
     카드에는 계산값 대신 등급별 권장 인원을 따로 적는다(계산값과 섮이지 않게 '권장'으로 표기). */
  function bossHeadcountText(boss) {
    if (!boss) return '';
    if (boss.max) {
      var res = rcMaxCompute(boss);
      if (!res) return '';
      var okMax = res.table.filter(function (r) { return r.ok; })[0];
      return okMax ? '추천 ' + okMax.n + '명~ (4인 1팀)' : '추천 인원을 더 모으렴';
    }
    var r = rcCompute(boss, { people: 3, level: 40, weather: 0, friend: 'none' });
    if (!r || r.max) {
      var t = String(boss.tier || '');
      if (/슈퍼 메가/.test(t)) return '권장 7명~ (메가 필수)';
      if (/메가/.test(t)) return '권장 3명~';
      if (/그림자/.test(t)) return '권장 3명~';
      if (/5성/.test(t)) return '권장 2명~';
      if (/3성/.test(t)) return '권장 1명~';
      return '';
    }
    var min = null, safe = null;
    r.table.forEach(function (row) {
      if (row.ok && min === null) min = row.n;
      if (row.t <= r.info.limit * 0.7 && safe === null) safe = row.n;
    });
    /* 슈퍼 메가처럼 게임이 정해 둔 최소 인원 아래로는 권하지 않는다 */
    var floor = (r.info && r.info.minPeople) || 1;
    if (min !== null) min = Math.max(min, floor);
    if (safe !== null) safe = Math.max(safe, floor);
    if (min === null) return '추천 6명으로도 빠듯';
    return '추천 ' + min + '명~' + (safe && safe !== min ? ' · ' + safe + '명이면 여유' : '');
  }

  /* 카드에 올릴 카운터 6마리 — 맥스배틀 보스는 다이맥스·거다이맥스 전용 풀에서 고른다 */
  function raidCardCounters(boss, n) {
    n = n || 6;
    if (boss.max) {
      return computeMaxCounters(boss, n).map(function (p) {
        var c = p.c;
        var form = c.form === 'gmax' ? '거다이맥스' : c.form === 'special' ? '특수 참가' : '다이맥스';
        return {
          dex: c.dex,
          name: maxShortName(c),
          tag: form,
          tagFg: CARD_C.max, tagBg: CARD_C.maxSoft,
          moves: PGO.typeKo(c.mv.type) + ' 맥스무브 ' + p.power +
            (c.form === 'gmax' || c.form === 'special' ? ' · ' + maxMoveLabel(c) : ''),
          right: effText(p.eff),
          sub: num(p.dmg) + ' 딜' + (p.boosted ? ' ↑' : '')
        };
      });
    }
    var rows = RAID_TOP[boss.id];
    if (rows && rows.length) {
      return rows.slice(0, n).map(function (c) {
        return {
          dex: dexIdOfName(c.n),
          name: c.n,
          tag: c.tag,
          tagFg: c.tag === '메가' ? CARD_C.mega : c.tag === '그림자' ? CARD_C.shadow : CARD_C.sky,
          tagBg: c.tag === '메가' ? CARD_C.megaSoft : c.tag === '그림자' ? CARD_C.shadowSoft : CARD_C.skySoft,
          fast: c.f, fe: c.fe, charged: c.c, ce: c.ce,
          right: effText(c.eff),
          sub: c.dps + ' DPS'
        };
      });
    }
    return computeCounters(boss, n).map(function (p) {
      var c = p.c;
      return {
        dex: dexIdOfName(c.kr),
        name: c.kr,
        /* 타입 풀 폴백에는 구분(메가·그림자)이 없어 등급 글자만 있어서 배지는 달지 않는다 */
        tag: '',
        tagFg: CARD_C.sky, tagBg: CARD_C.skySoft,
        fast: c.fast.kr, fe: 0, charged: c.charged.kr, ce: 0,
        right: effText(p.eff),
        sub: ''
      };
    });
  }

  /* 기술 한 줄 — '노말 회오리불꽃 → 스페셜 블라스트번 (레거시)' */
  function cardMoveToken(ctx, x, y, maxW, label, name, elite) {
    ctx.font = cardFont(18, 800);
    ctx.fillStyle = CARD_C.muted;
    ctx.fillText(label, x, y);
    var w = ctx.measureText(label).width + 8;
    ctx.font = cardFont(23, 800);
    ctx.fillStyle = CARD_C.ink;
    var eliteW = elite ? 64 : 0;
    var txt = cardFit(ctx, name, Math.max(48, maxW - w - eliteW));
    ctx.fillText(txt, x + w, y);
    w += ctx.measureText(txt).width;
    if (elite) {
      ctx.font = cardFont(17, 900);
      ctx.fillStyle = CARD_C.gold;
      ctx.fillText('레거시', x + w + 8, y - 1);
      w += ctx.measureText('레거시').width + 16;
    }
    return w;
  }

  /* 카운터 목록(1~6위) — 스프라이트 · 이름 · 기술 · 배율 */
  function cardCounterRows(ctx, counters, imgs, left, right, y) {
    var rankR = 24, spr = 64, rowH = 92;
    counters.forEach(function (c, i) {
      var top = y + i * rowH;
      /* 순위 */
      ctx.beginPath();
      ctx.arc(left + rankR, top + 36, rankR, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? CARD_C.goldSoft : CARD_C.skySoft;
      ctx.fill();
      ctx.fillStyle = i === 0 ? CARD_C.gold : CARD_C.sky;
      ctx.font = cardFont(24, 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), left + rankR, top + 37);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      /* 스프라이트 */
      var scx = left + rankR * 2 + 18 + spr / 2;
      cardDrawSprite(ctx, imgs[i], scx, top + 36, spr, c.dex ? '#' + c.dex : '');

      var tx = left + rankR * 2 + 18 + spr + 20;
      var rightW = 168;
      var nameW = right - rightW - tx;

      /* 이름 + 구분 배지 */
      ctx.font = cardFont(33, 800);
      ctx.fillStyle = CARD_C.ink;
      var tagW = 0;
      if (c.tag) {
        ctx.font = cardFont(20, 800);
        tagW = Math.round(ctx.measureText(c.tag).width + 30);
      }
      ctx.font = cardFont(33, 800);
      var nameTxt = cardFit(ctx, c.name, nameW - tagW - 10);
      ctx.fillText(nameTxt, tx, top + 38);
      var nx = tx + ctx.measureText(nameTxt).width + 10;
      if (c.tag) cardPill(ctx, nx, top + 14, 34, c.tag, c.tagFg, c.tagBg, null, 20, 800);

      /* 기술 */
      var my = top + 72;
      if (c.fast) {
        var w1 = cardMoveToken(ctx, tx, my, nameW * 0.52, '노말', c.fast, c.fe);
        ctx.font = cardFont(20, 800);
        ctx.fillStyle = CARD_C.muted;
        ctx.fillText('→', tx + w1 + 10, my);
        cardMoveToken(ctx, tx + w1 + 34, my, nameW - w1 - 34, '스페셜', c.charged, c.ce);
      } else {
        ctx.font = cardFont(22, 700);
        ctx.fillStyle = CARD_C.dim;
        ctx.fillText(cardFit(ctx, c.moves, nameW), tx, my);
      }

      /* 배율 · 딜 */
      ctx.textAlign = 'right';
      ctx.font = cardFont(30, 900);
      ctx.fillStyle = CARD_C.sky;
      ctx.fillText(c.right, right, top + 40);
      if (c.sub) {
        ctx.font = cardFont(20, 700);
        ctx.fillStyle = CARD_C.muted;
        ctx.fillText(c.sub, right, top + 70);
      }
      ctx.textAlign = 'left';

      if (i < counters.length - 1) {
        ctx.strokeStyle = '#EDF3F9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(left, top + rowH - 6);
        ctx.lineTo(right, top + rowH - 6);
        ctx.stroke();
      }
    });
    return y + counters.length * rowH;
  }

  /* 카드 한 장을 그리고, 내용이 끝난 y 를 돌려준다(높이를 내용에 맞춰 정하는 데 쓴다) */
  function drawRaidCard(ctx, boss, info, sprite, counterImgs, counters, H) {
    var W = CARD_W;
    var PX = 36, PY = 36, PAD = 52;
    var pw = W - PX * 2, ph = H - PY * 2;
    var left = PX + PAD, right = W - PX - PAD, cw = right - left;

    /* 바탕 · 패널 */
    ctx.save();
    ctx.fillStyle = CARD_C.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.shadowColor = 'rgba(15,23,42,.10)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = CARD_C.panel;
    cardRoundRect(ctx, PX, PY, pw, ph, 32);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = CARD_C.line;
    ctx.lineWidth = 2;
    cardRoundRect(ctx, PX + 1, PY + 1, pw - 2, ph - 2, 31);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    /* 머리글 */
    var y = PY + 44;
    ctx.font = cardFont(28, 800);
    ctx.fillStyle = CARD_C.sky;
    ctx.fillText(CARD_BRAND.title, left, y + 26);
    ctx.font = cardFont(24, 800);
    ctx.fillStyle = CARD_C.muted;
    ctx.textAlign = 'right';
    ctx.fillText(boss.max ? '맥스배틀 요약' : '레이드 요약', right, y + 26);
    ctx.textAlign = 'left';
    y += 26 + 24;
    ctx.strokeStyle = CARD_C.line;
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
    y += 42;

    /* ── 보스 이름 · 영문 · 타입 · 등급 배지 + 스프라이트 ── */
    var heroTop = y;
    var spr = 216;
    var nameW = cw - spr - 36;
    var nameLH = 70;
    ctx.font = cardFont(60, 900);
    var nameLines = cardWrap(ctx, boss.kr, nameW, 2);
    var nb = heroTop + 54;
    ctx.fillStyle = CARD_C.ink;
    nameLines.forEach(function (ln, i) { ctx.fillText(ln, left, nb + i * nameLH); });
    var cur = nb + (nameLines.length - 1) * nameLH;

    cur += 40;
    ctx.font = cardFont(26, 700);
    ctx.fillStyle = CARD_C.muted;
    ctx.fillText(cardFit(ctx, boss.en || '', nameW), left, cur);

    var chipTop = cur + 20;
    var chipH = 54;
    var cx = left;
    (boss.types || []).forEach(function (t) {
      ctx.font = cardFont(28, 800);
      var label = PGO.typeKo(t);
      var chipW = Math.round(ctx.measureText(label).width + 42);
      if (cx > left && cx + chipW > left + nameW) { cx = left; chipTop += chipH + 10; }
      ctx.fillStyle = PGO.typeColor(t);
      cardRoundRect(ctx, cx, chipTop, chipW, chipH, chipH / 2);
      ctx.fill();
      ctx.fillStyle = PGO.typeText(t);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx + chipW / 2, chipTop + chipH / 2 + 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      cx += chipW + 10;
    });

    /* 등급 배지 + 추천 인원 (타입 칩 아래 줄) */
    var badgeTop = chipTop + chipH + 12;
    var badge = bossBadge(boss);
    var bw = cardPill(ctx, left, badgeTop, 52, badge.label, badge.fg, badge.bg, badge.line, 26, 900);
    var head = bossHeadcountText(boss);
    if (head) {
      ctx.font = cardFont(26, 800);
      var hw = Math.round(ctx.measureText(head).width + 44);
      var hx = left + bw + 10;
      if (hx + hw > left + nameW) { hx = left; badgeTop += 62; }
      cardPill(ctx, hx, badgeTop, 52, head, CARD_C.mint, CARD_C.mintSoft, CARD_C.mintLine, 26, 800);
    }
    var blockBottom = badgeTop + 52;

    if (boss.avail) {
      blockBottom += 40;
      ctx.font = cardFont(23, 700);
      ctx.fillStyle = CARD_C.muted;
      ctx.fillText(cardFit(ctx, '등장 기간 ' + boss.avail, nameW), left, blockBottom);
    }

    var scx = right - spr / 2;
    var scy = heroTop + Math.max(blockBottom - heroTop, spr) / 2;
    ctx.fillStyle = '#F1F8FF';
    ctx.beginPath();
    ctx.arc(scx, scy, spr / 2 + 8, 0, Math.PI * 2);
    ctx.fill();
    cardDrawSprite(ctx, sprite, scx, scy, spr, boss.dex ? '#' + boss.dex : '');

    y = heroTop + Math.max(blockBottom - heroTop, spr) + 34;

    /* ── 약점 ── */
    y = cardSectionLabel(ctx, '약점', left, y);
    var weak = PGO.weaknesses(boss.types || []);
    if (!weak.length) {
      ctx.font = cardFont(28, 700);
      ctx.fillStyle = CARD_C.muted;
      ctx.fillText('약점이 없단다. 어떤 타입으로 때려도 반감이란다.', left, y + 34);
      y += 34 + 34;
    } else {
      var rowY = y, hgt = 56, gap = 10;
      var ux = left;
      weak.forEach(function (w) {
        var isDbl = w.mult > 2.5;
        var multTxt = isDbl ? '×2.56' : '×' + w.mult.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
        ctx.font = cardFont(28, 800);
        var chipW = Math.round(ctx.measureText(w.ko).width + 38);
        ctx.font = cardFont(25, 900);
        var pillW = Math.round(ctx.measureText(multTxt).width + 28);
        var unitW = chipW + 8 + pillW;
        if (ux > left && ux + unitW > right) { ux = left; rowY += hgt + gap; }

        ctx.fillStyle = w.color;
        cardRoundRect(ctx, ux, rowY, chipW, hgt, hgt / 2);
        ctx.fill();
        ctx.fillStyle = PGO.typeText(w.type);
        ctx.font = cardFont(28, 800);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(w.ko, ux + chipW / 2, rowY + hgt / 2 + 1);

        ctx.fillStyle = isDbl ? CARD_C.dangerSoft : CARD_C.goldSoft;
        cardRoundRect(ctx, ux + chipW + 8, rowY, pillW, hgt, hgt / 2);
        ctx.fill();
        ctx.fillStyle = isDbl ? CARD_C.danger : CARD_C.gold;
        ctx.font = cardFont(25, 900);
        ctx.fillText(multTxt, ux + chipW + 8 + pillW / 2, rowY + hgt / 2 + 1);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ux += unitW + gap;
      });
      y = rowY + hgt + 32;
    }

    /* ── 포획 100% CP ── */
    y = cardSectionLabel(ctx, '포획 100% CP', left, y);
    if (info) {
      var boxH = 166;
      var cwPng = info.isMax ? '' : catchBoostWeather(boss).join('·');
      /* 맥스배틀은 포획 레벨이 Lv.20 고정 — 날씨 부스트 칸을 만들지 않는다 */
      var boxes = info.isMax
        ? [{ label: 'Lv.20 (고정)', max: info.lv20.max, min: info.lv20.min, boost: false }]
        : [{ label: 'Lv.20 (기본)', max: info.lv20.max, min: info.lv20.min, boost: false },
           { label: 'Lv.25 (' + (cwPng || '날씨 부스트') + ')', max: info.lv25.max, min: info.lv25.min, boost: true }];
      var boxW = Math.floor((cw - 18 * (boxes.length - 1)) / boxes.length);
      boxes.forEach(function (b, i) {
        var bx = left + i * (boxW + 18);
        ctx.fillStyle = b.boost ? CARD_C.mintSoft : CARD_C.skySoft;
        cardRoundRect(ctx, bx, y, boxW, boxH, 22);
        ctx.fill();
        ctx.strokeStyle = b.boost ? CARD_C.mintLine : CARD_C.skyLine;
        ctx.lineWidth = 2;
        cardRoundRect(ctx, bx + 1, y + 1, boxW - 2, boxH - 2, 21);
        ctx.stroke();

        ctx.font = cardFont(23, 800);
        ctx.fillStyle = b.boost ? CARD_C.mint : CARD_C.sky;
        ctx.fillText(b.label, bx + 24, y + 42);
        ctx.font = cardFont(54, 900);
        ctx.fillStyle = CARD_C.ink;
        ctx.fillText(num(b.max), bx + 24, y + 104);
        ctx.font = cardFont(22, 700);
        ctx.fillStyle = CARD_C.muted;
        ctx.fillText('최저 ' + num(b.min) + ' (' + info.minIV + '/' + info.minIV + '/' + info.minIV + ')', bx + 24, y + 142);
      });
      y += boxH + 24;
    } else {
      ctx.font = cardFont(28, 700);
      ctx.fillStyle = CARD_C.muted;
      ctx.fillText('포획 CP 자료가 없단다.', left, y + 34);
      y += 34 + 30;
    }

    /* ── 짧은 안내(그림자 최저 개체값 · 메가 · 맥스) ── */
    var notes = [];
    if (info && info.isMega) notes.push('메가 레이드에서 잡히는 건 기본 폼 — ' + info.caught + ' 종족값으로 계산했단다.');
    if (info && info.isShadow) notes.push('그림자 레이드는 최저 개체값이 6/6/6 — 최저 CP가 일반보다 낮단다.');
    if (info && info.isMax) notes.push('맥스배틀 포획은 Lv.20 고정 — 날씨 부스트가 포획 레벨에는 붙지 않는다란다.');
    if (info && !info.isMax) {
      var cwn = catchBoostWeather(boss).join('·');
      if (cwn) notes.push('포획 Lv.25는 ' + PGO.typeKoList(boss.types || []).join('·') + ' 타입을 부스트하는 ' + cwn + ' 날씨일 때만이란다.');
    }
    if (notes.length) {
      ctx.font = cardFont(23, 700);
      ctx.fillStyle = CARD_C.muted;
      notes.forEach(function (note) {
        cardWrap(ctx, note, cw, 2).forEach(function (ln) {
          ctx.fillText(ln, left, y + 24);
          y += 32;
        });
      });
      y += 24;
    }

    /* ── 추천 카운터 TOP 6 ── */
    if (counters.length) {
      y = cardSectionLabel(ctx, (boss.max ? '추천 맥스 카운터 TOP ' : '추천 카운터 TOP ') + counters.length, left, y);
      y = cardCounterRows(ctx, counters, counterImgs, left, right, y);
      y += 14;
    }

    /* ── 브랜드 푸터 ── */
    y += 8;
    return cardBrandFooter(ctx, W, y);
  }

  /* 스프라이트 이미지 한 장 — 실패·시간 초과는 null 로 끝난다(카드 생성이 멈추지 않게) */
  function cardLoadImage(url) {
    return new Promise(function (resolve) {
      var img = new Image();
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; resolve(null); } }, 4000);
      img.crossOrigin = 'anonymous';
      img.onload = function () { if (done) return; done = true; clearTimeout(timer); resolve(img); };
      img.onerror = function () { if (done) return; done = true; clearTimeout(timer); resolve(null); };
      img.src = url;
    });
  }

  /* 도감번호 → 공식 일러스트, 없으면 픽셀 스프라이트 */
  function cardLoadSprite(dex) {
    if (!dex) return Promise.resolve(null);
    return cardLoadImage(ART_BASE + dex + '.png').then(function (img) {
      return img || cardLoadImage(SPRITE(dex));
    });
  }

  /* canvas → PNG Blob. 오염된 캔버스면 null 이 온다(호출한 쪽이 그림 없이 다시 그린다) */
  function cardToPng(canvas, cb) {
    var done = false;
    var finish = function (blob, err) { if (done) return; done = true; cb(blob, err); };
    try {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) { blob ? finish(blob) : finish(null, 'tainted'); }, 'image/png');
        return;
      }
      var data = canvas.toDataURL('image/png');
      var bin = atob(data.split(',')[1]);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      finish(new Blob([arr], { type: 'image/png' }));
    } catch (e) { finish(null, 'tainted'); }
  }

  function buildRaidCard(boss, opts, cb) {
    opts = opts || {};
    var info = bossCatchInfo(boss);
    var counters = raidCardCounters(boss, 6);
    var withImages = opts.images !== false;
    var jobs = [cardLoadSprite(withImages ? boss.dex : 0)];
    counters.forEach(function (c) { jobs.push(cardLoadSprite(withImages ? c.dex : 0)); });
    Promise.all(jobs).then(function (imgs) {
      /* 먼저 긴 캔버스에 그려 내용이 끝나는 높이를 재고, 그 높이에 맞춰 다시 그린다(글자 잘림 방지) */
      var scratch = document.createElement('canvas');
      scratch.width = CARD_W;
      scratch.height = 3600;
      var endY = drawRaidCard(scratch.getContext('2d'), boss, info, imgs[0], imgs.slice(1), counters, 3600);
      var H = Math.max(1200, Math.round((endY + 36) / 20) * 20);
      var canvas = document.createElement('canvas');
      canvas.width = CARD_W;
      canvas.height = H;
      drawRaidCard(canvas.getContext('2d'), boss, info, imgs[0], imgs.slice(1), counters, H);
      cb(canvas, { height: H });
    });
  }

  /* 타입별 레이드 딜러 TOP 5 카드 */
  function drawTierCard(ctx, typeId, rows, imgs, H) {
    var W = CARD_W;
    var PX = 36, PY = 36, PAD = 52;
    var pw = W - PX * 2, ph = H - PY * 2;
    var left = PX + PAD, right = W - PX - PAD, cw = right - left;
    var typeKo = PGO.typeKo(typeId);
    var tc = PGO.typeColor(typeId), tt = PGO.typeText(typeId);

    ctx.save();
    ctx.fillStyle = CARD_C.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.shadowColor = 'rgba(15,23,42,.10)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = CARD_C.panel;
    cardRoundRect(ctx, PX, PY, pw, ph, 32);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = CARD_C.line;
    ctx.lineWidth = 2;
    cardRoundRect(ctx, PX + 1, PY + 1, pw - 2, ph - 2, 31);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    /* 머리글 */
    var y = PY + 44;
    ctx.font = cardFont(27, 800);
    ctx.fillStyle = CARD_C.sky;
    ctx.fillText(CARD_BRAND.title, left, y + 24);
    ctx.font = cardFont(23, 800);
    ctx.fillStyle = CARD_C.muted;
    ctx.textAlign = 'right';
    ctx.fillText('PvE 레이드 티어', right, y + 24);
    ctx.textAlign = 'left';
    y += 24 + 24;
    ctx.strokeStyle = CARD_C.line;
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
    y += 38;

    /* 타입 배지 + 제목 */
    ctx.font = cardFont(30, 900);
    var bw = Math.round(ctx.measureText(typeKo).width + 46);
    ctx.fillStyle = tc;
    cardRoundRect(ctx, left, y, bw, 54, 27);
    ctx.fill();
    ctx.fillStyle = tt;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(typeKo, left + bw / 2, y + 28);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.font = cardFont(46, 900);
    ctx.fillStyle = CARD_C.ink;
    var titleTxt = cardFit(ctx, typeKo + ' 레이드 딜러 TOP 5', cw - bw - 18);
    ctx.fillText(titleTxt, left + bw + 18, y + 42);

    y += 54 + 32;
    ctx.font = cardFont(22, 700);
    ctx.fillStyle = CARD_C.muted;
    ctx.fillText('사이클 DPS 기준 · 40레벨 · 개체값 15 · 중립 상대(상성 1배)', left, y);
    y += 26;

    /* 1~5위 */
    var rowH = 148;
    rows.forEach(function (r, i) {
      var top = y + i * rowH;
      ctx.fillStyle = i === 0 ? CARD_C.goldSoft : '#F8FBFF';
      cardRoundRect(ctx, left, top, cw, rowH - 14, 24);
      ctx.fill();
      ctx.strokeStyle = i === 0 ? CARD_C.goldLine : CARD_C.line;
      ctx.lineWidth = 2;
      cardRoundRect(ctx, left + 1, top + 1, cw - 2, rowH - 16, 23);
      ctx.stroke();

      /* 순위 */
      ctx.font = cardFont(52, 900);
      ctx.fillStyle = i === 0 ? CARD_C.gold : CARD_C.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), left + 56, top + (rowH - 14) / 2 - 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      /* 스프라이트 */
      cardDrawSprite(ctx, imgs[i], left + 150, top + (rowH - 14) / 2 - 2, 104, r.dex ? '#' + r.dex : '');

      var tx = left + 218;
      var diW = 150;
      var nameW = right - diW - tx - 20;

      /* 이름 + 구분 배지 */
      var tag = r.tag || '일반';
      var tagFg = tag === '메가' ? CARD_C.mega : tag === '원시' ? CARD_C.mint :
        tag === '그림자' ? CARD_C.shadow : tag === '전설' ? CARD_C.gold : CARD_C.sky;
      var tagBg = tag === '메가' ? CARD_C.megaSoft : tag === '원시' ? CARD_C.mintSoft :
        tag === '그림자' ? CARD_C.shadowSoft : tag === '전설' ? CARD_C.goldSoft : CARD_C.skySoft;
      ctx.font = cardFont(22, 800);
      var tagW = Math.round(ctx.measureText(tag).width + 32);
      ctx.font = cardFont(38, 800);
      ctx.fillStyle = CARD_C.ink;
      var nm = cardFit(ctx, r.n, nameW - tagW - 10);
      ctx.fillText(nm, tx, top + 48);
      var nx = tx + ctx.measureText(nm).width + 10;
      cardPill(ctx, nx, top + 22, 36, tag, tagFg, tagBg, null, 21, 800);

      /* 졸업스킬 */
      var my = top + 96;
      var w1 = cardMoveToken(ctx, tx, my, nameW * 0.5, '노말', r.f, r.fe);
      ctx.font = cardFont(21, 800);
      ctx.fillStyle = CARD_C.muted;
      ctx.fillText('→', tx + w1 + 10, my);
      cardMoveToken(ctx, tx + w1 + 36, my, nameW - w1 - 36, '스페셜', r.c, r.ce);

      /* 딜 지수 */
      ctx.textAlign = 'right';
      ctx.font = cardFont(17, 800);
      ctx.fillStyle = CARD_C.muted;
      ctx.fillText('딜 지수', right - 24, top + 44);
      ctx.font = cardFont(48, 900);
      ctx.fillStyle = i === 0 ? CARD_C.gold : CARD_C.sky;
      ctx.fillText(String(r.di), right - 24, top + 94);
      ctx.textAlign = 'left';
    });
    y += rows.length * rowH + 6;

    /* ── 브랜드 푸터 ── */
    return cardBrandFooter(ctx, W, y);
  }

  function tierCardRows(typeId) {
    return (PVE_TIER[typeId] || []).slice(0, 5);
  }

  function buildTierCard(typeId, opts, cb) {
    opts = opts || {};
    var rows = tierCardRows(typeId);
    var withImages = opts.images !== false;
    var jobs = rows.map(function (r) { return cardLoadSprite(withImages ? r.dex : 0); });
    Promise.all(jobs).then(function (imgs) {
      var scratch = document.createElement('canvas');
      scratch.width = CARD_W;
      scratch.height = 2400;
      var endY = drawTierCard(scratch.getContext('2d'), typeId, rows, imgs, 2400);
      var H = Math.max(900, Math.round((endY + 36) / 20) * 20);
      var canvas = document.createElement('canvas');
      canvas.width = CARD_W;
      canvas.height = H;
      drawTierCard(canvas.getContext('2d'), typeId, rows, imgs, H);
      cb(canvas, { height: H });
    });
  }

  function saveBlobAs(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      try { URL.revokeObjectURL(url); } catch (e) { /* 이미 해제됨 */ }
    }, 10000);
  }

  /* 휴대폰에서 다른 앱(카톡)으로 바로 보내기 — 지원하는 브라우저에서만 버튼이 보인다 */
  function canShareFiles() {
    if (!navigator.share || !navigator.canShare || !window.File) return false;
    try {
      var probe = new File([new Blob(['x'], { type: 'image/png' })], 'a.png', { type: 'image/png' });
      return !!navigator.canShare({ files: [probe] });
    } catch (e) { return false; }
  }

  function shareBlobFile(blob, filename, title, text, done) {
    if (!blob) { done(new Error('empty')); return; }
    var file = new File([blob], filename, { type: 'image/png' });
    navigator.share({ files: [file], title: title, text: text })
      .then(function () { done(null, true); })
      .catch(function (err) { done(err); });
  }

  /* 버튼 문구를 잠깐 바꾸는 공통 처리 */
  function cardBtnBusy(btn, label) {
    if (!btn) return function () {};
    var before = btn.innerHTML;
    var disabled = btn.getAttribute('disabled');
    btn.setAttribute('aria-busy', 'true');
    btn.classList.add('is-busy');
    btn.innerHTML = label;
    return function () {
      btn.removeAttribute('aria-busy');
      btn.classList.remove('is-busy');
      btn.innerHTML = before;
      if (disabled !== null) btn.setAttribute('disabled', disabled);
    };
  }

  function bossSummaryImage(boss, done) {
    buildRaidCard(boss, {}, function (canvas) {
      cardToPng(canvas, function (blob) {
        if (blob) { done(blob, null); return; }
        /* 이미지 CORS·캔버스 오염으로 저장이 막히면 그림 없이 한 번 더 */
        buildRaidCard(boss, { images: false }, function (canvas2) {
          cardToPng(canvas2, function (blob2) { done(blob2, blob2 ? null : 'fail'); });
        });
      });
    });
  }

  function saveBossCard(btn) {
    var boss = BOSSES.filter(function (b) { return b.id === activeBossId; })[0];
    if (!boss) return;
    if (btn && btn.getAttribute('aria-busy') === 'true') return;
    var reset = cardBtnBusy(btn, '이미지 그리는 중…');
    bossSummaryImage(boss, function (blob) {
      reset();
      if (!blob) {
        toast('이미지를 만들지 못했구나. 잠시 뒤 다시 눌러 보렴');
        return;
      }
      saveBlobAs(blob, 'pogo-' + boss.id + '-raid.png');
      if (btn) {
        btn.classList.add('is-done');
        setTimeout(function () { btn.classList.remove('is-done'); }, 1800);
      }
      toast('‘' + boss.kr + '’ 요약 이미지를 저장했단다! 단톡방에 바로 보내렴');
      track('raid_card_save', { boss_id: boss.id, boss_name: boss.kr });
    });
  }

  function shareBossCard(btn) {
    var boss = BOSSES.filter(function (b) { return b.id === activeBossId; })[0];
    if (!boss) return;
    if (btn && btn.getAttribute('aria-busy') === 'true') return;
    var reset = cardBtnBusy(btn, '공유 준비 중…');
    bossSummaryImage(boss, function (blob) {
      reset();
      if (!blob) { toast('이미지를 만들지 못했구나. 잠시 뒤 다시 눌러 보렴'); return; }
      shareBlobFile(blob, 'pogo-' + boss.id + '-raid.png', boss.kr + ' 레이드 요약',
        '포켓몬고 ' + boss.kr + ' 레이드 요약이란다 — pogo-obaksa.github.io', function (err, ok) {
          if (ok) { toast('공유 창을 열었단다'); track('raid_card_share', { boss_id: boss.id }); return; }
          if (err && err.name === 'AbortError') return;
          saveBlobAs(blob, 'pogo-' + boss.id + '-raid.png');
          toast('공유가 막혀서 저장으로 대신했단다');
        });
    });
  }

  function saveTierCard(btn, typeId) {
    var type = typeId || pveState.type;
    if (!type || type === 'all') { toast('타입을 하나 고르면 그 타입 TOP 5 이미지를 만들 수 있단다'); return; }
    if (btn && btn.getAttribute('aria-busy') === 'true') return;
    var reset = cardBtnBusy(btn, '이미지 그리는 중…');
    var run = function (images) {
      buildTierCard(type, { images: images }, function (canvas) {
        cardToPng(canvas, function (blob) {
          if (!blob && images) { run(false); return; }
          reset();
          if (!blob) { toast('이미지를 만들지 못했구나. 잠시 뒤 다시 눌러 보렴'); return; }
          saveBlobAs(blob, 'pogo-' + type + '-raid-top5.png');
          if (btn) {
            btn.classList.add('is-done');
            setTimeout(function () { btn.classList.remove('is-done'); }, 1800);
          }
          toast('‘' + PGO.typeKo(type) + '’ 레이드 딜러 TOP 5 이미지를 저장했단다!');
          track('pve_card_save', { type: type });
        });
      });
    };
    run(true);
  }

  function shareTierCard(btn, typeId) {
    var type = typeId || pveState.type;
    if (!type || type === 'all') return;
    if (btn && btn.getAttribute('aria-busy') === 'true') return;
    var reset = cardBtnBusy(btn, '공유 준비 중…');
    var run = function (images) {
      buildTierCard(type, { images: images }, function (canvas) {
        cardToPng(canvas, function (blob) {
          if (!blob && images) { run(false); return; }
          reset();
          if (!blob) { toast('이미지를 만들지 못했구나. 잠시 뒤 다시 눌러 보렴'); return; }
          shareBlobFile(blob, 'pogo-' + type + '-raid-top5.png', PGO.typeKo(type) + ' 레이드 딜러 TOP 5',
            '포켓몬고 ' + PGO.typeKo(type) + ' 레이드 딜러 TOP 5란다 — pogo-obaksa.github.io', function (err, ok) {
              if (ok) { toast('공유 창을 열었단다'); track('pve_card_share', { type: type }); return; }
              if (err && err.name === 'AbortError') return;
              saveBlobAs(blob, 'pogo-' + type + '-raid-top5.png');
              toast('공유가 막혀서 저장으로 대신했단다');
            });
        });
      });
    };
    run(true);
  }

  /* 파일 공유가 되는 브라우저에서만 '공유' 버튼을 보여 준다 */
  function probeShareButtons() {
    var can = canShareFiles();
    $$('[data-share-probe]').forEach(function (b) { b.hidden = !can; });
  }

  /* ─────────────── 맥스배틀 진행 안내 + 탱커·힐러 ─────────────── */
  function maxRoleChip(row) {
    return '<span class="mg-chip" title="' + escHTML(row.note || '') + '">' +
      monSpriteHTML(row.dex, 'mg-sprite', 28) +
      '<span class="mg-name">' + escHTML(row.n) + '</span>' +
    '</span>';
  }

  function renderMaxGuide(boss) {
    var box = $('#max-guide');
    if (!box) return;
    if (!boss || !boss.max) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    var roles = maxRolePicks(boss, 3);
    var tips = (boss.types || []).map(function (t) { return MAX_TIPS[t]; }).filter(Boolean);
    var gmax = /거다이맥스/.test(boss.tier || '');

    box.innerHTML =
      '<p class="mg-lead">' + uiIco('max') + '<span><strong>맥스배틀은 다이맥스·거다이맥스만 출전</strong>한단다. ' +
        '4인 1팀으로 나뉘고, 한 팀은 <b>딜러 2 · 탱커 1 · 힐러 1</b>이 이상적이란다.</span></p>' +
      '<ul class="mg-list">' +
        '<li>Max Meter가 차면 다이맥스해서 <b>맥스무브를 3회</b> 쓴단다 — 거다이맥스 위력 450, 다이맥스 350 (Lv.3 MAX).</li>' +
        '<li>탱커는 <b>Max Guard</b>로 보스의 단일 공격을 끌어오고, 힐러는 <b>Max Spirit</b>으로 팀을 회복시킨단다.</li>' +
        '<li><b>자시안</b>·<b>자마젠타</b>·<b>무한다이노</b>는 다이맥스 없이 참가한단다 — 자시안 비스트블레이드는 맥스무브급, 자마젠타는 방패 한 장을 들고 시작하니 탱커로도 좋단다.</li>' +
        '<li>' + (gmax ? '거다이맥스 6성은 <b>로비 최대 100명</b>까지 들어가고(4인 1팀), 일반 파티는 10~15명 이상을 권한단다.' :
                    '다이맥스 보스는 4인 1팀이면 충분하고, 인원이 많을수록 빨리 끝난단다.') + '</li>' +
      '</ul>' +
      (tips.length ? '<p class="mg-tip">' + tips.join(' ') + '</p>' : '') +
      '<div class="mg-roles">' +
        '<div class="mg-row"><span class="mg-label">탱커</span>' +
          (roles.tanks.length ? roles.tanks.map(maxRoleChip).join('') : '<span class="mg-none">반감 탱커 후보가 없어 체력·방어가 높은 다이맥스를 쓰렴</span>') +
        '</div>' +
        '<div class="mg-row"><span class="mg-label">힐러</span>' +
          (roles.healers.length ? roles.healers.map(maxRoleChip).join('') : '<span class="mg-none">Max Spirit을 배운 다이맥스를 쓰렴</span>') +
        '</div>' +
      '</div>' +
      '<p class="mg-note">카드 오른쪽 숫자는 <b>맥스무브 1회 데미지</b>(40레벨·맥스무브 Lv.3 기준)란다. ' +
        '위력은 맥스무브 레벨을 낮추면 줄어들고, 아래 인원 계산에서 바꿔 볼 수 있단다.</p>';
    box.hidden = false;
  }

  function selectBoss(id, opts) {
    var boss = BOSSES.filter(function (b) { return b.id === id; })[0];
    if (!boss) return;
    activeBossId = id;
    if (!opts || !opts.silent) track('boss_select', { boss_id: id, boss_name: boss.kr });

    $$('.boss-chip').forEach(function (chip) {
      chip.classList.toggle('is-active', chip.getAttribute('data-boss') === id);
    });

    /* 모바일 가로 스크롤 줄에서 고른 칩이 시야 가운데로 오게 (block:'nearest' 라 세로 스크롤은 건들지 않는다) */
    var activeChip = document.querySelector('.boss-chip.is-active');
    if (activeChip && activeChip.scrollIntoView) {
      try { activeChip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) { /* 구형 브라우저는 그냥 둔다 */ }
    }

    $('#boss-name').textContent = boss.kr;
    $('#boss-meta').textContent = boss.en + ' · ' + boss.tier + ' · ' + boss.avail;
    $('#boss-thumb').innerHTML = '<img src="' + SPRITE(boss.dex) + '" alt="' + boss.kr + '" onerror="__spriteFallback(this)||__monFallback(this)">';
    $('#boss-types').innerHTML = boss.types.map(typeChipHTML).join('');
    $('#boss-note').textContent = boss.note || '';
    renderBossCatch(boss);

    var weak = PGO.weaknesses(boss.types);
    $('#boss-weak').innerHTML = weak.length
      ? weak.map(function (w) {
          return '<span class="weak-chip' + (w.mult > 2.5 ? ' is-double' : '') + '">' +
            '<span class="type-chip" style="background:' + w.color + ';color:' + PGO.typeText(w.type) + '">' + w.ko + '</span>' +
            '<b>×' + w.mult.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '</b></span>';
        }).join('')
      : '<span class="fineprint">약점이 없단다.</span>';

    var weakIds = weak.map(function (w) { return w.type; });
    var weathers = PGO.WEATHER.map(function (w) {
      var hit = w.types.filter(function (t) { return weakIds.indexOf(t) >= 0; });
      return hit.length ? { w: w, hit: hit } : null;
    }).filter(Boolean);
    $('#boss-weather').innerHTML = weathers.length
      ? weathers.map(function (x) {
          return '<span class="weather-chip">' + x.w.icon + ' ' + x.w.ko + ' <span style="opacity:.75">' +
            PGO.typeKoList(x.hit).join('·') + ' 딜 +20%</span></span>';
        }).join('')
      : '<span class="fineprint">약점 타입을 부스트하는 날씨가 없단다.</span>';

    renderBossCounters(boss);
    renderMaxGuide(boss);
    renderRaidCount(boss);

    /* 맥스배틀은 일반 레이드와 설명·계산이 달라서 제목과 안내문을 바꿔 단다 */
    var headEl = $('#counter-head');
    if (headEl) headEl.textContent = boss.max ? '추천 맥스 딜러 TOP 6' : '추천 카운터 TOP 6';
    var fpEl = $('#raid-fineprint');
    if (fpEl) fpEl.hidden = !!boss.max;
  }

  /* 공유 링크의 ?boss=<id> — 그 보스가 있으면 그 보스를, 없거나 오타면 null(기본 보스로 폴백) */
  function bossFromQuery() {
    try {
      var id = new URLSearchParams(location.search).get('boss');
      if (!id) return null;
      return BOSSES.filter(function (b) { return b.id === id; })[0] || null;
    } catch (e) { return null; }
  }

  function initBossGrid() {
    var root = $('#tab-raids');
    if (!root) return;
    /* 지금·예정 목록과 '지난 레이드' 접힘 안의 보스 모두 같은 방식으로 고른다 */
    root.addEventListener('click', function (e) {
      var share = e.target.closest('#boss-share');
      if (share) { shareBoss(share); return; }
      var card = e.target.closest('#boss-save-card');
      if (card) { saveBossCard(card); return; }
      var shareImg = e.target.closest('#boss-share-img');
      if (shareImg) { shareBossCard(shareImg); return; }
      var chip = e.target.closest('.boss-chip');
      if (!chip) return;
      selectBoss(chip.getAttribute('data-boss'));
    });
    renderBossGrid();

    /* 단톡방 공유 링크(?tab=raids&boss=<id>)로 들어오면 그 보스를 바로 연다.
       칩·상세 패널(약점·카운터·인원 계산)이 그 보스 상태로 그려진다. */
    var linked = bossFromQuery();
    if (linked) { selectBoss(linked.id, { silent: true }); return; }

    // 첫 화면: 지금 진행 중인 보스 우선, 없으면 곧 시작하는 보스
    var active = BOSSES.filter(function (b) { return bossPhase(b) === 'now'; });
    if (!active.length) active = BOSSES.filter(function (b) { return bossPhase(b) === 'rot'; });
    if (!active.length) active = BOSSES.filter(function (b) { return bossPhase(b) === 'soon'; });
    var first = active[0] || BOSSES[0];
    if (first) selectBoss(first.id, { silent: true });
  }

  /* ─────────────── 타입 상성 계산기 ─────────────── */
  function initTypeCalc() {
    var s1 = $('#def-type-1'), s2 = $('#def-type-2');
    if (!s1 || !s2) return;
    s1.innerHTML = PGO.TYPES.map(function (t) { return '<option value="' + t.id + '">' + t.ko + ' (' + t.en + ')</option>'; }).join('');
    s2.innerHTML = '<option value="">없음 (단일 타입)</option>' +
      PGO.TYPES.map(function (t) { return '<option value="' + t.id + '">' + t.ko + ' (' + t.en + ')</option>'; }).join('');
    s1.value = 'dragon';
    s2.value = 'flying';
    s1.addEventListener('change', renderTypeCalc);
    s2.addEventListener('change', renderTypeCalc);
    renderTypeCalc();
  }

  function renderTypeCalc() {
    var s1 = $('#def-type-1'), s2 = $('#def-type-2');
    var defs = [s1.value];
    if (s2.value && s2.value !== s1.value) defs.push(s2.value);

    var table = PGO.defenseTable(defs);
    var rows = table.map(function (r) {
      var cls = r.mult > 2.5 ? 'is-double' : r.mult > 1.001 ? 'is-super' : r.mult < 0.99 ? 'is-resist' : 'is-normal';
      return '<div class="result-row ' + cls + '">' +
        '<span class="type-chip" style="background:' + r.color + ';color:' + PGO.typeText(r.type) + '">' + r.ko + '</span>' +
        '<span class="rname">' + r.en + '</span>' +
        '<span class="rlabel">' + PGO.multLabel(r.mult, r.none) + '</span>' +
        '<span class="rmult">×' + r.mult.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '</span>' +
      '</div>';
    }).join('');

    var weak = table.filter(function (r) { return r.mult > 1.001; });
    var immune = table.filter(function (r) { return !!r.none && r.mult <= 0.4; });
    var resist = table.filter(function (r) { return r.mult < 0.99 && !(r.none && r.mult <= 0.4); });
    var summary = '방어 타입 <strong>' + PGO.typeKoList(defs).join(' · ') + '</strong> — 약점 ' + weak.length + '개' +
      (weak.length ? ' (최고 ' + weak[0].ko + ' ×' + weak[0].mult.toFixed(2) + ')' : '') +
      ', 반감 ' + resist.length + '개' + (immune.length ? ', 무효 ' + immune.length + '개' : '') + '.';

    $('#type-result').innerHTML = '<p class="result-summary">' + summary + '</p>' + rows;
  }

  /* ─────────────── 육성 계산기 ─────────────── */
  var BANDS = [
    { until: 3, dust: 200, candy: 1 },
    { until: 5, dust: 400, candy: 1 },
    { until: 7, dust: 600, candy: 1 },
    { until: 9, dust: 800, candy: 1 },
    { until: 11, dust: 1000, candy: 1 },
    { until: 13, dust: 1300, candy: 2 },
    { until: 15, dust: 1600, candy: 2 },
    { until: 17, dust: 1900, candy: 2 },
    { until: 19, dust: 2200, candy: 2 },
    { until: 21, dust: 2500, candy: 2 },
    { until: 23, dust: 3000, candy: 3 },
    { until: 25, dust: 3500, candy: 3 },
    { until: 26, dust: 4000, candy: 3 },
    { until: 27, dust: 4000, candy: 4 },
    { until: 29, dust: 4500, candy: 4 },
    { until: 31, dust: 5000, candy: 4 },
    { until: 33, dust: 6000, candy: 6 },
    { until: 35, dust: 7000, candy: 8 },
    { until: 37, dust: 8000, candy: 10 },
    { until: 39, dust: 9000, candy: 12 },
    { until: 40, dust: 10000, candy: 15 }
  ];

  /* 40 → 50 : 반 레벨 단위 모래 / 사탕XL */
  var XL_DUST = [10000, 10000, 11000, 11000, 11000, 11000, 12000, 12000, 12000, 12000,
                 13000, 13000, 13000, 13000, 14000, 14000, 14000, 14000, 15000, 15000];
  var XL_CANDY = [10, 10, 10, 10, 12, 12, 12, 12, 15, 15,
                  15, 15, 17, 17, 17, 17, 20, 20, 20, 20];

  var KIND_MULT = {
    normal: { dust: 1, candy: 1 },
    shadow: { dust: 1.2, candy: 1.2 },
    purified: { dust: 0.9, candy: 0.9 },
    lucky: { dust: 0.5, candy: 1 }
  };

  /* 강화 한 번(반 레벨)을 기준으로 종류별 배율을 곱한 뒤 올림한다.
     게임은 반 레벨마다 사탕·사탕XL을 올림해서 합계를 내기 때문에,
     20→40 전체 합계에 한 번만 곱하면 그림자·정화에서 모자란 값이 나온다.
     별의모래는 단계 값이 100 단위라 1.2·0.9·0.5를 곱해도 정확히 떨어져서 그대로 합산한다. */
  function stepCost(c, m) {
    return {
      dust: Math.round(c.dust * m.dust),
      candy: Math.ceil(c.candy * m.candy),
      xl: Math.ceil(c.xl * m.candy)
    };
  }

  /* from → to 구간 전체를 단계별로 올림해 합산한다 */
  function scaledCost(res, m) {
    var out = { dust: 0, candy: 0, xl: 0 };
    (res.rows || []).forEach(function (r) {
      var s = stepCost(r, m);
      out.dust += s.dust * r.steps;
      out.candy += s.candy * r.steps;
      out.xl += s.xl * r.steps;
    });
    return out;
  }

  function costAt(level) {
    if (level >= 40) {
      var idx = Math.round((level - 40) * 2);
      if (idx >= XL_DUST.length) idx = XL_DUST.length - 1;
      return { dust: XL_DUST[idx], candy: 0, xl: XL_CANDY[idx] };
    }
    for (var i = 0; i < BANDS.length; i++) {
      if (level < BANDS[i].until) return { dust: BANDS[i].dust, candy: BANDS[i].candy, xl: 0 };
    }
    return { dust: 10000, candy: 15, xl: 0 };
  }

  /* from → to 비용 (강화 1회 = 0.5레벨) */
  function powerUpCost(from, to) {
    if (!(to > from)) return { raw: { dust: 0, candy: 0, xl: 0 }, dust: 0, candy: 0, xl: 0, steps: 0, rows: [] };
    var steps = Math.round((to - from) * 2);
    var raw = { dust: 0, candy: 0, xl: 0 };
    var rows = [];
    for (var i = 0; i < steps; i++) {
      var lv = from + i * 0.5;
      var c = costAt(lv);
      raw.dust += c.dust; raw.candy += c.candy; raw.xl += c.xl;
      var last = rows[rows.length - 1];
      if (last && last.dust === c.dust && last.candy === c.candy && last.xl === c.xl) {
        last.to = lv + 0.5;
        last.steps += 1;
      } else {
        rows.push({ from: lv, to: lv + 0.5, dust: c.dust, candy: c.candy, xl: c.xl, steps: 1 });
      }
    }
    return { raw: raw, steps: steps, rows: rows };
  }

  var kind = 'normal';

  function levelLabel(v) {
    var n = Number(v);
    return 'Lv.' + (Number.isInteger(n) ? n : n.toFixed(1));
  }

  function initPowerUp() {
    var fromSel = $('#from-level'), toSel = $('#to-level');
    if (!fromSel || !toSel) return;
    var opts = [];
    for (var l = 1; l <= 50; l += 0.5) {
      opts.push('<option value="' + l + '">' + levelLabel(l) + '</option>');
    }
    fromSel.innerHTML = opts.join('');
    toSel.innerHTML = opts.join('');
    fromSel.value = '20';
    toSel.value = '40';
    fromSel.addEventListener('change', updatePowerUp);
    toSel.addEventListener('change', updatePowerUp);

    var segs = $$('.seg[data-kind]');
    segs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        segs.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        kind = btn.getAttribute('data-kind');
        updatePowerUp();
      });
    });

    var presets = $('#preset-row');
    if (presets) {
      presets.addEventListener('click', function (e) {
        var b = e.target.closest('.preset');
        if (!b) return;
        fromSel.value = b.getAttribute('data-from');
        toSel.value = b.getAttribute('data-to');
        updatePowerUp();
      });
    }
    updatePowerUp();
  }

  function updatePowerUp() {
    var fromEl = $('#from-level'), toEl = $('#to-level');
    if (!fromEl || !toEl) return;
    var from = Number(fromEl.value), to = Number(toEl.value);
    var res = powerUpCost(Math.min(from, to), Math.max(from, to));
    var m = KIND_MULT[kind] || KIND_MULT.normal;
    var raw = res.raw;
    var scaled = scaledCost(res, m);

    var dust = scaled.dust;
    var candy = scaled.candy;
    var xl = scaled.xl;

    $('#cost-dust').textContent = num(dust);
    $('#cost-candy').textContent = num(candy);
    $('#cost-xl').textContent = num(xl);
    $('#cost-xl').classList.toggle('is-zero', xl === 0);

    var kindLabel = { normal: '일반', shadow: '그림자', purified: '정화', lucky: '럭키' }[kind];
    var line;
    if (from === to) {
      line = '현재 레벨과 목표 레벨이 같구나. 목표를 더 높게 잡아 보렴.';
    } else if (from > to) {
      line = '목표 레벨이 현재보다 낮으면 계산할 수 없단다.';
    } else {
      line = '<b>' + levelLabel(from) + ' → ' + levelLabel(to) + '</b> · ' + kindLabel + ' · 강화 ' + res.steps + '회' +
        (raw.xl > 0 ? ' · 40레벨 이후 구간에는 사탕XL이 들어간단다' : '');
    }
    $('#powerup-summary').innerHTML = line;

    var rows = res.rows.map(function (r) {
      /* 같은 비용이 반복된 구간은 steps 만큼 곱해서 구간 합계를 보여준다 */
      var s = stepCost(r, m);
      return '<tr><td>' + levelLabel(r.from) + ' → ' + levelLabel(r.to) + '</td>' +
        '<td>' + num(s.dust * r.steps) + '</td>' +
        '<td>' + num(s.candy * r.steps) + '</td>' +
        '<td>' + num(s.xl * r.steps) + '</td></tr>';
    }).join('');
    $('#powerup-breakdown').innerHTML =
      '<table><thead><tr><th>구간</th><th>모래</th><th>사탕</th><th>XL</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  /* ─────────────── 그림자 정화 판독기 (data/purify.js) ───────────────
     그림자는 공격 1.2배·방어 0.833배, 정화하면 IV +2(각 15 상한)·레벨 25·육성비 0.9배.
     raid-counters.js(보스별 TOP 6) · pvp-tier.js(리그 TOP 30) · data/purify.js(메가 보유 종·대표 그림자 딜러)를
     겹쳐서 '그림자 유지 / 정화 / 보류'를 판정한다. */
  var PURIFY_DATA = window.HUB_PURIFY || { quick: [], mega: [], shadowKeep: [] };
  var TRADE_DATA = window.HUB_TRADE || { dust: {}, friendKo: {} };
  var PURIFY_COST = {
    1: { dust: 1000, candy: 1 },
    3: { dust: 3000, candy: 3 },
    5: { dust: 5000, candy: 5 },
    20: { dust: 20000, candy: 20 }
  };

  var purState = { mon: null, a: 13, d: 14, s: 13, active: -1, list: [] };

  function purIvs() {
    return {
      a: Math.min(15, purState.a + 2),
      d: Math.min(15, purState.d + 2),
      s: Math.min(15, purState.s + 2)
    };
  }

  function purPctText(a, d, s) {
    var v = Math.round((a + d + s) / 45 * 1000) / 10;
    return (v % 1 === 0 ? String(v) : v.toFixed(1)) + '%';
  }

  function purCost(mon) {
    var bd = mon && mon.bd ? mon.bd : 3;
    var c = PURIFY_COST[bd] || PURIFY_COST[3];
    return { dust: c.dust, candy: c.candy, bd: bd, exact: !!PURIFY_COST[bd] };
  }

  function purBossKo(id) {
    var b = BOSSES.filter(function (x) { return x.id === id; })[0];
    return b ? b.kr : id;
  }

  /* raid-counters.js 에 '그림자 X' 가 TOP 6 로 들어간 보스들 */
  function purRaidEvidence(mon) {
    var target = '그림자 ' + mon.n, out = [];
    Object.keys(RAID_TOP).forEach(function (boss) {
      var hit = null;
      RAID_TOP[boss].forEach(function (e) {
        if (e.tag === '그림자' && e.n === target && (!hit || e.score > hit.score)) hit = e;
      });
      if (hit) out.push({ boss: boss, score: hit.score, dps: hit.dps, rank: RAID_TOP[boss].indexOf(hit) + 1 });
    });
    return out;
  }

  function purPvpEvidence(mon) {
    var target = '그림자 ' + mon.n, out = [];
    ['1500', '2500'].forEach(function (cap) {
      (PVP_TIER[cap] || []).forEach(function (r) {
        if (r.n === target || r.n.indexOf(target + ' ') === 0 || r.n.indexOf(target + '(') === 0) {
          out.push({ cap: Number(cap), rank: r.r, score: r.score, name: r.n });
        }
      });
    });
    return out;
  }

  function purVerdict(mon) {
    var p = purIvs();
    var perfect = p.a === 15 && p.d === 15 && p.s === 15;
    var ev = purRaidEvidence(mon);
    var bestEv = ev.reduce(function (m, x) { return Math.max(m, x.score || 0); }, 0);
    var listed = PURIFY_DATA.shadowKeep.indexOf(mon.n) >= 0;
    var mega = PURIFY_DATA.mega.indexOf(mon.n) >= 0;
    var pvp = purPvpEvidence(mon);
    var keep = listed || ev.length >= 2 || (ev.length === 1 && bestEv >= 85);
    var lines = [];

    var pvpLine = '';
    if (pvp.length) {
      pvpLine = 'PvP에서도 ' + pvp.map(function (x) {
        return (x.cap === 1500 ? '슈퍼리그 ' : '하이퍼리그 ') + num(x.rank) + '위';
      }).join(' · ') + ' 그림자 개체란다.';
    }

    if (keep) {
      lines.push('<b>그림자 공격 +20% 보너스가 커서 정화 비추천!</b>');
      if (ev.length) {
        var names = [];
        ev.forEach(function (x) {
          var n = purBossKo(x.boss).replace(/\s*\([^)]*\)\s*/g, '').trim();
          if (names.indexOf(n) < 0) names.push(n);
        });
        names = names.slice(0, 3).join(' · ');
        lines.push('레이드 카운터 TOP 6에 <b>' + ev.length + '개 보스</b>에서 이름을 올렸단다(' + names +
          ', 최고 종합 ' + bestEv + ').');
      } else {
        lines.push('레이드에서 그림자로 굴리는 대표 딜러란다. 정화하면 공격 1.2배가 사라진단다.');
      }
      if (perfect) lines.push('지금 정화하면 15/15/15 백이 되지만, 레이드 딜은 그림자가 위란다.');
      else lines.push('지금 정화하면 ' + p.a + '/' + p.d + '/' + p.s + ' · ' + purPctText(p.a, p.d, p.s) + '로 100%도 아니라, 그냥 그림자를 남기는 쪽이 좋단다.');
      if (pvpLine) lines.push(pvpLine + ' Return이 필요한 게 아니면 유지하렴.');
      if (mega) lines.push('단, 메가진화 100%가 목적이면 정화 선택 가능하단다.');
      return { tone: 'keep', icon: 'shield', title: '그림자 유지 추천', desc: '레이드 딜러로 계속 쓰는 게 좋단다', lines: lines, perfect: perfect };
    }

    if (perfect) {
      lines.push('<b>정화하면 15/15/15 100%가 되니 도감·메가용으로 정화 추천이란다.</b>');
      if (mega) lines.push('메가진화가 있는 종이라, 100% 개체를 그대로 메가진화에 쓸 수 있단다.');
      if (pvpLine) lines.push(pvpLine + ' Return이 필요한 게 아니라면 PvP용은 그림자를 남기고, 도감·메가용으로 정화하렴.');
      lines.push('그림자는 교환·메가진화가 안 되지만, 정화하면 둘 다 가능해진단다.');
      return { tone: 'purify', icon: 'sparkle', title: '정화 추천', desc: '100% 백을 만들 수 있단다', lines: lines, perfect: true };
    }

    var short = (15 - p.a) + (15 - p.d) + (15 - p.s);
    lines.push('<b>정화해도 100%가 안 되니 급하게 정화할 필요 없단다.</b>');
    lines.push('지금 정화하면 ' + p.a + '/' + p.d + '/' + p.s + ' · ' + purPctText(p.a, p.d, p.s) + '로, 15/15/15까지 ' + short + ' 부족하단다.');
    if (mega) lines.push('메가진화가 있는 종이니, 나중에 100% 개체를 만들면 메가용으로 쓰기 좋단다.');
    if (pvpLine) lines.push(pvpLine + ' PvP용으로는 정화보다 그림자가 나은 매치가 많단다.');
    lines.push('도감 정화 등록이나 Return이 필요할 때만 정화하고, 아니면 보관해 두렴.');
    return { tone: 'hold', icon: 'bulb', title: '보류 · 서두를 필요 없음', desc: '100%가 아니면 굳이 지금 정화할 이유가 없단다', lines: lines, perfect: false };
  }

  function renderPurQuick() {
    var box = $('#pur-quick');
    if (!box) return;
    box.innerHTML = (PURIFY_DATA.quick || []).map(function (id) {
      var p = dexById(id);
      if (!p) return '';
      return '<button class="pur-chip" type="button" data-pur-dex="' + id + '">' +
        monSpriteHTML(id, 'pur-chip-sprite', 28) + '<span>' + p.n + '</span></button>';
    }).join('');
  }

  function purSuggest(raw) {
    var sug = $('#pur-suggest');
    if (!sug) return;
    var q = String(raw || '').trim();
    if (!q) { sug.hidden = true; sug.innerHTML = ''; purState.list = []; return; }
    dexPrep();
    purState.list = dexSearch(q, 8);
    purState.active = 0;
    if (!purState.list.length) {
      sug.innerHTML = '<li class="iv-sug-empty">검색 결과가 없구나. 이름·초성·도감번호(248, 248, #248)로 다시 찾아보렴.</li>';
      sug.hidden = false;
      return;
    }
    sug.innerHTML = purState.list.map(function (p, i) {
      return '<li><button class="iv-sug' + (i === purState.active ? ' is-active' : '') + '" type="button" data-pur-dex="' + p.id + '">' +
        monSpriteHTML(p.id, 'iv-sug-sprite', 32) +
        '<span class="iv-sug-no">' + dexNoOf(p) + '</span>' +
        '<span class="iv-sug-name">' + p.n + '</span>' +
        '<span class="iv-sug-types">' + p.t.map(function (t) { return PGO.typeKo(t); }).join('·') + '</span>' +
      '</button></li>';
    }).join('');
    sug.hidden = false;
  }

  function purPick(id, opts) {
    var p = DEX.filter(function (x) { return x.id === Number(id); })[0];
    if (!p) return;
    purState.mon = p;
    purState.active = -1;
    var q = $('#pur-q');
    if (q) q.value = p.n;
    var sug = $('#pur-suggest');
    if (sug) sug.hidden = true;
    var picked = $('#pur-picked');
    if (picked) {
      var c = purCost(p);
      picked.hidden = false;
      picked.innerHTML = '<img src="' + dexArt(p.id, false) + '" alt="" width="34" height="34" onerror="this.style.display=\'none\'">' +
        '<span class="pur-picked-text"><b>그림자 ' + p.n + '</b><small>' + p.t.map(function (t) { return PGO.typeKo(t); }).join('·') +
        ' · 파트너 ' + c.bd + 'km · 정화 모래 ' + num(c.dust) + '</small></span>';
    }
    if (!opts || !opts.silent) track('purify_pick', { pokemon: p.n, dex_id: p.id });
    renderPurify();
  }

  function renderPurify() {
    var box = $('#pur-result');
    if (!box) return;
    var mon = purState.mon;
    var p = purIvs();
    var perfect = p.a === 15 && p.d === 15 && p.s === 15;
    var before = purPctText(purState.a, purState.d, purState.s);
    var after = purPctText(p.a, p.d, p.s);

    var head =
      '<div class="pur-head">' +
        '<div class="pur-ivs">' +
          '<div class="pur-iv is-before"><span>정화 전</span><b>' + purState.a + ' / ' + purState.d + ' / ' + purState.s + '</b><em>' + before + '</em></div>' +
          '<div class="pur-swap" aria-hidden="true">' + uiIco('arrow') + '</div>' +
          '<div class="pur-iv is-after"><span>정화 후</span><b>' + p.a + ' / ' + p.d + ' / ' + p.s + '</b><em>' + after + '</em></div>' +
        '</div>' +
        (perfect ? '<p class="pur-perfect">🎉 정화 시 100% (백)!</p>' : '') +
      '</div>';

    if (!mon) {
      box.innerHTML = head + '<p class="pur-empty">포켓몬을 고르면 정화 비용과 오박사 판정까지 나온단다.</p>';
      return;
    }

    var c = purCost(mon);
    var v = purVerdict(mon);
    box.innerHTML = head +
      '<div class="cost-cards pur-costs">' +
        '<div class="cost-card">' +
          '<span class="cost-icon" aria-hidden="true">' + uiIco('stardust') + '</span>' +
          '<span class="cost-label">정화 별의모래</span>' +
          '<strong class="cost-value">' + num(c.dust) + '</strong>' +
        '</div>' +
        '<div class="cost-card">' +
          '<span class="cost-icon" aria-hidden="true">' + uiIco('candy') + '</span>' +
          '<span class="cost-label">정화 사탕</span>' +
          '<strong class="cost-value">' + num(c.candy) + '</strong>' +
        '</div>' +
      '</div>' +
      '<div class="pur-verdict is-' + v.tone + '">' +
        '<div class="pur-verdict-head">' +
          '<span class="pur-verdict-ico" aria-hidden="true">' + uiIco(v.icon) + '</span>' +
          '<div><p class="pur-verdict-title">오박사 판정 — ' + v.title + '</p>' +
          '<p class="pur-verdict-desc">' + v.desc + '</p></div>' +
        '</div>' +
        '<ul class="pur-verdict-lines">' + v.lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>' +
      '</div>' +
      '<div class="pur-facts">' +
        '<span class="pur-fact"><b>Lv.25</b> 정화 시 레벨</span>' +
        '<span class="pur-fact"><b>0.9배</b> 육성비</span>' +
        '<span class="pur-fact"><b>Return</b> 습득</span>' +
      '</div>';
  }

  function initPurify() {
    var q = $('#pur-q');
    if (!q) return;
    var sug = $('#pur-suggest');
    renderPurQuick();

    q.addEventListener('input', function () {
      if (!q.value.trim()) purState.mon = null;
      else if (purState.mon && q.value.trim() !== purState.mon.n) purState.mon = null;
      purSuggest(q.value);
      renderPurify();
    });
    q.addEventListener('keydown', function (e) {
      if (sug.hidden || !purState.list.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        var n = purState.list.length;
        purState.active = (purState.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
        $$('.iv-sug', sug).forEach(function (b, i) { b.classList.toggle('is-active', i === purState.active); });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        var pick = purState.list[purState.active >= 0 ? purState.active : 0];
        if (pick) purPick(pick.id);
      } else if (e.key === 'Escape') {
        sug.hidden = true;
      }
    });
    sug.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pur-dex]');
      if (b) purPick(b.getAttribute('data-pur-dex'));
    });
    var quick = $('#pur-quick');
    if (quick) quick.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pur-dex]');
      if (b) purPick(b.getAttribute('data-pur-dex'));
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.pur-search')) sug.hidden = true;
    });

    [['pur-atk', 'a', 'pur-atk-val'], ['pur-def', 'd', 'pur-def-val'], ['pur-sta', 's', 'pur-sta-val']].forEach(function (cfg) {
      var el = $('#' + cfg[0]);
      if (!el) return;
      el.addEventListener('input', function () {
        purState[cfg[1]] = Number(el.value);
        $('#' + cfg[2]).textContent = el.value;
        renderPurify();
      });
    });

    /* 처음에는 예시(마기라스 13/14/13)로 바로 결과가 보이게 */
    purPick(248, { silent: true });
  }

  /* ─────────────── 교환 별의모래 · 확정 반짝이 계산기 (data/purify.js) ─────────────── */
  var tradeState = { friend: 'best', kind: 'special', dex: 'unreg', half: false };

  function tradeKey() {
    if (tradeState.kind === 'special') return tradeState.dex === 'reg' ? 'regSpecial' : 'unregSpecial';
    return tradeState.dex === 'reg' ? 'regNormal' : 'unregNormal';
  }

  function tradeBase() {
    var row = (TRADE_DATA.dust || {})[tradeState.friend];
    if (!row) return 0;
    return Number(row[tradeKey()]) || 0;
  }

  function tradeValue() {
    var base = tradeBase();
    if (tradeState.kind === 'special' && tradeState.half) return Math.round(base * 0.5);
    return base;
  }

  function tradeFriendKo() {
    return (TRADE_DATA.friendKo || {})[tradeState.friend] || tradeState.friend;
  }

  function renderTrade() {
    var box = $('#trade-result');
    if (!box) return;
    var base = tradeBase(), value = tradeValue();
    var kindKo = tradeState.kind === 'special' ? '특별교환' : '일반 교환';
    var dexKo = tradeState.dex === 'reg' ? '도감 등록' : '도감 미등록';
    var discounted = tradeState.kind === 'special' && tradeState.half;
    var note;
    if (tradeState.kind === 'special') {
      note = '전설·이로치·도감 미등록은 특별교환이라 하루 1회(이벤트에 따라 2회)까지란다.';
      if (tradeState.dex === 'unreg' && tradeState.friend !== 'best') {
        note += ' 베스트 프렌드까지 올리면 ' + num((TRADE_DATA.dust.best || {}).unregSpecial) + '까지 내려간단다.';
      }
    } else if (tradeState.dex === 'reg') {
      note = '일반 포켓몬끼리는 친구 단계와 상관없이 100이란다.';
    } else {
      note = '도감에 없는 포켓몬은 그 자체로 특별취급이라 친구 단계가 높을수록 크게 싸진단다.';
    }

    box.innerHTML =
      '<div class="trade-out">' +
        '<span class="trade-out-label">' + uiIco('stardust') + ' 교환 별의모래</span>' +
        '<strong class="trade-out-value">' + num(value) + '</strong>' +
        (discounted ? '<span class="trade-out-was">원래 ' + num(base) + '</span>' : '') +
      '</div>' +
      '<p class="trade-line"><b>' + tradeFriendKo() + '</b> · ' + kindKo + ' · ' + dexKo +
        (discounted ? ' · <span class="trade-off">50% 할인 적용</span>' : '') + '</p>' +
      '<p class="trade-note">' + note + '</p>';

    renderTradeTable();
  }

  function renderTradeTable() {
    var wrap = $('#trade-table');
    if (!wrap) return;
    var keys = ['good', 'great', 'ultra', 'best'];
    var cols = [
      ['regNormal', '일반 · 등록'], ['unregNormal', '일반 · 미등록'],
      ['regSpecial', '특별 · 등록'], ['unregSpecial', '특별 · 미등록']
    ];
    var activeKey = tradeKey();
    var head = '<tr><th>친구</th>' + cols.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr>';
    var body = keys.map(function (k) {
      var row = (TRADE_DATA.dust || {})[k] || {};
      return '<tr' + (k === tradeState.friend ? ' class="is-row"' : '') + '><td>' + ((TRADE_DATA.friendKo || {})[k] || k) + '</td>' +
        cols.map(function (c) {
          var on = k === tradeState.friend && c[0] === activeKey;
          return '<td' + (on ? ' class="is-me"' : '') + '>' + num(row[c[0]]) + '</td>';
        }).join('') + '</tr>';
    }).join('');
    wrap.innerHTML = '<div class="trade-table-wrap"><table><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }

  function initTrade() {
    var box = $('#trade-result');
    if (!box) return;

    function bindGroup(sel, attr, key) {
      var group = $(sel);
      if (!group) return;
      group.addEventListener('click', function (e) {
        var b = e.target.closest('[' + attr + ']');
        if (!b) return;
        $$('[' + attr + ']', group).forEach(function (x) { x.classList.remove('is-active'); });
        b.classList.add('is-active');
        tradeState[key] = b.getAttribute(attr);
        track('trade_calc', { friend: tradeState.friend, kind: tradeState.kind, dex: tradeState.dex });
        renderTrade();
      });
    }
    bindGroup('#trade-friend', 'data-friend', 'friend');
    bindGroup('#trade-kind', 'data-trade-kind', 'kind');
    bindGroup('#trade-dex', 'data-dex-state', 'dex');

    var half = $('#trade-half');
    if (half) half.addEventListener('change', function () {
      tradeState.half = !!half.checked;
      renderTrade();
    });

    renderTrade();
  }

  /* ─────────────── 사탕·별의모래 도달 레벨 역산기 ───────────────
     지금 가진 모래·사탕·사탕XL을 다 넣으면 어디까지 오르는지, 40·50레벨까지 얼마나 모자란지를
     위 육성 계산기와 같은 비용 테이블(costAt)로 계산한다. 강화 1회 = 0.5레벨. */
  var revState = { from: 20, kind: 'normal', mon: null, a: 15, d: 15, s: 15 };

  function revMult() {
    /* 반짝반짝(이로치)은 색만 다르고 비용은 일반과 같다 */
    var k = revState.kind === 'shiny' ? 'normal' : revState.kind;
    return KIND_MULT[k] || KIND_MULT.normal;
  }

  /* from → to 구간 비용 (표시값과 같은 반올림 방식) */
  function revNeed(from, to) {
    if (!(to > from)) return { dust: 0, candy: 0, xl: 0, steps: 0 };
    var m = revMult();
    var res = powerUpCost(from, to);
    var s = scaledCost(res, m);
    return { dust: s.dust, candy: s.candy, xl: s.xl, steps: res.steps };
  }

  /* 가진 자원으로 도달할 수 있는 최고 레벨 */
  function revReach(from, have) {
    var m = revMult();
    var lv = from, used = { dust: 0, candy: 0, xl: 0 }, steps = 0;
    while (lv < 49.9999) {
      var s = stepCost(costAt(lv), m);
      var next = { dust: used.dust + s.dust, candy: used.candy + s.candy, xl: used.xl + s.xl };
      if (next.dust > have.dust || next.candy > have.candy || next.xl > have.xl) break;
      used = next;
      lv = Math.round((lv + 0.5) * 2) / 2;
      steps++;
    }
    return { level: lv, used: used, steps: steps };
  }

  function revNumInput(id) {
    var el = $('#' + id);
    if (!el) return 0;
    var v = parseInt(String(el.value || '0').replace(/[^0-9]/g, ''), 10);
    if (!isFinite(v) || v < 0) v = 0;
    return v;
  }

  function revSuggest(raw) {
    var sug = $('#rev-suggest');
    if (!sug) return;
    var q = String(raw || '').trim();
    if (!q) { sug.hidden = true; sug.innerHTML = ''; return; }
    var list = dexSearch(q, 8);
    if (!list.length) {
      sug.innerHTML = '<li class="iv-sug-empty">검색 결과가 없구나. 이름·초성·도감번호로 다시 찾아보렴.</li>';
      sug.hidden = false;
      return;
    }
    sug.innerHTML = list.map(function (p) {
      return '<li><button class="iv-sug" type="button" data-rev-dex="' + p.id + '">' +
        monSpriteHTML(p.id, 'iv-sug-sprite', 32) +
        '<span class="iv-sug-no">' + dexNoOf(p) + '</span>' +
        '<span class="iv-sug-name">' + p.n + '</span>' +
        '<span class="iv-sug-types">' + p.t.map(function (t) { return PGO.typeKo(t); }).join('·') + '</span>' +
      '</button></li>';
    }).join('');
    sug.hidden = false;
  }

  function revPick(id) {
    var p = DEX.filter(function (x) { return x.id === Number(id); })[0];
    if (!p) return;
    revState.mon = p;
    $('#rev-q').value = p.n;
    $('#rev-suggest').hidden = true;
    var picked = $('#rev-picked');
    picked.hidden = false;
    picked.innerHTML = '<img src="' + dexArt(p.id, false) + '" alt="" width="34" height="34" onerror="this.style.display=\'none\'">' +
      '<b>' + p.n + '</b> <span>' + p.t.map(function (t) { return PGO.typeKo(t); }).join('·') + ' · 최대 CP ' + num(maxCP(p, CPM50)) + '</span>';
    var iv = $('#rev-iv');
    if (iv) iv.hidden = false;
    track('rev_pick', { pokemon: p.n, dex_id: p.id });
    updateRev();
  }

  function initRev() {
    var fromSel = $('#rev-from');
    if (!fromSel) return;
    var opts = [];
    for (var l = 1; l <= 49.5; l += 0.5) opts.push('<option value="' + l + '">' + levelLabel(l) + '</option>');
    fromSel.innerHTML = opts.join('');
    fromSel.value = '20';
    fromSel.addEventListener('change', function () {
      revState.from = Number(fromSel.value) || 20;
      updateRev();
    });

    var kinds = $$('#rev-kind .seg');
    kinds.forEach(function (btn) {
      btn.addEventListener('click', function () {
        kinds.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        revState.kind = btn.getAttribute('data-rev-kind') || 'normal';
        updateRev();
      });
    });

    ['rev-dust', 'rev-candy', 'rev-xl'].forEach(function (id) {
      var el = $('#' + id);
      if (!el) return;
      el.addEventListener('input', updateRev);
      el.addEventListener('change', updateRev);
    });

    ['rev-a', 'rev-d', 'rev-s'].forEach(function (id) {
      var el = $('#' + id);
      if (!el) return;
      el.addEventListener('input', function () {
        var v = parseInt(el.value, 10);
        if (!isFinite(v)) v = 15;
        el.value = Math.max(0, Math.min(15, v));
        updateRev();
      });
    });

    var q = $('#rev-q');
    var sug = $('#rev-suggest');
    if (q) {
      q.addEventListener('input', function () { revSuggest(q.value); });
      q.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        var first = sug && !sug.hidden ? sug.querySelector('[data-rev-dex]') : null;
        if (first) revPick(first.getAttribute('data-rev-dex'));
      });
    }
    if (sug) {
      sug.addEventListener('click', function (e) {
        var b = e.target.closest('[data-rev-dex]');
        if (!b) return;
        revPick(b.getAttribute('data-rev-dex'));
      });
    }
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.rev-search')) { if (sug) sug.hidden = true; }
    });

    updateRev();
  }

  function revGoalHTML(target, from, have) {
    var need = revNeed(from, target);
    var already = from >= target - 0.0001;
    var shortDust = Math.max(0, need.dust - have.dust);
    var shortCandy = Math.max(0, need.candy - have.candy);
    var shortXl = Math.max(0, need.xl - have.xl);
    var allOk = already || (shortDust === 0 && shortCandy === 0 && shortXl === 0);
    var bits = [];
    if (already) {
      bits.push(from <= target + 0.0001
        ? '이미 ' + levelLabel(from) + ' — ' + target + '레벨이란다'
        : '이미 ' + levelLabel(from) + ' — ' + target + '레벨을 넘겼단다');
    } else if (allOk) {
      bits.push('필요 <strong>' + num(need.dust) + '</strong> 모래 · 사탕 <strong>' + num(need.candy) + '</strong>' +
        (need.xl ? ' · XL <strong>' + num(need.xl) + '</strong>' : '') + ' — 바로 도달 가능');
    } else {
      if (shortDust) bits.push('모래 <span class="short">' + num(shortDust) + '</span>');
      if (shortCandy) bits.push('사탕 <span class="short">' + num(shortCandy) + '</span>');
      if (shortXl) bits.push('사탕XL <span class="short">' + num(shortXl) + '</span>');
    }
    return '<div class="rev-goal ' + (allOk ? 'is-ok' : 'is-short') + '">' +
      '<div class="rev-goal-head"><span class="rev-goal-title">' + target + '레벨까지</span>' +
        '<span class="rev-goal-badge">' + (already ? '통과' : (allOk ? '가능' : '부족')) + '</span></div>' +
      '<p class="rev-goal-need">' + (allOk ? bits.join(' · ') : bits.join(' · ') + ' 모자라') + '</p>' +
    '</div>';
  }

  function updateRev() {
    var box = $('#rev-result');
    if (!box) return;
    var from = revState.from;
    var have = { dust: revNumInput('rev-dust'), candy: revNumInput('rev-candy'), xl: revNumInput('rev-xl') };
    var reach = revReach(from, have);
    var kindLabel = { normal: '일반', shadow: '그림자', purified: '정화', shiny: '반짝반짝', lucky: '럭키' }[revState.kind] || '일반';

    var head;
    if (reach.level <= from + 0.0001) {
      /* 어느 재화가 발목을 잡는지 정확히 짚어 준다 (사탕XL 0개면 모래가 넘쳐도 40레벨에서 멈춘다) */
      var step = revNeed(from, from + 0.5);
      var lack = [];
      if (step.dust > have.dust) lack.push('모래 ' + num(step.dust - have.dust) + '개');
      if (step.candy > have.candy) lack.push('사탕 ' + num(step.candy - have.candy) + '개');
      if (step.xl > have.xl) lack.push('사탕XL ' + num(step.xl - have.xl) + '개');
      head = '<span class="rev-hero-label">지금 가진 자원으로는</span>' +
        '<strong class="rev-hero-level">' + levelLabel(from) + ' 그대로</strong>' +
        '<span class="rev-hero-sub">강화 한 번에 모래 ' + num(step.dust) +
          (step.candy ? ' · 사탕 ' + num(step.candy) : '') +
          (step.xl ? ' · 사탕XL ' + num(step.xl) : '') + '이 든단다. ' +
          (lack.length ? lack.join(' · ') + '만 더 모으면 ' + levelLabel(from + 0.5) + '까지 갈 수 있단다.' : '') + '</span>';
    } else {
      head = '<span class="rev-hero-label">지금 가진 자원으로 도달 가능</span>' +
        '<strong class="rev-hero-level">' + levelLabel(reach.level) + '</strong>' +
        '<span class="rev-hero-sub">' + levelLabel(from) + ' → ' + levelLabel(reach.level) + ' · ' + kindLabel +
          ' · 강화 ' + reach.steps + '회 · 모래 ' + num(reach.used.dust) + ' · 사탕 ' + num(reach.used.candy) +
          (reach.used.xl ? ' · 사탕XL ' + num(reach.used.xl) : '') + ' 소모</span>';
    }

    var p = revState.mon;
    if (p) {
      var a = Math.max(0, Math.min(15, parseInt(($('#rev-a') || {}).value, 10) || 0));
      var d = Math.max(0, Math.min(15, parseInt(($('#rev-d') || {}).value, 10) || 0));
      var s = Math.max(0, Math.min(15, parseInt(($('#rev-s') || {}).value, 10) || 0));
      var cpm = CPM_TABLE[reach.level] || CPM_TABLE[Math.floor(reach.level)] || 0;
      var cp = cpm ? cpAt(p, a, d, s, cpm) : 0;
      var cp40 = cpAt(p, a, d, s, CPM_TABLE[40]);
      var cp50 = cpAt(p, a, d, s, CPM50);
      var reachLabel = reach.level > from + 0.0001 ? '예상 CP' : '지금 CP';
      head += '<span class="rev-hero-cp">' + monSpriteHTML(p.id, '', 26) + '<span>' + p.n + ' ' + reachLabel + '</span>' +
        '<b>' + num(cp) + '</b> <span style="opacity:.85;font-weight:700">(Lv.40 ' + num(cp40) + ' · Lv.50 ' + num(cp50) + ')</span></span>';
    }

    box.innerHTML = '<div class="rev-hero">' + head + '</div>' +
      '<div class="rev-goals">' + revGoalHTML(40, from, have) + revGoalHTML(50, from, have) + '</div>';
  }

  /* ─────────────── 배틀리그 IV 순위 계산기 ───────────────
     CP 상한(1500·2500) 안에서 도달하는 최고 레벨의 스탯 프로덕트로 4,096조합 순위를 매긴다. */
  var CPM_LEVELS = Object.keys(CPM_TABLE).map(Number).sort(function (a, b) { return a - b; });
  var IV_CACHE = {};

  function cpAt(p, a, d, s, cpm) {
    return Math.max(10, Math.floor((p.a + a) * Math.sqrt(p.d + d) * Math.sqrt(p.s + s) * cpm * cpm / 10));
  }

  function bestLevel(p, a, d, s, cap) {
    if (!CPM_LEVELS.length) return 1;
    var last = CPM_LEVELS[CPM_LEVELS.length - 1];
    if (cpAt(p, a, d, s, CPM_TABLE[last]) <= cap) return last;
    var lo = 0, hi = CPM_LEVELS.length - 1, best = CPM_LEVELS[0];
    while (lo <= hi) {
      var mid = (lo + hi) >> 1, lv = CPM_LEVELS[mid];
      if (cpAt(p, a, d, s, CPM_TABLE[lv]) <= cap) { best = lv; lo = mid + 1; }
      else { hi = mid - 1; }
    }
    return best;
  }

  function ivTable(p, cap) {
    var key = p.id + ':' + cap;
    if (IV_CACHE[key]) return IV_CACHE[key];
    var rows = [];
    for (var a = 0; a <= 15; a++) {
      for (var d = 0; d <= 15; d++) {
        for (var s = 0; s <= 15; s++) {
          var lv = bestLevel(p, a, d, s, cap), cpm = CPM_TABLE[lv];
          rows.push({ a: a, d: d, s: s, lv: lv, cp: cpAt(p, a, d, s, cpm),
                      prod: (p.a + a) * cpm * (p.d + d) * cpm * Math.floor((p.s + s) * cpm) });
        }
      }
    }
    rows.sort(function (x, y) { return y.prod - x.prod || y.cp - x.cp; });
    for (var i = 0; i < rows.length; i++) rows[i].rank = i + 1;
    IV_CACHE[key] = rows;
    return rows;
  }

  var ivState = { mon: null, cap: 1500, a: 0, d: 15, s: 15, active: -1, list: [] };

  function ivLvText(lv) {
    return 'Lv.' + (Number.isInteger(lv) ? lv : lv.toFixed(1));
  }

  function ivSuggest(raw) {
    var sug = $('#iv-suggest');
    var q = String(raw || '').trim();
    if (!q) { sug.hidden = true; sug.innerHTML = ''; ivState.list = []; return; }
    dexPrep();
    ivState.list = dexSearch(q, 8);
    ivState.active = 0;
    if (!ivState.list.length) {
      sug.innerHTML = '<li class="iv-sug-empty">검색 결과가 없구나. 이름·초성·도감번호(25, 025, #25)로 다시 찾아보렴.</li>';
      sug.hidden = false;
      return;
    }
    sug.innerHTML = ivState.list.map(function (p, i) {
      return '<li><button class="iv-sug' + (i === ivState.active ? ' is-active' : '') + '" type="button" data-iv-dex="' + p.id + '">' +
        monSpriteHTML(p.id, 'iv-sug-sprite', 32) +
        '<span class="iv-sug-no">' + dexNoOf(p) + '</span>' +
        '<span class="iv-sug-name">' + p.n + '</span>' +
        '<span class="iv-sug-types">' + p.t.map(function (t) { return PGO.typeKo(t); }).join('·') + '</span>' +
      '</button></li>';
    }).join('');
    sug.hidden = false;
  }

  function ivPick(id, opts) {
    var p = DEX.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    ivState.mon = p;
    ivState.active = -1;
    $('#iv-q').value = p.n;
    $('#iv-suggest').hidden = true;
    var picked = $('#iv-picked');
    picked.hidden = false;
    picked.innerHTML = '<img src="' + dexArt(p.id, false) + '" alt="" width="34" height="34" onerror="this.style.display=\'none\'">' +
      '<b>' + p.n + '</b> <span>' + p.t.map(function (t) { return PGO.typeKo(t); }).join('·') + ' · 최대 CP ' + num(maxCP(p, CPM50)) + '</span>';
    if (!opts || !opts.silent) track('iv_pick', { pokemon: p.n, dex_id: p.id });
    renderIV();
  }

  function renderIV() {
    var box = $('#iv-result');
    if (!box) return;
    var p = ivState.mon;
    var topWrap = $('#iv-top-wrap');
    if (!p) {
      box.innerHTML = '<p class="iv-empty">포켓몬을 먼저 고르면 순위가 바로 나온단다.</p>';
      if (topWrap) topWrap.hidden = true;
      return;
    }
    var rows = ivTable(p, ivState.cap);
    var total = rows.length;
    var me = null, best = rows[0];
    for (var i = 0; i < total; i++) {
      if (rows[i].a === ivState.a && rows[i].d === ivState.d && rows[i].s === ivState.s) { me = rows[i]; break; }
    }
    if (!me) return;
    var pct = me.rank / total * 100;
    var pctText = pct < 1 ? pct.toFixed(2) : pct < 10 ? pct.toFixed(1) : Math.round(pct).toString();
    var ratio = me.prod / best.prod * 100;
    var cpm = CPM_TABLE[me.lv];
    var maxLv = CPM_LEVELS[CPM_LEVELS.length - 1];
    var maxCp = cpAt(p, 15, 15, 15, CPM_TABLE[maxLv]);
    var shortNote = maxCp < ivState.cap
      ? '<p class="iv-short">50레벨 최대 CP가 ' + num(maxCp) + '이라 ' + num(ivState.cap) + ' 상한에 닿지 않구나. 이럴 때는 15/15/15가 가장 강하단다.</p>'
      : '';
    var atk = (p.a + me.a) * cpm, def = (p.d + me.d) * cpm, sta = Math.floor((p.s + me.s) * cpm);
    var grade = me.rank <= 10 ? 'S' : me.rank <= 100 ? 'A' : me.rank <= 500 ? 'B' : me.rank <= 1500 ? 'C' : 'D';

    box.innerHTML =
      '<div class="iv-head">' +
        '<div class="iv-badge is-' + grade.toLowerCase() + '"><span>#' + num(me.rank) + '</span><small>/ ' + num(total) + '</small></div>' +
        '<div class="iv-head-text">' +
          '<p class="iv-rankline">' + (ivState.cap === 1500 ? '슈퍼리그 1500' : '하이퍼리그 2500') +
            ' · <b>상위 ' + pctText + '%</b> <span class="iv-grade">' + grade + '급</span></p>' +
          '<p class="iv-ivline">' + me.a + ' / ' + me.d + ' / ' + me.s +
            ' <span>(공격·방어·체력)</span> · 1위 대비 스탯 ' + ratio.toFixed(1) + '%</p>' +
        '</div>' +
      '</div>' +
      '<div class="iv-metrics">' +
        '<div class="iv-metric"><span>도달 레벨</span><b>' + ivLvText(me.lv) + '</b></div>' +
        '<div class="iv-metric"><span>실제 CP</span><b>' + num(me.cp) + '</b></div>' +
        '<div class="iv-metric"><span>스탯 프로덕트</span><b>' + num(Math.round(me.prod)) + '</b></div>' +
      '</div>' +
      '<div class="iv-stats">' +
        statRow('공격', Math.round(atk * 10) / 10, '#F97362') +
        statRow('방어', Math.round(def * 10) / 10, '#38BDF8') +
        statRow('체력', sta, '#34D399') +
      '</div>' +
      '<div class="iv-best">' +
        '<span class="iv-best-label">이 리그 1위</span>' +
        '<b>' + best.a + '/' + best.d + '/' + best.s + '</b>' +
        '<span>' + ivLvText(best.lv) + ' · CP ' + num(best.cp) + ' · 스탯 ' + num(Math.round(best.prod)) + '</span>' +
        (me.rank === 1 ? '<span class="iv-crown">이미 1위 개체값이란다</span>' : '') +
      '</div>' + shortNote;

    if (topWrap) {
      topWrap.hidden = false;
      var top10 = rows.slice(0, 10);
      var trs = top10.map(function (r) {
        var isMe = r.a === me.a && r.d === me.d && r.s === me.s;
        return '<tr' + (isMe ? ' class="is-me"' : '') + '><td>' + r.rank + '</td><td>' + r.a + '/' + r.d + '/' + r.s + '</td>' +
          '<td>' + ivLvText(r.lv) + '</td><td>' + num(r.cp) + '</td><td>' + num(Math.round(r.prod)) + '</td></tr>';
      }).join('');
      $('#iv-top').innerHTML = '<table><thead><tr><th>순위</th><th>개체값</th><th>레벨</th><th>CP</th><th>스탯</th></tr></thead><tbody>' + trs + '</tbody></table>';
    }
  }

  function initIV() {
    var q = $('#iv-q');
    if (!q) return;
    var sug = $('#iv-suggest');

    q.addEventListener('input', function () {
      if (!q.value.trim()) ivState.mon = null;
      else if (ivState.mon && q.value.trim() !== ivState.mon.n) ivState.mon = null;
      ivSuggest(q.value);
      renderIV();
    });
    q.addEventListener('keydown', function (e) {
      if (sug.hidden || !ivState.list.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        var n = ivState.list.length;
        ivState.active = (ivState.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
        $$('.iv-sug', sug).forEach(function (b, i) { b.classList.toggle('is-active', i === ivState.active); });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        var pick = ivState.list[ivState.active >= 0 ? ivState.active : 0];
        if (pick) ivPick(pick.id);
      } else if (e.key === 'Escape') {
        sug.hidden = true;
      }
    });
    sug.addEventListener('click', function (e) {
      var b = e.target.closest('[data-iv-dex]');
      if (b) ivPick(Number(b.getAttribute('data-iv-dex')));
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.iv-search')) sug.hidden = true;
    });

    var league = $('#iv-league');
    if (league) league.addEventListener('click', function (e) {
      var b = e.target.closest('.seg');
      if (!b) return;
      $$('.seg', league).forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      ivState.cap = Number(b.getAttribute('data-cap'));
      track('iv_league', { cap: ivState.cap });
      renderIV();
    });

    [['iv-atk', 'a', 'iv-atk-val'], ['iv-def', 'd', 'iv-def-val'], ['iv-sta', 's', 'iv-sta-val']].forEach(function (cfg) {
      var el = $('#' + cfg[0]);
      if (!el) return;
      el.addEventListener('input', function () {
        ivState[cfg[1]] = Number(el.value);
        $('#' + cfg[2]).textContent = el.value;
        renderIV();
      });
    });
  }

  /* ─────────────── 배틀리그 티어 (data/pvp-tier.js) ─────────────── */
  var tierState = { lg: '1500' };

  function tierRowHTML(r) {
    var types = r.t.map(function (t) {
      return '<span class="type-chip" style="background:' + PGO.typeColor(t) + ';color:' + PGO.typeText(t) + '">' + PGO.typeKo(t) + '</span>';
    }).join('');
    var mv = r.mv || [];
    var charged = mv.slice(1).join(' / ');
    var warn = [];
    if (r.weak && r.weak.length) warn.push('약점 ' + r.weak.join('·'));
    if (r.cnt && r.cnt.length) warn.push('주의 카운터 ' + r.cnt.join(', '));
    return '<article class="tier-row">' +
      '<span class="tier-rank' + (r.r <= 3 ? ' is-top' : '') + '">' + r.r + '</span>' +
      monSpriteHTML(r.n, 'tier-sprite', 44) +
      '<div class="tier-body">' +
        '<p class="tier-name">' + r.n + ' <span class="role-chip">' + r.role + '</span></p>' +
        '<div class="tier-types">' + types + '</div>' +
        '<p class="tier-moves"><span class="tm-label">노말</span> ' + (mv[0] || '-') +
          '<span class="tm-sep">·</span><span class="tm-label">스페셜</span> ' + (charged || '-') + '</p>' +
        (warn.length ? '<p class="tier-warn">' + warn.join(' · ') + '</p>' : '') +
      '</div>' +
    '</article>';
  }

  function renderTier() {
    var list = $('#tier-list');
    if (!list) return;
    var rows = PVP_TIER[tierState.lg] || [];
    list.innerHTML = rows.length
      ? rows.map(tierRowHTML).join('')
      : '<p class="iv-empty">랭킹 데이터를 불러오지 못했구나.</p>';
  }

  function initTier() {
    var wrap = $('#tier-league');
    if (!wrap) return;
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('.seg');
      if (!b) return;
      $$('.seg', wrap).forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      tierState.lg = b.getAttribute('data-lg');
      track('tier_league', { league: tierState.lg });
      renderTier();
      /* 파티 진단도 같은 리그를 보도록 맞춘다 */
      if (partyState.league !== tierState.lg) {
        partyState.league = tierState.lg;
        $$('#party-league .seg').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-party-lg') === tierState.lg);
        });
        renderPartyResult();
      }
    });
    renderTier();
  }


  /* ─────────────── 티어 탭: 타입별 레이드(PvE) 딜러 ───────────────
     18타입마다 그 타입 자속 기술의 사이클 DPS(중립)로 줄 세운 TOP 5 — 내구 지수는 참고값.
     기술·순위는 data/recommended-moves.js (도구 tools/build_recommended_moves.py 가 생성) */
  var PVE_ORDER = (PGO.TYPES || []).map(function (t) { return t.id; });
  var pveState = { type: 'all' };

  function gradTagChip(tag) {
    var cls = tag === '메가' ? 'is-mega' : tag === '원시' ? 'is-primal' :
      tag === '그림자' ? 'is-shadow' : tag === '전설' ? 'is-legend' : 'is-normal';
    return '<span class="grad-tag ' + cls + '">' + tag + '</span>';
  }

  function gradMoveChip(label, move, elite, cls) {
    return '<span class="grad-move ' + cls + '">' +
      '<span class="tm-label">' + label + '</span><b>' + move + '</b>' +
      (elite ? '<span class="elite-badge">레거시</span>' : '') +
    '</span>';
  }

  function pveMovesText(r) {
    return '<span class="pve-moves">' +
      '<span class="pm-lb">노말</span>' + r.f + (r.fe ? '<span class="elite-badge">레거시</span>' : '') +
      '<span class="pm-arrow" aria-hidden="true">→</span>' +
      '<span class="pm-lb is-charged">스페셜</span>' + r.c + (r.ce ? '<span class="elite-badge">레거시</span>' : '') +
    '</span>';
  }

  function pveMovesTable(r) {
    return '<span class="pve-mv"><span class="pve-mv-lb">노말</span>' +
        '<span class="pve-mv-name">' + r.f + (r.fe ? '<span class="elite-badge">레거시</span>' : '') + '</span></span>' +
      '<span class="pve-mv"><span class="pve-mv-lb is-charged">스페셜</span>' +
        '<span class="pve-mv-name">' + r.c + (r.ce ? '<span class="elite-badge">레거시</span>' : '') + '</span></span>';
  }

  function pveRowHTML(r, compact) {
    var types = (r.t || []).map(dexTypeChip).join('');
    var body = '<span class="pve-body">' +
      '<span class="tier-name">' + r.n + gradTagChip(r.tag) + (compact ? '' : '<span class="pve-types-inline">' + types + '</span>') + '</span>' +
      (compact ? pveMovesText(r) : pveMovesTable(r)) +
      (compact ? '' : '<span class="pve-idx">딜 지수 <b>' + r.di + '</b> · 내구 <b>' + r.bi + '</b>' +
        (r.r === 1 ? ' · 이 타입 1픽' : '') + '</span>') +
    '</span>';
    return '<button class="pve-row' + (compact ? ' is-compact' : '') + '" type="button"' +
      ' data-pve-dex="' + r.dex + '" data-pve-name="' + r.n + '"' +
      ' aria-label="' + r.n + ' 도감 상세로 보기">' +
      '<span class="tier-rank' + (r.r === 1 ? ' is-top' : '') + '">' + r.r + '</span>' +
      monSpriteHTML(r.dex, 'tier-sprite', compact ? 34 : 44) +
      body +
    '</button>';
  }

  function renderPveTypes() {
    var host = $('#pve-types');
    if (!host) return;
    var html = '<button class="pve-type-chip is-all' + (pveState.type === 'all' ? ' is-active' : '') + '"' +
      ' type="button" data-pve-type="all" aria-pressed="' + (pveState.type === 'all' ? 'true' : 'false') + '">전체 18타입</button>';
    html += PVE_ORDER.map(function (id) {
      var on = pveState.type === id;
      return '<button class="pve-type-chip' + (on ? ' is-active' : '') + '" type="button"' +
        ' data-pve-type="' + id + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
        ' style="--tc:' + PGO.typeColor(id) + '">' +
        '<span class="pve-dot" aria-hidden="true"></span>' + PGO.typeKo(id) + '</button>';
    }).join('');
    host.innerHTML = html;
  }

  function renderPveList() {
    var host = $('#pve-list');
    if (!host) return;
    if (pveState.type === 'all') {
      host.className = 'pve-list is-overview';
      host.innerHTML = PVE_ORDER.map(function (id) {
        var rows = PVE_TIER[id] || [];
        if (!rows.length) return '';
        return '<section class="pve-card" style="--tc:' + PGO.typeColor(id) + '">' +
          '<header class="pve-card-head">' + dexTypeChip(id) +
            '<button class="pve-card-more" type="button" data-pve-type="' + id + '">TOP 5 전체 보기 →</button>' +
          '</header>' +
          rows.slice(0, 3).map(function (r) { return pveRowHTML(r, true); }).join('') +
        '</section>';
      }).join('');
      return;
    }
    var rows = PVE_TIER[pveState.type] || [];
    host.className = 'pve-list is-single';
    host.innerHTML = rows.length
      ? '<div class="pve-single-head">' + dexTypeChip(pveState.type) +
          '<span>' + rows.length + '마리 · 딜 지수는 이 타입 1위를 100으로 둔 값이란다</span>' +
          '<button class="pve-save-card" type="button" data-pve-save="1">' +
            '<svg class="ui-ico" aria-hidden="true"><use href="#ico-image"></use></svg>' +
            'TOP 5 이미지 저장<span class="png-tag"> (PNG)</span></button>' +
          '<button class="pve-save-card is-share" type="button" data-pve-share="1" data-share-probe hidden>' +
            '<svg class="ui-ico" aria-hidden="true"><use href="#ico-share"></use></svg> 공유</button>' +
        '</div>' +
        rows.map(function (r) { return pveRowHTML(r, false); }).join('')
      : '<p class="iv-empty">티어 데이터를 불러오지 못했구나.</p>';
    probeShareButtons();
  }

  function setPveType(type) {
    pveState.type = type || 'all';
    renderPveTypes();
    renderPveList();
  }

  function initPve() {
    var tab = $('#tab-tier');
    if (!tab) return;
    tab.addEventListener('click', function (e) {
      var saveBtn = e.target.closest('[data-pve-save]');
      if (saveBtn) { saveTierCard(saveBtn); return; }
      var shareBtn = e.target.closest('[data-pve-share]');
      if (shareBtn) { shareTierCard(shareBtn); return; }
      var chip = e.target.closest('[data-pve-type]');
      if (chip) {
        var type = chip.getAttribute('data-pve-type') || 'all';
        if (type !== pveState.type) {
          setPveType(type);
          track('pve_type', { type: type });
        }
        return;
      }
      var row = e.target.closest('[data-pve-dex]');
      if (!row) return;
      var id = Number(row.getAttribute('data-pve-dex'));
      track('pve_pick', { pokemon_no: id, pokemon_name: row.getAttribute('data-pve-name') || '' });
      openDex(id);
    });
    renderPveTypes();
    renderPveList();
  }

  /* 레이드 딜러(PvE) ↔ 배틀리그(PvP) 전환 */
  var tierKind = { mode: 'pve' };

  function showTierKind(mode, opts) {
    if (mode !== 'pvp') mode = 'pve';
    tierKind.mode = mode;
    $$('#tier-kind .seg').forEach(function (b) {
      var on = b.getAttribute('data-tier-kind') === mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('#tab-tier [data-tier-kind-panel]').forEach(function (el) {
      el.hidden = el.getAttribute('data-tier-kind-panel') !== mode;
    });
    if (!opts || opts.track !== false) track('tier_kind', { kind: mode });
  }

  function initTierKind() {
    var bar = $('#tier-kind');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg');
      if (!btn) return;
      var mode = btn.getAttribute('data-tier-kind');
      if (mode === tierKind.mode) return;
      showTierKind(mode);
      var tab = $('#tab-tier');
      if (tab && !tab.hidden) scrollToTopOf(bar, stickyHeaderHeight());
    });
    showTierKind(tierKind.mode, { track: false });
  }

  /* ─────────────── 도감: 추천 졸업스킬 ─────────────── */
  function gradSectionHTML(p) {
    var rec = RECOMMENDED[p.id];
    if (!rec) return '';
    var blocks = '';
    if (rec.pve) {
      var v = rec.pve;
      blocks += '<div class="grad-block">' +
        '<div class="grad-head"><span class="grad-kind is-pve">레이드 PvE</span>' + dexTypeChip(v.type) + '</div>' +
        '<div class="grad-moves">' +
          gradMoveChip('노말', v.f, v.fe, 'is-fast') +
          gradMoveChip('스페셜', v.c, v.ce, 'is-charged') +
        '</div>' +
        (v.note ? '<p class="grad-note">' + v.note + '이라서, 없으면 한 단계 아래 기술로 바꿔야 한단다.</p>' : '') +
      '</div>';
    }
    if (rec.pvp) {
      var q = rec.pvp;
      var lg = q.league === '2500' ? '하이퍼리그 2500' : '슈퍼리그 1500';
      var ce = q.ce || [];
      blocks += '<div class="grad-block">' +
        '<div class="grad-head"><span class="grad-kind is-pvp">배틀리그 PvP</span>' +
          '<span class="grad-league">' + lg + '</span>' +
          (q.role ? '<span class="role-chip">' + q.role + '</span>' : '') +
        '</div>' +
        '<div class="grad-moves">' +
          gradMoveChip('노말', q.f, q.fe, 'is-fast') +
          (q.c || []).map(function (m, i) { return gradMoveChip('스페셜', m, ce[i], 'is-charged'); }).join('') +
        '</div>' +
      '</div>';
    }
    return '<h4 class="dex-h">추천 졸업스킬 <span class="dex-h-sub">레이드·배틀리그에서 남는 기술 조합</span></h4>' +
      '<div class="grad-box">' + blocks + '</div>';
  }

  /* ─────────────── 도감 탭 ─────────────── */
  var ART_BASE = CDN_HOST + 'sprites/pokemon/other/official-artwork/';
  /* 폼 그림이 기본 CDN 에서 안 받아지는 경우만 따로 적는다 (data/pokedex-forms.js) */
  var ART_OVERRIDE = window.HUB_DEX_FORM_ART || {};

  function dexArt(id, shiny) {
    return (ART_OVERRIDE[id] || ART_BASE) + (shiny ? 'shiny/' : '') + id + '.png';
  }
  function dexNo(id) { return '#' + (id < 1000 ? ('00' + id).slice(-3) : String(id)); }
  /* 폼은 기본 종의 도감번호를 쓴다 — 알로라 나인테일도 #038 */
  function dexNoOf(p) { return dexNo(p && p.b ? p.b : (p ? p.id : 0)); }
  /* 화면에 부를 이름 — 기본 종에 폼 이름표가 있으면 '루가루암 (한낮)' 처럼 */
  function dexLabel(p) { return p ? (p.n + (p.dl ? ' (' + p.dl + ')' : '')) : ''; }
  /* 이로치 체크는 종 단위 — 폼은 기본 종 칸에 모인다 */
  function dexShinyKey(p) { return p ? (p.b || p.id) : 0; }

  /* 도감번호 → 도감 항목 (진화 카드·이동 버튼에서 쓴다) */
  var DEX_BY_ID = null;
  function dexById(id) {
    if (!DEX_BY_ID) { DEX_BY_ID = {}; DEX.forEach(function (p) { DEX_BY_ID[p.id] = p; }); }
    return DEX_BY_ID[id] || null;
  }

  var CPM40 = 0.7903001, CPM50 = 0.84029999;

  /* 최대 CP (15/15/15) */
  function maxCP(p, cpm) {
    return Math.floor((p.a + 15) * Math.sqrt(p.d + 15) * Math.sqrt(p.s + 15) * cpm * cpm / 10);
  }

  /* ─────────────── 100% 개체값(15/15/15) CP ───────────────
     필드리서치 Lv.15 · 레이드·알 Lv.20 · 날씨 부스트 Lv.25 · 최대 강화 Lv.50.
     포켓몬고 CP 식 = floor((공+IV) × √(방+IV) × √(체+IV) × CPM² / 10), 최소 10. */
  var PERFECT_LEVELS = [
    { lv: 15, label: '필드리서치', tag: 'Lv.15' },
    { lv: 20, label: '레이드 · 알', tag: 'Lv.20' },
    { lv: 25, label: '날씨 부스트', tag: 'Lv.25' },
    { lv: 50, label: '최대 강화', tag: 'Lv.50' }
  ];

  function perfectCP(p, lv) {
    var cpm = CPM_TABLE[lv];
    return cpm ? maxCP(p, cpm) : 0;
  }

  /* ─────────────── 도감 상세 — CP → 개체값 역산 ───────────────
     같은 CP가 나오는 (공/방/체) 조합을 전부 찾는다.
     레이드·필드리서치·알은 바닥 10/10/10, 야생은 0/0/0이란다. */
  var DEX_IV_PRESETS = [
    { key: 'research', label: '필드리서치', sub: 'Lv.15', lv: 15, floor: 10 },
    { key: 'raid', label: '레이드 · 알', sub: 'Lv.20', lv: 20, floor: 10 },
    { key: 'boost', label: '날씨 부스트', sub: 'Lv.25', lv: 25, floor: 10 },
    { key: 'wild', label: '야생', sub: 'Lv.1~35', lv: 0, floor: 0 }
  ];
  var DEX_IV_SHOW = 12;
  var DEX_IV_MORE = 30;
  var dexIV = { preset: 'raid', lv: 20, floor: 10, cp: '', more: 0 };

  function dexIVWild() { return dexIV.preset === 'wild'; }

  function dexIVLevels() {
    if (dexIVWild()) {
      return CPM_LEVELS.filter(function (lv) { return lv >= 1 && lv <= 35; });
    }
    return CPM_TABLE[dexIV.lv] ? [dexIV.lv] : [];
  }

  function dexIVFloorText(f) { return f ? f + '/' + f + '/' + f : '제한 없음'; }

  function dexIVScopeText() {
    return dexIVWild() ? '야생 Lv.1~35 전체' : levelLabel(dexIV.lv) + ' 고정';
  }

  /* CP가 같은 (공/방/체) 조합 전부 — CP는 각 IV에 대해 단조 증가라
     레벨별 CP 범위 밖이면 그 레벨은 통째로 건너뛴다. */
  function dexIVSolve(p, cp, levels, floor) {
    var hits = [], loAll = Infinity, hiAll = 0;
    for (var li = 0; li < levels.length; li++) {
      var lv = levels[li], cpm = CPM_TABLE[lv];
      if (!cpm) continue;
      var lo = cpAt(p, floor, floor, floor, cpm), hi = cpAt(p, 15, 15, 15, cpm);
      if (lo < loAll) loAll = lo;
      if (hi > hiAll) hiAll = hi;
      if (cp < lo || cp > hi) continue;
      for (var a = floor; a <= 15; a++) {
        for (var d = floor; d <= 15; d++) {
          for (var s = floor; s <= 15; s++) {
            if (cpAt(p, a, d, s, cpm) !== cp) continue;
            hits.push({
              a: a, d: d, s: s, lv: lv,
              pct: Math.round((a + d + s) / 45 * 100),
              perfect: a === 15 && d === 15 && s === 15
            });
          }
        }
      }
    }
    hits.sort(function (x, y) { return y.pct - x.pct || x.lv - y.lv || y.a - x.a; });
    var minPct = 101, maxPct = -1;
    for (var h = 0; h < hits.length; h++) {
      if (hits[h].pct < minPct) minPct = hits[h].pct;
      if (hits[h].pct > maxPct) maxPct = hits[h].pct;
    }
    return { hits: hits, minPct: minPct, maxPct: maxPct, lo: loAll, hi: hiAll };
  }

  function dexIVOutHTML(p) {
    if (!p) return '';
    var cp = parseInt(String(dexIV.cp).replace(/[^\d]/g, ''), 10);
    if (!cp) {
      return '<p class="ivx-empty">잡은 포켓몬의 CP를 넣으면 <b>같은 CP가 나오는 개체값 조합</b>을 전부 찾아 준단다.</p>';
    }
    if (cp < 10) {
      return '<p class="ivx-miss"><b>CP는 10부터란다.</b><span>포켓몬고 최소 CP가 10이라, 그보다 작은 숫자는 나오지 않아.</span></p>';
    }
    var res = dexIVSolve(p, cp, dexIVLevels(), dexIV.floor);
    if (!res.hits.length) {
      var range = res.hi ? num(res.lo) + '~' + num(res.hi) : '-';
      return '<div class="ivx-miss">' +
        '<b>CP ' + num(cp) + ' — ' + dexIVScopeText() + '에서는 나오지 않는단다.</b>' +
        '<span>이 조건에서 ' + p.n + josa(p.n, '은', '는') + ' CP ' + range + ' 사이로만 나온단다. 레벨이나 바닥 IV를 바꿔 보렴.</span>' +
      '</div>';
    }
    var n = res.hits.length;
    var pctText = res.minPct === res.maxPct ? res.minPct + '%' : res.minPct + '%~' + res.maxPct + '%';
    var perfect = null;
    for (var i = 0; i < n; i++) { if (res.hits[i].perfect) { perfect = res.hits[i]; break; } }
    var head = '';
    if (perfect && n === 1) {
      head = '<p class="ivx-one">이 CP는 <b>15/15/15 · 100%</b> 하나뿐이란다. 완벽 개체야!</p>';
    } else if (perfect) {
      head = '<p class="ivx-one">이 CP에 <b>100% 완벽 개체(15/15/15)</b>가 들어 있단다.</p>';
    }
    var rows = res.hits.slice(0, DEX_IV_SHOW + dexIV.more);
    var rest = n - rows.length;
    return '<div class="ivx-sum">' +
        '<div class="ivx-sum-top">' +
          '<span class="ivx-count">가능한 개체 <b>' + num(n) + '</b>가지</span>' +
          '<span class="ivx-range">IV ' + pctText + '</span>' +
        '</div>' +
        '<p class="ivx-meta">' + dexIVScopeText() + (dexIV.floor ? ' · 바닥 ' + dexIVFloorText(dexIV.floor) + ' 기준' : ' · 바닥 IV 제한 없음') + '</p>' +
        head +
      '</div>' +
      '<ul class="ivx-rows">' + rows.map(function (h) {
        return '<li class="ivx-row' + (h.perfect ? ' is-perfect' : '') + '">' +
          '<b class="ivx-iv">' + h.a + ' / ' + h.d + ' / ' + h.s + '</b>' +
          '<span class="ivx-pct">' + h.pct + '%</span>' +
          '<span class="ivx-lv">' + levelLabel(h.lv) + '</span>' +
        '</li>';
      }).join('') + '</ul>' +
      (rest > 0 ? '<button class="ivx-more" id="dex-iv-more" type="button">더 보기 · ' + num(rest) + '가지 남음</button>' : '') +
      '<p class="ivx-foot">IV %는 (공격+방어+체력)/45 기준이란다. 같은 CP라도 레벨이 다르면 개체값이 달라진단다.</p>';
  }

  function dexIVPanelHTML() {
    var wild = dexIVWild();
    var presetHTML = DEX_IV_PRESETS.map(function (q) {
      var on = dexIV.preset === q.key;
      return '<button class="ivx-preset" type="button" data-dex-iv-preset="' + q.key + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span>' + q.label + '</span><small>' + q.sub + '</small></button>';
    }).join('');
    var lvHTML = wild
      ? '<select id="dex-iv-lv" disabled><option>Lv.1~35 전체</option></select>'
      : '<select id="dex-iv-lv">' + CPM_LEVELS.map(function (lv) {
          return '<option value="' + lv + '"' + (lv === dexIV.lv ? ' selected' : '') + '>' + levelLabel(lv) + '</option>';
        }).join('') + '</select>';
    var floorHTML = [0, 4, 5, 10].map(function (f) {
      return '<option value="' + f + '"' + (f === dexIV.floor ? ' selected' : '') + '>' +
        (f ? f + '/' + f + '/' + f + ' 이상' : '제한 없음') + '</option>';
    }).join('');
    return '<div class="ivx-presets">' + presetHTML + '</div>' +
      '<div class="ivx-controls">' +
        '<label class="ivx-field"><span>레벨</span>' + lvHTML + '</label>' +
        '<label class="ivx-field"><span>바닥 IV</span><select id="dex-iv-floor">' + floorHTML + '</select></label>' +
      '</div>' +
      '<label class="ivx-cpfield"><span>잡은 포켓몬 CP</span>' +
        '<input id="dex-iv-cp" type="number" inputmode="numeric" min="10" max="99999" step="1" placeholder="예: 2387" value="' +
          escHTML(String(dexIV.cp).replace(/[^\d]/g, '')) + '">' +
      '</label>' +
      '<div id="dex-iv-out">' + dexIVOutHTML(dexSheet.list[dexSheet.idx]) + '</div>';
  }

  function dexIVPaintPanel() {
    var box = $('#dex-iv-panel');
    if (box) box.innerHTML = dexIVPanelHTML();
  }

  function dexIVPaintOut() {
    var box = $('#dex-iv-out');
    if (box) box.innerHTML = dexIVOutHTML(dexSheet.list[dexSheet.idx]);
  }

  function dexIVSetPreset(key) {
    for (var i = 0; i < DEX_IV_PRESETS.length; i++) {
      var q = DEX_IV_PRESETS[i];
      if (q.key !== key) continue;
      dexIV.preset = q.key;
      dexIV.floor = q.floor;
      if (q.lv) dexIV.lv = q.lv;
      dexIV.more = 0;
      dexIVPaintPanel();
      return;
    }
  }

  /* 한글 초성 추출 — 초성 검색(ㄹㅈㅁ)용 */
  var CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  function chosung(str) {
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code >= 0xAC00 && code <= 0xD7A3) out += CHO[Math.floor((code - 0xAC00) / 588)];
      else out += str.charAt(i);
    }
    return out;
  }

  var dexState = { q: '', type: 'all', shinyOnly: false, ownOnly: false, shown: 0, list: [], ready: false };
  var DEX_CHUNK = 60;

  function dexPrep() {
    if (dexState.ready) return;
    var strip = function (s) { return String(s || '').toLowerCase().replace(/[\s()（）·.\-]/g, ''); };
    DEX.forEach(function (p) {
      p._k = chosung(p.n);
      p._e = strip(p.e);
      /* 괄호·공백을 지운 이름 — '알로라나인테일'·'루가루암황혼' 처럼 붙여 써도 찾는다 */
      p._b = strip(String(p.n).replace(/\([^)]*\)/g, ''));
      p._f = strip(p.dl || p.fm || '');
      p._n = strip(p.n + (p.dl ? ' ' + p.dl : ''));
      DEX_BY_NAME = DEX_BY_NAME || {};
      if (!DEX_BY_NAME[p.n]) DEX_BY_NAME[p.n] = p.id;
    });
    dexState.ready = true;
  }

  /* 검색어 → 매칭 점수 (낮을수록 위에 보여 준다)
     0 도감번호 정확 · 1 도감번호 앞자리 · 2 이름 정확 · 3 이름 앞부분 · 4 영문 정확
     5 영문 앞부분 · 6 이름 가운데 · 7 영문 가운데 · 8 초성 · -1 불일치
     도감번호는 25 · 025 · #25 · 0025 · No.25 처럼 써도 같은 번호로 본다. */
  function dexQueryScore(p, raw) {
    var q = String(raw || '').trim().toLowerCase();
    if (!q) return 0;
    var qc = q.replace(/[\s()（）·.\-]/g, '');
    var numq = qc.replace(/^no\.?/, '').replace(/^#/, '');
    if (/^\d+$/.test(numq)) {
      var n = parseInt(numq, 10);
      /* 폼은 기본 종 번호로도 찾힌다 — '38' 이면 나인테일과 알로라 나인테일이 같이 */
      if (p.id === n || p.b === n) return 0;
      var idStr = String(p.id);
      var baseStr = p.b ? String(p.b) : '';
      if (idStr.indexOf(numq) === 0 || baseStr.indexOf(numq) === 0) return 1;
      return -1;
    }
    var name = p._n || p.n;
    if (name === qc) return 2;
    if (name.indexOf(qc) === 0) return 3;
    if (p._e === qc) return 4;
    if (p._e.indexOf(qc) === 0) return 5;
    if (name.indexOf(qc) > 0) return 6;
    if (p._e.indexOf(qc) > 0) return 7;
    /* 폼 이름을 앞에 둔 검색 — '알로라나인테일' · 폼 이름만 '알로라' */
    if (p._f && p._b !== qc && qc.indexOf(p._f) >= 0 && qc.indexOf(p._b) >= 0) return 5;
    if (p._f && p._f.indexOf(qc) === 0) return 6;
    if (/^[ㄱ-ㅎ]+$/.test(qc) && (p._k.indexOf(qc) === 0 || (p._f && chosung(p._f).indexOf(qc) === 0))) return 8;
    return -1;
  }

  function dexMatch(p, raw) { return dexQueryScore(p, raw) >= 0; }

  /* 검색어로 바로 찾기 — 정확한 번호·이름이 항상 맨 앞에 온다 */
  function dexSearch(raw, limit) {
    var q = String(raw || '').trim();
    if (!q) return [];
    dexPrep();
    var hits = [];
    for (var i = 0; i < DEX.length; i++) {
      var s = dexQueryScore(DEX[i], q);
      if (s >= 0) hits.push({ p: DEX[i], s: s, i: i });
    }
    hits.sort(function (a, b) { return a.s - b.s || a.i - b.i; });
    return hits.slice(0, limit || 8).map(function (h) { return h.p; });
  }

  function dexFiltered() {
    var q = dexState.q;
    var rows = [];
    DEX.forEach(function (p, i) {
      if (dexState.type !== 'all' && p.t.indexOf(dexState.type) < 0) return;
      if (dexState.shinyOnly && !p.sh) return;
      if (dexState.ownOnly && !shinyOwned(dexShinyKey(p))) return;
      var s = dexQueryScore(p, q);
      if (s < 0) return;
      rows.push({ p: p, s: s, i: i });
    });
    if (String(q).trim()) rows.sort(function (a, b) { return a.s - b.s || a.i - b.i; });
    return rows.map(function (r) { return r.p; });
  }

  function dexTypeChip(t) {
    return '<span class="type-chip" style="background:' + PGO.typeColor(t) + ';color:' + PGO.typeText(t) + '">' +
      PGO.typeKo(t) + '</span>';
  }

  function dexCardHTML(p) {
    var shiny = dexState.shinyOnly;
    var key = dexShinyKey(p);
    var label = dexLabel(p);
    return '<button class="dex-card' + (shinyOwned(key) ? ' is-own' : '') + (p.b ? ' is-form' : '') + '" type="button" data-dex="' + p.id + '" aria-label="' + label + ' 도감 상세">' +
      '<span class="dex-no">' + dexNoOf(p) + '</span>' +
      (p.sh ? '<span class="dex-shiny" title="이로치 출시">' + uiIco('sparkle') + '</span>' : '') +
      (shinyOwned(key) ? '<span class="dex-own-mark" title="내가 가진 이로치">' + uiIco('medal') + '</span>' : '') +
      '<span class="dex-thumb"><img src="' + dexArt(p.id, shiny) + '" alt="" loading="lazy" width="72" height="72" ' +
        (shiny ? 'data-alt-src="' + dexArt(p.id, false) + '" ' : '') +
        'onerror="__spriteFallback(this)||(this.style.visibility=\'hidden\')"></span>' +
      '<span class="dex-name">' + label + '</span>' +
      '<span class="dex-types">' + p.t.map(dexTypeChip).join('') + '</span>' +
      '<span class="dex-cp">최대 CP ' + num(maxCP(p, CPM50)) + '</span>' +
    '</button>';
  }

  function renderDex() {
    if (!DEX.length) return;
    dexPrep();
    dexState.list = dexFiltered();
    if (!dexState.shown) dexState.shown = DEX_CHUNK;
    var total = dexState.list.length;
    var slice = dexState.list.slice(0, dexState.shown);

    $('#dex-grid').innerHTML = slice.map(dexCardHTML).join('');
    $('#dex-empty').hidden = total > 0;
    $('#dex-empty').textContent = dexState.ownOnly && !total
      ? '아직 체크한 이로치가 없구나. 포켓몬 상세를 열어 «내 이로치로 체크»를 눌러 보렴.'
      : '조건에 맞는 포켓몬이 없구나. 이름·초성·도감번호로 다시 찾아보렴.';
    $('#dex-own-count').textContent = shinyCount();
    $('#dex-own-only').setAttribute('aria-pressed', dexState.ownOnly ? 'true' : 'false');
    $('#dex-own-only').classList.toggle('is-active', dexState.ownOnly);
    $('#dex-count').innerHTML = total
      ? '<b>' + total.toLocaleString('ko-KR') + '</b>마리' +
        (total > slice.length ? ' · ' + slice.length + '마리 보기' : '')
      : '검색 결과 없음';
    $('#dex-more').hidden = total <= slice.length;
    $('#dex-clear').hidden = !dexState.q;
  }

  /* ── 도감 상세 시트 ── */
  var dexSheet = { list: [], idx: 0, shiny: false };

  function moveChips(ids, cls) {
    if (!ids || !ids.length) return '';
    return ids.map(function (i) {
      return '<span class="move-chip ' + cls + '">' + (DEX_MOVES[i] || '?') + '</span>';
    }).join('');
  }

  function eliteChips(ids, cls) {
    if (!ids || !ids.length) return '';
    return ids.map(function (i) {
      return '<span class="move-chip ' + cls + '"><span class="elite">ⓔ</span>' + (DEX_MOVES[i] || '?') + '</span>';
    }).join('');
  }

  function statRow(label, value, color) {
    var pct = Math.max(4, Math.min(100, value / 300 * 100));
    return '<div class="stat-row"><span class="s-label">' + label + '</span>' +
      '<span class="stat-bar"><span style="width:' + pct.toFixed(1) + '%;background:' + color + '"></span></span>' +
      '<span class="s-val">' + value + '</span></div>';
  }

  /* 배율 표기: 0.625 · 0.391 · 1.6 · 2.56 처럼 실제 배율값 그대로 */
  function multText(m) { return String(Math.round(m * 1000) / 1000); }

  /* ── 진화 과정 ──
     data/evolutions.js 의 계열 정보(HUB_EVO_ROOT·PARENT·REQ)로 지금 보는 포켓몬의
     진화 계열을 단계별 카드로 그린다. 카드를 누르면 그 포켓몬 상세로 넘어간다. */
  function evoReqText(r) {
    if (!r) return '';
    var t = [];
    if (r.c) t.push('사탕 ' + r.c);
    if (r.it) t.push(r.it);
    if (r.lu) t.push(r.lu);
    if (r.g === 'F') t.push('암컷');
    else if (r.g === 'M') t.push('수컷');
    if (r.bd) t.push('파트너 ' + r.bd + 'km');
    if (r.d) t.push('낮');
    if (r.n) t.push('밤');
    if (r.u) t.push('거꾸로');
    if (r.t) t.push('교환하면 사탕 0');
    if (r.ev) t.push('이벤트 한정');
    return t.join(' · ');
  }

  /* 폼마다 진화 갈래가 갈리는 종의 갈래 폼 — data/pokedex-forms.js 의 HUB_DEX_FORM_EVO
     (루가루암 한밤중·황혼)에 조건이 따로 적힌 폼만 갈래로 센다. 알로라 페르시온처럼
     기본 종과 진화 조건이 같은 폼은 갈래가 아니라 모습 칩에서만 보여 준다. */
  function formBranchIds(sid, kind) {
    var formReq = window.HUB_DEX_FORM_EVO || {};
    var out = [];
    (DEX_FORMS_BY_BASE[sid] || []).forEach(function (f) {
      if (!formReq[f.id]) return;
      if (kind && f.k !== kind) return;
      out.push(f.id);
    });
    return out;
  }

  /* 갈래 폼에 붙는 조건 — 루가루암 (황혼)은 '황혼 암멍이에서만' 진화한다.
     앞 단계 카드에 같은 폼이 함께 있을 때는 붙이지 않는다. */
  function formBranchNote(p, prevIds) {
    if (!p || !p.b || !p.k) return '';
    var par = (window.HUB_EVO_PARENT || {})[p.b];
    if (!par || !DEX_FORM_INDEX[par + '|' + p.k]) return '';
    var same = (prevIds || []).some(function (q) {
      var pp = dexById(q);
      return pp && pp.b === par && pp.k === p.k;
    });
    if (same) return '';
    var base = dexById(par);
    return base ? p.fm + ' ' + base.n + ' 전용' : '';
  }

  /* 계열을 단계별 배열로: [[첫 단계], [2단계...], [3단계...]] / 진화가 없으면 null
     · 계열 첫 단계(파이리처럼 앞 진화가 없는 종)도 계열을 보여 준다
     · 폼이면 같은 폼 종류로 계열을 잇는다 (암멍이 (황혼) → 루가루암 (황혼))
     · 기본 종에서 보면 진화 갈래가 갈리는 폼(루가루암 한낮·한밤중·황혼)을 같은 단계에 늘어놓는다 */
  function evoLevels(id) {
    /* 폼이 갈리는 계열 — data/pokedex-forms.js 의 HUB_DEX_FORM_CHAIN 이 있으면 그것을 그린다.
       도감번호 계열은 같은 번호를 쓰는 지역 폼끼리 진화체가 섞여서(가라르 나옹 → 관동 페르시온)
       폼 단위로 적어 둔 계열을 먼저 본다. 진화로 얻을 수 없는 폼(HUB_DEX_FORM_NOTE)은
       도감번호 계열을 따라가지 않는다. */
    if ((window.HUB_DEX_FORM_NOTE || {})[String(id)]) return null;
    var formChain = (window.HUB_DEX_FORM_CHAIN || {})[String(id)];
    if (formChain) return formChain.length > 1 ? formChain : null;
    var rootMap = window.HUB_EVO_ROOT || {};
    var parentMap = window.HUB_EVO_PARENT || {};
    var mon = dexById(Number(id));
    var sid = (mon && mon.b) ? mon.b : Number(id);
    var root = rootMap[sid];
    if (root === undefined || root === null) {
      /* 계열의 첫 단계인지는 '다른 종의 뿌리로 적혀 있는지'로 본다 */
      var isRoot = Object.keys(rootMap).some(function (k) { return Number(rootMap[k]) === sid; });
      if (!isRoot) return null;
      root = sid;
    }
    var kids = {}, levels = [], cur = [root], seen = {};
    Object.keys(parentMap).forEach(function (k) {
      var par = parentMap[k];
      (kids[par] = kids[par] || []).push(Number(k));
    });
    while (cur.length && levels.length < 12) {
      levels.push(cur);
      var next = [];
      cur.forEach(function (x) {
        seen[x] = 1;
        (kids[x] || []).forEach(function (c) { if (!seen[c] && next.indexOf(c) < 0) next.push(c); });
      });
      cur = next;
    }
    if (mon) {
      var kind = mon.b ? mon.k : null;   /* 폼에서 보면 그 폼 종류로만 잇는다 */
      levels = levels.map(function (ids, li) {
        var out = [];
        ids.forEach(function (x) {
          var y = x;
          if (x === sid) y = mon.id;
          else if (kind && DEX_FORM_INDEX[x + '|' + kind]) y = DEX_FORM_INDEX[x + '|' + kind];
          if (out.indexOf(y) < 0) out.push(y);
          if (li > 0) {
            formBranchIds(x, kind).forEach(function (fid) { if (out.indexOf(fid) < 0) out.push(fid); });
          }
        });
        return out;
      });
    }
    return levels.length > 1 ? levels : null;
  }

  /* ── 같은 종의 다른 모습 ──
     폼이 있는 종(나인테일·루가루암·기라티나)은 상세 위에 폼 칩을 늘어놓아
     기본 종 ↔ 지역 폼 ↔ 특수 폼을 바로 오갈 수 있게 한다. */
  function formSwitchHTML(p) {
    var baseId = p.b || p.id;
    var list = DEX_FORMS_BY_BASE[baseId];
    if (!list || !list.length) return '';
    var first = dexById(baseId);
    if (!first) return '';
    var chips = [first].concat(list).map(function (f) {
      if (!f) return '';
      var on = f.id === p.id;
      return '<button class="chip dex-form-chip' + (on ? ' is-active' : '') + '" type="button" data-evo-id="' + f.id + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + dexLabel(f) + '</button>';
    }).join('');
    return '<h4 class="dex-h">모습 <span class="dex-h-sub">폼마다 종족값·타입·기술이 다르단다</span></h4>' +
      '<div class="chip-row dex-form-row" role="group" aria-label="같은 종의 다른 모습">' + chips + '</div>';
  }

  function evoSectionHTML(id) {
    var levels = evoLevels(id);
    if (!levels) {
      /* 진화로 얻을 수 없는 지역 폼(알로라 라이츄·히스이 블래범)은 이유를 적어 준다 */
      var why = (window.HUB_DEX_FORM_NOTE || {})[String(id)] || '진화하지 않는 포켓몬이란다.';
      return '<h4 class="dex-h">진화 과정</h4><p class="dex-none">' + why + '</p>';
    }
    var reqMap = window.HUB_EVO_REQ || {};
    var formReq = window.HUB_DEX_FORM_EVO || {};
    var CARD = 92, GAP = 7, ARROW = 18;
    /* 카드를 가로로 늘어놓았을 때 시트 폭을 넘으면 단계를 위→아래로 쌓는다 */
    var bodyEl = document.getElementById('dex-sheet-body');
    var avail = (bodyEl && bodyEl.clientWidth ? bodyEl.clientWidth : Math.min(window.innerWidth || 390, 640)) - 34;
    var total = ARROW * (levels.length - 1);
    levels.forEach(function (ids) {
      var rows = ids.length > 4 ? 2 : 1;   /* 3갈래(루가루암 한낮·한밤중·황혼)까지는 한 줄로 */
      var cols = Math.ceil(ids.length / rows);
      total += cols * CARD + (cols - 1) * GAP;
    });
    var wrap = total > avail;
    var stages = levels.map(function (ids, li) {
      var rows = wrap ? 1 : (ids.length > 4 ? 2 : 1);
      var cards = ids.map(function (pid) {
        var p = dexById(pid);
        if (!p) return '';
        var cur = pid === id;
        /* 폼은 진화 조건을 폼 표 → 기본 종 순서로 찾는다 (루가루암 황혼 = 사탕 50, 시간 조건 없음) */
        var req = evoReqText(formReq[pid] || reqMap[pid] || (p.b ? reqMap[p.b] : null)) || '기본 단계';
        var note = li > 0 ? formBranchNote(p, levels[li - 1]) : '';
        if (note) req += ' · ' + note;
        return '<button class="evo-card' + (cur ? ' is-current' : '') + '" type="button" data-evo-id="' + pid + '"' +
            (cur ? ' aria-current="true"' : '') + ' aria-label="' + dexLabel(p) + ' 상세로 보기">' +
            '<span class="evo-thumb"><img src="' + dexArt(pid) + '" alt="" loading="lazy" ' +
              'onerror="__spriteFallback(this)||(this.parentNode.style.visibility=\'hidden\')"></span>' +
            '<span class="evo-name">' + dexLabel(p) + '</span>' +
            '<span class="evo-req">' + req + '</span>' +
          '</button>';
      }).join('');
      return (li ? '<span class="evo-arrow" aria-hidden="true">→</span>' : '') +
        '<div class="evo-stage" style="--evo-rows:' + rows + '">' + cards + '</div>';
    }).join('');
    return '<h4 class="dex-h">진화 과정 <span class="dex-h-sub">카드를 누르면 그 포켓몬으로</span></h4>' +
      '<div class="dex-evo' + (wrap ? ' is-wrap' : '') + '">' + stages + '</div>';
  }

  /* ─────────────── 도감 상세 · 오박사의 한마디 ───────────────
     두 계층으로 만든다.
       1) data/dex-notes.js 에 사람이 쓴 코멘트 — 획득법·진화·관련 공략 링크까지 붙는다.
       2) 나머지는 배틀리그 티어·레이드(PvE) 티어·레이드 카운터·종족값·진화 단계로 한 줄을 만든다.
     그래서 도감 1,124종 어느 것을 열어도 빈칸이 없다. */
  var DEX_NOTE_IX = null;
  var LEAGUE_KO = { '1500': '슈퍼리그', '2500': '하이퍼리그', '10000': '마스터리그' };

  /* '그림자 나인테일' · '메가리자몽 X' · '원시그란돈' → 도감 이름 '나인테일' · '리자몽' · '그란돈' */
  function dexNoteKey(name) {
    var s = String(name || '').replace(/\s+/g, ' ').trim();
    var m = s.match(/^(그림자|메가|원시)\s*(.+)$/);
    if (m) s = m[2].replace(/\s+[XY]$/, '');
    return s.trim();
  }

  /* 티어·카운터 데이터를 도감 이름 기준으로 한 번만 훑어 둔다 */
  function dexNoteIndex() {
    if (DEX_NOTE_IX) return DEX_NOTE_IX;
    var ix = { pvp: {}, pve: {}, raid: {} };
    Object.keys(PVP_TIER || {}).forEach(function (lg) {
      (PVP_TIER[lg] || []).forEach(function (e) {
        var k = dexNoteKey(e.n), cur = ix.pvp[k];
        if (!cur || e.r < cur.r) ix.pvp[k] = { r: e.r, lg: lg, role: e.role || '' };
      });
    });
    Object.keys(PVE_TIER || {}).forEach(function (tp) {
      (PVE_TIER[tp] || []).forEach(function (e) {
        if (!e.dex) return;
        var cur = ix.pve[e.dex];
        if (!cur || e.r < cur.r) ix.pve[e.dex] = { r: e.r, type: tp };
      });
    });
    /* 레이드 카운터는 지금·곧 열리는 보스를 먼저 본다 (끝난 보스만 있으면 그것도 쓴다) */
    Object.keys(RAID_TOP || {}).forEach(function (bid) {
      var b = null;
      for (var i = 0; i < BOSSES.length; i++) { if (BOSSES[i].id === bid) { b = BOSSES[i]; break; } }
      if (!b) return;
      var ph = bossPhase(b);
      var live = (ph === 'now' || ph === 'rot' || ph === 'soon') ? 0 : 1;
      (RAID_TOP[bid] || []).forEach(function (e, idx) {
        var k = dexNoteKey(e.n), cur = ix.raid[k], rank = idx + 1;
        var best = { rank: rank, boss: b.kr, live: live };
        if (!cur || best.live < cur.live || (best.live === cur.live && rank < cur.rank)) ix.raid[k] = best;
      });
    });
    DEX_NOTE_IX = ix;
    return ix;
  }

  function dexAutoNote(p) {
    var ix = dexNoteIndex();
    var key = dexNoteKey(p.n);
    var pv = ix.pvp[key], pve = ix.pve[p.id], rd = ix.raid[key];
    var v = p.id % 3;

    if (pv && pv.r <= 5) {
      var lg = LEAGUE_KO[pv.lg] || '배틀리그';
      return {
        tag: '배틀리그',
        text: lg + ' ' + pv.r + '위' + (pv.role ? ' ' + pv.role : '') + ' 자리란다. 이 리그는 CP 상한이 있어서 공격이 낮은 개체가 오히려 유리하니, 개체값이 낮다고 바로 버리지 말고 순위 계산을 한 번 돌려 보렴.'
      };
    }
    if (rd && rd.rank <= 3) {
      return {
        tag: '레이드',
        text: (rd.live === 0 ? rd.boss + ' 레이드' : '레이드') + '에서 ' + rd.rank + '번째로 뽑히는 딜러란다. 약점 파티 여섯 자리에 넣어 두면 클리어가 눈에 띄게 빨라진단다.'
      };
    }
    if (pve && pve.r <= 3) {
      var tk = PGO.typeKo(pve.type);
      return {
        tag: '레이드',
        text: tk + ' 타입 레이드 딜러 ' + pve.r + '위란다. ' + tk + '가 약점인 보스를 만나면 1픽으로 넣으렴.'
      };
    }
    if (pv && pv.r <= 20) {
      return {
        tag: '배틀리그',
        text: (LEAGUE_KO[pv.lg] || '배틀리그') + ' ' + pv.r + '위에 드는 ' + (pv.role || '픽') + '란다. 1픽은 아니어도 여섯 자리 중 하나를 든든하게 채우는 카드란다.'
      };
    }
    if (pve && pve.r <= 10) {
      var t2 = PGO.typeKo(pve.type);
      return {
        tag: '레이드',
        text: t2 + ' 레이드 딜러 ' + pve.r + '위에 들어가는 화력이란다. ' + t2 + ' 1픽이 없을 때 두 번째 카드로 세우렴.'
      };
    }
    if (rd) {
      return {
        tag: '레이드',
        text: rd.boss + ' 레이드 카운터 상위 6마리에 드는 녀석이란다. 보스가 바뀌면 다시 확인하되, 약점 타입이 맞으면 한 자리는 남겨 둘 만하단다.'
      };
    }
    if (p.ev) {
      var parent = (window.HUB_EVO_PARENT || {})[String(p.id)];
      if (parent) {
        return {
          tag: '진화',
          text: (v === 0 ? '진화 사탕 ' + p.ev + '개가 더 필요한 중간 단계란다. ' : '') +
            '공격 ' + p.a + '·방어 ' + p.d + '로 아직은 어중간하니, 최종 진화까지 사탕을 모아 한 번에 올리렴.'
        };
      }
      var evt = [
        '사탕 ' + p.ev + '개면 다음 단계로 간단다. 공격 ' + p.a + '에 방어 ' + p.d + '라 지금은 약하지만, 끝까지 올리면 레이드나 배틀리그에서 쓸 자리가 생긴단다.',
        '진화 사탕 ' + p.ev + '개가 필요한 단계란다. 진화 전에도 도감 등록은 되니, 개체값 좋은 녀석부터 천천히 올리고 사탕은 파인열매로 모으렴.',
        '아직 진화 전이라 공격 ' + p.a + '·방어 ' + p.d + '로는 싸움이 어렵단다. 사탕 ' + p.ev + '개를 모아 다음 단계로 넘기면 값어치가 달라진단다.'
      ];
      return { tag: '진화', text: evt[v] + (p.ev >= 100 ? ' 이 종은 진화 사탕이 ' + p.ev + '개라 마음이 급해진단다.' : '') };
    }
    if (p.d + p.s >= 400) {
      var tank = [
        '방어 ' + p.d + '·체력 ' + p.s + '라 맞으면서 버티는 힘이 좋단다. 배틀리그 뒤쪽 자리나 체육관 방어에서 쓸 만하단다.',
        '공격은 ' + p.a + '로 낮은 대신 방어 ' + p.d + '·체력 ' + p.s + '란다. 때리는 쪽보다 버티는 쪽에 어울리는 종이란다.'
      ];
      return { tag: '육성', text: tank[v % 2] };
    }
    if (p.a >= 200) {
      return {
        tag: '레이드',
        text: '공격 ' + p.a + '이라 화력은 있는 편이란다. 다만 방어 ' + p.d + '라 오래 서 있지는 못하니 딜러 자리에만 넣으렴.'
      };
    }
    var tails = [
      '도감을 채우는 수집용이란다. 레이드와 배틀리그 1군은 아니라서, 사탕과 모래는 다른 녀석에게 먼저 쓰렴.',
      '성능보다 도감 번호를 채우는 쪽이란다. 파트너로 데리고 다니면 사탕이 ' + (p.bd || 3) + 'km마다 모인단다.',
      '야생에서 흔히 만나는 수집용이란다. 한 마리 잡아 도감을 채우고, 이로치는 색이 다를 때만 챙기렴.'
    ];
    return { tag: '수집', text: tails[v] };
  }

  function dexNoteHTML(p) {
    var cur = DEX_NOTES[String(p.id)];
    var note = (cur && cur.text) ? { tag: cur.tag || '한마디', text: cur.text, links: cur.links || [] } : dexAutoNote(p);
    if (!note) return '';
    var links = (note.links || []).map(function (l) {
      return '<a class="dex-note-link" href="' + l.h + '">' + uiIco('book') + l.t + '<span aria-hidden="true">→</span></a>';
    }).join('');
    return '<section class="dex-note" aria-label="오박사의 한마디">' +
      '<p class="dn-head">' + uiIco('ball') + '<span class="dn-title">오박사의 한마디</span>' +
        '<span class="dn-tag">' + note.tag + '</span></p>' +
      '<p class="dn-text">' + note.text + '</p>' +
      (links ? '<div class="dn-links">' + links + '</div>' : '') +
    '</section>';
  }

  function renderDexSheet() {
    var p = dexSheet.list[dexSheet.idx];
    if (!p) return;
    $('#dex-sheet-no').textContent = dexNoOf(p);
    $('#dex-sheet-name').textContent = dexLabel(p);
    $('#dex-sheet-en').textContent = p.e;

    var weak = PGO.weaknesses(p.t);
    var resist = PGO.defenseTable(p.t).filter(function (r) { return r.mult < 0.99; });

    var weakHTML = weak.length ? weak.map(function (w) {
      return '<span class="weak-chip' + (w.mult > 2.5 ? ' is-double' : '') + '">' +
        '<span class="type-chip" style="background:' + w.color + ';color:' + PGO.typeText(w.type) + '">' + w.ko + '</span>' +
        '<b>×' + multText(w.mult) + '</b></span>';
    }).join('') : '<p class="dex-none">약점이 없단다.</p>';

    var resistHTML = resist.length ? resist.map(function (w) {
      /* 면역은 라벨로, 그 밖의 반감은 배율로 보여 준다.
         면역과 약점이 겹쳐 0.625배가 된 조합(예: 전기/비행의 땅)은 반감과 같은 배율이라 ×0.625로 적는다 */
      var val = w.none && w.mult <= 0.4 ? '무효' : '×' + multText(w.mult);
      return '<span class="weak-chip">' +
        '<span class="type-chip" style="background:' + w.color + ';color:' + PGO.typeText(w.type) + '">' + w.ko + '</span>' +
        '<b>' + val + '</b></span>';
    }).join('') : '<p class="dex-none">반감 타입이 없단다.</p>';

    $('#dex-sheet-body').innerHTML =
      '<div class="dex-hero">' +
        '<div class="dex-art">' +
          '<div class="dex-art-box"><img id="dex-art-img" src="' + dexArt(p.id, dexSheet.shiny) + '" alt="' + p.n + '"></div>' +
          '<button class="dex-shiny-btn" id="dex-shiny-toggle" type="button" aria-pressed="' + (dexSheet.shiny ? 'true' : 'false') + '">' +
            (dexSheet.shiny ? uiIco('sparkle') + ' 이로치 보는 중' : uiIco('sparkle') + ' 이로치 보기') + '</button>' +
        '</div>' +
        '<div class="dex-facts">' +
          '<div class="type-row">' + p.t.map(dexTypeChip).join('') + '</div>' +
          '<div class="stat-bars">' +
            statRow('공격', p.a, '#EF4444') + statRow('방어', p.d, '#2563EB') + statRow('체력', p.s, '#10B981') +
          '</div>' +
        '</div>' +
      '</div>' +
      dexNoteHTML(p) +
      formSwitchHTML(p) +
      gradSectionHTML(p) +
      '<h4 class="dex-h">100% 개체값 CP <span class="dex-h-sub">15/15/15 · 이 숫자면 완벽 개체</span></h4>' +
      '<div class="dex-cp-row">' +
        PERFECT_LEVELS.map(function (r) {
          return '<div class="cp-card' + (r.lv === 50 ? ' is-max' : '') + '">' +
            '<span class="cp-label">' + r.label + ' · ' + r.tag + '</span>' +
            '<strong>' + num(perfectCP(p, r.lv)) + '</strong></div>';
        }).join('') +
      '</div>' +
      '<p class="dex-cp-note">사탕XL 없이 Lv.40에서 멈추면 <b>' + num(maxCP(p, CPM40)) + '</b>이란다.</p>' +
      '<h4 class="dex-h">CP → 개체값 역산 <span class="dex-h-sub">이 CP가 몇 %인지 바로</span></h4>' +
      '<div class="dex-iv" id="dex-iv-panel">' + dexIVPanelHTML() + '</div>' +
      '<div class="dex-mine">' +
        '<button class="dex-own-btn' + (shinyOwned(dexShinyKey(p)) ? ' is-on' : '') + '" id="dex-own-toggle" type="button" aria-pressed="' +
          (shinyOwned(dexShinyKey(p)) ? 'true' : 'false') + '">' +
          (shinyOwned(dexShinyKey(p)) ? uiIco('medal') + ' 내 이로치로 체크됨' : uiIco('medal') + ' 내 이로치로 체크') +
        '</button>' +
        '<span class="dex-mine-hint">도감 탭 «내 이로치»에서 모아볼 수 있단다 · 이 브라우저에만 저장</span>' +
      '</div>' +
      '<div class="dex-actions">' +
        '<button class="dex-action" type="button" data-dex-action="iv">' + uiIco('chart') + ' 배틀리그 IV 순위 계산</button>' +
        '<button class="dex-action" type="button" data-dex-action="powerup">' + uiIco('stardust') + ' 육성 모래 계산</button>' +
      '</div>' +
      '<div class="dex-mini">' +
        '<div class="dex-mini-item"><span>파트너 사탕 거리</span><strong>' + (p.bd ? p.bd + ' km' : '-') + '</strong></div>' +
        '<div class="dex-mini-item"><span>진화 사탕</span><strong>' + (p.ev ? p.ev + '개' : '진화 없음') + '</strong></div>' +
        '<div class="dex-mini-item"><span>이로치</span><strong>' + (p.sh ? '출시 ' + uiIco('sparkle') : '정보 없음') + '</strong></div>' +
      '</div>' +
      evoSectionHTML(p.id) +
      '<h4 class="dex-h">노말 기술</h4>' +
      '<div class="dex-moves">' + (moveChips(p.f, 'is-fast') || '<p class="dex-none">정보 없음</p>') +
        eliteChips(p.ef, 'is-fast') + '</div>' +
      '<h4 class="dex-h">스페셜 기술 <span class="dex-h-sub">ⓔ = 엘리트 기술</span></h4>' +
      '<div class="dex-moves">' + (moveChips(p.c, 'is-charged') || '<p class="dex-none">정보 없음</p>') +
        eliteChips(p.ec, 'is-charged') + '</div>' +
      '<h4 class="dex-h">약점 <span class="dex-h-sub">받는 데미지 배율</span></h4>' +
      '<div class="weak-row">' + weakHTML + '</div>' +
      '<h4 class="dex-h">반감 · 무효</h4>' +
      '<div class="weak-row">' + resistHTML + '</div>';

    var img = $('#dex-art-img');
    if (img) img.addEventListener('error', function () {
      if (spriteFallback(img)) return;
      if (dexSheet.shiny) {
        dexSheet.shiny = false;
        img.removeAttribute('data-alt-src');
        img.setAttribute('data-fallback-tried', '0');
        img.src = dexArt(p.id, false);
        var btn = $('#dex-shiny-toggle');
        if (btn) { btn.setAttribute('aria-pressed', 'false'); btn.textContent = '이로치 이미지 없음'; }
      }
    });
  }

  function openDex(id, opts) {
    opts = opts || {};
    dexPrep();
    var list = dexState.list.length ? dexState.list : DEX;
    var idx = -1;
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { idx = i; break; } }
    if (idx < 0) {
      list = DEX;
      for (var j = 0; j < list.length; j++) { if (list[j].id === id) { idx = j; break; } }
    }
    if (idx < 0) return;
    var wasOpen = !$('#dex-backdrop').hidden;
    dexSheet.list = list;
    dexSheet.idx = idx;
    dexSheet.shiny = false;
    dexIV.cp = '';
    dexIV.more = 0;
    track('pokedex_view', { pokemon_no: id, pokemon_name: list[idx].n });
    renderDexSheet();
    $('#dex-backdrop').hidden = false;
    document.body.style.overflow = 'hidden';
    var body = $('#dex-sheet-body');
    if (body) body.scrollTop = 0;
    if (!wasOpen) {
      if (opts.restore) dexHist.pushed = true;   /* 앞으로가기로 되돌아온 경우 */
      else dexPushHistory(id);
      $('#dex-close').focus();
    } else {
      dexSyncState(id);                          /* 앞/뒤·진화 카드 이동 */
    }
  }

  /* 도감 시트 히스토리
     열 때 pushState({dexModal:id}) — 브라우저 뒤로가기가 페이지를 벗어나지 않고
     시트만 닫힌다. 앞/뒤 포켓몬 이동과 진화 카드 이동은 replaceState 로 기록을 갈아끼운다. */
  var dexHist = { pushed: false };

  function dexPushHistory(id) {
    dexHist.pushed = false;
    if (!history.pushState) return;
    try {
      history.pushState({ dexModal: id }, '', location.href);
      dexHist.pushed = true;
    } catch (e) { /* 파일 주소·보안 설정으로 막히면 기록 없이 동작 */ }
  }

  function dexSyncState(id) {
    if (!dexHist.pushed || !history.replaceState) return;
    try { history.replaceState({ dexModal: id }, '', location.href); } catch (e) {}
  }

  /* 검색·딥링크가 남긴 일회성 쿼리(?dex= · ?anchor=)를 주소창에서 걷어 낸다.
     주소에 그대로 두면 상세를 닫거나 다른 탭으로 옮긴 뒤 새로고침했을 때
     그 포켓몬 상세가 다시 열린다(예: ?dex=664 로 들어와 닫아도 계속 분이벌레가 뜸).
     화면 상태(해시·나머지 쿼리)는 건드리지 않고, 지금 기록만 조용히 갈아끼운다. */
  var DEX_ONESHOT_QUERY = ['dex', 'anchor'];

  function stripQueryKeys(keys) {
    if (!history.replaceState) return;
    try {
      var params = new URLSearchParams(location.search);
      var changed = false;
      (keys || DEX_ONESHOT_QUERY).forEach(function (k) {
        if (params.has(k)) { params.delete(k); changed = true; }
      });
      if (!changed) return;
      var qs = params.toString();
      history.replaceState(history.state, '',
        location.pathname + (qs ? '?' + qs : '') + (location.hash || ''));
    } catch (e) { /* URL API·replaceState 가 막히면 주소는 그대로 둔다 */ }
  }

  function closeDex(opts) {
    opts = opts || {};
    var wasOpen = !$('#dex-backdrop').hidden;
    $('#dex-backdrop').hidden = true;
    document.body.style.overflow = '';
    if (!wasOpen) return;
    if (opts.history === 'keep') { dexHist.pushed = false; stripQueryKeys(['dex']); return; }
    if (dexHist.pushed && history.back) {
      dexHist.pushed = false;
      history.back();          /* 방금 넣은 기록을 되돌려 다음 뒤로가기가 엉키지 않게 */
      /* 되돌아간 기록에 ?dex= 가 남아 있으면 onPopState 가 걷어 낸다 */
    } else {
      stripQueryKeys(['dex']);
    }
  }

  /* 도감 상세 시트의 바로가기 — 시트를 닫고 계산기 탭으로 옮긴 뒤 그 포켓몬을 골라 둔다.
     시트를 history.back() 으로 닫지 않고 지금 기록을 덮어써서(switchTab 의 replaceState)
     뒤로가기 기록이 엉키지 않게 한다. */
  function goDexAction(kind) {
    var p = dexSheet.list[dexSheet.idx];
    if (!p) return;
    var hit = dexById(p.id);
    closeDex({ history: 'keep' });
    if (!hit) { toast('이 포켓몬은 계산기 목록에 없구나'); return; }
    if (kind === 'iv') {
      ivPick(hit.id);
      showCalc('iv', { track: false });
    } else {
      revPick(hit.id);
      showCalc('powerup', { track: false });
      var ctx = $('#powerup-mon');
      if (ctx) {
        ctx.hidden = false;
        ctx.innerHTML = uiIco('stardust') + ' <b>' + hit.n + '</b> 기준이란다 · 최대 CP ' + num(maxCP(hit, CPM50)) +
          '(Lv.50) <span>아래 프리셋을 누르면 강화 비용이 바로 나온단다</span>';
      }
    }
    switchTab('powerup');
    track(kind === 'iv' ? 'dex_to_iv' : 'dex_to_powerup', { pokemon_no: hit.id, pokemon_name: hit.n });
    var el = kind === 'iv' ? $('#iv-panel') : $('#powerup-card');
    if (el) {
      var y = el.getBoundingClientRect().top + (window.pageYOffset || 0) - 72;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      el.classList.remove('is-flash');
      void el.offsetWidth;   /* 같은 패널을 다시 눌러도 애니메이션이 다시 돌게 */
      el.classList.add('is-flash');
      setTimeout(function () { el.classList.remove('is-flash'); }, 1200);
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      try { el.focus({ preventScroll: true }); } catch (e2) { el.focus(); }
    }
  }

  function stepDex(dir) {
    var n = dexSheet.list.length;
    if (!n) return;
    dexSheet.idx = (dexSheet.idx + dir + n) % n;
    dexSheet.shiny = false;
    dexIV.cp = '';
    dexIV.more = 0;
    renderDexSheet();
    $('#dex-sheet-body').scrollTop = 0;
    dexSyncState(dexSheet.list[dexSheet.idx].id);
  }

  function initDex() {
    if (!DEX.length) return;
    dexPrep();

    var row = $('#dex-type-row');
    if (row) {
      row.innerHTML = '<button class="chip dex-type-chip is-active" type="button" data-dex-type="all">전체 타입</button>' +
        PGO.TYPES.map(function (t) {
          return '<button class="chip dex-type-chip" type="button" data-dex-type="' + t.id + '">' + t.ko + '</button>';
        }).join('');
      row.addEventListener('click', function (e) {
        var chip = e.target.closest('.dex-type-chip');
        if (!chip) return;
        var type = chip.getAttribute('data-dex-type');
        $$('.dex-type-chip', row).forEach(function (c) {
          c.classList.remove('is-active');
          c.style.background = ''; c.style.color = ''; c.style.borderColor = '';
        });
        chip.classList.add('is-active');
        if (type !== 'all') {
          chip.style.background = PGO.typeColor(type);
          chip.style.borderColor = PGO.typeColor(type);
          chip.style.color = PGO.typeText(type);
        }
        dexState.type = type;
        dexState.shown = DEX_CHUNK;
        renderDex();
        track('dex_filter', { filter_type: 'type', filter_value: type, result_count: dexState.list.length });
      });
    }

    var q = $('#dex-q');
    var searchTimer = null;
    if (q) {
      q.addEventListener('input', function () {
        dexState.q = q.value;
        dexState.shown = DEX_CHUNK;
        renderDex();
        /* 타이핑 중에는 보내지 않고, 손을 뗀 뒤 0.9초에 한 번만 */
        clearTimeout(searchTimer);
        var term = q.value.trim();
        if (!term) return;
        searchTimer = setTimeout(function () {
          track('pokedex_search', { search_term: term, result_count: dexState.list.length });
        }, 900);
      });
    }

    var clear = $('#dex-clear');
    if (clear) clear.addEventListener('click', function () {
      if (q) { q.value = ''; q.focus(); }
      dexState.q = '';
      dexState.shown = DEX_CHUNK;
      renderDex();
    });

    var shinyBtn = $('#dex-shiny-only');
    if (shinyBtn) shinyBtn.addEventListener('click', function () {
      dexState.shinyOnly = !dexState.shinyOnly;
      shinyBtn.setAttribute('aria-pressed', dexState.shinyOnly ? 'true' : 'false');
      dexState.shown = DEX_CHUNK;
      renderDex();
      track('dex_filter', { filter_type: 'shiny', filter_value: dexState.shinyOnly ? 'only' : 'all' });
    });

    var ownBtn = $('#dex-own-only');
    if (ownBtn) ownBtn.addEventListener('click', function () {
      dexState.ownOnly = !dexState.ownOnly;
      dexState.shown = DEX_CHUNK;
      renderDex();
      track('dex_filter', { filter_type: 'my_shiny', filter_value: dexState.ownOnly ? 'only' : 'all' });
    });
    shinySave();

    var more = $('#dex-more');
    if (more) more.addEventListener('click', function () {
      dexState.shown += DEX_CHUNK * 2;
      renderDex();
    });

    var grid = $('#dex-grid');
    if (grid) grid.addEventListener('click', function (e) {
      var card = e.target.closest('.dex-card');
      if (card) openDex(Number(card.getAttribute('data-dex')));
    });

    $('#dex-close').addEventListener('click', closeDex);
    var backBtn = $('#dex-back');
    if (backBtn) backBtn.addEventListener('click', function () { closeDex(); });
    $('#dex-prev').addEventListener('click', function () { stepDex(-1); });
    $('#dex-next').addEventListener('click', function () { stepDex(1); });
    $('#dex-backdrop').addEventListener('click', function (e) {
      if (e.target === $('#dex-backdrop')) closeDex();
    });
    $('#dex-sheet-body').addEventListener('click', function (e) {
      var evoBtn = e.target.closest('[data-evo-id]');
      if (evoBtn) {
        var evoId = Number(evoBtn.getAttribute('data-evo-id'));
        var prevMon = dexSheet.list[dexSheet.idx];
        if (prevMon && prevMon.id !== evoId) {
          track('pokedex_evo_click', { from_no: prevMon.id, from_name: prevMon.n, to_no: evoId });
          openDex(evoId);
        }
        return;
      }
      var jump = e.target.closest('[data-dex-action]');
      if (jump) { goDexAction(jump.getAttribute('data-dex-action')); return; }
      var ivPreset = e.target.closest('[data-dex-iv-preset]');
      if (ivPreset) { dexIVSetPreset(ivPreset.getAttribute('data-dex-iv-preset')); return; }
      if (e.target.closest('#dex-iv-more')) {
        dexIV.more += DEX_IV_MORE;
        dexIVPaintOut();
        return;
      }
      var ownToggle = e.target.closest('#dex-own-toggle');
      if (ownToggle) {
        var pm = dexSheet.list[dexSheet.idx];
        if (!pm) return;
        var ownKey = dexShinyKey(pm);
        var next = !shinyOwned(ownKey);
        shinySet(ownKey, next);
        ownToggle.classList.toggle('is-on', next);
        ownToggle.setAttribute('aria-pressed', next ? 'true' : 'false');
        ownToggle.innerHTML = next ? uiIco('medal') + ' 내 이로치로 체크됨' : uiIco('medal') + ' 내 이로치로 체크';
        renderDex();
        track('my_shiny_toggle', { pokemon_no: ownKey, pokemon_name: pm.n, owned: next });
        if (next) toast(pm.n + ' 이로치를 체크했단다');
        else toast(pm.n + ' 이로치 체크를 해제했단다');
        return;
      }
      if (e.target.closest('#dex-shiny-toggle')) {
        dexSheet.shiny = !dexSheet.shiny;
        var p = dexSheet.list[dexSheet.idx];
        var btn = $('#dex-shiny-toggle');
        var image = $('#dex-art-img');
        if (!p || !btn || !image) return;
        btn.setAttribute('aria-pressed', dexSheet.shiny ? 'true' : 'false');
        btn.innerHTML = dexSheet.shiny ? uiIco('sparkle') + ' 이로치 보는 중' : uiIco('sparkle') + ' 이로치 보기';
        image.removeAttribute('data-alt-src');
        image.setAttribute('data-fallback-tried', '0');
        image.src = dexArt(p.id, dexSheet.shiny);
      }
    });
    $('#dex-sheet-body').addEventListener('input', function (e) {
      if (!e.target || e.target.id !== 'dex-iv-cp') return;
      dexIV.cp = e.target.value;
      dexIV.more = 0;
      dexIVPaintOut();
    });
    $('#dex-sheet-body').addEventListener('change', function (e) {
      if (!e.target) return;
      if (e.target.id === 'dex-iv-cp') {
        var ivp = dexSheet.list[dexSheet.idx];
        var ivcp = parseInt(String(dexIV.cp).replace(/[^\d]/g, ''), 10) || 0;
        if (ivp && ivcp >= 10) {
          var ivres = dexIVSolve(ivp, ivcp, dexIVLevels(), dexIV.floor);
          track('dex_iv_reverse', {
            pokemon: ivp.n, dex_id: ivp.id, cp: ivcp,
            preset: dexIV.preset, level: dexIV.lv, floor: dexIV.floor,
            combos: ivres.hits.length
          });
        }
        return;
      }
      if (e.target.id === 'dex-iv-floor') {
        dexIV.floor = parseInt(e.target.value, 10) || 0;
        dexIV.preset = 'custom';
        dexIV.more = 0;
        dexIVPaintPanel();
        return;
      }
      if (e.target.id === 'dex-iv-lv') {
        dexIV.lv = Number(e.target.value) || 20;
        dexIV.preset = 'custom';
        dexIV.more = 0;
        dexIVPaintPanel();
      }
    });
    document.addEventListener('keydown', function (e) {
      if ($('#dex-backdrop').hidden) return;
      if (e.key === 'Escape') closeDex();
      else if (e.key === 'ArrowRight') stepDex(1);
      else if (e.key === 'ArrowLeft') stepDex(-1);
    });

    renderDex();
  }

  /* ─────────────── 가이드 탭 (멀티 글) ───────────────
     #guide            → 글 목록
     #guide/<slug>     → 개별 글 (뒤로가기·공유 가능)
     ?guide=<slug>     → 첫 진입 시 #guide/<slug> 로 바꿔 준다 */
  var guideState = { slug: null };

  function guideBySlug(slug) {
    for (var i = 0; i < GUIDES.length; i++) if (GUIDES[i].slug === slug) return GUIDES[i];
    return null;
  }

  function guidePad(n) { return (n < 10 ? '0' : '') + n; }

  function guideCardHTML(g) {
    /* 실제 정적 페이지(guide/<slug>.html)로 가는 링크 — 자바스크립트가 없어도 열린다.
       클릭하면 아래 위임 핸들러가 preventDefault 후 앱 안에서 바로 연다. */
    return '<a class="guide-card" href="guide/' + g.slug + '.html" data-guide-slug="' + g.slug + '" aria-label="' + g.title + ' 읽기">' +
      '<span class="guide-card-top">' +
        '<span class="guide-num">' + guidePad(g.no) + '</span>' +
        '<span class="guide-card-emoji" aria-hidden="true">' + g.emoji + '</span>' +
        '<span class="guide-read">' + g.readMin + '분</span>' +
      '</span>' +
      '<span class="guide-card-title">' + g.title + '</span>' +
      '<span class="guide-card-kicker">' + g.kicker + '</span>' +
      '<span class="guide-card-summary">' + g.summary + '</span>' +
      '<span class="guide-card-foot">' +
        '<span class="guide-tags">' + g.tags.map(function (t) { return '<span class="guide-tag">#' + t + '</span>'; }).join('') + '</span>' +
        '<span class="guide-go">읽기 <span aria-hidden="true">→</span></span>' +
      '</span>' +
    '</a>';
  }

  function renderGuideList() {
    var el = $('#guide-list');
    if (!el) return;
    el.innerHTML = GUIDES.map(guideCardHTML).join('');
  }

  function guideTocHTML(g) {
    return '<nav class="guide-toc" aria-label="이 글의 목차">' +
      '<span class="guide-toc-title">목차</span><ol>' +
      g.sections.map(function (s) {
        return '<li><button type="button" class="guide-toc-link" data-guide-jump="' + s.id + '">' + s.h + '</button></li>';
      }).join('') +
      '</ol></nav>';
  }

  function guideToolsHTML(g) {
    if (!g.tools || !g.tools.length) return '';
    return '<section class="guide-tools" aria-labelledby="guide-tools-' + g.slug + '">' +
      '<h2 id="guide-tools-' + g.slug + '">이 글과 함께 쓰는 도구</h2>' +
      '<div class="guide-tool-grid">' +
      g.tools.map(function (t) {
        return '<button class="guide-tool" type="button" data-goto="' + t.tab + '"' +
          (t.q ? ' data-dex-q="' + t.q + '"' : '') +
          (t.boss ? ' data-boss="' + t.boss + '"' : '') +
          (t.from ? ' data-from="' + t.from + '"' : '') +
          (t.to ? ' data-to="' + t.to + '"' : '') +
          (t.kind ? ' data-kind="' + t.kind + '"' : '') +
          (t.anchor ? ' data-anchor="' + t.anchor + '"' : '') + '>' +
          '<span class="guide-tool-label">' + t.label + '</span>' +
          '<span class="guide-tool-desc">' + t.desc + '</span>' +
          '<span class="guide-tool-go">바로 가기 <span aria-hidden="true">→</span></span>' +
        '</button>';
      }).join('') +
      '</div></section>';
  }

  /* 함께 읽을 공략 — data/guides.js 의 related 목록을 카드로(글마다 2~3개) */
  function guideRelatedHTML(g) {
    if (!g.related || !g.related.length) return '';
    var cards = g.related.map(function (slug) {
      var r = guideBySlug(slug);
      if (!r || r.slug === g.slug) return '';
      return '<a class="gr-card" href="guide/' + r.slug + '.html" data-guide-slug="' + r.slug + '">' +
        '<span class="gr-top"><span class="gr-no">' + guidePad(r.no) + '</span>' +
          '<span class="gr-emoji" aria-hidden="true">' + r.emoji + '</span>' +
          '<span class="gr-title">' + r.title + '</span></span>' +
        '<span class="gr-desc">' + r.kicker + '</span>' +
        '<span class="gr-go">읽으러 가기 <span aria-hidden="true">→</span></span>' +
      '</a>';
    }).join('');
    if (!cards) return '';
    return '<section class="guide-related" aria-labelledby="guide-related-' + g.slug + '">' +
      '<h2 id="guide-related-' + g.slug + '">함께 읽을 공략</h2>' +
      '<p class="gr-lead">이 글과 이어지는 공략이란다. 같이 읽으면 빈틈이 적어진단다.</p>' +
      '<div class="gr-grid">' + cards + '</div>' +
      '<a class="guide-hub-back" href="/#events">← 포켓몬고 허브로 돌아가기</a>' +
    '</section>';
  }

  function guidePagerHTML(g) {
    var idx = GUIDES.indexOf(g);
    if (idx < 0 || GUIDES.length < 2) return '';
    var prev = GUIDES[(idx - 1 + GUIDES.length) % GUIDES.length];
    var next = GUIDES[(idx + 1) % GUIDES.length];
    return '<nav class="guide-pager" aria-label="다른 가이드">' +
      '<button class="guide-pager-btn is-prev" type="button" data-guide-slug="' + prev.slug + '">' +
        '<span class="gp-dir">← 이전 글</span><span class="gp-title">' + prev.title + '</span></button>' +
      '<button class="guide-pager-btn is-next" type="button" data-guide-slug="' + next.slug + '">' +
        '<span class="gp-dir">다음 글 →</span><span class="gp-title">' + next.title + '</span></button>' +
    '</nav>';
  }

  /* 모바일 가독성 — 문단 안 문장 경계에 <br> 를 넣어 줄글 덩어리를 끊는다 (2026-11-28) */
  function breakSentences(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    for (var i = 0; i < nodes.length; i++) {
      var t = nodes[i], v = t.nodeValue;
      if (!v || !/[.!?]/.test(v)) continue;
      if (t.parentNode && t.parentNode.closest && t.parentNode.closest('.gtable')) continue;
      var frag = document.createDocumentFragment(), last = 0, changed = false;
      var re = /([.!?])\s+(?=\S)/g, m;
      while ((m = re.exec(v))) {
        frag.appendChild(document.createTextNode(v.slice(last, m.index + 1)));
        frag.appendChild(document.createElement('br'));
        last = m.index + m[0].length;
        changed = true;
      }
      if (!changed) continue;
      frag.appendChild(document.createTextNode(v.slice(last)));
      t.parentNode.replaceChild(frag, t);
    }
  }

  function flowBreaks(root) {
    if (!root) return;
    var blocks = root.querySelectorAll('.guide-body p, .guide-body li');
    for (var b = 0; b < blocks.length; b++) breakSentences(blocks[b]);
  }

  function guideArticleHTML(g) {
    var secs = g.sections.map(function (s, i) {
      var html = '<section class="guide-sec" id="guide-' + g.slug + '-' + s.id + '">' +
        '<h2>' + s.h + '</h2>' + s.html + '</section>';
      /* 중간 배너는 세 번째 섹션 뒤에 끼워 넣는다 */
      if (i === 2) html += '<div class="guide-slot" data-slot="guide-mid"></div>';
      return html;
    }).join('');

    return '<header class="guide-head">' +
        '<button class="guide-back" type="button" data-guide-back>← 가이드 목록</button>' +
        '<p class="guide-eyebrow">GUIDE ' + guidePad(g.no) + ' · ' + g.tags.join(' · ') + '</p>' +
        '<h1 class="guide-title" tabindex="-1">' + g.title + '</h1>' +
        '<p class="guide-kicker">' + g.kicker + '</p>' +
        '<p class="guide-summary">' + g.summary + '</p>' +
        '<div class="guide-meta">' +
          '<span>' + uiIco('clock') + ' 약 ' + g.readMin + '분</span>' +
          '<span>최종 확인 ' + g.updated + '</span>' +
          '<button class="guide-share" type="button" data-guide-share>' + uiIco('link') + ' 링크 복사</button>' +
        '</div>' +
      '</header>' +
      guideTocHTML(g) +
      '<div class="guide-body">' + secs + '</div>' +
      '<div class="guide-slot" data-slot="guide-bottom"></div>' +
      guideToolsHTML(g) +
      '<p class="fineprint guide-fineprint">' +
        '기준일 ' + g.updated + ' · 수치는 게임 내 표기와 진행 중인 이벤트에 따라 달라질 수 있단다. ' +
        '업데이트로 내용이 바뀌면 게임 화면이 우선이란다.' +
      '</p>' +
      guideRelatedHTML(g) +
      guidePagerHTML(g);
  }

  /* 제휴 배너 노드는 항상 4개만 두고, 화면에 따라 자리만 옮긴다(중복 생성 금지) */
  function placeGuidePromos(where) {
    var mid = document.getElementById('promo-guide-mid');
    var bottom = document.getElementById('promo-guide-bottom');
    if (!mid || !bottom) return;
    if (where === 'article') {
      var slotMid = $('#guide-article .guide-slot[data-slot="guide-mid"]');
      var slotBottom = $('#guide-article .guide-slot[data-slot="guide-bottom"]');
      if (slotMid) slotMid.appendChild(mid);
      if (slotBottom) slotBottom.appendChild(bottom);
    } else {
      var homeMid = document.getElementById('guide-mid-home');
      var homeBottom = document.getElementById('guide-bottom-home');
      if (homeMid) homeMid.appendChild(mid);
      if (homeBottom) homeBottom.appendChild(bottom);
    }
  }

  function showGuideIndex(opts) {
    var idxEl = $('#guide-index'), artEl = $('#guide-article');
    if (!idxEl || !artEl) return;
    guideState.slug = null;
    /* 배너 노드를 먼저 꺼내야 innerHTML 초기화에 함께 지워지지 않는다 */
    placeGuidePromos('index');
    artEl.hidden = true;
    artEl.innerHTML = '';
    idxEl.hidden = false;
    document.title = pageTitleOf('guide', null);
    virtualPageView('#guide', pageTitleOf('guide', null));
    if (!opts || opts.nav !== 'none') {
      if (history.replaceState) history.replaceState(null, '', '#guide');
    }
  }

  function openGuide(slug, opts) {
    var g = guideBySlug(slug);
    if (!g) { showGuideIndex(opts); return; }
    var idxEl = $('#guide-index'), artEl = $('#guide-article');
    if (!idxEl || !artEl) return;
    guideState.slug = g.slug;
    idxEl.hidden = true;
    placeGuidePromos('index');
    artEl.hidden = false;
    artEl.innerHTML = guideArticleHTML(g);
    flowBreaks(artEl);
    placeGuidePromos('article');
    document.title = g.title + ' | 오박사의 포켓몬 백과사전';

    var nav = (opts && opts.nav) || 'push';
    if (nav === 'push' && history.pushState) history.pushState(null, '', '#guide/' + g.slug);
    else if (nav === 'replace' && history.replaceState) history.replaceState(null, '', '#guide/' + g.slug);

    track('guide_view', { guide_slug: g.slug, guide_title: g.title, guide_no: g.no });
    virtualPageView('#guide/' + g.slug, pageTitleOf('guide', g.slug));

    window.scrollTo(0, 0);
    var title = artEl.querySelector('.guide-title');
    if (title && title.focus) title.focus({ preventScroll: true });
  }

  function copyGuideLink() {
    var url = location.href;
    track('guide_share', { guide_slug: guideState.slug || '' });
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () { toast('이 글 링크를 복사했단다'); })
        .catch(function () { toast('주소창의 링크를 복사해 보렴'); });
    } else {
      toast('주소창의 링크를 복사해 보렴');
    }
  }

  function jumpGuideSection(id) {
    var g = guideBySlug(guideState.slug);
    if (!g) return;
    var el = document.getElementById('guide-' + g.slug + '-' + id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    track('guide_toc_click', { guide_slug: g.slug, section: id });
  }

  /* 가이드 글 안의 버튼으로 다른 탭을 바로 열기 */
  function goFromGuide(btn) {
    var tab = btn.getAttribute('data-goto');
    if (TABS.indexOf(tab) < 0) return;
    track('guide_tool_click', { guide_slug: guideState.slug || '', target_tab: tab });

    if (tab === 'pokedex') {
      var q = btn.getAttribute('data-dex-q') || '';
      var input = $('#dex-q');
      dexState.q = q;
      dexState.type = 'all';
      dexState.shinyOnly = false;
      dexState.shown = DEX_CHUNK;
      if (input) input.value = q;
      var shinyBtn = $('#dex-shiny-only');
      if (shinyBtn) shinyBtn.setAttribute('aria-pressed', 'false');
      $$('.dex-type-chip').forEach(function (c) {
        c.classList.toggle('is-active', c.getAttribute('data-dex-type') === 'all');
        c.style.background = ''; c.style.color = ''; c.style.borderColor = '';
      });
      switchTab('pokedex');
    } else if (tab === 'raids') {
      switchTab('raids');
      var boss = btn.getAttribute('data-boss');
      if (boss) selectBoss(boss);
    } else if (tab === 'powerup') {
      var f = btn.getAttribute('data-from');
      var t = btn.getAttribute('data-to');
      var k = btn.getAttribute('data-kind');
      if (f) $('#from-level').value = f;
      if (t) $('#to-level').value = t;
      if (k) {
        kind = k;
        $$('.seg').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-kind') === k); });
      }
      showCalc('powerup', { track: false });
      switchTab('powerup');
    }
    var anchor = btn.getAttribute('data-anchor');
    if (anchor) {
      var el = document.getElementById(anchor);
      if (el) {
        if (el.tagName === 'DETAILS') el.open = true;
        revealContaining(el);
      }
      if (el && el.scrollIntoView) {
        try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { window.scrollTo(0, 0); }
      }
      return;
    }
    window.scrollTo(0, 0);
  }

  function initGuides() {
    if (!GUIDES.length) return;
    renderGuideList();
    var root = $('#tab-guide');
    if (!root) return;
    root.addEventListener('click', function (e) {
      var back = e.target.closest('[data-guide-back]');
      if (back) { showGuideIndex(); return; }
      var share = e.target.closest('[data-guide-share]');
      if (share) { copyGuideLink(); return; }
      var jump = e.target.closest('[data-guide-jump]');
      if (jump) { jumpGuideSection(jump.getAttribute('data-guide-jump')); return; }
      var tool = e.target.closest('[data-goto]');
      if (tool) { goFromGuide(tool); return; }
      var card = e.target.closest('[data-guide-slug]');
      if (card) {
        /* 새 탭·새 창으로 열기(수정키 클릭)는 브라우저 기본 동작에 맡긴다 */
        if (card.tagName === 'A' && (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) return;
        e.preventDefault();
        openGuide(card.getAttribute('data-guide-slug'));
        return;
      }
    });
  }

  /* 주소(#guide/<slug>)로 들어온 경우 그 글을 연다 */
  function routeFromLocation() {
    var hash = (location.hash || '').replace(/^#/, '');
    if (hash.indexOf('guide/') === 0) {
      var slug = hash.slice(6).split('/')[0];
      if (guideBySlug(slug)) { switchTab('guide', { silent: true, guide: slug }); return true; }
    }
    if (hash === 'guide') { switchTab('guide', { silent: true }); return true; }
    if (TABS.indexOf(hash) >= 0) { switchTab(hash, { silent: true }); return true; }
    return false;
  }

  /* 뒤로가기·앞으로가기 — 도감 시트가 열려 있으면 페이지를 벗어나지 않고 시트만 닫는다.
     시트를 열 때 넣은 기록(pushState)을 되돌아온 것이므로 탭 이동은 그대로 따라간다. */
  function onPopState(e) {
    var st = e && e.state;
    /* 일정 상세 시트도 뒤로가기로 닫힌다(도감 시트와 같은 방식) */
    var evBd = $('#ev-sheet-backdrop');
    var evOpen = !!(evBd && !evBd.hidden);
    if (evOpen && !(st && st.evModal)) {
      evSheet.pushed = false;
      evBd.hidden = true;
      document.body.style.overflow = '';
      evSheet.id = null;
      if (routeFromLocation()) sendCurrentPageView();
      return;
    }
    if (!evOpen && st && st.weekDay) {
      openWeekDay(st.weekDay, { restore: true });
      return;
    }
    if (!evOpen && st && st.evModal) {
      /* 도감 시트를 닫고 돌아오는 길이면 도감을 먼저 치운다 */
      var dexBd = $('#dex-backdrop');
      if (dexBd && !dexBd.hidden) { dexHist.pushed = false; dexBd.hidden = true; }
      openEventSheet(st.evModal, { restore: true });
      return;
    }
    var open = !$('#dex-backdrop').hidden;
    if (open && !(st && st.dexModal)) {
      dexHist.pushed = false;
      $('#dex-backdrop').hidden = true;
      document.body.style.overflow = '';
      stripQueryKeys(['dex']);   /* 닫고 돌아온 주소에 ?dex= 가 남지 않게 */
      if (routeFromLocation()) sendCurrentPageView();
      return;
    }
    if (!open && st && st.dexModal) { openDex(st.dexModal, { restore: true }); return; }
    if (routeFromLocation()) sendCurrentPageView();
  }

  /* ─────────────── 모달 ─────────────── */
  var MODALS = {
    privacy: {
      title: '개인정보처리방침',
      body:
        '<p>본 사이트(「오박사의 포켓몬 백과사전」)는 이용자의 개인정보를 소중히 생각하며, 관련 법령을 준수한다.</p>' +
        '<h3>1. 수집하는 정보</h3>' +
        '<ul>' +
        '<li>회원가입·로그인이 없는 사이트로, 이름·전화번호·주소 같은 개인정보를 직접 수집하지 않는다.</li>' +
        '<li>다만 접속 과정에서 IP 주소, 브라우저 종류, 방문 일시, 방문 페이지 등이 자동으로 기록될 수 있다.</li>' +
        '<li>광고·통계 서비스(Google AdSense, Google Analytics 등)가 쿠키와 광고 식별자를 사용할 수 있다.</li>' +
        '</ul>' +
        '<h3>2. 이용 목적</h3>' +
        '<ul><li>서비스 이용 통계 분석과 화면 개선</li><li>맞춤형 광고 게재 및 광고 성과 측정</li></ul>' +
        '<h3>3. 브라우저에만 저장되는 정보</h3>' +
        '<ul>' +
        '<li>「내 이로치 체크」 기록은 이용자 브라우저의 <strong>localStorage</strong>에만 저장되고 서버로 전송되지 않는다.</li>' +
        '<li>이 기록은 그 브라우저에만 남기 때문에 다른 기기에서는 보이지 않고, 브라우저 데이터를 지우면 함께 삭제된다.</li>' +
        '<li>「복사」 버튼으로 복사한 검색식은 이용자 클립보드에만 들어가고 사이트가 따로 보관하지 않는다.</li>' +
        '</ul>' +
        '<h3>4. 친구추가 게시판에 올린 정보</h3>' +
        '<ul>' +
        '<li>「실시간 트레이너 코드 친구추가」에 입력한 <strong>닉네임·트레이너 코드·메모·팀·목적</strong>은 만료 시간(레이드 1시간, 선물·배틀 24시간)까지 Google Firebase Firestore에 공개 저장되고, 만료 후 노출이 중단된다.</li>' +
        '<li>게시판은 로그인이 없는 공개 게시판이며, 이름·전화번호·이메일은 입력받지 않는다. 저장 위치는 Google Cloud 서울 리전(asia-northeast3)이다.</li>' +
        '<li>게시글 수정·삭제는 화면에서 제공하지 않으며, 삭제 요청은 아래 문의 채널로 닉네임과 게시 시간을 알려 주면 처리한다.</li>' +
        '<li>도배 방지 60초 제한 기록은 이용자 브라우저(localStorage)에만 남는다.</li>' +
        '</ul>' +
        '<h3>5. 쿠키 및 제3자 광고</h3>' +
        '<ul>' +
        '<li>Google을 비롯한 제3자 광고 사업자는 쿠키를 사용해 이용자의 이전 방문 기록에 기반한 광고를 게재할 수 있다.</li>' +
        '<li>Google의 광고 쿠키 사용으로 이용자는 Google 광고 설정(adssettings.google.com)에서 맞춤 광고를 해제할 수 있다.</li>' +
        '<li>맞춤 광고를 원하지 않으면 aboutads.info에서도 거부할 수 있다.</li>' +
        '<li>브라우저 설정에서 쿠키 저장을 거부할 수 있으며, 이 경우 일부 기능 이용에 제한이 있을 수 있다.</li>' +
        '</ul>' +
        '<h3>6. 보관 및 파기</h3>' +
        '<p>자동 수집 정보는 목적 달성 후 지체 없이 파기하며, 법령에서 정한 기간 동안만 보관한다.</p>' +
        '<h3>7. 이용자의 권리</h3>' +
        '<p>이용자는 언제든지 자신의 정보 처리에 관한 열람·정정·삭제를 요청할 수 있다.</p>' +
        '<h3>8. 문의</h3>' +
        '<p>개인정보 관련 문의는 운영자 이메일 <a href="mailto:redfilm24@gmail.com">redfilm24@gmail.com</a> 또는 하단 <strong>문의</strong> 메뉴로 접수해 주기 바란다.</p>' +
        '<p style="color:var(--muted)">시행일: 2026년 11월 27일</p>'
    },
    terms: {
      title: '이용약관',
      body:
        '<h3>1. 목적</h3><p>본 약관은 「오박사의 포켓몬 백과사전」(이하 "사이트")가 제공하는 정보·계산 도구의 이용 조건을 정한다.</p>' +
        '<h3>2. 서비스 내용</h3>' +
        '<ul><li>포켓몬고 이벤트 일정 및 카운트다운</li><li>레이드 보스 약점·추천 카운터 정보</li><li>타입 상성 계산기, 육성 비용 계산기</li><li>관련 가이드 콘텐츠</li></ul>' +
        '<h3>3. 정보의 정확성</h3>' +
        '<p>사이트의 일정·배율·비용 정보는 공개된 자료를 정리한 참고용 정보이다. 게임 업데이트로 내용이 달라질 수 있으며, 최종 수치는 게임 내 표시가 우선한다. 사이트는 정보의 완전성·최신성을 보증하지 않는다.</p>' +
        '<h3>4. 지적재산권</h3>' +
        '<p>Pokémon 및 Pokémon GO와 관련된 명칭·이미지·상표의 권리는 Nintendo, Creatures Inc., GAME FREAK inc., Niantic, Inc.에 있다. 본 사이트는 비공식 팬 사이트로, 이들과 제휴하거나 후원받지 않는다.</p>' +
        '<h3>5. 책임의 제한</h3>' +
        '<p>사이트 이용으로 발생한 게임 내 손실, 데이터 손실, 기타 손해에 대해 사이트 운영자는 책임을 지지 않는다.</p>' +
        '<h3>6. 약관 변경</h3>' +
        '<p>약관이 변경될 경우 본 페이지에 게시하며, 게시 시점부터 효력이 발생한다.</p>' +
        '<p style="color:var(--muted)">시행일: 2026년 11월 25일</p>'
    },
    contact: {
      title: '문의',
      body:
        '<p>일정 오류 제보, 기능 건의, 광고·제휴 문의는 아래 채널로 보내 주렴. 확인하는 대로 순서대로 답한단다.</p>' +
        '<ul>' +
        '<li><strong>이메일</strong> — <a href="mailto:redfilm24@gmail.com">redfilm24@gmail.com</a></li>' +
        '<li><strong>블로그</strong> — blog.naver.com/seopp 의 최신 글 댓글</li>' +
        '<li><strong>인스타그램</strong> — @obak.sa DM</li>' +
        '</ul>' +
        '<p style="color:var(--muted)">일정 오류를 알려줄 때는 이벤트 이름과 화면에 보이는 시각을 함께 적어 주면 빨리 확인할 수 있단다.</p>'
    },
    disclaimer: {
      title: '면책조항',
      body:
        '<h3>1. 정보의 성격</h3>' +
        '<p>본 사이트의 일정·배율·육성 비용·공략은 공개된 게임 정보와 게임 내 표기를 정리한 <strong>참고 자료</strong>이다. 게임 업데이트, 이벤트, 지역에 따라 실제 수치와 조건이 달라질 수 있으며, 최종 기준은 게임 화면이다.</p>' +
        '<h3>2. 보증하지 않는 것</h3>' +
        '<p>정보의 완전성·최신성·특정 목적 적합성을 보증하지 않는다. 본 사이트의 정보를 이용해 내린 육성·교환·구매 등의 판단과 그 결과에 대해 운영자는 책임을 지지 않는다.</p>' +
        '<h3>3. 상표 및 제휴</h3>' +
        '<p>Pokémon 및 Pokémon GO 관련 명칭·이미지·상표의 권리는 Nintendo, Creatures Inc., GAME FREAK inc., Niantic, Inc.에 있다. 본 사이트는 비공식 팬 사이트로, 이들과 제휴하거나 후원받지 않는다.</p>' +
        '<h3>4. 제휴 링크 고지</h3>' +
        '<p>사이트에는 쿠팡 파트너스·겜스고 등 제휴 링크 배너가 들어갈 수 있으며, 이를 통해 구매가 이루어지면 운영자가 일정액의 수수료를 받을 수 있다. 상품의 가격·조건·품질은 판매처가 정하는 것이며, 구매 결정은 이용자에게 있다.</p>' +
        '<h3>5. 외부 링크</h3>' +
        '<p>사이트에 연결된 외부 페이지의 내용과 개인정보 처리에는 운영자가 관여하지 않는다.</p>' +
        '<p style="color:var(--muted)">시행일: 2026년 11월 26일</p>'
    },
    about: {
      title: '소개',
      body:
        '<p>「오박사의 포켓몬 백과사전」은 포켓몬고를 오래 즐겨 온 트레이너가 매일 쓰려고 만든 도구 모음이란다.</p>' +
        '<p>해외 일정 사이트는 시간이 현지 기준이라 매번 계산해야 하고, 카운터 정보는 여러 페이지를 오가야 했단다. 그래서 <strong>한국 시간 기준 일정 · 약점과 카운터 · 육성 비용</strong>을 한 화면에 모았단다.</p>' +
        '<p>광고는 서버 유지비를 위해 일정과 본문 사이의 빈 영역에만 넣고, 콘텐츠는 가리지 않는 원칙으로 운영한단다.</p>' +
        '<p>운영: 오박사의 포켓몬 백과사전 (blog.naver.com/seopp)</p>'
    }
  };

  function openModal(key) {
    var data = MODALS[key];
    if (!data) return;
    $('#modal-title').textContent = data.title;
    $('#modal-body').innerHTML = data.body;
    $('#modal-backdrop').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#modal-close').focus();
    track('modal_open', { modal_name: key });
  }

  function closeModal() {
    $('#modal-backdrop').hidden = true;
    document.body.style.overflow = '';
  }

  function initModals() {
    $$('[data-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () { openModal(btn.getAttribute('data-modal')); });
    });
    $('#modal-close').addEventListener('click', closeModal);
    $('#modal-backdrop').addEventListener('click', function (e) {
      if (e.target === $('#modal-backdrop')) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#modal-backdrop').hidden) closeModal();
    });
  }

  /* ─────────────── 제휴 배너 (쿠팡 파트너스 · 겜스고) ───────────────
     배너 마크업은 HTML에 두지 않고 여기서 만든다 — 스위치 하나로 켜고 끌 수 있게.
     이동은 링크 기본 동작에 맡기고, 클릭만 GA4 partner_click 으로 남긴다. */
  var ENABLE_AFFILIATE_BANNERS = true;   /* 2026-12-28 사용자 지시로 켬 — false 로 바꾸면 제휴 배너·고지가 모두 사라진다 */

  var PROMO_ITEMS = [
    {
      slot: 'events-top', partner: 'coupang', mark: '쿠팡',
      eyebrow: '포켓몬고 필수템 · 쿠팡',
      title: '포고플 오토캐치 — 자동 충전식 · 배터리 교체형',
      desc: '켜 두면 알아서 몬스터볼을 던진다.',
      cta: '쿠팡에서 보기',
      href: 'https://link.coupang.com/a/iYJYCkpdYW',
      aria: '쿠팡 파트너스 — 포고플 포켓몬고 오토캐치 상품 보기 (새 창)',
      note: '이 배너는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.'
    },
    {
      slot: 'raids-bottom', partner: 'gamsgo', mark: '겜스고',
      eyebrow: '포켓코인 충전 · 겜스고',
      title: '포켓코인·레이드패스, 정가보다 최대 60% 저렴',
      desc: '550+50부터 87,000+6,000 포켓코인까지, 계정으로 바로 충전한다.',
      cta: '겜스고에서 보기',
      href: 'https://www.gamsgo.com/partner/cYpzj',
      aria: '겜스고 — 포켓몬고 포켓코인 충전 보기 (새 창)',
      note: '겜스고 제휴 링크입니다. 이 링크를 거쳐 구매하면 일정액의 수수료를 받을 수 있습니다.'
    },
    {
      slot: 'guide-mid', partner: 'coupang', mark: '쿠팡',
      eyebrow: '포켓몬고 필수템 · 쿠팡',
      title: '커뮤니티데이 3시간, 손가락 대신 포고플',
      desc: '몬스터볼·사탕을 자동으로 모아 준다.',
      cta: '쿠팡에서 보기',
      href: 'https://link.coupang.com/a/iYJYCkpdYW',
      aria: '쿠팡 파트너스 — 포고플 포켓몬고 오토캐치 상품 보기 (새 창)',
      note: '이 배너는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.'
    },
    {
      slot: 'guide-bottom', partner: 'gamsgo', mark: '겜스고',
      eyebrow: '포켓코인 충전 · 겜스고',
      title: '레이드패스·GO패스도 겜스고에서',
      desc: '포켓코인부터 리모트 레이드패스까지 한곳에서, 계정 직접 충전.',
      cta: '겜스고에서 보기',
      href: 'https://www.gamsgo.com/partner/cYpzj',
      aria: '겜스고 — 포켓몬고 포켓코인 충전 보기 (새 창)',
      note: '겜스고 제휴 링크입니다. 이 링크를 거쳐 구매하면 일정액의 수수료를 받을 수 있습니다.'
    }
  ];

  /* 겨울 야외 레이드 필수템 3선 — 레이드(카운터) 탭 맨 아래 카드 3장.
     위 PROMO_ITEMS 와 같은 ENABLE_AFFILIATE_BANNERS 스위치·partner_click 규칙을 쓴다. */
  var WINTER_GEAR_ITEMS = [
    {
      slot: 'winter-gear-battery',
      kicker: '보조배터리',
      name: '보바 22.5W 보조배터리 20000mAh',
      desc: '야외 레이드·커뮤니티 데이 몇 시간 돌려도 배터리 걱정을 덜어 준단다',
      price: '42,900원',
      href: 'https://link.coupang.com/a/jRDGDCXAoC',
      aria: '쿠팡 파트너스 — 보바 22.5W 보조배터리 20000mAh 상품 보기 (새 창)'
    },
    {
      slot: 'winter-gear-gloves',
      kicker: '방한 장갑',
      name: '노비에 스마트터치 겨울 방한 기모 장갑',
      desc: '손 시린 겨울 커브볼·연속 레이드 탭할 때 편하단다',
      price: '19,390원',
      href: 'https://link.coupang.com/a/jRDHTlySQu',
      aria: '쿠팡 파트너스 — 노비에 스마트터치 겨울 방한 기모 장갑 상품 보기 (새 창)'
    },
    {
      slot: 'winter-gear-warmer',
      kicker: '충전식 손난로',
      name: '미오닉 온듀오 충전식 손난로',
      desc: '레이드 아워 대기 시간에 손을 녹이면서 폰 방전도 줄여 준단다',
      price: '22,410원',
      href: 'https://link.coupang.com/a/jRDJbLIFHM',
      aria: '쿠팡 파트너스 — 미오닉 온듀오 충전식 손난로 상품 보기 (새 창)'
    }
  ];

  function winterGearHTML() {
    var cards = WINTER_GEAR_ITEMS.map(function (item) {
      return '<li class="wgear-item">' +
        '<a class="wgear-card" href="' + item.href + '" target="_blank" rel="noopener noreferrer nofollow sponsored"' +
        ' data-partner="coupang" data-slot="' + item.slot + '" aria-label="' + item.aria + '">' +
          '<span class="wgear-kicker">' + item.kicker + '</span>' +
          '<strong class="wgear-name">' + item.name + '</strong>' +
          '<span class="wgear-desc">' + item.desc + '</span>' +
          '<span class="wgear-foot">' +
            '<span class="wgear-price">' + item.price + '</span>' +
            '<span class="wgear-cta">쿠팡에서 보기<span class="promo-arrow" aria-hidden="true">→</span></span>' +
          '</span>' +
        '</a>' +
      '</li>';
    }).join('');
    return '<section class="wgear" aria-labelledby="wgear-title">' +
      '<header class="wgear-head">' +
        '<h3 class="wgear-title" id="wgear-title"><span class="wgear-title-ico" aria-hidden="true">❄️</span>겨울 야외 레이드 필수템 3선</h3>' +
        '<p class="wgear-lead">추운 날 밖에서 레이드 돌 때 챙기면 좋은 것만 골랐단다.</p>' +
      '</header>' +
      '<ul class="wgear-grid" role="list">' + cards + '</ul>' +
      '<p class="wgear-meta">2026.12.29 기준 · 가격 변동 가능</p>' +
      '<p class="wgear-disclosure">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>' +
    '</section>';
  }

  function promoHTML(item) {
    return '<a class="promo promo--' + item.partner + '" href="' + item.href + '"' +
      ' target="_blank" rel="noopener noreferrer nofollow sponsored"' +
      ' data-partner="' + item.partner + '" data-slot="' + item.slot + '" aria-label="' + item.aria + '">' +
      '<span class="promo-mark" aria-hidden="true">' + item.mark + '</span>' +
      '<span class="promo-main">' +
        '<span class="promo-eyebrow">' + item.eyebrow + '</span>' +
        '<strong class="promo-title">' + item.title + '</strong>' +
        '<span class="promo-desc">' + item.desc + '</span>' +
      '</span>' +
      '<span class="promo-cta">' + item.cta + '<span class="promo-arrow" aria-hidden="true">→</span></span>' +
      '</a>' +
      '<p class="promo-note">' + item.note + '</p>';
  }

  function initPromoBanners() {
    $$('a.promo[data-partner], a.wgear-card[data-partner]').forEach(function (link) {
      link.addEventListener('click', function () {
        track('partner_click', {
          partner: link.getAttribute('data-partner'),
          slot: link.getAttribute('data-slot') || ''
        });
      });
    });
  }

  function renderPromoBanners() {
    var hosts = $$('[data-promo-slot], [data-wgear-slot]');
    if (!ENABLE_AFFILIATE_BANNERS) {
      /* 심사 기간: 자리 자체를 지워서 배너도 제휴 고지도 여백도 남기지 않는다 */
      hosts.forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
      return;
    }
    PROMO_ITEMS.forEach(function (item) {
      var host = $('[data-promo-slot="' + item.slot + '"]');
      if (host) host.innerHTML = promoHTML(item);
    });
    var wgearHost = $('[data-wgear-slot]');
    if (wgearHost) wgearHost.innerHTML = winterGearHTML();
    initPromoBanners();
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#0F172A;color:#fff;' +
        'border:1px solid #0EA5E9;padding:10px 18px;border-radius:999px;font-size:13px;font-weight:700;z-index:120;' +
        'box-shadow:0 8px 24px rgba(0,0,0,.5);transition:opacity .25s;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.opacity = '0'; }, 1800);
  }

  /* ─────────────── 인게임 한글 검색식 생성기 ───────────────
     포켓몬고 한국어 검색창이 실제로 알아듣는 낱말만 쓴다.
     색이 다른(이로치) · 반짝반짝(럭키) · 전설의 포켓몬 · 환상 · 울트라비스트 · 특별(코스튬)
     · 즐겨찾기 · #(태그) · @기술(특별한 기술) · 일수0-7 · cp-1500 · 0-1공격 · 3-4방어 · 3-4HP */
  var SG_EX = [
    ['star4', '4성(100%)', '!4*'],
    ['shiny', '색이 다른(이로치)', '!색이 다른'],
    ['shadow', '그림자', '!그림자'],
    ['legendary', '전설의 포켓몬', '!전설의 포켓몬'],
    ['mythical', '환상', '!환상'],
    ['ultra', '울트라비스트', '!울트라비스트'],
    ['costume', '코스튬(특별)', '!특별'],
    ['favorite', '즐겨찾기', '!즐겨찾기'],
    ['tagged', '태그 있음(#)', '!#'],
    ['legacy', '특별한 기술(@기술)', '!@기술'],
    ['lucky', '반짝반짝(럭키)', '!반짝반짝']
  ];

  function sgBlankEx() {
    var m = {};
    SG_EX.forEach(function (x) { m[x[0]] = false; });
    return m;
  }

  function sgAllEx() {
    var m = {};
    SG_EX.forEach(function (x) { m[x[0]] = true; });
    return m;
  }

  var SG_PRESETS = [
    {
      id: 'doctor', label: '박사 보내기용',
      note: '100%·이로치·그림자·전설·환상·울트라비스트·코스튬·즐겨찾기·태그·특별한 기술·럭키를 빼고 남긴단다. 여기 나오는 포켓몬이 보내기 후보란다.',
      state: { ex: sgAllEx(), grade: '', days: '', iv: '', cp: '' }
    },
    {
      id: 'pvp', label: '배틀리그 0공격',
      note: '공격은 낮고 방어·HP가 높은 배틀리그형 개체를 찾는단다. CP를 같이 고르면 슈퍼·하이퍼리그 상한 안에 있는 것만 남는단다.',
      state: { ex: sgBlankEx(), grade: '', days: '', iv: '0-1공격&3-4방어&3-4HP', cp: '' }
    },
    {
      id: 'cd', label: '커뮤니티데이 정리',
      note: '오늘 잡은 포켓몬 중에서 100%·이로치·그림자·코스튬·즐겨찾기·태그를 뺀 나머지만 보여 준단다. 커뮤니티데이 마무리에 써 보렴.',
      state: { ex: (function () { var m = sgBlankEx(); m.star4 = 1; m.shiny = 1; m.shadow = 1; m.costume = 1; m.favorite = 1; m.tagged = 1; return m; })(), grade: '', days: '일수0', iv: '', cp: '' }
    },
    {
      id: 'week', label: '최근 7일 잉여 정리',
      note: '일주일 동안 잡은 것 중에서 남길 만한 개체를 빼고 보여 준단다. 대량 보내기 전에 한 번 더 확인하렴.',
      state: { ex: (function () { var m = sgBlankEx(); m.star4 = 1; m.shiny = 1; m.shadow = 1; m.legendary = 1; m.mythical = 1; m.favorite = 1; m.tagged = 1; return m; })(), grade: '', days: '일수0-7', iv: '', cp: '' }
    },
    {
      id: 'shiny', label: '이로치만 모아보기',
      note: '가지고 있는 이로치를 한 번에 보여 준단다. 이로치 체크는 이 사이트 «도감 → 내 이로치»에 저장해 두렴.',
      state: { ex: sgBlankEx(), grade: '', days: '', iv: '', cp: '' , only: '색이 다른' }
    },
    {
      id: 'lucky', label: '럭키 교환 후보',
      note: '반짝반짝(럭키) 포켓몬 중 3~4성만 보여 준단다. 교환으로 개체값을 올릴 후보를 고를 때 써 보렴.',
      state: { ex: sgBlankEx(), grade: '3*,4*', days: '', iv: '', cp: '', only: '반짝반짝' }
    },
    {
      id: 'evolve', label: '도감 신규 진화',
      note: '지금 진화할 수 있고, 진화한 모습이 아직 도감에 없는 포켓몬만 보여 준단다. 도감 채울 때 좋단다.',
      state: { ex: sgBlankEx(), grade: '', days: '', iv: '', cp: '', only: '진화&미등록' }
    }
  ];

  var sgState = { id: 'doctor', ex: sgAllEx(), grade: '', days: '', iv: '', cp: '', only: '' };

  function sgApplyPreset(p) {
    sgState.id = p.id;
    sgState.ex = {};
    SG_EX.forEach(function (x) { sgState.ex[x[0]] = !!p.state.ex[x[0]]; });
    sgState.grade = p.state.grade || '';
    sgState.days = p.state.days || '';
    sgState.iv = p.state.iv || '';
    sgState.cp = p.state.cp || '';
    sgState.only = p.state.only || '';
  }

  function sgBuild() {
    var parts = [];
    if (sgState.only) parts.push(sgState.only);
    if (sgState.grade) parts.push(sgState.grade);
    if (sgState.days) parts.push(sgState.days);
    if (sgState.iv) parts.push(sgState.iv);
    if (sgState.cp) parts.push(sgState.cp);
    SG_EX.forEach(function (x) { if (sgState.ex[x[0]]) parts.push(x[2]); });
    return parts.join('&');
  }

  function sgNote() {
    for (var i = 0; i < SG_PRESETS.length; i++) {
      if (SG_PRESETS[i].id === sgState.id) return SG_PRESETS[i].note;
    }
    return '게임 검색창에 붙여넣으면 조건에 맞는 포켓몬만 남는단다.';
  }

  function renderSg() {
    var codeEl = $('#sg-code'), noteEl = $('#sg-note');
    if (!codeEl) return;
    var code = sgBuild();
    codeEl.textContent = code || '조건을 하나 이상 골라 보렴';
    noteEl.textContent = sgNote();
    $$('#sg-presets .sg-preset').forEach(function (b) {
      var on = b.getAttribute('data-preset') === sgState.id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('#sg-exclude .sg-chip').forEach(function (b) {
      var on = !!sgState.ex[b.getAttribute('data-ex')];
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var g = $('#sg-grade'), d = $('#sg-days'), iv = $('#sg-iv'), cp = $('#sg-cp');
    if (g) g.value = sgState.grade;
    if (d) d.value = sgState.days;
    if (iv) iv.value = sgState.iv;
    if (cp) cp.value = sgState.cp;
  }

  /* 클립보드 복사 — https가 아니거나 권한이 막혀도 되도록 예비 방법을 둔다
     onDone 은 복사가 실제로 끝난 뒤 단추 모양을 바꾸는 데 쓴다(실패하면 부르지 않는다). */
  function copyPlainText(text, okMsg, onDone, failMsg) {
    if (!text) { toast(failMsg || '만들 검색식이 없구나'); return; }
    var done = function () {
      toast(okMsg || '복사했단다');
      if (typeof onDone === 'function') { try { onDone(); } catch (e) { /* 화면 표시 실패는 무시 */ } }
    };
    var legacy = function () {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) done(); else toast(failMsg || '검색식이 길구나. 아래 코드를 길게 눌러 복사해 보렴');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(legacy);
    } else legacy();
  }

  function initSearchGen() {
    var presets = $('#sg-presets');
    var exclude = $('#sg-exclude');
    if (!presets || !exclude) return;

    presets.innerHTML = SG_PRESETS.map(function (p) {
      return '<button class="sg-preset' + (p.id === sgState.id ? ' is-active' : '') + '" type="button" data-preset="' + p.id +
        '" aria-pressed="' + (p.id === sgState.id ? 'true' : 'false') + '">' + p.label + '</button>';
    }).join('');

    exclude.innerHTML = SG_EX.map(function (x) {
      return '<button class="sg-chip" type="button" data-ex="' + x[0] + '" aria-pressed="false">' + x[1] + '</button>';
    }).join('');

    presets.addEventListener('click', function (e) {
      var b = e.target.closest('.sg-preset');
      if (!b) return;
      var id = b.getAttribute('data-preset');
      var p = SG_PRESETS.filter(function (x) { return x.id === id; })[0];
      if (!p) return;
      sgApplyPreset(p);
      renderSg();
      track('searchgen_preset', { preset: id });
    });

    exclude.addEventListener('click', function (e) {
      var b = e.target.closest('.sg-chip');
      if (!b) return;
      var k = b.getAttribute('data-ex');
      sgState.ex[k] = !sgState.ex[k];
      sgState.id = '';
      renderSg();
    });

    [['#sg-grade', 'grade'], ['#sg-days', 'days'], ['#sg-iv', 'iv'], ['#sg-cp', 'cp']].forEach(function (cfg) {
      var el = $(cfg[0]);
      if (!el) return;
      el.addEventListener('change', function () {
        sgState[cfg[1]] = el.value;
        sgState.id = '';
        renderSg();
      });
    });

    var copy = $('#sg-copy');
    if (copy) copy.addEventListener('click', function () {
      copyPlainText(sgBuild(), '검색식을 복사했단다. 게임 검색창에 붙여넣어 보렴');
      track('searchgen_copy', { preset: sgState.id || 'custom' });
    });

    renderSg();
  }

  /* ─────────────── 일정 맞춤형 '박스 정리 검색식' (일정 탭) ───────────────
     지금 시즌·이번 주 이벤트에 맞춰 바로 복사해 쓰는 검색식을 일정 탭 맨 위에 둔다.
     문법은 위 한글 검색식 생성기(SG_EX)와 똑같은 한국어 낱말만 쓴다 —
     0*~4* 개체값 · 일수0(오늘 잡은 것) · &(그리고) · ,(또는) · !(바로 뒤 한 낱말 빼기)
     · 색이 다른 · 반짝반짝 · 전설의 포켓몬 · 환상 · 울트라비스트 · 그림자 · 특별 · 즐겨찾기 · #(태그) · @기술
     '!'(빼기)는 바로 뒤 한 낱말에만 걸리므로 뺄 것은 하나씩 &! 로 잇는다. */
  var ES_PAGE_CLEAN = ['shiny', 'lucky', 'legendary', 'mythical', 'ultra', 'shadow', 'costume', 'favorite', 'legacy', 'tagged'];
  /* 이벤트 주인공 한 종만 골라낼 때 — 전설·환상·울트라비스트로 빼면 정작 그 이벤트 포켓몬까지 걸러진다 */
  var ES_PAGE_SPOT = ['shiny', 'lucky', 'shadow', 'costume', 'favorite', 'tagged'];

  var ES_BASE = {
    clean: { species: '', grade: '0*,1*,2*', days: '', iv: '', ex: ES_PAGE_CLEAN },
    today: { species: '', grade: '0*,1*,2*', days: '일수0', iv: '', ex: ES_PAGE_CLEAN },
    low: { species: '', grade: '0*,1*,2*', days: '', iv: '', ex: ES_PAGE_SPOT },
    pvp: { species: '', grade: '', days: '', iv: '0-1공격&3-4방어&3-4HP', ex: [] }
  };

  /* 일정 탭에 카드로 펼치는 4가지 */
  var ES_PRESETS = [
    {
      id: 'bulk', icon: 'box', base: 'clean',
      short: '대량포획 0~2성', whenShort: '박스가 꽉 찼을 때',
      title: '대량포획 0~2성 박사행',
      when: '박스가 꽉 찼을 때 · 가장 넓게',
      picks: '개체값 <b>0~2성</b>만 남겨 박사에게 보낼 후보를 모은단다.',
      protect: '이로치(색이 다른)·럭키(반짝반짝)·전설·환상·울트라비스트·그림자·코스튬(특별)·즐겨찾기·태그(#)·특별한 기술(@기술) 개체는 <b>자동으로 빠진단다</b>.'
    },
    {
      id: 'today', icon: 'clock', base: 'today',
      short: '오늘 잡은 0~2성', whenShort: '사냥 마칠 때',
      title: '오늘 잡은 0~2성 빠른 정리',
      when: '오늘 사냥을 마칠 때',
      picks: '오늘(24시간 안에) 잡은 것 중 <b>0~2성</b>만 남긴단다.',
      protect: '이로치·럭키·전설·환상·울트라비스트·그림자·코스튬·즐겨찾기·태그(#)·특별한 기술 개체는 <b>자동으로 빠진단다</b>. 어제 잡은 건 검색에 나오지 않으니 안전하단다.'
    },
    {
      id: 'cd', icon: 'box', base: 'today',
      short: '커뮤니티데이 0~2성', whenShort: '12/12~13',
      title: '커뮤니티 데이 0~2성 정리',
      when: '12/12(토)·12/13(일) 14~17시 커뮤니티 데이 직후',
      picks: '오늘 잡은 것 중 <b>0~2성</b>만 남긴단다. 이벤트 포켓몬이 여러 종이라 종은 골라 넣지 않은단다.',
      protect: '이로치·럭키·전설·환상·울트라비스트·그림자·코스튬·즐겨찾기·태그(#)·특별한 기술 개체는 <b>자동으로 빠진단다</b>. 진화용으로 남길 종은 즐겨찾기나 태그로 먼저 묶어 두렴.'
    },
    {
      id: 'pvp', icon: 'chart', base: 'pvp',
      short: '배틀리그 개체', whenShort: '1,500·2,500 후보',
      title: '배틀리그 개체만 골라내기',
      when: '슈퍼리그(1,500)·하이퍼리그(2,500) 후보 찾기',
      picks: '공격 <b>0~1</b>·방어 <b>3~4</b>·HP <b>3~4</b>인 배틀리그형 개체값만 골라낸단다.',
      protect: '여기서는 <b>아무것도 빼지 않는다</b>. 보낼 것을 고르는 검색식이 아니라, 강화할 후보를 눈으로 고르는 검색식이란다.'
    }
  ];

  /* SG_EX 의 한국어 낱말 표를 그대로 빌려 쓴다(표기를 한 곳에서만 관리) */
  function esExToken(key) {
    for (var i = 0; i < SG_EX.length; i++) if (SG_EX[i][0] === key) return SG_EX[i][2];
    return '';
  }

  function esSpecOf(p) {
    var b = ES_BASE[p.base] || ES_BASE.clean;
    return {
      species: p.species || b.species || '',
      grade: p.grade != null ? p.grade : b.grade,
      days: p.days != null ? p.days : b.days,
      iv: p.iv != null ? p.iv : b.iv,
      ex: p.ex || b.ex || []
    };
  }

  function esCode(spec) {
    var parts = [];
    if (spec.species) parts.push(spec.species);
    if (spec.grade) parts.push(spec.grade);
    if (spec.days) parts.push(spec.days);
    if (spec.iv) parts.push(spec.iv);
    (spec.ex || []).forEach(function (k) {
      var t = esExToken(k);
      if (t) parts.push(t);
    });
    return parts.join('&');
  }

  function escHTML(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function esPresetById(id) {
    for (var i = 0; i < ES_PRESETS.length; i++) if (ES_PRESETS[i].id === id) return ES_PRESETS[i];
    return null;
  }

  /* 일정 카드의 searchPreset — 문자열이면 위 카드 프리셋 id, 객체면 { base, species, label } */
  function resolveEventPreset(ev) {
    if (!ev || !ev.searchPreset) return null;
    var raw = ev.searchPreset;
    if (typeof raw === 'string') {
      var p = esPresetById(raw);
      if (!p) return null;
      return { id: p.id, code: esCode(esSpecOf(p)), label: p.title };
    }
    if (typeof raw !== 'object') return null;
    var base = ES_BASE[raw.base];
    if (!base) return null;
    var spec = {
      species: raw.species || '',
      grade: raw.grade != null ? raw.grade : base.grade,
      days: raw.days != null ? raw.days : base.days,
      iv: raw.iv != null ? raw.iv : base.iv,
      ex: raw.ex || base.ex
    };
    return {
      id: raw.id || ('ev-' + (raw.base || 'clean') + (raw.species ? '-' + raw.species : '')),
      code: esCode(spec),
      label: raw.label || '정리 검색식'
    };
  }

  function esCopy(code, opts) {
    if (!code) { toast('복사할 검색식이 없구나'); return; }
    var o = opts || {};
    var btn = o.btn;
    copyPlainText(code, '복사됨! 게임 검색창에 붙여넣어 보렴', function () {
      if (!btn) return;
      btn.classList.add('is-copied');
      /* 칩형 단추는 안쪽 '복사' 표시만 바꾸고, 일반 단추는 글자 전체를 바꾼다 */
      var mark = btn.querySelector('.evp-chip-copy');
      var target = mark || btn;
      var before = target.innerHTML;
      target.innerHTML = mark ? '✓' : '✓ 복사됨!';
      setTimeout(function () {
        btn.classList.remove('is-copied');
        target.innerHTML = before;
      }, 1600);
    });
    track('copy_search_preset', {
      preset_id: o.presetId || '',
      source: o.source || 'events_panel',
      event_id: o.eventId || ''
    });
  }

  /* 일정 탭의 검색식 카드 — 제목·상황 한 줄만 두고 누르면 바로 복사되는 칩 */
  function esCardHTML(p) {
    var code = esCode(esSpecOf(p));
    /* 꼬시레처럼 주인공 포켓몬이 있는 칩은 실제 스프라이트, 나머지는 게임풍 아이콘 */
    var mark = p.sprite
      ? '<img class="evp-chip-sprite" src="' + SPRITE(p.sprite) + '" alt="" loading="lazy" width="22" height="22" ' +
        'onerror="__spriteFallback(this)||(this.style.visibility=\'hidden\')">'
      : uiIco(p.icon || 'ball');
    return '<button class="evp-chip" type="button" data-es-copy="' + p.id + '" title="' + escHTML(code) + '">' +
      '<span class="evp-chip-emoji" aria-hidden="true">' + mark + '</span>' +
      '<span class="evp-chip-body">' +
        '<span class="evp-chip-title">' + p.short + '</span>' +
        '<span class="evp-chip-when">' + p.whenShort + '</span>' +
      '</span>' +
      '<span class="evp-chip-copy" aria-hidden="true">' + uiIco('copy') + '<span class="cp-t">복사</span></span>' +
    '</button>';
  }

  function renderEventPresets() {
    var grid = $('#evp-grid');
    if (!grid) return;
    grid.innerHTML = ES_PRESETS.map(esCardHTML).join('');
  }

  function initEventPresets() {
    renderEventPresets();
    var grid = $('#evp-grid');
    if (!grid) return;
    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-es-copy]');
      if (!btn) return;
      var p = esPresetById(btn.getAttribute('data-es-copy'));
      if (!p) return;
      esCopy(esCode(esSpecOf(p)), { btn: btn, presetId: p.id, source: 'events_panel' });
    });
  }

  /* ─────────────── 내 이로치 도감 달성률 (도감 탭 맨 위) ───────────────
     이미 있는 '내 이로치 체크'(pgoHub.myShiny.v1)를 data/pokedex.js 에서 이로치가 나온 종 수로
     나눠 수집률을 보여 준다. 세대별 게이지는 기본으로 접혀 있어 도감 첫 화면을 가리지 않고,
     넓은 화면에서만 펼친 채로 시작한다. */
  var SHINY_GENS = [
    { no: 1, ko: '관동', from: 1, to: 151 },
    { no: 2, ko: '성도', from: 152, to: 251 },
    { no: 3, ko: '호연', from: 252, to: 386 },
    { no: 4, ko: '신오', from: 387, to: 493 },
    { no: 5, ko: '하나', from: 494, to: 649 },
    { no: 6, ko: '칼로스', from: 650, to: 721 },
    { no: 7, ko: '알로라', from: 722, to: 809 },
    { no: 8, ko: '가라르', from: 810, to: 905 },
    { no: 9, ko: '팔데아', from: 906, to: 1025 }
  ];
  var shinyReleasedSet = null;

  function shinyReleased() {
    if (shinyReleasedSet) return shinyReleasedSet;
    shinyReleasedSet = {};
    /* 폼은 기본 종 칸에 모아 세므로 달성률에서는 뺀다 */
    DEX.forEach(function (p) { if (p.sh && !p.b) shinyReleasedSet[p.id] = 1; });
    return shinyReleasedSet;
  }

  function shinyTrackStats() {
    var rel = shinyReleased();
    var total = 0, owned = 0, extra = 0;
    Object.keys(rel).forEach(function (id) {
      total++;
      if (myShiny[id]) owned++;
    });
    Object.keys(myShiny).forEach(function (id) { if (!rel[id]) extra++; });
    var gens = SHINY_GENS.map(function (g) {
      var t = 0, o = 0;
      Object.keys(rel).forEach(function (id) {
        var n = Number(id);
        if (n < g.from || n > g.to) return;
        t++;
        if (myShiny[id]) o++;
      });
      return { no: g.no, ko: g.ko, total: t, owned: o };
    });
    return { total: total, owned: owned, extra: extra, gens: gens };
  }

  function shinyPctText(owned, total) {
    if (!total) return '0%';
    var pct = owned / total * 100;
    if (pct > 0 && pct < 0.1) return '0.1%';
    return String(Math.round(pct * 10) / 10) + '%';
  }

  function renderShinyTrack() {
    var box = $('#shiny-track');
    if (!box) return;
    var s = shinyTrackStats();
    var pct = s.total ? s.owned / s.total * 100 : 0;

    var own = $('#st-owned'), tot = $('#st-total'), pctEl = $('#st-pct');
    if (own) own.textContent = num(s.owned);
    if (tot) tot.textContent = num(s.total);
    if (pctEl) pctEl.textContent = shinyPctText(s.owned, s.total);

    var fill = $('#st-fill');
    if (fill) fill.style.width = Math.max(pct, s.owned ? 1.5 : 0).toFixed(1) + '%';
    var track = $('#st-track');
    if (track) track.setAttribute('aria-valuenow', String(Math.round(pct)));

    var hint = $('#st-hint');
    if (hint) {
      hint.textContent = s.owned >= s.total && s.total
        ? '이로치가 나온 종을 모두 채웠구나!'
        : (s.total ? '이로치가 나온 ' + num(s.total) + '종 기준이란다' : '도감 데이터를 불러오는 중이란다');
    }

    var noted = $('#st-note');
    if (noted) {
      noted.hidden = !s.extra;
      noted.textContent = s.extra ? '이로치가 아직 안 나온 종에 체크한 ' + s.extra + '종은 달성률에서 뺐단다.' : '';
    }

    var sum = $('#st-gens-sum');
    if (sum) {
      var done = s.gens.filter(function (g) { return g.total > 0 && g.owned >= g.total; }).length;
      sum.textContent = '완료 ' + done + ' / ' + s.gens.length + '세대';
    }

    var list = $('#st-gen-list');
    if (list) {
      list.innerHTML = s.gens.map(function (g) {
        var gp = g.total ? g.owned / g.total * 100 : 0;
        var done = g.total > 0 && g.owned >= g.total;
        return '<div class="st-gen' + (done ? ' is-done' : '') + '">' +
          '<span class="st-gen-name"><b>' + g.no + '세대</b> ' + g.ko + '</span>' +
          '<span class="st-gen-bar"><span style="width:' + Math.max(gp, g.owned ? 2 : 0).toFixed(1) + '%"></span></span>' +
          '<span class="st-gen-num"><b>' + num(g.owned) + '</b>/' + num(g.total) + '</span>' +
        '</div>';
      }).join('');
    }
  }

  function shinyBackupCode() {
    var ids = Object.keys(myShiny).map(Number).filter(function (n) { return n > 0; })
      .sort(function (a, b) { return a - b; });
    return 'PGO-SHINY-1:' + ids.join(',');
  }

  /* 백업 코드에서 도감번호만 뽑는다 — 앞머리 표시가 없거나 [1,4,7] 처럼 붙여도 읽는다 */
  function shinyParseCode(raw) {
    var s = String(raw || '').trim();
    if (!s) return null;
    var cut = s.indexOf(':');
    var body = cut >= 0 ? s.slice(cut + 1) : s;
    var ids = body.split(/[^0-9]+/).filter(Boolean).map(Number)
      .filter(function (n) { return n > 0 && n <= 1100; });
    return ids.length ? ids : null;
  }

  function initShinyTrack() {
    var box = $('#shiny-track');
    if (!box) return;
    renderShinyTrack();

    var wrap = $('#st-gens-wrap');
    if (wrap) {
      try { wrap.open = window.matchMedia('(min-width: 720px)').matches; }
      catch (e) { wrap.open = false; }
    }

    /* 한 줄 콤팩트 바 — 기본은 접힘, «펼치기»를 눌렀을 때만 세대별 달성률·백업/복원 */
    var stToggle = $('#st-toggle'), stDetail = $('#st-detail');
    if (stToggle && stDetail) {
      stToggle.addEventListener('click', function () {
        var open = stToggle.getAttribute('aria-expanded') === 'true';
        stToggle.setAttribute('aria-expanded', open ? 'false' : 'true');
        stDetail.hidden = open;
        box.classList.toggle('is-open', !open);
        var label = stToggle.querySelector('.st-toggle-label');
        if (label) label.textContent = open ? '펼치기' : '접기';
        track('shiny_track_toggle', { open: !open });
      });
    }

    var codeRow = $('#st-code-row'), codeInput = $('#st-code-input');
    var codeBtn = $('#st-code-go'), codeX = $('#st-code-x'), note = $('#st-note');

    function hideCode() {
      if (codeRow) codeRow.hidden = true;
      if (note) { note.hidden = true; note.textContent = ''; }
    }

    function showCode(code, msg, editable) {
      if (!codeRow || !codeInput) return;
      codeRow.hidden = false;
      codeInput.value = code || '';
      codeInput.readOnly = !editable;
      if (note) { note.hidden = !msg; note.textContent = msg || ''; }
      if (editable) { try { codeInput.focus(); codeInput.select(); } catch (e) { /* 포커스 실패는 무시 */ } }
    }

    var backup = $('#st-backup');
    if (backup) backup.addEventListener('click', function () {
      if (!shinyCount()) {
        toast('아직 체크한 이로치가 없구나. 도감 상세에서 하나 체크하고 다시 눌러 보렴');
        return;
      }
      var code = shinyBackupCode();
      showCode(code, '백업 코드를 만들었단다. 다른 기기에서도 이 코드로 되살릴 수 있구나.', false);
      copyPlainText(code, '백업 코드를 복사했단다', null, '복사가 막혔구나. 코드를 길게 눌러 직접 복사하렴');
      track('shiny_backup', { count: shinyCount() });
    });

    var restore = $('#st-restore');
    if (restore) restore.addEventListener('click', function () {
      showCode('', '아래 칸에 백업 코드를 붙여넣고 «복원»을 누르렴. 지금 체크와 합쳐진단다.', true);
    });

    if (codeBtn) codeBtn.addEventListener('click', function () {
      var ids = shinyParseCode(codeInput ? codeInput.value : '');
      if (!ids) { toast('백업 코드를 알아보지 못했구나. 코드를 그대로 붙여넣어 보렴'); return; }
      var add = 0;
      ids.forEach(function (id) { if (!myShiny[id]) { myShiny[id] = 1; add++; } });
      shinySave();
      renderDex();
      if (add) toast(add + '종을 더했단다');
      else toast('이미 다 들어 있는 코드란다');
      hideCode();
      track('shiny_restore', { added: add, total: shinyCount() });
    });

    if (codeX) codeX.addEventListener('click', hideCode);
  }

  /* ─────────────── 내 배틀 파티 3마리 약점 진단 ─────────────── */
  var partyState = { league: '1500', mons: [null, null, null], lists: [[], [], []], active: [-1, -1, -1] };

  function partySlotHTML(i) {
    return '<div class="party-slot" data-slot="' + i + '">' +
      '<span class="ps-no">' + (i + 1) + '</span>' +
      '<div class="iv-search ps-search">' +
        '<label class="iv-search-box" for="party-q-' + i + '">' +
          '<span class="iv-search-icon" aria-hidden="true">' + uiIco('search') + '</span>' +
          '<input type="search" id="party-q-' + i + '" class="iv-input" autocomplete="off" spellcheck="false"' +
            ' placeholder="' + (i === 0 ? '이름 · 초성 · 도감번호 (예: 마릴, 184)' : '포켓몬 ' + (i + 1) + ' (선택)') + '"' +
            ' aria-label="파티 ' + (i + 1) + '번째 포켓몬 검색">' +
        '</label>' +
        '<ul class="iv-suggest" id="party-sug-' + i + '" hidden></ul>' +
      '</div>' +
      '<div class="ps-picked" id="party-pick-' + i + '" hidden></div>' +
    '</div>';
  }

  function renderPartySlots() {
    var wrap = $('#party-slots');
    if (!wrap) return;
    wrap.innerHTML = [0, 1, 2].map(partySlotHTML).join('');
    [0, 1, 2].forEach(renderPartyPicked);
  }

  function renderPartyPicked(i) {
    var box = $('#party-pick-' + i);
    var input = $('#party-q-' + i);
    if (!box) return;
    var search = input && input.closest('.ps-search') ? input.closest('.ps-search') : null;
    var p = partyState.mons[i];
    if (!p) {
      box.hidden = true;
      box.innerHTML = '';
      if (search) search.hidden = false;
      if (input) input.hidden = false;
      return;
    }
    if (search) search.hidden = true;
    box.hidden = false;
    box.innerHTML = monSpriteHTML(p.id, 'ps-sprite', 40) +
      '<span class="ps-name">' + p.n + '</span>' +
      '<span class="ps-types">' + p.t.map(function (t) {
        return '<span class="type-chip" style="background:' + PGO.typeColor(t) + ';color:' + PGO.typeText(t) + '">' + PGO.typeKo(t) + '</span>';
      }).join('') + '</span>' +
      '<button class="ps-clear" type="button" data-party-clear="' + i + '" aria-label="' + p.n + ' 빼기">✕</button>';
  }

  function partySuggest(i, raw) {
    var sug = $('#party-sug-' + i);
    if (!sug) return;
    var q = String(raw || '').trim();
    if (!q) { sug.hidden = true; sug.innerHTML = ''; partyState.lists[i] = []; return; }
    partyState.lists[i] = dexSearch(q, 8);
    partyState.active[i] = 0;
    if (!partyState.lists[i].length) {
      sug.innerHTML = '<li class="iv-sug-empty">검색 결과가 없구나. 이름·초성·도감번호로 다시 찾아보렴.</li>';
      sug.hidden = false;
      return;
    }
    sug.innerHTML = partyState.lists[i].map(function (p, idx) {
      return '<li><button class="iv-sug' + (idx === 0 ? ' is-active' : '') + '" type="button" data-party-pick="' + i + '" data-party-dex="' + p.id + '">' +
        monSpriteHTML(p.id, 'iv-sug-sprite', 32) +
        '<span class="iv-sug-no">' + dexNoOf(p) + '</span>' +
        '<span class="iv-sug-name">' + p.n + '</span>' +
        '<span class="iv-sug-types">' + p.t.map(function (t) { return PGO.typeKo(t); }).join('·') + '</span>' +
      '</button></li>';
    }).join('');
    sug.hidden = false;
  }

  function partyPick(i, id) {
    var p = DEX.filter(function (x) { return x.id === Number(id); })[0];
    if (!p) return;
    partyState.mons[i] = p;
    partyState.active[i] = -1;
    var q = $('#party-q-' + i);
    var sug = $('#party-sug-' + i);
    if (q) { q.value = p.n; q.hidden = true; }
    if (sug) { sug.hidden = true; sug.innerHTML = ''; }
    renderPartyPicked(i);
    renderPartyResult();
    track('party_pick', { slot: i + 1, pokemon: p.n, dex_id: p.id, league: partyState.league });
  }

  function partyClear(i) {
    partyState.mons[i] = null;
    var input = $('#party-q-' + i);
    if (input) { input.value = ''; input.hidden = false; }
    renderPartyPicked(i);
    renderPartyResult();
  }

  function partyAnalyze(mons) {
    var def = {};
    PGO.TYPES.forEach(function (t) { def[t.id] = { id: t.id, ko: t.ko, count: 0, max: 0, who: [] }; });
    mons.forEach(function (m) {
      PGO.defenseTable(m.t).forEach(function (r) {
        if (r.mult > 1.001) {
          var d = def[r.type];
          d.count++;
          if (r.mult > d.max) d.max = r.mult;
          d.who.push(m.n);
        }
      });
    });
    var need = mons.length >= 2 ? 2 : 1;
    var weak = Object.keys(def).map(function (k) { return def[k]; })
      .filter(function (d) { return d.count >= need; })
      .sort(function (a, b) { return b.count - a.count || b.max - a.max; });

    var covered = {};
    mons.forEach(function (m) {
      m.t.forEach(function (at) {
        PGO.TYPES.forEach(function (dt) { if (PGO.single(at, dt.id) > 1.001) covered[dt.id] = 1; });
      });
    });
    var uncovered = PGO.TYPES.filter(function (t) { return !covered[t.id]; });

    var tier = PVP_TIER[partyState.league] || [];
    var threats = [];
    var mine = {};
    mons.forEach(function (m) { mine[m.n] = 1; });
    tier.forEach(function (r) {
      if (mine[r.n]) return;
      var ourBest = 0;
      mons.forEach(function (m) {
        m.t.forEach(function (at) { if (PGO.multi(at, r.t) > ourBest) ourBest = PGO.multi(at, r.t); });
      });
      var hits = 0, theirBest = 0;
      r.t.forEach(function (tt) {
        var best = 0;
        mons.forEach(function (m) { if (PGO.multi(tt, m.t) > best) best = PGO.multi(tt, m.t); });
        if (best > 1.001) { hits++; if (best > theirBest) theirBest = best; }
      });
      var score = (ourBest < 1.6 ? 2 : 0) + hits + (theirBest > 2.5 ? 1 : 0);
      if (score >= 3) threats.push({ r: r, ourBest: ourBest, hits: hits, theirBest: theirBest, score: score });
    });
    threats.sort(function (a, b) { return b.score - a.score || a.r.r - b.r.r; });

    return { weak: weak, uncovered: uncovered, threats: threats.slice(0, 4), coveredCount: 18 - uncovered.length };
  }

  function renderPartyResult() {
    var box = $('#party-result');
    if (!box) return;
    var mons = partyState.mons.filter(Boolean);
    if (!mons.length) {
      box.innerHTML = '<p class="iv-empty">3마리를 넣으면 약점 타입·못 찌르는 타입·주의할 상대를 진단해 준단다.</p>';
      return;
    }
    var a = partyAnalyze(mons);

    var weakHTML = a.weak.length ? a.weak.map(function (d) {
      return '<span class="party-chip is-weak">' +
        '<span class="type-chip" style="background:' + PGO.typeColor(d.id) + ';color:' + PGO.typeText(d.id) + '">' + d.ko + '</span>' +
        '<b>' + d.count + '/' + mons.length + '마리</b></span>';
    }).join('') : '<span class="party-none">2마리 이상 같이 약한 타입은 없단다.</span>';

    var uncHTML = a.uncovered.length ? a.uncovered.map(function (t) {
      return '<span class="type-chip" style="background:' + PGO.typeColor(t.id) + ';color:' + PGO.typeText(t.id) + '">' + PGO.typeKo(t.id) + '</span>';
    }).join('') : '<span class="party-none">18개 타입을 모두 1.6배로 찌를 수 있단다.</span>';

    var threatHTML = a.threats.length ? a.threats.map(function (t) {
      var reasons = [];
      if (t.ourBest < 1.6) reasons.push('1.6배로 못 찌름');
      if (t.hits) reasons.push('우리 ' + t.hits + '마리에 약점');
      if (t.theirBest > 2.5) reasons.push('우리 쪽에 2.56배');
      return '<div class="threat-row">' +
        monSpriteHTML(t.r.n, 'threat-sprite', 36) +
        '<div class="threat-body">' +
          '<p class="threat-name">' + t.r.n + ' <span class="role-chip">' + t.r.role + '</span></p>' +
          '<p class="threat-reason">' + reasons.join(' · ') + '</p>' +
        '</div>' +
        '<span class="threat-types">' + t.r.t.map(function (tt) {
          return '<span class="type-chip" style="background:' + PGO.typeColor(tt) + ';color:' + PGO.typeText(tt) + '">' + PGO.typeKo(tt) + '</span>';
        }).join('') + '</span>' +
      '</div>';
    }).join('') : '<p class="party-none">이 리그 TOP 30에서는 눈에 띄는 위협이 없단다.</p>';

    var summary = '이 조합은 ' +
      (a.weak.length ? '<b>' + a.weak.slice(0, 3).map(function (d) { return d.ko; }).join('·') + '</b>에 약하고, ' : '') +
      (a.uncovered.length ? '<b>' + a.uncovered.length + '개 타입</b>을 못 찐단다.' : '18개 타입을 모두 찌를 수 있단다.');

    box.innerHTML = '<p class="party-summary">' + summary + (mons.length < 3 ? ' <span class="party-tip">(' + (3 - mons.length) + '마리 더 넣으면 더 정확해진단다)</span>' : '') + '</p>' +
      '<div class="party-block"><h4 class="party-h">방어 약점 — 두 마리 이상 같이 약한 타입</h4><div class="party-chips">' + weakHTML + '</div></div>' +
      '<div class="party-block"><h4 class="party-h">공격 커버리지 — 자속으로 못 찌르는 타입 (' + (18 - a.coveredCount) + '개)</h4><div class="party-chips">' + uncHTML + '</div></div>' +
      '<div class="party-block"><h4 class="party-h">주의할 상위 메타</h4><div class="threat-list">' + threatHTML + '</div></div>';
  }

  function initParty() {
    var wrap = $('#party-slots');
    if (!wrap) return;
    renderPartySlots();

    var league = $('#party-league');
    if (league) league.addEventListener('click', function (e) {
      var b = e.target.closest('.seg');
      if (!b) return;
      $$('.seg', league).forEach(function (x) { x.classList.remove('is-active'); });
      b.classList.add('is-active');
      partyState.league = b.getAttribute('data-party-lg');
      renderPartyResult();
      track('party_league', { league: partyState.league });
      /* 티어 목록도 같은 리그로 바꿔 두면 두 목록이 엇갈리지 않는다 */
      if (tierState.lg !== partyState.league) {
        tierState.lg = partyState.league;
        $$('#tier-league .seg').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-lg') === tierState.lg);
        });
        renderTier();
      }
    });

    wrap.addEventListener('input', function (e) {
      var input = e.target.closest('.iv-input');
      if (!input) return;
      var i = Number(input.id.replace('party-q-', ''));
      partySuggest(i, input.value);
    });

    wrap.addEventListener('keydown', function (e) {
      var input = e.target.closest('.iv-input');
      if (!input) return;
      var i = Number(input.id.replace('party-q-', ''));
      var list = partyState.lists[i] || [];
      if (e.key === 'Enter') {
        if (!list.length) return;
        e.preventDefault();
        partyPick(i, (list[partyState.active[i] >= 0 ? partyState.active[i] : 0] || list[0]).id);
      } else if (e.key === 'Escape') {
        var sug = $('#party-sug-' + i);
        if (sug) sug.hidden = true;
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!list.length) return;
        e.preventDefault();
        var n = list.length;
        partyState.active[i] = ((partyState.active[i] + (e.key === 'ArrowDown' ? 1 : -1)) + n) % n;
        $$('#party-sug-' + i + ' .iv-sug').forEach(function (b, idx) {
          b.classList.toggle('is-active', idx === partyState.active[i]);
        });
      }
    });

    wrap.addEventListener('click', function (e) {
      var pick = e.target.closest('[data-party-dex]');
      if (pick) {
        partyPick(Number(pick.getAttribute('data-party-pick')), Number(pick.getAttribute('data-party-dex')));
        return;
      }
      var clear = e.target.closest('[data-party-clear]');
      if (clear) partyClear(Number(clear.getAttribute('data-party-clear')));
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.party-slot')) {
        [0, 1, 2].forEach(function (i) {
          var sug = $('#party-sug-' + i);
          if (sug) sug.hidden = true;
        });
      }
    });

    renderPartyResult();
  }

  /* ─────────────── 내 레이드 덱 6마리 빈틈 진단 ───────────────
     주력 딜러 6마리를 넣으면 (1) 18타입 중 못 찌르는 타입, (2) 지금·곧 시작하는 보스 커버리지,
     (3) 가장 큰 빈틈을 메울 딜러를 짚어 준다. 넣은 덱은 이 브라우저에만 저장한다. */
  var LS_KEY_DECK = 'pgoHub.myRaidDeck.v1';
  var DECK_MAX = 6;
  var deckState = { mons: [], lists: [], active: -1 };
  var deckQuickCache = null;

  (function deckLoad() {
    var arr = lsGet(LS_KEY_DECK, []);
    if (Object.prototype.toString.call(arr) !== '[object Array]') return;
    arr.forEach(function (m) {
      if (deckState.mons.length >= DECK_MAX) return;
      if (!m || !m.n || !m.t || !m.t.length) return;
      deckState.mons.push({
        n: String(m.n),
        t: m.t.slice(0, 2),
        id: Number(m.id) || dexIdOfName(m.n)
      });
    });
  })();

  function deckSave() { lsSet(LS_KEY_DECK, deckState.mons); }

  /* 자주 쓰는 레이드 딜러 — 추천 카운터 데이터에 많이 나오는 순서 */
  function deckQuickNames() {
    if (deckQuickCache) return deckQuickCache;
    var cnt = {};
    Object.keys(RAID_TOP).forEach(function (k) {
      (RAID_TOP[k] || []).forEach(function (c) { cnt[c.n] = (cnt[c.n] || 0) + 1; });
    });
    deckQuickCache = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 8);
    return deckQuickCache;
  }

  function renderDeckSlots() {
    var wrap = $('#deck-slots');
    if (!wrap) return;
    var html = '';
    for (var i = 0; i < DECK_MAX; i++) {
      var m = deckState.mons[i];
      html += m
        ? '<button class="deck-slot is-on" type="button" data-deck-clear="' + i + '" aria-label="' + m.n + ' 덱에서 빼기">' +
            monSpriteHTML(m.id || m.n, 'deck-sprite', 40) +
            '<span class="ds-name">' + m.n + '</span>' +
            '<span class="ds-x" aria-hidden="true">✕</span>' +
          '</button>'
        : '<span class="deck-slot is-empty"><span class="ds-plus" aria-hidden="true">+</span>' +
            '<span class="ds-name">' + (i + 1) + '번</span></span>';
    }
    wrap.innerHTML = html;

    var n = deckState.mons.length;
    var cnt = $('#deck-n');
    if (cnt) cnt.textContent = n;
    var left = $('#deck-left');
    if (left) {
      left.textContent = n >= DECK_MAX
        ? '· 가득 찼단다. 하나를 누르면 뺄 수 있구나'
        : '· ' + (DECK_MAX - n) + '자리 남았단다';
    }
  }

  function renderDeckQuick() {
    var wrap = $('#deck-quick');
    if (!wrap) return;
    wrap.innerHTML = '<span class="dk-quick-label">자주 쓰는 딜러</span>' + deckQuickNames().map(function (n) {
      var id = dexIdOfName(n);
      return '<button class="dk-quick" type="button" data-deck-quick="' + n + '">' +
        (id ? monSpriteHTML(id, 'dk-quick-sprite', 24) : '') + '<span>' + n + '</span></button>';
    }).join('');
  }

  function deckSuggest(raw) {
    var sug = $('#deck-sug');
    if (!sug) return;
    var q = String(raw || '').trim();
    if (!q) { sug.hidden = true; sug.innerHTML = ''; deckState.lists = []; deckState.active = -1; return; }
    deckState.lists = dexSearch(q, 8);
    deckState.active = 0;
    if (!deckState.lists.length) {
      sug.innerHTML = '<li class="iv-sug-empty">검색 결과가 없구나. 이름·초성·도감번호로 다시 찾아보렴.</li>';
      sug.hidden = false;
      return;
    }
    sug.innerHTML = deckState.lists.map(function (p, idx) {
      return '<li><button class="iv-sug' + (idx === 0 ? ' is-active' : '') + '" type="button" data-deck-dex="' + p.id + '">' +
        monSpriteHTML(p.id, 'iv-sug-sprite', 32) +
        '<span class="iv-sug-no">' + dexNoOf(p) + '</span>' +
        '<span class="iv-sug-name">' + p.n + '</span>' +
        '<span class="iv-sug-types">' + p.t.map(function (t) { return PGO.typeKo(t); }).join('·') + '</span>' +
      '</button></li>';
    }).join('');
    sug.hidden = false;
  }

  function deckAdd(mon) {
    if (!mon || !mon.n || !mon.t || !mon.t.length) return false;
    if (deckState.mons.length >= DECK_MAX) { toast('6마리가 이미 가득 찼단다. 하나를 눌러 빼고 넣으렴'); return false; }
    if (deckState.mons.some(function (m) { return m.n === mon.n; })) { toast('이미 덱에 들어 있는 포켓몬이란다'); return false; }
    deckState.mons.push(mon);
    deckSave();
    renderDeckSlots();
    renderDeckResult();
    track('raid_deck_add', { pokemon: mon.n, dex_id: mon.id || 0, size: deckState.mons.length });
    return true;
  }

  function deckRemove(i) {
    if (i < 0 || i >= deckState.mons.length) return;
    var out = deckState.mons.splice(i, 1)[0];
    deckSave();
    renderDeckSlots();
    renderDeckResult();
    track('raid_deck_remove', { pokemon: out && out.n ? out.n : '', size: deckState.mons.length });
  }

  function deckPick(id) {
    var p = DEX.filter(function (x) { return x.id === Number(id); })[0];
    if (!p) return;
    if (!deckAdd({ n: p.n, t: p.t.slice(0, 2), id: p.id })) return;
    var q = $('#deck-q');
    if (q) q.value = '';
    var sug = $('#deck-sug');
    if (sug) { sug.hidden = true; sug.innerHTML = ''; }
    deckState.lists = [];
    deckState.active = -1;
  }

  /* 메가·그림자 표기처럼 도감에 이름이 없는 딜러는 추천 카운터 데이터의 타입을 그대로 쓴다 */
  function deckAddByName(name) {
    var p = DEX.filter(function (x) { return x.n === name; })[0];
    if (p) return deckAdd({ n: p.n, t: p.t.slice(0, 2), id: p.id });
    var found = null;
    Object.keys(RAID_TOP).some(function (k) {
      return (RAID_TOP[k] || []).some(function (c) { if (c.n === name) { found = c; return true; } return false; });
    });
    if (!found) return false;
    return deckAdd({ n: name, t: (found.t || []).slice(0, 2), id: dexIdOfName(name) });
  }

  /* 18타입 커버리지 — 내 덱 각자의 자속 타입으로 1.6배 이상 찌를 수 있는가 */
  function deckCoverage() {
    var cov = {};
    PGO.TYPES.forEach(function (t) { cov[t.id] = { id: t.id, ko: t.ko, who: [] }; });
    deckState.mons.forEach(function (m) {
      (m.t || []).forEach(function (at) {
        PGO.TYPES.forEach(function (dt) {
          if (PGO.single(at, dt.id) > 1.001 && cov[dt.id].who.indexOf(m.n) < 0) cov[dt.id].who.push(m.n);
        });
      });
    });
    return cov;
  }

  function deckBossRows() {
    var rows = [];
    BOSSES.forEach(function (b) {
      if (b.max) return;                       /* 맥스배틀은 일반 레이드와 계산이 다르다 */
      var ph = bossPhase(b);
      if (ph !== 'now' && ph !== 'rot' && ph !== 'soon') return;
      var best = 0, mon = '', at = '';
      deckState.mons.forEach(function (m) {
        (m.t || []).forEach(function (t) {
          var v = PGO.multi(t, b.types);
          if (v > best) { best = v; mon = m.n; at = t; }
        });
      });
      rows.push({ boss: b, phase: ph, best: best, mon: mon, type: at });
    });
    rows.sort(function (a, b) { return a.best - b.best || (a.phase === 'now' ? -1 : 1); });
    return rows;
  }

  function deckHaveNames() {
    var have = {};
    deckState.mons.forEach(function (m) { have[m.n] = 1; });
    return have;
  }

  /* 보스 하나에 넣을 만한 딜러 추천 — 이미 넣은 포켓몬은 뺀다 */
  function deckRecsForBoss(boss, limit) {
    var out = [], have = deckHaveNames();
    (RAID_TOP[boss.id] || []).forEach(function (c) {
      if (out.length >= limit || have[c.n]) return;
      var eff = Number(c.eff || 0);
      if (eff < 1.5) return;
      out.push({ n: c.n, id: dexIdOfName(c.n), eff: eff, moves: c.f + ' / ' + c.c });
    });
    if (out.length < limit) {
      computeCounters(boss, limit + 4).forEach(function (x) {
        if (out.length >= limit) return;
        var nm = x.c.kr || x.c.en;
        if (have[nm] || out.some(function (o) { return o.n === nm; })) return;
        out.push({ n: nm, id: dexIdOfName(nm), eff: x.eff, moves: '' });
      });
    }
    return out;
  }

  /* 못 찌르는 타입 하나를 메울 딜러 — 추천 카운터에 많이 나오고 배율이 센 순서 */
  function deckRecsForType(typeId, limit) {
    var pool = {}, have = deckHaveNames();
    Object.keys(RAID_TOP).forEach(function (k) {
      (RAID_TOP[k] || []).forEach(function (c) {
        var eff = 0;
        (c.t || []).forEach(function (at) { var v = PGO.single(at, typeId); if (v > eff) eff = v; });
        if (eff < 1.5 || have[c.n]) return;
        var cur = pool[c.n];
        if (!cur || Number(c.score || 0) > cur.score) {
          pool[c.n] = { n: c.n, id: dexIdOfName(c.n), eff: eff, score: Number(c.score || 0), moves: '' };
        }
      });
    });
    return Object.keys(pool).map(function (k) { return pool[k]; })
      .sort(function (a, b) { return b.eff - a.eff || b.score - a.score; })
      .slice(0, limit);
  }

  function deckRecRowHTML(r) {
    return '<div class="dk-rec-row">' +
      monSpriteHTML(r.id || r.n, 'dk-rec-sprite', 36) +
      '<span class="dk-rec-body"><b>' + r.n + '</b>' +
        (r.moves ? '<small>' + r.moves + '</small>' : '') + '</span>' +
      '<span class="dk-rec-eff">×' + multText(r.eff) + '</span>' +
    '</div>';
  }

  function renderDeckResult() {
    var box = $('#deck-result');
    if (!box) return;
    var mons = deckState.mons;
    if (!mons.length) {
      box.innerHTML = '<p class="iv-empty">주력 딜러를 한 마리만 넣어도 바로 진단해 준단다.<br>6마리를 채우면 지금 열린 보스까지 맞춰 볼 수 있구나.</p>';
      return;
    }

    var cov = deckCoverage();
    var uncovered = PGO.TYPES.filter(function (t) { return !cov[t.id].who.length; });
    var thin = PGO.TYPES.filter(function (t) { return cov[t.id].who.length === 1; });
    var rows = deckBossRows();
    var gaps = rows.filter(function (r) { return r.best < 1.5; });
    var covered = rows.length - gaps.length;

    var summary = '내 덱 ' + mons.length + '마리로 18타입 중 <b>' + (18 - uncovered.length) + '개</b>를 1.6배로 찌를 수 있단다'
      + (uncovered.length ? ', <b>' + uncovered.length + '개</b>는 아직 비어 있구나.' : '. 18개를 다 찌른단다.')
      + (rows.length ? '<br>지금·곧 시작하는 보스 <b>' + rows.length + '종</b> 가운데 <b>' + covered + '종</b>은 1.6배 이상으로 노릴 수 있구나.' : '');

    var unHTML = uncovered.length
      ? uncovered.map(function (t) { return typeChipHTML(t.id); }).join('')
      : '<span class="party-none">18개 타입을 모두 1.6배로 찌를 수 있단다.</span>';

    var thinHTML = thin.length
      ? thin.map(function (t) {
          return '<span class="dk-chip is-thin">' + typeChipHTML(t.id) + '<small>' + cov[t.id].who[0] + '</small></span>';
        }).join('')
      : '<span class="party-none">한 마리에만 맡긴 타입은 없단다.</span>';

    var gapHTML = gaps.length
      ? gaps.slice(0, 4).map(function (r) {
          var need = PGO.weaknesses(r.boss.types).slice(0, 3)
            .map(function (w) { return typeChipHTML(w.type); }).join('');
          return '<div class="dk-boss">' +
            '<span class="dk-boss-main">' + monSpriteHTML(r.boss.dex, 'dk-boss-sprite', 32) +
              '<span class="dk-boss-name">' + r.boss.kr + '<small>' + (r.phase === 'now' ? '지금' : r.phase === 'rot' ? '로테이션' : '곧 시작') + ' · ' + r.boss.tier + '</small></span>' +
            '</span>' +
            '<span class="dk-boss-need">' + need + '</span>' +
            '<span class="dk-boss-eff is-gap">최고 ×' + multText(r.best) + '</span>' +
          '</div>';
        }).join('')
      : '<p class="party-none">지금 열린 보스는 모두 1.6배 이상으로 찌를 수 있단다.</p>';

    var recHTML = '';
    if (gaps.length) {
      var worst = gaps[0];
      var weaks = PGO.weaknesses(worst.boss.types);
      var recs = deckRecsForBoss(worst.boss, 2);
      recHTML = '<div class="dk-rec">' +
        '<p class="dk-rec-lead">가장 큰 빈틈은 <b>' + worst.boss.kr + '</b>' + josa(worst.boss.kr, '이란다', '란다') + '. ' +
          (weaks.length ? '이 보스는 <b>' + weaks.slice(0, 2).map(function (w) { return w.ko; }).join('·') + '</b>이 약점인데, 내 덱에는 그 타입이 ' +
            (worst.best > 1.001 ? '1.6배까지 못 간단다.' : '아예 없구나.') : '') +
        '</p>' +
        (recs.length
          ? '<div class="dk-rec-list">' + recs.map(deckRecRowHTML).join('') + '</div>'
          : '<p class="party-none">이 보스에 맞는 추천 딜러 자료가 아직 없단다.</p>') +
      '</div>';
    } else if (uncovered.length) {
      var miss = uncovered[0];
      var typeRecs = deckRecsForType(miss.id, 2);
      recHTML = '<div class="dk-rec">' +
        '<p class="dk-rec-lead">가장 큰 빈틈은 <b>' + miss.ko + '</b> 타입' + josa(miss.ko, '이란다', '란다') + '. ' +
          miss.ko + ' 타입을 1.6배로 찌르는 딜러가 아직 없구나.</p>' +
        (typeRecs.length
          ? '<div class="dk-rec-list">' + typeRecs.map(deckRecRowHTML).join('') + '</div>'
          : '') +
      '</div>';
    } else {
      recHTML = '<div class="dk-rec"><p class="dk-rec-lead">지금 덱으로 18타입과 이번 주 보스를 모두 덮었단다. ' +
        (mons.length < DECK_MAX ? '남은 ' + (DECK_MAX - mons.length) + '자리에 딜량이 센 딜러를 채워 두면 안정적이구나.' : '이대로 가도 좋겠구나.') + '</p></div>';
    }

    box.innerHTML = '<p class="party-summary">' + summary + '</p>' +
      '<div class="party-block"><h4 class="party-h">못 찌르는 타입 (' + uncovered.length + '개)</h4><div class="party-chips">' + unHTML + '</div></div>' +
      '<div class="party-block"><h4 class="party-h">한 마리만 맡은 타입 (' + thin.length + '개)</h4><div class="party-chips">' + thinHTML + '</div></div>' +
      '<div class="party-block"><h4 class="party-h">이번 주 보스 빈틈 (' + gaps.length + '종)</h4><div class="dk-boss-list">' + gapHTML + '</div></div>' +
      recHTML;
  }

  function initDeck() {
    var panel = $('#deck-panel');
    if (!panel) return;
    renderDeckSlots();
    renderDeckQuick();
    renderDeckResult();

    var go = panel.querySelector('.deck-sum-go');
    function syncSum() { if (go) go.textContent = panel.open ? '접기' : '펼치기'; }
    panel.addEventListener('toggle', syncSum);
    syncSum();

    var slots = $('#deck-slots');
    if (slots) slots.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-deck-clear]');
      if (btn) deckRemove(Number(btn.getAttribute('data-deck-clear')));
    });

    var quick = $('#deck-quick');
    if (quick) quick.addEventListener('click', function (e) {
      var b = e.target.closest('[data-deck-quick]');
      if (b) deckAddByName(b.getAttribute('data-deck-quick'));
    });

    var q = $('#deck-q'), sug = $('#deck-sug');
    if (!q || !sug) return;

    function hideSug() {
      sug.hidden = true;
      sug.innerHTML = '';
      deckState.lists = [];
      deckState.active = -1;
    }

    q.addEventListener('input', function () { deckSuggest(q.value); });
    q.addEventListener('keydown', function (e) {
      var list = deckState.lists || [];
      if (e.key === 'Enter') {
        if (!list.length) return;
        e.preventDefault();
        deckPick((list[deckState.active >= 0 ? deckState.active : 0] || list[0]).id);
      } else if (e.key === 'Escape') {
        hideSug();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!list.length) return;
        e.preventDefault();
        var n = list.length;
        deckState.active = ((deckState.active + (e.key === 'ArrowDown' ? 1 : -1)) + n) % n;
        $$('#deck-sug .iv-sug').forEach(function (b, idx) {
          b.classList.toggle('is-active', idx === deckState.active);
        });
      }
    });

    sug.addEventListener('click', function (e) {
      var b = e.target.closest('[data-deck-dex]');
      if (b) deckPick(Number(b.getAttribute('data-deck-dex')));
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.deck-search')) hideSug();
    });
  }

  /* ─────────────── 커뮤데이 · 스포트라이트 1시간 파밍 계산기 ───────────────
     별의조각(모래 ×1.5) · 이벤트 배수 · 파인열매(사탕 ×2) · 메가진화(같은 타입 사탕 +1~2, XL 확률 ↑)를
     한 시간 포획량에 곱해 모래·사탕·사탕XL 기대값을 보여 준다. 수치는 게임 공개 자료 기준이다. */
  var FARM_TARGET = {
    wild:   { ko: '야생 일반', dust: 100, candy: 3,  xlFloor: 0 },
    stage2: { ko: '야생 2차 진화', dust: 300, candy: 5,  xlFloor: 1 },
    stage3: { ko: '야생 최종 진화', dust: 500, candy: 10, xlFloor: 2 }
  };
  var FARM_MEGA = {
    0: { candy: 0, xl: 1 },
    1: { candy: 1, xl: 1 },
    2: { candy: 1, xl: 1.1 },
    3: { candy: 2, xl: 1.25 }
  };
  var farmState = { dustMult: 1, candyMult: 1, star: false, mega: 0, pinap: false, catches: 100, target: 'wild', xlBase: 0.6 };

  function farmCalc(st) {
    var tg = FARM_TARGET[st.target] || FARM_TARGET.wild;
    var mega = FARM_MEGA[st.mega] || FARM_MEGA[0];
    var dustPer = tg.dust * st.dustMult * (st.star ? 1.5 : 1);
    var candyPer = tg.candy * (st.pinap ? 2 : 1) * st.candyMult + mega.candy;
    var xlPer = st.xlBase * mega.xl + tg.xlFloor;
    var n = st.catches;
    return {
      dustPer: dustPer, candyPer: candyPer, xlPer: xlPer,
      dust: Math.round(dustPer * n),
      candy: Math.round(candyPer * n),
      xl: Math.round(xlPer * n)
    };
  }

  function updateFarm() {
    var panel = $('#farm-panel');
    if (!panel) return;
    var r = farmCalc(farmState);

    var d = $('#farm-dust'), c = $('#farm-candy'), x = $('#farm-xl');
    if (d) { d.textContent = num(r.dust); d.classList.toggle('is-zero', !r.dust); }
    if (c) { c.textContent = num(r.candy); c.classList.toggle('is-zero', !r.candy); }
    if (x) { x.textContent = num(r.xl); x.classList.toggle('is-zero', !r.xl); }

    var cv = $('#farm-catch-val');
    if (cv) cv.textContent = farmState.catches;

    var sum = $('#farm-summary');
    if (sum) {
      var per = '1마리당 별의모래 <b>' + num(Math.round(r.dustPer)) + '</b> · 사탕 <b>' +
        (Math.round(r.candyPer * 10) / 10) + '</b> · XL <b>' + (Math.round(r.xlPer * 100) / 100) + '</b>개꼴이란다.';
      var tip = '';
      if (!farmState.pinap) tip = '파인열매를 쓰면 일반 사탕이 2배가 된단다.';
      else if (!farmState.mega) tip = '같은 타입 메가진화를 켜 두면 사탕이 더 붙는단다.';
      else if (!farmState.star) tip = '별의조각은 별의모래에만 ×1.5로 붙는단다.';
      else tip = '별의조각은 30분이니 1시간이면 두 번 켜야 한단다.';
      sum.innerHTML = per + '<br><span class="farm-tip">' + tip + '</span>';
    }
  }

  function initFarm() {
    var panel = $('#farm-panel');
    if (!panel) return;
    updateFarm();

    var bonus = $('#farm-bonus');
    if (bonus) bonus.addEventListener('change', function () {
      var v = String(bonus.value).split('|');
      farmState.dustMult = Number(v[0]) || 1;
      farmState.candyMult = Number(v[1]) || 1;
      updateFarm();
      track('farm_bonus', { bonus: bonus.value });
    });

    function segGroup(sel, attr, apply) {
      var el = $(sel);
      if (!el) return;
      el.addEventListener('click', function (e) {
        var b = e.target.closest('.seg');
        if (!b) return;
        $$('.seg', el).forEach(function (x) { x.classList.remove('is-active'); });
        b.classList.add('is-active');
        apply(Number(b.getAttribute(attr)) || 0);
        updateFarm();
      });
    }
    segGroup('#farm-star', 'data-star', function (v) { farmState.star = !!v; });
    segGroup('#farm-mega', 'data-mega', function (v) { farmState.mega = v; });
    segGroup('#farm-pinap', 'data-pinap', function (v) { farmState.pinap = !!v; });

    var range = $('#farm-catch');
    if (range) range.addEventListener('input', function () {
      farmState.catches = Number(range.value) || 0;
      updateFarm();
    });

    var tg = $('#farm-target');
    if (tg) tg.addEventListener('change', function () { farmState.target = tg.value; updateFarm(); });

    var lv = $('#farm-level');
    if (lv) lv.addEventListener('change', function () { farmState.xlBase = Number(lv.value) || 0; updateFarm(); });
  }

  /* ─────────────── 레이드 인원별 클리어 계산 ───────────────
     data/raid-counters.js 의 DPS 는 40레벨·개체값 15·보스 방어 CPM 0.79 기준 사이클 DPS 라서
     트레이너 레벨은 CPM 비율로, 그림자 레이드의 방어 CPM 0.82 는 배율로 보정한다.
     한 사람이 TOP 6 을 순서대로 쓰는 것으로 보고 6마리 평균 DPS 를 쓴다(리로비 때 다시 같은 6마리). */
  var rcState = { people: 3, level: 40, weather: 0, friend: 'none' };
  var RC_EFFICIENCY = 0.8;   /* 교체·리로비·회피 손실 실전 보정 */
  var RC_TIME_LIMIT = 300;

  /* 맥스배틀 인원 계산 — 일반 레이드와 규칙이 다르다.
     · 4인 1팀으로 나뉘고, 팀마다 딜러 2·탱커 1·힐러 1이 이상적
     · 맥스 페이즈에서 맥스무브 3회를 쓰고, 미터가 차야 다시 들어간다
     · 보스 HP 6성 거다이맥스 100,000(공개값) · 다이맥스 3성 10,000 · 제한 10분
     · 맥스 페이즈 1회는 미터 충전까지 30초 안팎으로 본다(커뮤니티 체감) */
  var MC_PHASE_SEC = 30;
  var MC_ATTACK_SHARE = 0.75;   /* 팀 4인 중 딜러 2 + 탱커·힐러도 맥스 공격에 일부 참여 */
  var MC_PEOPLE = [4, 8, 10, 15, 20, 40, 100];

  function rcMaxInfo(boss) {
    var gmax = /거다이맥스/.test(boss.tier || '') || /^거다이맥스/.test(boss.kr || '');
    return {
      gmax: gmax,
      hp: Number(boss.maxHp) || (gmax ? 100000 : 10000),
      limit: gmax ? 600 : 480
    };
  }

  function rcMaxVerdict(t, limit) {
    if (!isFinite(t) || t <= 0) return { cls: 'is-no', label: '계산 불가' };
    var r = t / limit;
    if (r <= 0.5) return { cls: 'is-easy', label: '아주 여유' };
    if (r <= 0.75) return { cls: 'is-easy', label: '여유' };
    if (r <= 0.9) return { cls: 'is-ok', label: '적당' };
    if (r <= 1.1) return { cls: 'is-tight', label: '아슬아슬' };
    return { cls: 'is-no', label: '시간 초과' };
  }

  function rcMaxCompute(boss) {
    if (!boss) return null;
    var picks = computeMaxCounters(boss, 6);
    if (!picks.length) return null;
    var info = rcMaxInfo(boss);
    var friendF = maxState.friend === 'best' ? 1.10 : maxState.friend === 'ultra' ? 1.07 : 1;
    /* computeMaxCounters 가 이미 maxState(맥스무브 레벨·날씨)를 반영한 데미지를 준다 */
    var avg = 0;
    picks.forEach(function (p) { avg += p.dmg; });
    avg = avg / picks.length;

    function phaseDamage(people) {
      var attackers = Math.max(1, Math.round(people * MC_ATTACK_SHARE));
      return attackers * avg * 3 * friendF;
    }

    var table = MC_PEOPLE.map(function (n) {
      var dmg = phaseDamage(n);
      var phases = dmg > 0 ? Math.ceil(info.hp / dmg) : Infinity;
      var t = phases * MC_PHASE_SEC;
      /* 페이즈 30초 추정에는 오차가 커서, 제한의 15% 안쪽은 '아슬아슬(숙련 파티)'으로 본다 */
      return { n: n, phases: phases, t: isFinite(t) ? t : Infinity, ok: t <= info.limit * 1.15 };
    });

    return { info: info, table: table, avg: avg, friendF: friendF, count: picks.length };
  }

  function rcBossInfo(boss) {
    var tier = boss.tier || '';
    var hp = 15000, defCpm = 0.79, shield = false, minPeople = 1;
    if (/슈퍼 메가/.test(tier)) {
      /* 슈퍼 메가 레이드는 방패를 깨려면 참가자마다 메가진화 1마리가 필요하고,
         최소 7명은 모여야 한다 — 화력 계산만으로 '3명부터 가능'이라 적으면 안 된다. */
      hp = 22500; shield = true; minPeople = 7;
    }
    else if (/메가/.test(tier) || /^메가/.test(boss.kr || '')) hp = 9000;
    if (/그림자/.test(tier)) defCpm = 0.82;
    return { hp: hp, defCpm: defCpm, shield: shield, minPeople: minPeople, limit: RC_TIME_LIMIT };
  }

  /* st 를 주면 그 조건으로만 계산한다(카드에 적는 '기본 조건' 추천 인원용) */
  function rcCompute(boss, st) {
    if (!boss) return null;
    if (boss.max) return { max: true };
    var rows = RAID_TOP[boss.id] || [];
    if (!rows.length) return null;
    st = st || rcState;
    var info = rcBossInfo(boss);
    var weakTypes = PGO.weaknesses(boss.types).map(function (w) { return w.type; });
    var boostTypes = {};
    PGO.weatherFor(weakTypes).forEach(function (w) {
      w.types.forEach(function (t) { boostTypes[t] = 1; });
    });
    var levelCpm = CPM_TABLE[st.level] || CPM_TABLE[40] || 0.7903001;
    var levelF = levelCpm / 0.7903001;
    var defF = 0.7903001 / info.defCpm;
    var friendF = st.friend === 'best' ? 1.10 : st.friend === 'ultra' ? 1.07 : 1;
    var sum = 0, boostedCount = 0;
    rows.forEach(function (r) {
      var boosted = !!st.weather && (r.t || []).some(function (t) { return boostTypes[t]; });
      if (boosted) boostedCount++;
      sum += r.dps * (boosted ? 1.2 : 1);
    });
    var perTrainer = (sum / rows.length) * levelF * defF;
    var table = [];
    for (var n = 1; n <= 6; n++) {
      var dps = perTrainer * friendF * n * RC_EFFICIENCY;
      var t = dps > 0 ? info.hp / dps : Infinity;
      table.push({ n: n, t: t, ok: t <= info.limit });
    }
    return {
      info: info, table: table, perTrainer: perTrainer, friendF: friendF,
      meanDps: sum / rows.length, boostedCount: boostedCount, count: rows.length
    };
  }

  function rcTimeText(t) {
    if (!isFinite(t) || t <= 0) return '—';
    if (t > 900) return '15분 이상';
    var m = Math.floor(t / 60), s = Math.round(t % 60);
    if (s === 60) { m++; s = 0; }
    return m > 0 ? m + '분 ' + (s < 10 ? '0' : '') + s + '초' : s + '초';
  }

  function rcVerdict(t, limit) {
    if (!isFinite(t)) return { cls: 'is-no', label: '계산 불가' };
    var r = t / limit;
    if (r > 1) return { cls: 'is-no', label: '시간 초과' };
    if (r <= 0.5) return { cls: 'is-easy', label: '아주 여유' };
    if (r <= 0.7) return { cls: 'is-easy', label: '여유' };
    if (r <= 0.85) return { cls: 'is-ok', label: '적당' };
    if (r <= 0.95) return { cls: 'is-tight', label: '빡빡함' };
    return { cls: 'is-tight', label: '아슬아슬' };
  }

  function renderRaidCount(boss) {
    var box = $('#raid-count');
    if (!box) return;
    var verdictEl = $('#rc-verdict'), tableEl = $('#rc-table'), noteEl = $('#rc-note');
    if (!verdictEl || !tableEl || !noteEl) return;
    var res = rcCompute(boss);

    var normalForm = $('#rc-form'), maxForm = $('#rc-max-form');
    if (normalForm) normalForm.hidden = !!boss.max;
    if (maxForm) maxForm.hidden = !boss.max;
    var rcHead = $('#rc-heading');
    if (rcHead) rcHead.textContent = boss.max ? '몇 명이면 깰까? — 맥스배틀 인원 계산' : '몇 명이면 깰까? — 인원별 클리어 계산';

    if (!res) {
      verdictEl.innerHTML = '<p class="rc-empty">이 보스는 카운터 DPS 데이터가 없어 인원 계산을 할 수 없단다. 위 TOP 6 목록을 참고하렴.</p>';
      tableEl.innerHTML = '';
      noteEl.textContent = '';
      return;
    }
    if (res.max) {
      renderRaidCountMax(boss);
      return;
    }

    var sel = res.table[rcState.people - 1] || res.table[0];
    var minP0 = res.info.minPeople || 1;
    var v = (minP0 > 1 && rcState.people < minP0) ? { cls: 'is-no', label: '인원 부족' } : rcVerdict(sel.t, res.info.limit);
    var firstOk = null, safeOk = null;
    res.table.forEach(function (row) {
      if (row.ok && firstOk === null) firstOk = row.n;
      if (row.t <= res.info.limit * 0.7 && safeOk === null) safeOk = row.n;
    });

    /* 슈퍼 메가처럼 게임이 정해 둔 최소 인원이 있으면 그 아래 숫자는 '가능'으로 쓰지 않는다 */
    var minP = res.info.minPeople || 1;
    if (firstOk !== null && firstOk < minP) firstOk = minP;
    if (safeOk !== null && safeOk < minP) safeOk = minP;

    var line;
    if (!firstOk) {
      line = '이 조건에서는 6명으로도 시간이 모자란단다. 레벨·날씨·프렌드 보너스를 올려 보렴.';
    } else if (safeOk) {
      line = '<b>' + firstOk + '명</b>부터 가능하고, <b>' + safeOk + '명</b>이면 여유 있게 깬단다.';
    } else {
      line = '<b>' + firstOk + '명</b>부터 가능하지만 시간이 꽤 빠듯하단다. 한 명 더 모으면 안정적이란다.';
    }
    if (minP > 1) {
      line = '<b>' + minP + '명 이상</b>이어야 들어갈 수 있단다(참가자마다 메가진화 1마리 필요). ' + line;
    }

    verdictEl.innerHTML =
      '<div class="rc-head">' +
        '<div class="rc-big">' +
          '<span class="rc-people">' + rcState.people + '명</span>' +
          '<strong class="rc-time">' + rcTimeText(sel.t) + '</strong>' +
          '<span class="rc-badge ' + v.cls + '">' + v.label + '</span>' +
        '</div>' +
        '<p class="rc-line">' + line + ' <span class="rc-limit">(제한 시간 ' + res.info.limit + '초)</span></p>' +
      '</div>';

    tableEl.innerHTML = '<div class="rc-rows">' + res.table.map(function (row) {
      var vv = row.n < minP ? { cls: 'is-no', label: '인원 부족' } : rcVerdict(row.t, res.info.limit);
      return '<div class="rc-row' + (row.n === rcState.people ? ' is-sel' : '') + '">' +
        '<span class="rc-n">' + row.n + '명</span>' +
        '<span class="rc-t">' + rcTimeText(row.t) + '</span>' +
        '<span class="rc-v ' + vv.cls + '">' + vv.label + '</span>' +
      '</div>';
    }).join('') + '</div>';

    noteEl.textContent = '보스 HP ' + num(res.info.hp) + ' · 제한 시간 ' + res.info.limit + '초 기준이란다. TOP 6 카운터 6마리를 모두 보유했다고 보고 ' +
      '평균 ' + res.meanDps.toFixed(1) + ' DPS(레벨 40·개체값 15)를 바탕으로 레벨·날씨·프렌드 보너스를 반영했단다' +
      (rcState.weather ? ' (날씨 부스트 해당 카운터 ' + res.boostedCount + '/' + res.count + '마리)' : '') +
      '. 교체·리로비·회피 손실 20%를 빼서 계산한 추정값이라, 실제 클리어는 파티와 플레이에 따라 달라진단다' +
      (res.info.shield ? '. 슈퍼 메가 레이드는 참가자마다 메가진화를 1마리 데려와 방패를 깨야 하고, 최소 7명이 모여야 한단다. 위 계산은 그 조건을 갖췄을 때의 화력 추정이란다.' : '.');
  }

  function rcMaxTimeText(t) {
    if (!isFinite(t) || t <= 0) return '—';
    var m = Math.floor(t / 60), s = Math.round(t % 60);
    if (s === 60) { m++; s = 0; }
    if (m >= 60) return '1시간 이상';
    return m > 0 ? m + '분 ' + (s < 10 ? '0' : '') + s + '초' : s + '초';
  }

  function renderRaidCountMax(boss) {
    var verdictEl = $('#rc-verdict'), tableEl = $('#rc-table'), noteEl = $('#rc-note');
    if (!verdictEl || !tableEl || !noteEl) return;
    var res = rcMaxCompute(boss);
    if (!res) {
      verdictEl.innerHTML = '<p class="rc-empty">맥스배틀 카운터 자료가 없어 인원 계산을 할 수 없단다. 위 목록을 참고하렴.</p>';
      tableEl.innerHTML = '';
      noteEl.textContent = '';
      return;
    }

    var sel = res.table.filter(function (r) { return r.n === maxState.people; })[0] || res.table[0];
    var v = rcMaxVerdict(sel.t, res.info.limit);
    var firstOk = null, easyOk = null;
    res.table.forEach(function (row) {
      if (row.ok && firstOk === null) firstOk = row.n;
      if (row.ok && row.t <= res.info.limit * 0.6 && easyOk === null) easyOk = row.n;
    });

    var line;
    if (!firstOk) {
      line = '이 조건에서는 100명으로도 시간이 모자란단다. 맥스무브 레벨을 MAX로 올리고 파티를 먼저 맞추렴.';
    } else if (easyOk && easyOk <= 4) {
      line = '<b>4명(1팀)</b>이면 여유 있게 깬단다. 인원이 많을수록 빨리 끝난단다.';
    } else if (firstOk <= 4) {
      line = '<b>4명(숙련 파티)</b>부터 노려볼 만하고, <b>' + (easyOk || 8) + '명</b>이면 여유 있게 깬단다.';
    } else {
      line = '<b>' + firstOk + '명</b>부터 가능하단다. 숙련 4인은 맥스무브 MAX·역할 분담이 갖춰졌을 때만 노려 보렴.';
    }

    verdictEl.innerHTML =
      '<div class="rc-head">' +
        '<div class="rc-big">' +
          '<span class="rc-people">' + sel.n + '명 · ' + Math.ceil(sel.n / 4) + '팀</span>' +
          '<strong class="rc-time">' + rcMaxTimeText(sel.t) + '</strong>' +
          '<span class="rc-badge ' + v.cls + '">' + v.label + '</span>' +
        '</div>' +
        '<p class="rc-line">' + line + ' <span class="rc-limit">(제한 ' + Math.round(res.info.limit / 60) + '분)</span></p>' +
      '</div>';

    tableEl.innerHTML = '<div class="rc-rows">' + res.table.map(function (row) {
      var vv = rcMaxVerdict(row.t, res.info.limit);
      return '<div class="rc-row' + (row.n === sel.n ? ' is-sel' : '') + '">' +
        '<span class="rc-n">' + row.n + '명' + (row.n === 4 ? ' (1팀)' : '') + '</span>' +
        '<span class="rc-t">' + rcMaxTimeText(row.t) + ' · ' + row.phases + '페이즈</span>' +
        '<span class="rc-v ' + vv.cls + '">' + vv.label + '</span>' +
      '</div>';
    }).join('') + '</div>';

    noteEl.innerHTML = '보스 HP ' + num(res.info.hp) + (res.info.gmax ? ' (6성 거다이맥스)' : ' (다이맥스 기준)') +
      ' · 제한 ' + Math.round(res.info.limit / 60) + '분 · 맥스 페이즈 1회 30초 가정이란다. ' +
      '상위 6마리 평균 <b>' + num(Math.round(res.avg)) + '</b> 데미지(맥스무브 Lv.' + maxState.level + ', 40레벨)로 ' +
      '4인 중 ' + Math.round(MC_ATTACK_SHARE * 100) + '%가 공격한다고 보고 계산했단다' +
      (maxState.friend !== 'none' ? ' (프렌드 보너스 반영)' : '') + '. ' +
      '페이즈 시간은 추정값이라 제한의 15% 안쪽은 <b>아슬아슬</b>로 묶었단다. ' +
      '탱커·힐러가 빠지면 공격 수가 줄어 더 오래 걸리고, 실제 클리어는 파티와 플레이에 따라 달라진단다.';
  }

  function initRaidCount() {
    var people = $('#rc-people'), level = $('#rc-level'), weather = $('#rc-weather'), friend = $('#rc-friend');
    if (!people) return;
    function refresh() {
      var boss = BOSSES.filter(function (b) { return b.id === activeBossId; })[0] || null;
      renderRaidCount(boss);
      if (boss && boss.max) renderBossCounters(boss);
    }
    people.addEventListener('change', function () { rcState.people = Number(people.value) || 1; refresh(); track('raid_count_people', { people: rcState.people }); });
    level.addEventListener('change', function () { rcState.level = Number(level.value) || 40; refresh(); track('raid_count_level', { level: rcState.level }); });
    weather.addEventListener('change', function () { rcState.weather = Number(weather.value) || 0; refresh(); });
    friend.addEventListener('change', function () { rcState.friend = friend.value; refresh(); });

    /* 맥스배틀용 입력 — 인원(4인 1팀)·맥스무브 레벨·날씨·프렌드 */
    var mPeople = $('#rc-max-people'), mLevel = $('#rc-max-level'), mWeather = $('#rc-max-weather'), mFriend = $('#rc-max-friend');
    if (!mPeople) return;
    function refreshMax() {
      var boss = BOSSES.filter(function (b) { return b.id === activeBossId; })[0] || null;
      renderRaidCount(boss);
      renderBossCounters(boss);
    }
    mPeople.addEventListener('change', function () { maxState.people = Number(mPeople.value) || 10; refreshMax(); track('max_count_people', { people: maxState.people }); });
    mLevel.addEventListener('change', function () { maxState.level = Number(mLevel.value) || 3; refreshMax(); track('max_count_level', { level: maxState.level }); });
    mWeather.addEventListener('change', function () { maxState.weather = Number(mWeather.value) || 0; refreshMax(); });
    mFriend.addEventListener('change', function () { maxState.friend = mFriend.value; refreshMax(); });
  }

  /* ─────────────── 육성 탭: 계산기 전환 칩 ───────────────
     계산기 6개가 세로로 쌓이면 모바일에서 입력·결과가 첫 화면을 넘긴다.
     칩 하나로 계산기 하나만 남기고, 도감·허브·가이드에서 특정 계산기로
     들어오면 그 칩을 먼저 켠 다음 스크롤한다. */
  var CALC_KEYS = ['powerup', 'iv', 'purify', 'trade', 'farm', 'rev'];
  var calcState = { key: 'powerup' };

  function calcPanelByKey(key) {
    return document.querySelector('#tab-powerup [data-calc="' + key + '"]');
  }

  function showCalc(key, opts) {
    if (CALC_KEYS.indexOf(key) < 0) key = 'powerup';
    calcState.key = key;
    $$('#calc-switch .calc-chip').forEach(function (b) {
      var on = b.getAttribute('data-calc-btn') === key;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    CALC_KEYS.forEach(function (k) {
      var p = calcPanelByKey(k);
      if (p) p.hidden = k !== key;
    });
    if (!opts || opts.track !== false) track('calc_switch', { calc: key });
  }

  function scrollToTopOf(el, offset) {
    if (!el) return;
    var y = el.getBoundingClientRect().top + (window.pageYOffset || 0) - (offset || 0);
    y = Math.max(y, 0);
    try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
  }

  /* 스티키 헤더 높이 — 칩을 눌렀을 때 그 줄이 헤더에 가리지 않게 */
  function stickyHeaderHeight() {
    var h = document.querySelector('.site-header');
    if (!h) return 0;
    var r = h.getBoundingClientRect();
    return Math.round(r.height || 0) + 10;
  }

  /* 목적지 요소가 다른 계산기·다른 티어 보기 안에 있으면 그 칩을 먼저 켠다 */
  function revealContaining(el) {
    if (!el || !el.closest) return;
    var hostCalc = el.closest('[data-calc]');
    if (hostCalc) showCalc(hostCalc.getAttribute('data-calc'), { track: false });
    /* 티어 탭은 두 겹이다 — 종류(PvP·레이드) 안에 보기(순위·내 파티)가 있다.
       안쪽(보기)부터 켜야 바깥(종류)을 켤 때 그 보기가 살아 있다. */
    var hostTier = el.closest('#tab-tier [data-tier-view]');
    if (hostTier && hostTier.tagName === 'ARTICLE') showTierView(hostTier.getAttribute('data-tier-view'), { track: false });
    var hostKind = el.closest('#tab-tier [data-tier-kind-panel]');
    if (hostKind) showTierKind(hostKind.getAttribute('data-tier-kind-panel'), { track: false });
  }

  /* ─────────────── 상단 돋보기 검색이 남긴 주소 받기 (assets/site-search.js) ───────────────
     ?tab=<탭>&anchor=<id>   그 탭으로 가서 그 자리(접힌 카드·계산기)를 펴고 스크롤한다
     ?tab=pokedex&dex=<번호>  도감 탭을 켜 둔 채 그 포켓몬 상세 시트를 바로 연다
     주소를 받아 쓰기만 하고 주소창은 건드리지 않는다 — 뒤로가기가 그대로 살아 있다. */
  function initSearchLanding() {
    var qp;
    try { qp = new URLSearchParams(location.search); } catch (e) { return; }
    var anchor = qp.get('anchor');
    var dexId = parseInt(qp.get('dex'), 10) || 0;

    if (anchor) {
      var el = document.getElementById(anchor);
      if (el) {
        if (el.tagName === 'DETAILS') el.open = true;
        revealContaining(el);
        setTimeout(function () {
          if (el.scrollIntoView) {
            try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { window.scrollTo(0, 0); }
          }
        }, 60);
      }
    }

    if (dexId) {
      switchTab('pokedex', { silent: true });
      /* ?dex= 는 이 한 번만 쓰는 값이다 — 주소에 남겨 두면 새로고침마다 다시 열린다.
         시트를 여는 pushState 가 깨끗한 주소를 기록하도록 먼저 걷어 낸다. */
      stripQueryKeys(['dex', 'anchor']);
      setTimeout(function () { openDex(dexId); }, 80);
    } else if (anchor) {
      stripQueryKeys(['anchor']);
    }
  }

  function initCalcSwitch() {
    var bar = $('#calc-switch');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('.calc-chip');
      if (!btn) return;
      var key = btn.getAttribute('data-calc-btn');
      if (key === calcState.key) return;
      showCalc(key);
      var tab = $('#tab-powerup');
      if (tab && !tab.hidden) scrollToTopOf(bar, stickyHeaderHeight());
    });
    showCalc(calcState.key, { track: false });
  }

  /* ─────────────── 티어 탭: 인기 TOP 30 · 내 파티 진단 서브탭 ─────────────── */
  var tierView = { mode: 'tier' };

  function showTierView(mode, opts) {
    if (mode !== 'party') mode = 'tier';
    tierView.mode = mode;
    $$('#tier-mode .seg').forEach(function (b) {
      var on = b.getAttribute('data-tier-view') === mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('#tab-tier [data-tier-view]').forEach(function (p) {
      if (p.tagName === 'ARTICLE') p.hidden = p.getAttribute('data-tier-view') !== mode;
    });
    if (!opts || opts.track !== false) track('tier_view', { view: mode });
  }

  function initTierMode() {
    var bar = $('#tier-mode');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg');
      if (!btn) return;
      var mode = btn.getAttribute('data-tier-view');
      if (mode === tierView.mode) return;
      showTierView(mode);
      var tab = $('#tab-tier');
      if (tab && !tab.hidden) scrollToTopOf(bar, stickyHeaderHeight());
    });
    showTierView(tierView.mode, { track: false });
  }

  /* ─────────────── 단독 도구 페이지 (/purify.html · /trade-cost.html · /iv.html) ───────────────
     카톡 오픈채팅방·단톡봇에 링크 하나만 딱 던지기 좋게, 육성 탭 계산기를 하나씩 떼어 낸 페이지.
     body[data-standalone] 에 계산기 키를 적어 두면 boot() 이 그 계산기 하나만 깨우고
     일정·카운터·도감·티어 같은 홈 초기화는 건너뛴다(없는 요소를 찾다 죽지 않게). */
  var SOLO_PAGES = {
    purify: '/purify.html',
    trade: '/trade-cost.html',
    iv: '/iv.html'
  };

  /* 단독 페이지 주소 — 로컬 파일로 열었을 때도 공유할 주소가 나오게 한다 */
  function soloPageUrl(key) {
    var path = SOLO_PAGES[key] || '/';
    var host = (!location.origin || location.origin === 'null' || location.protocol === 'file:')
      ? 'https://pogo-obaksa.github.io' : location.origin;
    return host + path;
  }

  function flashCopied(btn) {
    btn.classList.add('is-copied');
    setTimeout(function () { btn.classList.remove('is-copied'); }, 1800);
  }

  /* 단독 페이지 안의 '링크 복사' */
  function initSoloPage(key) {
    $$('[data-solo-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        copyPlainText(btn.getAttribute('data-solo-copy') || soloPageUrl(key),
          '링크를 복사했단다. 카톡방에 붙여 넣으렴', function () { flashCopied(btn); });
        track('solo_page_copy', { tool: key });
      });
    });
  }

  /* 홈(육성 탭) 패널의 '단독 링크 복사' — 그 도구의 단독 페이지 주소를 바로 복사한다 */
  function initSoloLinks() {
    $$('[data-solo-link]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-solo-link');
        copyPlainText(soloPageUrl(key),
          '‘' + (btn.getAttribute('data-solo-name') || '단독 페이지') + '’ 링크를 복사했단다. 카톡방에 붙여 넣으렴',
          function () { flashCopied(btn); });
        track('solo_link_copy', { tool: key });
      });
    });
  }

  /* ─────────────── 시작 ─────────────── */
  function boot() {
    /* 단독 도구 페이지 — 그 계산기 하나만 깨우고 홈 초기화는 하지 않는다 */
    var solo = (document.body && document.body.getAttribute('data-standalone')) || '';
    if (solo) {
      if (solo === 'purify') initPurify();
      else if (solo === 'trade') initTrade();
      else if (solo === 'iv') {
        initIV();
        /* 링크를 열자마자 결과가 보이게 예시 개체를 하나 골라 둔다 (data-example="184") */
        var example = Number(document.body.getAttribute('data-example') || 0);
        if (example) ivPick(example, { silent: true });
      }
      initSoloPage(solo);
      return;
    }

    /* ?tab=powerup&calc=iv 처럼 계산기까지 지정해 들어오면 그 계산기를 바로 켠다
       (단독 페이지의 '육성 탭' 버튼이 쓴다 — initCalcSwitch 보다 먼저 calcState 를 정해 둔다) */
    try {
      var qCalc = new URLSearchParams(location.search).get('calc');
      if (qCalc && CALC_KEYS.indexOf(qCalc) >= 0) calcState.key = qCalc;
    } catch (e) { /* URL API 를 못 쓰면 기본 계산기로 둔다 */ }

    initTabs();
    initBrand();
    initFilterChips();
    initHubQuick();
    initHeroMon();
    initEventCards();
    initEventSheet();
    initWeek();
    initBossGrid();
    probeShareButtons();
    initRaidCount();
    initTypeCalc();
    initPowerUp();
    initPurify();
    initTrade();
    initRev();
    initIV();
    initTier();
    initPve();
    initTierKind();
    initParty();
    initCalcSwitch();
    initSoloLinks();
    initTierMode();
    initShinyTrack();
    initDeck();
    initFarm();
    initDex();
    initSearchGen();
    initEventPresets();
    initModals();
    renderPromoBanners();
    initGuides();

    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', function () {
      if (routeFromLocation()) sendCurrentPageView();
    });

    /* ?tab=<탭> · ?guide=<슬러그> (GA4 리포트나 공유 링크로 들어온 주소)를 열고,
       해시 주소로 바꿔서 공유·뒤로가기가 되게 한다 */
    var qTab = null, qGuide = null;
    try {
      var qp = new URLSearchParams(location.search);
      qTab = qp.get('tab');
      qGuide = qp.get('guide');
    } catch (e) { qTab = null; qGuide = null; }
    if (qGuide) qTab = 'guide';
    else if (qTab && qTab.indexOf('guide/') === 0) { qGuide = qTab.slice(6).split('/')[0]; qTab = 'guide'; }
    /* ?tab=counter 는 화면 이름 그대로 쓴 짧은 주소 — 레이드 탭(카운터)으로 받아 준다 */
    else if (qTab === 'counter') qTab = 'raids';
    /* ?boss=<id> 만 붙은 공유 링크도 그 보스 화면(레이드 탭)을 연다.
       해시가 다른 탭을 가리키면 해시를 그대로 따른다. */
    if (!qTab && !qGuide) {
      var hashTab = (location.hash || '').replace(/^#/, '');
      if (TABS.indexOf(hashTab) < 0 && hashTab.indexOf('guide/') !== 0 && bossFromQuery()) qTab = 'raids';
    }
    if (qTab && TABS.indexOf(qTab) >= 0) {
      var tabHash = '#' + qTab;
      if (qTab === 'guide' && qGuide && guideBySlug(qGuide)) tabHash = '#guide/' + qGuide;
      else if (qTab === 'guide') qGuide = null;
      try {
        var params = new URLSearchParams(location.search);
        params.delete('tab');
        params.delete('guide');
        var qs = params.toString();
        if (history.replaceState) {
          history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + tabHash);
        }
      } catch (e2) { /* URL API 실패 시 해시만 유지 */ }
      switchTab(qTab, qGuide ? { silent: true, guide: qGuide } : { silent: true });
    } else if (!routeFromLocation()) {
      switchTab('events', { silent: true });
    }

    /* 상단 돋보기 검색 결과로 들어온 주소(?anchor= · ?dex=)는 탭을 고른 뒤에 편다 */
    initSearchLanding();

    renderEvents();

    setInterval(function () {
      updateTimers();
      updateHero(Date.now());
    }, 1000);

    // 30초마다 상태(진행/예정) 재정렬
    setInterval(renderEvents, 30000);

    // 이벤트 카드 강조 표시 (오늘 이벤트)
    var now = Date.now();
    EVENTS.forEach(function (ev) {
      var s = parse(ev.start), e = parse(ev.end);
      if (s && e && now >= s && now < e && (e - s) <= 3 * 3600000) ev.hot = true;
    });
    renderEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* 테스트용 노출 */
  window.__HUB = {
    formatRemain: formatRemain,
    dday: dday,
    powerUpCost: function (f, t, k) {
      var r = powerUpCost(f, t);
      var m = KIND_MULT[k || 'normal'];
      var s = scaledCost(r, m);
      return { dust: s.dust, candy: s.candy, xl: s.xl, steps: r.steps, rows: r.rows };
    },
    costAt: costAt,
    computeCounters: computeCounters,
    raidTop: RAID_TOP,
    pvpTier: PVP_TIER,
    ivPick: ivPick,
    purifyPick: purPick,
    purifyState: purState,
    purifyVerdict: purVerdict,
    purifyCost: function (id) {
      var p = DEX.filter(function (x) { return x.id === Number(id); })[0];
      return p ? purCost(p) : null;
    },
    purifyIvs: purIvs,
    tradeState: tradeState,
    tradeValue: tradeValue,
    tradeBase: tradeBase,
    setTrade: function (patch) {
      Object.keys(patch || {}).forEach(function (k) { tradeState[k] = patch[k]; });
      renderTrade();
      return tradeState;
    },
    ivTable: ivTable,
    ivState: ivState,
    ivRankOf: function (id, cap, a, d, s) {
      var p = DEX.filter(function (x) { return x.id === id; })[0];
      if (!p) return null;
      var rows = ivTable(p, cap || 1500);
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].a === a && rows[i].d === d && rows[i].s === s) {
          return { rank: rows[i].rank, level: rows[i].lv, cp: rows[i].cp, prod: rows[i].prod, best: rows[0] };
        }
      }
      return null;
    },
    eventState: eventState,
    nextUpcoming: nextUpcoming,
    kstClock: kstClock,
    selectBoss: selectBoss,
    switchTab: switchTab,
    catchCP: catchCP,
    bossCatchInfo: bossCatchInfo,
    bossShareText: bossShareText,
    shareBoss: shareBoss,
    saveBossCard: saveBossCard,
    raidCard: { build: buildRaidCard, draw: drawRaidCard },
    goDexAction: goDexAction,
    goHome: goHome,
    events: EVENTS,
    bosses: BOSSES,
    dex: DEX,
    guides: GUIDES,
    openGuide: openGuide,
    showGuideIndex: showGuideIndex,
    guideState: guideState,
    maxCP: function (id) { var p = DEX.filter(function (x) { return x.id === id; })[0]; return p ? { lv40: maxCP(p, CPM40), lv50: maxCP(p, CPM50) } : null; },
    openDex: openDex,
    closeDex: closeDex,
    dexSearch: dexSearch,
    dexQueryScore: dexQueryScore,
    dexState: dexState,
    searchGen: { build: sgBuild, state: sgState, presets: SG_PRESETS },
    eventPresets: {
      list: ES_PRESETS,
      code: function (id) { var p = esPresetById(id); return p ? esCode(esSpecOf(p)) : ''; },
      all: function () {
        var m = {};
        ES_PRESETS.forEach(function (p) { m[p.id] = esCode(esSpecOf(p)); });
        return m;
      },
      resolve: resolveEventPreset
    },
    party: { state: partyState, pick: partyPick, clear: partyClear, analyze: partyAnalyze, result: renderPartyResult },
    shinyTrack: { stats: shinyTrackStats, render: renderShinyTrack, code: shinyBackupCode, parse: shinyParseCode, gens: SHINY_GENS },
    deck: {
      state: deckState, add: deckAdd, addByName: deckAddByName, remove: deckRemove, pick: deckPick,
      coverage: deckCoverage, bosses: deckBossRows, recs: deckRecsForBoss, result: renderDeckResult,
      save: deckSave, quick: deckQuickNames
    },
    farm: { state: farmState, calc: farmCalc, update: updateFarm },
    raidCount: { state: rcState, compute: rcCompute, render: renderRaidCount },
    rev: { state: revState, reach: revReach, need: revNeed, update: updateRev, pick: revPick },
    myShiny: { owned: shinyOwned, set: shinySet, count: shinyCount },
    dexIdOfName: dexIdOfName
  };
})();
