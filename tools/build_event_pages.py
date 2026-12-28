#!/usr/bin/env python3
"""이벤트 정적 페이지 생성기 — events/*.html · sitemap.xml 반영

왜 만드는가
  허브(app.js)의 일정 탭은 data/events.js 를 브라우저에서 그려 주지만,
  검색엔진에는 "12월 포켓몬고 이벤트", "12월 커뮤니티 데이" 같은 낱말로 잡힐
  고유 주소가 없었단다. 그래서 이벤트 데이터를 글로 풀어
    events/index.html            이벤트 일정 허브 (진행 중·이번 주·곧 시작)
    events/2026-12.html          2026년 12월 이벤트 일정 총정리
    events/<이벤트id>.html        진행 중·곧 시작 주요 이벤트별 상세 페이지
  를 만들고 sitemap.xml 에 넣는다.

  허브 첫 화면은 표보다 먼저 '오늘 꼭 챙길 이벤트' 카드 3장과 자주 찾는 기능 칩을 보여 준다(hero_block).
  카드에는 data-start·data-end 를 심고 페이지 끝 인라인 스크립트가 접속 기기(KST) 기준으로
  끝난 카드를 감추고 다음 후보를 올린다 — 며칠 굽지 않아도 종료된 일정이 맨 앞에 남지 않는다.
  날짜 계산 규칙과 카드 선택 순서는 hero_cards() 를 고치면 된다.

읽는 데이터
  data/events.js   EVENTS (일정·보너스·등장 포켓몬·출처)
  data/raids.js    BOSSES (보스 타입·등급·기간) — 약점·포획 CP 표에 쓴다
  data/pokedex.js  HUB_POKEDEX (종족값·한글명)
  data/types.js    TYPES · CHART · WEATHER (18타입 상성표)
  guide/*.html     공략 카드(제목·요약) 재사용

쓰는 파일
  events/*.html (11개) · sitemap.xml(이벤트 항목만 교체)

사용법
  python3 tools/build_event_pages.py            # 생성 + 사이트맵 반영
  python3 tools/build_event_pages.py --check    # 파일 없이 검사만
"""

import argparse
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsdata import read_literal  # noqa: E402
import build_raid_pages as R  # noqa: E402

ROOT = R.ROOT
SITE = R.SITE
SITE_NAME = R.SITE_NAME
GA_ID = R.GA_ID
ADSENSE_ID = R.ADSENSE_ID
STYLES_V = R.STYLES_V
EVENT_SHARE_V = '20261218c'
KST = R.KST
esc = R.esc
fmt_num = R.fmt_num

BUILD = datetime.now(KST)
BUILD_DATE = BUILD.strftime('%Y-%m-%d')
MONTH_KEY = '2026-12'

WEEKDAY = '월화수목금토일'


# ────────────────────────────── 데이터 ──────────────────────────────

def load_events():
    """data/events.js 의 E(id, title, start, end, category, opts) 호출을 객체로 편다."""
    src = open(os.path.join(ROOT, 'data/events.js'), encoding='utf-8').read()
    raw = read_literal(src, 'EVENTS')
    out = []
    for call in raw:
        args = call['args']
        ev = {'id': args[0], 'title': args[1], 'start': args[2], 'end': args[3], 'category': args[4]}
        ev.update(args[5] or {})
        ev.setdefault('emoji', '📅')
        ev.setdefault('badge', '')
        ev.setdefault('desc', '')
        ev.setdefault('tip', '')
        ev.setdefault('tags', None)
        ev.setdefault('bonuses', None)
        ev.setdefault('featuredMons', None)
        ev.setdefault('boss', '')
        ev.setdefault('source', 'https://leekduck.com/events/')
        out.append(ev)
    return out


def dt(iso):
    return datetime.fromisoformat(iso) if iso else None


def md(d):
    if d is None:
        return ''
    if d.year != BUILD.year:
        return f'{d.year}/{d.month:02d}/{d.day:02d}'
    return f'{d.month}/{d.day:02d}'


def mdw(d):
    return f'{md(d)}({WEEKDAY[d.weekday()]})'


def hm(d):
    return f'{d.hour:02d}:{d.minute:02d}'


def period(ev, short=False):
    """'12/09(수) 06:00 ~ 12/15(화) 22:00' 형태. 시작이 없으면 종료만 적는다."""
    s, e = dt(ev['start']), dt(ev['end'])
    if s is None:
        return f'~ {md(e)} {hm(e)}'
    if short:
        return f'{md(s)} ~ {md(e)}'
    if s.date() == e.date():
        return f'{mdw(s)} {hm(s)} ~ {hm(e)}'
    return f'{mdw(s)} {hm(s)} ~ {mdw(e)} {hm(e)}'


def span(ev):
    """기간 표기 — 시작이 비어 있는 '종료 일정'도 안전하게 적는다."""
    s, e = dt(ev['start']), dt(ev['end'])
    if s is None:
        return f'~ {md(e)}'
    return f'{mdw(s)} ~ {md(e)}'


def state_of(ev, now=None):
    now = now or BUILD
    s, e = dt(ev['start']), dt(ev['end'])
    if e is not None and now >= e:
        return 'past'
    if s is not None and now < s:
        return 'soon'
    return 'now'


STATE_KO = {'now': '진행 중', 'soon': '곧 시작', 'past': '종료'}


def active_on(ev, day):
    """그 날짜(KST)에 이벤트가 열려 있는가 — 하루짜리 일정도 그 날 포함."""
    s = dt(ev['start']) or dt(ev['end'])
    e = dt(ev['end'])
    lo = datetime(day.year, day.month, day.day, 0, 0, tzinfo=KST)
    hi = lo + timedelta(days=1)
    return s < hi and e >= lo


def overlaps_month(ev, year, month):
    s = dt(ev['start']) or dt(ev['end'])
    e = dt(ev['end'])
    lo = datetime(year, month, 1, tzinfo=KST)
    hi = datetime(year + (month == 12), (month % 12) + 1, 1, tzinfo=KST)
    return s < hi and e >= lo


def days_of_month(year, month):
    lo = datetime(year, month, 1, tzinfo=KST)
    n = 31
    while True:
        try:
            datetime(year, month, n, tzinfo=KST)
            break
        except ValueError:
            n -= 1
    return [lo + timedelta(days=i) for i in range(n)]


# ────────────────────────────── HTML 조각 ──────────────────────────────

def keybox(title, items, cls=''):
    lis = ''.join(f'<li>{t}</li>' for t in items)
    return f'<div class="gkey {cls}"><p class="gkey-title">{title}</p><ul>{lis}</ul></div>'


def table(caption, head, rows, first_col_bold=True, fig_id=None):
    th = ''.join(f'<th scope="col">{h}</th>' for h in head)
    body = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows)
    fig = f' id="{fig_id}"' if fig_id else ''
    return (f'<figure class="gtable-fig"{fig}><div class="gtable-wrap"><table class="gtable">'
            + (f'<caption>{caption}</caption>' if caption else '')
            + f'<thead><tr>{th}</tr></thead><tbody>{body}</tbody></table></div></figure>')


def sec(sec_id, h2, inner):
    return f'<section class="guide-sec" id="{sec_id}"><h2>{h2}</h2>{inner}</section>'


def tip(title, body):
    return f'<div class="gtip"><strong>{title}</strong><p>{body}</p></div>'


def warn(title, body):
    return f'<div class="gwarn"><strong>{title}</strong><p>{body}</p></div>'


def check(items):
    return '<ul class="gcheck">' + ''.join(f'<li>{t}</li>' for t in items) + '</ul>'


def para(text):
    return f'<p>{text}</p>'


def bullet(items):
    return '<ul>' + ''.join(f'<li>{t}</li>' for t in items) + '</ul>'


def mon_cell(data, dex, name, note=''):
    sprite = R.sprite(dex, '', 'counter-sprite', 34) if dex else ''
    sub = f'<span class="gsub">{note}</span>' if note else ''
    return f'<span class="ct-name">{sprite}<span class="ct-body"><span><b>{esc(name)}</b></span></span></span>{sub}'


def link(href, label):
    return f'<a href="{href}">{label}</a>'


# ────────────────────────────── 페이지 뼈대 ──────────────────────────────

def head(title, desc, keywords, url, crumbs, mod=BUILD_DATE, og_alt='오박사의 포켓몬 백과사전 — 포켓몬고 이벤트 일정',
         og_title=None, og_image=None):
    # 4270136 에서 페이지별 전용 OG 썸네일을 붙인 허브는 그 값을 그대로 다시 낸다.
    #   og_image: 사이트 루트 기준 경로('assets/og-events-20261228.jpg') — 없으면 og-card-v3.png
    og_title = og_title or title
    og_src = f'{SITE}/{og_image}' if og_image else f'{SITE}/assets/og-card-v3.png'
    og_type = 'image/jpeg' if (og_image or '').lower().endswith(('.jpg', '.jpeg')) else 'image/png'
    ld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Article',
                'headline': title,
                'description': desc,
                'inLanguage': 'ko',
                'datePublished': mod,
                'dateModified': mod,
                'mainEntityOfPage': {'@type': 'WebPage', '@id': url},
                'author': {'@type': 'Organization', 'name': SITE_NAME, 'url': SITE + '/'},
                'publisher': {'@type': 'Organization', 'name': SITE_NAME,
                              'logo': {'@type': 'ImageObject', 'url': SITE + '/assets/og-card-v3.png'}},
                'keywords': keywords,
            },
            {
                '@type': 'BreadcrumbList',
                'itemListElement': [
                    {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': h}
                    for i, (n, h) in enumerate(crumbs)
                ],
            },
        ],
    }
    ld_json = json.dumps(ld, ensure_ascii=False, indent=1)
    return f'''<meta charset="utf-8">
<!-- Google tag (gtag.js) — GA4 -->
<script async src="https://www.googletagmanager.com/gtag/js?id={GA_ID}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  if (location.protocol === 'file:') window['ga-disable-{GA_ID}'] = true;
  gtag('js', new Date());
  gtag('config', '{GA_ID}');
</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- Google AdSense — 사이트 소유권 확인 · 광고 게재 (게시자 ID {ADSENSE_ID}) -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-{ADSENSE_ID}" crossorigin="anonymous"></script>
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="keywords" content="{esc(keywords)}">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#F4F7FA">
<meta property="og:type" content="article">
<meta property="og:site_name" content="{SITE_NAME}">
<meta property="og:title" content="{esc(og_title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og_src}">
<meta property="og:image:secure_url" content="{og_src}">
<meta property="og:image:type" content="{og_type}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(og_alt)}">
<meta property="article:modified_time" content="{mod}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(og_title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{og_src}">
<meta name="twitter:image:alt" content="{esc(og_alt)}">
<link rel="canonical" href="{url}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='46' fill='%23f5f7ff' stroke='%230b1020' stroke-width='8'/%3E%3Cpath d='M6 50h88' stroke='%230b1020' stroke-width='8'/%3E%3Ccircle cx='50' cy='50' r='14' fill='%230b1020'/%3E%3Ccircle cx='50' cy='50' r='6' fill='%23f5f7ff'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="../styles.css?v={STYLES_V}">
<script type="application/ld+json">
{ld_json}
</script>'''


def event_policy_links(current=None):
    items = [('/#events', '📅 일정', 'events'), ('/events/', '🗓 이벤트 총정리', 'eventhub'),
             ('/#raids', '⚔️ 카운터', 'raids'), ('/#pokedex', '📘 도감', 'pokedex'),
             ('/#tier', '🏆 티어', 'tier'), ('/#powerup', '⚡ 육성', 'powerup'),
             ('/#guide', '📖 공략 22편', 'guide')]
    out = []
    for href, label, key in items:
        cur = ' aria-current="page"' if key == current else ''
        out.append(f'    <a href="{href}"{cur}>{label}</a>')
    return '  <nav class="policy-links" aria-label="허브 바로가기">\n' + '\n'.join(out) + '\n  </nav>'


def shell(head_html, crumb_html, article_html, current=None, back_href='/#events', back_label='← 일정 탭으로'):
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
{head_html}
</head>
<body>
{R.site_header(back_href, back_label)}

<main id="main" class="policy-main">
  <nav class="policy-crumb" aria-label="위치">
    {crumb_html}
  </nav>

  <article class="panel prose guide-article">
{article_html}
  </article>

{event_policy_links(current)}

