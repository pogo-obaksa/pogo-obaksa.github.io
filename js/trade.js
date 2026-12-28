/* =========================================================
   오박사의 포켓몬 백과사전 — 교환 목록 이미지 생성기 (trade.html)
   - 도감(data/pokedex.js 1,024종) + 폼(data/trade-forms.js 90종)
     + 의상(코스튬, data/trade-costumes.js)에서 고른다
   - 목록은 localStorage 에 자동 저장
   - 출력은 브라우저 <canvas> 로 직접 그려 PNG(toBlob) 로 저장·복사·공유
   - 그림은 CORS 를 열어 둔 jsDelivr·raw.githubusercontent 에서 crossOrigin='anonymous'
     로 받는다. 포켓몬은 포켓몬고 인게임 3D 아이콘(PokeMiners/pogo_assets 의 pm{도감}.icon.png ·
     .s.icon.png(이로치) · .f{폼}.icon.png(지역 폼) · .fGIGANTAMAX.icon.png)을 먼저 쓰고,
     그 아이콘이 아직 없는 종·폼은 PokeAPI other/home, 그다음 공식 일러스트로 넘어간다.
   - 배경도 포켓몬고 인게임 스페셜/로케이션 배경(pogo_assets 의 sb_*.png · lc_*.png)을 그대로
     쓴다. 그림을 못 받으면 카드에 옅은 색 그라데이션으로 대신하고, 그래도 내보내기는 막히지 않는다.
   ========================================================= */
