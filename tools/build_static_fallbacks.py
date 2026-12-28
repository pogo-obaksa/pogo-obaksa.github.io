#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""index.html 자바스크립트 전용 섹션의 정적 HTML 폴백 생성기 (2026-12-23)

허브 홈(index.html)의 첫 화면은 app.js 가 그려야 내용이 보인다.
크롤러·느린 모바일·자바스크립트를 실행하지 않는 크롤러가 빈 섹션을 보지 않도록,
생성 시점의 data/events.js · data/raids.js 기준으로 핵심 섹션의 HTML 을 index.html 안에
미리 채워 둔다. app.js 는 로드되면 지금처럼 같은 자리를 innerHTML 로 다시 그린다(동작 변화 없음).

채우는 자리 (index.html 안의 <!--fb:이름--> … <!--/fb:이름--> 사이)
  hero-label · hero-title · hero-timer · hero-sub · hero-progress(style) · hero-next
  week-range · week-grid
  ongoing-count · ongoing-list · ongoing-extra · upcoming-count · upcoming-list · upcoming-extra
  events-fineprint · fd-desc-raid · fd-desc-dex
  boss-grid · boss-past(숨김 해제) · boss-past-count · boss-past-grid
  guide-list   (첫 화면의 정적 공략 카드 목록을 그대로 복사)

사용법
  python3 tools/build_static_fallbacks.py              # index.html 갱신
  python3 tools/build_static_fallbacks.py --check      # 갱신이 필요한 자리만 보고 (파일은 안 씀)
  python3 tools/build_static_fallbacks.py --now 2026-12-23T23:00:00+09:00
