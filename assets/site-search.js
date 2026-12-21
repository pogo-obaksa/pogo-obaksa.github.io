/* =========================================================
   오박사의 포켓몬 백과사전 — 사이트 통합 검색 (상단 돋보기)

   어느 페이지에서든 상단 돋보기 버튼(또는 Ctrl/⌘+K, /)으로 열린다.
   공략 21편 · 도구/계산기 · 이벤트 일정 · 레이드 보스 34종 · 한글 도감 1,124종을
   한 입력창에서 찾는다. 검색 목록은 data/search-index.js (tools/build_search_index.py
   가 만든다)를 처음 열 때 한 번만 받아온다.

   - 이 파일은 모든 페이지가 <script src=".../assets/site-search.js?v=..." defer> 로 부른다.
     주소는 <script> 의 src 를 기준으로 계산해서 /guide/ · /events/ · /raid/ 아래에서도 깨지지 않는다.
   - 화면(모달)은 이 스크립트가 처음 열 때 만든다 — HTML 에는 돋보기 버튼만 둔다.
   - 통계는 GA4(gtag)로 site_search_open · site_search_select 두 개만 보낸다.
   ========================================================= */
(function () {
  'use strict';

  var VERSION = '20261221a';

  /* 이 스크립트의 주소에서 사이트 루트를 구한다.
     https://…/assets/site-search.js?v=… → https://…/  (하위 폴더 배포도 그대로 동작) */
  var SELF = document.currentScript ||
    (function () {
      var all = document.querySelectorAll('script[src*="site-search.js"]');
      return all.length ? all[all.length - 1] : null;
    })();
  var ROOT = '';
  if (SELF && SELF.src) {
    ROOT = SELF.src.replace(/assets\/site-search\.js(\?.*)?$/, '');
    if (ROOT === SELF.src) ROOT = SELF.src.replace(/[^/]*$/, '');
  }

  var SPRITE = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/';

  /* 분류 이름과 아이콘 — 이모지 대신 사이트 다른 곳과 같은 선 아이콘을 쓴다 */
  var ICO = {
    tool: '<path d="M4 20h16"/><path d="M7 20v-6M12 20V6M17 20v-9"/>',
    guide: '<path d="M6 4h8.5L18 7.5V20H6Z"/><path d="M9 9h6M9 13h6M9 17h4"/>',
    raid: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    event: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    dex: '<path d="M12 6.5C9.5 4.8 6.8 4.6 4 5.4v13c2.8-.8 5.5-.6 8 1.1 2.5-1.7 5.2-1.9 8-2.1v-13c-2.8-.8-5.5-.6-8 1.1Z"/><path d="M12 6.5v13"/>'
  };
  var CAT = {
    tool: { name: '도구' },
    guide: { name: '공략' },
    raid: { name: '레이드' },
    event: { name: '일정' },
    dex: { name: '도감' }
  };

  function catIcon(c) {
    return '<svg class="ss-sec-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICO[c] || '') + '</svg>';
  }
  /* 보여 주는 차례 — 손이 자주 가는 것부터. 도감은 결과가 많아 맨 뒤에 둔다 */
  var ORDER = ['tool', 'guide', 'raid', 'event', 'dex'];
  var LIMIT = { tool: 8, guide: 8, raid: 8, event: 8, dex: 12 };

  var state = {
    built: false,
    index: null,
    loading: false,
    failed: false,
    active: -1,
    flat: [],       /* 지금 화면에 그려진 결과 링크 순서 (키보드 이동용) */
    waiters: [],
    lastFocus: null,
    prevOverflow: ''
  };

  /* ── 작은 도우미 ───────────────────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function track(name, params) {
    try {
      if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    } catch (e) { /* 통계가 막혀도 검색은 그대로 돈다 */ }
  }

  function normQ(s) {
    return String(s || '').toLowerCase().replace(/[\u00a0]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  function isChoseong(q) {
    if (!q) return false;
    for (var i = 0; i < q.length; i++) {
      var c = q.charAt(i);
      if (c === ' ') continue;
      if (CHO.indexOf(c) < 0) return false;
    }
    return true;
  }

  /* 검색어를 <mark> 로 감싼다 (여러 낱말이면 각각) */
  function highlight(text, tokens) {
    var out = esc(text);
    tokens.forEach(function (tok) {
      if (!tok || tok.length < 1) return;
      var safe = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      try {
        out = out.replace(new RegExp('(' + safe + ')', 'i'), '<mark>$1</mark>');
      } catch (e) { /* 정규식이 깨지면 강조만 건너뛴다 */ }
    });
    return out;
  }

  function urlOf(u) {
    if (!u) return ROOT;
    return u.charAt(0) === '?' ? ROOT + u : ROOT + u;
  }

  /* ── 인덱스 불러오기 ───────────────────────────────── */
  function loadIndex(done) {
    if (state.index) { done(); return; }
    if (state.failed) { done(); return; }
    if (state.loading) { state.waiters.push(done); return; }
    state.loading = true;
    state.waiters = [done];
    function finish() {
      state.loading = false;
      var w = state.waiters || [];
      state.waiters = [];
      w.forEach(function (fn) { try { fn(); } catch (e) { /* 한쪽이 실패해도 나머지는 그린다 */ } });
    }
    var s = document.createElement('script');
    s.src = ROOT + 'data/search-index.js?v=' + VERSION;
    s.async = true;
    s.onload = function () {
      if (!window.HUB_SEARCH || !window.HUB_SEARCH.items) { state.failed = true; finish(); return; }
      prepare(window.HUB_SEARCH);
      finish();
    };
    s.onerror = function () { state.failed = true; finish(); };
    document.head.appendChild(s);
  }

  /* 인덱스에 비교용 소문자 필드를 미리 붙여 둔다 */
  function prepare(idx) {
    idx.items.forEach(function (it) {
      it._t = normQ(it.t);
      it._k = normQ(it.k || '');
      it._d = normQ(it.d || '');
    });
    idx.dex.forEach(function (row) {
      row._n = normQ(row[1]);
      row._e = normQ(row[2] || '');
      row._c = row[3] || '';
    });
    state.index = idx;
  }

  /* ── 검색 ─────────────────────────────────────────── */
  function scoreItem(it, tokens, q) {
    var s = 0;
    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i];
      var hit = 0;
      if (it._t === tok) hit = 120;
      else if (it._t.indexOf(tok) === 0) hit = 80;
      else if (it._t.indexOf(tok) > -1) hit = 60;
      else if (it._k.indexOf(tok) > -1) hit = 30;
      else if (it._d.indexOf(tok) > -1) hit = 14;
      if (!hit) return -1;
      s += hit;
    }
    /* 짧은 검색어 하나로 제목이 딱 맞으면 맨 위로 */
    if (tokens.length === 1 && it._t === q) s += 60;
    s += { tool: 8, guide: 6, raid: 5, event: 4 }[it.c] || 0;
    return s;
  }

  function scoreDex(row, tokens, q) {
    var id = row[0], n = row._n, e = row._e;
    var byNo = /^[0-9]{1,5}$/.test(q);
    if (byNo) {
      var sid = String(id);
      if (sid === q) return 200;
      if (sid.indexOf(q) === 0) return 150;
    }
    if (n === q) return 180;
    var s = 0;
    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i];
      var hit = 0;
      if (n.indexOf(tok) === 0) hit = 90;
      else if (n.indexOf(tok) > -1) hit = 70;
      else if (e.indexOf(tok) === 0) hit = 40;
      else if (e.indexOf(tok) > -1) hit = 26;
      else if (isChoseong(tok) && row._c.indexOf(tok) === 0) hit = 55;
      else if (isChoseong(tok) && row._c.indexOf(tok) > -1) hit = 34;
      if (!hit) return -1;
      s += hit;
    }
    return s;
  }

  function search(q) {
    var idx = state.index;
    if (!idx || !q) return { groups: {}, total: 0 };
    var tokens = q.split(' ');
    var groups = {}, total = 0;
    ORDER.forEach(function (c) { groups[c] = []; });

    idx.items.forEach(function (it) {
      var s = scoreItem(it, tokens, q);
      if (s > 0) groups[it.c].push({ s: s, it: it });
    });
    /* 도감은 따로 — 결과가 많아 위쪽 몇 개만 보여 준다 */
    var dexHits = [];
    idx.dex.forEach(function (row) {
      var s = scoreDex(row, tokens, q);
      if (s > 0) dexHits.push({ s: s, row: row });
    });
    dexHits.sort(function (a, b) { return b.s - a.s; });
    groups.dex = dexHits.slice(0, 40).map(function (h) {
      var row = h.row;
      var no = row[0] < 1000 ? ('00' + row[0]).slice(-3) : String(row[0]);
      return {
        s: h.s,
        it: {
          t: row[1], u: '?tab=pokedex&dex=' + row[0], c: 'dex',
          d: '#' + no + ' · ' + row[2], i: row[0]
        }
      };
    });

    ORDER.forEach(function (c) {
      var all = groups[c];
      total += all.length;
      all.sort(function (a, b) { return b.s - a.s; });
      groups[c] = all.slice(0, LIMIT[c]).map(function (x) { return x.it; });
    });
    return { groups: groups, total: total };
  }

  /* ── 화면 만들기 ──────────────────────────────────── */
  var els = {};

  function build() {
    if (state.built) return;
    state.built = true;

    var wrap = document.createElement('div');
    wrap.className = 'ss-backdrop';
    wrap.hidden = true;
    wrap.setAttribute('data-ss-backdrop', '');
    wrap.innerHTML =
      '<div class="ss-modal" role="dialog" aria-modal="true" aria-label="사이트 통합 검색">' +
        '<div class="ss-head">' +
          '<span class="ss-head-ico" aria-hidden="true">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round"><circle cx="11" cy="11" r="6.4"/><path d="M15.6 15.6 20.4 20.4"/></svg>' +
          '</span>' +
          '<input class="ss-input" id="ss-input" type="search" autocomplete="off" spellcheck="false" ' +
            'role="combobox" aria-expanded="true" aria-controls="ss-results" aria-autocomplete="list" ' +
            'placeholder="공략·도구·도감·레이드·일정 검색 (예: 별의모래, ㅁㄹ, 150)">' +
          '<button class="ss-clear" type="button" data-ss-clear aria-label="검색어 지우기" hidden>✕</button>' +
          '<button class="ss-close" type="button" data-ss-close aria-label="검색 닫기">' +
            '<span aria-hidden="true">✕</span></button>' +
        '</div>' +
        '<div class="ss-body">' +
          '<div class="ss-quick" data-ss-quick hidden></div>' +
          '<div class="ss-loading" data-ss-loading hidden>검색 목록을 불러오는 중이란다…</div>' +
          '<div class="ss-results" id="ss-results" role="listbox" aria-label="검색 결과"></div>' +
        '</div>' +
        '<div class="ss-foot">' +
          '<button class="ss-chip" type="button" data-ss-close>닫기 <kbd>Esc</kbd></button>' +
          '<span class="ss-foot-hint" data-ss-hint>↑↓ 이동 · Enter 열기</span>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);

    els.backdrop = wrap;
    els.modal = $('.ss-modal', wrap);
    els.input = $('#ss-input', wrap);
    els.clear = $('[data-ss-clear]', wrap);
    els.quick = $('[data-ss-quick]', wrap);
    els.loading = $('[data-ss-loading]', wrap);
    els.results = $('#ss-results', wrap);
    els.hint = $('[data-ss-hint]', wrap);

    /* 바깥(어두운 배경) 클릭 → 닫기. 모달 안을 눌렀을 때는 그대로 둔다 */
    wrap.addEventListener('mousedown', function (e) {
      if (e.target === wrap) close();
    });
    wrap.addEventListener('click', function (e) {
      var closeBtn = e.target.closest ? e.target.closest('[data-ss-close]') : null;
      if (closeBtn) { close(); return; }
      if (e.target.closest('[data-ss-clear]')) {
        els.input.value = '';
        render();
        els.input.focus();
        return;
      }
      var chip = e.target.closest ? e.target.closest('[data-ss-chip]') : null;
      if (chip) {
        els.input.value = chip.getAttribute('data-ss-chip');
        render();
        els.input.focus();
        return;
      }
      var link = e.target.closest ? e.target.closest('.ss-item') : null;
      if (link) {
        track('site_search_select', {
          search_term: normQ(els.input.value),
          target_type: link.getAttribute('data-ss-type') || '',
          target: link.getAttribute('data-ss-path') || ''
        });
      }
    });

    /* 모달 안에서만 Tab 이 돌게 한다 (뒤 페이지로 빠져나가지 않게) */
    wrap.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = els.modal.querySelectorAll('a[href], button:not([disabled]), input');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    els.input.addEventListener('input', function () {
      els.clear.hidden = !els.input.value;
      render();
    });

    els.input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') {
        var on = state.flat[state.active >= 0 ? state.active : 0];
        if (on) { e.preventDefault(); on.click(); }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    });
  }

  function render() {
    if (!state.built) return;
    var q = normQ(els.input.value);
    els.clear.hidden = !els.input.value;

    /* 검색어가 없으면 자주 찾는 검색어만 */
    if (!q) {
      els.quick.hidden = !(state.index && state.index.quick && state.index.quick.length);
      if (state.index) renderQuick(state.index.quick);
      els.results.innerHTML = state.failed
        ? '<p class="ss-state">검색 목록을 불러오지 못했단다. 새로고침한 뒤 다시 해 보렴.</p>'
        : (state.index ? '<p class="ss-state">찾고 싶은 공략·도구·포켓몬 이름을 적어 보렴.<br>' +
            '초성(<b>ㅁㄹ</b>)이나 도감번호(<b>150</b>)로도 찾을 수 있단다.</p>' : '');
      els.hint.textContent = '↑↓ 이동 · Enter 열기';
      state.flat = [];
      state.active = -1;
      return;
    }

    els.quick.hidden = true;
    if (!state.index) {
      els.results.innerHTML = state.failed
        ? '<p class="ss-state">검색 목록을 불러오지 못했단다. 새로고침한 뒤 다시 해 보렴.</p>'
        : '';
      els.loading.hidden = !!state.failed;
      return;
    }
    els.loading.hidden = true;

    var res = search(q);
    var tokens = q.split(' ');
    state.flat = [];
    state.active = -1;

    if (!res.total) {
      els.results.innerHTML =
        '<p class="ss-state">“' + esc(els.input.value.trim()) + '”로는 찾는 게 없구나.<br>' +
        '초성(<b>ㅁㄹ</b>)이나 도감번호(<b>150</b>), 다른 낱말로 한 번 더 해 보렴.</p>';
      els.hint.textContent = '↑↓ 이동 · Enter 열기';
      return;
    }

    var html = '';
    ORDER.forEach(function (c) {
      var list = res.groups[c];
      if (!list || !list.length) return;
      html += '<div class="ss-sec" data-ss-sec="' + c + '">' +
        '<p class="ss-sec-head ss-sec-' + c + '">' + catIcon(c) + CAT[c].name +
        '<span class="ss-sec-n">' + list.length + '</span></p>';
      list.forEach(function (it) {
        html += itemHTML(it, tokens);
      });
      html += '</div>';
    });
    els.results.innerHTML = html;
    state.flat = Array.prototype.slice.call(els.results.querySelectorAll('.ss-item'));
    els.hint.textContent = '↑↓ 이동 · Enter 열기 · ' + res.total + '건';
    paintStatus();
  }

  function itemHTML(it, tokens) {
    var type = it.c;
    var thumb = '';
    if (it.i) {
      thumb = '<span class="ss-thumb"><img src="' + SPRITE + it.i + '.png" alt="" loading="lazy" width="28" height="28" ' +
        'onerror="this.style.display=\'none\'"></span>';
    }
    var status = '';
    if (it.s || it.e) status = '<span class="ss-state-chip" data-ss-when></span>';
    return '<a class="ss-item" href="' + esc(urlOf(it.u)) + '" role="option" aria-selected="false" ' +
      'data-ss-type="' + esc(type) + '" data-ss-path="' + esc(it.u) + '" ' +
      'data-ss-start="' + esc(it.s || '') + '" data-ss-end="' + esc(it.e || '') + '">' +
      thumb +
      '<span class="ss-body-txt">' +
        '<span class="ss-title">' + highlight(it.t, tokens) + '</span>' +
        '<span class="ss-desc">' + (it.d ? highlight(it.d, tokens) : '') + '</span>' +
      '</span>' +
      status +
      '<span class="ss-go" aria-hidden="true">›</span>' +
      '</a>';
  }

  /* 일정 결과의 '진행 중 / 예정 / 종료' 칩 */
  function paintStatus() {
    if (!state.built) return;
    var now = Date.now();
    Array.prototype.forEach.call(els.results.querySelectorAll('.ss-state-chip'), function (el) {
      var a = el.closest('.ss-item');
      if (!a) return;
      el.textContent = '';
      el.className = 'ss-state-chip';
      var s = Date.parse(a.getAttribute('data-ss-start') || '');
      var e = Date.parse(a.getAttribute('data-ss-end') || '');
      if (isNaN(e)) { el.hidden = true; return; }
      el.hidden = false;
      if (!isNaN(s) && now < s) { el.textContent = '예정'; el.className = 'ss-state-chip is-soon'; }
      else if (now < e) { el.textContent = '진행 중'; el.className = 'ss-state-chip is-now'; }
      else { el.textContent = '종료'; el.className = 'ss-state-chip is-past'; }
    });
  }

  function renderQuick(list) {
    els.quick.innerHTML = '<span class="ss-quick-label">자주 찾는 검색어</span>' +
      list.map(function (w) {
        return '<button class="ss-chip" type="button" data-ss-chip="' + esc(w) + '">' + esc(w) + '</button>';
      }).join('');
  }

  function move(step) {
    var n = state.flat.length;
    if (!n) return;
    if (state.active >= 0 && state.flat[state.active]) {
      state.flat[state.active].classList.remove('is-active');
      state.flat[state.active].setAttribute('aria-selected', 'false');
    }
    state.active = (state.active + step + n) % n;
    var el = state.flat[state.active];
    el.classList.add('is-active');
    el.setAttribute('aria-selected', 'true');
    try { el.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 구형 브라우저는 그냥 둔다 */ }
  }

  /* ── 열기 / 닫기 ──────────────────────────────────── */
  function open(source) {
    build();
    state.lastFocus = document.activeElement;
    state.prevOverflow = document.body.style.overflow || '';
    els.backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    els.input.value = '';
    els.clear.hidden = true;
    els.modal.scrollTop = 0;
    render();
    try { els.input.focus({ preventScroll: true }); } catch (e) { els.input.focus(); }
    loadIndex(function () {
      if (els.backdrop.hidden) return;
      render();
      paintStatus();
    });
    track('site_search_open', { source: source || 'button' });
  }

  function close() {
    if (!state.built || els.backdrop.hidden) return;
    els.backdrop.hidden = true;
    els.input.value = '';
    state.flat = [];
    state.active = -1;
    document.body.style.overflow = state.prevOverflow || '';
    if (state.lastFocus && state.lastFocus.focus) {
      try { state.lastFocus.focus({ preventScroll: true }); } catch (e) { state.lastFocus.focus(); }
    }
  }

  function isOpen() { return state.built && !els.backdrop.hidden; }

  /* ── 단추·단축키 연결 ─────────────────────────────── */
  function bindButtons() {
    var buttons = document.querySelectorAll('[data-site-search-open]');
    Array.prototype.forEach.call(buttons, function (btn) {
      if (btn.getAttribute('data-ss-bound') === '1') return;
      btn.setAttribute('data-ss-bound', '1');
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        open('button');
      });
    });
  }

  function typingIn(el) {
    if (!el) return false;
    var tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
  }

  function onKey(e) {
    var k = e.key || '';
    if ((e.ctrlKey || e.metaKey) && (k === 'k' || k === 'K')) {
      e.preventDefault();
      if (isOpen()) close(); else open('shortcut');
      return;
    }
    if (k === '/' && !isOpen() && !typingIn(document.activeElement) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      open('shortcut');
      return;
    }
    if (k === 'Escape' && isOpen()) {
      e.preventDefault();
      close();
    }
  }

  function boot() {
    bindButtons();
    document.addEventListener('keydown', onKey);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* 검색 결과를 나중에 그려지는 화면(도감 시트 등)이 가리지 않게 z-index 는 CSS 가 정한다 */
  window.__SITE_SEARCH = { open: open, close: close, version: VERSION };
})();