{R.site_footer()}
<script src="/js/event-share.js?v={EVENT_SHARE_V}"></script>
<script src="../assets/site-search.js?v={R.SEARCH_V}" defer></script>
</body>
</html>
'''


def article_head(eyebrow, h1, kicker, summary, meta_items):
    metas = ''.join(f'<span>{m}</span>' for m in meta_items)
    summary_html = summary.replace('\n', '<br>')
    return (f'<header class="guide-head"><p class="guide-eyebrow">{eyebrow}</p>'
            f'<h1 class="guide-title" tabindex="-1">{h1}</h1>'
            f'<p class="guide-kicker">{kicker}</p>'
            f'<p class="guide-summary">{summary_html}</p>'
            f'<div class="guide-meta">{metas}</div></header>')


def quick_nav(items, label='이 페이지에서 자주 찾는 바로가기'):
    """상세 글 상단 바로가기 칩 — 요약 박스(.gkey) 바로 아래에 3~5개.

    items: [(href, ico, text)] — ico 는 화면 읽기 프로그램이 건너뛰는 장식이고,
    같은 글 안의 위치로 보낼 때는 href 를 '#ev-...' 처럼 쓴다.
    모양은 styles.css 의 .guide-quick 이 맡는다(허브 .ev-quick 과 같은 칩 계열).
    """
    chips = ''.join(
        f'<a href="{href}"><span class="gq-ico" aria-hidden="true">{ico}</span>{esc(text)}</a>'
        for href, ico, text in items)
    return f'<nav class="guide-quick" aria-label="{esc(label)}">{chips}</nav>'


def tools_block(title, cards):
    inner = ''.join(
        f'<a class="guide-tool" href="{href}"><span class="guide-tool-label">{label}</span>'
        f'<span class="guide-tool-desc">{desc}</span>'
        f'<span class="guide-tool-go">바로 가기 <span aria-hidden="true">→</span></span></a>'
        for href, label, desc in cards)
    return (f'<section class="guide-tools" aria-labelledby="ev-tools">'
            f'<h2 id="ev-tools">{title}</h2><div class="guide-tool-grid">{inner}</div></section>')


def related_block(title, cards, back_href='/#events', back_label='← 일정 탭으로 돌아가기'):
    """cards: [(href, no, emoji, title, desc)] — 공략 카드(.gr-card) 모양 재사용."""
    inner = ''
    for href, no, emoji, t, d in cards:
        inner += (f'<a class="gr-card" href="{href}"><span class="gr-top">'
                  f'<span class="gr-no">{no}</span><span class="gr-emoji" aria-hidden="true">{emoji}</span>'
                  f'<span class="gr-title">{esc(t)}</span></span>'
                  f'<span class="gr-desc">{esc(d)}</span>'
                  f'<span class="gr-go">보러 가기 <span aria-hidden="true">→</span></span></a>')
    return (f'<section class="guide-related" aria-labelledby="ev-related"><h2 id="ev-related">{title}</h2>'
            f'<p class="gr-lead">이 일정과 같이 보면 빈틈이 적은 페이지란다.</p>'
            f'<div class="gr-grid">{inner}</div>'
            f'<a class="guide-hub-back" href="{back_href}">{back_label}</a></section>')


def fineprint(extra=''):
    return (f'<p class="fineprint guide-fineprint">기준일 {BUILD_DATE} · 일정·보너스는 게임 공지와 '
            f'LeekDuck 일정 원문을 대조해 정리했단다. 이벤트 기간과 보상은 업데이트로 달라질 수 있으니 '
            f'게임 안 공지가 우선이란다.{extra}</p>')


def share_block(ev):
    """이벤트 상세 페이지의 '단톡방 요약 복사' · '카드 저장' 단추.

    문구와 PNG 는 허브와 같은 /js/event-share.js 가 만든다. 페이지에는 그 모듈이 읽을
    payload(JSON)만 심고, 단추의 data 속성으로 연결한다.
    """
    thumb = ev.get('thumb') or ''
    payload = {
        'id': ev['id'],
        'title': ev['title'],
        'badge': ev.get('badge') or '',
        'category': ev.get('category') or 'event',
        'start': ev.get('start') or '',
        'end': ev.get('end') or '',
        'desc': ev.get('desc') or '',
        'tip': ev.get('tip') or '',
        'url': f'{SITE}/events/{ev["id"]}.html',
        'pokemonId': ev.get('pokemonId') or 0,
        'thumb': ('/' + thumb.lstrip('/')) if thumb else '',
    }
    data = json.dumps(payload, ensure_ascii=False).replace('</', '<\\/')
    return (
        '<div class="ev-share" data-ev-share>'
        '<p class="ev-share-lead">이 일정, 단톡방에 옮겨 보렴 —</p>'
        '<div class="ev-share-btns">'
        '<button class="ev-sheet-btn is-copy" type="button" data-ev-share-copy>단톡방 요약 복사</button>'
        '<button class="ev-sheet-btn is-card" type="button" data-ev-share-card>카드 저장 (PNG)</button>'
        '</div>'
        f'<script type="application/json" class="ev-share-data">{data}</script>'
        '</div>'
    )


def source_line(evs):
    seen, links = set(), []
    for e in evs:
        src = e.get('source')
        if src and src not in seen:
            seen.add(src)
            links.append(f'<a href="{esc(src)}" target="_blank" rel="noopener">LeekDuck · {esc(e["title"])} ↗</a>')
    if not links:
        return ''
    return ('<p class="fineprint">일정 원문 — ' + ' · '.join(links) + '</p>')


# ────────────────────────────── 이벤트 데이터 도우미 ──────────────────────────────

def boss_of(data, boss_id):
    for b in data.bosses:
        if b['id'] == boss_id:
            return b
    return None


def boss_weak_txt(data, boss):
    weak = data.weaknesses(boss['types'])
    return '·'.join(f'{data.type_ko(w["type"])}' for w in weak)


def boss_cp(data, boss):
    cp = R.catch_cp(data, boss)
    if not cp:
        return '—'
    return f'{fmt_num(cp["l20_min"])}~{fmt_num(cp["l20_max"])}'


def boss_row(data, boss_id, extra_label=''):
    b = boss_of(data, boss_id)
    if not b:
        return None
    types = ' · '.join(data.type_ko(t) for t in b['types'])
    href = f'../raid/{b["id"]}.html'
    return [f'<a href="{href}">{esc(b["kr"])}</a>{("<span class=\"gsub\">" + extra_label + "</span>") if extra_label else ""}',
            types, boss_weak_txt(data, b), boss_cp(data, b)]


_GUIDES = {}


def guide_card_tuple(slug):
    """guide/*.html 에서 읽은 공략 메타(slug) → (href, no, emoji, title, desc)."""
    g = _GUIDES.get(slug)
    if not g:
        raise SystemExit(f'공략 메타를 찾을 수 없습니다: {slug}')
    return (f'../guide/{slug}.html', f'{g["no"]:02d}', g.get('emoji') or '📖', g['title'], g.get('desc', ''))


# ────────────────────────────── 개별 이벤트 페이지 ──────────────────────────────

def page_champions_celebration(data, events):
    ev = events['champions-celebration']
    r5 = events['champions-5star']
    mons = ev.get('featuredMons') or []
    wild = [m for m in mons if m.get('group') in ('야생',)]
    stop = [m for m in mons if m.get('group') == '포켓스톱']
    r1 = [m for m in mons if m.get('group') == '1성 레이드']
    r3 = [m for m in mons if m.get('group') == '3성 레이드']
    r5mons = [m for m in mons if m.get('group') == '5성 레이드']

    def mon_rows(group, note_key='role'):
        rows = []
        for m in group:
            note = m.get(note_key, '')
            shiny = '이로치 O' if m.get('shiny') else '이로치 미확인'
            rows.append([mon_cell(data, m.get('dex'), m.get('name')), '이로치 O' if m.get('shiny') else '—', note])
        return rows

    body = article_head(
        'EVENT · 콜라보 이벤트',
        '포켓몬 챔피언스 기념 이벤트 — 야생·레이드·GO패스 한눈에',
        f'{period(ev)} (KST)',
        '켈리몬이 포켓스톱에, 파이리·찌르꼬·흥나숭이 야생에 쏟아진단다.\n'
        '1·3·5성 레이드와 이벤트 GO패스 보상까지 한 주에 몰려 있으니, 무엇부터 챙길지 정해 두렴.',
        [f'🎫 {mdw(dt(ev["start"]))} ~ {mdw(dt(ev["end"]))}', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )

    body += ('<div class="gkey"><p class="gkey-title">챔피언스 기념 이벤트 한눈에 보기</p><ul>'
             f'<li><strong>기간</strong> — {period(ev)} (KST)</li>'
             '<li><strong>포켓스톱</strong> — 켈리몬이 필드리서치 보상으로 나온단다</li>'
             '<li><strong>야생</strong> — 파이리·찌르꼬·흥나숭, 드물게 앱솔·딥상어동</li>'
             '<li><strong>레이드</strong> — 1·3성과 5성 8종 로테이션, 12/09 18:00 레이드 아워</li>'
             '<li><strong>GO패스</strong> — 랭크 1·10·20 보너스와 델럭스 무료 레이드패스</li>'
             '</ul></div>')

    body += '<div class="guide-body">'
    body += sec('ev-time', '기간과 시간 — 12/08 10:00 ~ 12/14 20:00',
                para('콜라보 이벤트는 <strong>12/14 20:00</strong>에 끝난단다. 같은 콜라보의 5성 레이드는 '
                     '하루 더 길게 12/15까지 이어지니, 두 기간을 같이 기억해 두렴.')
                + table('챔피언스 기념 이벤트 시간표', ['일정', '시간 (KST)', '메모'], [
                    ['이벤트 전체', f'{mdw(dt(ev["start"]))} 10:00 ~ {mdw(dt(ev["end"]))} 20:00',
                     '야생·포켓스톱·레이드·GO패스 보너스'],
                    ['5성 8종 로테이션', f'{mdw(dt(r5["start"]))} 06:00 ~ {mdw(dt(r5["end"]))} 22:00',
                     '매일 06:00에 보스가 바뀐단다'],
                    ['레이드 아워', '12/09(수) 18:00 ~ 19:00', '8종이 한 시간 동안 집중'],
                    ['특별 배경', f'{mdw(dt(ev["start"]))} 10:00 ~ {mdw(dt(ev["end"]))} 20:00',
                     '포획할 때만 붙으니 12/14 20:00 전에'],
                ]))

    rows = mon_rows(stop) + mon_rows(wild)
    body += sec('ev-wild', '야생·포켓스톱에서 만나는 포켓몬',
                para('이번 콜라보의 주인공은 <strong>켈리몬</strong>이란다. 야생에는 파이리·찌르꼬·흥나숭이 '
                     '흔하게 나오고, 앱솔과 딥상어동은 드물게 섞여 나온단다. 셋 다 이로치가 열려 있으니 '
                     '잡는 김에 색이 다른 개체도 한 번씩 확인해 보렴.')
                + table('챔피언스 기념 — 야생·포켓스톱 등장', ['포켓몬', '이로치', '등장'], rows))

    rows = ([['1성 레이드', ' · '.join(esc(m['name']) for m in r1), '혼자서도 빠르게'],
             ['3성 레이드', ' · '.join(esc(m['name']) for m in r3), '2인 이상 권장'],
             ['5성 레이드', ' · '.join(esc(m['name']) for m in r5mons), '12/09~12/15 · 매일 06:00 교체']])
    body += sec('ev-raid', '레이드 — 1·3성과 5성 8종 로테이션',
                para('1성은 아공이·냐오불·드니차, 3성은 라이츄·한카리아스·고릴타란다. 5성은 챔피언스 콜라보로 '
                     '8종이 차례로 나오고 매일 06:00에 로테이션이 바뀌니, 그날 열린 보스를 확인하고 카운터를 맞추면 된단다. '
                     '보스별 약점과 포획 CP는 ' + link('champions-5star.html', '5성 8종 로테이션 정리') + '에 표로 모았단다.')
                + table('챔피언스 기념 레이드 구성', ['등급', '보스', '메모'], rows)
                + tip('레이드 아워는 12/09 18:00~19:00',
                      '모든 체육관이 8종 중 하나로 바뀐단다. 17:50까지 체육관 앞에서 기다리면 한 시간에 '
                      '2~3번은 돌 수 있단다. 무료 레이드패스는 하루 1장, 전날 안 쓴 1장까지 합쳐 2장이 기본이란다.'))

    body += sec('ev-pass', 'GO패스 보너스 — 랭크마다 다른 보상',
                para('이벤트 기간에는 GO패스 랭크 보너스가 붙는단다. 랭크는 이벤트 미션으로 올라가니, '
                     '평소처럼 잡기만 해도 조금씩 차오른단다.')
                + table('이벤트 GO패스 보너스', ['랭크', '보너스'], [
                    ['랭크 1', '포켓몬 HOME 전송 시 에너지 충전량 7배'],
                    ['랭크 10', '포획 사탕 2배 <span class="gsub">12월 커뮤니티 데이의 사탕 2배와 중첩되지 않는다고 공지됐단다</span>'],
                    ['랭크 20', '레이드 완료 시 XP 3,000 추가'],
                    ['델럭스', '일일 무료 레이드패스 최대 2장'],
                    ['공통', '포켓몬 HOME → 챔피언스 전송 시 챔피언스 우편함 선물'],
                ])
                + para('포켓스톱 필드리서치를 완료하면 <strong>이상한사탕</strong>을 준단다. 리서치는 하루에 여러 개를 '
                       '돌릴 수 있으니, 이동하는 길에 포켓스톱을 최대한 많이 도는 게 이득이란다.'))

    body += sec('ev-plan', '무엇부터 챙길까',
                check([
                    '<strong>켈리몬 리서치</strong> — 포켓스톱에서 받은 이벤트 필드리서치를 먼저 깨서 이상한사탕을 챙긴단다.',
                    '<strong>5성은 그날 보스부터</strong> — 매일 06:00에 바뀌니, 접속하면 일정 탭에서 오늘 보스를 확인하렴.',
                    '<strong>레이드 아워 12/09</strong> — 18:00~19:00. 별의조각과 향로를 미리 챙겨 두렴.',
                    '<strong>특별 배경</strong> — 포획할 때만 붙는단다. 12/14 20:00 전에 1·3·5성 레이드를 돌아야 한단다.',
                    '<strong>GO패스 랭크 20</strong> — 레이드를 도는 날에 몰아서 올리면 XP 3,000을 여러 번 받는단다.',
                ])
                + warn('사탕 2배는 겹치지 않는다',
                       '랭크 10의 포획 사탕 2배는 12월 커뮤니티 데이의 사탕 2배와 겹쳐 4배가 되지 않는다고 공지됐단다. '
                       '커뮤니티 데이(12/12~13)에 랭크 10을 열어 두는 건 손해니, 그 전에 랭크를 올리거나 뒤로 미루렴.')
                + tip('챔피언스 5성은 따로 정리했단다',
                      '8종의 약점·포획 CP·파티 짜는 법은 ' + link('champions-5star.html', '챔피언스 기념 5성 레이드 8종 정리')
                      + '에서 표로 볼 수 있단다.'))
    body += '</div>'

    body += tools_block('이 이벤트와 함께 쓰는 도구', [
        ('/#events', '일정 탭 열기', '진행 중·곧 시작 일정을 실시간 카운트다운으로'),
        ('champions-5star.html', '5성 8종 로테이션', '보스별 약점·포획 CP·공략'),
        ('../guide/raid-catch-party.html', '레이드 파티·포획 요령', '프리미어볼 더 받고 잡는 순서'),
    ])
    body += fineprint()
    body += source_line([ev, r5])

    body += related_block('함께 보면 좋은 페이지', [
        ('champions-5star.html', 'E2', '🎯', '챔피언스 기념 5성 레이드 8종 로테이션', '라티아스부터 레지드래고까지 약점·포획 CP'),
        ('2026-12.html', '월간', '🗓', '2026년 12월 포켓몬 GO 이벤트 일정 총정리', '스포트라이트·커뮤니티 데이·연말 이벤트까지'),
        guide_card_tuple('raid-catch-party'),
    ])
    return body


def page_champions_5star(data, events):
    ev = events['champions-5star']
    ids = ['latias', 'latios', 'heatran', 'cobalion', 'terrakion', 'virizion', 'regieleki', 'regidrago']
    rows = []
    for bid in ids:
        b = boss_of(data, bid)
        if not b:
            continue
        types = ' · '.join(data.type_ko(t) for t in b['types'])
        rows.append([f'<a href="../raid/{bid}.html">{esc(b["kr"])}</a>'
                     f'<span class="gsub">{esc(types)}</span>',
                     boss_weak_txt(data, b), boss_cp(data, b)])

    body = article_head(
        'EVENT · 5성 레이드 로테이션',
        '챔피언스 기념 5성 레이드 8종 — 약점·포획 CP·시간표',
        f'{period(ev)} (KST)',
        '라티아스·라티오스·히드런·코바르온·테라키온·비리디온·레지에레키·레지드래고가 차례로 나온단다.\n'
        '매일 06:00에 로테이션이 바뀌니, 오늘 열린 보스의 약점만 확인하고 카운터를 맞추면 된단다.',
        [f'🎯 5성 8종 · 매일 06:00 교체', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body += ('<div class="gkey"><p class="gkey-title">챔피언스 5성 한눈에 보기</p><ul>'
             f'<li><strong>기간</strong> — {period(ev)} (KST)</li>'
             '<li><strong>보스</strong> — 라티아스 · 라티오스 · 히드런 · 코바르온 · 테라키온 · 비리디온 · 레지에레키 · 레지드래고</li>'
             '<li><strong>특별 배경</strong> — 1·3·5성 포획 때 특별 배경이 붙을 수 있단다 (12/14 20:00까지)</li>'
             '<li><strong>레이드 아워</strong> — 12/09(수) 18:00~19:00</li>'
             '</ul></div>')

    body += '<div class="guide-body">'
    body += sec('ev-roster', '8종 약점과 포획 CP 한 표',
                para('보스 로테이션은 매일 06:00에 바뀐단다. 어제와 오늘 열린 보스가 다를 수 있으니 접속할 때마다 '
                     '일정 탭에서 그날 보스를 확인하렴. 아래 표는 8종의 타입·약점·포획 CP를 정리한 것이란다.')
                + table('챔피언스 기념 5성 레이드 8종', ['보스', '약점', '포획 CP (Lv.20)'], rows)
                + para('표의 CP는 <strong>Lv.20 기준 최저(개체값 10/10/10)부터 100%(15/15/15)까지</strong>의 범위란다. '
                       '표에서 첫 숫자가 최저, 뒤 숫자가 100%란다. 날씨 부스트를 받으면 Lv.25로 잡혀서 '
                       'CP가 더 높게 나오니, 잡은 뒤 숫자만 보고 개체값을 판단하지 말고 도감 탭의 '
                       'CP→개체값 역산을 써 보렴.')
                + tip('포획 CP는 보스별 공략 페이지에서 더 자세히',
                      '보스 이름을 누르면 약점 배율·날씨 부스트·추천 카운터 TOP 6·최저 CP까지 한 장에 정리된 '
                      '공략 페이지로 넘어간단다.'))

    body += sec('ev-types', '타입별로 나눠 보면 파티가 쉬워진단다',
                para('8종을 약점으로 묶으면 네 갈래란다. <strong>라티아스·라티오스</strong>는 드래곤·얼음·페어리, '
                     '<strong>레지드래고</strong>는 드래곤·얼음·페어리, <strong>코바르온·테라키온·비리디온</strong>은 '
                     '격투가 공통으로 들어가고, <strong>히드런</strong>은 땅 이중 약점, <strong>레지에레키</strong>는 땅 단일 약점이란다.')
                + table('약점으로 묶은 8종', ['묶음', '보스', '찌르는 타입'], [
                    ['드래곤 3종', '라티아스 · 라티오스 · 레지드래고', '드래곤 · 얼음 · 페어리'],
                    ['정의의 검 3종', '코바르온 · 테라키온 · 비리디온', '격투 (비리디온은 비행 이중 약점)'],
                    ['불꽃·강철', '히드런', '땅 (×2.56 이중 약점) · 격투 · 물'],
                    ['전기', '레지에레키', '땅 단일 약점'],
                ])
                + para('파티는 <strong>메가 1마리 + 딜러 5마리</strong>가 기본형이란다. 드래곤 3종이 열린 날에는 '
                       '얼음·페어리 메가를, 정의의 검 3종이 열린 날에는 격투 메가를 먼저 꺼내면 전체 딜이 올라간단다.'))

    body += sec('ev-plan', '8종을 도는 순서',
                check([
                    '접속하면 <strong>오늘 보스</strong>부터 확인한단다. 06:00에 바뀌니 어제 정보로 파티를 짜면 헛걸음이란다.',
                    '<strong>레이드 아워(12/09 18:00~19:00)</strong>에는 8종이 한 시간에 몰린단다. 미리 패스를 아껴 두렴.',
                    '<strong>특별 배경</strong>은 12/14 20:00에 먼저 끝난단다. 배경을 노린다면 그 전에 돌아야 한단다.',
                    '5성은 <strong>인원이 모자라면 파티 플레이</strong>로 채우렴. 인원별 클리어 계산으로 몇 명이 필요한지 먼저 볼 수 있단다.',
                ])
                + warn('로테이션은 매일 06:00, 이벤트 종료는 따로',
                       '5성 로테이션은 12/15 22:00까지지만 챔피언스 이벤트(야생·GO패스·특별 배경)는 12/14 20:00에 끝난단다. '
                       '두 날짜가 다르니 마지막 날에 헷갈리지 않게 달력에 적어 두렴.'))
    body += '</div>'

    body += tools_block('이 로테이션과 함께 쓰는 도구', [
        ('/#raids', '레이드 카운터 열기', '인원별 클리어 계산과 TOP 6 카운터'),
        ('champions-celebration.html', '챔피언스 이벤트 전체', '야생·포켓스톱·GO패스 보너스까지'),
        ('2026-12.html', '12월 이벤트 총정리', '이번 달 레이드·스포트라이트 전체'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('champions-celebration.html', 'E1', '🎉', '포켓몬 챔피언스 기념 이벤트', '야생·레이드·GO패스 보너스 정리'),
        ('../guide/raid-catch-party.html', '11', '🎯', '레이드 파티 구성 & 보스 포획률', '프리미어볼을 더 받는 조건'),
        ('2026-12.html', '월간', '🗓', '2026년 12월 이벤트 일정 총정리', '이번 달 전체 일정'),
    ])
    return body


def page_daydream(data, events):
    ev = events['daydream-destinations']
    dec_ids = ['champions-celebration', 'minior-geminids', 'dec-community-day', 'max-monday-eevee',
               'choose-your-path-dec', 'raid-day-dec19', 'winter-holiday', 'hatch-day-dec26', 'new-years-2027']
    rows = []
    for eid in dec_ids:
        e = events.get(eid)
        if not e:
            continue
        if e['start'] and dt(e['start']).date() == dt(e['end']).date():
            when = mdw(dt(e['start']))
        else:
            when = span(e)
        rows.append([when, esc(e['title']), esc(e.get('badge') or '')])

    body = article_head(
        'EVENT · 시즌',
        '포켓몬고 시즌 25 「Daydream Destinations」 — 12월부터 3월까지 바뀐 것',
        f'{period(ev)} (KST)',
        '12월 1일 10:00에 새 시즌이 열려서 2027년 3월 1일 10:00까지 이어진단다.\n'
        '알 구성과 GO패스 마일스톤, 예고된 레이드 데이까지 시즌 단위로 바뀌니 한 번에 정리해 두렴.',
        [f'🌅 시즌 25 · 3개월', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body += ('<div class="gkey"><p class="gkey-title">시즌 25 한눈에 보기</p><ul>'
             f'<li><strong>기간</strong> — {period(ev)} (KST)</li>'
             '<li><strong>12월은 시즌 첫 달</strong> — 연말 이벤트가 시즌 안에서 이어진단다</li>'
             '<li><strong>알 구성</strong> — 2km·5km·7km·10km가 시즌에 맞게 통째로 바뀌었단다</li>'
             '<li><strong>예고된 일정</strong> — 메가눈여아·메가할비롱 레이드 데이, 거다이맥스 인텔리레온·스트린더 맥스배틀 데이</li>'
             '</ul></div>')

    body += '<div class="guide-body">'
    body += sec('ev-changes', '시즌이 바뀌면 같이 바뀌는 것',
                para('시즌은 야생·알·레이드 로테이션을 한꺼번에 갈아엎는 단위란다. 그래서 시즌 첫날에 '
                     '평소 루트가 갑자기 안 맞는 일이 생긴단다. 지금 확인된 변화는 아래 네 가지란다.')
                + table('시즌 25에서 확인된 변화', ['항목', '내용'], [
                    ['GO패스 마일스톤', '랭크 1·25·50·75 보너스가 시즌 내내 이어진단다'],
                    ['알 구성', '2km·5km·7km·10km 알 구성이 시즌에 맞게 통째로 바뀌었단다'],
                    ['레이드 데이 예고', '메가눈여아·메가할비롱 레이드 데이가 예정되어 있단다'],
                    ['맥스배틀 예고', '거다이맥스 인텔리레온·스트린더 맥스배틀 데이도 예고됐단다'],
                ])
                + warn('예고 일정은 바뀔 수 있단다',
                       '시즌 예고 가운데 확정된 레이드 데이·맥스배틀 데이는 일정 탭에 날짜까지 올라와 있단다. '
                       '나머지도 확정되면 일정 탭에 먼저 올라오니, 달력에 적어 두고 일정 탭에서 확인하렴.'))

    body += sec('ev-dec', '12월 — 시즌 첫 달에 몰린 일정',
                para('시즌 첫 달인 12월에는 연말 이벤트가 차례로 이어진단다. 시즌 전체를 외우기보다, '
                     '이번 달에 무엇이 있는지 먼저 보는 게 실속이란다.')
                + table('시즌 25 · 2026년 12월 주요 일정', ['기간', '일정', '구분'], rows)
                + para('12월 전체를 날짜별로 훑고 싶으면 ' + link('2026-12.html', '2026년 12월 이벤트 일정 총정리')
                       + '를 보렴. 스포트라이트 아워와 레이드 아워까지 날짜별로 모아 두었단다.'))

    body += sec('ev-plan', '시즌 첫 달에 해 둘 것',
                check([
                    '<strong>알 정리</strong> — 알 구성이 바뀌었으니, 부화 대기 중인 알을 먼저 비우고 새 알을 받는 게 낫단다.',
                    '<strong>GO패스 랭크 25</strong> — 시즌 마일스톤 보너스가 시즌 내내 이어진단다. 12월 패스부터 차근차근 올리렴.',
                    '<strong>연말 이벤트는 모래·XP가 몰리는 구간</strong> — 별의조각과 향로를 미리 채워 두면 좋단다.',
                    '<strong>1월 일정까지 미리 보기</strong> — 새해 이벤트와 1월 커뮤니티 데이가 시즌 안에 이어진단다.',
                ]))
    body += '</div>'

    body += tools_block('시즌과 함께 쓰는 도구', [
        ('2026-12.html', '12월 이벤트 총정리', '날짜별 일정·레이드 로테이션·연말 이벤트'),
        ('/#powerup', '육성 계산기 열기', '시즌에 키울 포켓몬의 모래·사탕 계산'),
        ('../guide/go-pass-guide.html', 'GO패스 활용법', '랭크 100까지 포인트 벌기와 마일스톤'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('2026-12.html', '월간', '🗓', '2026년 12월 이벤트 일정 총정리', '날짜별로 이번 달 일정 훑기'),
        ('go-pass-dec.html', 'E4', '🎟️', 'GO 패스 12월', '랭크 보상과 델럭스 효율'),
        guide_card_tuple('go-pass-guide'),
    ])
    return body


def page_go_pass(data, events):
    ev = events['go-pass-dec']
    mons = ev.get('featuredMons') or []
    rows = []
    for m in mons:
        rows.append([mon_cell(data, m.get('dex'), m.get('name')), esc(m.get('role', '')),
                     '이로치 O' if m.get('shiny') else '—'])

    body = article_head(
        'EVENT · GO 패스',
        '포켓몬고 GO 패스 12월 — 랭크 보상과 델럭스 효율',
        f'{period(ev)} (KST)',
        '12월 GO 패스는 2027년 1월 5일 10:00까지 이어진단다. 매일 미션을 채워 랭크를 올리면 '
        '보너스와 만남 보상이 차례로 열리니, 어디까지 올릴지 먼저 정해 두렴.',
        [f'🎟️ 랭크 보상 트랙', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body += ('<div class="gkey"><p class="gkey-title">12월 GO 패스 한눈에 보기</p><ul>'
             f'<li><strong>기간</strong> — {period(ev)} (KST)</li>'
             '<li><strong>마일스톤</strong> — 랭크 1 · 25 · 50 · 75에서 보너스가 열린단다</li>'
             '<li><strong>델럭스</strong> — 유료 업그레이드(7.99달러)로 보상이 두 배로 늘어난단다</li>'
             '<li><strong>연말 특례</strong> — 1/2~1/3에는 GO 포인트 일일 획득 한도가 없어진단다</li>'
             '</ul></div>')

    body += '<div class="guide-body">'
    body += sec('ev-ranks', '랭크별 보너스',
                para('GO패스는 한 달짜리 보상 트랙이란다. 랭크가 오를수록 보너스가 세지니까, '
                     '자주 하는 행동(잡기·부화·레이드)에 붙는 보너스를 기준으로 목표 랭크를 정하면 된단다.')
                + table('12월 GO 패스 랭크 보너스', ['랭크', '보너스'], [
                    ['랭크 1', '우정 레벨 XP 1.5배 · 레이드 우정 데미지 2배'],
                    ['랭크 25', '선물 개봉 하루 40개 · 포토디스크에서 125개'],
                    ['랭크 50', '산책향로 지속 시간 2배'],
                    ['랭크 75', '알 부화 XP와 별의모래 증가'],
                    ['연말', '1/2~1/3 · GO 포인트 일일 획득 한도 없음'],
                ])
                + para('랭크 1의 <strong>레이드 우정 데미지 2배</strong>는 친구와 함께 레이드를 돌 때 체감이 큰 보너스란다. '
                       '랭크 50의 산책향로 2배는 이동이 많은 날, 랭크 75의 부화 보너스는 알을 돌리는 날에 맞춰 쓰면 좋단다.'))

    body += sec('ev-encounter', '랭크 보상으로 만나는 포켓몬',
                para('랭크를 올리면 만남 보상도 열린단다. 이번 달에는 큐레무와 다이맥스 피카츄, 별가사리가 보상으로 걸려 있단다.')
                + table('12월 GO 패스 만남 보상', ['포켓몬', '보상', '이로치'], rows)
                + tip('큐레무는 랭크 보상으로만',
                      '큐레무는 이번 달 GO 패스 보상 만남으로 나온단다. 이로치가 열려 있으니, 랭크를 올릴 때 '
                      '어느 랭크에서 만나는지 미리 확인해 두렴.'))

    body += sec('ev-deluxe', '델럭스는 살 만한가',
                para('델럭스는 7.99달러짜리 유료 업그레이드로, 무료 보상과 델럭스 보상을 같이 받는 구조란다. '
                     '바로 위 랭크를 건너뛰는 상품(델럭스 +10랭크 9.99달러)도 따로 있단다.')
                + table('델럭스 판단 기준', ['상황', '추천'], [
                    ['매일 접속해서 미션을 채운다', '델럭스 보상을 끝까지 받을 수 있으니 효율이 좋단다'],
                    ['주말에만 몰아서 한다', '랭크가 모자라면 보상을 다 못 받으니 신중하게 판단하렴'],
                    ['패스가 거의 끝났다', '패스가 끝나면 업그레이드 자체가 안 되니 그 전에 결정하렴'],
                ])
                + warn('패스가 끝나면 업그레이드할 수 없단다',
                       '1월 5일 10:00이 지나면 12월 패스는 끝난단다. 델럭스로 받을 보상이 남아 있다면 '
                       '종료 며칠 전에 미리 올려 두렴.'))
    body += '</div>'

    body += tools_block('GO 패스와 함께 쓰는 도구', [
        ('../guide/go-pass-guide.html', 'GO패스 활용법 전체', '랭크 100까지 포인트 벌기와 보상 정리'),
        ('2026-12.html', '12월 이벤트 총정리', '패스 미션과 겹치는 연말 일정'),
        ('champions-celebration.html', '챔피언스 GO패스 보너스', '랭크 1·10·20 이벤트 보너스'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('champions-celebration.html', 'E1', '🎉', '챔피언스 기념 이벤트', '이벤트 기간 GO패스 랭크 보너스'),
        ('daydream-destinations.html', 'E3', '🌅', '시즌 25 Daydream Destinations', '시즌 마일스톤이 이어지는 구조'),
        guide_card_tuple('go-pass-guide'),
    ])
    return body


def page_community_day(data, events):
    ev = events['dec-community-day']
    mons = ev.get('featuredMons') or []
    sat = [m for m in mons if m.get('role', '').startswith('토요일')]
    sun = [m for m in mons if m.get('role', '').startswith('일요일')]

    def rows(group):
        out = []
        for m in group:
            note = m.get('role', '')
            out.append([mon_cell(data, m.get('dex'), m.get('name')),
                        '이로치 O' if m.get('shiny') else '—',
                        '드물게' if '드물게' in note else ''])
        return out

    body = article_head(
        'EVENT · 커뮤니티 데이',
        '12월 커뮤니티 데이 2026 — 토·일 이틀 등장 목록과 보너스',
        f'{period(ev)} (KST)',
        '12/12 토요일과 12/13 일요일, 이틀 모두 14:00~17:00에 커뮤니티 데이가 열린단다.\n'
        '토요일과 일요일 등장 목록이 다르니, 이틀 모두 계획을 세워 두렴.',
        ['🎉 이틀 · 14:00~17:00', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    # 바로가기 칩은 제목·배지 바로 아래(요약 박스 위)에 둔다 — 모바일 첫 화면에서도 보이게.
    # 허브는 shell 이 </header> 뒤에 공유 단추를 넣으므로, 칩은 그 전에 header 안에서 닫는다.
    body = body.replace('</header>', quick_nav([
        ('/#powerup', '⚡', '1시간 파밍 계산기'),
        ('../guide/box-search-filters.html', '🔍', '박스 정리 검색식'),
        ('/#pokedex', '📘', '포켓몬 도감'),
        ('/events/', '🗓', '이벤트 전체 일정'),
    ]) + '</header>', 1)
    body += ('<div class="gkey"><p class="gkey-title">12월 커뮤니티 데이 한눈에 보기</p><ul>'
             f'<li><strong>기간</strong> — {period(ev)} (KST)</li>'
             '<li><strong>토요일</strong> — 식스테일·알로라 식스테일·흥나숭·염버니·맛보돈·어리짱, 드물게 팽도리</li>'
             '<li><strong>일요일</strong> — 조로아·자망칼·울머기·훔처우·드니차, 드물게 딥상어동·모노두</li>'
             '<li><strong>진화 창</strong> — 12/12 09:00 ~ 12/13 21:00 (전용 기술)</li>'
             '<li><strong>보너스</strong> — 잡기 XP·별의모래 2배, 특별 교환 2회(모래 50% 할인)</li>'
             '</ul></div>')

    body += '<div class="guide-body">'
    body += sec('ev-time', '기간과 시간',
                para('커뮤니티 데이는 <strong>이틀 모두 같은 시간</strong>이란다. 14:00~17:00 안에만 나오니, '
                     '토요일과 일요일 중 하루만 나가도 보상은 챙길 수 있단다. 다만 등장 목록이 달라서 '
                     '원하는 포켓몬이 있는 날을 골라야 한단다.')
                + table('12월 커뮤니티 데이 시간표', ['날짜', '시간 (KST)', '등장'], [
                    ['12/12(토)', '14:00 ~ 17:00', '식스테일 · 알로라 식스테일 · 흥나숭 · 염버니 · 맛보돈 · 어리짱 (+팽도리)'],
                    ['12/13(일)', '14:00 ~ 17:00', '조로아 · 자망칼 · 울머기 · 훔처우 · 드니차 (+딥상어동 · 모노두)'],
                    ['12/12 09:00 ~ 12/13 21:00', '진화 창', '전용 기술을 배우는 진화 구간이란다'],
                ]))

    body += sec('ev-sat', '토요일 — 12/12 등장 목록',
                para('토요일은 관동·가라르·신오·팔데아가 섞여 나온단다. 식스테일은 관동과 알로라 폼이 둘 다 나오니, '
                     '색이 다른 개체를 노린다면 폼을 구분해서 확인하렴.')
                + table('12월 커뮤니티 데이 토요일 등장', ['포켓몬', '이로치', '비고'], rows(sat)))

    body += sec('ev-sun', '일요일 — 12/13 등장 목록',
                para('일요일은 자망칼·드니차·울머기처럼 진화계가 좋은 종이 몰려온단다. 모노두와 딥상어동은 드물게 나오니, '
                     '보이면 우선해서 잡으렴.')
                + table('12월 커뮤니티 데이 일요일 등장', ['포켓몬', '이로치', '비고'], rows(sun)))

    body += sec('ev-bonus', '보너스 — 이틀 동안 붙는 것',
                table('12월 커뮤니티 데이 보너스', ['항목', '내용'], [
                    ['잡기 XP', '2배'],
                    ['잡기 별의모래', '2배'],
                    ['잡기 사탕', '2배 · 31레벨 이상은 사탕XL 확률 2배'],
                    ['알', '부화 거리 1/2'],
                    ['향로 · 미끼', '향로 3시간 · 미끼 1시간'],
                    ['교환', '특별 교환 하루 2회 · 교환 별의모래 50% 할인'],
                ])
                + tip('별의조각을 겹치면 모래가 세 배',
                      '잡기 모래 2배에 별의조각(+50%)까지 겹치면 한 마리에 300이 된단다. 별의조각은 30분짜리라 '
                      '14:00 직전에 켜고 30분마다 새로 켜면 세 시간을 다 덮을 수 있단다.'))

    body += sec('ev-evolve', '진화 창 — 전용 기술 세 종',
                para('12/12 09:00부터 12/13 21:00까지만 전용 기술을 배우며 진화할 수 있단다. '
                     '커뮤니티 데이 본 시간보다 진화 창이 더 길게 열리니, 잡은 개체를 바로 진화시켜 두렴.')
                + table('전용 기술 진화', ['최종 진화', '메모'], [
                    ['대도각참', '자망칼에서 진화 · 진화 조건이 이 기간에 풀린단다'],
                    ['드닐레이브', '드니차에서 진화 · 전용 기술 습득'],
                    ['인텔리레온', '울머기에서 진화 · 전용 기술 습득'],
                ])
                + warn('진화 창을 놓치면 기술을 다시 못 배운단다',
                       '전용 기술은 이 진화 창에만 붙는단다. 나중에 일반 기술머신으로는 안 되니, '
                       '13일 21:00 전에 진화시켜 두렴.'))

    body += sec('ev-plan', '커뮤니티 데이 준비',
                check([
                    '<strong>향로·미끼</strong> — 향로가 3시간이라 한 번만 켜도 이벤트가 끝까지 덮인단다.',
                    '<strong>알 비우기</strong> — 부화 거리가 1/2이니, 빈 알 슬롯을 만들어 두면 이득이란다.',
                    '<strong>별의조각</strong> — 14:00 직전에 켜고 30분마다 새로 켜렴.',
                    '<strong>특별 교환 2회</strong> — 모래 50% 할인은 이 기간에만 붙는단다. 교환할 상대와 미리 정해 두렴.',
                    '<strong>0~2성 정리</strong> — 잡은 개체는 박스가 금방 차니, 검색식으로 낮은 개체부터 정리하렴.',
                ])
                + para('세 시간 동안 얼마나 모을지 미리 계산하고 싶으면 육성 탭의 '
                       '<strong>1시간 파밍 계산기</strong>를 쓰렴. 잡기 속도와 별의모래 2배를 넣으면 예상 모래가 나온단다.'))
    body += '</div>'

    body += tools_block('커뮤니티 데이와 함께 쓰는 도구', [
        ('/#powerup', '1시간 파밍 계산기', '모래·사탕·XL이 얼마나 쌓일까'),
        ('../guide/box-search-filters.html', '커뮤니티 데이 후 10분 박스 정리 검색식',
         '오늘 잡은 0~1성만 골라 내는 조합 빌더'),
        ('../guide/eggs-adventure-sync.html', '알 슬롯·부화 거리 관리',
         '부화 거리 1/2 이벤트 전에 칸 비우기'),
        ('../guide/stardust-candy-farming.html', '별의모래·사탕 파밍', '이벤트별로 몰아 모으는 루트'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('2026-12.html', '월간', '🗓', '2026년 12월 이벤트 일정 총정리', '이번 달 나머지 일정과 겹치는 날'),
        ('starly-spotlight.html', 'E7', '✨', '찌르꼬 스포트라이트 아워', '커뮤니티 데이 전에 모래 채우기'),
        guide_card_tuple('stardust-candy-farming'),
    ])
    return body


def page_minior(data, events):
    ev = events['minior-geminids']
    body = article_head(
        'EVENT · 유성우',
        '메테노 유성우 쌍둥이자리 — 별의모래 1,000 벌기',
        f'{period(ev)} (KST)',
        '메테노가 야생에 나오는 유성우 이벤트란다. 한 마리마다 별의모래 1,000을 주니, '
        '모래가 모자랄 때 가장 달콤한 일정이란다.',
        ['🌠 잡으면 모래 1,000', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body += ('<div class="gkey"><p class="gkey-title">메테노 유성우 한눈에 보기</p><ul>'
             f'<li><strong>기간</strong> — {period(ev)} (KST)</li>'
             '<li><strong>황금 시간</strong> — 매일 17:00~21:00에 만날 확률이 가장 높단다</li>'
             '<li><strong>보상</strong> — 잡으면 별의모래 1,000</li>'
             '<li><strong>폼</strong> — 야생에서는 메테오 폼으로 나오고, 코어 색 두 가지가 이번에 새로 열렸단다</li>'
             '</ul></div>')

    body += '<div class="guide-body">'
    body += sec('ev-when', '언제 나오나',
                para('유성우 이벤트는 <strong>6일간</strong> 열린단다. 하루 종일 나오지만, 17:00~21:00에 '
                     '만날 확률이 가장 높다고 공지됐단다. 퇴근·하교 시간대와 겹치니, 그 시간에 산책을 잡으면 된단다.')
                + table('메테노 유성우 시간대', ['구분', '시간 (KST)', '메모'], [
                    ['이벤트 기간', '12/11 17:00 ~ 12/16 23:59', '야생에서 메테노 등장'],
                    ['집중 시간', '매일 17:00 ~ 21:00', '만날 확률이 가장 높단다'],
                    ['보상', '포획 1마리당', '별의모래 1,000'],
                ]))

    body += sec('ev-dust', '모래 1,000이 얼마나 큰가',
                para('레이드를 한 번 깨면 별의모래 1,000을 받는단다. 메테노는 그 한 번을 <strong>한 마리로</strong> '
                     '채우는 셈이란다. 30분에 몇 마리만 잡아도 레이드 몇 판을 돈 것과 같단다.')
                + table('메테노 포획 수에 따른 별의모래', ['잡은 수', '기본', '별의조각까지 (+50%)'], [
                    ['10마리', '10,000', '15,000'],
                    ['30마리', '30,000', '45,000'],
                    ['50마리', '50,000', '75,000'],
                ])
                + tip('별의조각은 30분짜리',
                      '별의모래를 50% 더 주는 아이템인데, 한 번 켜면 30분만 간단다. 여러 개를 이어 붙일 수 있으니 '
                      '17:00에 켜고 30분마다 새로 켜면 네 시간을 다 덮을 수 있단다.'))

    body += sec('ev-route', '모래 파밍 루트',
                check([
                    '<strong>17:00에 시작</strong> — 집중 시간대에 맞춰 별의조각을 먼저 켜렴.',
                    '<strong>향로를 같이 켜기</strong> — 이동하면서 잡으면 향로 몫이 더 붙는단다.',
                    '<strong>포켓스톱이 많은 길</strong> — 볼을 보충하면서 도는 게 오래 간단다.',
                    '<strong>잡은 개체는 바로 정리</strong> — 6일 동안 잡으면 박스가 금방 차니 0~2성 검색식으로 비우렴.',
                    '<strong>코어 색 확인</strong> — 이번 유성우에 새 코어 색 두 가지가 열렸으니, 잡은 메테노의 코어를 하나씩 확인해 보렴.',
                ]))

    body += sec('ev-tip', '메테노를 잡을 때',
                para('메테노는 야생에서 메테오 폼으로 나온단다. 별의모래 1,000은 <strong>잡았을 때</strong> 들어오니, '
                     '도망가면 보상도 없단다. 파인열매를 먹여 잡으면 사탕까지 같이 챙길 수 있단다.')
                + warn('이벤트는 16일 23:59에 끝난단다',
                       '마지막 날에는 17:00~21:00 집중 시간을 놓치지 않게 미리 알람을 맞춰 두렴. '
                       '이벤트가 끝나면 메테노는 야생에서 빠진단다.'))
    body += '</div>'

    body += tools_block('모래 파밍과 함께 쓰는 도구', [
        ('/#powerup', '육성 계산기 열기', '모은 모래로 얼마나 강화할 수 있을까'),
        ('/#powerup', '1시간 파밍 계산기', '한 시간에 모을 모래 계산'),
        ('../guide/stardust-candy-farming.html', '별의모래 파밍 총정리', '이벤트별로 몰아 모으는 루트'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('starly-spotlight.html', 'E7', '✨', '찌르꼬 스포트라이트 아워', '모래 2배 스포트라이트'),
        ('2026-12.html', '월간', '🗓', '2026년 12월 이벤트 일정 총정리', '이번 달 모래 이벤트 전체'),
        guide_card_tuple('stardust-candy-farming'),
    ])
    return body


def page_starly(data, events):
    ev = events['starly-spotlight']
    spots = [events.get(i) for i in ('starly-spotlight', 'bergmite-spotlight', 'delibird-spotlight',
                                     'plusle-minun-spotlight')]
    spots = [s for s in spots if s]
    rows = []
    for s in spots:
        bonus = (s.get('bonuses') or [s.get('title', '')])[0]
        names = ' · '.join(m.get('name', '') for m in (s.get('featuredMons') or [])) or s['title']
        rows.append([f'{mdw(dt(s["start"]))} 18:00~19:00', esc(names), esc(bonus)])

    body = article_head(
        'EVENT · 스포트라이트 아워',
        '찌르꼬 스포트라이트 아워 — 포획 별의모래 2배 (12/10)',
        f'{period(ev)} (KST)',
        '18:00~19:00 한 시간 동안 찌르꼬가 쏟아지고, 잡을 때마다 별의모래가 2배로 들어온단다.\n'
        '모래가 모자랄 때 가장 이득인 한 시간이란다.',
        ['✨ 별의모래 2배', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body += ('<div class="gkey"><p class="gkey-title">찌르꼬 스포트라이트 한눈에 보기</p><ul>'
             f'<li><strong>시간</strong> — {period(ev)} (KST)</li>'
             '<li><strong>등장</strong> — 찌르꼬 대량 발생 (이로치 열려 있음)</li>'
             '<li><strong>보너스</strong> — 잡기 별의모래 2배</li>'
             '<li><strong>준비물</strong> — 별의조각 · 향로 · 파인열매</li>'
             '</ul></div>')

    body += '<div class="guide-body">'
    body += sec('ev-plan-hour', '한 시간을 어떻게 쓰나',
                para('스포트라이트 아워는 <strong>딱 한 시간</strong>이란다. 시작 전에 준비를 끝내 두고, '
                     '18:00에 바로 잡기 시작하는 게 핵심이란다.')
                + check([
                    '<strong>17:50 — 별의조각</strong> — 30분짜리라 18:20쯤 한 번 더 켜야 한 시간이 덮인단다.',
                    '<strong>17:55 — 향로</strong> — 이동하면서 잡으면 향로 몫이 더 붙는단다.',
                    '<strong>18:00 — 파인열매</strong> — 사탕도 같이 모으려면 잡기 전에 먹이렴.',
                    '<strong>19:00 — 정리</strong> — 잡은 찌르꼬를 0~2성 검색식으로 걸러 박스를 비우렴.',
                ]))

    body += sec('ev-dust', '모래 2배 + 별의조각이면 3배',
                para('평소 한 마리에 100이던 별의모래가 이 시간에는 200이 된단다. 여기에 별의조각(+50%)까지 겹치면 '
                     '<strong>한 마리 300</strong>이 된단다. 한 시간 동안 잡은 수만큼 그대로 쌓이니, '
                     '모래가 급할 때는 이 한 시간이 반나절보다 나을 수 있단다.')
                + table('찌르꼬 포획 수에 따른 별의모래 (한 마리 300 기준)', ['잡은 수', '별의모래'], [
                    ['50마리', '15,000'],
                    ['100마리', '30,000'],
                    ['150마리', '45,000'],
                ])
                + tip('정확히 계산하고 싶으면',
                      '육성 탭의 <strong>1시간 파밍 계산기</strong>에 잡기 속도와 별의모래 2배를 넣으면 예상 모래가 나온단다.'))

    body += sec('ev-month', '12월 스포트라이트 아워 전체',
                para('12월 스포트라이트는 매주 목요일 18:00~19:00에 열린단다. 주마다 보너스가 다르니, '
                     '내가 필요한 보너스가 붙는 주를 골라 집중하면 된단다.')
                + table('2026년 12월 스포트라이트 아워', ['날짜 · 시간', '포켓몬', '보너스'], rows)
                + para('스포트라이트 아워는 짧고 자주 있으니, 일정 탭에서 카운트다운을 걸어 두면 놓치지 않을 수 있단다.'))

    body += sec('ev-search', '잡은 뒤 정리',
                para('찌르꼬는 흔한 종이라 금방 박스가 찬단다. 허브 도감 탭의 한글 검색식으로 <strong>찌르꼬 0~2성</strong>을 '
                     '한 번에 골라내면 정리가 빠르단다. 사탕이 필요하면 3성 이상만 남기고 정리하렴.')
                + warn('스포트라이트는 1시간이란다',
                       '시작 시간을 놓치면 다음 주까지 기다려야 한단다. 알람을 17:50에 맞춰 두렴.'))
    body += '</div>'

    body += tools_block('스포트라이트와 함께 쓰는 도구', [
        ('/#pokedex', '한글 검색식 만들기', '찌르꼬 0~2성 정리 검색식'),
        ('/#powerup', '1시간 파밍 계산기', '한 시간 모래 계산'),
        ('2026-12.html', '12월 이벤트 총정리', '나머지 스포트라이트·레이드 아워'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('minior-geminids.html', 'E6', '🌠', '메테노 유성우 쌍둥이자리', '한 마리에 모래 1,000'),
        ('dec-community-day.html', 'E5', '🎉', '12월 커뮤니티 데이', '이틀 뒤 모래 2배 이벤트'),
        guide_card_tuple('stardust-candy-farming'),
    ])
    return body


def page_raid_day(data, events):
    ev = events['raid-day-dec19']
    mons = ev.get('featuredMons') or []
    rows = []
    for m in mons:
        rows.append([mon_cell(data, m.get('dex'), m.get('name')), esc(m.get('role', '')),
                     '이로치 없음' if m.get('shiny') is False else '—'])

    body = article_head(
        'EVENT · 스페셜 레이드 데이',
        '아머드 뮤츠·복제 포켓몬 스페셜 레이드 데이 (12/19)',
        f'{period(ev)} (KST)',
        '12/19 하루 동안 복제 포켓몬이 1·3성 레이드에 나오고, 14:00~17:00에는 아머드 뮤츠가 5성 레이드로 돌아온단다.\n'
        '무료 레이드패스를 최대 6장까지 받을 수 있는 날이란다.',
        ['🎯 아머드 뮤츠 · 복제 4종', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body += ('<div class="gkey"><p class="gkey-title">12/19 레이드 데이 한눈에 보기</p><ul>'
             f'<li><strong>날짜</strong> — 12/19(토) 하루 (KST)</li>'
             '<li><strong>아머드 뮤츠</strong> — 14:00~17:00 · 5성 레이드 · 전용기 사이코브레이크</li>'
             '<li><strong>복제 포켓몬</strong> — 06:00~21:00 · 1성(피카츄)과 3성(이상해꽃·리자몽·거북왕)</li>'
             '<li><strong>무료 레이드패스</strong> — 체육관 포토디스크로 최대 6장</li>'
             '<li><strong>이로치</strong> — 이번 이벤트에서는 나오지 않은단다</li>'
             '</ul></div>')

    body += '<div class="guide-body">'
    body += sec('ev-timeline', '하루 시간표',
                para('하루 종일 레이드가 이어지지만, 시간대마다 나오는 보스가 다르단다. 오전에는 복제 포켓몬을 돌고, '
                     '14:00부터 아머드 뮤츠에 집중하는 순서가 무난하단다.')
                + table('12/19 스페셜 레이드 데이 시간표', ['시간 (KST)', '무엇이 열리나'], [
                    ['00:00 ~ 23:59', '무료 레이드패스 최대 6장 (유료 티켓을 쓰면 14장까지)'],
                    ['06:00 ~ 21:00', '복제 피카츄(1성) · 복제 이상해꽃·리자몽·거북왕(3성)'],
                    ['14:00 ~ 17:00', '아머드 뮤츠 5성 레이드'],
                    ['12/18 19:00 ~ 12/20 18:59', '리모트 레이드 1일 상한 20회'],
                ]))

    body += sec('ev-mewtwo', '아머드 뮤츠 — 에스퍼 단일, 고스트·악·벌레가 약점',
                para('아머드 뮤츠는 <strong>에스퍼 단일</strong> 타입이란다. 고스트·악·벌레로 두들기면 되고, '
                     '잡으면 전용기 <strong>사이코브레이크</strong>를 배운 상태로 나온단다.')
                + table('아머드 뮤츠 공략 요약', ['항목', '내용'], [
                    ['타입', '에스퍼 단일'],
                    ['약점', '고스트 · 악 · 벌레'],
                    ['전용기', '사이코브레이크 (잡은 개체가 습득)'],
                    ['등장 시간', '14:00 ~ 17:00 (3시간)'],
                ])
                + tip('카운터는 사이트에서 맞추렴',
                      '고스트·악 딜러는 티어 탭의 <strong>타입별 TOP 5</strong>에서 졸업 기술과 함께 볼 수 있단다. '
                      '인원이 걱정되면 레이드 탭의 인원별 클리어 계산으로 몇 명이 필요한지 먼저 확인하렴.'))

    body += sec('ev-clones', '복제 포켓몬 목록',
                para('복제 포켓몬은 06:00~21:00에 1성과 3성 레이드로 나온단다. 복제 피카츄는 1성이라 혼자서도 '
                     '빠르게 돌 수 있고, 3성 세 종은 딜러만 맞추면 2인도 가능하단다.')
                + table('12/19 레이드 보스와 등급', ['포켓몬', '등급 · 시간', '이로치'], rows))

    body += sec('ev-pass', '레이드패스 계산',
                para('이 날은 체육관 포토디스크를 돌려 <strong>무료 레이드패스를 최대 6장</strong>까지 받을 수 있단다. '
                     '유료 티켓까지 쓰면 14장이란다. 3시간 동안 아머드 뮤츠만 돌아도 6장이면 충분한 양이란다.')
                + check([
                    '00:00~23:59 사이에 체육관 포토디스크를 돌려 무료 패스를 채우렴.',
                    '리모트로 돌 계획이면 <strong>12/18 19:00 ~ 12/20 18:59</strong> 상한이 20회로 늘어난단다.',
                    '아머드 뮤츠는 14:00~17:00에만 나오니, 그 전에 복제 포켓몬으로 패스를 아껴 쓰지 않게 하렴.',
                    '이로치는 이번에 나오지 않으니, 색이 다른 개체를 기대하고 티켓을 쓰지는 말렴.',
                ]))
    body += '</div>'

    body += tools_block('레이드 데이와 함께 쓰는 도구', [
        ('/#raids', '레이드 카운터 열기', '보스별 약점·TOP 6·인원 계산'),
        ('/#raids', '레이드 카드 이미지 저장', '단톡방에 올릴 요약 카드 만들기'),
        ('../guide/raid-catch-party.html', '레이드 파티·포획 요령', '프리미어볼 더 받는 순서'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('2026-12.html', '월간', '🗓', '2026년 12월 이벤트 일정 총정리', '12월 레이드 데이·레이드 아워 전체'),
        ('winter-holiday.html', 'E9', '🎁', '윈터 홀리데이 2026', '12/22부터 이어지는 연말 이벤트'),
        guide_card_tuple('raid-catch-party'),
    ])
    return body


def page_winter(data, events):
    ev = events['winter-holiday']
    mons = ev.get('featuredMons') or []
    rows = []
    for m in mons:
        rows.append([mon_cell(data, m.get('dex'), m.get('name')), esc(m.get('role', '')),
                     '이로치 O' if m.get('shiny') else '—'])
    near = []
    for eid in ('lugia', 'mega-glalie', 'lugia-raid-hour', 'gbl-dec-w4', 'delibird-spotlight', 'hatch-day-dec26', 'new-years-2027'):
        e = events.get(eid)
        if e:
            near.append([f'{mdw(dt(e["start"]))}', esc(e['title']), esc(e.get('badge') or '')])

    body = article_head(
        'EVENT · 메인 이벤트',
        '윈터 홀리데이 2026 — 겨울 의상 신규 포켓몬과 보너스',
        f'{period(ev)} (KST)',
        '겨울 의상을 입은 덩쿠리·덩쿠림보·팔데아 우파·토오가 처음 등장하고, 탄동 이로치도 처음 풀린단다.\n'
        '메가얼음귀신 슈퍼 맥스 메가 레벨과 전용기까지 함께 열린단다.',
        ['🎁 신규 의상 4종 · 이로치 1종', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body += ('<div class="gkey"><p class="gkey-title">윈터 홀리데이 한눈에 보기</p><ul>'
             f'<li><strong>기간</strong> — {period(ev)} (KST)</li>'
             '<li><strong>첫 등장</strong> — 겨울 의상 덩쿠리·덩쿠림보·팔데아 우파·토오</li>'
             '<li><strong>이로치 첫 공개</strong> — 탄동 (1성 레이드)</li>'
             '<li><strong>맥스</strong> — 메가얼음귀신 슈퍼 맥스 메가 레벨 · 전용기 냉동빔+</li>'
             '<li><strong>GO패스</strong> — 랭크 1 알 부화 1/2, 랭크 20 레이드 XP 1.5배</li>'
             '</ul></div>')

    body += '<div class="guide-body">'
    body += sec('ev-new', '처음 등장하는 겨울 의상 포켓몬',
                para('연말 이벤트의 핵심은 <strong>겨울 의상</strong>이란다. 덩쿠리 계열과 팔데아 우파, 토오가 '
                     '새 옷을 입고 나오니, 이로치까지 노린다면 이번 주가 기회란다.')
                + table('윈터 홀리데이 신규·주요 등장', ['포켓몬', '등장', '이로치'], rows)
                + para('겨울 의상 덩쿠림보와 토오는 3성 레이드 보스로 나온단다. 약점과 추천 카운터 TOP 6는 '
                       '<a href="../raid/winter-tangrowth.html">겨울 의상 덩쿠림보 공략</a>·'
                       '<a href="../raid/winter-clodsire.html">겨울 의상 토오 공략</a>에서 '
                       '한 장으로 정리했으니, 레이드 방을 열기 전에 보고 가렴.')
                + tip('탄동 이로치는 이번이 처음',
                      '탄동은 1성 레이드에서 나오고 이로치가 이번에 처음 풀렸단다. 1성이라 혼자서도 빠르게 돌 수 있으니, '
                      '레이드를 도는 김에 한 번씩 확인해 보렴.'))

    body += sec('ev-bonus', '보너스 — GO패스와 맥스',
                table('윈터 홀리데이 보너스', ['항목', '내용'], [
                    ['GO패스 랭크 1', '알 부화 거리 1/2'],
                    ['GO패스 랭크 20', '레이드 XP 1.5배'],
                    ['메가얼음귀신', '슈퍼 맥스 메가 레벨 · 전용기 냉동빔+ 첫 개방'],
                    ['12/26 ~ 12/28', 'GO 포인트 일일 획득 한도 없음'],
                ])
                + para('메가얼음귀신은 이번에 <strong>슈퍼 맥스 메가 레벨</strong>과 전용기 <strong>냉동빔+</strong>가 함께 열린단다. '
                       '얼음 메가 에너지를 모아 두면 이후 얼음 딜러 파티에 오래 쓸 수 있단다.'))

    body += sec('ev-week', '같은 주에 겹치는 일정',
                para('윈터 홀리데이 기간(12/22~28)과 앞뒤로 맞물리는 일정이란다. 아래 표를 보고 '
                     '한 번에 동선을 짜 두면 좋단다.')
                + table('윈터 홀리데이 전후 일정', ['날짜', '일정', '구분'], near)
                + para('이 기간에는 배틀리그도 <strong>마스터리그 메가 에디션 + 홀리데이컵</strong>(12/23 06:00 ~ 12/30 06:00)이 '
                       '이어져서, 레이드 사이에 배틀리그를 돌 계획이면 '
                       '<a href="/#tier">배틀리그 티어 · IV</a>에서 상위 개체와 약점을 같이 확인하렴.'))

    body += sec('ev-plan', '연말에 챙길 것',
                check([
                    '<strong>겨울 의상 4종 이로치</strong> — 덩쿠리·덩쿠림보·팔데아 우파·토오를 이번 주에 한 번씩 확인하렴.',
                    '<strong>탄동 이로치 첫 공개</strong> — 1성 레이드라 패스 부담이 적단다.',
                    '<strong>알 부화 1/2</strong> — GO패스 랭크 1이 열리면 알을 몰아 돌리렴.',
                    '<strong>12/26~28 GO 포인트 한도 없음</strong> — 랑딸랑 해치 데이(12/26)와 묶어 몰아 채우렴.',
                    '<strong>메가얼음귀신 에너지</strong> — 슈퍼 맥스 메가 레벨까지 올려 두면 오래 쓴단다.',
                ]))
    body += '</div>'

    body += tools_block('연말 이벤트와 함께 쓰는 도구', [
        ('../raid/winter-tangrowth.html', '겨울 의상 덩쿠림보 카운터', '3성 레이드 약점·포획 CP·추천 카운터 TOP 6'),
        ('../raid/winter-clodsire.html', '겨울 의상 토오 카운터', '3성 레이드 약점·포획 CP·추천 카운터 TOP 6'),
        ('../raid/mega-glalie.html', '메가얼음귀신 공략', '약점·포획 CP·추천 카운터'),
        ('../raid/lugia.html', '루기아 공략', '같은 주 5성 레이드'),
        ('../raid/', '레이드 보스 전체 카운터', f'지금·곧 시작 보스 {len(data.bosses)}종 한눈에'),
        ('/#tier', '배틀리그 티어 · IV', '마스터리그·홀리데이컵 대비'),
        ('2026-12.html', '12월 이벤트 총정리', '연말 일정 전체'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('raid-day-dec19.html', 'E8', '🎯', '아머드 뮤츠 스페셜 레이드 데이', '12/19 하루짜리 레이드 데이'),
        ('2026-12.html', '월간', '🗓', '2026년 12월 이벤트 일정 총정리', '연말까지 한 번에 보기'),
        guide_card_tuple('max-battle-guide'),
    ])
    return body


# ────────────────────────────── 2027년 1월 이벤트 상세 페이지 ──────────────────────────────

def _near_rows(events, ids):
    rows = []
    for eid in ids:
        e = events.get(eid)
        if not e:
            continue
        s, en = dt(e['start']), dt(e['end'])
        when = mdw(s) if s is not None and s.date() == en.date() else span(e)
        rows.append([when, esc(e['title']), esc(e.get('badge') or '')])
    return rows


def page_new_years(data, events):
    ev = events['new-years-2027']
    mons = ev.get('featuredMons') or []
    rows = [[mon_cell(data, m.get('dex'), m.get('name')), esc(m.get('role', '')),
             '이로치 O' if m.get('shiny') else '—'] for m in mons]
    near = _near_rows(events, ('trio-therian', 'mega-falinks', 'trio-raid-hour', 'plusle-minun-spotlight',
                               'jan-cd-classic-2027', 'max-monday-roggenrola', 'go-pass-jan',
                               'winter-marathon-2027'))

    body = article_head(
        'EVENT · 메인 이벤트',
        '새해 2027 — 3갈래 리서치·2km 알·확정 반짝 55회',
        f'{period(ev)} (KST)',
        '12/29 10:00부터 1/4 20:00까지 새해 이벤트가 이어진단다.\n'
        '커브볼·포켓스톱·열매 중 하나를 고르는 3갈래 타임드 리서치와 1성 레이드, 2km 알 18종, '
        '확정 반짝임 교환 55회가 핵심이구나.',
        ['🎆 3갈래 리서치', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body = body.replace('</header>', (
        '<figure class="ev-logo"><img src="../assets/events/new-years-2027-logo.png" '
        'width="512" height="327" alt="Pokémon GO 공식 로고" decoding="async"></figure>'
    ) + quick_nav([
        ('#ev-path', '🧭', '3갈래 리서치'),
        ('#ev-mons', '🎁', '1성 레이드·2km 알'),
        ('#ev-lucky', '🍀', '확정 반짝 55회'),
        ('/#events', '📅', '일정 탭'),
    ]) + '</header>', 1)
    body += keybox('새해 2027 한눈에 보기', [
        f'<strong>기간</strong> — {period(ev)} (KST)',
        '<strong>3갈래 타임드 리서치</strong> — 커브볼(캐이시·가라르 마임맨) · 포켓스톱(에이팜·가디안) · 열매(맘모꾸리·누리공)',
        '<strong>이로치 확률 업</strong> — 캐이시 · 에이팜 · 누리공 (필드·타임드 리서치)',
        '<strong>1성 레이드</strong> — 파티 모자 피카츄 · 리본 푸린 · 새해 복장 부우부',
        '<strong>2km 알</strong> — 피츄·리오르·일레즌 등 베이비 18종',
        '<strong>확정 반짝임 교환</strong> — 45회 → 55회 (12/30 03:00 KST부터 · 2021년 이하)',
    ])

    body += '<div class="guide-body">'
    body += sec('ev-path', '3갈래 타임드 리서치 — 하나만 고른단다',
                para('새해 이벤트의 핵심은 <strong>세 갈래 중 하나를 고르는 타임드 리서치</strong>란다. '
                     '고른 갈래에 따라 과제와 만나는 포켓몬이 달라지니, 이로치를 노리는 개체가 있는 갈래를 고르렴.')
                + table('새해 2027 타임드 리서치 3갈래', ['갈래', '만나는 포켓몬', '이로치 확률 업'], [
                    ['커브볼 던지기', '캐이시 · 가라르 마임맨', '캐이시'],
                    ['포켓스톱 돌리기', '에이팜 · 가디안', '에이팜'],
                    ['열매로 포획', '맘모꾸리 · 누리공', '누리공'],
                ])
                + tip('보상도 갈래와 상관없이 챙기렴',
                      '어느 갈래든 XP·별의모래·이상한사탕·이상한사탕XL이 함께 들어온단다. '
                      '과제를 깨고 보상까지 <strong>1/4 20:00</strong> 전에 다 받아야 하니, 깨는 대로 바로바로 받으렴.')
                + para('필드 리서치를 돌면 <strong>별의모래 2,027</strong>이나 캐이시·에이팜·누리공 조우가 나온단다. '
                       '타임드 리서치에서 한 갈래를 골라도, 필드 리서치로 나머지 이로치를 함께 노릴 수 있구나.'))

    body += sec('ev-mons', '1성 레이드와 2km 알',
                table('새해 2027 등장 포켓몬', ['포켓몬', '등장', '이로치'], rows)
                + para('2km 알에서는 피츄·삐·푸푸린·토게피·배루키·뽀뽀라·에레키드·마그비·루리리·마자·꼬몽울·랑딸랑·'
                       '꼬지지·핑복·먹고자·리오르·타만타·일레즌 18종이 나온단다. '
                       '1성 레이드에는 파티 모자 피카츄·리본 푸린·새해 복장 부우부가 나오니, 레이드 패스로 한 마리씩 노려 보렴.')
                + para('이벤트 기간에는 하늘에 <strong>불꽃놀이 장식</strong>이 걸리고, 상점에서 '
                       '<strong>새해 2027 정장 상의·재킷 상의</strong>를 무료로 받을 수 있단다.'))

    body += sec('ev-lucky', '확정 반짝임 교환 — 45회에서 55회로',
                para('태평양 표준시 12/29 10:00, 한국 시간으로는 <strong>12/30 03:00</strong>부터 확정 반짝임 교환 상한이 '
                     '<strong>45회에서 55회</strong>로 올라간단다. 2021년 이하(2021년 12월 31일 이전)에 잡아 둔 포켓몬을 교환하면 '
                     '확정 반짝이가 되니, 묵혀 둔 개체를 이때 정리하렴.')
                + table('확정 반짝임 교환 조건', ['항목', '내용'], [
                    ['적용 시각', '12/30 03:00 (KST)'],
                    ['상한', '45회 → 55회'],
                    ['대상', '2021년 이하에 잡아 보관 중인 포켓몬'],
                    ['교환 비용', '친구 단계와 도감 등록 여부에 따라 별의모래가 달라진단다'],
                ])
                + tip('교환 별의모래는 미리 계산하렴',
                      '교환할 상대와 친구 단계가 낮으면 별의모래가 훨씬 많이 든단다. '
                      '<a href="/trade-cost.html">교환 별의모래 계산기</a>로 미리 확인하고, '
                      '오래된 개체를 반짝이로 교환한 뒤에 강화하면 모래를 아낄 수 있구나.'))

    body += sec('ev-week', '새해 2027과 겹치는 일정',
                para('새해 이벤트 기간(12/29~1/4)과 앞뒤로 맞물리는 일정이란다. 아래 표를 보고 한 번에 동선을 짜 두면 좋단다.')
                + table('새해 2027 전후 일정', ['날짜', '일정', '구분'], near))

    body += sec('ev-plan', '새해 이벤트 준비',
                check([
                    '<strong>3갈래 중 하나만</strong> — 이로치를 노리는 개체가 있는 갈래를 고르렴.',
                    '<strong>보상 수령 마감 1/4 20:00</strong> — 타임드 리서치 과제와 보상을 그 전에 다 챙기렴.',
                    '<strong>2km 알 비우기</strong> — 베이비 18종이 나오니 빈 알 슬롯을 만들어 두렴.',
                    '<strong>2021년 이하 개체 모으기</strong> — 12/30 03:00부터 확정 반짝 55회가 열린단다.',
                    '<strong>1성 레이드 3종</strong> — 파티 모자 피카츄·리본 푸린·새해 복장 부우부를 하나씩.',
                ]))
    body += '</div>'

    body += tools_block('새해 이벤트와 함께 쓰는 도구', [
        ('/trade-cost.html', '교환 별의모래 계산기', '확정 반짝이 교환에 드는 모래 확인'),
        ('../guide/box-search-filters.html', '박스 정리 검색식', '이벤트 뒤 0~2성 개체 정리'),
        ('../guide/shiny-trade-iv.html', '반짝반짝 교환 & IV', '교환 전에 손해 보지 않는 기준'),
        ('2027-01.html', '2027년 1월 이벤트 총정리', '1월 일정 날짜별 전체'),
        ('/#events', '일정 탭 열기', '진행 중·곧 시작 일정을 실시간 카운트다운으로'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('2027-01.html', '월간', '🗓', '2027년 1월 포켓몬 GO 이벤트 일정 총정리', '1월 전체 일정을 날짜별로'),
        ('jan-cd-classic-2027.html', 'J2', '🌿', '나무지기 커뮤니티 데이 클래식', '1/2 · 새해 이벤트 마지막 주말'),
        ('winter-marathon-2027.html', 'J3', '🏃', '윈터 마라톤: 워밍업', '1/5부터 이어지는 새해 첫 이벤트'),
        guide_card_tuple('box-search-filters'),
    ])
    return body


def page_jan_cd_classic(data, events):
    ev = events['jan-cd-classic-2027']
    mons = ev.get('featuredMons') or []
    rows = [[mon_cell(data, m.get('dex'), m.get('name')), '이로치 O' if m.get('shiny') else '—',
             esc(m.get('role', ''))] for m in mons]

    body = article_head(
        'EVENT · 커뮤니티 데이 클래식',
        '나무지기 커뮤니티 데이 클래식 — 하드플랜트 진화 창까지',
        f'{period(ev)} (KST)',
        '1/2 14:00~17:00, 새해 첫 커뮤니티 데이 클래식에 나무지기가 돌아온단다.\n'
        '세 시간 동안 나무지기가 대량으로 나오고, 21:00까지 나무킹으로 진화하면 하드플랜트를 배운단다.',
        ['🌿 커뮤니티 데이 클래식', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body = body.replace('</header>', quick_nav([
        ('#ev-time', '🕑', '시간표'),
        ('#ev-evolve', '🌳', '하드플랜트 진화 창'),
        ('#ev-bonus', '🎁', '보너스'),
        ('/#events', '📅', '일정 탭'),
    ]) + '</header>', 1)
    body += keybox('나무지기 커뮤니티 데이 클래식 한눈에 보기', [
        f'<strong>기간</strong> — {period(ev)} (KST)',
        '<strong>주인공</strong> — 나무지기 (이로치·스페셜 배경 가능)',
        '<strong>전용기</strong> — 21:00까지 나무킹으로 진화하면 풀 타입 하드플랜트',
        '<strong>보너스</strong> — 포획 XP 3배 · 향로 3시간 · 루어 1시간',
        '<strong>루어</strong> — 14:00~21:00 일반 루어모듈 포켓스톱에서 나무지기 대량 출현',
    ])

    body += '<div class="guide-body">'
    body += sec('ev-time', '시간표 — 14:00~17:00',
                table('나무지기 커뮤니티 데이 클래식 시간표', ['구간', '시간 (KST)', '내용'], [
                    ['본 이벤트', '1/2(토) 14:00 ~ 17:00', '야생·필드 리서치·향로에서 나무지기 대량 출현'],
                    ['루어·전용기', '1/2(토) 14:00 ~ 21:00', '일반 루어모듈 나무지기 대량 출현 · 진화 시 하드플랜트'],
                ])
                + table('등장 포켓몬', ['포켓몬', '이로치', '등장'], rows)
                + para('나무지기는 야생에 대량으로 나타나고, 이로치와 스페셜 배경 개체가 붙을 수 있단다. '
                       '본 이벤트는 14:00~17:00 세 시간이고, 루어모듈에 꾀는 나무지기는 21:00까지 이어진단다.'))

    body += sec('ev-evolve', '하드플랜트 — 21:00까지 나무킹으로',
                para('나무돌이를 <strong>1/2 21:00까지</strong> 나무킹으로 진화시키면 풀 타입 스페셜 어택 '
                     '<strong>하드플랜트</strong>를 배운단다. 진화 창이 이벤트보다 네 시간 더 길게 열리니, '
                     '잡은 개체를 바로 진화시켜 두렴.')
                + table('전용기 진화', ['진화', '배우는 기술', '마감'], [
                    ['나무돌이 → 나무킹', '하드플랜트 (풀 · 스페셜 어택)', '1/2 21:00 (KST)'],
                ])
                + warn('진화 창을 놓치면 다시 못 배운단다',
                       '전용 기술은 이 진화 창에만 붙는단다. 풀 타입 메가진화(메가나무킹 등)를 미리 켜 두면 사탕이 더 모인단다.'))

    body += sec('ev-bonus', '보너스',
                table('나무지기 커뮤니티 데이 클래식 보너스', ['항목', '내용'], [
                    ['포획 XP', '3배'],
                    ['향로', '3시간 지속 (산책향로 제외)'],
                    ['루어모듈', '1시간 지속 · 14:00~21:00 나무지기 대량 출현'],
                    ['전용기', '21:00까지 나무킹 진화 시 하드플랜트'],
                    ['기타', 'GO 스냅샷 서프라이즈 · 한정 필드 리서치'],
                ])
                + tip('XP 3배는 행복의알과 겹쳐 쓰렴',
                      '포획 XP가 3배라 향로를 켜고 몰아 잡으면 XP가 빠르게 쌓인단다. '
                      '행복의알과 별의조각을 이벤트 시작 전에 켜 두렴.'))

    body += sec('ev-week', '새해 2027과 겹치는 날',
                para('나무지기 커뮤니티 데이 클래식은 <strong>새해 2027</strong> 기간(12/29 10:00 ~ 1/4 20:00) 안에 열린단다. '
                     '같은 날 1성 레이드와 2km 알도 함께 돌 수 있으니, 커뮤니티 데이를 마친 뒤 남은 시간에 챙기렴.')
                + tip('1월 첫 주 마지막 주말이란다',
                      '1/4(월)부터는 다이맥스 단굴 맥스 먼데이, 1/5(화)부터 GO 패스: 1월과 윈터 마라톤: 워밍업이 시작된단다. '
                      '자세한 1월 일정은 <a href="2027-01.html">2027년 1월 이벤트 총정리</a>에서 보렴.'))

    body += sec('ev-plan', '커뮤니티 데이 클래식 준비',
                check([
                    '<strong>향로 3시간</strong> — 한 번 켜면 본 이벤트가 끝까지 덮인단다.',
                    '<strong>루어모듈</strong> — 14:00~21:00 일반 루어에 나무지기가 몰린단다.',
                    '<strong>행복의알</strong> — 포획 XP 3배와 겹쳐 쓰렴.',
                    '<strong>사탕 모으기</strong> — 풀 타입 메가진화를 켜 두면 사탕이 더 들어온단다.',
                    '<strong>진화 창 21:00</strong> — 고개체는 꼭 남겨 두고 그 전에 나무킹으로 진화하렴.',
                    '<strong>박스 정리</strong> — 잡은 개체가 많으니 0~1성 검색식으로 정리하렴.',
                ]))
    body += '</div>'

    body += tools_block('커뮤니티 데이 클래식과 함께 쓰는 도구', [
        ('../guide/box-search-filters.html', '커뮤니티 데이 뒤 박스 정리 검색식', '오늘 잡은 0~1성만 골라 내는 조합'),
        ('/#powerup', '1시간 파밍 계산기', 'XP·모래·사탕이 얼마나 쌓일까'),
        ('../guide/type-tier-top10.html', '타입별 레이드 티어 TOP 10', '나무킹을 어디에 쓸지'),
        ('2027-01.html', '2027년 1월 이벤트 총정리', '1월 일정 날짜별 전체'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('new-years-2027.html', 'J1', '🎆', '새해 2027', '같은 기간 열리는 3갈래 리서치'),
        ('jan-community-day-2027.html', 'J4', '🔥', '카르본 커뮤니티 데이', '1/16 · 1월 두 번째 커뮤니티 데이'),
        ('2027-01.html', '월간', '🗓', '2027년 1월 포켓몬 GO 이벤트 일정 총정리', '1월 전체 일정을 날짜별로'),
        guide_card_tuple('box-search-filters'),
    ])
    return body


def page_winter_marathon(data, events):
    ev = events['winter-marathon-2027']
    mons = ev.get('featuredMons') or []
    rows = []
    cur_group = ''
    for m in mons:
        if m.get('group'):
            cur_group = m['group']
        rows.append([mon_cell(data, m.get('dex'), m.get('name')), esc(cur_group),
                     esc(m.get('role', '')), '이로치 O' if m.get('shiny') else '—'])

    body = article_head(
        'EVENT · 메인 이벤트',
        '윈터 마라톤: 워밍업 — 때때무노 이로치 첫 등장',
        f'{period(ev)} (KST)',
        '1/5 10:00 ~ 1/11 20:00, 새해 첫 주를 여는 「윈터 마라톤: 워밍업」이 열린단다.\n'
        '때때무노가 이로치로 처음 등장하고, 5km 알과 필드 리서치, GO 패스 조우에서 만날 수 있구나.',
        ['🏃 이로치 첫 등장', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body = body.replace('</header>', quick_nav([
        ('#ev-mons', '🥊', '등장 포켓몬'),
        ('#ev-bonus', '🎁', 'GO 패스·보너스'),
        ('#ev-plan', '✅', '준비 체크'),
        ('/#events', '📅', '일정 탭'),
    ]) + '</header>', 1)
    body += keybox('윈터 마라톤: 워밍업 한눈에 보기', [
        f'<strong>기간</strong> — {period(ev)} (KST)',
        '<strong>이로치 첫 등장</strong> — 때때무노 (5km 알·필드 리서치·GO 패스 조우)',
        '<strong>이로치 확률 업</strong> — 알통몬 · 곤율랭',
        '<strong>5km 알</strong> — 가라르 파오리 · 배루키 · 리오르 · 때때무노',
        '<strong>무료 타임드 리서치</strong> — 마라톤 바이저 피카츄 · XP·별의모래 12,600 · 이상한사탕 20·XL 10',
        '<strong>GO 패스</strong> — 랭크 10 포켓스톱 XP 2배 · 랭크 20 알 부화 거리 1/2',
    ])

    body += '<div class="guide-body">'
    body += sec('ev-mons', '등장 포켓몬 — 때때무노 이로치 첫 등장',
                para('이번 이벤트의 주인공은 <strong>때때무노</strong>란다. 이로치가 처음 등장하고, 5km 알·필드 리서치·'
                     'GO 패스 조우에서 만날 수 있구나. 야생에는 망키·알통몬·마크탕·곤율랭이 몰려오고, '
                     '알통몬과 곤율랭은 이로치 확률이 올라간단다.')
                + table('윈터 마라톤 등장 포켓몬', ['포켓몬', '등장', '비고', '이로치'], rows)
                + tip('5km 알을 비워 두렴',
                      '이벤트 5km 알에서 가라르 파오리·배루키·리오르·때때무노가 나온단다. '
                      '이벤트 시작 전에 알 슬롯을 비워 두면 때때무노를 알에서 먼저 볼 수 있구나.'))

    body += sec('ev-bonus', '보너스와 GO 패스',
                table('윈터 마라톤 보너스', ['항목', '내용'], [
                    ['이로치 확률 업', '알통몬 · 곤율랭'],
                    ['GO 패스 랭크 10', '포켓스톱 XP 2배 (디럭스 3배)'],
                    ['GO 패스 랭크 20', '알 부화 거리 1/2 (디럭스 1/4)'],
                    ['1/9 10:00 ~ 1/11 20:00', 'GO 포인트 일일 한도 없음'],
                    ['무료 타임드 리서치', 'XP·별의모래 12,600 · 이상한사탕 20·XL 10 · 마라톤 바이저 피카츄'],
                ])
                + para('무료 GO 패스는 이벤트 시작과 함께 자동으로 받아진단다. '
                       '타임드 리서치 보상은 1/11 20:00까지, GO 패스 보상은 1/13 20:00까지 받을 수 있으니 '
                       '마감을 넘기지 말게 하렴.')
                + tip('1/8 10:00부터 추가 필드 리서치',
                      '1/8 10:00부터는 메가 요가램·메가 이어롭 메가 에너지가 걸린 추가 필드 리서치도 열린단다. '
                      '메가 에너지가 모자랐다면 이때 챙기렴.'))

    body += sec('ev-week', '같은 주에 겹치는 일정',
                para('윈터 마라톤 기간(1/5~1/11)에는 다른 일정도 여럿 열린단다. 아래 표를 보고 한 번에 동선을 짜 두면 좋단다.')
                + table('윈터 마라톤 전후 일정', ['날짜', '일정', '구분'], _near_rows(events, (
                    'go-pass-jan', 'shadow-palkia-jan2027', 'mega-latios-jan2027', 'mega-latios-raid-hour',
                    'machop-spotlight-jan07', 'super-mega-raid-day-jan09', 'max-monday-slowpoke'))))

    body += sec('ev-plan', '윈터 마라톤 준비',
                check([
                    '<strong>알 슬롯 비우기</strong> — 5km 알에서 때때무노를 노릴 수 있단다.',
                    '<strong>1/9 10:00 이후 GO 포인트 몰기</strong> — 1/11 20:00까지 일일 한도가 없어진단다.',
                    '<strong>1/8 추가 필드 리서치</strong> — 메가 요가램·메가 이어롭 메가 에너지.',
                    '<strong>보상 마감</strong> — 타임드 리서치 1/11 20:00 · GO 패스 1/13 20:00.',
                    '<strong>랭크 20 알 부화 1/2</strong> — 이벤트가 끝나기 전에 알을 몰아 돌리렴.',
                ]))
    body += '</div>'

    body += tools_block('윈터 마라톤과 함께 쓰는 도구', [
        ('../guide/eggs-adventure-sync.html', '알 슬롯·부화 거리 관리', '이벤트 전에 알 칸 비우기'),
        ('../guide/go-pass-guide.html', 'GO 패스 활용법', '랭크 보상과 만료일 관리'),
        ('../guide/box-search-filters.html', '박스 정리 검색식', '이벤트 뒤 0~2성 개체 정리'),
        ('2027-01.html', '2027년 1월 이벤트 총정리', '1월 일정 날짜별 전체'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('new-years-2027.html', 'J1', '🎆', '새해 2027', '1/4까지 이어지는 앞 이벤트'),
        ('jan-community-day-2027.html', 'J4', '🔥', '카르본 커뮤니티 데이', '1/16 · 1월 커뮤니티 데이'),
        ('2027-01.html', '월간', '🗓', '2027년 1월 포켓몬 GO 이벤트 일정 총정리', '1월 전체 일정을 날짜별로'),
        guide_card_tuple('eggs-adventure-sync'),
    ])
    return body


def page_jan_cd(data, events):
    ev = events['jan-community-day-2027']
    mons = ev.get('featuredMons') or []
    rows = [[mon_cell(data, m.get('dex'), m.get('name')), '이로치 O' if m.get('shiny') else '—',
             esc(m.get('role', ''))] for m in mons]

    body = article_head(
        'EVENT · 커뮤니티 데이',
        '카르본 커뮤니티 데이 — 아머캐논·원념의칼 진화 창',
        f'{period(ev)} (KST)',
        '1/16 14:00~17:00, 2027년 1월 커뮤니티 데이 주인공으로 카르본이 찾아온단다.\n'
        '14:00~21:00에 진화시키면 카디나르마는 아머캐논, 파라블레이즈는 원념의칼을 배운단다.',
        ['🔥 커뮤니티 데이', STATE_KO[state_of(ev)], f'최종 확인 {BUILD_DATE}'],
    )
    body = body.replace('</header>', quick_nav([
        ('#ev-time', '🕑', '시간표'),
        ('#ev-evolve', '🔥', '진화 창·전용기'),
        ('#ev-bonus', '🎁', '보너스'),
        ('/#events', '📅', '일정 탭'),
    ]) + '</header>', 1)
    body += keybox('카르본 커뮤니티 데이 한눈에 보기', [
        f'<strong>기간</strong> — {period(ev)} (KST)',
        '<strong>주인공</strong> — 카르본 (이로치·스페셜 배경 가능)',
        '<strong>진화</strong> — 카디나르마(아머캐논) · 파라블레이즈(원념의칼), 21:00까지',
        '<strong>진화 조건 완화</strong> — 14:00~21:00, 파트너로 에스퍼(고스트) 3마리만 이기면 된단다',
        '<strong>보너스</strong> — 포획 별의모래 3배 · 사탕 2배 · 사탕XL 확률 2배',
    ])

    body += '<div class="guide-body">'
    body += sec('ev-time', '시간표 — 14:00~17:00',
                table('카르본 커뮤니티 데이 시간표', ['구간', '시간 (KST)', '내용'], [
                    ['본 이벤트', '1/16(토) 14:00 ~ 17:00', '야생·필드 리서치·향로에서 카르본 대량 출현'],
                    ['진화·루어·교환', '1/16(토) 14:00 ~ 21:00', '진화 조건 완화·전용기 · 일반 루어 카르본 대량 출현 · 특별 교환 2회'],
                ])
                + table('등장 포켓몬', ['포켓몬', '이로치', '등장'], rows)
                + para('카르본은 야생에 대량으로 나타나고, 이로치와 스페셜 배경 개체가 붙을 수 있단다. '
                       '14:00~21:00에는 일반 루어모듈을 켠 포켓스톱에서도 카르본이 많이 나오니, '
                       '본 이벤트가 끝난 뒤에도 루어를 돌려 보렴.'))

    body += sec('ev-evolve', '진화 창 — 카디나르마와 파라블레이즈',
                para('카르본은 진화 방향에 따라 전용 기술이 달라진단다. <strong>1/16 21:00까지</strong> 진화시키면 '
                     '<strong>카디나르마</strong>는 <strong>아머캐논</strong>, <strong>파라블레이즈</strong>는 '
                     '<strong>원념의칼</strong>을 배운단다.')
                + table('전용기 진화', ['최종 진화', '진화 조건 (21:00까지)', '배우는 기술'], [
                    ['카디나르마', '카르본을 파트너로 두고 에스퍼 타입 3마리 쓰러뜨리기', '아머캐논'],
                    ['파라블레이즈', '카르본을 파트너로 두고 고스트 타입 3마리 쓰러뜨리기', '원념의칼'],
                ])
                + table('전용기 성능', ['기술', '트레이너 배틀', '체육관·레이드'], [
                    ['아머캐논', '위력 90 · 사용자 방어 2단계 하락', '위력 160'],
                    ['원념의칼', '위력 60 · 사용자 방어 1단계 상승', '위력 75'],
                ])
                + warn('평소 진화 조건은 타입 30마리란다',
                       '평소에는 각 타입 30마리를 이겨야 진화하지만, 이벤트 기간에는 21:00까지 단 3마리로 줄어든단다. '
                       '이날을 놓치면 진화가 훨씬 오래 걸리니 꼭 이때 진화시키렴.'))

    body += sec('ev-bonus', '보너스',
                table('카르본 커뮤니티 데이 보너스', ['항목', '내용'], [
                    ['포획 별의모래', '3배'],
                    ['포획 사탕', '2배 · 31레벨 이상은 사탕XL 확률 2배'],
                    ['향로 · 루어', '향로 3시간 · 루어 1시간 (14:00~21:00 일반 루어 카르본 대량 출현)'],
                    ['교환', '14:00~21:00 특별 교환 +1회(최대 2회) · 교환 별의모래 50% 할인'],
                    ['기타', 'GO 스냅샷 서프라이즈 · 한정 필드 리서치'],
                ])
                + tip('별의모래 3배에 별의조각까지',
                      '잡기 별의모래가 3배라 별의조각(+50%)까지 켜면 모래가 크게 불어난단다. '
                      '파인열매를 챙기고 사탕 2배까지 겹쳐 두렴.')
                + tip('유료 스페셜 리서치는 선택이란다',
                      '유료 스페셜 리서치(US$1.99)에는 스페셜 배경 카르본 3회 조우·프리미엄 배틀패스·이상한사탕XL이 들어 있단다. '
                      '사지 않아도 보너스와 전용기는 누구나 받는단다.'))

    body += sec('ev-week', '같은 주에 겹치는 일정',
                para('카르본 커뮤니티 데이 전후로는 이런 일정이 이어진단다. 아래 표를 보고 한 번에 동선을 짜 두면 좋단다.')
                + table('카르본 커뮤니티 데이 전후 일정', ['날짜', '일정', '구분'], _near_rows(events, (
                    'shroomish-spotlight-jan14', 'gmax-inteleon-makeup', 'max-monday-mareanie',
                    'gone-fishing-2027', 'raikou-entei-suicune-jan2027'))))

    body += sec('ev-plan', '카르본 커뮤니티 데이 준비',
                check([
                    '<strong>진화 창 21:00</strong> — 고개체 카르본을 남겨 두고 그 전에 진화하렴.',
                    '<strong>별의조각·파인열매</strong> — 별의모래 3배·사탕 2배와 겹쳐 쓰렴.',
                    '<strong>향로 3시간·루어 1시간</strong> — 14:00 직전에 켜 두렴.',
                    '<strong>특별 교환 2회</strong> — 교환 별의모래 50% 할인은 14:00~21:00에만 붙는단다.',
                    '<strong>박스 정리</strong> — 잡은 개체가 많으니 0~1성 검색식으로 정리하렴.',
                ]))
    body += '</div>'

    body += tools_block('커뮤니티 데이와 함께 쓰는 도구', [
        ('/#powerup', '1시간 파밍 계산기', '모래·사탕·XL이 얼마나 쌓일까'),
        ('../guide/box-search-filters.html', '커뮤니티 데이 뒤 박스 정리 검색식', '오늘 잡은 0~1성만 골라 내는 조합'),
        ('../guide/stardust-candy-farming.html', '별의모래·사탕 파밍', '이벤트별로 몰아 모으는 루트'),
        ('2027-01.html', '2027년 1월 이벤트 총정리', '1월 일정 날짜별 전체'),
    ])
    body += fineprint()
    body += source_line([ev])

    body += related_block('함께 보면 좋은 페이지', [
        ('jan-cd-classic-2027.html', 'J2', '🌿', '나무지기 커뮤니티 데이 클래식', '1/2 · 1월 첫 커뮤니티 데이'),
        ('winter-marathon-2027.html', 'J3', '🏃', '윈터 마라톤: 워밍업', '1/5~1/11 · 때때무노 이로치 첫 등장'),
        ('2027-01.html', '월간', '🗓', '2027년 1월 포켓몬 GO 이벤트 일정 총정리', '1월 전체 일정을 날짜별로'),
        guide_card_tuple('stardust-candy-farming'),
    ])
    return body


PAGE_BUILDERS = {
    'new-years-2027': ('새해 2027 — 3갈래 리서치·2km 알·확정 반짝 55회 | ' + SITE_NAME,
                       '포켓몬고 새해 2027 이벤트(12/29~1/4) 정리. 커브볼·포켓스톱·열매 3갈래 타임드 리서치와 '
                       '1성 레이드 3종, 2km 알 18종, 확정 반짝임 교환 55회를 한 장에 모았단다.',
                       '포켓몬고 새해 2027, 새해 이벤트, 포켓몬고 1월 이벤트, 확정 반짝임 55회, 포켓몬고 2km 알, 포켓몬고 캐이시 이로치',
                       page_new_years),
    'jan-cd-classic-2027': ('나무지기 커뮤니티 데이 클래식 — 하드플랜트 진화 창 | ' + SITE_NAME,
                            '포켓몬고 나무지기 커뮤니티 데이 클래식(1/2 14:00~17:00) 정리. 이로치 나무지기와 '
                            '포획 XP 3배, 21:00까지 나무킹으로 진화해 배우는 하드플랜트까지 한 장에 모았단다.',
                            '포켓몬고 커뮤니티 데이 클래식, 나무지기 커뮤니티 데이, 포켓몬고 나무지기, 하드플랜트, 포켓몬고 1월 이벤트',
                            page_jan_cd_classic),
    'winter-marathon-2027': ('윈터 마라톤: 워밍업 — 때때무노 이로치 첫 등장 | ' + SITE_NAME,
                             '포켓몬고 윈터 마라톤: 워밍업(1/5~1/11) 정리. 때때무노 이로치 첫 등장과 5km 알, '
                             'GO 패스·무료 타임드 리서치, 1/8 추가 필드 리서치까지 한 장에 모았단다.',
                             '포켓몬고 윈터 마라톤, 때때무노 이로치, 포켓몬고 1월 이벤트, 포켓몬고 5km 알, GO 패스 겨울',
                             page_winter_marathon),
    'jan-community-day-2027': ('카르본 커뮤니티 데이 — 아머캐논·원념의칼 진화 창 | ' + SITE_NAME,
                               '포켓몬고 카르본 커뮤니티 데이(1/16 14:00~17:00) 정리. 별의모래 3배와 사탕 2배, '
                               '21:00까지 진화 조건 완화로 배우는 아머캐논·원념의칼까지 한 장에 모았단다.',
                               '포켓몬고 카르본 커뮤니티 데이, 카르본, 카디나르마, 파라블레이즈, 아머캐논, 원념의칼, 포켓몬고 1월 커뮤니티 데이',
                               page_jan_cd),
    'champions-celebration': ('포켓몬 챔피언스 기념 이벤트 — 야생·레이드·GO패스 정리 | ' + SITE_NAME,
                              '포켓몬 챔피언스 기념 이벤트(12/08~12/14) 정리. 켈리몬 포켓스톱, 야생 파이리·찌르꼬·흥나숭, '
                              '1·3·5성 레이드와 GO패스 랭크 보너스, 12/09 레이드 아워까지 한 장에 모았단다.',
                              '포켓몬고 챔피언스, 챔피언스 기념 이벤트, 포켓몬고 켈리몬, 포켓몬고 12월 이벤트, 포켓몬고 레이드, GO패스',
                              page_champions_celebration),
    'champions-5star': ('챔피언스 기념 5성 레이드 8종 — 약점·포획 CP·시간표 | ' + SITE_NAME,
                        '챔피언스 기념 5성 레이드 8종(라티아스·라티오스·히드런·코바르온·테라키온·비리디온·레지에레키·레지드래고)의 '
                        '약점과 포획 CP, 매일 06:00 로테이션과 레이드 아워를 정리했단다.',
                        '포켓몬고 5성 레이드, 챔피언스 5성, 라티아스 약점, 히드런 카운터, 레지드래고, 포켓몬고 12월 레이드',
                        page_champions_5star),
    'daydream-destinations': ('포켓몬고 시즌 25 Daydream Destinations — 바뀐 것 총정리 | ' + SITE_NAME,
                              '포켓몬고 시즌 25 Daydream Destinations(2026/12/01~2027/03/01)에서 바뀐 알 구성, GO패스 마일스톤, '
                              '예고된 레이드 데이와 12월 주요 일정을 정리했단다.',
                              '포켓몬고 시즌 25, Daydream Destinations, 포켓몬고 시즌, 포켓몬고 12월 일정, 포켓몬고 알 부화',
                              page_daydream),
    'go-pass-dec': ('포켓몬고 GO 패스 12월 — 랭크 보상과 델럭스 효율 | ' + SITE_NAME,
                    '포켓몬고 12월 GO 패스(2026/12/01~2027/01/05) 랭크 1·25·50·75 보너스와 만남 보상, 델럭스 7.99달러 효율, '
                    '연말 GO 포인트 한도까지 정리했단다.',
                    '포켓몬고 GO패스, GO패스 12월, 포켓몬고 델럭스, GO패스 보상, 포켓몬고 큐레무, 포켓몬고 12월 이벤트',
                    page_go_pass),
    'dec-community-day': ('12월 커뮤니티 데이 2026 — 토·일 등장 목록과 보너스 | ' + SITE_NAME,
                          '12월 커뮤니티 데이(12/12~12/13, 14:00~17:00) 토요일·일요일 등장 목록과 잡기 XP·별의모래 2배, '
                          '특별 교환 2회, 전용 기술 진화 창을 정리했단다.',
                          '포켓몬고 12월 커뮤니티 데이, 커뮤니티 데이 2026, 포켓몬고 커뮤니티 데이 보너스, 포켓몬고 이로치, 포켓몬고 자망칼',
                          page_community_day),
    'minior-geminids': ('메테노 유성우 쌍둥이자리 — 별의모래 1,000 벌기 | ' + SITE_NAME,
                        '메테노 유성우 쌍둥이자리 이벤트(12/11~12/16). 메테노는 잡으면 별의모래 1,000을 주고, '
                        '매일 17:00~21:00에 만날 확률이 가장 높단다. 파밍 루트까지 정리했단다.',
                        '포켓몬고 메테노, 메테노 유성우, 포켓몬고 별의모래, 유성우 이벤트, 포켓몬고 12월 이벤트',
                        page_minior),
    'starly-spotlight': ('찌르꼬 스포트라이트 아워 — 포획 별의모래 2배 (12/10) | ' + SITE_NAME,
                         '찌르꼬 스포트라이트 아워(12/10 18:00~19:00). 잡기 별의모래 2배와 별의조각을 겹치는 법, '
                         '한 시간 준비물과 12월 스포트라이트 일정을 정리했단다.',
                         '포켓몬고 스포트라이트 아워, 찌르꼬 스포트라이트, 포켓몬고 별의모래, 스포트라이트 아워 보너스, 포켓몬고 12월',
                         page_starly),
    'raid-day-dec19': ('아머드 뮤츠·복제 포켓몬 스페셜 레이드 데이 (12/19) | ' + SITE_NAME,
                       '12/19 스페셜 레이드 데이. 아머드 뮤츠(14~17시)와 복제 피카츄·이상해꽃·리자몽·거북왕(06~21시), '
                       '무료 레이드패스 6장과 리모트 상한 20회까지 정리했단다.',
                       '포켓몬고 아머드 뮤츠, 복제 포켓몬, 스페셜 레이드 데이, 아머드 뮤츠 약점, 포켓몬고 레이드 데이',
                       page_raid_day),
    'winter-holiday': ('포켓몬고 윈터 홀리데이 2026 — 겨울 의상·레이드·보너스 총정리 | ' + SITE_NAME,
                       '포켓몬고 윈터 홀리데이 2026 이벤트(12/22~12/28). 겨울 의상 덩쿠리·덩쿠림보·팔데아 우파·토오 첫 등장과 '
                       '탄동 이로치, 메가얼음귀신 슈퍼 맥스 메가 레벨, 3성 레이드 카운터를 정리했단다.',
                       '포켓몬고 윈터 홀리데이, 윈터 홀리데이 2026, 포켓몬고 겨울 이벤트, 겨울 의상 포켓몬, 탄동 이로치, '
                       '메가얼음귀신, 포켓몬고 12월',
                       page_winter),
}

# 페이지 카드에 쓸 짧은 이름 (허브·월간 페이지 링크)
PAGE_META = {
    'champions-celebration': ('E1', '🎉', '포켓몬 챔피언스 기념 이벤트', '12/08~12/14 · 야생·레이드·GO패스 보너스'),
    'champions-5star': ('E2', '🎯', '챔피언스 5성 8종 로테이션', '12/09~12/15 · 약점·포획 CP·시간표'),
    'daydream-destinations': ('E3', '🌅', '시즌 25 Daydream Destinations', '12/01~2027/03/01 · 바뀐 것과 12월 일정'),
    'go-pass-dec': ('E4', '🎟️', 'GO 패스 12월', '12/01~2027/01/05 · 랭크 보상과 델럭스'),
    'dec-community-day': ('E5', '🎉', '12월 커뮤니티 데이', '12/12~12/13 · 이틀 등장 목록과 보너스'),
    'minior-geminids': ('E6', '🌠', '메테노 유성우 쌍둥이자리', '12/11~12/16 · 잡으면 모래 1,000'),
    'starly-spotlight': ('E7', '✨', '찌르꼬 스포트라이트 아워', '12/10 18~19시 · 별의모래 2배'),
    'raid-day-dec19': ('E8', '🎯', '아머드 뮤츠 스페셜 레이드 데이', '12/19 · 복제 포켓몬과 무료 패스 6장'),
    'winter-holiday': ('E9', '🎁', '윈터 홀리데이 2026', '12/22~12/28 · 겨울 의상과 탄동 이로치'),
    'new-years-2027': ('J1', '🎆', '새해 2027', '12/29~1/4 · 3갈래 리서치·확정 반짝 55회'),
    'jan-cd-classic-2027': ('J2', '🌿', '나무지기 커뮤니티 데이 클래식', '1/2 · 하드플랜트 진화 창'),
    'winter-marathon-2027': ('J3', '🏃', '윈터 마라톤: 워밍업', '1/5~1/11 · 때때무노 이로치 첫 등장'),
    'jan-community-day-2027': ('J4', '🔥', '카르본 커뮤니티 데이', '1/16 · 아머캐논·원념의칼'),
}

PAGE_ORDER = ['new-years-2027', 'jan-cd-classic-2027', 'winter-marathon-2027', 'jan-community-day-2027',
              'champions-celebration', 'champions-5star', 'daydream-destinations', 'go-pass-dec',
              'dec-community-day', 'minior-geminids', 'starly-spotlight', 'raid-day-dec19', 'winter-holiday']

# 히어로 카드 아이콘 — 이모지 대신 쓰는 48×48 둥근 썸네일.
#   ('mon', 도감번호)   주인공 포켓몬 공식 일러스트 → assets/events/hero/<이벤트id>.png
#                      (tools/fetch_event_hero_mons.py 가 받아 저장소에 넣는다)
#   ('banner', 경로)    주인공 포켓몬이 없는 시즌·GO패스 → 이미 있는 공식 배너를 꽉 채워 자른다
#   ('logo', 경로)      주인공 포켓몬 대신 공식 로고 타일(새해 2027 — 공식 Pokémon GO 로고) → 그 파일을 그대로
#                      쓴다. tools/make_event_logo.py 가 만든다. fetch_event_hero_mons.py 는 건드리지 않는다.
# 이벤트를 새로 넣을 때 여기 한 줄만 더하면 되고, 없으면 PAGE_META 의 이모지가 그대로 쓰인다.
HERO_THUMBS = {
    'champions-celebration': ('mon', 352),      # 켈리몬 — 콜라보 간판(포켓스톱 등장)
    'champions-5star': ('mon', 380),            # 라티아스 — 8종 로테이션 첫 보스(data pokemonId와 같게)
    'daydream-destinations': ('banner', 'assets/events/daydream-destinations.jpg'),
    'go-pass-dec': ('banner', 'assets/events/go-pass-dec.jpg'),
    'dec-community-day': ('mon', 37),           # 식스테일 — 커뮤니티 데이 배너 주인공
    'minior-geminids': ('mon', 774),            # 메테노
    'starly-spotlight': ('mon', 396),           # 찌르꼬
    'raid-day-dec19': ('mon', 150),             # 뮤츠(아머드 뮤츠는 PokeAPI 폼 그림이 없어 기본 뮤츠)
    'winter-holiday': ('mon', 837),             # 탄동 — 이번 겨울 첫 이로치
    'new-years-2027': ('logo', 'assets/events/hero/new-years-2027.png'),  # 공식 Pokémon GO 로고 타일(캐이시 대신)
    'jan-cd-classic-2027': ('mon', 252),        # 나무지기
    'winter-marathon-2027': ('mon', 852),       # 때때무노 — 이로치 첫 등장
    'jan-community-day-2027': ('mon', 935),     # 카르본
}
HERO_MON_DIR = 'assets/events/hero'      # 저장소 기준 경로(페이지에서는 ../ 를 붙인다)


# ───────────────────────────── 이벤트 허브 히어로 ─────────────────────────────
# 왜: 허브 첫 화면이 표 3개로 시작해 모바일에서 누를 것이 없고 이탈이 쓌다.
#     표보다 먼저 '오늘 꼭 챙길 이벤트' 카드 3장과 상세 페이지 단추를 보여 준다.
#     날짜가 지나도 그대로인 카드가 남지 않도록 카드에 data-start/data-end 를 심고
#     접속한 기기(KST) 기준으로 종료 카드를 감추고 다음 카드를 올린다.

HERO_VISIBLE = 3          # 첫 화면에 보이는 카드 수
HERO_POOL = 8             # 페이지에 실어 두고 JS가 차례로 올릴 예비 카드 수
HERO_HORIZON = timedelta(days=14)

HERO_STYLE = """<style>
/* 이벤트 허브 첫 화면 — 표보다 먼저 보이는 '오늘 꼭 챙길 이벤트' 카드 */
.ev-hero{margin:15px 0 18px;}
.ev-hero-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:5px 10px;margin:0 0 9px;}
.ev-hero .ev-hero-title{font-size:16.5px;line-height:1.4;margin:0;padding:0;border:0;color:#0F172A;letter-spacing:-.02em;}
.ev-hero-date{font-size:11.5px;font-weight:800;color:var(--muted);}
.ev-hero-grid{display:grid;gap:9px;}
@media(min-width:720px){.ev-hero-grid{grid-template-columns:repeat(3,minmax(0,1fr));}}
.ev-hero-card{
  display:flex;flex-direction:column;gap:6px;padding:12px 13px;
  border-radius:16px;border:1px solid #BAE6FD;
  background:linear-gradient(155deg,#EAF7FF 0%,#FFFFFF 58%,#EFFBF5 100%);
  box-shadow:var(--shadow-sm);text-decoration:none;color:inherit;
  transition:border-color .15s,box-shadow .15s,transform .15s;
}
.ev-hero-card:hover{border-color:#7DD3FC;box-shadow:0 8px 20px rgba(2,132,199,.13);transform:translateY(-1px);}
.ev-hero-card[hidden]{display:none;}
.ev-hero-pill{align-self:flex-start;font-size:10.5px;font-weight:900;letter-spacing:-.01em;
  color:#0C4A6E;background:#E0F2FE;border-radius:999px;padding:3px 9px;}
.ev-hero-pill.is-today{color:#9A3412;background:#FFEDD5;}
.ev-hero-row{display:flex;align-items:center;gap:9px;min-width:0;}
.ev-hero-emoji{flex:none;font-size:20px;line-height:1;}
/* 히어로 카드 아이콘 — 주인공 포켓몬 그림/공식 배너를 48px 둥근 썸네일로(도감 탭 카드와 같은 결) */
.ev-hero-thumb{flex:none;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;
  padding:3px;overflow:hidden;background:linear-gradient(180deg,#FFFFFF,#F2F8FE);border:1px solid #D8E6F4;
  box-shadow:inset 0 1px 0 #FFFFFF,0 1px 3px rgba(2,132,199,.08);}
.ev-hero-thumb img{width:100%;height:100%;object-fit:contain;display:block;
  filter:drop-shadow(0 1px 2px rgba(15,23,42,.14));}
.ev-hero-thumb.has-banner{padding:0;background:#F1F7FD;}
.ev-hero-thumb.has-banner img{object-fit:cover;object-position:center;filter:none;}
.ev-hero-thumb.has-logo img{filter:drop-shadow(0 1px 3px rgba(15,23,42,.2));}
.ev-hero-fb{display:none;font-size:22px;line-height:1;}
.ev-hero-thumb.is-emoji .ev-hero-fb{display:block;}
.ev-hero-body{display:flex;flex-direction:column;gap:2px;min-width:0;}
.ev-hero-name{font-size:15px;font-weight:900;line-height:1.35;letter-spacing:-.02em;color:#0F172A;word-break:keep-all;}
.ev-hero-when{font-size:11.5px;font-weight:800;color:var(--sky-deep);}
.ev-hero-line{font-size:11.5px;color:var(--muted);line-height:1.5;word-break:keep-all;}
.ev-hero-cta{display:block;margin-top:2px;padding:9px 10px;border-radius:999px;
  background:var(--sky-deep);color:#FFFFFF;text-align:center;
  font-size:12.5px;font-weight:900;letter-spacing:-.01em;}
.ev-quick{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0;}
.ev-quick a{display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:999px;
  background:#FFFFFF;border:1px solid var(--line-strong);text-decoration:none;
  font-size:12px;font-weight:800;color:#0F172A;}
.ev-quick a:hover{border-color:#7DD3FC;background:#F8FCFF;}
.ev-hero-note{margin:10px 0 0;font-size:11.5px;line-height:1.6;color:var(--muted);}
.ev-hero-note a{font-weight:800;color:var(--accent-ink);}
/* 상세 카드 상태 꼬리표 */
.gr-state{margin-left:auto;flex:none;font-size:10px;font-weight:900;letter-spacing:-.01em;
  border-radius:999px;padding:2px 7px;background:#E0F2FE;color:#0C4A6E;}
.gr-state.is-past{background:#F1F5F9;color:#64748B;}
.gr-state.is-soon{background:#FEF3C7;color:#92400E;}
@media(max-width:420px){.ev-hero-name{font-size:14.5px;}}
</style>"""

HERO_SCRIPT = """<script>
/* 허브 히어로 — 접속한 기기(KST) 기준으로 '오늘'을 다시 계산해 카드를 골라 준다. */
(function () {
  var cards = [].slice.call(document.querySelectorAll('.ev-hero-card'));
  if (!cards.length) return;
  var KST = 9 * 60 * 60 * 1000, DAY = 24 * 60 * 60 * 1000, WD = ['일', '월', '화', '수', '목', '금', '토'];
  var now = Date.now(), today = Math.floor((now + KST) / DAY);
  var k = new Date(now + KST);
  var dateEl = document.querySelector('.ev-hero-date');
  if (dateEl) dateEl.textContent = (k.getUTCMonth() + 1) + '/' + k.getUTCDate() + '(' + WD[k.getUTCDay()] + ') 오늘 기준 · KST';
  function dayOf(iso) {
    var t = Date.parse(iso);
    return isNaN(t) ? null : Math.floor((t + KST) / DAY);
  }
  cards.forEach(function (c) {
    var sIso = c.getAttribute('data-start') || '', eIso = c.getAttribute('data-end') || '';
    var eT = Date.parse(eIso);
    if (!isNaN(eT) && now >= eT) { c.hidden = true; c.setAttribute('data-dead', ''); return; }
    var s = dayOf(sIso), pill = c.querySelector('.ev-hero-pill');
    if (!pill) return;
    var label = '진행 중', hot = false;
    if (s !== null && s === today) { label = '오늘 시작'; hot = true; }
    else if (s !== null && s > today) {
      var d = s - today;
      label = d === 1 ? '내일 D-1' : 'D-' + d;
      hot = d <= 2;
    }
    pill.textContent = label;
    pill.className = 'ev-hero-pill' + (hot ? ' is-today' : '');
  });
  var shown = 0;
  cards.forEach(function (c) {
    if (c.hasAttribute('data-dead')) return;
    c.hidden = shown >= 3;
    if (!c.hidden) shown++;
  });
  var grid = document.querySelector('.ev-hero-grid');
  if (grid && !shown) grid.hidden = true;
})();
</script>"""

QUICK_LINKS = [('/#raids', '⚔️ 레이드 카운터'), ('/#pokedex', '📘 포켓몬 도감'),
               ('/trade.html', '🔁 교환표'), ('/friends.html', '🤝 친구추가'), ('/#tier', '🏆 티어표')]


def hero_pill(ev, now):
    """('오늘 시작'·'내일 D-1'·'D-3'·'진행 중', 강조 여부)"""
    s = dt(ev['start'])
    if s is not None and s.date() == now.date():
        return '오늘 시작', True
    if s is not None and now < s:
        days = (s.date() - now.date()).days
        return (f'내일 D-{days}' if days == 1 else f'D-{days}'), days <= 2
    return '진행 중', False


def hero_cards(events, now):
    """오늘 꼭 챙길 이벤트 — 오늘 시작한 일정을 먼저, 그 뒤로는 '다음 순간(시작 또는 종료)이 가까운' 순."""
    pool = []
    for e in events:
        if e['id'] not in PAGE_META:
            continue
        s, en = dt(e['start']), dt(e['end'])
        if en is None or en <= now:
            continue
        if s is not None and s > now + HERO_HORIZON:
            continue
        if s is not None and s.date() == now.date():
            tier, left = 0, en - now          # 오늘 시작 — 맨 앞
        elif s is not None and now < s:
            tier, left = 1, s - now           # 곧 시작 — 시작까지
        else:
            tier, left = 1, en - now          # 진행 중 — 종료까지
        pool.append(((tier, left.total_seconds(), -(e.get('priority') or 0)), e))
    pool.sort(key=lambda t: t[0])
    return [e for _, e in pool[:HERO_POOL]]


def hero_when(ev):
    """히어로용 짧은 기간 — 하루짜리는 '12/19(토)'만 적는다."""
    s, e = dt(ev['start']), dt(ev['end'])
    if s is None:
        return f'~ {md(e)}'
    if s.date() == e.date():
        return mdw(s)
    return f'{mdw(s)} ~ {md(e)}'


def hero_thumb(pid, emoji, index):
    """히어로 카드 아이콘 — 주인공 포켓몬 그림(없으면 공식 배너)을 48×48 둥근 썸네일로.

    그림을 못 불러오면 이모지로 돌아간다(onerror). 첫 3장은 eager, 나머지 예비 카드는 lazy.
    """
    spec = HERO_THUMBS.get(pid)
    if not spec:
        return f'<span class="ev-hero-emoji" aria-hidden="true">{emoji}</span>'
    kind, val = spec
    if kind == 'mon':
        src, cls = f'../{HERO_MON_DIR}/{pid}.png', ' has-mon'
    elif kind == 'logo':
        src, cls = f'../{val}', ' has-logo'
    else:
        src, cls = f'../{val}', ' has-banner'
    eager = ' loading="eager" fetchpriority="high"' if index < 3 else ' loading="lazy"'
    return (f'<span class="ev-hero-thumb{cls}" aria-hidden="true">'
            f'<img src="{src}" alt="" width="48" height="48"{eager} decoding="async"'
            f' referrerpolicy="no-referrer"'
            f' onerror="this.hidden=true;this.parentNode.classList.add(&#39;is-emoji&#39;)">'
            f'<span class="ev-hero-fb">{emoji}</span></span>')


def hero_block(events, now, live_count):
    cards = hero_cards(events, now)
    if not cards:
        return ''
    items = []
    for i, e in enumerate(cards):
        pid = e['id']
        label, hot = hero_pill(e, now)
        _, emoji, _, meta_desc = PAGE_META[pid]
        tags = e.get('tags') or []
        line = ' · '.join(tags[:2]) if tags else meta_desc.split('·')[-1].strip()
        hidden = '' if i < HERO_VISIBLE else ' hidden'
        items.append(
            f'<a class="ev-hero-card" href="{pid}.html"{hidden}'
            f' data-start="{e["start"] or ""}" data-end="{e["end"] or ""}">'
            f'<span class="ev-hero-pill{" is-today" if hot else ""}">{label}</span>'
            f'<span class="ev-hero-row">{hero_thumb(pid, emoji, i)}'
            f'<span class="ev-hero-body"><span class="ev-hero-name">{esc(e["title"])}</span>'
            f'<span class="ev-hero-when">{hero_when(e)}</span></span></span>'
            f'<span class="ev-hero-line">{esc(line)}</span>'
            f'<span class="ev-hero-cta">상세 일정 보기 <span aria-hidden="true">→</span></span></a>')
    quick = ''.join(f'<a href="{h}">{t}</a>' for h, t in QUICK_LINKS)
    return (f'<section class="ev-hero" id="ev-hero" aria-labelledby="ev-hero-title">'
            f'<div class="ev-hero-head"><h2 class="ev-hero-title" id="ev-hero-title">오늘 꼭 챙길 이벤트</h2>'
            f'<span class="ev-hero-date">{mdw(now)} 기준 · KST</span></div>'
            f'<div class="ev-hero-grid">{"".join(items)}</div>'
            f'<div class="ev-quick" aria-label="자주 찾는 기능">{quick}</div>'
            f'<p class="ev-hero-note">날짜가 바뀌면 이 카드는 그날 기준으로 다시 골라 보여 준단다. '
            f'지금 진행 중인 {live_count}개 일정은 <a href="#ev-live-table">아래 표</a>에서 종료 시각까지 볼 수 있구나.</p>'
            f'</section>')


def page_order_for_hub(by_id, now=None):
    """허브 상세 페이지 카드 순서 — 진행 중·곧 시작 페이지를 먼저, 지난 페이지는 뒤로."""
    live, past = [], []
    for pid in PAGE_ORDER:
        ev = by_id.get(pid)
        (past if ev is not None and state_of(ev, now) == 'past' else live).append(pid)
    return live + past


# ────────────────────────────── 이벤트 허브 ──────────────────────────────

def build_hub(data, events, by_id):
    now = BUILD
    live = [e for e in events if state_of(e) == 'now']
    live.sort(key=lambda e: (-(e.get('priority') or 0), dt(e['end'])))
    week_end = datetime(now.year, now.month, now.day, tzinfo=KST) + timedelta(days=7)
    week = sorted([e for e in events if state_of(e) != 'past' and dt(e['start']) and
                   now < dt(e['start']) < week_end], key=lambda e: dt(e['start']))
    soon = sorted([e for e in events if state_of(e) == 'soon' and dt(e['start']) < week_end + timedelta(days=14)],
                  key=lambda e: dt(e['start']))

    title = f'포켓몬고 이벤트 일정 — 진행 중·곧 시작 총정리 | {SITE_NAME}'
    desc = (f'{mdw(now)} 기준 포켓몬고 이벤트 일정. 진행 중인 {len(live)}개 일정과 이번 주·곧 시작 일정, '
            '1월 이벤트 총정리와 이벤트별 상세 페이지를 한 곳에 모았단다.')
    url = f'{SITE}/events/'

    body = article_head(
        'EVENT HUB · 이벤트 일정',
        '포켓몬고 이벤트 일정 — 진행 중·곧 시작 한눈에',
        f'{BUILD_DATE} 기준 · 한국 시간(KST)',
        '지금 열려 있는 일정과 곧 시작하는 일정을 시간순으로 모았단다.\n'
        '날짜를 눌러 상세 페이지로 들어가면 보너스·등장 포켓몬·준비물까지 볼 수 있단다.',
        [f'🗓 {BUILD_DATE} 기준', f'진행 중 {len(live)}개', '한국 시간(KST)'],
    )

    # 첫 화면: 표보다 먼저 누를 수 있는 '오늘 꼭 챙길 이벤트' 카드
    body += hero_block(events, now, len(live))

    rows = []
    for e in live:
        rows.append([f'{esc(e["badge"] or "일정")}', esc(e['title']), period(e, short=True),
                     f'{md(dt(e["end"]))} {hm(dt(e["end"]))}까지'])
    if rows:
        body += table('지금 진행 중인 일정', ['구분', '일정', '기간', '종료'], rows, fig_id='ev-live-table')

    rows = []
    for e in week:
        rows.append([f'{mdw(dt(e["start"]))}', f'{hm(dt(e["start"]))}~{hm(dt(e["end"]))}'
                     if dt(e['start']).date() == dt(e['end']).date() else f'{md(dt(e["end"]))}까지',
                     esc(e['title']), esc(e['badge'] or '')])
    if rows:
        body += table('이번 주 (7일 안에 시작)', ['시작', '시간', '일정', '구분'], rows)

    rows = []
    for e in soon:
        if e in week:
            continue
        rows.append([f'{mdw(dt(e["start"]))}', esc(e['title']), esc(e['badge'] or '')])
    if rows:
        body += table('그다음 2주', ['시작', '일정', '구분'], rows)

    cards = ''.join(
        f'<a class="gr-card" href="{pid}.html"><span class="gr-top"><span class="gr-no">{PAGE_META[pid][0]}</span>'
        f'<span class="gr-emoji" aria-hidden="true">{PAGE_META[pid][1]}</span>'
        f'<span class="gr-title">{esc(PAGE_META[pid][2])}</span>'
        f'<span class="gr-state is-{state_of(by_id[pid])}">{STATE_KO[state_of(by_id[pid])]}</span></span>'
        f'<span class="gr-desc">{esc(PAGE_META[pid][3])}</span>'
        f'<span class="gr-go">자세히 보기 <span aria-hidden="true">→</span></span></a>'
        for pid in page_order_for_hub(by_id))
    body += (f'<section class="guide-related" aria-labelledby="ev-pages"><h2 id="ev-pages">이벤트별 상세 페이지</h2>'
             f'<p class="gr-lead">진행 중·곧 시작하는 이벤트부터 먼저 보여 주고, 지난 달 페이지는 아래에 남겨 둔단다.</p>'
             f'<div class="gr-grid">{cards}</div></section>')

    body += ('<section class="guide-tools" aria-labelledby="ev-hub-tools"><h2 id="ev-hub-tools">월별·전체 일정</h2>'
             '<div class="guide-tool-grid">'
             f'<a class="guide-tool" href="2027-01.html"><span class="guide-tool-label">2027년 1월 총정리</span>'
             '<span class="guide-tool-desc">새해 2027·나무지기 CD 클래식·카르본 CD·눈여아 레이드 데이</span>'
             '<span class="guide-tool-go">바로 가기 <span aria-hidden="true">→</span></span></a>'
             f'<a class="guide-tool" href="2026-12.html"><span class="guide-tool-label">2026년 12월 총정리</span>'
             '<span class="guide-tool-desc">날짜별 일정·레이드 로테이션·연말 이벤트</span>'
             '<span class="guide-tool-go">바로 가기 <span aria-hidden="true">→</span></span></a>'
             '<a class="guide-tool" href="/#events"><span class="guide-tool-label">실시간 일정 카운트다운</span>'
             '<span class="guide-tool-desc">다음 일정까지 남은 시간을 초 단위로</span>'
             '<span class="guide-tool-go">바로 가기 <span aria-hidden="true">→</span></span></a>'
             '<a class="guide-tool" href="/#raids"><span class="guide-tool-label">레이드 카운터</span>'
             '<span class="guide-tool-desc">보스별 약점·추천 딜러 TOP 6</span>'
             '<span class="guide-tool-go">바로 가기 <span aria-hidden="true">→</span></span></a>'
             '</div></section>')
    body += fineprint(' 이 페이지의 진행 중·곧 시작 목록은 생성 시점 기준이니, 오늘의 정확한 남은 시간은 홈 일정 탭에서 확인하렴.')
    body += HERO_SCRIPT

    crumb = ('<a href="/">홈</a><span aria-hidden="true">›</span><span>이벤트 일정</span>')
    head_html = head(title, desc, '포켓몬고 이벤트, 포켓몬고 일정, 포켓몬고 1월 이벤트, 포켓몬고 진행 중 이벤트, 포켓몬고 커뮤니티 데이, 포켓몬고 스포트라이트',
                     url, [('홈', SITE + '/'), ('이벤트 일정', url)],
                     og_title='포켓몬고 한국 시간 일정 — 이번 주 이벤트·레이드·스포트라이트 아워',
                     og_image='assets/og-events-20261228.jpg',
                     og_alt='포켓몬고 한국 시간 일정 — 이번 주 이벤트·레이드·스포트라이트 아워')
    head_html += HERO_STYLE
    return shell(head_html, crumb, body, current='eventhub', back_href='/#events', back_label='← 일정 탭으로')


# ────────────────────────────── 2026년 12월 총정리 ──────────────────────────────

MONTH_COPY = {
    (2026, 12): dict(
        desc_tail=('레이드 로테이션, 스포트라이트 아워, 맥스 먼데이, 커뮤니티 데이와 연말 이벤트까지 '
                   '한국 시간 기준으로 한 장에 모았단다.'),
        intro=('12월에 열리는 포켓몬고 일정을 날짜별로 모았단다.\n'
               '스포트라이트·레이드 아워 같은 한 시간짜리 일정부터 연말 메인 이벤트까지, 놓치면 아쉬운 것만 골라 정리했단다.'),
        key_title='12월 한눈에 보기',
        key_items=[
            '<strong>연말 메인 이벤트</strong> — 윈터 홀리데이(12/22~28), 새해 2027(12/29~1/4)',
            '<strong>이달의 큰 날</strong> — 12월 커뮤니티 데이(12/12~13), 아머드 뮤츠 레이드 데이(12/19)',
            '<strong>매주 반복</strong> — 스포트라이트 아워(목 18~19시), 레이드 아워, 맥스 먼데이(월)',
            '<strong>레이드 로테이션</strong> — 챔피언스 5성 8종(12/9~15) → 칠색조·메가무장조(12/16~22) → 루기아·메가얼음귀신(12/23~29)',
        ],
        tools_title='12월 일정과 함께 쓰는 도구',
        powerup_desc='연말에 모은 모래로 강화 계획',
        keywords=('포켓몬고 12월 이벤트, 포켓몬고 12월 일정, 포켓몬고 이벤트 일정, 포켓몬고 커뮤니티 데이, '
                  '포켓몬고 스포트라이트 아워, 포켓몬고 레이드 일정'),
        next_line='연말에 패스와 별의모래를 어떻게 쓸지 정할 때 같이 보렴.',
    ),
    (2027, 1): dict(
        desc_tail=('새해 2027, 나무지기 커뮤니티 데이 클래식, 윈터 마라톤: 워밍업, 카르본 커뮤니티 데이와 '
                   '레이드 로테이션을 한국 시간 기준으로 한 장에 모았단다.'),
        intro=('1월에 열리는 포켓몬고 일정을 날짜별로 모았단다.\n'
               '새해 이벤트와 나무지기 커뮤니티 데이 클래식으로 시작해, 카르본 커뮤니티 데이와 맥스배틀 데이까지 한 장에 정리했단다.'),
        key_title='1월 한눈에 보기',
        key_items=[
            '<strong>새해·메인 이벤트</strong> — 새해 2027(12/29~1/4), 윈터 마라톤: 워밍업(1/5~11), Gone Fishing(1/19~25)',
            '<strong>이달의 큰 날</strong> — 나무지기 커뮤니티 데이 클래식(1/2), 눈여아 슈퍼 메가 레이드 데이(1/9), '
            '카르본 커뮤니티 데이(1/16), 거다이맥스 인텔리레온 재개최(1/17), 거다이맥스 스트린더 맥스배틀 데이(1/23)',
            '<strong>매주 반복</strong> — 스포트라이트 아워(목 18~19시), 레이드 아워(수 18~19시), 맥스 먼데이(월)',
            '<strong>레이드 로테이션</strong> — 메가라티오스(1/6~12) → 메가라티아스(1/13~19) → '
            '라이코·앤테이·스이쿤·메가입치트(1/20~26) → 레시라무·메가강철톤(1/27~2/2)',
            '<strong>그림자 레이드</strong> — 그림자 펄기아(1/6~2/2)',
        ],
        tools_title='1월 일정과 함께 쓰는 도구',
        powerup_desc='이번 달에 모은 모래로 강화 계획',
        keywords=('포켓몬고 1월 이벤트, 포켓몬고 1월 일정, 포켓몬고 새해 2027, 포켓몬고 커뮤니티 데이, '
                  '포켓몬고 카르본, 포켓몬고 레이드 일정'),
        next_line='이번 달에 이어지는 다음 달 일정을 미리 봐 두렴.',
        raid_title=True,
    ),
}


def build_month(data, events, by_id, year=2026, month=12):
    key = f'{year}-{month:02d}'
    copy = MONTH_COPY.get((year, month)) or MONTH_COPY[(2026, 12)]
    in_month = [e for e in events if overlaps_month(e, year, month)]
    day_events = sorted(in_month, key=lambda e: (dt(e['start']) or dt(e['end'])))
    days = days_of_month(year, month)

    title = f'{year}년 {month}월 포켓몬 GO 이벤트 일정 총정리 | {SITE_NAME}'
    desc = f'{year}년 {month}월 포켓몬고 일정을 날짜별로 정리했단다. ' + copy['desc_tail']
    url = f'{SITE}/events/{key}.html'

    body = article_head(
        'EVENT CALENDAR · 월간 일정',
        f'{year}년 {month}월 포켓몬 GO 이벤트 일정 총정리',
        f'{year}/{month:02d}/01 ~ {year}/{month:02d}/{len(days):02d} (KST)',
        copy['intro'],
        [f'🗓 {BUILD_DATE} 기준', f'일정 {len(in_month)}개', '한국 시간(KST)'],
    )

    # 1) 이번 달 요약
    body += ('<div class="gkey"><p class="gkey-title">' + copy['key_title'] + '</p><ul>'
             + ''.join(f'<li>{t}</li>' for t in copy['key_items']) + '</ul></div>')

    # 2) 날짜별 표 — 그날 시작하거나 하루짜리인 일정
    rows = []
    for d in days:
        items = []
        for e in day_events:
            s = dt(e['start']) or dt(e['end'])
            same_day = s.date() == d.date()
            single = dt(e['start']) and dt(e['start']).date() == dt(e['end']).date()
            if single and same_day:
                items.append(f'{hm(s)} {esc(e["title"])}')
            elif same_day and e['category'] not in ('gbl',):
                if e['start'] is None:
                    items.append(f'{hm(s)} 종료 · {esc(e["title"])}')
                else:
                    items.append(f'{hm(s)} 시작 · {esc(e["title"])}')
        if items:
            rows.append([f'{md(d)}({WEEKDAY[d.weekday()]})', '<br>'.join(items)])
    body += sec('ev-calendar', '날짜별 주요 일정',
                para('그날 시작하는 일정과 하루짜리 일정만 모았단다. 여러 날 이어지는 일정은 아래 표에서 기간으로 확인하렴.')
                + table(f'{year}년 {month}월 날짜별 일정', ['날짜', '일정'], rows))

    # 3) 레이드 로테이션
    rows = []
    for e in day_events:
        if e['category'] != 'raid':
            continue
        if e['start'] and dt(e['end']) - dt(e['start']) <= timedelta(hours=24):
            continue  # 레이드 아워·레이드 데이는 '한 시간·하루 일정' 표에서 다룬다
        b = boss_of(data, e['boss']) if e.get('boss') else None
        if b:
            if copy.get('raid_title'):
                # 1월처럼 보스 이름과 일정 제목이 다를 때(영물 트리오·메가·그림자)는 일정 제목을 보여 준다.
                # 보스 공략 페이지가 다른 로테이션(메가·그림자)을 다루는 경우에는 링크를 달지 않는다.
                label = esc(e['title'])
                link_ok = not ((e['title'].startswith('메가') and not b['kr'].startswith('메가')) or
                               ('그림자' in e['title'] and '그림자' not in b['kr']))
                name_html = f'<a href="../raid/{b["id"]}.html">{label}</a>' if link_ok else label
            else:
                name_html = f'<a href="../raid/{b["id"]}.html">{esc(b["kr"])}</a>'
            rows.append([span(e),
                         name_html + f'<span class="gsub">{esc(e.get("badge") or b["tier"])}</span>',
                         f'{boss_weak_txt(data, b)}'
                         f'<span class="gsub">Lv.20 CP {boss_cp(data, b)}</span>'])
        elif e['id'] in PAGE_META:
            rows.append([span(e),
                         f'<a href="{e["id"]}.html">{esc(e["title"])}</a>',
                         f'<span class="gsub">보스별 상이 · 상세 페이지에서 확인</span>'])
        else:
            # 보스 공략 페이지가 아직 없는 레이드 — 일정 설명의 둘째 줄(약점 안내)을 그대로 적는다
            lines = (e.get('desc') or '').split('\n')
            note = f'<span class="gsub">{esc(lines[1])}</span>' if len(lines) > 1 and lines[1] else '—'
            rows.append([span(e), esc(e['title']), note])
    body += sec('ev-raids', f'{month}월 레이드 로테이션',
                para('5성·메가·그림자 레이드만 모았단다. 표의 약점과 포획 CP는 Lv.20 기준 최저(개체값 10/10/10)~100%(15/15/15) 범위이니, '
                     '보스 이름을 누르면 카운터 TOP 6까지 볼 수 있단다.')
                + table(f'{year}년 {month}월 레이드 로테이션', ['기간', '보스', '약점 · Lv.20 CP'], rows))

    # 4) 한 시간·하루 일정 (스포트라이트·레이드 아워·맥스 먼데이·레이드 데이)
    rows = []
    for e in day_events:
        if e['category'] not in ('spotlight', 'max') and not (e['category'] == 'raid' and
                                                              dt(e['start']) and dt(e['start']).date() == dt(e['end']).date()):
            continue
        when = (f'{mdw(dt(e["start"]))} {hm(dt(e["start"]))}~{hm(dt(e["end"]))}'
                if dt(e['start']) else mdw(dt(e['end'])))
        bonus = ' · '.join(e.get('bonuses') or [])
        if not bonus:
            if e['category'] == 'raid':
                bonus = ('모든 체육관이 그 보스로 교체' if e.get('boss')
                         else '보스와 세부 내용은 아직 공개되지 않았단다')
            else:
                first_tip = (e.get('tip') or '').split('\n')[0]
                bonus = esc(first_tip) if first_tip else '—'
        rows.append([when, esc(e['title']), esc(e['badge'] or ''), bonus])
    body += sec('ev-hours', '스포트라이트·레이드 아워·맥스 먼데이',
                para('한 시간이나 하루만 열리는 일정이란다. 날짜와 시간을 그대로 적어 두고, 별의조각·향로는 시작 직전에 켜렴.')
                + table('한 시간·하루 일정', ['날짜 · 시간', '일정', '구분', '보너스'], rows))

    # 5) 시즌·메인 이벤트
    rows = []
    for e in day_events:
        if e['category'] != 'event':
            continue
        summary = (e.get('bonuses') or [(e.get('desc') or '').split('\n')[0]])[0]
        if e['start'] and dt(e['start']).date() == dt(e['end']).date():
            when = mdw(dt(e['start']))
        else:
            when = span(e)
        title_html = (f'<a href="{e["id"]}.html">{esc(e["title"])}</a>' if e['id'] in PAGE_META
                      else esc(e['title']))
        rows.append([when, title_html, esc(summary)])
    body += sec('ev-main', f'{month}월 시즌·메인 이벤트',
                para('한 주 이상 이어지는 큰 일정이란다. 기간이 길어서 잊기 쉬우니, 시작일과 종료일을 같이 적어 두렴.')
                + table(f'{year}년 {month}월 시즌·메인 이벤트', ['기간', '일정', '내용'], rows))

    # 6) 배틀리그 주간
    rows = []
    for e in day_events:
        if e['category'] != 'gbl':
            continue
        rows.append([span(e), esc(e['title'])])
    body += sec('ev-gbl', '배틀리그 주간 로테이션',
                para('배틀리그는 매주 수요일 06:00(KST)에 리그가 바뀐단다. 컵이 바뀌면 파티도 다시 짜야 하니, '
                     '주 시작에 한 번씩 확인하렴.')
                + table(f'{year}년 {month}월 배틀리그 주간', ['기간', '리그 · 컵'], rows)
                + para('슈퍼리그 1,500 · 하이퍼리그 2,500 개체값이 고민되면 티어 탭의 '
                       '<a href="/#tier">배틀리그 TOP 30 · 내 파티 진단</a>을 써 보렴.'))

    # 7) 다음 달 미리보기
    ny, nm = (year + 1, 1) if month == 12 else (year, month + 1)
    next_events = [e for e in events if e['category'] != 'gbl' and e['start'] and
                   dt(e['start']).year == ny and dt(e['start']).month == nm]
    next_events.sort(key=lambda e: dt(e['start']))
    rows = [[f'{mdw(dt(e["start"]))}', esc(e['title']), esc(e.get('badge') or '')] for e in next_events]
    carried = [e for e in events if e['category'] != 'gbl' and overlaps_month(e, ny, nm) and
               (e['start'] is None or (dt(e['start']).year, dt(e['start']).month) == (year, month))
               and dt(e['end']) >= datetime(ny, nm, 1, tzinfo=KST)]
    carried.sort(key=lambda e: dt(e['end']))
    carried_txt = ', '.join(f'{esc(e["title"])}(~{md(dt(e["end"]))})' for e in carried)
    body += sec('ev-next', f'다음 달({ny}년 {nm}월) 미리보기',
                para(f'{month}월 말에 이어지는 {nm}월 일정이란다. ' + copy['next_line'])
                + table(f'{ny}년 {nm}월에 시작하는 일정', ['시작', '일정', '구분'], rows)
                + (para(f'{month}월에 시작해 {nm}월까지 이어지는 일정도 있단다 — ' + carried_txt + '. '
                        '계획을 세울 때 같이 놓고 보렴.') if carried_txt else '')
                + warn('예정 일정은 바뀔 수 있단다',
                       f'{nm}월 이후 일정은 공지 기준이란다. 확정되면 홈 일정 탭에 먼저 올라오니, 날짜가 가까워지면 다시 확인하렴.'))

    # 8) 상세 페이지
    month_pids = [pid for pid in PAGE_ORDER if pid in by_id and overlaps_month(by_id[pid], year, month)]
    cards = ''.join(
        f'<a class="gr-card" href="{pid}.html"><span class="gr-top"><span class="gr-no">{PAGE_META[pid][0]}</span>'
        f'<span class="gr-emoji" aria-hidden="true">{PAGE_META[pid][1]}</span>'
        f'<span class="gr-title">{esc(PAGE_META[pid][2])}</span></span>'
        f'<span class="gr-desc">{esc(PAGE_META[pid][3])}</span>'
        f'<span class="gr-go">자세히 보기 <span aria-hidden="true">→</span></span></a>'
        for pid in month_pids)
    body += (f'<section class="guide-related" aria-labelledby="ev-pages"><h2 id="ev-pages">이달의 이벤트 상세 페이지</h2>'
             f'<p class="gr-lead">표만으로는 부족한 보너스·준비물은 이벤트별 페이지에 따로 정리했단다.</p>'
             f'<div class="gr-grid">{cards}</div></section>')

    body += tools_block(copy['tools_title'], [
        ('/#events', '실시간 일정 카운트다운', '다음 일정까지 남은 시간을 초 단위로'),
        ('/#raids', '레이드 카운터 열기', '이번 주 보스 약점과 추천 딜러'),
        ('/#powerup', '육성 계산기 열기', copy['powerup_desc']),
    ])
    body += fineprint(' 일정 원문은 LeekDuck 캘린더를 대조했단다.')
    body += source_line([e for e in day_events if e.get('source')][:6])

    crumb = ('<a href="/">홈</a><span aria-hidden="true">›</span><a href="/events/">이벤트 일정</a>'
             f'<span aria-hidden="true">›</span><span>{year}년 {month}월</span>')
    head_html = head(title, desc, copy['keywords'], url,
                     [('홈', SITE + '/'), ('이벤트 일정', SITE + '/events/'), (f'{year}년 {month}월', url)])
    return shell(head_html, crumb, body, current='eventhub', back_href='/events/', back_label='← 이벤트 일정으로')


# ────────────────────────────── 사이트맵 ──────────────────────────────

def update_sitemap(path, url_rows):
    src = open(path, encoding='utf-8').read()
    blocks = re.findall(r'  <url>\n(.*?)  </url>\n', src, re.S)
    keep, raid = [], []
    for body in blocks:
        hit = re.search(r'<loc>(.*?)</loc>', body)
        loc = hit.group(1).strip() if hit else ''
        if not loc:
            continue
        if '/events/' in loc:
            continue
        (raid if '/raid/' in loc else keep).append(body)
    ev_blocks = ''.join(
        '  <url>\n'
        f'    <loc>{loc}</loc>\n'
        f'    <lastmod>{mod}</lastmod>\n'
        f'    <changefreq>{freq}</changefreq>\n'
        f'    <priority>{prio}</priority>\n'
        '  </url>\n' for loc, mod, freq, prio in url_rows)
    total = len(keep) + len(raid) + len(url_rows)
    header = ('<?xml version="1.0" encoding="UTF-8"?>\n'
              f'<!-- {SITE_NAME} (포켓몬고 허브) — {SITE}/\n'
              f'     정적 페이지 {len(keep) + len(url_rows)} + 레이드 {len(raid)} = 총 {total}개 URL.\n'
              '     정적 페이지 항목은 기존 sitemap.xml 값을 그대로 두고, 레이드 항목만 tools/build_raid_pages.py 가,\n'
              '     이벤트 항목만 tools/build_event_pages.py 가 다시 만든다. -->\n'
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    out = header
    for body in keep:
        out += '  <url>\n' + body + '  </url>\n'
    out += ev_blocks
    for body in raid:
        out += '  <url>\n' + body + '  </url>\n'
    out += '</urlset>\n'
    return out


def sitemap_rows():
    rows = [(f'{SITE}/events/', BUILD_DATE, 'daily', '0.9'),
            (f'{SITE}/events/2027-01.html', BUILD_DATE, 'daily', '0.9'),
            (f'{SITE}/events/{MONTH_KEY}.html', BUILD_DATE, 'daily', '0.9')]
    for pid in PAGE_ORDER:
        rows.append((f'{SITE}/events/{pid}.html', BUILD_DATE, 'weekly', '0.7'))
    return rows


# ────────────────────────────── 검사 ──────────────────────────────

def check_all(pages, sitemap_xml):
    problems = []
    href_re = re.compile(r'href="([^"]+)"')
    for name, html_text in pages.items():
        if html_text.count('<h1') != 1:
            problems.append(f'{name}: h1 이 {html_text.count("<h1")}개')
        if html_text.count('<title>') != 1:
            problems.append(f'{name}: title 태그 개수 이상')
        m = re.search(r'<link rel="canonical" href="([^"]+)"', html_text)
        if not m:
            problems.append(f'{name}: canonical 없음')
        if 'googletagmanager.com/gtag/js' not in html_text:
            problems.append(f'{name}: GA4 없음')
        if 'adsbygoogle.js' not in html_text:
            problems.append(f'{name}: 애드센스 없음')
        if 'application/ld+json' not in html_text:
            problems.append(f'{name}: JSON-LD 없음')
        for href in href_re.findall(html_text):
            if href.startswith(('http', '#', 'mailto:', 'data:')):
                continue
            path = href.split('#')[0].split('?')[0]
            if not path:
                continue
            if path.startswith('/'):
                base, rel = ROOT, path.lstrip('/')
            else:
                base, rel = os.path.dirname(os.path.join(ROOT, name)), path
            target = os.path.normpath(os.path.join(base, rel))
            if path.endswith('/'):
                target = os.path.join(target, 'index.html')
            rel_root = os.path.relpath(target, ROOT)
            if rel_root in pages:
                continue
            if not os.path.exists(target):
                problems.append(f'{name}: 깨진 내부 링크 {href}')
    # 사이트맵
    try:
        root = ET.fromstring(sitemap_xml)
    except ET.ParseError as exc:
        problems.append(f'sitemap.xml 해석 실패: {exc}')
        return problems
    ns = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
    locs = [u.findtext(ns + 'loc') for u in root.findall(ns + 'url')]
    if len(locs) != len(set(locs)):
        problems.append('sitemap.xml: 중복 URL 있음')
    for loc in locs:
        if not loc.startswith(SITE + '/'):
            problems.append(f'sitemap.xml: 사이트 밖 URL {loc}')
            continue
        rel = loc[len(SITE) + 1:]
        target = os.path.join(ROOT, rel)
        if rel.endswith('/') or rel == '':
            target = os.path.join(target, 'index.html')
        rel_root = os.path.relpath(target, ROOT)
        if rel_root not in pages and not os.path.exists(target):
            problems.append(f'sitemap.xml: 파일이 없는 URL {loc}')
    for pid in PAGE_ORDER:
        if f'{SITE}/events/{pid}.html' not in locs:
            problems.append(f'sitemap.xml: 이벤트 URL 누락 {pid}')
    for mkey in (MONTH_KEY, '2027-01'):
        if f'{SITE}/events/{mkey}.html' not in locs:
            problems.append(f'sitemap.xml: 월간 페이지 URL 누락 {mkey}')
    return problems


# ────────────────────────────── 실행 ──────────────────────────────

def main(argv=None):
    ap = argparse.ArgumentParser(description='이벤트 정적 페이지 생성기')
    ap.add_argument('--check', action='store_true', help='파일을 쓰지 않고 검사만')
    args = ap.parse_args(argv)

    data = R.Data()
    # 허브의 '레이드 보스 N종' 문구는 build_raid_pages.raid_total_text() 가 BOSS_TOTAL 을 읽어 만든다.
    # 그 값은 build_raid_pages.main() 에서만 채워지므로, 이 스크립트만 돌릴 때 0종으로 찍히지 않게 여기서 채운다.
    R.BOSS_TOTAL = len(data.bosses)
    _GUIDES.update(data.guides)
    events_list = load_events()
    by_id = {e['id']: e for e in events_list}

    pages = {}
    for pid in PAGE_ORDER:
        title, desc, keywords, builder = PAGE_BUILDERS[pid]
        ev = by_id.get(pid)
        if ev is None:
            raise SystemExit(f'이벤트 데이터에 {pid} 가 없습니다')
        url = f'{SITE}/events/{pid}.html'
        body = builder(data, by_id)
        # 머리글 바로 아래에 '단톡방 요약 복사 · 카드 저장' 단추를 붙인다(문구·그림은 /js/event-share.js)
        body = body.replace('</header>', '</header>\n' + share_block(ev), 1)
        crumb = (f'<a href="/">홈</a><span aria-hidden="true">›</span><a href="/events/">이벤트 일정</a>'
                 f'<span aria-hidden="true">›</span><span>{esc(ev["title"])}</span>')
        head_html = head(title, desc, keywords, url,
                         [('홈', SITE + '/'), ('이벤트 일정', SITE + '/events/'), (ev['title'], url)])
        pages[f'events/{pid}.html'] = shell(head_html, crumb, body, current='eventhub',
                                           back_href='/events/', back_label='← 이벤트 일정으로')

    pages['events/index.html'] = build_hub(data, events_list, by_id)
    pages[f'events/{MONTH_KEY}.html'] = build_month(data, events_list, by_id)
    pages['events/2027-01.html'] = build_month(data, events_list, by_id, 2027, 1)

    sitemap_path = os.path.join(ROOT, 'sitemap.xml')
    sitemap_xml = update_sitemap(sitemap_path, sitemap_rows())

    if args.check:
        problems = check_all(pages, sitemap_xml)
        print(f'[check] 페이지 {len(pages)}개 · 사이트맵 {sitemap_xml.count("<url>")}개 URL')
        for p in problems:
            print('  - ' + p)
        return 1 if problems else 0

    os.makedirs(os.path.join(ROOT, 'events'), exist_ok=True)
    for name, html_text in pages.items():
        with open(os.path.join(ROOT, name), 'w', encoding='utf-8') as f:
            f.write(html_text)
    with open(sitemap_path, 'w', encoding='utf-8') as f:
        f.write(sitemap_xml)

    problems = check_all(pages, sitemap_xml)
    print(f'생성 완료: events/*.html {len(pages)}개 · 사이트맵 {sitemap_xml.count("<url>")} URL')
    for p in problems:
        print('  ! ' + p)
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())