"""

import argparse
import html
import os
import re
import sys
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from jsdata import read_literal  # noqa: E402

INDEX = os.path.join(ROOT, 'index.html')
KST = timezone(timedelta(hours=9))
CDN = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/'
PREVIEW_ONGOING = 3      # app.js ONGOING_PREVIEW
PREVIEW_UPCOMING = 4     # app.js UPCOMING_PREVIEW
WEEK_DOW = ['월', '화', '수', '목', '금', '토', '일']
WEEK_CATS = {
    'community': 'is-community',
    'spotlight': 'is-spotlight',
    'max': 'is-max',
    'raid': 'is-raid',
    'gbl': 'is-gbl',
    'event': 'is-event',
}
WEEK_ORDER = ['community', 'spotlight', 'max', 'raid', 'gbl', 'event']


def esc(text):
    return html.escape(str(text if text is not None else ''), quote=True)


def parse_iso(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value))
    except ValueError:
        return None


def mdhm(dt):
    return '%d/%d %02d:%02d' % (dt.month, dt.day, dt.hour, dt.minute)


def remain_text(delta):
    total = int(delta.total_seconds())
    if total <= 0:
        return '00:00:00'
    d, rem = divmod(total, 86400)
    h, rem = divmod(rem, 3600)
    m, s = divmod(rem, 60)
    clock = '%02d:%02d:%02d' % (h, m, s)
    return ('%d일 %s' % (d, clock)) if d > 0 else clock


def dday(start, now):
    if not start:
        return ''
    diff = (start.date() - now.date()).days
    if diff == 0:
        return 'D-DAY'
    return ('D-%d' % diff) if diff > 0 else ('D+%d' % abs(diff))


# ────────────────────────────── 데이터 ──────────────────────────────

def load_events():
    src = open(os.path.join(ROOT, 'data/events.js'), encoding='utf-8').read()
    raw = read_literal(src, 'EVENTS')
    meta = read_literal(src, 'HUB_META')
    out = []
    for row in raw:
        a = row['args']
        o = a[5] if len(a) > 5 and isinstance(a[5], dict) else {}
        out.append({
            'id': a[0], 'title': a[1], 'start': a[2], 'end': a[3], 'category': a[4],
            'badge': o.get('badge') or '', 'emoji': o.get('emoji') or '📅',
            'pokemonId': o.get('pokemonId') or None, 'icon': o.get('icon') or '',
            'thumb': o.get('thumb') or '', 'desc': o.get('desc') or '', 'tip': o.get('tip') or '',
            'priority': o.get('priority') or 0, 'boss': o.get('boss') or '',
            'tags': o.get('tags') or None, 'page': o.get('page') or '',
            'guideSlug': o.get('guideSlug') or '', 'tabLink': o.get('tabLink') or None,
        })
    return out, meta


def load_bosses():
    src = open(os.path.join(ROOT, 'data/raids.js'), encoding='utf-8').read()
    bosses = read_literal(src, 'BOSSES')
    top_src = open(os.path.join(ROOT, 'data/raid-counters.js'), encoding='utf-8').read()
    raid_top = read_literal(top_src, 'HUB_RAID_TOP')
    return bosses, raid_top


def load_dex_counts():
    base = read_literal(open(os.path.join(ROOT, 'data/pokedex.js'), encoding='utf-8').read(), 'HUB_POKEDEX')
    forms = []
    path = os.path.join(ROOT, 'data/pokedex-forms.js')
    if os.path.exists(path):
        forms = read_literal(open(path, encoding='utf-8').read(), 'HUB_DEX_FORMS') or []
    base_count = len([p for p in base if not p.get('b')])
    form_count = len(base) - base_count + len(forms)
    return base_count, form_count


def event_state(ev, now):
    s, e = parse_iso(ev['start']), parse_iso(ev['end'])
    if e is not None and now >= e:
        return 'past'
    if s is not None and now < s:
        return 'upcoming'
    return 'ongoing'


def boss_phase(b, now):
    s, e = parse_iso(b.get('start')), parse_iso(b.get('end'))
    if e is not None and now >= e:
        return 'past'
    if s is not None and now < s:
        return 'soon'
    if s is not None and e is not None:
        return 'rot' if b.get('rot') else 'now'
    return b.get('status') or 'ref'


# ────────────────────────────── 히어로 ──────────────────────────────

def hero_pick(events, now):
    best = None
    for ev in events:
        s, e = parse_iso(ev['start']), parse_iso(ev['end'])
        if s is not None and now < s:
            boundary, mode = s, 'start'
        elif e is not None and now < e:
            boundary, mode = e, 'end'
        else:
            continue
        gap = (boundary - now).total_seconds() * 1000
        score = gap - (ev['priority'] or 0) * 60000 * (3 if gap < 3 * 3600 * 1000 else 0)
        if best is None or score < best[0]:
            best = (score, ev, boundary, mode)
    return best


def next_upcoming(events, now, exclude_id, limit=3):
    items = []
    for ev in events:
        if exclude_id and ev['id'] == exclude_id:
            continue
        s = parse_iso(ev['start'])
        if s is None or s <= now:
            continue
        items.append((s, -(ev['priority'] or 0), ev))
    items.sort(key=lambda x: (x[0], x[1]))
    return items[:limit]


def hero_label_html():
    return '지금 가장 가까운 일정'


# ────────────────────────────── 이번 주 ──────────────────────────────

def week_days(now):
    d = now.astimezone(KST)
    monday = d.date() - timedelta(days=d.weekday())
    days = []
    for i in range(7):
        date = monday + timedelta(days=i)
        start = datetime(date.year, date.month, date.day, tzinfo=KST)
        days.append((date, start, i))
    return days


def week_day_events(events, day_start):
    day_end = day_start + timedelta(days=1)
    out = []
    for ev in events:
        s, e = parse_iso(ev['start']), parse_iso(ev['end'])
        if s is None and e is None:
            continue
        if s is None:
            s = datetime.min.replace(tzinfo=KST)
        if e is None:
            e = datetime.max.replace(tzinfo=KST)
        if s < day_end and e > day_start:
            out.append(ev)
    order = {c: i for i, c in enumerate(WEEK_ORDER)}
    out.sort(key=lambda ev: (order.get(ev['category'], 9), parse_iso(ev['start']) or datetime.min.replace(tzinfo=KST)))
    return out


def week_grid_html(events, now):
    days = week_days(now)
    today = now.date()
    cells = []
    for date, start, i in days:
        evs = week_day_events(events, start)
        cats, seen = [], set()
        for ev in evs:
            if ev['category'] not in seen and len(cats) < 4:
                seen.add(ev['category'])
                cats.append(ev['category'])
        dots = ''.join('<span class="wk-dot %s"></span>' % WEEK_CATS.get(c, 'is-event') for c in cats)
        is_today = date == today
        is_past = start + timedelta(days=1) <= now
        label = '%d월 %d일 %s요일 — 일정 %d개' % (date.month, date.day, WEEK_DOW[i], len(evs)) if evs else \
            '%d월 %d일 %s요일 — 일정 없음' % (date.month, date.day, WEEK_DOW[i])
        cls = 'week-cell' + (' is-today' if is_today else '') + (' is-past' if is_past else '')
        cells.append(
            '<button class="%s" type="button" data-week-day="%s" aria-label="%s"%s>'
            '<span class="wk-dow">%s</span>'
            '<span class="wk-date">%d</span>'
            '<span class="wk-dotrow">%s</span>'
            '<span class="wk-n">%s</span>'
            '</button>' % (
                cls, date.isoformat(), esc(label),
                ' aria-current="date"' if is_today else '',
                WEEK_DOW[i], date.day, dots or '<span class="wk-dot is-none"></span>',
                len(evs) if evs else '–',
            )
        )
    first, last = days[0][0], days[-1][0]
    rng = '%d/%d ~ %d/%d (KST)' % (first.month, first.day, last.month, last.day)
    return rng, ''.join(cells)


# ────────────────────────────── 일정 카드 ──────────────────────────────

def event_detail_href(ev):
    if ev.get('page'):
        return ev['page']
    if ev.get('guideSlug'):
        return 'guide/%s.html' % ev['guideSlug']
    tl = ev.get('tabLink')
    if isinstance(tl, dict) and tl.get('href'):
        return tl['href']
    return '/events/'


def event_card_static(ev, now, st):
    s, e = parse_iso(ev['start']), parse_iso(ev['end'])
    # 정적 폴백의 타이머 자리에는 초 단위 카운트다운 대신 기준 시각을 적는다
    # (스크립트를 다시 돌릴 때마다 분 단위로 달라지지 않게). app.js 가 불러오면 실제 카운트다운으로 바뀐다.
    if st == 'upcoming':
        time_text = mdhm(s) + ' 시작' + ((' · %s 종료' % mdhm(e)) if e else '')
        timer_text = mdhm(s) + ' 시작'
    elif st == 'ongoing':
        time_text = ((mdhm(s) + ' ~ ') if s else '') + ((mdhm(e) + ' 종료') if e else '종료 미정')
        timer_text = (mdhm(e) + ' 종료') if e else ''
    else:
        time_text = (mdhm(e) + ' 종료') if e else '종료'
        timer_text = '종료'
    dday_text = dday(s, now) if (st == 'upcoming' and s) else ('진행 중' if st == 'ongoing' else '종료')
    card_cls = 'event-card' + (' is-live' if st == 'ongoing' else '') + (' is-hot' if ev.get('hot') else '')
    badge_cls = 'event-badge' + (' is-live' if st == 'ongoing' else (' is-hot' if ev.get('hot') else ''))
    tags = ''
    if ev.get('tags'):
        tags = '<div class="event-tags">' + ''.join(
            '<span class="event-tag">%s</span>' % esc(t) for t in ev['tags']) + '</div>'
    tip = ('<p class="event-tip">%s</p>' % esc(ev['tip'])) if ev.get('tip') else ''
    href = event_detail_href(ev)
    return (
        '<article class="%s" data-event-id="%s">'
        '<div class="event-emoji" aria-hidden="true">%s</div>'
        '<div class="event-body">'
        '<div class="event-top">'
        '<span class="%s">%s</span>'
        '<span class="event-badge%s">%s</span>'
        '<a class="event-more" href="%s">자세히 <span aria-hidden="true">›</span></a>'
        '</div>'
        '<h4 class="event-title">%s</h4>'
        '%s'
        '<p class="event-desc">%s</p>'
        '<div class="event-foot">'
        '<span class="event-time">%s</span>'
        '<span class="event-timer%s" data-static-timer>%s</span>'
        '</div>'
        '%s'
        '</div>'
        '</article>'
    ) % (
        card_cls, esc(ev['id']), esc(ev['emoji']),
        badge_cls, esc(ev['badge'] or '일정'),
        ' is-live' if st == 'ongoing' else '', esc(dday_text),
        esc(href), esc(ev['title']), tags, esc(ev['desc']), esc(time_text),
        ' is-live' if st == 'ongoing' else '', esc(timer_text), tip,
    )


# ────────────────────────────── 레이드 보스 ──────────────────────────────

def boss_chip_static(b, phase, raid_top):
    top = raid_top.get(b['id']) or []
    top1 = ('<span class="bc-top1">1위 %s</span>' % esc(top[0].get('n', ''))) if (top and isinstance(top[0], dict) and top[0].get('n')) else ''
    is_ref = phase in ('past', 'ref')
    return (
        '<a class="boss-chip%s" href="raid/%s.html" data-boss="%s" data-phase="%s" style="text-decoration:none">'
        '<img src="%s%s.png" alt="" width="44" height="44" loading="lazy" onerror="this.style.visibility=\'hidden\'">'
        '<span class="bc-text">'
        '<span class="bc-name">%s</span>'
        '<span class="bc-tier">%s</span>'
        '%s'
        '</span>'
        '</a>'
    ) % (' is-ref' if is_ref else '', esc(b['id']), esc(b['id']), phase, CDN, b.get('dex'), esc(b['kr']), esc(b.get('tier', '')), top1)


def boss_sections(bosses, raid_top, now):
    groups = {'now': [], 'rot': [], 'soon': [], 'past': [], 'ref': []}
    for b in bosses:
        groups.setdefault(boss_phase(b, now), groups['ref']).append(b)
    groups['now'].sort(key=lambda b: parse_iso(b.get('end')) or datetime.max.replace(tzinfo=KST))
    groups['rot'].sort(key=lambda b: b.get('kr', ''))
    groups['soon'].sort(key=lambda b: parse_iso(b.get('start')) or datetime.max.replace(tzinfo=KST))
    groups['past'].sort(key=lambda b: parse_iso(b.get('end')) or datetime.min.replace(tzinfo=KST), reverse=True)

    parts = []
    if groups['now']:
        parts.append('<p class="boss-group-label is-now">지금 레이드 <span>%d</span></p>' % len(groups['now']))
        parts.extend(boss_chip_static(b, 'now', raid_top) for b in groups['now'])
    if groups['rot']:
        parts.append('<p class="boss-group-label is-soon">챔피언스 5성 로테이션 <span>%d</span>'
                     '<em>매일 06:00 교대 — 그날 열린 보스만 진행 중이란다</em></p>' % len(groups['rot']))
        parts.extend(boss_chip_static(b, 'rot', raid_top) for b in groups['rot'])
    if groups['soon']:
        parts.append('<p class="boss-group-label is-soon">곧 시작 <span>%d</span></p>' % len(groups['soon']))
        parts.extend(boss_chip_static(b, 'soon', raid_top) for b in groups['soon'])
    if not parts:
        parts.append('<p class="fineprint" style="grid-column:1/-1">지금 열린 레이드 보스가 없단다.<br>아래 지난 레이드에서 카운터를 확인하렴.</p>')
    rest = groups['past'] + groups['ref']
    past_parts = [boss_chip_static(b, boss_phase(b, now), raid_top) for b in rest]
    return ''.join(parts), len(rest), ''.join(past_parts)


# ────────────────────────────── index.html 채우기 ──────────────────────────────

MARK_RE = re.compile(r'(<!--fb:([a-zA-Z0-9_-]+)-->)(.*?)(<!--/fb:\2-->)', re.S)


def fill(index_html, blocks):
    """마커 사이를 blocks[name] 로 바꾼다. 마커가 없으면 그대로 두고 missing 에 담는다."""
    missing = []
    seen = set()

    def repl(m):
        name = m.group(2)
        if name not in blocks:
            missing.append(name)
            return m.group(0)
        seen.add(name)
        return m.group(1) + blocks[name] + m.group(4)

    out = MARK_RE.sub(repl, index_html)
    for name in blocks:
        if name not in seen:
            missing.append(name)
    return out, missing


def guide_list_from_home(index_html):
    """첫 화면의 정적 공략 카드 목록(#home-guides .guide-grid)을 그대로 꺼내 온다.

    2026-12-28 부터 #home-guides 는 <details> 요약 배너 안에 .guide-grid 를 접어 둔다.
    details 가 접혀 있어도 DOM 안의 .guide-grid 를 그대로 복사하므로 그대로 동작한다
    (banner 와 grid 사이의 들여쓰기·줄바꿈이 달라져도 찾도록 정규식으로 닫는 자리를 찾는다).
    """
    pos = index_html.find('<section class="home-guides"')
    if pos < 0:
        return ''
    start_tag = index_html.find('<div class="guide-grid">', pos)
    if start_tag < 0:
        return ''
    inner_start = start_tag + len('<div class="guide-grid">')
    m = re.search(r'</div>\s*<p class="home-guides-more"', index_html[inner_start:])
    if not m:
        return ''
    end = inner_start + m.start()
    return index_html[inner_start:end].strip('\n')


def build(index_html, now=None):
    now = now or datetime.now(KST)
    events, meta = load_events()
    bosses, raid_top = load_bosses()
    base_count, form_count = load_dex_counts()

    blocks = {}

    # ── 히어로
    pick = hero_pick(events, now)
    if pick:
        _, ev, boundary, mode = pick
        s, e = parse_iso(ev['start']), parse_iso(ev['end'])
        blocks['hero-label'] = '종료까지' if mode == 'end' else '시작까지'
        blocks['hero-title'] = esc(ev['title'])
        blocks['hero-timer'] = esc(mdhm(boundary) + (' 종료' if mode == 'end' else ' 시작'))
        sub = (esc(ev['badge']) + ' · ' if ev.get('badge') else '')
        sub += (mdhm(s) + ' ~ ' if s else '~ ') + (mdhm(e) if e else '종료 미정') + ' (KST)'
        blocks['hero-sub'] = sub
        if mode == 'end' and s and e and e > s:
            pct = max(0.0, min(100.0, (now - s).total_seconds() / (e - s).total_seconds() * 100))
        else:
            pct = 0.0
        blocks['hero-progress-style'] = 'width:%.1f%%' % pct
    else:
        blocks['hero-label'] = '지금 가장 가까운 일정'
        blocks['hero-title'] = '포켓몬고 허브 — 일정·도감·카운터'
        blocks['hero-timer'] = '일정 준비 중'
        blocks['hero-sub'] = ''
        blocks['hero-progress-style'] = 'width:0%'

    nxt = next_upcoming(events, now, pick[1]['id'] if pick else '', 3)
    blocks['hero-next'] = ''.join(
        '<li><span class="hn-when">%s</span><span class="hn-title">%s</span></li>' % (mdhm(s), esc(ev['title']))
        for s, _, ev in nxt)

    # ── 이번 주
    rng, week_html = week_grid_html(events, now)
    blocks['week-range'] = esc(rng)
    blocks['week-grid'] = week_html

    # ── 진행 중 / 곧 시작
    ongoing, upcoming, past = [], [], []
    for ev in events:
        st = event_state(ev, now)
        {'ongoing': ongoing, 'upcoming': upcoming, 'past': past}[st].append(ev)
    ongoing.sort(key=lambda ev: parse_iso(ev['end']) or datetime.max.replace(tzinfo=KST))
    upcoming.sort(key=lambda ev: parse_iso(ev['start']) or datetime.max.replace(tzinfo=KST))

    blocks['ongoing-count'] = str(len(ongoing))
    blocks['ongoing-list'] = ''.join(event_card_static(ev, now, 'ongoing') for ev in ongoing[:PREVIEW_ONGOING])
    # '더 보기'로 접히는 나머지 카드는 자바스크립트가 그릴 때만 보인다(버튼도 JS 로만 열린다).
    # 정적 폴백은 종이 한 장에 보이는 앞부분만 채우고, 숨은 목록은 비워 둬 문서 크기를 줄인다.
    blocks['ongoing-extra'] = ''
    blocks['upcoming-count'] = str(len(upcoming))
    blocks['upcoming-list'] = ''.join(event_card_static(ev, now, 'upcoming') for ev in upcoming[:PREVIEW_UPCOMING])
    blocks['upcoming-extra'] = ''

    blocks['events-fineprint'] = esc(
        '일정 최종 확인: %s · 출처: %s. %s' % (
            meta.get('verifiedAt', '-'), meta.get('verifiedFrom', ''), meta.get('disclaimer', '')))

    # ── 첫 화면 카드 설명
    now_b = [b for b in bosses if boss_phase(b, now) == 'now']
    rot_b = [b for b in bosses if boss_phase(b, now) == 'rot']
    soon_b = [b for b in bosses if boss_phase(b, now) == 'soon']
    if now_b:
        raid_desc = '지금 %d개 · 예정 %d개' % (len(now_b), len(soon_b))
    else:
        raid_desc = '예정 %d개 · 지금은 없음' % len(soon_b)
    if rot_b:
        raid_desc += ' · 로테이션 %d종' % len(rot_b)
    blocks['fd-desc-raid'] = esc(raid_desc)
    blocks['fd-desc-dex'] = esc('%s종%s 수록' % ('{:,}'.format(base_count), (' · 폼 %d' % form_count) if form_count else ''))

    # ── 레이드 보스 목록
    boss_html, past_n, past_html = boss_sections(bosses, raid_top, now)
    blocks['boss-grid'] = boss_html
    blocks['boss-past-count'] = '(%d)' % past_n if past_n else ''
    blocks['boss-past-grid'] = past_html

    # ── 공략 목록 (첫 화면 정적 카드 복사)
    blocks['guide-list'] = guide_list_from_home(index_html)

    return blocks


def apply_attrs(html_text, blocks, hero_style):
    """hero-progress style · boss-past hidden 속성 처리."""
    html_text = re.sub(r'(<span id="hero-progress")[^>]*(>)',
                       lambda m: '%s style="%s"%s' % (m.group(1), hero_style or 'width:0%', m.group(2)),
                       html_text, count=1)
    if blocks.get('boss-past-grid'):
        html_text = re.sub(r'<details class="boss-past" id="boss-past" hidden>',
                           '<details class="boss-past" id="boss-past">', html_text, count=1)
    else:
        html_text = re.sub(r'<details class="boss-past" id="boss-past">',
                           '<details class="boss-past" id="boss-past" hidden>', html_text, count=1)
    return html_text


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='갱신이 필요한지 보기만 한다 (파일은 안 씀)')
    ap.add_argument('--now', default='', help='기준 시각 (ISO, 예: 2026-12-23T23:00:00+09:00)')
    args = ap.parse_args(argv)

    now = datetime.fromisoformat(args.now) if args.now else datetime.now(KST)
    if now.tzinfo is None:
        now = now.replace(tzinfo=KST)

    src = open(INDEX, encoding='utf-8').read()
    blocks = build(src, now)
    hero_style = blocks.pop('hero-progress-style', 'width:0%')
    out, missing = fill(src, blocks)
    out = apply_attrs(out, blocks, hero_style)

    if missing:
        print('마커 없음: ' + ', '.join(missing))
    changed = out != src
    print('기준 시각 %s · hero=%s · 진행 중 %s · 곧 시작 %s · 레이드 now/rot/soon %s' % (
        now.isoformat(), blocks.get('hero-title', '')[:30], blocks.get('ongoing-count'),
        blocks.get('upcoming-count'), blocks.get('fd-desc-raid')))
    if args.check:
        print('변경 필요' if changed else '최신 상태')
        return 1 if changed else 0
    if changed:
        open(INDEX, 'w', encoding='utf-8').write(out)
        print('index.html 갱신 완료 (%d bytes → %d bytes)' % (len(src), len(out)))
    else:
        print('변경 없음')
    return 0


if __name__ == '__main__':
    sys.exit(main())
