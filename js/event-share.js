/* =========================================================
   이벤트 '단톡방 요약 복사를' · '카드 저장(PNG)' — 허브(index)와 정적 이벤트 페이지(/events/)가 같이 쓴다.

   왜 한 파일로 두는가
     허브의 일정 상세 시트(app.js)와 tools/build_event_pages.py 가 만드는 events/*.html 이
     같은 문구·같은 그림을 내보내야 해서, 문구 조립과 <canvas> 그리기를 이 파일 하나에 모은다.
     app.js 는 window.OBAKEventShare 를 눌렀을 때만 부르고, 정적 페이지는 페이지 끝에서
     [data-ev-share] 블록을 스스로 찾아 단추를 연결한다(autoInit).

   카드 규격 (레이드·티어 카드와 같은 규격을 그대로 잇는다)
     · 폭 1080px · 높이는 내용에 맞춰 자동(측정용 캔버스에 한 번 그려 끝 y 를 잰다)
     · 바탕 #EDF4FC · 흰 패널 · 모서리 32 · Pretendard
     · 맨 아래 '오박사의 포켓몬 백과사전 · pogo-obaksa.github.io' 푸터
     · 그림은 jsDelivr 공식 일러스트(crossOrigin=anonymous) → 저장소 썸네일 → 몬스터볼 순서로
       실패해도 그림 없이 한 번 더 그려 PNG 저장이 막히지 않는다(CORS 오염 대비)

   payload
     { id, title, badge, category, start, end, desc, tip, url, pokemonId, thumb }
     start·end 는 +09:00 ISO 문자열, thumb 는 '/assets/events/..' 처럼 사이트 루트 기준 경로.
   ========================================================= */