(function () {
  'use strict';

  /* ─────────────── 기본 상수 ─────────────── */
  var STORE_KEY = 'pgoTradeList.v1';
  var CDN = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/';
  var RAW = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/';

  /* 포켓몬고 인게임 에셋 (PokeMiners/pogo_assets · CORS 열려 있음)
     - 아이콘: Images/Pokemon/Addressable Assets/pm{도감}.{f폼.}{s.}icon.png
     - 배경  : Images/LocationCards/sb_*(스페셜 배경) · lc_*(로케이션 카드) */
  var ICON_CDN = 'https://cdn.jsdelivr.net/gh/PokeMiners/pogo_assets@master/Images/Pokemon/Addressable%20Assets/';
  var ICON_RAW = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/Pokemon/Addressable%20Assets/';
  /* 같은 아이콘의 256×256 판 — 위 폴더에 아직 없는 종(예: pm824)이 여기에 더 있다 */
  var ICON2_RAW = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/Pokemon%20-%20256x256/Addressable%20Assets/';
  var BG_CDN = 'https://cdn.jsdelivr.net/gh/PokeMiners/pogo_assets@master/Images/LocationCards/';
  var BG_RAW = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/LocationCards/';
  /* 잡은 볼 아이콘 — Images/Items 의 인게임 스프라이트 */
  var ITEM_CDN = 'https://cdn.jsdelivr.net/gh/PokeMiners/pogo_assets@master/Images/Items/';
  var ITEM_RAW = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/Items/';

  var WATERMARK = 'pogo-obaksa.github.io/trade.html';

  var FONT = "'Pretendard Variable',Pretendard,-apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Noto Sans CJK KR','Segoe UI',sans-serif";
  function font(size, weight) { return (weight || 700) + ' ' + size + 'px ' + FONT; }

  var DIRS = {
    want: { key: 'want', label: '원해요', color: '#4F46E5' },
    offer: { key: 'offer', label: '드려요', color: '#F2683C' }
  };

  /* 카드 배경 — 실제 포켓몬고 인게임 스페셜 배경(sb_*)과 로케이션 카드(lc_*).
     목록 자체는 data/trade-themes.js (tools/build_trade_themes.py 가 굽는다)에서 온다.
     ch  : 그림에서 실제로 그림이 있는 높이 비율(아래는 게임에서 잘려 나가는 여백이라 잘라 낸다)
     dark: 어두운 배경이라 포켓몬 뒤에 빛무리를 깔아야 하는지
     tint: 그림을 못 받았을 때 대신 까는 색 */
  var THEMES = (window.HUB_TRADE_THEMES && window.HUB_TRADE_THEMES.length)
    ? window.HUB_TRADE_THEMES
    : [{ id: '', label: '배경 없음' }];

  /* 예전 저장값의 배경 이름은 지금 배경으로 옮겨 준다 */
  var THEME_ALIAS = { pink: 'ruby', ultra: 'wormhole', aurora: 'umbra', primal: 'radiance' };

  function themeById(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return null;
  }

  function normTheme(id) {
    var key = String(id == null ? '' : id);
    if (THEME_ALIAS[key]) key = THEME_ALIAS[key];
    return themeById(key) ? key : '';
  }

  /* ───────── 전체 배경(교환표 종이) 6종 ─────────
     카드 한 장 한 장의 배경(THEMES)과 달리, 이미지 전체 바닥에 까는 테마다.
     제목·카드·코멘트가 모두 그 위에 얹힌다.
       megaAll      메가 올스타즈 — 메가 군단 고스트 + 네온 그리드 (그림 바닥)
       megaMewtwo   메가뮤츠 사이코 — 보라·네온 블루 사이코 웨이브 (그림 바닥)
       megaRayquaza 메가레쿠쟈 스카이 — 에메랄드·골드 오로라 (그림 바닥)
       lab          오박사 연구소 — 연한 라벤더 종이 + 연구소 모눈 + 오박사 워터마크
       night        스타더스트 나이트 — 남색 밤하늘 + 별빛 + 은은한 오박사
       clean        몬스터볼 클린 — 거의 흰 종이 + 아주 옅은 몬스터볼 선
     위 셋은 완성된 바닥 그림(assets/trade-sheet-*.webp)을 그대로 깔고, 아래 셋은 브라우저가 그린다.
     ink 는 종이 위에 바로 그리는 글자색(제목·카드 이름·메모). 어두운 테마에서는 밝은 색으로
     바꿔야 이름이 읽힌다. rule·foot 은 구분선 색의 앞부분(rgba 문자열)이다.
     고르는 방법은 하나뿐 — 아래 drawSheet() 가 여섯 중 하나를 뽑고 rollSheet() 가 바로 적용한다. */
  var SHEETS = [
    {
      id: 'megaAll', label: '메가 올스타즈', icon: '🔥', tone: '메가 군단 · 네온 그리드',
      imgSrc: 'assets/trade-sheet-mega-allstars.webp',
      bg: ['#02030A', '#05060F', '#02030A'],
      ink: {
        title: '#FFFFFF', count: '#9BE8FF', empty: '#A6B0DC', name: '#FFFFFF', memo: '#9BE8FF',
        rule: 'rgba(170,220,255,', foot: 'rgba(170,220,255,'
      }
    },
    {
      id: 'megaMewtwo', label: '메가뮤츠 사이코', icon: '🔮', tone: '보라 · 네온 블루 사이코',
      imgSrc: 'assets/trade-sheet-mega-mewtwo.webp',
      bg: ['#02030A', '#0B0824', '#02030A'],
      ink: {
        title: '#FFFFFF', count: '#C9B4FF', empty: '#A79ED8', name: '#FFFFFF', memo: '#C9B4FF',
        rule: 'rgba(196,170,255,', foot: 'rgba(196,170,255,'
      }
    },
    {
      id: 'megaRayquaza', label: '메가레쿠쟈 스카이', icon: '🐉', tone: '에메랄드 · 골드 오로라',
      imgSrc: 'assets/trade-sheet-mega-rayquaza.webp',
      bg: ['#02030A', '#06160F', '#02030A'],
      ink: {
        title: '#FFFFFF', count: '#9CF5C4', empty: '#9CC9B4', name: '#FFFFFF', memo: '#9CF5C4',
        rule: 'rgba(170,245,205,', foot: 'rgba(170,245,205,'
      }
    },
    {
      id: 'lab', label: '오박사 연구소', icon: '🔬', tone: '은은한 워터마크 · 연구소 모눈',
      bg: ['#F6F4FE', '#FBFAFF', '#F4F1FE'],
      glow: ['rgba(214,206,255,.55)', 'rgba(223,231,255,.62)'],
      grid: 'rgba(104,96,190,.052)', gridStrong: 'rgba(104,96,190,.085)',
      ball: 'rgba(96,88,178,.075)',
      obaksa: { color: '#4A43A8', alpha: 0.085 },
      balls: [[1.02, -0.06, 0.20], [0.0, 0.52, 0.10], [-0.03, 1.02, 0.20]],
      ink: {
        title: '#23224A', count: '#5B5FD6', empty: '#7B78A8', name: '#1E2040', memo: '#5A63D8',
        rule: 'rgba(150,140,210,', foot: 'rgba(150,140,210,'
      }
    },
    {
      id: 'night', label: '스타더스트 나이트', icon: '🌙', tone: '남색 밤하늘 · 별빛',
      bg: ['#101534', '#171D46', '#1E2555'],
      glow: ['rgba(96,104,220,.40)', 'rgba(126,88,196,.34)'],
      grid: 'rgba(178,190,255,.045)', gridStrong: 'rgba(178,190,255,.07)',
      ball: 'rgba(190,202,255,.10)',
      obaksa: { color: '#CBD6FF', alpha: 0.10 },
      balls: [[1.04, -0.04, 0.17], [0.01, 0.66, 0.09]],
      ink: {
        title: '#F3F4FF', count: '#AEB7FF', empty: '#98A1D4', name: '#EFF1FF', memo: '#A9B6FF',
        rule: 'rgba(178,190,255,', foot: 'rgba(178,190,255,'
      }
    },
    {
      id: 'clean', label: '몬스터볼 클린', icon: '⚪', tone: '밝고 미니멀 · 몬스터볼 선',
      bg: ['#FFFFFF', '#FBFCFE', '#F4F7FB'],
      glow: ['rgba(228,234,246,.72)', 'rgba(232,238,250,.78)'],
      grid: 'rgba(120,132,168,.032)', gridStrong: 'rgba(120,132,168,.052)',
      ball: 'rgba(120,132,168,.085)',
      obaksa: null,
      balls: [[0.88, 0.24, 0.30]],
      ink: {
        title: '#20243C', count: '#4C5578', empty: '#8A90A8', name: '#1D2136', memo: '#4C5578',
        rule: 'rgba(140,150,180,', foot: 'rgba(140,150,180,'
      }
    }
  ];

  function sheetById(id) {
    var key = String(id == null ? '' : id);
    for (var i = 0; i < SHEETS.length; i++) if (SHEETS[i].id === key) return SHEETS[i];
    return SHEETS[0];
  }

  function hasSheet(id) {
    var key = String(id == null ? '' : id);
    for (var i = 0; i < SHEETS.length; i++) if (SHEETS[i].id === key) return true;
    return false;
  }

  /* 랜덤 뽑기 — 직전에 뽑힌 것만 빼고 여섯 중 하나(같은 게 연달아 나오면 안 뽑힌 것처럼 보인다) */
  function drawSheet(prevId) {
    var pool = [];
    for (var i = 0; i < SHEETS.length; i++) if (SHEETS[i].id !== prevId) pool.push(SHEETS[i]);
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : SHEETS[0];
  }

  /* 그림 바닥(메가 3종)은 처음 필요할 때 받는다 — 자기 사이트 webp라 캔버스가 오염되지 않는다 */
  function sheetImage(sh) {
    if (!sh.imgSrc) return null;
    if (sh.img && sh.img.naturalWidth) return sh.img;
    if (!sh.imgTried) {
      sh.imgTried = true;
      var im = new Image();
      im.onload = function () { sh.img = im; scheduleDraw(); };
      im.onerror = function () { sh.img = null; };
      im.src = sh.imgSrc + '?v=20261209a';
    }
    return (sh.img && sh.img.naturalWidth) ? sh.img : null;
  }

  /* 지금 그리는 종이와 그 위 글자색 — drawBoard·drawCard 가 함께 본다 */
  var SHEET = SHEETS[0];
  var INK = SHEET.ink;

  /* 카드 왼쪽 위 미니 배지 — 그림만 보고도 바로 구분되게 */
  var MARKS = [
    { id: '', label: '배지 없음' },
    { id: 'dmax', label: '다이맥스' },
    { id: 'gmax', label: '거다이맥스' },
    { id: 'sig', label: '전용기' },
    { id: 'guar', label: '반짝확정' }
  ];

  var MARK_STYLE = {
    dmax: { label: '다이맥스', c1: '#7C9CF5', c2: '#3B5BC8', ink: '#FFFFFF', glyph: 'cloud' },
    gmax: { label: '거다이맥스', c1: '#FF5F7E', c2: '#E23157', ink: '#FFFFFF', glyph: 'cloud' },
    sig: { label: '전용기', c1: '#8B5CF6', c2: '#4F46E5', ink: '#FFFFFF', glyph: 'diamond' },
    guar: { label: '반짝확정', c1: '#FFD86B', c2: '#F0A81B', ink: '#4A2B00', glyph: 'spark' }
  };

  function isMark(id) {
    return MARKS.some(function (m) { return m.id === id; });
  }

  /* 교환 조건 칩 — 목록 설정에서 켜고 끈다 */
  var CHIPS = [
    { id: 'remote', label: '비대면 가능', color: '#2563EB' },
    { id: 'now', label: '즉시교환', color: '#059669' },
    { id: 'd30', label: '30일작', color: '#D97706' },
    { id: 'd90', label: '90일작', color: '#DC2626' },
    { id: 'nodex', label: '미도등 가능', color: '#7C3AED' },
    { id: 'area', label: '직거래', color: '#0D9488' }
  ];

  function isChip(id) {
    return CHIPS.some(function (c) { return c.id === id; });
  }

  /* 잡았을 때 쓰인 볼 — 게임에서 포켓몬 카드 오른 아래에 작게 찍힌다 */
  var BALLS = [
    { id: '', label: '볼 표시 없음' },
    { id: 'poke', label: '몬스터볼', file: 'pokeball_sprite.png' },
    { id: 'great', label: '슈퍼볼', file: 'greatball_sprite.png' },
    { id: 'ultra', label: '하이퍼볼', file: 'ultraball_sprite.png' },
    { id: 'master', label: '마스터볼', file: 'masterball_sprite.png' },
    { id: 'premier', label: '프리미어볼', file: 'premierball_sprite.png' },
    { id: 'safari', label: '사파리볼', file: 'wildball_sprite.png' },
    { id: 'beast', label: '울트라볼', file: 'beastball_sprite.png' }
  ];

  function isBall(id) {
    return BALLS.some(function (b) { return b.id === id; });
  }

  function ballById(id) {
    for (var i = 0; i < BALLS.length; i++) if (BALLS[i].id === id) return BALLS[i];
    return null;
  }

  var FORM_LABEL = { alola: '알로라', galar: '가라르', hisui: '히스이', paldea: '팔데아', gmax: '거다이맥스', mega: '메가', special: '특수', costume: '의상' };

  /* 캔버스 레이아웃 — 출력 PNG 는 폭 1,200px, 카드 6열 */
  var W = 1200;
  var PAD = 52;
  var COLS = 6;
  var GAP = 20;
  var CARD = (W - PAD * 2 - GAP * (COLS - 1)) / COLS;   // 166
  var ROW_GAP = 18;
  var NAME_GAP = 44;   /* 카드 아래 이름 자리 — 긴 이름은 두 줄(이름 + 괄호 속 의상·폼) */
  var MEMO_GAP = 18;   /* 이름 아래 메모 한 줄 */
  var BLOCK = CARD + NAME_GAP + MEMO_GAP;               // 카드 + 이름 + 메모

  /* ─────────────── 작은 도우미 ─────────────── */
  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function track(name, params) {
    if (typeof window.gtag === 'function') {
      try { window.gtag('event', name, params || {}); } catch (e) { /* 계측 실패는 무시 */ }
    }
  }

  /* ─────────────── 검색 색인 ─────────────── */
  var INDEX = [];
  var FORM_BY_ID = {};
  var COSTUMES = [];
  var G2 = {};   /* 암컷 그림이 있는 조합: '도감번호|아이콘 꼬리표' → true */
  (function buildIndex() {
    (window.HUB_TRADE_G2 || []).forEach(function (key) { G2[key] = 1; });
    var dex = window.HUB_POKEDEX || [];
    var forms = window.HUB_TRADE_FORMS || [];
    var costumes = window.HUB_TRADE_COSTUMES || [];
    dex.forEach(function (p) {
      INDEX.push({ dex: p.id, name: p.n, en: p.e || '', form: '', base: p.id, icon: '', tag: '' });
    });
    forms.forEach(function (f) {
      INDEX.push({ dex: f.id, name: f.n, en: '', form: f.k, base: f.b, icon: f.c || '', tag: f.t || '' });
      /* 예전 저장값 호환 — 도감에 따로 번호가 있는 폼(지역 폼·거다이맥스)만 기억한다 */
      if (f.id >= 10000) FORM_BY_ID[f.id] = f;
    });
    /* 의상(코스튬) — 도감번호는 기본 종과 같고, 인게임 의상 아이콘 꼬리표(icon)를 들고 다닌다 */
    costumes.forEach(function (c) {
      var entry = { dex: c.b, name: c.n, en: '', form: 'costume', base: c.b, icon: c.c || '', tag: c.l || '' };
      INDEX.push(entry);
      COSTUMES.push(entry);
    });
    /* 같은 도감번호 안에서는 기본 종 → 지역 폼·거다이맥스 → 의상 순서로 보이게 */
    var rank = { '': 0, alola: 1, galar: 1, hisui: 1, paldea: 1, gmax: 1, costume: 2 };
    INDEX.sort(function (a, b) {
      return a.base - b.base || a.dex - b.dex ||
        (rank[a.form] || 0) - (rank[b.form] || 0) ||
        a.name.length - b.name.length;
    });
  })();

  function normalize(text) {
    return String(text || '').toLowerCase().replace(/[\s()·.\-]/g, '');
  }

  function searchIndex(query, opts) {
    var only = !!(opts && opts.costumeOnly);
    var q = normalize(query);
    if (!q) return [];
    /* '의상'·'코스튬'이라고 치면 의상만 모아 보여 준다 */
    var costumeWord = q.indexOf('의상') >= 0 || q.indexOf('코스튬') >= 0 || q.indexOf('costume') >= 0;
    var out = [];
    for (var i = 0; i < INDEX.length; i++) {
      var e = INDEX[i];
      if ((only || costumeWord) && e.form !== 'costume') continue;
      var name = normalize(e.name);
      var score = -1;
      if (costumeWord) score = 1;
      else if (name.indexOf(q) === 0) score = 0;
      else if (name.indexOf(q) > 0) score = 1;
      else if (e.tag && normalize(e.tag).indexOf(q) >= 0) score = 2;
      else if (e.en && e.en.toLowerCase().indexOf(q) >= 0) score = 3;
      else if (/^\d+$/.test(q) && String(e.dex).indexOf(q) === 0) score = 4;
      if (score < 0) continue;
      out.push({ e: e, score: score });
    }
    out.sort(function (a, b) {
      return a.score - b.score || a.e.name.length - b.e.name.length || a.e.dex - b.e.dex;
    });
    /* 폼·의상 이름으로 찾으면 결과가 수십 개다 — 후보를 넉넉히 보여 준다 */
    var max = (only || costumeWord) ? 80 : 60;
    return out.slice(0, max).map(function (x) { return x.e; });
  }

  /* ─────────────── 그림 불러오기 (canvas 용 CORS) ─────────────── */
  var imgCache = {};
  var bgCache = {};

  /* 포켓몬고 인게임 폼 이름 — pogo_assets 아이콘 파일명에 붙는 꼬리표 */
  var FORM_SUFFIX = { alola: 'fALOLA', galar: 'fGALARIAN', hisui: 'fHISUIAN', gmax: 'fGIGANTAMAX' };

  function formSuffix(form, name) {
    if (!form) return '';
    if (form === 'paldea') {
      var n = String(name || '');
      if (n.indexOf('컴뱃') >= 0) return 'fPALDEA_COMBAT';
      if (n.indexOf('아쿠아') >= 0) return 'fPALDEA_AQUA';
      if (n.indexOf('블레이즈') >= 0) return 'fPALDEA_BLAZE';
      return 'fPALDEA';
    }
    return FORM_SUFFIX[form] || '';
  }

  /* 포켓몬고 모델처럼 입체로 보이는 home 렌더 — 이로치는 home/shiny */
  function homePath(dex, shiny) {
    return 'sprites/pokemon/other/home/' + (shiny ? 'shiny/' : '') + dex + '.png';
  }
  function artPath(dex, shiny) {
    return 'sprites/pokemon/other/official-artwork/' + (shiny ? 'shiny/' : '') + dex + '.png';
  }
  function imgKey(it) {
    return String(it.base || it.dex) + '|' + (it.form || '') + '|' + (it.shiny ? 's' : 'n') + '|' +
      it.dex + '|' + (it.icon || '') + '|' + (it.gender || '');
  }

  /* 인게임 아이콘 파일 이름 — pm{도감}.{꼬리표.}{g2.}{s.}icon.png */
  function iconFile(b, fs, shiny, female) {
    return 'pm' + b + '.' + (fs ? fs + '.' : '') + (female ? 'g2.' : '') +
      (shiny ? 's.' : '') + 'icon.png';
  }

  /* 이 항목에 암컷 그림이 있는지 */
  function hasFemale(it) {
    return !!G2[(it.base || it.dex) + '|' + (it.icon || '')];
  }

  function pushIcon(urls, file) {
    /* raw.githubusercontent 가 이 저장소에서는 더 안정적이다 — jsDelivr 는 저장소가 커서
       (50MB 제한) 파일에 따라 403 을 돌려주므로 맨 뒤에 둔다. */
    urls.push(ICON_RAW + file, ICON2_RAW + file, ICON_CDN + file);
  }

  /* 포켓몬고 인게임 아이콘 → (없으면) 3D home → 공식 일러스트 순서.
     지역 폼·거다이맥스는 인게임 아이콘이 아직 없는 종이 있어서, 그때는 폼이 살아 있는
     home/일러스트로 먼저 넘어가고 인게임 기본 아이콘은 맨 뒤에 둔다. */
  function artUrls(dex, base, form, name, shiny, icon, female) {
    var urls = [];
    /* 의상(코스튬)·특수 폼은 인게임 아이콘 꼬리표를 폼 자리에 그대로 끼워 넣는다
       (pm25.cHALLOWEEN_2017.icon.png · 암컷은 ….g2.icon.png · 이로치는 ….s.icon.png) */
    var fs = icon || formSuffix(form, name);
    var b = base || dex;
    var fem = !!(female && G2[b + '|' + fs]);
    if (fem) {
      if (shiny) pushIcon(urls, iconFile(b, fs, true, true));
      pushIcon(urls, iconFile(b, fs, false, true));
    }
    if (shiny) pushIcon(urls, iconFile(b, fs, true, false));
    pushIcon(urls, iconFile(b, fs, false, false));
    urls.push(CDN + homePath(dex, shiny), RAW + homePath(dex, shiny));
    /* home 그림이 아직 없는 폼(일부 거다이맥스 등)은 공식 일러스트로 넘어간다 */
    urls.push(CDN + artPath(dex, shiny), RAW + artPath(dex, shiny));
    if (shiny) {
      urls.push(CDN + homePath(dex, false), RAW + homePath(dex, false));
      urls.push(CDN + artPath(dex, false), RAW + artPath(dex, false));
    }
    if (fs || fem) {
      if (shiny) pushIcon(urls, iconFile(b, '', true, false));
      pushIcon(urls, iconFile(b, '', false, false));
    }
    urls.push(CDN + 'sprites/pokemon/' + dex + '.png', RAW + 'sprites/pokemon/' + dex + '.png');
    return urls;
  }

  function loadArt(it) {
    var key = imgKey(it);
    if (imgCache[key]) return imgCache[key];
    var rec = { img: null, done: false, waiters: [] };
    imgCache[key] = rec;
    var urls = artUrls(it.dex, it.base, it.form, it.name, !!it.shiny, it.icon, it.gender === 'f');
    var i = 0;
    function next() {
      if (i >= urls.length) {
        rec.done = true;
        flush(rec);
        return;
      }
      var im = new Image();
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        next();
      }, 6000);
      im.crossOrigin = 'anonymous';
      im.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        rec.img = im;
        rec.done = true;
        flush(rec);
      };
      im.onerror = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        next();
      };
      im.src = urls[i];
      i += 1;
    }
    next();
    return rec;
  }

  function flush(rec) {
    var list = rec.waiters;
    rec.waiters = [];
    list.forEach(function (fn) { fn(); });
    scheduleDraw();
  }

  function whenArt(it) {
    return new Promise(function (resolve) {
      var rec = loadArt(it);
      if (rec.done) { resolve(rec.img); return; }
      rec.waiters.push(function () { resolve(rec.img); });
      /* 느린 회선에서도 내보내기가 멈추지 않게 하는 안전장치 */
      setTimeout(function () { resolve(rec.img); }, 9000);
    });
  }

  /* 인게임 스페셜·로케이션 배경 — 첫 화면에서는 쓰는 배경만 받는다 */
  function loadBg(id) {
    var t = themeById(id);
    if (!t || !t.file) return null;
    if (bgCache[id]) return bgCache[id];
    var rec = { img: null, done: false, waiters: [] };
    bgCache[id] = rec;
    var urls = [BG_RAW + t.file, BG_CDN + t.file];
    var i = 0;
    function next() {
      if (i >= urls.length) {
        rec.done = true;
        flush(rec);
        return;
      }
      var im = new Image();
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        next();
      }, 9000);
      im.crossOrigin = 'anonymous';
      im.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        rec.img = im;
        rec.done = true;
        flush(rec);
      };
      im.onerror = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        next();
      };
      im.src = urls[i];
      i += 1;
    }
    next();
    return rec;
  }

  function whenBg(id) {
    return new Promise(function (resolve) {
      var rec = loadBg(id);
      if (!rec) { resolve(null); return; }
      if (rec.done) { resolve(rec.img); return; }
      rec.waiters.push(function () { resolve(rec.img); });
      setTimeout(function () { resolve(rec.img); }, 11000);
    });
  }

  /* 잡은 볼 아이콘 (인게임 스프라이트) */
  var ballCache = {};

  function loadBall(id) {
    var b = ballById(id);
    if (!b || !b.file) return null;
    if (ballCache[id]) return ballCache[id];
    var rec = { img: null, done: false, waiters: [] };
    ballCache[id] = rec;
    var urls = [ITEM_RAW + b.file, ITEM_CDN + b.file];
    var i = 0;
    function next() {
      if (i >= urls.length) { rec.done = true; flush(rec); return; }
      var im = new Image();
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        next();
      }, 8000);
      im.crossOrigin = 'anonymous';
      im.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        rec.img = im;
        rec.done = true;
        flush(rec);
      };
      im.onerror = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        next();
      };
      im.src = urls[i];
      i += 1;
    }
    next();
    return rec;
  }

  function whenBall(id) {
    return new Promise(function (resolve) {
      var rec = loadBall(id);
      if (!rec) { resolve(null); return; }
      if (rec.done) { resolve(rec.img); return; }
      rec.waiters.push(function () { resolve(rec.img); });
      setTimeout(function () { resolve(rec.img); }, 9000);
    });
  }

  /* ─────────────── 상태 ─────────────── */
  var state = { title: '교환 목록', comment: '', dir: 'want', chips: [], area: '', items: [], costumeOnly: false, sheet: '' };
  var uidSeq = 1;

  function newItem(entry) {
    return {
      uid: 'i' + (uidSeq++),
      dex: entry.dex,
      base: entry.base || entry.dex,
      name: entry.name,
      form: entry.form || '',
      /* 의상(코스튬)만 인게임 아이콘 꼬리표를 가진다 */
      icon: entry.icon || '',
      dir: state.dir,
      shiny: false,
      theme: '',
      /* 거다이맥스 폼은 넣을 때 배지도 자동으로 — 사용자가 바꿀 수 있다 */
      mark: entry.form === 'gmax' ? 'gmax' : '',
      /* 암컷 그림이 있는 종·의상은 ♀ 토글로 암컷 모습을 고른다 */
      gender: '',
      /* 잡은 볼 표시 (게임 카드 오른 아래) */
      ball: '',
      memo: ''
    };
  }

  function itemsOf(dir) {
    return state.items.filter(function (it) { return it.dir === dir; });
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        v: 1, title: state.title, comment: state.comment, dir: state.dir,
        chips: state.chips, area: state.area, items: state.items, sheet: state.sheet
      }));
    } catch (e) { /* 저장 공간이 막혀도 화면은 계속 쓴다 */ }
  }

  var saveTimer = 0;
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 350);
  }

  function restore() {
    var raw;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    if (!raw) return;
    try {
      var data = JSON.parse(raw);
      if (!data || !data.items) return;
      state.title = typeof data.title === 'string' ? data.title : state.title;
      state.comment = typeof data.comment === 'string' ? data.comment : '';
      state.dir = data.dir === 'offer' ? 'offer' : 'want';
      /* 칩·지역은 새로 더한 항목 — 예전 저장값에는 없어도 그냥 빈 값으로 시작한다 */
      state.chips = Array.isArray(data.chips)
        ? data.chips.filter(function (id, i, arr) { return isChip(id) && arr.indexOf(id) === i; })
        : [];
      state.area = typeof data.area === 'string' ? data.area.slice(0, 10) : '';
      /* 전체 배경 테마 — 마지막으로 뽑혔던 것만 저장해 둔다(들어올 때마다 새로 뽑는다) */
      state.sheet = hasSheet(data.sheet) ? data.sheet : '';
      state.items = data.items.filter(function (it) {
        return it && it.dex && typeof it.name === 'string';
      }).map(function (it) {
        return {
          uid: 'i' + (uidSeq++),
          dex: Number(it.dex),
          /* 예전 저장값에는 포켓몬고 도감번호(base)가 없다 — 폼 표에서 찾아 채운다 */
          base: Number(it.base) > 0
            ? Number(it.base)
            : (it.form && FORM_BY_ID[Number(it.dex)] ? FORM_BY_ID[Number(it.dex)].b : Number(it.dex)),
          name: String(it.name),
          form: it.form || '',
          icon: typeof it.icon === 'string' ? it.icon : '',
          dir: it.dir === 'offer' ? 'offer' : 'want',
          shiny: !!it.shiny,
          theme: normTheme(it.theme),
          /* 배지를 고른 적이 있으면 그 값을 그대로(없음 포함), 예전 저장값이면 거다이맥스 폼만 자동 */
          mark: Object.prototype.hasOwnProperty.call(it, 'mark') && isMark(it.mark)
            ? (it.mark || '')
            : (it.form === 'gmax' ? 'gmax' : ''),
          gender: it.gender === 'f' ? 'f' : '',
          ball: isBall(it.ball) ? it.ball : '',
          memo: typeof it.memo === 'string' ? it.memo.slice(0, 40) : ''
        };
      });
    } catch (e) { /* 깨진 저장값은 버린다 */ }
  }

  /* ─────────────── 화면: 목록 ─────────────── */
  /* 목록·검색 썸네일도 같은 포켓몬고 인게임 아이콘을 쓴다 — 이로치면 이로치 색.
     캔버스와 같은 순서(인게임 폼 아이콘 → 3D home → 공식 일러스트)로 넘긴다. */
  function thumbSrcs(dex, base, form, name, shiny, icon, female) {
    var fs = icon || formSuffix(form, name);
    var b = base || dex;
    var fem = !!(female && G2[b + '|' + fs]);
    var out = [];
    if (fem) {
      if (shiny) out.push(ICON_RAW + iconFile(b, fs, true, true));
      out.push(ICON_RAW + iconFile(b, fs, false, true));
      out.push(ICON2_RAW + iconFile(b, fs, false, true));
    }
    if (shiny) out.push(ICON_RAW + iconFile(b, fs, true, false));
    out.push(ICON_RAW + iconFile(b, fs, false, false));
    out.push(ICON2_RAW + iconFile(b, fs, false, false));
    if (fs || fem) {
      out.push(ICON_RAW + iconFile(b, '', shiny, false));
      out.push(ICON2_RAW + iconFile(b, '', shiny, false));
    }
    out.push(CDN + homePath(dex, !!shiny));
    out.push(CDN + artPath(dex, !!shiny));
    return out;
  }

  function thumbTag(dex, base, form, name, shiny, icon, size, cls, female) {
    var urls = thumbSrcs(dex, base, form, name, !!shiny, icon, !!female);
    return '<img' + (cls ? ' class="' + cls + '"' : '') +
      ' src="' + urls[0] + '" data-tl-thumb="' + urls.join('|') + '" data-i="0"' +
      ' alt="" width="' + size + '" height="' + size + '" loading="lazy">';
  }

  /* 그림이 막히면 다음 주소로 — 이미지 error 는 버블하지 않아 캡처 단계에서 받는다 */
  function bindThumbFallback() {
    document.addEventListener('error', function (e) {
      var img = e.target;
      if (!img || img.tagName !== 'IMG') return;
      /* 배경 썸네일은 못 받으면 바탕색만 남기고 그림을 감춘다 — 판이 깨져 보이지 않게 */
      if (img.hasAttribute('data-tl-bg')) { img.style.display = 'none'; return; }
      if (!img.hasAttribute('data-tl-thumb')) return;
      var urls = img.getAttribute('data-tl-thumb').split('|');
      var i = Number(img.getAttribute('data-i') || 0) + 1;
      if (i < urls.length) {
        img.setAttribute('data-i', String(i));
        img.src = urls[i];
      } else {
        img.style.visibility = 'hidden';
      }
    }, true);
  }

  /* ── 배경 고르기 ──
     목록 줄에는 지금 고른 배경의 실제 그림 썸네일 + 이름을 작게 보여 주고,
     누르면 76종(배경 없음 포함) 썸네일 판이 열려 눈으로 보고 검색해서 바로 고른다. */
  function themeCat(t) {
    if (!t || !t.file) return 'none';
    /* 인게임 파일 이름으로 나눈다 — sb_ 는 스페셜 배경, lc_ 는 로케이션 카드 */
    return t.file.indexOf('sb_') === 0 ? 'special' : 'location';
  }

  var THEME_COUNT = { all: THEMES.length, special: 0, location: 0 };
  THEMES.forEach(function (t) {
    var c = themeCat(t);
    if (c !== 'none') THEME_COUNT[c] += 1;
  });

  function bgThumbUrl(t) {
    /* 판·미리보기에는 빌드 때 만들어 둔 작은 그림(assets/trade-bg/*.webp)을 쓴다.
       예전 데이터처럼 썸네일이 없으면 원본 그림으로 넘어간다. */
    return t.t || (BG_CDN + t.file);
  }

  /* 목록 줄의 배경 버튼 — 썸네일 · 이름 · 화살표 */
  function themePickHtml(it) {
    var t = themeById(it.theme);
    var has = !!(t && t.file);
    var label = has ? t.label : '배경 없음';
    var pic = has
      ? '<span class="tl-theme-pic" style="background-color:' + (t.tint || '#EEF1F7') + '">' +
          '<img data-tl-bg src="' + bgThumbUrl(t) + '" alt="" loading="lazy" decoding="async">' +
        '</span>'
      : '<span class="tl-theme-pic is-none" aria-hidden="true">없음</span>';
    return '<button class="tl-theme' + (has ? ' has-bg' : '') + '" type="button" data-act="theme"' +
      ' aria-haspopup="dialog" aria-expanded="false"' +
      ' aria-label="' + esc(it.name) + ' 카드 배경 고르기 — 지금 ' + esc(label) + '">' +
      pic +
      '<span class="tl-theme-name">' + esc(label) + '</span>' +
      '<svg class="tl-theme-caret" aria-hidden="true"><use href="#ico-caret"></use></svg>' +
    '</button>';
  }

  function markOptions(selected) {
    return MARKS.map(function (m) {
      return '<option value="' + m.id + '"' + (m.id === selected ? ' selected' : '') + '>' +
        esc(m.label) + '</option>';
    }).join('');
  }

  function ballOptions(selected) {
    return BALLS.map(function (b) {
      return '<option value="' + b.id + '"' + (b.id === selected ? ' selected' : '') + '>' +
        esc(b.label) + '</option>';
    }).join('');
  }

  function rowHtml(it) {
    var badge = it.form ? '<span class="tl-badge is-' + it.form + '">' + esc(FORM_LABEL[it.form] || '') + '</span>' : '';
    var gender = hasFemale(it)
      ? '<button class="tl-gender' + (it.gender === 'f' ? ' is-on' : '') + '" type="button" data-act="gender"' +
        ' aria-pressed="' + (it.gender === 'f' ? 'true' : 'false') + '" title="암컷 그림으로 표시">♀</button>'
      : '';
    return '' +
      '<li class="tl-row" data-uid="' + it.uid + '">' +
        thumbTag(it.dex, it.base, it.form, it.name, it.shiny, it.icon, 44, 'tl-thumb', it.gender === 'f') +
        '<div class="tl-row-main">' +
          '<p class="tl-name">' + esc(it.name) + ' ' + badge + '</p>' +
          '<div class="tl-row-tools">' +
            '<button class="tl-shiny' + (it.shiny ? ' is-on' : '') + '" type="button" data-act="shiny"' +
              ' aria-pressed="' + (it.shiny ? 'true' : 'false') + '" title="이로치 표시">✨ 이로치</button>' +
            gender +
            '<select class="tl-mark" data-act="mark" aria-label="' + esc(it.name) + ' 그림 위 배지">' +
              markOptions(it.mark) + '</select>' +
            '<select class="tl-ball" data-act="ball" aria-label="' + esc(it.name) + ' 잡은 볼">' +
              ballOptions(it.ball) + '</select>' +
            themePickHtml(it) +
            '<input class="tl-memo" data-act="memo" type="text" maxlength="24" autocomplete="off"' +
              ' value="' + esc(it.memo) + '" placeholder="한 줄 메모 (예: 전용기 보유)"' +
              ' aria-label="' + esc(it.name) + ' 한 줄 메모">' +
          '</div>' +
        '</div>' +
        '<div class="tl-row-move">' +
          '<button type="button" data-act="up" aria-label="' + esc(it.name) + ' 위로">↑</button>' +
          '<button type="button" data-act="down" aria-label="' + esc(it.name) + ' 아래로">↓</button>' +
          '<button class="tl-del" type="button" data-act="del" aria-label="' + esc(it.name) + ' 빼기">✕</button>' +
        '</div>' +
      '</li>';
  }

  function renderRows() {
    ['want', 'offer'].forEach(function (dir) {
      var list = itemsOf(dir);
      var html = list.map(rowHtml).join('');
      $('#tl-' + dir + '-rows').innerHTML = html;
      $('#tl-' + dir + '-count').textContent = String(list.length);
      $('#tl-' + dir + '-empty').hidden = list.length > 0;
    });
    renderCounts();
    renderActions();
  }

  function renderCounts() {
    var w = itemsOf('want').length;
    var o = itemsOf('offer').length;
    $('#tl-counts').textContent = '원해요 ' + w + ' · 드려요 ' + o;
  }

  function renderActions() {
    var empty = state.items.length === 0;
    $('#tl-save').disabled = empty;
    $('#tl-copy').disabled = empty;
    $('#tl-share').disabled = empty;
  }

  /* ─────────────── 화면: 카드 배경 고르기 판 ─────────────── */
  var pick = {
    el: null, grid: null, q: null, empty: null, foot: null, sub: null, clearBtn: null,
    tabs: [], uid: '', tab: 'all', query: '', opener: null
  };

  function buildPicker() {
    var el = $('#tl-picker');
    if (!el) return;
    pick.el = el;
    pick.grid = $('#tl-picker-grid');
    pick.q = $('#tl-picker-q');
    pick.empty = $('#tl-picker-empty');
    pick.foot = $('#tl-picker-foot');
    pick.sub = $('#tl-picker-sub');
    pick.clearBtn = el.querySelector('[data-bg="clear"]');
    pick.tabs = $$('#tl-picker [data-bg-tab]');

    var counts = { all: THEME_COUNT.all, special: THEME_COUNT.special, location: THEME_COUNT.location };
    Object.keys(counts).forEach(function (k) {
      var node = el.querySelector('[data-bg-count="' + k + '"]');
      if (node) node.textContent = String(counts[k]);
    });

    el.addEventListener('click', function (e) {
      var card = e.target.closest('[data-theme-id]');
      if (card) { pickTheme(card.getAttribute('data-theme-id')); return; }
      var tab = e.target.closest('[data-bg-tab]');
      if (tab) { setPickTab(tab.getAttribute('data-bg-tab')); return; }
      var act = e.target.closest('[data-bg]');
      if (act) {
        var what = act.getAttribute('data-bg');
        if (what === 'close') closePicker();
        else if (what === 'clear') {
          pick.q.value = '';
          pick.query = '';
          pick.clearBtn.hidden = true;
          renderPicker();
          pick.grid.scrollTop = 0;
          pick.q.focus();
        }
        return;
      }
      /* 판 바깥(백드롭)을 누르면 닫기 */
      if (e.target === el) closePicker();
    });

    pick.q.addEventListener('input', function () {
      pick.query = pick.q.value;
      pick.clearBtn.hidden = !pick.q.value;
      renderPicker();
      pick.grid.scrollTop = 0;
    });

    /* Esc 로 닫거나 close() 를 부른 뒤 — 잠금을 풀고 누른 버튼으로 초점을 돌린다 */
    el.addEventListener('close', function () {
      document.body.classList.remove('tl-lock');
      if (pick.opener && pick.opener.isConnected) {
        pick.opener.setAttribute('aria-expanded', 'false');
        try { pick.opener.focus({ preventScroll: true }); } catch (err) { pick.opener.focus(); }
      }
      pick.uid = '';
      pick.opener = null;
    });
  }

  function setPickTab(key) {
    if (!key) return;
    pick.tab = key;
    pick.tabs.forEach(function (b) {
      var on = b.getAttribute('data-bg-tab') === key;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderPicker();
    pick.grid.scrollTop = 0;
  }

  function pickMatch(t, q) {
    if (!q) return true;
    return normalize(t.label + ' ' + (t.g || '') + ' ' + t.id).indexOf(q) >= 0;
  }

  function pickerCardHtml(t, selected) {
    var has = !!t.file;
    var pic = has
      ? '<span class="tl-bg-pic" style="background-color:' + (t.tint || '#EEF1F7') + '">' +
          '<img data-tl-bg src="' + bgThumbUrl(t) + '" alt="" loading="lazy" decoding="async">' +
        '</span>'
      : '<span class="tl-bg-pic is-none">배경 없음</span>';
    return '<button class="tl-bg-card' + (selected ? ' is-on' : '') + '" type="button" role="option"' +
      ' aria-selected="' + (selected ? 'true' : 'false') + '" data-theme-id="' + esc(t.id) + '"' +
      ' title="' + esc(t.label) + '">' +
      pic + '<span class="tl-bg-name">' + esc(t.label) + '</span>' +
    '</button>';
  }

  function renderPicker() {
    if (!pick.grid) return;
    var item = null;
    state.items.forEach(function (it) { if (it.uid === pick.uid) item = it; });
    var sel = item ? item.theme : '';
    var q = normalize(pick.query);
    var groups = [
      { key: 'none', title: '', list: THEMES.filter(function (t) { return !t.file; }) },
      { key: 'special', title: '스페셜 · 고페스트 · GO투어 · 월드챔피언십', list: THEMES.filter(function (t) { return themeCat(t) === 'special'; }) },
      { key: 'location', title: '로케이션 · 도시 · 축제', list: THEMES.filter(function (t) { return themeCat(t) === 'location'; }) }
    ];
    var html = '';
    var shown = 0;
    groups.forEach(function (g) {
      /* ‘배경 없음’은 어느 탭에서도 맨 위에 — 배경을 빼는 길이 늘 보이게 */
      if (g.key !== 'none' && pick.tab !== 'all' && pick.tab !== g.key) return;
      var list = g.list.filter(function (t) { return pickMatch(t, q); });
      if (!list.length) return;
      if (g.title) html += '<h3 class="tl-bg-sec">' + esc(g.title) + ' <span>' + list.length + '</span></h3>';
      html += list.map(function (t) { return pickerCardHtml(t, t.id === sel); }).join('');
      shown += list.length;
    });
    pick.grid.innerHTML = html;
    pick.empty.hidden = shown > 0;
    var selTheme = themeById(sel);
    pick.foot.innerHTML = '배경 <b>' + shown + '</b>종 보이는 중 · 지금 고른 배경 <b>' +
      esc(selTheme && selTheme.file ? selTheme.label : '배경 없음') + '</b>';
  }

  function openPicker(uid, opener) {
    if (!pick.el) return;
    pick.uid = uid;
    pick.opener = opener || null;
    pick.query = '';
    pick.q.value = '';
    if (pick.clearBtn) pick.clearBtn.hidden = true;
    pick.tab = 'all';
    pick.tabs.forEach(function (b) {
      var on = b.getAttribute('data-bg-tab') === 'all';
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderPicker();
    if (opener) opener.setAttribute('aria-expanded', 'true');
    document.body.classList.add('tl-lock');
    if (typeof pick.el.showModal === 'function') {
      if (!pick.el.open) pick.el.showModal();
    } else {
      pick.el.setAttribute('open', '');
    }
    try { pick.el.focus({ preventScroll: true }); } catch (err) { /* 초점 이동 실패는 무시 */ }
    /* 지금 고른 배경이 한가운데 오게 — 76종을 처음부터 훑지 않아도 되게 */
    var onCard = pick.grid.querySelector('.tl-bg-card.is-on');
    pick.grid.scrollTop = onCard ? Math.max(0, onCard.offsetTop - pick.grid.clientHeight / 2) : 0;
  }

  function closePicker() {
    if (!pick.el) return;
    if (pick.el.open && typeof pick.el.close === 'function') {
      pick.el.close();
      return;
    }
    pick.el.removeAttribute('open');
    document.body.classList.remove('tl-lock');
    if (pick.opener && pick.opener.isConnected) {
      pick.opener.setAttribute('aria-expanded', 'false');
      try { pick.opener.focus({ preventScroll: true }); } catch (err) { /* 무시 */ }
    }
    pick.uid = '';
    pick.opener = null;
  }

  function pickTheme(id) {
    var uid = pick.uid;
    var item = null;
    state.items.forEach(function (it) { if (it.uid === uid) item = it; });
    if (!item) { closePicker(); return; }
    item.theme = normTheme(id);
    loadBg(item.theme);
    /* 목록 줄의 썸네일·이름만 그 자리에서 갈아 끼운다 (다시 그리면 입력 중인 메모가 풀린다) */
    var row = document.querySelector('.tl-row[data-uid="' + uid + '"]');
    if (row) {
      var old = row.querySelector('[data-act="theme"]');
      if (old) {
        var holder = document.createElement('div');
        holder.innerHTML = themePickHtml(item);
        var fresh = holder.firstChild;
        old.parentNode.replaceChild(fresh, old);
        pick.opener = fresh;
      }
    }
    scheduleDraw();
    saveSoon();
    track('trade_theme', { theme: item.theme || 'none', pokemon: item.name, via: 'picker' });
    closePicker();
  }

  /* ─────────────── 화면: 검색 콤보박스 ─────────────── */
  var suggestOpen = false;
  var activeIndex = -1;
  var currentList = [];

  /* 검색·빠른 찾기 결과 — 의상 칩이 켜져 있으면 의상 안에서만 찾는다 */
  function suggestEntries(query) {
    var q = String(query || '').trim();
    if (state.costumeOnly) {
      if (!q) return COSTUMES.slice();
      return searchIndex(q, { costumeOnly: true });
    }
    return searchIndex(q);
  }

  function renderQuick() {
    var btn = $('#tl-quick-costume');
    if (!btn) return;
    btn.classList.toggle('is-on', state.costumeOnly);
    btn.setAttribute('aria-pressed', state.costumeOnly ? 'true' : 'false');
  }

  function closeSuggest() {
    suggestOpen = false;
    activeIndex = -1;
    $('#tl-suggest').hidden = true;
    $('#tl-query').setAttribute('aria-expanded', 'false');
  }

  function renderSuggest(query) {
    var list = suggestEntries(query);
    currentList = list;
    var box = $('#tl-suggest');
    if (!list.length) {
      box.innerHTML = state.costumeOnly
        ? '<li class="tl-suggest-empty" role="option" aria-disabled="true">의상(코스튬) 안에는 그 이름이 없단다. 칩을 한 번 더 눌러 의상 찾기를 끄면 전체 도감에서 찾을 수 있어.</li>'
        : '<li class="tl-suggest-empty" role="option" aria-disabled="true">찾는 이름이 없단다. ‘거다이맥스’·‘알로라’처럼 폼을 붙이거나, 의상은 ‘의상’·‘할로윈’처럼 치면 된단다.</li>';
      box.hidden = false;
      suggestOpen = true;
      activeIndex = -1;
      $('#tl-query').setAttribute('aria-expanded', 'true');
      return;
    }
    var head = (state.costumeOnly && !String(query || '').trim())
      ? '<li class="tl-suggest-head" role="presentation">의상(코스튬) ' + COSTUMES.length + '종 — 누르면 넣는단다</li>'
      : '';
    box.innerHTML = head + list.map(function (e, i) {
      var badge = e.form ? '<span class="tl-badge is-' + e.form + '">' + esc(FORM_LABEL[e.form] || '') + '</span>' : '';
      return '<li class="tl-suggest-item" role="option" id="tl-opt-' + i + '" data-i="' + i + '"' +
        ' aria-selected="' + (i === 0 ? 'true' : 'false') + '">' +
        thumbTag(e.dex, e.base, e.form, e.name, false, e.icon, 34, '') +
        '<span class="tl-suggest-name">' + esc(e.name) + '</span>' + badge +
        '<span class="tl-suggest-no">#' + (e.base || e.dex) + '</span>' +
        '</li>';
    }).join('');
    box.hidden = false;
    suggestOpen = true;
    activeIndex = 0;
    $('#tl-query').setAttribute('aria-expanded', 'true');
    $('#tl-query').setAttribute('aria-activedescendant', 'tl-opt-0');
  }

  function highlight(index) {
    if (!currentList.length) return;
    activeIndex = clamp(index, 0, currentList.length - 1);
    $$('#tl-suggest .tl-suggest-item').forEach(function (el, i) {
      el.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');
    });
    var el = document.getElementById('tl-opt-' + activeIndex);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    $('#tl-query').setAttribute('aria-activedescendant', 'tl-opt-' + activeIndex);
  }

  /* ─────────────── 항목 추가·삭제·이동 ─────────────── */
  function addItem(entry) {
    var it = newItem(entry);
    state.items.push(it);
    /* 방금 넣은 포켓몬 그림도 바로 받아 온다 — 안 받으면 새로고침 전까지 미리보기에 빈 자리로 남는다 */
    loadArt(it);
    renderRows();
    scheduleDraw();
    saveSoon();
    save();
    var dirLabel = DIRS[it.dir].label;
    toast('‘' + it.name + '’을 ' + dirLabel + '에 넣었단다');
    track('trade_add', { pokemon: it.name, dex: it.dex, dir: it.dir, form: it.form || '' });
  }

  var lastRemoved = null;

  function removeItem(uid) {
    var idx = -1;
    for (var i = 0; i < state.items.length; i++) if (state.items[i].uid === uid) idx = i;
    if (idx < 0) return;
    var it = state.items[idx];
    state.items.splice(idx, 1);
    lastRemoved = { item: it, index: idx };
    renderRows();
    scheduleDraw();
    save();
    toast('‘' + it.name + '’을 뺐단다', { label: '되돌리기', run: undoRemove });
    track('trade_remove', { pokemon: it.name, dir: it.dir });
  }

  function undoRemove() {
    if (!lastRemoved) return;
    var at = clamp(lastRemoved.index, 0, state.items.length);
    state.items.splice(at, 0, lastRemoved.item);
    lastRemoved = null;
    renderRows();
    scheduleDraw();
    save();
  }

  function moveItem(uid, delta) {
    var it = null;
    for (var i = 0; i < state.items.length; i++) if (state.items[i].uid === uid) it = state.items[i];
    if (!it) return;
    var group = itemsOf(it.dir);
    var pos = group.indexOf(it);
    var target = pos + delta;
    if (target < 0 || target >= group.length) return;
    var other = group[target];
    var a = state.items.indexOf(it);
    var b = state.items.indexOf(other);
    state.items[a] = other;
    state.items[b] = it;
    renderRows();
    scheduleDraw();
    save();
  }

  /* ─────────────── 토스트 ─────────────── */
  var toastTimer = 0;
  function toast(message, action) {
    var el = $('#tl-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tl-toast';
      el.className = 'tl-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.innerHTML = '<span>' + esc(message) + '</span>';
    if (action) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = action.label;
      btn.addEventListener('click', function () {
        action.run();
        el.classList.remove('is-on');
      });
      el.appendChild(btn);
    }
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, action ? 4200 : 2200);
  }

  /* =========================================================
     캔버스 그리기
     ========================================================= */

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(typeof r === 'number' ? r : 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitText(ctx, text, maxW) {
    text = String(text == null ? '' : text);
    if (ctx.measureText(text).width <= maxW) return text;
    var s = text;
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
  }

  /* 이름이 카드 폭을 넘으면 글자를 줄여 본다 */
  function shrinkFit(ctx, text, maxW, sizes, weight) {
    for (var i = 0; i < sizes.length; i++) {
      ctx.font = font(sizes[i], weight);
      if (ctx.measureText(text).width <= maxW) return sizes[i];
    }
    ctx.font = font(sizes[sizes.length - 1], weight);
    return sizes[sizes.length - 1];
  }

  function sparkle(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (var i = 0; i < 4; i++) {
      var a = (Math.PI / 2) * i - Math.PI / 2;
      var a2 = a + Math.PI / 4;
      var x1 = Math.cos(a) * r;
      var y1 = Math.sin(a) * r;
      var x2 = Math.cos(a2) * r * 0.28;
      var y2 = Math.sin(a2) * r * 0.28;
      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.quadraticCurveTo(x2, y2, Math.cos(a + Math.PI / 2) * r, Math.sin(a + Math.PI / 2) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* 카드 안쪽 배경 — 실제 포켓몬고 인게임 스페셜·로케이션 배경을 카드에 꽉 차게 깐다.
     세로로 남는 여백(게임에서 잘려 나가는 아래쪽)은 잘라 내고, 가로는 가운데를 남긴다.
     그림을 아직 못 받았거나 실패하면 배경 색 그라데이션으로 대신해 빈 카드가 되지 않게 한다. */
  function paintBg(ctx, x, y, w, h, id) {
    ctx.save();
    roundRect(ctx, x, y, w, h, 18);
    ctx.clip();

    var t = themeById(id);
    var rec = t && t.file ? bgCache[t.id] : null;
    var img = rec && rec.img;

    if (!img) {
      var base = ctx.createLinearGradient(x, y, x + w, y + h);
      base.addColorStop(0, t && t.file ? (t.tint || '#EEEAFB') : '#FFFFFF');
      base.addColorStop(1, t && t.file ? (t.tint || '#EEEAFB') : '#FAF8FF');
      ctx.fillStyle = base;
      ctx.fillRect(x, y, w, h);
      if (t && t.file) {
        var lift = ctx.createLinearGradient(x, y, x, y + h);
        lift.addColorStop(0, 'rgba(255,255,255,.55)');
        lift.addColorStop(1, 'rgba(255,255,255,.08)');
        ctx.fillStyle = lift;
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();
      return;
    }

    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    if (!iw || !ih) { ctx.restore(); return; }
    /* 게임 원본에서 실제 그림이 있는 높이만 쓴다 (아래는 빈 색 띠) */
    var sh = Math.max(1, ih * (t.ch || 1));
    var s = Math.max(w / iw, h / sh);
    var dw = iw * s;
    var dh = sh * s;
    ctx.drawImage(img, 0, 0, iw, sh, x + (w - dw) / 2, y, dw, dh);
    ctx.restore();
  }


  /* 아이콘마다 캔버스 여백이 달라서(어떤 건 꽉 차 있고, 256×256 판은 여백이 크다)
     알파가 있는 부분만 잘라 낸다. 그러면 어느 출처에서 왔든 카드 안에서 크기가 같아진다.
     결과는 그림에 붙여 두고(CORS 로 받았으니 getImageData 가 열린다) 화면마다 다시 재지 않는다. */
  function artBox(img) {
    if (img._tlBoxDone) return img._tlBox;
    var w = img.naturalWidth || img.width;
    var h = img.naturalHeight || img.height;
    if (!w || !h) return null;                 /* 아직 안 풀린 그림 — 다음에 다시 */
    img._tlBoxDone = true;
    img._tlBox = null;
    if (w > 600 || h > 600) return null;
    try {
      var c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      var cx = c.getContext('2d');
      cx.drawImage(img, 0, 0);
      var d = cx.getImageData(0, 0, w, h).data;
      var x0 = w, y0 = h, x1 = 0, y1 = 0, found = false;
      for (var y = 0; y < h; y++) {
        var row = y * w * 4;
        for (var x = 0; x < w; x++) {
          if (d[row + x * 4 + 3] > 10) {
            found = true;
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (!found) return null;
      x1 += 1;
      y1 += 1;
      /* 여백이 거의 없는 그림은 그대로 쓰는 편이 깔끔하다 */
      if ((x1 - x0) > w * 0.92 && (y1 - y0) > h * 0.92) return null;
      img._tlBox = [x0, y0, x1 - x0, y1 - y0];
    } catch (e) {
      img._tlBox = null;
    }
    return img._tlBox;
  }

  function drawArt(ctx, img, x, y, w, h) {
    if (!img) {
      /* 그림을 못 받았을 때 — 사이트와 같은 몬스터볼 자리 */
      var r = Math.min(w, h) * 0.22;
      var cx = x + w / 2;
      var cy = y + h / 2;
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#8E8AB8';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.32, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      return;
    }
    var box = artBox(img);
    var sx = box ? box[0] : 0;
    var sy = box ? box[1] : 0;
    var iw = box ? box[2] : (img.naturalWidth || img.width);
    var ih = box ? box[3] : (img.naturalHeight || img.height);
    if (!iw || !ih) return;
    var s = Math.min(w / iw, h / ih);
    var dw = iw * s;
    var dh = ih * s;
    ctx.drawImage(img, sx, sy, iw, ih, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  /* 카드 왼쪽 위 미니 배지 — 오른쪽 위 이로치 ✨ 와 겹치지 않게 폭을 제한한다 */
  function drawMark(ctx, id, x, y) {
    var s = MARK_STYLE[id];
    if (!s) return;

    var sizes = [13, 12, 11, 10];
    var h = 25;
    var padX = 8;
    var iconW = 15;
    var maxW = CARD - 36;
    var label = s.label;
    var tw = 0;
    var w = 0;
    var fs = sizes[sizes.length - 1];
    for (var i = 0; i < sizes.length; i++) {
      fs = sizes[i];
      ctx.font = font(fs, 800);
      tw = ctx.measureText(label).width;
      w = padX * 2 + iconW + tw;
      if (w <= maxW) break;
    }
    if (w > maxW) {
      label = fitText(ctx, label, maxW - padX * 2 - iconW);
      tw = ctx.measureText(label).width;
      w = padX * 2 + iconW + tw;
    }

    var px = x + 8;
    var py = y + 8;

    ctx.save();
    ctx.shadowColor = 'rgba(20,16,50,.22)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    var g = ctx.createLinearGradient(px, py, px + w, py + h);
    g.addColorStop(0, s.c1);
    g.addColorStop(1, s.c2);
    ctx.fillStyle = g;
    roundRect(ctx, px, py, w, h, h / 2);
    ctx.fill();
    ctx.restore();

    /* 어두운 스페셜 배경에서도 경계가 서게 얇은 흰 테두리 */
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 1.1;
    roundRect(ctx, px + 0.55, py + 0.55, w - 1.1, h - 1.1, h / 2);
    ctx.stroke();

    var ix = px + padX + 6;
    var iy = py + h / 2;
    ctx.fillStyle = s.ink;
    if (s.glyph === 'cloud') {
      ctx.beginPath();
      ctx.arc(ix - 2.6, iy + 0.6, 2.5, 0, Math.PI * 2);
      ctx.arc(ix + 1.6, iy - 1.4, 3.2, 0, Math.PI * 2);
      ctx.arc(ix + 5.4, iy + 0.4, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      roundRect(ctx, ix - 3.6, iy + 0.4, 10.4, 3, 1.5);
      ctx.fill();
    } else if (s.glyph === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(ix + 0.6, iy - 4.6);
      ctx.lineTo(ix + 4, iy);
      ctx.lineTo(ix + 0.6, iy + 4.6);
      ctx.lineTo(ix - 2.8, iy);
      ctx.closePath();
      ctx.fill();
    } else {
      sparkle(ctx, ix + 0.6, iy, 4.8, s.ink);
    }

    ctx.font = font(fs, 800);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = s.ink;
    ctx.fillText(label, px + padX + iconW, py + h / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';
  }

  function drawPill(ctx, label, x, y, color) {
    ctx.font = font(22, 800);
    var tw = ctx.measureText(label).width;
    var pw = tw + 46;
    ctx.fillStyle = color;
    roundRect(ctx, x, y, pw, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + pw / 2, y + 23);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    return pw;
  }

  /* 섹션 하나(원해요 / 드려요) — opts 로 시작 x·폭·열 수·알약 아래 간격을 받는다.
     양쪽 다 3마리 이하면 3열씩 반으로 나눠 나란히 그리고(opts.cols=3), 크면 6열로 쌓는다. */
  function drawSection(ctx, dir, items, top, H, opts) {
    opts = opts || {};
    var meta = DIRS[dir];
    var x0 = opts.x0 == null ? PAD : opts.x0;
    var width = opts.width == null ? (W - PAD * 2) : opts.width;
    var cols = opts.cols || COLS;
    var pillGap = opts.pillGap == null ? 26 : opts.pillGap;
    var pw = drawPill(ctx, meta.label + ' ' + items.length, x0, top, meta.color);

    /* 알약 옆 구분선 — 오른쪽으로 갈수록 옅어지게 */
    var lineY = top + 22;
    var grad = ctx.createLinearGradient(x0 + pw + 18, 0, x0 + width, 0);
    grad.addColorStop(0, INK.rule + '.55)');
    grad.addColorStop(1, INK.rule + '0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0 + pw + 18, lineY);
    ctx.lineTo(x0 + width, lineY);
    ctx.stroke();

    /* 메모가 하나도 없는 섹션이면 이름 아래 빈 메모 줄만큼을 덜어 낸다 */
    var hasMemo = items.some(function (it) { return String(it.memo || '').trim(); });
    var blockH = CARD + NAME_GAP + (hasMemo ? MEMO_GAP : 0);
    var gridTop = top + 44 + pillGap;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var col = i % cols;
      var row = Math.floor(i / cols);
      drawCard(ctx, it, x0 + col * (CARD + GAP), gridTop + row * (blockH + ROW_GAP));
    }
    var rows = Math.ceil(items.length / cols);
    return gridTop + rows * blockH + (rows - 1) * ROW_GAP;
  }

  /* ───────── 마릿수에 맞춘 여백 ─────────
     목록이 짧을 때(내용 줄이 두 줄 이하)는 위아래·사이 여백을 줄여 캔버스 높이를 타이트하게 줄인다.
     원해요·드려요가 양쪽 다 3마리 이하면 6열을 3열씩 반으로 나눠 한 줄에 나란히 그린다.
     (한쪽만 있거나 한쪽이 4마리 이상이면 지금처럼 위아래로 쌓는다) */
  function boardLayout(st) {
    var w = 0, o = 0;
    st.items.forEach(function (it) { if (it.dir === 'want') w += 1; else o += 1; });
    var side = (w > 0 && o > 0 && w <= 3 && o <= 3);
    var cols = side ? 3 : COLS;
    var rows = side
      ? Math.max(Math.ceil(w / cols), Math.ceil(o / cols))
      : Math.ceil(w / cols) + Math.ceil(o / cols);
    return rows <= 2 ? {
      tight: true, side: side, cols: cols, rows: rows,
      padTop: 40, padBottom: 30, titleSize: 46, titleBase: 46, titleGap: 22,
      chipGap: 18, pillGap: 16, sectionGap: 16, footerGap: 18
    } : {
      tight: false, side: side, cols: cols, rows: rows,
      padTop: PAD, padBottom: PAD, titleSize: 52, titleBase: 52, titleGap: 44,
      chipGap: 30, pillGap: 26, sectionGap: 34, footerGap: 60
    };
  }

  function canvasHeight(endY, st) {
    var L = boardLayout(st);
    return Math.max(440, Math.round((endY + L.padBottom) / 10) * 10);
  }

  /* 의상(코스튬) 표시 — 카드 왼쪽 아래에 작은 ‘의상’ 알약.
     오른쪽 위 이로치 별, 왼쪽 위 미니 배지와 겹치지 않게 모서리를 비켜 둔다. */
  function drawCostumeTag(ctx, x, y) {
    var label = '의상';
    var fs = 12.5;
    var h = 24;
    var px = x + 8;
    var py = y + CARD - 8 - h;

    ctx.font = font(fs, 800);
    var tw = ctx.measureText(label).width;
    var pw = tw + 22;

    ctx.save();
    ctx.shadowColor = 'rgba(20,16,50,.20)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 1.5;
    ctx.fillStyle = 'rgba(38,32,88,.84)';
    roundRect(ctx, px, py, pw, h, h / 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 1;
    roundRect(ctx, px + 0.5, py + 0.5, pw - 1, h - 1, h / 2);
    ctx.stroke();

    ctx.font = font(fs, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(label, px + pw / 2, py + h / 2 + 0.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  /* 카드 오른 아래 — 잡은 볼과 암컷(♀) 표시. 왼쪽 아래 ‘의산’ 알약과 짝을 이룬다. */
  function drawGenderBadge(ctx, x, y, size) {
    ctx.save();
    ctx.shadowColor = 'rgba(20,16,50,.20)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 1.5;
    ctx.fillStyle = '#E8548E';
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 - 0.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = font(15, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('♀', x + size / 2, y + size / 2 + 0.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function drawCornerBadges(ctx, it, x, y) {
    var size = 30;
    var bottom = y + CARD - 8;
    var cx = x + CARD - 8 - size;
    var cy = bottom - size;

    if (it.ball) {
      var rec = ballCache[it.ball];
      var img = rec && rec.img;
      ctx.save();
      ctx.shadowColor = 'rgba(20,16,50,.22)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 1.5;
      ctx.fillStyle = 'rgba(255,255,255,.92)';
      ctx.beginPath();
      ctx.arc(cx + size / 2, cy + size / 2, size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(120,112,180,.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx + size / 2, cy + size / 2, size / 2 - 0.5, 0, Math.PI * 2);
      ctx.stroke();
      if (img) ctx.drawImage(img, cx + 3, cy + 3, size - 6, size - 6);
      cx -= size + 8;
    }

    if (it.gender === 'f' && hasFemale(it)) {
      var gs = 23;
      drawGenderBadge(ctx, cx + (size - gs), bottom - gs, gs);
    }
  }

  function drawCard(ctx, it, x, y) {
    var theme = themeById(it.theme);
    var hasBg = !!(theme && theme.file);
    var dark = !!(theme && theme.dark);

    /* 카드 바탕 */
    ctx.save();
    ctx.shadowColor = 'rgba(86,74,160,.14)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, x, y, CARD, CARD, 18);
    ctx.fill();
    ctx.restore();

    paintBg(ctx, x + 1, y + 1, CARD - 2, CARD - 2, it.theme);

    /* 테두리 */
    ctx.strokeStyle = hasBg ? 'rgba(255,255,255,.62)' : 'rgba(206,200,240,.95)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x + 0.75, y + 0.75, CARD - 1.5, CARD - 1.5, 18);
    ctx.stroke();

    /* 그림 — 카드 안쪽에 여백을 두고 꽉 채운다 */
    var pad = hasBg ? 15 : 13;
    var rec = imgCache[imgKey(it)];
    var img = rec && rec.img;
    if (hasBg && img) {
      /* 사진·우주 배경 위에서도 포켓몬이 묻히지 않게 옅은 빛무리 (카드 밖으로 새지 않게 잘라서) */
      ctx.save();
      roundRect(ctx, x + 1, y + 1, CARD - 2, CARD - 2, 18);
      ctx.clip();
      var halo = ctx.createRadialGradient(x + CARD / 2, y + CARD / 2, 4, x + CARD / 2, y + CARD / 2, CARD * 0.55);
      halo.addColorStop(0, dark ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,.34)');
      halo.addColorStop(0.5, dark ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.15)');
      halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(x, y, CARD, CARD);
      ctx.restore();
    }
    drawArt(ctx, img, x + pad, y + pad, CARD - pad * 2, CARD - pad * 2);

    /* 카드 왼쪽 위 미니 배지 (이로치 별은 오른쪽 위) */
    drawMark(ctx, it.mark, x, y);

    /* 이로치 별 — 카드 오른쪽 위 */
    if (it.shiny) {
      var sx = x + CARD - 19;
      var sy = y + 19;
      var glow = ctx.createRadialGradient(sx, sy, 1, sx, sy, 17);
      glow.addColorStop(0, 'rgba(255,214,102,.55)');
      glow.addColorStop(1, 'rgba(255,214,102,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 17, 0, Math.PI * 2);
      ctx.fill();
      sparkle(ctx, sx, sy, 10, '#F2B01E');
      ctx.globalAlpha = 0.9;
      sparkle(ctx, sx - 1, sy - 1, 4.4, '#FFF4C9');
      ctx.globalAlpha = 1;
    }

    /* 의상(코스튬) — 카드 아래쪽에 작은 ‘의상’ 알약 */
    if (it.form === 'costume') drawCostumeTag(ctx, x, y);

    /* 잡은 볼 · 암컷 표시 — 카드 오른 아래 */
    drawCornerBadges(ctx, it, x, y);

    /* 이름 — 한 줄에 다 들어가면 그대로, 넘치면 '이름'과 '(의상·폼)'을 두 줄로 나눈다 */
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    var full = String(it.name || '');
    var paren = full.match(/^(.*?)\s*\((.+)\)$/);
    var head = paren ? paren[1] : full;
    var detail = paren ? paren[2] : '';
    var nameMax = CARD + 4;
    var nameY = y + CARD + 30;

    ctx.font = font(20, 800);
    if (ctx.measureText(full).width <= nameMax) {
      shrinkFit(ctx, full, nameMax, [20, 18, 16, 15, 14], 800);
      ctx.fillStyle = INK.name;
      ctx.fillText(fitText(ctx, full, nameMax), x + CARD / 2, nameY);
    } else {
      shrinkFit(ctx, head, nameMax, [20, 18, 17, 16], 800);
      ctx.fillStyle = INK.name;
      ctx.fillText(fitText(ctx, head, nameMax), x + CARD / 2, nameY - 8);
      if (detail) {
        shrinkFit(ctx, detail, nameMax, [14.5, 13.5, 12.5, 11.5], 700);
        ctx.fillStyle = INK.memo;
        ctx.fillText(fitText(ctx, detail, nameMax), x + CARD / 2, nameY + 11);
      }
    }

    /* 한 줄 메모 — 파란 작은 글씨 */
    var memo = String(it.memo || '').trim();
    if (memo) {
      ctx.font = font(14.5, 600);
      ctx.fillStyle = INK.memo;
      ctx.fillText(fitText(ctx, memo, CARD + 8), x + CARD / 2, y + CARD + NAME_GAP + MEMO_GAP + 2);
    }
    ctx.textAlign = 'left';
  }

  /* 제목 아래 교환 조건 칩 — 하나도 안 켜면 통째로 빠진다 */
  function chipLabels() {
    return CHIPS.filter(function (c) { return state.chips.indexOf(c.id) >= 0; })
      .map(function (c) {
        if (c.id === 'area') {
          var area = String(state.area || '').trim();
          return { label: area ? '직거래 · ' + area : '직거래', color: c.color };
        }
        return { label: c.label, color: c.color };
      });
  }

  function drawChips(ctx, top) {
    var list = chipLabels();
    if (!list.length) return top;

    var h = 38;
    var padX = 17;
    var dot = 7.5;
    var gap = 10;
    var lineGap = 10;
    var x = PAD;
    var y = top;

    ctx.font = font(16, 700);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    list.forEach(function (c) {
      var tw = ctx.measureText(c.label).width;
      var w = padX * 2 + dot + 9 + tw;
      if (x > PAD && x + w > W - PAD) { x = PAD; y += h + lineGap; }
      ctx.save();
      ctx.shadowColor = 'rgba(86,74,160,.13)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, x, y, w, h, h / 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(199,193,235,.95)';
      ctx.lineWidth = 1.3;
      roundRect(ctx, x + 0.65, y + 0.65, w - 1.3, h - 1.3, h / 2);
      ctx.stroke();
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(x + padX + dot / 2, y + h / 2, dot / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B2A52';
      ctx.fillText(c.label, x + padX + dot + 9, y + h / 2 + 0.5);
      x += w + gap;
    });
    ctx.textBaseline = 'alphabetic';
    return y + h;
  }

  /* ───────── 오박사 워터마크 (assets/trade-sheet-obaksa.png) ─────────
     사이트 안에서 받는 그림이라 캔버스가 오염되지 않는다(내보내기 안전).
     그림은 흰색 + 알파로 구워 두었으니(source-in) 테마 색을 입혀 쓴다.
     tools/make_trade_sheet_obaksa.py 가 og-obaksa.jpg 에서 선만 추려 굽는다. */
  var sheetArt = { img: null, tried: false };
  var sheetTint = {};

  function loadSheetArt() {
    if (sheetArt.tried) return;
    sheetArt.tried = true;
    var im = new Image();
    im.onload = function () { sheetArt.img = im; sheetTint = {}; scheduleDraw(); };
    im.onerror = function () { sheetArt.img = null; };
    im.src = 'assets/trade-sheet-obaksa.png?v=20261209a';
  }

  function tintedSheetArt(color) {
    var im = sheetArt.img;
    if (!im || !im.naturalWidth) return null;
    if (sheetTint[color]) return sheetTint[color];
    var cv = document.createElement('canvas');
    cv.width = im.naturalWidth;
    cv.height = im.naturalHeight;
    var cx = cv.getContext('2d');
    cx.drawImage(im, 0, 0);
    cx.globalCompositeOperation = 'source-in';
    cx.fillStyle = color;
    cx.fillRect(0, 0, cv.width, cv.height);
    sheetTint[color] = cv;
    return cv;
  }

  /* 오른 아래에 살짝 걸치게 — 카드·글씨를 가리지 않고 종이 결처럼만 남는다 */
  function drawSheetObaksa(ctx, W_, H, spec) {
    if (!spec) return;
    var art = tintedSheetArt(spec.color);
    if (!art) return;
    var hgt = Math.min(H * 0.46, W_ * 0.60);
    var wdr = art.width / art.height;
    ctx.save();
    ctx.globalAlpha = spec.alpha;
    ctx.drawImage(art, W_ - hgt * wdr * 0.92, H - hgt * 0.96, hgt * wdr, hgt);
    ctx.restore();
  }

  /* 연구소 모눈 — 1px 선을 아주 옅게, 네 칸마다 한 줄만 조금 진하게(모눈종이 느낌) */
  function drawSheetGrid(ctx, W_, H, step, sh) {
    var i, x, y;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = sh.grid;
    ctx.beginPath();
    for (x = step; x < W_; x += step) {
      var px = Math.round(x) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
    }
    for (y = step; y < H; y += step) {
      var py = Math.round(y) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(W_, py);
    }
    ctx.stroke();

    ctx.strokeStyle = sh.gridStrong;
    ctx.beginPath();
    for (x = step * 4; x < W_; x += step * 4) {
      var qx = Math.round(x) + 0.5;
      ctx.moveTo(qx, 0);
      ctx.lineTo(qx, H);
    }
    for (y = step * 4; y < H; y += step * 4) {
      var qy = Math.round(y) + 0.5;
      ctx.moveTo(0, qy);
      ctx.lineTo(W_, qy);
    }
    ctx.stroke();
    ctx.restore();
  }

  /* 몬스터볼 외곽선 — 가운데 원 + 가로 띠까지, 아주 옅게 */
  function drawSheetBalls(ctx, W_, H, sh) {
    (sh.balls || []).forEach(function (b) {
      var r = b[2] * W_;
      var cx = b[0] * W_;
      var cy = b[1] * H;
      ctx.save();
      ctx.strokeStyle = sh.ball;
      ctx.lineWidth = Math.max(1.6, r * 0.022);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  }

  /* 밤하늘 별 — 자리·크기는 한 번만 뽑아 두고(같은 그림이 매번 나오게) 비율로 깐다 */
  var STARS = (function () {
    var s = 20261209;
    function rnd() {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    }
    var out = [];
    for (var i = 0; i < 210; i++) {
      out.push({ x: rnd(), y: rnd(), r: 0.7 + rnd() * 1.5, a: 0.16 + rnd() * 0.5, big: false });
    }
    for (var j = 0; j < 14; j++) {
      out.push({ x: rnd(), y: rnd(), r: 2.2 + rnd() * 1.8, a: 0.5 + rnd() * 0.42, big: true });
    }
    return out;
  })();

  function drawSheetStars(ctx, W_, H) {
    ctx.save();
    for (var i = 0; i < STARS.length; i++) {
      var st = STARS[i];
      var cx = st.x * W_;
      var cy = st.y * H;
      if (st.big) {
        ctx.globalAlpha = st.a;
        sparkle(ctx, cx, cy, st.r * 1.5, '#EAF0FF');
      } else {
        ctx.globalAlpha = st.a;
        ctx.fillStyle = '#DCE4FF';
        ctx.beginPath();
        ctx.arc(cx, cy, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /* 연구소 종이 네 귀의 짧은 십자 눈금 — 인쇄소 교정지 같은 느낌 */
  function drawSheetCorners(ctx, W_, H, sh) {
    var m = 22;
    var len = 16;
    ctx.save();
    ctx.strokeStyle = sh.ball;
    ctx.lineWidth = 1.2;
    [[m, m, 1, 1], [W_ - m, m, -1, 1], [m, H - m, 1, -1], [W_ - m, H - m, -1, -1]].forEach(function (c) {
      var x = c[0];
      var y = c[1];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len * c[2], y);
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + len * c[3]);
      ctx.stroke();
    });
    ctx.restore();
  }

  /* 종이(캔버스 전체) 바탕 — 그라데이션 → 빛무리 → 패턴 → 워터마크 순서(그림 테마는 그림 한 장) */
  function paintSheet(ctx, W_, H, sh) {
    /* 메가 3종 — 완성된 바닥 그림을 폭에 맞춰 깔고 남는 위아래는 같은 밤색으로 채운다.
       그림 가장자리가 (2,3,10) 으로 거의 검정이라 이어 붙은 티가 나지 않는다. */
    if (sh.imgSrc) {
      ctx.fillStyle = sh.bg[0];
      ctx.fillRect(0, 0, W_, H);
      var pim = sheetImage(sh);
      if (pim) {
        var psc = W_ / pim.naturalWidth;
        var pdh = Math.round(pim.naturalHeight * psc);
        ctx.drawImage(pim, 0, Math.round((H - pdh) / 2), W_, pdh);
      }
      return;
    }
    var bg = ctx.createLinearGradient(0, 0, W_ * 0.62, H);
    bg.addColorStop(0, sh.bg[0]);
    bg.addColorStop(0.48, sh.bg[1]);
    bg.addColorStop(1, sh.bg[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W_, H);

    var g1 = ctx.createRadialGradient(PAD + 90, PAD + 40, 10, PAD + 90, PAD + 40, 520);
    g1.addColorStop(0, sh.glow[0]);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W_, H);

    var g2 = ctx.createRadialGradient(W_ - 60, H - 90, 10, W_ - 60, H - 90, 520);
    g2.addColorStop(0, sh.glow[1]);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W_, H);

    if (sh.id === 'night') {
      drawSheetStars(ctx, W_, H);
      drawSheetGrid(ctx, W_, H, 48, sh);
      drawSheetBalls(ctx, W_, H, sh);
      drawSheetObaksa(ctx, W_, H, sh.obaksa);
    } else if (sh.id === 'clean') {
      drawSheetGrid(ctx, W_, H, 64, sh);
      drawSheetBalls(ctx, W_, H, sh);
      drawSheetCorners(ctx, W_, H, sh);
    } else {
      drawSheetGrid(ctx, W_, H, 46, sh);
      drawSheetBalls(ctx, W_, H, sh);
      drawSheetObaksa(ctx, W_, H, sh.obaksa);
      drawSheetCorners(ctx, W_, H, sh);
    }
  }

  function drawBoard(ctx, st, W_, H) {
    /* 바탕 — 이번에 뽑힌 종이 테마(메가 3종 · 오박사 연구소 · 스타더스트 나이트 · 몬스터볼 클린) */
    SHEET = sheetById(st.sheet);
    INK = SHEET.ink;
    paintSheet(ctx, W_, H, SHEET);

    /* 마릿수에 따른 여백 — 짧은 목록은 타이트, 양쪽 3마리 이하는 좌우로 나란히 */
    var L = boardLayout(st);

    /* 헤더 — 제목 + 카운트 */
    var title = String(st.title || '').trim() || '교환 목록';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    shrinkFit(ctx, title, W_ - PAD * 2 - 260, [L.titleSize, L.titleSize - 5, L.titleSize - 10, L.titleSize - 16], 800);
    ctx.fillStyle = INK.title;
    var titleBase = L.padTop + L.titleBase;
    ctx.fillText(fitText(ctx, title, W_ - PAD * 2 - 260), PAD, titleBase);

    var want = 0;
    var offer = 0;
    st.items.forEach(function (it) { if (it.dir === 'want') want += 1; else offer += 1; });
    ctx.font = font(23, 700);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK.count;
    ctx.fillText('원해요 ' + want + ' · 드려요 ' + offer, W_ - PAD, titleBase - 6);
    ctx.textAlign = 'left';

    var y = L.padTop + L.titleBase + L.titleGap;

    /* 교환 조건 칩 — 켜 둔 게 있을 때만 제목 밑에 */
    var chipsEnd = drawChips(ctx, y);
    if (chipsEnd > y) y = chipsEnd + L.chipGap;

    /* 섹션 — 0마리인 쪽은 통째로 빠진다 */
    var any = want + offer > 0;
    if (!any) {
      ctx.font = font(24, 700);
      ctx.fillStyle = INK.empty;
      ctx.textAlign = 'center';
      ctx.fillText('포켓몬을 넣으면 여기에 카드가 깔린단다', W_ / 2, y + 90);
      ctx.textAlign = 'left';
      y += 170;
    } else if (L.side) {
      /* 양쪽 다 3마리 이하 — 6열을 3열씩 반으로 나눠 한 줄에 나란히 */
      var halfW = L.cols * CARD + (L.cols - 1) * GAP;
      var wantItems = st.items.filter(function (it) { return it.dir === 'want'; });
      var offerItems = st.items.filter(function (it) { return it.dir === 'offer'; });
      var common = { cols: L.cols, pillGap: L.pillGap };
      common.width = halfW;
      common.x0 = PAD;
      var endWant = drawSection(ctx, 'want', wantItems, y, H, common);
      common.x0 = PAD + halfW + GAP;
      var endOffer = drawSection(ctx, 'offer', offerItems, y, H, common);
      y = Math.max(endWant, endOffer);
    } else {
      var firstSection = true;
      ['want', 'offer'].forEach(function (dir) {
        var items = st.items.filter(function (it) { return it.dir === dir; });
        if (!items.length) return;
        if (!firstSection) y += L.sectionGap;
        y = drawSection(ctx, dir, items, y, H, { x0: PAD, width: W_ - PAD * 2, cols: L.cols, pillGap: L.pillGap });
        firstSection = false;
      });
    }

    /* 맨 아래 한 줄 코멘트 */
    var comment = String(st.comment || '').trim();
    if (comment) {
      if (any) y += L.sectionGap;
      var boxH = 62;
      ctx.save();
      ctx.shadowColor = 'rgba(86,74,160,.10)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, PAD, y, W_ - PAD * 2, boxH, 14);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(196,190,232,.8)';
      ctx.lineWidth = 1.4;
      roundRect(ctx, PAD + 0.7, y + 0.7, W_ - PAD * 2 - 1.4, boxH - 1.4, 14);
      ctx.stroke();

      ctx.fillStyle = '#5B5FD6';
      roundRect(ctx, PAD + 20, y + (boxH - 30) / 2, 4, 30, 2);
      ctx.fill();

      ctx.font = font(21, 700);
      ctx.fillStyle = '#23224A';
      ctx.textBaseline = 'middle';
      ctx.fillText(fitText(ctx, comment, W_ - PAD * 2 - 64), PAD + 40, y + boxH / 2 + 1);
      ctx.textBaseline = 'alphabetic';
      y += boxH;
    }

    /* 푸터 워터마크 — 사이트 이름과 주소를 한 알약에 (오박사의 포켓몬 백과사전 · pogo-obaksa.github.io/trade.html) */
    var fy = y + L.footerGap;
    var brand = '오박사의 포켓몬 백과사전';
    var sep = ' · ';
    var label = WATERMARK;
    var dotW = 22;
    var padL = 22;
    var padR = 26;
    var cx = W_ / 2;
    var pillY = fy;
    var pillH = 46;

    /* 폭이 모자라면 글자를 한 단계씩 줄여 가며 알약 안에 맞춘다 */
    var steps = [[19, 18], [17.5, 16.5], [16, 15], [15, 14]];
    var wB = 0, wS = 0, wU = 0, pw = 0, fsB = 0, fsU = 0;
    var room = W_ - PAD * 2 - 90;
    for (var s = 0; s < steps.length; s++) {
      fsB = steps[s][0];
      fsU = steps[s][1];
      ctx.font = font(fsB, 800);
      wB = ctx.measureText(brand).width;
      ctx.font = font(fsB, 700);
      wS = ctx.measureText(sep).width;
      ctx.font = font(fsU, 700);
      wU = ctx.measureText(label).width;
      pw = padL + dotW + wB + wS + wU + padR;
      if (pw <= room) break;
    }

    var lg = ctx.createLinearGradient(PAD + 40, 0, cx - pw / 2 - 18, 0);
    lg.addColorStop(0, INK.foot + '0)');
    lg.addColorStop(1, INK.foot + '.5)');
    ctx.strokeStyle = lg;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD + 40, pillY + pillH / 2);
    ctx.lineTo(cx - pw / 2 - 18, pillY + pillH / 2);
    ctx.stroke();

    var rg = ctx.createLinearGradient(cx + pw / 2 + 18, 0, W_ - PAD - 40, 0);
    rg.addColorStop(0, INK.foot + '.5)');
    rg.addColorStop(1, INK.foot + '0)');
    ctx.strokeStyle = rg;
    ctx.beginPath();
    ctx.moveTo(cx + pw / 2 + 18, pillY + pillH / 2);
    ctx.lineTo(W_ - PAD - 40, pillY + pillH / 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, cx - pw / 2, pillY, pw, pillH, pillH / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,184,228,.9)';
    ctx.lineWidth = 1.4;
    roundRect(ctx, cx - pw / 2 + 0.7, pillY + 0.7, pw - 1.4, pillH - 1.4, pillH / 2);
    ctx.stroke();

    ctx.fillStyle = '#4F46E5';
    ctx.beginPath();
    ctx.arc(cx - pw / 2 + 24, pillY + pillH / 2, 5, 0, Math.PI * 2);
    ctx.fill();

    var tx = cx - pw / 2 + padL + dotW;
    var ty = pillY + pillH / 2 + 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(fsB, 800);
    ctx.fillStyle = '#23224A';
    ctx.fillText(brand, tx, ty);
    tx += wB;
    ctx.font = font(fsB, 700);
    ctx.fillStyle = '#A9A5C9';
    ctx.fillText(sep, tx, ty);
    tx += wS;
    ctx.font = font(fsU, 700);
    ctx.fillStyle = '#4F46E5';
    ctx.fillText(label, tx, ty);
    ctx.textBaseline = 'alphabetic';

    return pillY + pillH;
  }

  /* ─────────────── 미리보기 그리기 ─────────────── */
  var drawTimer = 0;
  var renderBusy = false;
  var renderAgain = false;

  function scheduleDraw() {
    clearTimeout(drawTimer);
    drawTimer = setTimeout(render, 60);
  }

  function render() {
    if (renderBusy) { renderAgain = true; return; }
    renderBusy = true;

    var canvas = $('#tl-canvas');
    var ctx = canvas.getContext('2d');

    var scratch = document.createElement('canvas');
    scratch.width = W;
    scratch.height = 3200;
    var endY = drawBoard(scratch.getContext('2d'), state, W, 3200);
    var H = canvasHeight(endY, state);

    canvas.width = W;
    canvas.height = H;
    drawBoard(canvas.getContext('2d'), state, W, H);

    renderBusy = false;
    if (renderAgain) {
      renderAgain = false;
      scheduleDraw();
    }
  }

  /* ─────────────── 내보내기 ─────────────── */
  function makeCanvas() {
    var scratch = document.createElement('canvas');
    scratch.width = W;
    scratch.height = 3200;
    var endY = drawBoard(scratch.getContext('2d'), state, W, 3200);
    var H = canvasHeight(endY, state);
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    drawBoard(canvas.getContext('2d'), state, W, H);
    return canvas;
  }

  function toBlob(canvas) {
    return new Promise(function (resolve) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) { resolve(blob); }, 'image/png');
        return;
      }
      try {
        var data = canvas.toDataURL('image/png');
        var bin = atob(data.split(',')[1]);
        var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        resolve(new Blob([arr], { type: 'image/png' }));
      } catch (e) { resolve(null); }
    });
  }

  function fileName() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return 'pogo-trade-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.png';
  }

  function setStatus(text, tone) {
    var el = $('#tl-status');
    el.textContent = text || '';
    el.className = 'tl-status' + (tone ? ' is-' + tone : '');
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) {
      btn.setAttribute('data-label', btn.innerHTML);
      btn.setAttribute('aria-busy', 'true');
      btn.innerHTML = label;
      btn.disabled = true;
    } else {
      if (btn.getAttribute('data-label')) btn.innerHTML = btn.getAttribute('data-label');
      btn.removeAttribute('aria-busy');
      btn.disabled = state.items.length === 0;
    }
  }

  function readyCanvas() {
    var jobs = state.items.map(function (it) { return whenArt(it); });
    /* 카드에 깔린 배경도 다 받은 뒤에 내보낸다 */
    var themes = {};
    state.items.forEach(function (it) {
      var t = themeById(it.theme);
      if (t && t.file) themes[t.id] = 1;
    });
    Object.keys(themes).forEach(function (id) { jobs.push(whenBg(id)); });
    /* 잡은 볼 아이콘도 */
    var balls = {};
    state.items.forEach(function (it) { if (it.ball) balls[it.ball] = 1; });
    Object.keys(balls).forEach(function (id) { jobs.push(whenBall(id)); });
    return Promise.all(jobs).then(function () { return makeCanvas(); });
  }

  function savePng() {
    if (!state.items.length) return;
    var btn = $('#tl-save');
    setStatus('이미지를 만드는 중…');
    busy(btn, true, '그리는 중…');
    readyCanvas().then(function (canvas) {
      return toBlob(canvas);
    }).then(function (blob) {
      if (!blob) throw new Error('empty');
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = fileName();
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        if (a.parentNode) a.parentNode.removeChild(a);
        try { URL.revokeObjectURL(url); } catch (e) { /* 이미 해제됨 */ }
      }, 10000);
      setStatus('PNG를 저장했단다. 단톡방·카페에 바로 올려 보렴.', 'ok');
      track('trade_save', { count: state.items.length, want: itemsOf('want').length, offer: itemsOf('offer').length });
    }).catch(function () {
      setStatus('이미지를 만들지 못했단다. 잠시 뒤 다시 눌러 보렴.', 'warn');
    }).then(function () { busy(btn, false); });
  }

  function copyPng() {
    if (!state.items.length) return;
    var btn = $('#tl-copy');
    setStatus('복사할 이미지를 만드는 중…');
    busy(btn, true, '그리는 중…');
    readyCanvas().then(function (canvas) {
      return toBlob(canvas);
    }).then(function (blob) {
      if (!blob) throw new Error('empty');
      if (navigator.clipboard && window.ClipboardItem) {
        return navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
      }
      throw new Error('no-clipboard');
    }).then(function () {
      setStatus('이미지를 복사했단다. 카톡·디스코드에 붙여넣어 보렴.', 'ok');
      track('trade_copy', { count: state.items.length });
    }).catch(function () {
      setStatus('이 브라우저에서는 이미지 복사가 막혔단다. ‘저장 (PNG)’으로 받아서 올리렴.', 'warn');
    }).then(function () { busy(btn, false); });
  }

  function sharePng() {
    if (!state.items.length) return;
    var btn = $('#tl-share');
    setStatus('공유할 이미지를 만드는 중…');
    busy(btn, true, '그리는 중…');
    readyCanvas().then(function (canvas) {
      return toBlob(canvas);
    }).then(function (blob) {
      if (!blob) throw new Error('empty');
      var file = new File([blob], fileName(), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({
          files: [file],
          title: (state.title || '교환 목록'),
          text: '포켓몬고 교환 목록이란다 — pogo-obaksa.github.io/trade.html'
        }).then(function () {
          setStatus('공유 창을 열었단다.', 'ok');
          track('trade_share', { count: state.items.length });
        });
      }
      throw new Error('no-share');
    }).catch(function (err) {
      if (err && err.name === 'AbortError') { setStatus('공유를 취소했구나.'); return; }
      setStatus('이 브라우저에서는 공유가 막혔단다. ‘저장 (PNG)’으로 받아 보렴.', 'warn');
    }).then(function () { busy(btn, false); });
  }

  /* ─────────────── 이벤트 연결 ─────────────── */
  /* 저장된 목록의 마지막 선택(원해요/드려요)을 버튼에 반영한다 */
  function syncDir() {
    $$('#tl-dir .seg').forEach(function (b) {
      var on = b.getAttribute('data-dir') === state.dir;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 교환 조건 칩 토글 상태 */
  function renderChips() {
    $$('#tl-chips .tl-chip').forEach(function (b) {
      var on = state.chips.indexOf(b.getAttribute('data-chip')) >= 0;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var areaWrap = $('.tl-area');
    if (areaWrap) areaWrap.classList.toggle('is-muted', state.chips.indexOf('area') < 0);
  }

  /* 전체 배경 테마 — 뽑힌 것의 이름표(예: 현재 배경 · 🔮 메가뮤츠 사이코)를 바로 바꿔 단다 */
  function renderSheets() {
    var sh = sheetById(state.sheet);
    var nameEl = $('#tl-sheet-name');
    if (!nameEl) return;
    nameEl.textContent = sh.icon + ' ' + sh.label;
    nameEl.setAttribute('data-sheet-id', sh.id);
    var nowEl = $('#tl-sheet-now');
    if (nowEl) nowEl.setAttribute('data-sheet-id', sh.id);
  }

  /* 뽑기 — 들어올 때(조용히)와 '다른 배경 뽑기' 버튼이 같이 쓴다 */
  function rollSheet(silent) {
    var next = drawSheet(state.sheet);
    state.sheet = next.id;
    sheetImage(next);
    renderSheets();
    if (!silent) {
      var badge = $('#tl-sheet-now');
      if (badge) {
        badge.classList.remove('is-rolling');
        void badge.offsetWidth; /* 애니메이션을 다시 시작하려고 레이아웃을 한 번 읽는다 */
        badge.classList.add('is-rolling');
      }
      track('trade_sheet_roll', { theme: next.id });
    }
    scheduleDraw();
    saveSoon();
  }

  function bind() {
    /* 제목·코멘트 */
    var titleEl = $('#tl-title');
    titleEl.value = state.title;
    titleEl.addEventListener('input', function () {
      state.title = titleEl.value.slice(0, 20);
      scheduleDraw();
      saveSoon();
    });
    var commentEl = $('#tl-comment');
    commentEl.value = state.comment;
    commentEl.addEventListener('input', function () {
      state.comment = commentEl.value.slice(0, 80);
      scheduleDraw();
      saveSoon();
    });

    /* 교환 조건 칩 + 직거래 지역 */
    $('#tl-chips').addEventListener('click', function (e) {
      var btn = e.target.closest('.tl-chip');
      if (!btn) return;
      var id = btn.getAttribute('data-chip');
      if (!isChip(id)) return;
      var at = state.chips.indexOf(id);
      if (at >= 0) state.chips.splice(at, 1);
      else state.chips.push(id);
      renderChips();
      scheduleDraw();
      saveSoon();
      track('trade_chip', { chip: id, on: at < 0 });
    });

    var areaEl = $('#tl-area');
    areaEl.value = state.area;    areaEl.addEventListener('input', function () {
      state.area = areaEl.value.slice(0, 10);
      /* 지역을 적기 시작하면 직거래 칩도 자동으로 켜 준다 */
      if (state.area.trim() && state.chips.indexOf('area') < 0) {
        state.chips.push('area');
        renderChips();
      }
      scheduleDraw();
      saveSoon();
    });

    /* 전체 배경 테마 — 고정 버튼 없이 '다른 배경 뽑기' 하나뿐(누를 때마다 직전과 다른 테마) */
    var rollBtn = $('#tl-sheet-roll');
    if (rollBtn) {
      rollBtn.addEventListener('click', function () { rollSheet(false); });
    }

    /* 원해요 / 드려요 */
    $$('#tl-dir .seg').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.dir = btn.getAttribute('data-dir') === 'offer' ? 'offer' : 'want';
        $$('#tl-dir .seg').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        $('#tl-query').focus();
        saveSoon();
      });
    });

    /* 검색 */
    var query = $('#tl-query');
    var clearBtn = $('#tl-query-clear');

    query.addEventListener('input', function () {
      var v = query.value.trim();
      clearBtn.hidden = !v;
      if (!v) {
        /* 의상 칩이 켜져 있으면 빈 검색어도 의상 목록으로 보여 준다 */
        if (state.costumeOnly) { renderSuggest(''); return; }
        closeSuggest();
        return;
      }
      renderSuggest(v);
    });
    query.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        if (!suggestOpen) { renderSuggest(query.value.trim()); return; }
        e.preventDefault();
        highlight(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        if (!suggestOpen) return;
        e.preventDefault();
        highlight(activeIndex - 1);
      } else if (e.key === 'Enter') {
        if (!suggestOpen) { renderSuggest(query.value.trim()); return; }
        e.preventDefault();
        if (currentList[activeIndex]) pick(currentList[activeIndex]);
      } else if (e.key === 'Escape') {
        closeSuggest();
      }
    });
    query.addEventListener('blur', function () {
      setTimeout(closeSuggest, 140);
    });
    clearBtn.addEventListener('click', function () {
      query.value = '';
      clearBtn.hidden = true;
      if (state.costumeOnly) { renderSuggest(''); query.focus(); return; }
      closeSuggest();
      query.focus();
    });

    /* 빠른 찾기 — 의상(코스튬) 칩 */
    var quick = $('#tl-quick');
    if (quick) {
      quick.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-quick="costume"]');
        if (!btn) return;
        state.costumeOnly = !state.costumeOnly;
        renderQuick();
        query.value = '';
        clearBtn.hidden = true;
        if (state.costumeOnly) { query.focus(); renderSuggest(''); }
        else closeSuggest();
        track('trade_costume_filter', { on: state.costumeOnly });
      });
    }

    $('#tl-suggest').addEventListener('mousedown', function (e) {
      var li = e.target.closest('.tl-suggest-item');
      if (!li) return;
      e.preventDefault();
      var idx = Number(li.getAttribute('data-i'));
      if (currentList[idx]) pick(currentList[idx]);
    });

    function pick(entry) {
      addItem(entry);
      query.value = '';
      clearBtn.hidden = true;
      closeSuggest();
      query.focus();
    }

    /* 목록 조작 */
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var row = btn.closest('.tl-row');
      if (!row) return;
      var uid = row.getAttribute('data-uid');
      var item = null;
      for (var i = 0; i < state.items.length; i++) if (state.items[i].uid === uid) item = state.items[i];
      if (!item) return;

      var act = btn.getAttribute('data-act');
      if (act === 'del') { removeItem(uid); return; }
      if (act === 'up') { moveItem(uid, -1); return; }
      if (act === 'down') { moveItem(uid, 1); return; }
      if (act === 'theme') { openPicker(uid, btn); return; }
      if (act === 'shiny') {
        item.shiny = !item.shiny;
        btn.classList.toggle('is-on', item.shiny);
        btn.setAttribute('aria-pressed', item.shiny ? 'true' : 'false');
        /* 목록 썸네일도 이로치 3D 그림으로 바꾸고, 캔버스용 그림을 미리 받아 둔다 */
        var thumb = row.querySelector('.tl-thumb');
        if (thumb) {
          var srcs = thumbSrcs(item.dex, item.base, item.form, item.name, item.shiny, item.icon, item.gender === 'f');
          thumb.setAttribute('data-tl-thumb', srcs.join('|'));
          thumb.setAttribute('data-i', '0');
          thumb.style.visibility = '';
          thumb.src = srcs[0];
        }
        loadArt(item);
        scheduleDraw();
        saveSoon();
        track('trade_shiny', { on: item.shiny, pokemon: item.name });
        return;
      }
      if (act === 'gender') {
        item.gender = item.gender === 'f' ? '' : 'f';
        btn.classList.toggle('is-on', item.gender === 'f');
        btn.setAttribute('aria-pressed', item.gender === 'f' ? 'true' : 'false');
        var t2 = row.querySelector('.tl-thumb');
        if (t2) {
          var s2 = thumbSrcs(item.dex, item.base, item.form, item.name, item.shiny, item.icon, item.gender === 'f');
          t2.setAttribute('data-tl-thumb', s2.join('|'));
          t2.setAttribute('data-i', '0');
          t2.style.visibility = '';
          t2.src = s2[0];
        }
        loadArt(item);
        scheduleDraw();
        saveSoon();
        track('trade_gender', { female: item.gender === 'f', pokemon: item.name });
      }
    });

    document.addEventListener('change', function (e) {
      var sel = e.target.closest('[data-act="mark"],[data-act="ball"]');
      if (!sel) return;
      var row = sel.closest('.tl-row');
      var uid = row.getAttribute('data-uid');
      var act = sel.getAttribute('data-act');
      state.items.forEach(function (it) {
        if (it.uid !== uid) return;
        if (act === 'ball') {
          it.ball = isBall(sel.value) ? sel.value : '';
          loadBall(it.ball);
          track('trade_ball', { ball: it.ball || 'none', pokemon: it.name });
        } else {
          it.mark = isMark(sel.value) ? sel.value : '';
          track('trade_mark', { mark: it.mark || 'none', pokemon: it.name });
        }
      });
      scheduleDraw();
      saveSoon();
    });

    document.addEventListener('input', function (e) {
      var input = e.target.closest('[data-act="memo"]');
      if (!input) return;
      var row = input.closest('.tl-row');
      var uid = row.getAttribute('data-uid');
      state.items.forEach(function (it) { if (it.uid === uid) it.memo = input.value.slice(0, 24); });
      scheduleDraw();
      saveSoon();
    });

    /* 전체 비우기 */
    $('#tl-reset').addEventListener('click', function () {
      if (!state.items.length) return;
      if (!window.confirm('목록을 전부 비울까? 이 브라우저에 저장된 목록도 함께 지워진단다.')) return;
      var backup = state.items.slice();
      state.items = [];
      renderRows();
      scheduleDraw();
      save();
      toast('목록을 비웠단다', {
        label: '되돌리기',
        run: function () { state.items = backup; renderRows(); scheduleDraw(); save(); }
      });
    });

    /* 내보내기 */
    $('#tl-save').addEventListener('click', savePng);
    $('#tl-copy').addEventListener('click', copyPng);

    /* 교환 게시판 연동 — 만든 교환표를 들고 바로 상대를 찾으러 */
    var board = $('#tl-board');
    if (board) {
      board.addEventListener('click', function () {
        track('trade_to_board', {
          count: state.items.length,
          want: itemsOf('want').length,
          offer: itemsOf('offer').length,
          costume: state.items.some(function (it) { return it.form === 'costume'; })
        });
      });
    }

    if (navigator.share && navigator.canShare) {
      var probe = $('#tl-share');
      try {
        var testFile = new File([new Blob(['x'], { type: 'image/png' })], 'a.png', { type: 'image/png' });
        if (navigator.canShare({ files: [testFile] })) probe.hidden = false;
      } catch (e) { /* 파일 공유가 안 되는 브라우저 */ }
    }

    $('#tl-share').addEventListener('click', sharePng);

    /* 휴대폰에서는 미리보기가 작으니 원본 크기를 새 탭으로 열어 준다 */
    $('#tl-zoom').addEventListener('click', function () {
      if (!state.items.length) { setStatus('먼저 포켓몬을 넣어 보렴.'); return; }
      var win = window.open('', '_blank');
      setStatus('원본 크기 미리보기를 여는 중…');
      readyCanvas().then(function (canvas) {
        return toBlob(canvas);
      }).then(function (blob) {
        if (!blob) throw new Error('empty');
        var url = URL.createObjectURL(blob);
        if (win) win.location.href = url;
        else window.location.href = url;
        setStatus('새 탭에서 원본 크기로 열었단다.', 'ok');
        setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 120000);
      }).catch(function () {
        if (win) win.close();
        setStatus('미리보기를 열지 못했단다. 잠시 뒤 다시 눌러 보렴.', 'warn');
      });
    });
  }

  /* ─────────────── 시작 ─────────────── */
  function init() {
    restore();
    bind();
    buildPicker();
    bindThumbFallback();
    loadSheetArt();

    if (window.HUB_POKEDEX) {
      $('#tl-add-hint').textContent =
        '이름을 치면 후보가 뜬단다 — 도감 ' + window.HUB_POKEDEX.length.toLocaleString('ko-KR') +
        '종 + 폼 ' + ((window.HUB_TRADE_FORMS || []).length) + '종 + 의상 ' + COSTUMES.length +
        '종. 고르면 지금 고른 쪽(원해요/드려요)에 들어가.';
    }
    var quickCount = $('#tl-quick-count');
    if (quickCount) quickCount.textContent = String(COSTUMES.length);

    syncDir();
    renderChips();
    /* 들어올 때마다 여섯 중 하나를 새로 뽑는다 — 마지막에 뽑혔던 것과는 다른 테마 */
    rollSheet(true);
    renderQuick();
    renderRows();
    render();

    /* 웹폰트가 준비된 뒤 한 번 더 그린다 — 캔버스 글씨가 대체 폰트로 굳지 않게 */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        try { document.fonts.load(font(52, 800)); } catch (e) { /* 무시 */ }
        scheduleDraw();
      });
    }

    /* 목록에 있는 그림과 배경·볼은 미리 받아 둔다 */
    state.items.forEach(function (it) { loadArt(it); loadBg(it.theme); loadBall(it.ball); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