(function (global) {
  'use strict';

  var BRAND = { title: '오박사의 포켓몬 백과사전', url: 'pogo-obaksa.github.io' };
  var ART_BASE = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/';
  var CARD_FONT = "'Pretendard Variable',Pretendard,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Noto Sans CJK KR','Segoe UI',sans-serif";
  var CARD_W = 1080;

  var C = {
    bg: '#EDF4FC', panel: '#FFFFFF', line: '#D9E6F3',
    ink: '#0F172A', dim: '#3F4E63', muted: '#5B6B7F',
    sky: '#0284C7', skySoft: '#E8F5FE', skyLine: '#BAE6FD',
    mint: '#047857', mintSoft: '#ECFDF5', mintLine: '#A7F3D0',
    gold: '#92400E', goldSoft: '#FEF9C3', goldLine: '#FDE68A'
  };

  /* 일정 카테고리 색 — styles.css 의 .wd-badge 색과 맞춘다 */
  var CAT = {
    community: { label: '커뮤니티', fg: '#FFFFFF', bg: '#C2409C' },
    spotlight: { label: '스포트라이트', fg: '#78350F', bg: '#F2C200' },
    max: { label: '맥스배틀', fg: '#FFFFFF', bg: '#2E9BA6' },
    raid: { label: '레이드', fg: '#FFFFFF', bg: '#E8590C' },
    gbl: { label: '배틀리그', fg: '#FFFFFF', bg: '#6B63D8' },
    event: { label: '이벤트', fg: '#FFFFFF', bg: '#2563EB' }
  };

  var STATE = {
    now: { label: '진행 중', fg: C.mint, bg: C.mintSoft, line: C.mintLine },
    soon: { label: '예정', fg: C.sky, bg: C.skySoft, line: C.skyLine },
    past: { label: '종료', fg: C.muted, bg: '#F1F5F9', line: '#E2E8F0' }
  };

  /* ─────────────── 시간 (KST 고정) ─────────────── */
  var KST_OFFSET = 9 * 60 * 60 * 1000;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function parseISO(s) { return s ? new Date(s).getTime() : null; }

  function kstParts(ms) {
    var d = new Date(ms + KST_OFFSET);
    return {
      y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(),
      hh: pad(d.getUTCHours()), mm: pad(d.getUTCMinutes())
    };
  }

  function stateOf(p, now) {
    now = now || Date.now();
    var s = parseISO(p.start), e = parseISO(p.end);
    if (e !== null && !isNaN(e) && now >= e) return 'past';
    if (s !== null && !isNaN(s) && now < s) return 'soon';
    return 'now';
  }

  function stateLabel(p) { return STATE[stateOf(p)].label; }

  /* 12/12 14:00 ~ 12/13 17:00 · 같은 날이면 12/12 14:00 ~ 17:00 */
  function periodText(p) {
    var s = parseISO(p.start), e = parseISO(p.end);
    if (s !== null && isNaN(s)) s = null;
    if (e !== null && isNaN(e)) e = null;
    if (s === null && e === null) return '';
    if (s === null) { var pe = kstParts(e); return '~ ' + pe.m + '/' + pe.d + ' ' + pe.hh + ':' + pe.mm + ' 종료'; }
    var a = kstParts(s);
    var head = a.m + '/' + a.d + ' ' + a.hh + ':' + a.mm;
    if (e === null) return head + ' 시작';
    var b = kstParts(e);
    if (a.y === b.y && a.m === b.m && a.d === b.d) return head + ' ~ ' + b.hh + ':' + b.mm;
    return head + ' ~ ' + b.m + '/' + b.d + ' ' + b.hh + ':' + b.mm;
  }

  /* ─────────────── 단톡방 문구 ─────────────── */
  function lines(text) {
    return String(text == null ? '' : text)
      .replace(/<[^>]*>/g, ' ')
      .split('\n')
      .map(function (s) { return s.replace(/\s+/g, ' ').trim(); })
      .filter(Boolean);
  }

  function summaryText(p) {
    var cat = CAT[p.category] || CAT.event;
    var out = [];
    out.push('📢 ' + p.title);
    out.push('🏷️ ' + (p.badge || cat.label) + ' · ' + stateLabel(p));
    var per = periodText(p);
    if (per) out.push('🗓️ ' + per + ' (KST)');
    out.push('');

    var desc = lines(p.desc);
    if (desc.length) {
      out.push('📌 핵심 내용');
      desc.forEach(function (s) { out.push('• ' + s); });
      out.push('');
    }
    var tip = lines(p.tip);
    if (tip.length) {
      out.push('💡 실전 팁');
      tip.forEach(function (s) { out.push('• ' + s); });
      out.push('');
    }
    out.push('🔗 자세히 보기');
    out.push(p.url || 'https://pogo-obaksa.github.io/#events');
    return out.join('\n');
  }

  /* ─────────────── 알림(toast) · 단추 상태 ─────────────── */
  var toastTimer = null;

  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#0F172A;color:#fff;' +
        'border:1px solid #0EA5E9;padding:10px 18px;border-radius:999px;font-size:13px;font-weight:700;z-index:120;' +
        'box-shadow:0 8px 24px rgba(0,0,0,.5);transition:opacity .25s;max-width:86vw;text-align:center;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.opacity = '0'; }, 2000);
  }

  function btnBusy(btn, label) {
    if (!btn) return function () {};
    var before = btn.innerHTML;
    btn.setAttribute('aria-busy', 'true');
    btn.classList.add('is-busy');
    if (label) btn.textContent = label;
    return function () {
      btn.removeAttribute('aria-busy');
      btn.classList.remove('is-busy');
      btn.innerHTML = before;
    };
  }

  function btnFlash(btn, label, cls) {
    if (!btn) return;
    var before = btn.innerHTML;
    btn.classList.add(cls || 'is-copied');
    btn.textContent = label;
    setTimeout(function () {
      btn.classList.remove(cls || 'is-copied');
      btn.innerHTML = before;
    }, 1800);
  }

  /* ─────────────── 클립보드 ─────────────── */
  function copyRaw(text) {
    return new Promise(function (resolve) {
      var legacy = function () {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
          document.body.appendChild(ta);
          ta.select();
          ta.setSelectionRange(0, text.length);
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
          document.body.removeChild(ta);
          resolve(!!ok);
        } catch (e2) { resolve(false); }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }).catch(legacy);
      } else legacy();
    });
  }

  function copySummary(p, btn, hooks) {
    hooks = hooks || {};
    var say = hooks.toast || toast;
    return copyRaw(summaryText(p)).then(function (ok) {
      if (ok) {
        btnFlash(btn, '✓ 복사됨');
        say('단톡방 요약이 복사되었단다!');
        if (hooks.track) hooks.track('event_share_copy', { event_id: p.id || '', category: p.category || '' });
      } else {
        say('복사가 막혔구나. 브라우저 클립보드 권한을 확인해 보렴');
      }
      return ok;
    });
  }

  /* ─────────────── 카드 그리기 ─────────────── */

  function cardFont(size, weight) { return (weight || 700) + ' ' + size + 'px ' + CARD_FONT; }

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

  function fit(ctx, text, maxW) {
    text = String(text == null ? '' : text);
    if (ctx.measureText(text).width <= maxW) return text;
    var s = text;
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
  }

  /* 줄바꿈 — 띄어쓰기 단위로 접고, 한 낱말이 폭보다 길면 글자 단위로 끊는다(한글 long word 대비) */
  function wrapLines(ctx, text, maxW) {
    var out = [];
    lines(text).forEach(function (para) {
      var words = para.split(/\s+/).filter(Boolean);
      if (!words.length) return;
      var cur = '';
      words.forEach(function (w) {
        var next = cur ? cur + ' ' + w : w;
        if (ctx.measureText(next).width <= maxW) { cur = next; return; }
        if (cur) out.push(cur);
        if (ctx.measureText(w).width > maxW) {
          var chunk = '';
          for (var i = 0; i < w.length; i++) {
            var t = chunk + w.charAt(i);
            if (chunk && ctx.measureText(t).width > maxW) { out.push(chunk); chunk = w.charAt(i); }
            else chunk = t;
          }
          cur = chunk;
        } else {
          cur = w;
        }
      });
      if (cur) out.push(cur);
    });
    return out.length ? out.map(function (ln) { return fit(ctx, ln, maxW); }) : [''];
  }

  function sectionLabel(ctx, text, x, y) {
    ctx.fillStyle = C.sky;
    roundRect(ctx, x, y + 2, 8, 34, 4);
    ctx.fill();
    ctx.font = cardFont(31, 800);
    ctx.fillStyle = C.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x + 24, y + 30);
    return y + 34 + 24;
  }

  /* 그림이 없을 때 — 사이트의 몬스터볼과 같은 모양 */
  function ballIcon(ctx, cx, cy, r) {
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

  function drawSprite(ctx, img, cx, cy, box, fallbackText) {
    if (img && img.width) {
      var k = Math.min(box / img.width, box / img.height);
      ctx.drawImage(img, cx - (img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k);
      return;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, box * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = C.skySoft;
    ctx.fill();
    if (fallbackText) {
      ctx.fillStyle = C.sky;
      ctx.font = cardFont(Math.max(15, Math.round(box * 0.24)), 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fallbackText, cx, cy + 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    } else {
      ballIcon(ctx, cx, cy, box * 0.3);
    }
  }

  /* 알약 배지 — 폭을 돌려준다 */
  function pill(ctx, x, y, h, text, fg, bg, line, size, weight) {
    ctx.font = cardFont(size || 24, weight || 800);
    var w = Math.round(ctx.measureText(text).width + (h * 0.86));
    ctx.fillStyle = bg;
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    if (line) {
      ctx.strokeStyle = line;
      ctx.lineWidth = 2;
      roundRect(ctx, x + 1, y + 1, w - 2, h - 2, h / 2 - 1);
      ctx.stroke();
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    return w;
  }

  var FOOTER_BAR = 112;

  function brandFooter(ctx, W, top) {
    var PX = 36, PAD = 52;
    var left = PX + PAD, right = W - PX - PAD, cw = right - left;
    ctx.save();
    ctx.fillStyle = C.skySoft;
    roundRect(ctx, left, top, cw, FOOTER_BAR, 22);
    ctx.fill();
    ctx.strokeStyle = C.skyLine;
    ctx.lineWidth = 2;
    roundRect(ctx, left + 1, top + 1, cw - 2, FOOTER_BAR - 2, 21);
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = cardFont(23, 800);
    ctx.fillStyle = C.sky;
    ctx.fillText(BRAND.title, left + 30, top + 42);
    ctx.font = cardFont(41, 900);
    ctx.fillStyle = C.ink;
    ctx.fillText(BRAND.url, left + 30, top + 93);
    ballIcon(ctx, right - 52, top + FOOTER_BAR / 2, 27);
    return top + FOOTER_BAR;
  }

  /* 카드 한 장 — 내용이 끝난 y 를 돌려준다(높이를 자동으로 잡는 데 쓴다) */
  function drawCard(ctx, p, img, H) {
    var W = CARD_W;
    var PX = 36, PY = 36, PAD = 52;
    var pw = W - PX * 2, ph = H - PY * 2;
    var left = PX + PAD, right = W - PX - PAD, cw = right - left;

    ctx.save();
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.shadowColor = 'rgba(15,23,42,.10)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = C.panel;
    roundRect(ctx, PX, PY, pw, ph, 32);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    roundRect(ctx, PX + 1, PY + 1, pw - 2, ph - 2, 31);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    /* 머리글 */
    var y = PY + 44;
    ctx.font = cardFont(28, 800);
    ctx.fillStyle = C.sky;
    ctx.fillText(BRAND.title, left, y + 26);
    ctx.font = cardFont(24, 800);
    ctx.fillStyle = C.muted;
    ctx.textAlign = 'right';
    ctx.fillText('이벤트 요약', right, y + 26);
    ctx.textAlign = 'left';
    y += 26 + 24;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
    y += 42;

    /* ── 제목 · 기간 · 배지 + 주인공 그림 ── */
    var heroTop = y;
    var spr = 258;
    var nameW = cw - spr - 40;
    var nameLH = 70;
    ctx.font = cardFont(58, 900);
    var nameLines = wrapLines(ctx, p.title, nameW);
    var titleCut = nameLines.length > 4;
    if (titleCut) nameLines = nameLines.slice(0, 4);
    if (titleCut) nameLines[3] = fit(ctx, nameLines[3] + '…', nameW);
    var nb = heroTop + 46;
    ctx.fillStyle = C.ink;
    nameLines.forEach(function (ln, i) { ctx.fillText(ln, left, nb + i * nameLH); });
    var cur = nb + (Math.max(1, nameLines.length) - 1) * nameLH;

    /* 기간 */
    var per = periodText(p);
    if (per) {
      cur += 46;
      ctx.font = cardFont(30, 800);
      ctx.fillStyle = C.dim;
      var perTxt = fit(ctx, per, nameW - 62);
      ctx.fillText(perTxt, left, cur);
      var perW = ctx.measureText(perTxt).width;
      ctx.font = cardFont(21, 900);
      ctx.fillStyle = C.sky;
      ctx.fillText('KST', left + perW + 12, cur);
    }

    /* 배지 줄 — 이벤트 배지(카테고리 색) · 진행 상태 */
    var cat = CAT[p.category] || CAT.event;
    var st = STATE[stateOf(p)];
    var pillTop = cur + 24, pillH = 52, px = left;
    ctx.font = cardFont(25, 900);
    px += pill(ctx, px, pillTop, pillH, fit(ctx, p.badge || cat.label, nameW - 150), cat.fg, cat.bg, null, 25, 900) + 10;
    pill(ctx, px, pillTop, pillH, st.label, st.fg, st.bg, st.line, 25, 900);
    var blockBottom = pillTop + pillH;

    /* 주인공 그림 */
    var scx = right - spr / 2;
    var scy = heroTop + Math.max(blockBottom - heroTop, spr) / 2 + 12;
    ctx.fillStyle = '#F1F8FF';
    ctx.beginPath();
    ctx.arc(scx, scy, spr / 2 + 8, 0, Math.PI * 2);
    ctx.fill();
    if (img && img.width) drawSprite(ctx, img, scx, scy, spr, p.pokemonId ? '#' + p.pokemonId : '');
    else ballIcon(ctx, scx, scy, spr * 0.28);
    y = heroTop + Math.max(blockBottom - heroTop + 16, spr + 24) + 38;

    /* ── 핵심 내용 — 문장마다 • 를 달고 문단 사이를 조금 띄운다 ── */
    y = sectionLabel(ctx, '핵심 내용', left, y);
    var descParas = lines(p.desc);
    if (!descParas.length) descParas = ['일정 상세는 사이트에서 확인하렴.'];
    var dBase = y + 30;
    descParas.forEach(function (para) {
      ctx.font = cardFont(33, 700);
      wrapLines(ctx, para, cw - 34).forEach(function (ln, i) {
        if (i === 0) {
          ctx.fillStyle = C.sky;
          ctx.fillText('•', left, dBase);
        }
        ctx.fillStyle = C.dim;
        ctx.fillText(ln, left + 34, dBase);
        dBase += 48;
      });
      dBase += 8;
    });
    y = dBase + 26;

    /* ── 실전 팁 박스 ── */
    var tipParas = [];
    lines(p.tip).forEach(function (para) {
      ctx.font = cardFont(30, 700);
      tipParas.push(wrapLines(ctx, para, cw - 84));
    });
    if (tipParas.length) {
      var tipCount = tipParas.reduce(function (n, arr) { return n + arr.length; }, 0);
      var labBase = y + 26 + 26;
      var tBase = labBase + 40;
      var boxH = (tBase - y) + tipCount * 44 + 18;
      ctx.fillStyle = C.mintSoft;
      roundRect(ctx, left, y, cw, boxH, 24);
      ctx.fill();
      ctx.strokeStyle = C.mintLine;
      ctx.lineWidth = 2;
      roundRect(ctx, left + 1, y + 1, cw - 2, boxH - 2, 23);
      ctx.stroke();
      ctx.fillStyle = C.mint;
      roundRect(ctx, left + 26, labBase - 24, 8, 30, 4);
      ctx.fill();
      ctx.font = cardFont(27, 900);
      ctx.fillStyle = C.mint;
      ctx.fillText('실전 팁', left + 46, labBase);
      var ty = tBase;
      tipParas.forEach(function (arr) {
        arr.forEach(function (ln, i) {
          ctx.font = cardFont(30, 700);
          if (i === 0) {
            ctx.fillStyle = C.mint;
            ctx.fillText('•', left + 30, ty);
          }
          ctx.fillStyle = '#065F46';
          ctx.fillText(ln, left + 56, ty);
          ty += 44;
        });
      });
      y += boxH + 36;
    }

    /* ── 브랜드 푸터 ── */
    y += 4;
    return brandFooter(ctx, W, y);
  }

  function absUrl(url) {
    if (!url) return '';
    if (/^https?:/i.test(url)) return url;
    if (url.charAt(0) === '/') return location.origin + url;
    try { return new URL(url, location.origin + '/').href; } catch (e) { return url; }
  }

  function loadImage(url) {
    return new Promise(function (resolve) {
      if (!url) { resolve(null); return; }
      var img = new Image();
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; resolve(null); } }, 4500);
      img.crossOrigin = 'anonymous';
      img.onload = function () { if (done) return; done = true; clearTimeout(timer); resolve(img); };
      img.onerror = function () { if (done) return; done = true; clearTimeout(timer); resolve(null); };
      img.src = url;
    });
  }

  /* 주인공 일러스트 → 저장소 썸네일 순서로 한 장 */
  function loadHero(p) {
    var first = p.pokemonId ? ART_BASE + p.pokemonId + '.png' : '';
    var second = p.thumb ? absUrl(p.thumb) : '';
    return loadImage(first).then(function (img) {
      return img || (second ? loadImage(second) : null);
    });
  }

  function fontsReady() {
    if (!document.fonts || !document.fonts.ready) return Promise.resolve();
    return Promise.race([
      document.fonts.ready.catch(function () {}),
      new Promise(function (r) { setTimeout(r, 1500); })
    ]);
  }

  /* canvas → PNG. 오염된 캔버스면 blob 은 null.
     wantDataUrl 이면 모바일 웹뷰 '꾹 눌러 저장'에 안정적인 dataURL 도 같이 돌려준다. */
  function toPng(canvas, wantDataUrl, cb) {
    var done = false;
    var dataUrl = '';
    if (wantDataUrl) {
      try { dataUrl = canvas.toDataURL('image/png') || ''; } catch (e0) { dataUrl = ''; }
    }
    var finish = function (blob) { if (done) return; done = true; cb(blob || null, dataUrl); };
    try {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) { finish(blob || null); }, 'image/png');
        return;
      }
      if (!dataUrl) dataUrl = canvas.toDataURL('image/png') || '';
      if (dataUrl) {
        var bin = atob(dataUrl.split(',')[1]);
        var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        finish(new Blob([arr], { type: 'image/png' }));
        return;
      }
    } catch (e) { /* 아래 finish(null) */ }
    finish(null);
  }

  /* 그리다가 오류가 나도 PNG 는 나오게 하는 최소 카드(제목·기간·푸터) */
  function simpleCard(p) {
    var H = 760;
    var canvas = document.createElement('canvas');
    canvas.width = CARD_W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, CARD_W, H);
    ctx.fillStyle = C.panel;
    roundRect(ctx, 36, 36, CARD_W - 72, H - 72, 32);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = cardFont(46, 900);
    ctx.fillStyle = C.ink;
    var t = wrapLines(ctx, p.title || '포켓몬고 이벤트', CARD_W - 72 - 104).slice(0, 3);
    t.forEach(function (ln, i) { ctx.fillText(ln, 88, 150 + i * 58); });
    var per = periodText(p);
    if (per) {
      ctx.font = cardFont(30, 800);
      ctx.fillStyle = C.dim;
      ctx.fillText(per + ' (KST)', 88, 150 + t.length * 58 + 26);
    }
    brandFooter(ctx, CARD_W, H - 36 - FOOTER_BAR);
    return canvas;
  }

  function buildCard(p, opts, cb) {
    opts = opts || {};
    var withImages = opts.images !== false;
    var jobs = withImages ? [loadHero(p), fontsReady()] : [Promise.resolve(null), fontsReady()];
    Promise.all(jobs).then(function (res) {
      var img = res[0];
      try {
        /* 측정용 긴 캔버스에 한 번 그려 끝 y 를 잰 뒤, 그 높이로 다시 그린다(글자 잘림·겹침 방지) */
        var scratch = document.createElement('canvas');
        scratch.width = CARD_W;
        scratch.height = 4200;
        var endY = drawCard(scratch.getContext('2d'), p, img, 4200);
        var H = Math.max(760, Math.round((endY + 36) / 20) * 20);
        var canvas = document.createElement('canvas');
        canvas.width = CARD_W;
        canvas.height = H;
        drawCard(canvas.getContext('2d'), p, img, H);
        cb(canvas, { height: H, image: !!img });
      } catch (e) {
        cb(simpleCard(p), { height: 760, image: false, error: true });
      }
    });
  }

  /* done(blob, dataUrl) — wantDataUrl 이 false 면 dataUrl 은 빈 문자열 */
  function cardPng(p, wantDataUrl, done) {
    buildCard(p, { images: true }, function (canvas) {
      toPng(canvas, wantDataUrl, function (blob, dataUrl) {
        if (blob || dataUrl) { done(blob, dataUrl); return; }
        /* 그림 때문에 캔버스가 오염됐으면 그림 없이 한 번 더 — 저장 자체는 막히지 않게 */
        buildCard(p, { images: false }, function (canvas2) {
          toPng(canvas2, wantDataUrl, function (blob2, dataUrl2) { done(blob2 || null, dataUrl2 || ''); });
        });
      });
    });
  }

  function cardBlob(p, done) {
    cardPng(p, false, function (blob) { if (done) done(blob || null); });
  }

  function fileName(p) {
    var id = String(p.id || 'event').replace(/[^a-z0-9\-_]/gi, '');
    return 'pogo-event-' + (id || 'event') + '.png';
  }

  function saveBlob(blob, name) {
    if (!blob) return false;
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      try { URL.revokeObjectURL(url); } catch (e) { /* 이미 해제됨 */ }
    }, 10000);
    return true;
  }

  /* ─────────────── 모바일·인앱 카드 미리보기(꾹 눌러 저장) ───────────────
     안드로이드 웹뷰·카카오톡·네이버 앱은 <a download> 를 눌러도 파일이 저장되지 않고
     조용히 무시된다. 그래서 모바일에서는 카드 PNG 를 화면에 띄워 길게 눌러 저장하거나
     Web Share 로 넘기게 한다. 데스크톱은 예전처럼 즉시 다운로드한다. */
  var cardModal = null;

  function isMobileBrowser() {
    return /Android|iPhone|iPad|iPod|Mobile|wv|KAKAOTALK|NAVER/i.test(navigator.userAgent || '');
  }

  function closeCardModal() {
    if (!cardModal) return;
    var m = cardModal;
    cardModal = null;
    document.removeEventListener('keydown', m.onKey, true);
    if (m.prevOverflow !== undefined) document.body.style.overflow = m.prevOverflow;
    if (m.objectUrl) { try { URL.revokeObjectURL(m.objectUrl); } catch (e) { /* 이미 해제됨 */ } }
    if (m.el && m.el.parentNode) m.el.parentNode.removeChild(m.el);
  }

  function showCardModal(p, blob, dataUrl, hooks) {
    hooks = hooks || {};
    var say = hooks.toast || toast;
    closeCardModal();
    var name = fileName(p);
    var src = dataUrl || '';
    var objectUrl = '';
    if (!src && blob) { objectUrl = URL.createObjectURL(blob); src = objectUrl; }

    var overlay = document.createElement('div');
    overlay.id = 'ev-card-modal';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '이벤트 카드 미리보기');
    overlay.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;inset:0;z-index:300;background:rgba(15,23,42,.84);display:flex;' +
      'align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';

    var panel = document.createElement('div');
    panel.style.cssText = 'width:92vw;max-width:520px;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch;' +
      'background:#FFFFFF;border-radius:20px;padding:14px 14px 16px;box-sizing:border-box;' +
      'box-shadow:0 24px 60px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:12px;align-items:stretch;' +
      'font-family:' + CARD_FONT + ';';

    var img = document.createElement('img');
    img.src = src;
    img.alt = (p.title || '이벤트') + ' 카드 이미지';
    img.style.cssText = 'display:block;width:auto;max-width:100%;max-height:70vh;border-radius:16px;' +
      'margin:0 auto;background:#EDF4FC;';

    var guide = document.createElement('p');
    guide.textContent = '📱 이미지를 길게(꾹) 눌러 저장하거나 아래 버튼으로 공유·저장하렴';
    guide.style.cssText = 'margin:0;text-align:center;font-size:13.5px;line-height:1.55;font-weight:700;' +
      'color:#3F4E63;word-break:keep-all;';

    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;align-items:stretch;';
    var btnBase = 'flex:1 1 0;min-width:0;padding:12px 8px;border-radius:12px;border:0;font-size:14px;' +
      'font-weight:800;line-height:1.2;cursor:pointer;font-family:inherit;white-space:nowrap;';

    var dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.textContent = '다운로드';
    dlBtn.style.cssText = btnBase + 'background:#0284C7;color:#FFFFFF;';
    dlBtn.addEventListener('click', function () {
      try { if (blob) saveBlob(blob, name); } catch (e) { /* 저장 시도만 */ }
      say('다운로드를 시도했단다. 안 되면 이미지를 길게(꾹) 눌러 저장해 보렴');
    });

    var shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.textContent = '공유 / 저장';
    shareBtn.style.cssText = btnBase + 'background:#047857;color:#FFFFFF;';
    shareBtn.addEventListener('click', function () {
      var file = null;
      try {
        if (typeof File !== 'undefined' && blob) file = new File([blob], name, { type: 'image/png' });
      } catch (e) { file = null; }
      if (file && navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        navigator.share({ files: [file], title: p.title || '오박사 이벤트 카드' }).then(function () {
          say('카드를 공유했단다!');
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          say('공유가 막혔구나. 이미지를 길게(꾹) 눌러 저장해 보렴');
        });
      } else {
        say('이 브라우저는 공유 기능을 지원하지 않구나. 이미지를 길게 꾹 눌러 저장해 보렴');
      }
    });

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '닫기';
    closeBtn.style.cssText = btnBase + 'background:#F1F5F9;color:#0F172A;border:1px solid #CBD5E1;';
    closeBtn.addEventListener('click', closeCardModal);

    row.appendChild(dlBtn);
    row.appendChild(shareBtn);
    row.appendChild(closeBtn);
    panel.appendChild(img);
    panel.appendChild(guide);
    panel.appendChild(row);
    overlay.appendChild(panel);

    var onKey = function (e) {
      if (e.key === 'Escape' || e.keyCode === 27) {
        e.stopPropagation();
        if (e.preventDefault) e.preventDefault();
        closeCardModal();
      }
    };
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeCardModal(); });
    document.addEventListener('keydown', onKey, true);

    var prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.appendChild(overlay);
    cardModal = { el: overlay, onKey: onKey, prevOverflow: prevOverflow, objectUrl: objectUrl };
    try { closeBtn.focus(); } catch (e) { /* 포커스 실패해도 모달은 뜬다 */ }
  }

  function saveCard(p, btn, hooks) {
    hooks = hooks || {};
    var say = hooks.toast || toast;
    if (btn && btn.getAttribute('aria-busy') === 'true') return;
    var mobile = isMobileBrowser();
    var reset = btnBusy(btn, '카드 그리는 중…');
    cardPng(p, mobile, function (blob, dataUrl) {
      reset();
      if (!blob && !dataUrl) { say('이미지를 만들지 못했구나. 잠시 뒤 다시 눌러 보렴'); return; }
      if (mobile) {
        showCardModal(p, blob, dataUrl, hooks);
        btnFlash(btn, '✓ 카드 준비 완료', 'is-done');
        say('이미지를 꾹 눌러 저장하거나 공유해 보렴');
        if (hooks.track) hooks.track('event_card_save', { event_id: p.id || '', category: p.category || '' });
        return;
      }
      if (!blob) { say('이미지를 만들지 못했구나. 잠시 뒤 다시 눌러 보렴'); return; }
      saveBlob(blob, fileName(p));
      btnFlash(btn, '✓ 저장했단다', 'is-done');
      say('‘' + p.title + '’ 카드 이미지를 저장했단다! 단톡방에 올려 보렴');
      if (hooks.track) hooks.track('event_card_save', { event_id: p.id || '', category: p.category || '' });
    });
  }

  /* 정적 페이지([data-ev-share]) 자동 연결 */
  function autoInit() {
    var blocks = document.querySelectorAll('[data-ev-share]');
    Array.prototype.forEach.call(blocks, function (block) {
      var dataEl = block.querySelector('script.ev-share-data, script[type="application/json"]');
      var payload = null;
      try { payload = JSON.parse(dataEl.textContent); } catch (e) { payload = null; }
      if (!payload) return;
      var copyBtn = block.querySelector('[data-ev-share-copy]');
      var cardBtn = block.querySelector('[data-ev-share-card]');
      if (copyBtn) copyBtn.addEventListener('click', function () { copySummary(payload, copyBtn); });
      if (cardBtn) cardBtn.addEventListener('click', function () { saveCard(payload, cardBtn); });
    });
  }

  var API = {
    summaryText: summaryText,
    periodText: periodText,
    stateLabel: stateLabel,
    copySummary: copySummary,
    saveCard: saveCard,
    cardBlob: cardBlob,
    fileName: fileName
  };
  global.OBAKEventShare = API;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoInit);
  else autoInit();
})(window);
