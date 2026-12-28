#!/usr/bin/env python3
"""레이드 보스 정적 페이지 생성기 — raid/<보스id>.html · raid/index.html · sitemap.xml

왜 만드는가
  허브(app.js)는 레이드 탭에서 보스를 고르면 약점·날씨·카운터를 그려 주지만,
  검색엔진에는 "테오키스 약점" 같은 낱말로 잡힐 고유 주소가 없다.
  그래서 보스 33종마다 /raid/<id>.html 정적 페이지를 만들어
  약점·날씨 부스트·포획 CP·추천 카운터 TOP 6·팁을 글과 표로 담는다.
  (도감 1,024종을 페이지로 쪼개면 애드센스 '가치 낮은 콘텐츠' 위험이 커서,
   보스 33종처럼 내용이 실제로 다른 페이지만 만든다.)

읽는 데이터 (모두 브라우저용 JS 리터럴 — tools/jsdata.py 로 해석)
  data/raids.js         BOSSES · COUNTERS · MAX_TIPS
  data/raid-counters.js HUB_RAID_TOP (보스별 TOP 6, 없으면 타입 상성으로 계산)
  data/pokedex.js       HUB_POKEDEX (종족값·한글명)
  data/types.js         TYPES · CHART · WEATHER (18타입 상성표)
  data/cpm.js           HUB_CPM (레벨별 CPM)
  data/sprites.js       HUB_SPRITE_MAP (카운터 이름 → 도감번호)
  guide/*.html          공략 22편의 제목·요약(관련 공략 카드용)

쓰는 파일
  raid/<보스id>.html · raid/index.html · sitemap.xml

색인 규칙 (2026-12-16)
  기간이 끝난 옛 보스 페이지는 본문 틀이 서로 비슷해 검색에는 도움이 안 되고,
  '가치 낮은 콘텐츠' 비중만 올린다. 그래서 phase_of() 가 'past' 인 보스 페이지만
  <meta name="robots" content="noindex, follow"> 로 두고 sitemap.xml 에서도 뺀다.
  페이지 자체와 허브 안 버튼·통합 검색 이동은 그대로 살려 둔다.
  진행 중·예정·참고(ref) 보스는 지금처럼 index, follow 로 사이트맵에 남긴다.

사용법
  python3 tools/build_raid_pages.py            # 생성
  python3 tools/build_raid_pages.py --check    # 생성 결과만 확인 (파일은 안 씀)

포획 CP 계산
  CP = floor((A+IVa) * sqrt(D+IVd) * sqrt(S+IVs) * CPM^2 / 10)
  · 레이드 포획은 Lv.20(날씨 부스트 Lv.25) 고정. 일반 레이드는 개체값 하한 10/10/10,
    그림자 레이드는 6/6/6 이라 최저 CP 가 더 낮고 100% CP 는 같다.
  · 메가·다이맥스·거다이맥스 레이드에서 잡히는 건 기본 종이라 기본 종(폼)의 종족값으로
    계산한다. 도감(data/pokedex.js)에 없는 폼(테오키스 3폼·영물 폼·알로라 모래두지)은
    아래 FORM_STATS 값을 쓴다 — pogoapi.net pokemon_stats(2026-12) 기준.
  · 계산식과 종족값은 pogoapi.net 이 공개한 레이드 보스 CP 범위와 32종에서 일치하는 것을
    확인했다(남은 3종은 공개값이 없어 같은 식으로 계산).
"""

import argparse
import html
import json
import math
import os
import re
import sys
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsdata import read_literal  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://pogo-obaksa.github.io'
SITE_NAME = '오박사의 포켓몬 백과사전'
GA_ID = 'G-HXJPTGF30R'
ADSENSE_ID = 'pub-2879207392914466'
STYLES_V = '20261228d'
SEARCH_V = '20261229a'   # assets/site-search.js 판 (상단 돋보기 통합 검색)
KST = timezone(timedelta(hours=9))

# 레이드 페이지만의 작은 보정 — 보스 칩(.boss-chip)은 허브에서 한 줄 말줄임으로 쓰지만,
# 정적 페이지에서는 이름과 약점·CP를 두 줄까지 보여 줘야 해서 감춤을 풀어 준다.
PAGE_STYLE = '''  <style>
  .boss-chip .bc-name,.boss-chip .bc-tier,.boss-chip .bc-top1{white-space:normal;overflow:visible;text-overflow:clip;}
  .boss-chip .bc-text{flex:1 1 auto;line-height:1.35;}
  .ct-name{display:flex;align-items:flex-start;gap:6px;}
  .ct-name img{flex:0 0 auto;margin-top:1px;}
  .ct-body{display:flex;flex-direction:column;min-width:0;line-height:1.45;}
  .ct-body b{font-weight:800;color:#0F172A;}
  .gtable th,.gtable td{line-height:1.55;}
  .weather-chip.is-catch{background:#EAF6FF;border-color:#BFE0F5;}
  .wblock{margin:10px 0 4px;font-weight:800;color:#0F172A;}
  </style>'''

# 도감(data/pokedex.js)에 없는 폼의 종족값 (pogoapi.net pokemon_stats, 2026-12 기준)
FORM_STATS = {
    # 갑옷 뮤츠 — pogoapi.net pokemon_stats 'Mewtwo' form 'A' (182/278/214). 기본 뮤츠(300/182/214)와 다르다
    ('Mewtwo', 'Armored'): (182, 278, 214),
    ('Deoxys', 'Attack'): (414, 46, 137),
    ('Deoxys', 'Defense'): (144, 330, 137),
    ('Deoxys', 'Speed'): (230, 218, 137),
    ('Tornadus', 'Therian'): (238, 189, 188),
    ('Thundurus', 'Therian'): (295, 161, 188),
    ('Landorus', 'Therian'): (289, 179, 205),
    ('Sandshrew', 'Alola'): (125, 129, 137),
}

REGION_PREFIX = {
    'Alolan ': 'Alola',
    'Galarian ': 'Galarian',
    'Hisuian ': 'Hisuian',
    'Paldean ': 'Paldean',
}

STRIP_PREFIX = ('Mega ', 'Shadow ', 'Gigantamax ', 'Dynamax ', 'Primal ', 'Winter Attire ', 'Holiday ')

FORM_SUFFIX = ('Normal', 'Attack', 'Defense', 'Speed', 'Therian', 'Incarnate', 'Origin', 'Altered')

PHASE_TEXT = {'now': '진행 중', 'rot': '로테이션 중', 'soon': '곧 시작', 'past': '종료', 'ref': '참고'}

# 보스 정적 페이지 수 — 생성할 때 실제 보스 목록으로 채운다(문구의 '33종' 하드코딩 방지)
BOSS_TOTAL = 0


def raid_total_text():
    return f'레이드 보스 {BOSS_TOTAL}종'


# ────────────────────────────── 공통 유틸 ──────────────────────────────

def esc(text):
    return html.escape(str(text), quote=True)


def fmt_num(n):
    return f'{n:,}'


def has_final(word):
    """마지막 글자에 받침이 있는지. 괄호·구두점은 건너뛴다 ('테오키스 (노말 폼)' → '폼')."""
    w = re.sub(r'[\s)\]}"\'.,!?]+$', '', str(word))
    if not w:
        return False
    ch = w[-1]
    if '가' <= ch <= '힣':
        return (ord(ch) - 0xAC00) % 28 != 0
    if ch.isdigit():
        return ch in '0136780'
    return False


def josa(word, with_final, without_final):
    return with_final if has_final(word) else without_final


def josa_eun(word):
    return word + josa(word, '은', '는')


def parse_iso(text):
    if not text:
        return None
    try:
        return datetime.fromisoformat(text)
    except ValueError:
        return None


def phase_of(boss, now):
    start, end = parse_iso(boss.get('start')), parse_iso(boss.get('end'))
    if end is not None and now >= end:
        return 'past'
    if start is not None and now < start:
        return 'soon'
    if start is not None and end is not None:
        # rot: 하루 한 종만 열리는 로테이션 보스 — 동시 진행으로 보이지 않게 'rot'으로 둔다
        return 'rot' if boss.get('rot') else 'now'
    return boss.get('status') or 'ref'


def mult_label(m, none=0):
    # 면역이 걸렸어도 배율이 0.39·0.24일 때만 '무효'다.
    # 면역 + 약점 조합(예: 전기/비행의 땅)은 1.6 x 0.390625 = 0.625로 반감과 같은 배율이다.
    if none and m <= 0.4:
        return '무효'
    if m > 2.5:
        return '이중 약점'
    if m > 1.001:
        return '약점'
    if m > 0.99:
        return '보통'
    if m > 0.4:
        return '반감'
    return '이중 반감'


# ────────────────────────────── 데이터 ──────────────────────────────

class Data:
    def __init__(self, root=ROOT):
        self.root = root
        self.bosses = read_literal(self._src('data/raids.js'), 'BOSSES')
        self.counters = self._normalize_counters(read_literal(self._src('data/raids.js'), 'COUNTERS'))
        self.max_counters = read_literal(self._src('data/raids.js'), 'MAX_COUNTERS')
        self.max_tips = read_literal(self._src('data/raids.js'), 'MAX_TIPS')
        self.raid_top = read_literal(self._src('data/raid-counters.js'), 'HUB_RAID_TOP')
        self.dex = read_literal(self._src('data/pokedex.js'), 'HUB_POKEDEX')
        self.types = read_literal(self._src('data/types.js'), 'TYPES')
        self.chart = read_literal(self._src('data/types.js'), 'CHART')
        self.weather = read_literal(self._src('data/types.js'), 'WEATHER')
        self.cpm = read_literal(self._src('data/cpm.js'), 'HUB_CPM')
        self.sprite_map = read_literal(self._src('data/sprites.js'), 'HUB_SPRITE_MAP')

        self.by_type = {t['id']: t for t in self.types}
        self.dex_by_en = {}
        self.dex_by_id = {}
        for e in self.dex:
            self.dex_by_en.setdefault(e['e'], e)
            self.dex_by_id.setdefault(e['id'], e)
        self.guides = self._load_guides()

    def _src(self, rel):
        with open(os.path.join(self.root, rel), encoding='utf-8') as f:
            return f.read()

    @staticmethod
    def _normalize_counters(raw):
        """raids.js 의 C(kr,en,tier, fkr,fen,ftype, ckr,cen,ctype) 호출을 객체로 편다."""
        out = {}
        for atk_type, entries in raw.items():
            rows = []
            for e in entries:
                a = e['args']
                rows.append({
                    'kr': a[0], 'en': a[1], 'tier': a[2],
                    'fast': {'kr': a[3], 'en': a[4], 'type': a[5]},
                    'charged': {'kr': a[6], 'en': a[7], 'type': a[8]},
                })
            out[atk_type] = rows
        return out

    def _load_guides(self):
        """guide/*.html 에서 공략 메타(번호·이모지·제목·요약)를 읽는다.

        각 페이지 맨 아래 '공략 22편 전체 목록'(related-guides)에서 이 글의 항목을 찾으면
        번호·이모지·제목이 그대로 나온다. 요약은 meta description 을 쓴다.
        """
        out = {}
        base = os.path.join(self.root, 'guide')
        for name in sorted(os.listdir(base)):
            if not name.endswith('.html'):
                continue
            slug = name[:-5]
            src = open(os.path.join(base, name), encoding='utf-8').read()
            item = re.search(
                r'<li><a href="' + re.escape(slug) + r'\.html"[^>]*>'
                r'<span class="rel-no">(\d+)</span>'
                r'<span class="rel-title">(.*?)</span>'
                r'<span class="rel-emoji"[^>]*>([^<]+)</span>', src)
            title = re.search(r'<title>(.*?)\s*\|\s*' + re.escape(SITE_NAME) + r'</title>', src)
            desc = re.search(r'<meta name="description" content="(.*?)">', src)
            if not title:
                continue
            out[slug] = {
                'slug': slug,
                'no': int(item.group(1)) if item else 99,
                'title': html.unescape(item.group(2)) if item else html.unescape(title.group(1)),
                'desc': html.unescape(desc.group(1)) if desc else '',
                'emoji': item.group(3) if item else '📖',
            }
        return out

    # ── 타입 상성 (data/types.js 의 PGO.single·multi·defenseTable·weaknesses 이식) ──
    def single(self, atk, dfn):
        row = self.chart.get(atk)
        if not row:
            return 1.0
        if dfn in row['none']:
            return 0.390625          # 면역 = 반감(0.625) x 0.625
        if dfn in row['super']:
            return 1.6
        if dfn in row['weak']:
            return 0.625
        return 1.0

    def multi(self, atk, defs):
        m = 1.0
        for d in defs or []:
            m *= self.single(atk, d)
        return round(m * 1000) / 1000

    def none_count(self, atk, defs):
        row = self.chart.get(atk) or {}
        return sum(1 for d in (defs or []) if d in row.get('none', []))

    def defense_table(self, defs):
        rows = [{'type': t['id'], 'ko': t['ko'], 'color': t['color'],
                 'mult': self.multi(t['id'], defs),
                 'none': self.none_count(t['id'], defs)} for t in self.types]
        rows.sort(key=lambda r: (-r['mult'], r['ko']))
        return rows

    def weaknesses(self, defs):
        return [r for r in self.defense_table(defs) if r['mult'] > 1.001]

    def resistances(self, defs):
        return [r for r in self.defense_table(defs) if r['mult'] < 0.99]

    def weather_for(self, type_ids):
        return [w for w in self.weather if any(t in type_ids for t in w['types'])]

    def type_ko(self, tid):
        return self.by_type[tid]['ko'] if tid in self.by_type else tid

    def type_color(self, tid):
        return self.by_type[tid]['color'] if tid in self.by_type else '#6B7280'

    def type_text(self, tid):
        hexv = self.type_color(tid).replace('#', '')
        r, g, b = int(hexv[0:2], 16), int(hexv[2:4], 16), int(hexv[4:6], 16)

        def chan(c):
            c /= 255
            return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

        lum = 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b)
        return '#111827' if lum > 0.204 else '#ffffff'


# ────────────────────────────── 종족값·포획 CP ──────────────────────────────

def species_of(en_name):
    """'Mega Gengar' → ('Gengar','Normal',False) · 'Dynamax Alolan Sandshrew' → ('Sandshrew','Alola',True)"""
    name = en_name.strip()
    form, shadow = 'Normal', False
    m = re.search(r'\((.*?)\)\s*$', name)
    if m:
        inner = m.group(1).strip()
        if inner in FORM_SUFFIX:
            form = inner
        name = name[:m.start()].strip()
    changed = True
    while changed:
        changed = False
        if name.startswith('Shadow '):
            shadow, name, changed = True, name[len('Shadow '):], True
        if name.startswith('Armored '):
            form, name, changed = 'Armored', name[len('Armored '):], True
        for pre, reg in REGION_PREFIX.items():
            if name.startswith(pre):
                form, name, changed = reg, name[len(pre):], True
                break
        if changed:
            continue
        for pre in STRIP_PREFIX:
            if name.startswith(pre):
                name, changed = name[len(pre):], True
                break
    if form == 'Normal' and re.search(r'\s[XY]$', name):
        name = name[:-2].strip()
    return name, form, shadow


def base_stats(data, en_name):
    name, form, shadow = species_of(en_name)
    if (name, form) in FORM_STATS:
        return FORM_STATS[(name, form)], name, form, shadow
    entry = data.dex_by_en.get(name)
    if entry is None:
        for cand in (name.replace('-', ' '), name.split(' ')[0]):
            entry = data.dex_by_en.get(cand)
            if entry:
                break
    if entry is None:
        return None, name, form, shadow
    return (entry['a'], entry['d'], entry['s']), name, form, shadow


def cp_at(stats, iv, cpm):
    a, d, s = stats
    return int(math.floor((a + iv) * math.sqrt(d + iv) * math.sqrt(s + iv) * cpm * cpm / 10))


def catch_cp(data, boss):
    stats, name, form, shadow = base_stats(data, boss['en'])
    if stats is None:
        return None
    lo_iv = 6 if shadow else 10
    c20, c25 = float(data.cpm[20]), float(data.cpm[25])
    return {
        'l20_min': cp_at(stats, lo_iv, c20), 'l20_max': cp_at(stats, 15, c20),
        'l25_min': cp_at(stats, lo_iv, c25), 'l25_max': cp_at(stats, 15, c25),
        'shadow': shadow, 'iv_floor': lo_iv, 'species': name, 'form': form, 'stats': stats,
    }


# ────────────────────────────── 추천 카운터 ──────────────────────────────

def tier_weight(tier):
    return 1.0 if tier == 'S' else 0.93 if tier == 'A' else 0.86


def all_counters(data):
    seen, out = set(), []
    for key in data.counters:
        for c in data.counters[key]:
            if c['en'] in seen:
                continue
            seen.add(c['en'])
            out.append(c)
    return out


def compute_counters(data, boss, limit=6):
    """app.js 의 computeCounters() 이식 — data/raid-counters.js 에 없는 보스용."""
    defs = boss['types']
    scored = []
    for c in all_counters(data):
        eff_c = data.multi(c['charged']['type'], defs)
        eff_f = data.multi(c['fast']['type'], defs)
        scored.append({'c': c, 'eff': max(eff_c, eff_f), 'effC': eff_c,
                       'score': (eff_c * 1.0 + eff_f * 0.3) * tier_weight(c['tier'])})

    picks, used = [], set()

    weak_list = []
    for w in data.weaknesses(defs):
        best = max([x['score'] for x in scored if x['c']['charged']['type'] == w['type']] or [0])
        weak_list.append((w['type'], best))
    weak_list.sort(key=lambda t: -t[1])

    for wtype, _ in weak_list:
        if len(picks) >= limit:
            break
        cand = sorted([x for x in scored if x['c']['charged']['type'] == wtype and x['effC'] >= 1.5],
                      key=lambda x: -x['score'])
        n = 0
        for x in cand:
            if n >= 2 or len(picks) >= limit:
                break
            if x['c']['en'] in used:
                continue
            used.add(x['c']['en'])
            picks.append(x)
            n += 1

    for x in sorted([x for x in scored if x['c']['en'] not in used and x['eff'] >= 1.5],
                    key=lambda x: -x['score']):
        if len(picks) >= limit:
            break
        if x['c']['en'] in used:
            continue
        used.add(x['c']['en'])
        picks.append(x)

    if len(picks) < limit:
        neutral = [x for x in scored if x['c']['en'] not in used and 0.99 <= x['eff'] < 1.5]
        neutral.sort(key=lambda x: (-(x['c']['tier'] == 'S'), -x['score']))
        for x in neutral:
            if len(picks) >= limit:
                break
            if x['c']['en'] in used:
                continue
            used.add(x['c']['en'])
            picks.append(x)

    picks = sorted(picks[:limit], key=lambda x: -x['score'])
    return [{
        'n': p['c']['kr'], 'en': p['c']['en'], 'tag': p['c']['tier'] + '급', 't': [],
        'f': p['c']['fast']['kr'], 'fEn': p['c']['fast']['en'],
        'c': p['c']['charged']['kr'], 'cEn': p['c']['charged']['en'],
        'fe': 0, 'ce': 0, 'dps': None, 'eff': p['eff'], 'score': round(p['score'], 1),
    } for p in picks]


MAX_DMG_DIV = 336          # 40레벨·맥스무브 MAX 기준 공개 시뮬레이터 수치와 맞춘 계수
def max_move_power(form, level=3):
    arr = (350, 400, 450) if form in ('gmax', 'special') else (250, 300, 350)
    return arr[max(0, min(2, level - 1))]


def compute_max_counters(data, boss, limit=6):
    """app.js 의 computeMaxCounters() 이식 — 맥스배틀은 다이맥스·거다이맥스만 출전한다."""
    defs = boss['types']
    scored = []
    for c in data.max_counters:
        e = data.dex_by_id.get(c.get('dex'))
        if not e:
            continue
        mv = c['mv']
        form = c.get('form', 'dmax')
        power = max_move_power(form)
        stab = 1.2 if mv['type'] in (c.get('types') or []) else 1
        eff = data.multi(mv['type'], defs)
        dmg = e['a'] * power * stab * eff / MAX_DMG_DIV
        scored.append({
            'n': c['n'], 'tag': '거다이맥스' if form == 'gmax' else ('특수' if form == 'special' else '다이맥스'),
            't': list(c.get('types') or []), 'dex': c.get('dex'),
            'f': (c.get('fast') or {}).get('kr', ''), 'fEn': (c.get('fast') or {}).get('en', ''),
            'c': mv.get('en') or ('맥스무브(' + data.type_ko(mv['type']) + ')'),
            'cEn': '' if mv.get('en') else '', 'mvType': mv['type'], 'power': power,
            'eff': eff, 'dps': int(dmg), 'score': dmg,
        })
    scored.sort(key=lambda x: -x['score'])
    picks = [x for x in scored if x['eff'] >= 1.5]
    if len(picks) < limit:
        for x in scored:
            if len(picks) >= limit:
                break
            if x['eff'] < 1.5 and x not in picks:
                picks.append(x)
    return picks[:limit]


def boss_counters(data, boss):
    if boss.get('max'):
        return compute_max_counters(data, boss), 'max'
    rows = data.raid_top.get(boss['id'])
    if rows:
        return [dict(r) for r in rows], 'raid-counters'
    return compute_counters(data, boss), 'computed'


def counter_sprite(data, row):
    if row.get('dex'):
        return row['dex']
    for key in (row['n'], row.get('en', '')):
        if key in data.sprite_map:
            return data.sprite_map[key]
    name, _, _ = species_of(row.get('en') or row['n'])
    e = data.dex_by_en.get(name)
    return e['id'] if e else None


def counter_types(data, row):
    if row.get('t'):
        return list(row['t'])
    for key in (row['n'], row.get('en', '')):
        e = data.dex_by_en.get(key)
        if e:
            return list(e['t'])
    name, _, _ = species_of(row.get('en') or row['n'])
    e = data.dex_by_en.get(name)
    return list(e['t']) if e else []


# ────────────────────────────── HTML 조각 ──────────────────────────────

def type_chip(data, tid):
    return (f'<span class="type-chip" style="background:{data.type_color(tid)};'
            f'color:{data.type_text(tid)}">{esc(data.type_ko(tid))}</span>')


def sprite(dex_id, alt, cls='', size=40, lazy=True):
    if not dex_id:
        return ''
    cls_attr = f' class="{cls}"' if cls else ''
    load = ' loading="lazy"' if lazy else ''
    return (f'<img{cls_attr} src="https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/'
            f'{dex_id}.png" alt="{esc(alt)}" width="{size}" height="{size}"{load} '
            f'onerror="this.style.visibility=\'hidden\'">')


def weak_chip(data, row):
    cls = 'weak-chip is-double' if row['mult'] > 2.5 else 'weak-chip'
    # 면역은 배율 대신 '무효'로 적는다 (반감 두 번으로 나온 0.391과 헷갈리지 않게)
    # 단 면역 + 약점으로 0.625가 된 조합은 반감과 같은 배율이라 ×0.625로 적는다
    val = '무효' if row.get('none') and row['mult'] <= 0.4 else f'×{row["mult"]:g}'
    return f'<span class="{cls}">{type_chip(data, row["type"])}<b>{val}</b></span>'


def boss_chip(data, boss, now):
    """허브의 보스 칩(.boss-chip)과 같은 모양의 링크 카드."""
    weak = data.weaknesses(boss['types'])
    names = [data.type_ko(w['type']) for w in weak[:2]]
    weak_txt = '·'.join(names) + (' 등' if len(weak) > 2 else '') if names else '약점 없음'
    cp = catch_cp(data, boss)
    top = f'약점 {weak_txt}' + (f' · CP {fmt_num(cp["l20_min"])}~{fmt_num(cp["l20_max"])}' if cp else '')
    return (
        f'<a class="boss-chip" style="text-decoration:none" href="{boss["id"]}.html" '
        f'title="{esc(boss["kr"])} 약점·카운터·포획 CP">'
        f'{sprite(boss["dex"], "", "", 44)}'
        f'<span class="bc-text"><span class="bc-name">{esc(boss["kr"])}</span>'
        f'<span class="bc-tier">{esc(PHASE_TEXT[phase_of(boss, now)])} · {esc(boss["tier"])}</span>'
        f'<span class="bc-top1">{esc(top)}</span></span></a>')


def build_head(title, desc, keywords, url, crumb_items, modified, robots='index, follow',
               og_title=None, og_image=None, og_alt=None):
    # 4270136 에서 목록 페이지에 붙인 전용 OG 썸네일은 그 값을 그대로 다시 낸다.
    og_title = og_title or title
    og_src = f'{SITE}/{og_image}' if og_image else f'{SITE}/assets/og-card-v3.png'
    og_type = 'image/jpeg' if (og_image or '').lower().endswith(('.jpg', '.jpeg')) else 'image/png'
    og_alt = og_alt or '오박사의 포켓몬 백과사전 — 레이드 보스 약점·카운터·포획 CP'
    tw_alt = og_alt if og_image else '오박사의 포켓몬 백과사전 — 레이드 보스 약점·카운터'
    ld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Article',
                'headline': title,
                'description': desc,
                'inLanguage': 'ko',
                'datePublished': modified,
                'dateModified': modified,
                'mainEntityOfPage': {'@type': 'WebPage', '@id': url},
                'author': {'@type': 'Organization', 'name': SITE_NAME, 'url': SITE + '/'},
                'publisher': {'@type': 'Organization', 'name': SITE_NAME,
                              'logo': {'@type': 'ImageObject', 'url': SITE + '/assets/og-card-v3.png'}},
                'keywords': keywords,
            },
            {
                '@type': 'BreadcrumbList',
                'itemListElement': [
                    {'@type': 'ListItem', 'position': i + 1, 'name': name_, 'item': href}
                    for i, (name_, href) in enumerate(crumb_items)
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
<meta name="robots" content="{robots}">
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
<meta property="article:modified_time" content="{modified}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(og_title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{og_src}">
<meta name="twitter:image:alt" content="{esc(tw_alt)}">
<link rel="canonical" href="{url}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='46' fill='%23f5f7ff' stroke='%230b1020' stroke-width='8'/%3E%3Cpath d='M6 50h88' stroke='%230b1020' stroke-width='8'/%3E%3Ccircle cx='50' cy='50' r='14' fill='%230b1020'/%3E%3Ccircle cx='50' cy='50' r='6' fill='%23f5f7ff'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="../styles.css?v={STYLES_V}">
{PAGE_STYLE}
<script type="application/ld+json">
{ld_json}
</script>'''


def site_header(back_href, back_label):
    return f'''<a class="skip-link" href="#main">본문으로 건너뛰기</a>

<header class="site-header">
  <div class="header-inner">
    <a class="brand" href="/" aria-label="{SITE_NAME} — 홈으로 이동">
      <span class="brand-ball" aria-hidden="true"></span>
      <span class="brand-text">
        <strong>{SITE_NAME}</strong>
        <span>포켓몬고 허브 · 한국 시간 기준</span>
      </span>
    </a>
    <div class="header-actions">
      <a class="home-link" href="{back_href}">{back_label}</a>
      <button class="site-search-btn" type="button" data-site-search-open aria-label="사이트 통합 검색" title="사이트 통합 검색 (Ctrl+K / Cmd+K)"><svg class="ss-btn-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.2"/><path d="M15.4 15.4 20 20"/></svg><span class="ss-btn-txt">검색</span><span class="ss-btn-key" aria-hidden="true">Ctrl K</span></button>
    </div>
  </div>
</header>'''


def site_footer():
    return f'''<footer class="site-footer">
  <div class="footer-brand">
    <span class="brand-ball small" aria-hidden="true"></span>
    <strong>{SITE_NAME}</strong>
  </div>
  <p class="footer-desc">포켓몬고 트레이너를 위한 한국어 도구 모음이란다. 매일 확인하고 필요한 계산만 빠르게 해 보렴.</p>
  <nav class="footer-links" aria-label="정책 및 안내">
    <a href="/">홈</a>
    <a href="/#raids">레이드 카운터</a>
    <a href="/raid/">{raid_total_text()}</a>
    <a href="/friends.html">친구추가</a>
    <a href="/privacy.html">개인정보처리방침</a>
    <a href="/terms.html">이용약관</a>
    <a href="/disclaimer.html">면책조항</a>
    <a href="/contact.html">문의</a>
  </nav>
  <p class="footer-legal">
    본 사이트는 팬이 만든 비공식 정보 도구다. Pokémon 및 Pokémon GO 관련 상표·콘텐츠의 권리는
    Nintendo · Creatures Inc. · GAME FREAK inc. · Niantic, Inc.에 있고, 본 사이트는 이들과 제휴하거나 후원받지 않는다.
  </p>
  <p class="footer-legal">© 2026 {SITE_NAME}. 일정·배율 정보는 참고용이며 게임 안 수치가 우선한다.</p>
</footer>'''


def policy_links(current=None):
    items = [('/#events', '📅 일정', 'events'), ('/#raids', '⚔️ 카운터', 'raids'),
             ('/#pokedex', '📘 도감', 'pokedex'), ('/#tier', '🏆 티어', 'tier'),
             ('/#powerup', '⚡ 육성', 'powerup'), ('/#guide', '📖 공략 22편', 'guide')]
    out = []
    for href, label, key in items:
        cur = ' aria-current="page"' if key == current else ''
        out.append(f'    <a href="{href}"{cur}>{label}</a>')
    return '  <nav class="policy-links" aria-label="허브 바로가기">\n' + '\n'.join(out) + '\n  </nav>'


def guide_card(data, slug):
    g = data.guides.get(slug)
    if not g:
        return ''
    return (f'<a class="gr-card" href="../guide/{g["slug"]}.html">'
            f'<span class="gr-top"><span class="gr-no">{g["no"]:02d}</span>'
            f'<span class="gr-emoji" aria-hidden="true">{g["emoji"]}</span>'
            f'<span class="gr-title">{esc(g["title"])}</span></span>'
            f'<span class="gr-desc">{esc(g["desc"])}</span>'
            f'<span class="gr-go">읽으러 가기 <span aria-hidden="true">→</span></span></a>')


def related_guides(data, slugs):
    cards = ''.join(guide_card(data, s) for s in slugs if s in data.guides)
    if not cards:
        return ''
    return (f'<section class="guide-related" aria-labelledby="guide-related-raid">'
            f'<h2 id="guide-related-raid">함께 읽을 공략</h2>'
            f'<p class="gr-lead">이 보스와 같이 보면 빈틈이 적은 글이란다.</p>'
            f'<div class="gr-grid">{cards}</div>'
            f'<a class="guide-hub-back" href="/#raids">← 레이드 카운터로 돌아가기</a></section>')


# 보스별 검색 제목·설명·검색어 — <title> 60자, description 155자 이내로 실제 검색어를 넣는다 (2026-12-24)
# 여기 없는 보스는 위 기본 템플릿을 그대로 쓴다.
SEO_OVERRIDES = {
    'mega-glalie': {
        'title': '포켓몬고 메가얼음귀신 약점·카운터 TOP 6·100% CP | ' + SITE_NAME,
        'desc': '포켓몬고 메가얼음귀신 메가 레이드 약점은 강철·격투·바위·불꽃. 포획 100% CP는 Lv.20 1,203(눈 날씨 Lv.25 1,504)이고 '
                '최저 CP는 Lv.20 1,138이란다. 추천 카운터 TOP 6의 졸업 기술·DPS와 레이드 팁까지 한 장에 정리했단다.',
        'keywords': '포켓몬고 메가얼음귀신, 메가얼음귀신 약점, 메가얼음귀신 카운터, 메가얼음귀신 100% CP, '
                    '메가얼음귀신 레이드, Mega Glalie, 포켓몬고 레이드 보스',
    },
}

WINTER_EVENT = {
    'id': 'winter-holiday',
    'title': '윈터 홀리데이 2026',
    'start': '2026-12-22T10:00:00+09:00',
    'end': '2026-12-28T20:00:00+09:00',
    'when': '12/22 10:00 ~ 12/28 20:00',
    'desc': '겨울 의상 4종 첫 등장 · 탄동 이로치 · 메가얼음귀신 슈퍼 맥스 · 3성 레이드 카운터',
    'href': '/events/winter-holiday.html',
}


def pinned_event_html(now, prefix=''):
    """레이드 목록 맨 위에 고정하는 진행 중·예정 메인 이벤트 배너.

    기간이 지나면 빌드할 때 사라진다(포켓몬고허브는 매일 새벽 4시에 다시 빌드한다).
    아이콘·색·배치는 styles.css 의 .winter-pin 이 맡는다.
    """
    start, end = parse_iso(WINTER_EVENT['start']), parse_iso(WINTER_EVENT['end'])
    if now >= end:
        return ''
    pre = prefix
    return (
        f'<div class="winter-pin" data-pin-until="{WINTER_EVENT["end"]}">'
        f'<a class="winter-pin-main" href="{pre}{WINTER_EVENT["href"].lstrip("/")}">'
        '<span class="winter-pin-ico" aria-hidden="true">🎁</span>'
        '<span class="winter-pin-text">'
        f'<span class="winter-pin-kicker">메인 이벤트 · {esc(WINTER_EVENT["when"])} (KST)</span>'
        f'<strong class="winter-pin-title">{esc(WINTER_EVENT["title"])} 공략</strong>'
        f'<span class="winter-pin-desc">{esc(WINTER_EVENT["desc"])}</span>'
        '</span>'
        '<span class="winter-pin-go" aria-hidden="true">→</span>'
        '</a>'
        '<div class="winter-pin-links">'
        f'<a href="{pre}{WINTER_EVENT["href"].lstrip("/")}">이벤트 공략</a>'
        f'<a class="is-hot" href="{pre}raid/mega-glalie.html">메가얼음귀신 카운터</a>'
        f'<a href="{pre}raid/winter-tangrowth.html">겨울 의상 덩쿠림보 카운터</a>'
        f'<a href="{pre}raid/winter-clodsire.html">겨울 의상 토오 카운터</a>'
        f'<a href="{pre}raid/lugia.html">루기아 카운터</a>'
        f'<a href="{pre}#tier">배틀리그 티어 · IV</a>'
        '</div>'
        '</div>'
    )


def quick_nav():
    """글 상단 상시 도구 칩 — 2026-12-15 빌드에 맞춰 템플릿으로 편입."""
    return ('<nav class="guide-quick" aria-label="상시 도구 바로가기">'
            '<a href="/#raids"><span class="gq-ico" aria-hidden="true">⚔️</span>레이드 보스 전체</a>'
            '<a href="/iv.html"><span class="gq-ico" aria-hidden="true">📊</span>개체값·100% CP</a>'
            '<a href="/guide/type-tier-top10.html"><span class="gq-ico" aria-hidden="true">🏆</span>타입별 딜러 TOP 10</a>'
            '<a href="/events/"><span class="gq-ico" aria-hidden="true">🗓️</span>이벤트 전체 일정</a>'
            '</nav>')


def tool_grid(cards):
    inner = ''.join(
        f'<a class="guide-tool" href="{href}"><span class="guide-tool-label">{label}</span>'
        f'<span class="guide-tool-desc">{desc}</span>'
        f'<span class="guide-tool-go">바로 가기 <span aria-hidden="true">→</span></span></a>'
        for href, label, desc in cards)
    return ('<section class="guide-tools" aria-labelledby="raid-tools">'
            '<h2 id="raid-tools">이 보스와 함께 쓰는 도구</h2>'
            f'<div class="guide-tool-grid">{inner}</div></section>')


# ── 보스별 문장 ──

def weakness_sentence(data, boss, weak, resist):
    if not weak:
        return (f'{josa_eun(boss["kr"])} 약점 타입이 없어서 18타입 모두 ×1 이하로 들어간단다. '
                f'그래도 타입 상성이 1배인 딜러 중 화력이 센 쪽을 고르면 된단다.')
    doubles = [data.type_ko(w['type']) for w in weak if w['mult'] > 2.5]
    singles = [data.type_ko(w['type']) for w in weak if w['mult'] <= 2.5]
    parts = []
    if doubles:
        parts.append(f'{josa_eun("·".join(doubles))} 두 배(×2.56)로 꽂히는 이중 약점이란다')
    if singles:
        parts.append(f'{josa_eun("·".join(singles))} ×1.6으로 들어간단다')
    types_txt = '/'.join(data.type_ko(t) for t in boss['types'])
    head = f'{josa_eun(boss["kr"])} {types_txt} 타입이니까 ' + '. '.join(parts) + '.'
    if resist:
        lowest = sorted(resist, key=lambda r: r['mult'])[:3]
        by_key = {}
        for r in lowest:
            key = 'none' if (r.get('none') and r['mult'] <= 0.4) else f'×{r["mult"]:g}'
            by_key.setdefault(key, []).append(data.type_ko(r['type']))
        segs = []
        for key in sorted(by_key):
            names = '·'.join(by_key[key])
            segs.append(f'{josa_eun(names)} 무효라' if key == 'none' else f'{josa_eun(names)} {key}로')
        head += f' 반대로 {" ".join(segs)} 막히니 그 타입 딜러는 파티에서 빼렴.'
    return head


def counter_note(data, boss, rows, source):
    if not rows:
        return '이 보스의 카운터 표가 아직 없단다. 허브 카운터 탭에서 직접 확인하렴.'
    if source == 'max':
        top = rows[0]
        type_txt = data.type_ko(top['mvType'])
        first = (f'1순위는 <strong>{esc(top["n"])}</strong>{josa(top["n"], "이란다", "란다")}. '
                 f'{esc(top["c"])}({esc(type_txt)} · 위력 {top["power"]})로 보스에게 ×{top["eff"]:g} 배율로 꽂히고, '
                 f'40레벨·맥스무브 Lv.3 기준 1회 데미지가 약 {fmt_num(top["dps"])}란다.')
        others = ' · '.join(esc(r['n']) for r in rows[1:4])
        tail = ''
        if others:
            tail = f' 이어서 {others}도 같은 약점을 찌르니 맥스 파티에 섞어 두면 안정적이란다.'
        tail += (' 맥스배틀에는 <strong>다이맥스·거다이맥스만</strong> 나갈 수 있어서, 일반 레이드에서 쓰는 메가·전설 카운터는 파티에 넣을 수 없단다. '
                 '4인 1팀은 딜러 2·탱커 1·힐러 1로 나누고, 탱커는 Max Guard·힐러는 Max Spirit을 맡기렴.')
        return first + tail
    top = rows[0]
    types = counter_types(data, top)
    type_txt = '/'.join(data.type_ko(t) for t in types)
    first = (f'1순위는 <strong>{esc(top["n"])}</strong>{josa(top["n"], "이란다", "란다")}. '
             + (f'{esc(type_txt)} 타입이라 ' if type_txt else '')
             + f'{esc(top["f"])} / {esc(top["c"])} 조합으로 보스에게 ×{top["eff"]:g} 배율로 들어간단다')
    if top.get('dps'):
        first += f' — 사이클 DPS 약 {top["dps"]}'
    first += '.'
    others = ' · '.join(esc(r['n']) for r in rows[1:4])
    tail = ''
    if others:
        tail += f' 이어서 {others}도 같은 약점을 찌르니 파티에 섞어 두면 안정적이란다.'
    if any(r.get('fe') or r.get('ce') for r in rows):
        tail += ' ⓔ 는 엘리트(기술머신·이벤트 한정) 기술이라, 없으면 같은 타입의 일반 기술로 바꿔도 된단다.'
    if source == 'computed':
        tail += (' 이 표는 사이트의 타입별 딜러 목록을 보스 약점에 맞춰 계산한 참고 순위란다. '
                 '레벨과 개체값에 따라 실제 순서는 달라질 수 있단다.')
    return first + tail


def cp_paragraph(data, boss, cp, catch_weathers):
    if not cp:
        return ('이 보스의 종족값을 도감에서 찾지 못해 포획 CP는 싣지 않았단다. '
                '허브 도감 탭에서 종족값과 최대 CP를 확인하렴.')
    if cp['shadow']:
        floor_txt = ('그림자 레이드는 개체값 하한이 6/6/6 이라 최저 CP가 일반 레이드보다 낮고, '
                     '100%(15/15/15)는 일반 레이드와 똑같단다.')
    else:
        floor_txt = ('레이드에서 잡히는 포켓몬은 개체값이 10/10/10 이상이라, '
                     '최저 CP는 10/10/10 · 최고 CP는 100%(15/15/15)란다.')
    if boss.get('max'):
        first = ('맥스배틀에서 잡히는 포켓몬은 날씨와 상관없이 <strong>Lv.20</strong>으로 고정이란다. '
                 '일반 레이드처럼 날씨 부스트로 Lv.25가 되지 않아서, 포획 화면 CP는 날씨가 어떻든 한 가지란다. ')
    else:
        boost = ', '.join(w['ko'] for w in catch_weathers) if catch_weathers else ''
        boost_txt = (f'잡히는 포켓몬의 타입을 부스트하는 <strong>{esc(boost)}</strong> 날씨일 때만 ' if boost
                     else '잡히는 포켓몬의 타입을 부스트하는 날씨가 없어서 항상 ')
        first = (f'레이드 보상 포켓몬은 트레이너 레벨과 상관없이 <strong>Lv.20</strong>으로 잡히고, '
                 f'{boost_txt}<strong>Lv.25</strong>로 잡힌단다. ')
    return (first + floor_txt +
            f' 잡은 뒤 CP가 {fmt_num(cp["l20_max"])}에 가까울수록 개체값이 높다고 보면 된단다.')


def related_guide_slugs(boss):
    if boss.get('max'):
        return ['max-battle-guide', 'raid-catch-party', 'type-tier-top10']
    if '메가' in boss['tier']:
        return ['mega-beginner', 'type-tier-top10', 'raid-catch-party']
    if '그림자' in boss['tier']:
        return ['shadow-purify', 'type-tier-top10', 'raid-catch-party']
    return ['raid-catch-party', 'type-tier-top10', 'go-pass-guide']


# ────────────────────────────── 보스 페이지 ──────────────────────────────

def build_boss_page(data, boss, now, build_date, neighbors, same_period=True):
    kr = boss['kr']
    weak = data.weaknesses(boss['types'])
    resist = data.resistances(boss['types'])
    # 날씨 부스트는 두 가지를 따로 적는다.
    #   catch_weathers — 보스가 잡힐 때 그 포켓몬의 타입으로 붙는 부스트(Lv.25). 예: 무장조(강철·비행) → 눈·바람
    #   atk_weathers   — 보스의 약점을 찌는 내 기술 위력 부스트(딜 +20%). 예: 무장조 약점 불꽃·전기 → 맑음·비
    catch_weathers = data.weather_for(boss['types'])
    atk_weathers = data.weather_for([r['type'] for r in weak])
    boss_type_names = '·'.join(data.type_ko(t) for t in boss['types'])
    rows, source = boss_counters(data, boss)
    cp = catch_cp(data, boss)
    # 잡히는 포켓몬을 부르는 말 — 메가 레이드는 메가진화 전 기본 종이 잡힌다
    if '메가' in boss['tier'] or boss['kr'].startswith('메가'):
        caught_name = '메가진화 전 기본 종 ' + re.sub(r'^메가', '', boss['kr'])
        form_note = '메가 레이드에서 잡히는 건 메가진화 전 기본 종이라, 기본 종의 종족값으로 계산했단다.'
    elif boss.get('max'):
        caught_name = boss['kr']
        form_note = '맥스배틀에서 잡히는 것도 같은 종이라, 그 종의 종족값으로 계산했단다.'
    elif '그림자' in boss['tier'] or boss['kr'].startswith('그림자'):
        caught_name = boss['kr']
        form_note = '그림자 레이드에서 잡히는 그림자 개체도 종족값은 같고, 개체값 하한만 6/6/6이란다.'
    else:
        caught_name = boss['kr']
        form_note = ''

    # 날씨 문단 — 잡히는 포켓몬 타입 기준(포획 Lv.25)과 내 기술 기준(딜 +20%)을 문장으로 나눠 적는다
    if boss.get('max'):
        catch_para = (f'맥스배틀에서 잡히는 <strong>{esc(kr)}</strong>의 타입({esc(boss_type_names)})을 부스트하는 날씨란다. '
                      '다만 맥스배틀은 포획 레벨에 날씨 부스트가 붙지 않아서 <strong>Lv.20 고정</strong>이고, '
                      '이 날씨에는 내 기술 위력만 1.2배가 붙는단다.')
    elif '메가' in boss['tier'] or boss['kr'].startswith('메가'):
        catch_para = (f'<strong>{esc(kr)}</strong>에서 잡히는 건 메가진화 전 기본 종 {esc(caught_name.replace("메가진화 전 기본 종 ", ""))}란다. '
                      f'잡히는 포켓몬의 타입({esc(boss_type_names)})을 부스트하는 날씨라, 이 날씨에 이기면 '
                      'Lv.20이 아니라 <strong>Lv.25</strong>로 잡힌단다.')
    else:
        catch_para = (f'잡히는 <strong>{esc(kr)}</strong>의 타입({esc(boss_type_names)})을 부스트하는 날씨란다. '
                      '이 날씨에 이기면 Lv.20이 아니라 <strong>Lv.25</strong>로 잡힌단다.')
    phase = phase_of(boss, now)
    weak_names = '·'.join(data.type_ko(w['type']) for w in weak) or '없음'
    weak_short = '·'.join(data.type_ko(w['type']) for w in weak[:4])
    if len(weak) > 4:
        weak_short += ' 등'

    title = f'{kr} 약점·추천 카운터 TOP 6·100% CP | {SITE_NAME}'
    if len(title) > 72:
        title = f'{kr} 약점·추천 카운터·포획 CP | {SITE_NAME}'
    cp_txt = (f'포획 CP는 Lv.20 {fmt_num(cp["l20_min"])}~{fmt_num(cp["l20_max"])}로 고정이고, '
              f'날씨 부스트는 포획 레벨에 붙지 않는다란다.') if (cp and boss.get('max')) else \
        (f'포획 CP는 Lv.20 {fmt_num(cp["l20_min"])}~{fmt_num(cp["l20_max"])}, '
         f'{esc("·".join(w["ko"] for w in catch_weathers))} 날씨에 잡으면 Lv.25 '
         f'{fmt_num(cp["l25_min"])}~{fmt_num(cp["l25_max"])}란다.') if cp else '포획 CP는 도감 종족값으로 확인한단다.'
    desc = (f'{kr} {boss["tier"]} 약점은 {weak_short}. {cp_txt} '
            f'{("다이맥스·거다이맥스 전용 맥스 딜러 TOP 6와 1회 데미지" if boss.get("max") else "추천 카운터 TOP 6의 졸업 기술·DPS")}와 레이드 팁까지 한 장에 정리했단다.')
    if len(desc) > 165:
        desc = f'{kr} {boss["tier"]} 약점은 {weak_short}. {cp_txt} 추천 카운터 TOP 6도 같이 정리했단다.'
    if len(desc) > 165:
        desc = f'{kr} {boss["tier"]} 약점은 {weak_short}. 날씨 부스트와 포획 CP, 추천 카운터 TOP 6를 정리했단다.'
    keywords = ', '.join([f'포켓몬고 {kr}', f'{kr} 약점', f'{kr} 카운터', f'{kr} 레이드',
                          f'{kr} CP', boss['en'], '포켓몬고 레이드 보스'])
    seo = SEO_OVERRIDES.get(boss['id'])
    if seo:
        # 보스별로 검색 유입을 노려 직접 다듬은 제목·설명·검색어 (60자/155자 이내)
        title = seo['title']
        desc = seo['desc']
        keywords = seo['keywords']
    summary = (f'{kr}의 약점·포획 날씨 부스트·포획 CP·추천 카운터 TOP 6을 한 장에 모았단다.\n'
               f'카운터 타입과 기술만 맞춰 가면 {boss["tier"]}도 훨씬 수월하단다.')

    # 약점 표
    if weak:
        weak_rows = ''.join(
            f'<tr><td>{esc(data.type_ko(w["type"]))}</td><td>×{w["mult"]:g}</td>'
            f'<td>{mult_label(w["mult"], w.get("none", 0))}</td></tr>' for w in weak)
        weak_table = ('<figure class="gtable-fig"><div class="gtable-wrap"><table class="gtable">'
                      f'<caption>{esc(kr)} 약점 타입과 받는 데미지 배율</caption>'
                      '<thead><tr><th scope="col">공격 타입</th><th scope="col">배율</th>'
                      '<th scope="col">판정</th></tr></thead>'
                      f'<tbody>{weak_rows}</tbody></table></div></figure>')
    else:
        weak_table = '<p>약점 타입이 따로 없어 표를 두지 않았단다.</p>'

    resist_chips = ''.join(weak_chip(data, r) for r in resist) if resist \
        else '<span class="fineprint">반감되는 타입이 없단다.</span>'

    weak_ids = [w['type'] for w in weak]
    boss_type_ids = list(boss['types'])
    attack_chips = ''.join(
        f'<span class="weather-chip">{w["icon"]} {esc(w["ko"])} '
        f'<span style="opacity:.75">'
        f'{esc("·".join(data.type_ko(t) for t in w["types"] if t in weak_ids))} 딜 +20%</span></span>'
        for w in atk_weathers) if atk_weathers else '<span class="fineprint">약점 타입을 부스트하는 날씨가 없단다.</span>'
    catch_chip_tail = '기술 +20% · 포획 Lv.20' if boss.get('max') else '포획 Lv.25'
    catch_chips = ''.join(
        f'<span class="weather-chip is-catch">{w["icon"]} {esc(w["ko"])} '
        f'<span style="opacity:.75">'
        f'{esc("·".join(data.type_ko(t) for t in w["types"] if t in boss_type_ids))} {catch_chip_tail}</span></span>'
        for w in catch_weathers) if catch_weathers \
        else '<span class="fineprint">잡히는 포켓몬의 타입을 부스트하는 날씨가 없단다.</span>'
    catch_names = esc(', '.join(w['ko'] for w in catch_weathers)) if catch_weathers else '없음'
    atk_names = esc(', '.join(w['ko'] for w in atk_weathers)) if atk_weathers else '없음'

    # 카운터 표 — 모바일 390px 에서도 가로 스크롤 없이 읽히도록 5열로 줄인다
    if rows and source == 'max':
        body = []
        for i, r in enumerate(rows, 1):
            tag_html = ''
            type_txt = ' · '.join(data.type_ko(t) for t in r.get('t', []))
            body.append(
                f'<tr><td>{i}</td>'
                f'<td><span class="ct-name">{sprite(r.get("dex"), "", "counter-sprite", 34)}'
                f'<span class="ct-body"><span><b>{esc(r["n"])}</b>{tag_html}</span>'
                f'<span class="gsub">{esc(type_txt)}</span></span></span></td>'
                f'<td>{esc(r["c"])}'
                f'<span class="gsub">위력 {r["power"]}</span></td>'
                f'<td>×{r["eff"]:g}</td><td>{fmt_num(r["dps"])}</td></tr>')
        counter_table = ('<figure class="gtable-fig"><div class="gtable-wrap"><table class="gtable">'
                         f'<caption>{esc(kr)} 추천 맥스 딜러 TOP {len(rows)} — 맥스무브·1회 데미지</caption>'
                         '<thead><tr><th scope="col">순위</th><th scope="col">포켓몬</th>'
                         '<th scope="col">맥스무브 (위력)</th>'
                         '<th scope="col">배율</th><th scope="col">1회 데미지</th></tr></thead>'
                         f'<tbody>{"".join(body)}</tbody></table></div></figure>')
    elif rows:
        body = []
        for i, r in enumerate(rows, 1):
            types = counter_types(data, r)
            tag = r.get('tag', '')
            tag_cls = {'메가': 'is-mega', '원시': 'is-primal', '그림자': 'is-shadow'}.get(tag, 'is-normal')
            # 메가·그림자·일반은 이름에 이미 드러나므로 칩을 붙이지 않는다 (S급·A급·원시만 표시)
            tag_html = '' if tag in ('메가', '그림자', '일반') else f' <span class="ctag {tag_cls}">{esc(tag)}</span>'
            elite = ' <span class="ctag is-elite">ⓔ</span>' if (r.get('fe') or r.get('ce')) else ''
            type_txt = ' · '.join(data.type_ko(t) for t in types) if types else ''
            dps = f'{r["dps"]}' if r.get('dps') else '—'
            body.append(
                f'<tr><td>{i}</td>'
                f'<td><span class="ct-name">{sprite(counter_sprite(data, r), "", "counter-sprite", 34)}'
                f'<span class="ct-body"><span><b>{esc(r["n"])}</b>{tag_html}{elite}</span>'
                f'<span class="gsub">{esc(type_txt)}</span></span></span></td>'
                f'<td>{esc(r["f"])} · {esc(r["c"])}'
                f'<span class="gsub">{esc(r["fEn"])} · {esc(r["cEn"])}</span></td>'
                f'<td>×{r["eff"]:g}</td><td>{dps}</td></tr>')
        counter_table = ('<figure class="gtable-fig"><div class="gtable-wrap"><table class="gtable">'
                         f'<caption>{esc(kr)} 추천 카운터 TOP {len(rows)} — 약점 배율·졸업 기술</caption>'
                         '<thead><tr><th scope="col">순위</th><th scope="col">포켓몬</th>'
                         '<th scope="col">졸업 기술 (노말 · 스페셜)</th>'
                         '<th scope="col">배율</th><th scope="col">DPS</th></tr></thead>'
                         f'<tbody>{"".join(body)}</tbody></table></div></figure>')
    else:
        counter_table = '<p>카운터 표를 아직 만들지 못했단다. 허브 레이드 탭에서 확인하렴.</p>'

    # 포획 CP — 맥스배틀은 Lv.20 고정이라 Lv.25 칸을 두지 않는다
    if cp and boss.get('max'):
        cp_block = (
            '<div class="dex-cp-row is-single">'
            f'<div class="cp-card is-max"><span class="cp-label">100% · Lv.20 (고정)</span>'
            f'<strong>{fmt_num(cp["l20_max"])}</strong></div>'
            f'<div class="cp-card"><span class="cp-label">최저 · Lv.20 ({cp["iv_floor"]}/{cp["iv_floor"]}/{cp["iv_floor"]})</span>'
            f'<strong>{fmt_num(cp["l20_min"])}</strong></div>'
            '</div>'
            '<figure class="gtable-fig"><div class="gtable-wrap"><table class="gtable">'
            f'<caption>{esc(kr)} 포획 CP — Lv.20 고정</caption>'
            '<thead><tr><th scope="col">포획 레벨</th><th scope="col">최저 CP</th>'
            '<th scope="col">100% CP</th></tr></thead><tbody>'
            f'<tr><td>Lv.20 (레이드 기본)</td><td>{fmt_num(cp["l20_min"])}'
            f'<span class="gsub">개체값 {cp["iv_floor"]}/{cp["iv_floor"]}/{cp["iv_floor"]}</span></td>'
            f'<td>{fmt_num(cp["l20_max"])}<span class="gsub">15/15/15</span></td></tr>'
            '<tr><td>날씨 부스트</td><td colspan="2">맥스배틀은 포획 레벨에 붙지 않는다 — Lv.20 고정이란다</td></tr>'
            '</tbody></table></div></figure>')
        stats_txt = (f'공격 {cp["stats"][0]} · 방어 {cp["stats"][1]} · 체력 {cp["stats"][2]} '
                     f'종족값으로 계산했단다.')
    elif cp:
        cp_block = (
            '<div class="dex-cp-row">'
            f'<div class="cp-card is-max"><span class="cp-label">100% · Lv.20 (기본)</span>'
            f'<strong>{fmt_num(cp["l20_max"])}</strong></div>'
            f'<div class="cp-card"><span class="cp-label">100% · Lv.25 (날씨 부스트)</span>'
            f'<strong>{fmt_num(cp["l25_max"])}</strong></div>'
            '</div>'
            '<figure class="gtable-fig"><div class="gtable-wrap"><table class="gtable">'
            f'<caption>{esc(kr)} 포획 CP — 최저와 100%</caption>'
            '<thead><tr><th scope="col">포획 레벨</th><th scope="col">최저 CP</th>'
            '<th scope="col">100% CP</th></tr></thead><tbody>'
            f'<tr><td>Lv.20 (레이드 기본)</td><td>{fmt_num(cp["l20_min"])}'
            f'<span class="gsub">개체값 {cp["iv_floor"]}/{cp["iv_floor"]}/{cp["iv_floor"]}</span></td>'
            f'<td>{fmt_num(cp["l20_max"])}<span class="gsub">15/15/15</span></td></tr>'
            f'<tr><td>Lv.25 (날씨 부스트)</td><td>{fmt_num(cp["l25_min"])}</td>'
            f'<td>{fmt_num(cp["l25_max"])}</td></tr>'
            '</tbody></table></div></figure>')
        stats_txt = (f'공격 {cp["stats"][0]} · 방어 {cp["stats"][1]} · 체력 {cp["stats"][2]} '
                     f'종족값으로 계산했단다.')
    else:
        cp_block = '<p>포획 CP 표를 만들 종족값을 찾지 못했단다.</p>'
        stats_txt = ''

    note_html = ''
    if boss.get('note'):
        note_html = f'<div class="boss-note">{esc(boss["note"])}</div>'
    ev = boss.get('event')
    ev_tools = []
    if ev:
        note_html += ('<div class="gtip"><strong>' + esc(ev.get('label', '이벤트')) + ' — 같은 기간 이벤트</strong>'
                      '<p>' + esc(ev.get('desc', '')) + '. 이벤트 전체 일정과 보너스는 '
                      f'<a href="{esc(ev["href"])}">{esc(ev.get("label", "이벤트"))} 공략</a>에서 한눈에 보렴.</p></div>')
        ev_tools = [(ev['href'], esc(ev.get('label', '이벤트')) + ' 공략', esc(ev.get('desc', '같은 기간 메인 이벤트'))),
                    ('/#tier', '배틀리그 티어 · IV', '시즌 배틀리그·컵 대비')]
    if '슈퍼 메가' in boss['tier']:
        note_html += ('<div class="gtip"><strong>슈퍼 메가 레이드 안내</strong>'
                      '<p>방패를 쓰는 슈퍼 메가 레이드라, 참가자마다 메가진화 포켓몬을 1마리 데려와 방패를 깨야 한단다. '
                      '최소 7명은 모여야 하고, 메가진화가 없으면 들어가기 어렵단다. '
                      '위 TOP 6는 화력 기준이니, 인원은 넉넉히 모으렴.</p></div>')
    if boss.get('max'):
        tips = [data.max_tips[t] for t in boss['types'] if t in data.max_tips]
        tip = ' '.join(tips) if tips else ('맥스무브는 다이맥스 포켓몬의 타입을 따라간단다. '
                                           '같은 타입 다이맥스를 3마리 준비해 보렴.')
        note_html += (f'<div class="gtip"><strong>맥스배틀 안내</strong>'
                      f'<p>{esc(tip)}<br>맥스배틀에는 다이맥스·거다이맥스만 나갈 수 있단다. '
                      f'4인 1팀으로 딜러 2·탱커 1·힐러 1을 맡기고, 탱커는 Max Guard·힐러는 Max Spirit을 쓰렴.</p></div>')

    tools = tool_grid([
        ('/#raids', '레이드 카운터 열기', f'{esc(kr)} 약점과 카운터를 허브에서 다시 보기'),
        ('/guide/buddy-best-buddy.html', '최고의 파트너 CP 부스트 활용법', '딜러를 버디로 두면 한 레벨분 더 세진단다'),
        ('/#pokedex', '도감에서 종족값 보기', '체력·방어로 난이도 판단'),
        ('/guide/raid-catch-party.html', '레이드 파티·포획 요령', '프리미어볼 더 받고 잡는 순서'),
    ] + ev_tools)

    crumb = [('홈', SITE + '/'), (raid_total_text(), SITE + '/raid/'), (kr, f'{SITE}/raid/{boss["id"]}.html')]
    # 끝난 보스는 색인에서만 뺀다 (noindex, follow) — 허브·검색 이동은 그대로
    robots = 'noindex, follow' if phase == 'past' else 'index, follow'
    head = build_head(title, desc, keywords, f'{SITE}/raid/{boss["id"]}.html', crumb, build_date, robots)
    neighbors_html = ''.join(boss_chip(data, n, now) for n in neighbors)
    neighbor_title = '같은 시기 레이드 보스' if same_period else '다른 레이드 보스'
    neighbor_lead = ('같은 기간에 열리는 보스란다. 파티를 한 번에 짜 둘 때 같이 보렴.' if same_period
                     else '기간이 겹치는 보스가 없어 함께 보면 좋은 보스를 골랐단다.')

    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
{head}
</head>
<body>
{site_header('/#raids', '← 레이드 카운터')}

<main id="main" class="policy-main">
  <nav class="policy-crumb" aria-label="위치">
    <a href="/">홈</a><span aria-hidden="true">›</span><a href="/raid/">레이드 보스</a><span aria-hidden="true">›</span><span>{esc(kr)}</span>
  </nav>

  <article class="panel prose guide-article">
<header class="guide-head"><p class="guide-eyebrow">RAID BOSS · {esc(boss["tier"])}</p><h1 class="guide-title" tabindex="-1">{esc(kr)} 약점과 추천 카운터</h1><p class="guide-kicker">{esc(boss["en"])} · {esc(boss["avail"])}</p><p class="guide-summary">{esc(summary)}</p><div class="guide-meta"><span>🏹 {esc(boss["tier"])}</span><span>{esc(PHASE_TEXT[phase])}</span><span>최종 확인 {build_date}</span></div>{quick_nav()}</header>

<div class="boss-head">
  <div class="boss-thumb">{sprite(boss["dex"], kr + " 레이드 보스", "", 70)}</div>
  <div>
    <p class="boss-meta">{esc(boss["en"])} · {esc(boss["tier"])}<br>{esc(boss["avail"])}</p>
    <div class="type-row">{''.join(type_chip(data, t) for t in boss["types"])}</div>
  </div>
</div>

<div class="gkey"><p class="gkey-title">{esc(kr)} 한눈에 보기</p><ul>
<li><strong>약점</strong> — {esc(weak_names)}{' (이중 약점 포함)' if any(w['mult'] > 2.5 for w in weak) else ''}</li>
<li><strong>포획 날씨 부스트</strong> — {esc(catch_names)}{' (맥스배틀은 포획 Lv.20 고정)' if boss.get('max') else ' (이 날씨에 잡으면 Lv.25)'}</li>
<li><strong>공격 날씨 부스트</strong> — {esc(atk_names)} (약점 기술 +20%)</li>
<li><strong>포획 CP</strong> — {f'Lv.20 {fmt_num(cp["l20_min"])}~{fmt_num(cp["l20_max"])} (날씨 부스트 미적용)' if boss.get('max') else f'Lv.20 {fmt_num(cp["l20_min"])}~{fmt_num(cp["l20_max"])} · Lv.25 {fmt_num(cp["l25_min"])}~{fmt_num(cp["l25_max"])}' if cp else '도감 참고'}</li>
</ul></div>

<div class="guide-body">

<section class="guide-sec" id="raid-weak">
<h2>{esc(kr)} 약점 — {esc(weak_names)}</h2>
<p>{weakness_sentence(data, boss, weak, resist)}</p>
{weak_table}
<h3>반대로 막히는 타입</h3>
<div class="weak-row">{resist_chips}</div>
<p>파티를 짤 때는 <strong>약점을 찌르면서 보스 기술은 반감하는 타입</strong>을 고르는 게 오래 살아남는 길이란다. 같은 약점만 6마리로 채우면 보스 차지 공격 한 번에 전부 녹을 수 있단다.</p>
</section>

<section class="guide-sec" id="raid-weather">
<h2>날씨 부스트 — 포획 {esc(catch_names)} / 공격 {esc(atk_names)}</h2>
<p class="wblock">포획 날씨 부스트 — {esc(catch_names)}</p>
<p>{catch_para}</p>
<div class="weather-row">{catch_chips}</div>
<p class="wblock">공격 날씨 부스트 — {esc(atk_names)}</p>
<p>내 쪽에서는 약점 기술 위력이 1.2배로 올라가서 같은 파티로도 클리어가 빨라진단다. 반대로 보스의 타입 기술도 같이 세지니, 보스가 강한 기술을 쏟아 내는 날씨라면 탱커를 한 마리 섞자꾸나.</p>
<div class="weather-row">{attack_chips}</div>
</section>

<section class="guide-sec" id="raid-counters">
<h2>{esc(kr)} {('추천 맥스 딜러' if boss.get('max') else '추천 카운터')} TOP {len(rows) if rows else 6}</h2>
<p>{counter_note(data, boss, rows, source)}</p>
{counter_table}
{('<p>맥스배틀 파티는 <strong>다이맥스·거다이맥스 3마리</strong>이고, 4인 1팀은 <strong>딜러 2·탱커 1·힐러 1</strong>이 기본형이란다. 탱커는 Max Guard로 보스의 단일 공격을 끌어오고, 힐러는 Max Spirit으로 팀을 살린단다. 로비는 4인 1팀으로 나뉘고 최대 100명까지 들어간단다.</p>' if boss.get('max') else '<p>파티는 <strong>메가(또는 원시) 1마리 + 딜러 5마리</strong>가 기본형이란다. 레이드 방에 이미 메가가 있으면 내 메가는 버프가 겹치지 않으니 그림자 딜러를 넣는 편이 낫단다.</p>')}
</section>

<section class="guide-sec" id="raid-cp">
<h2>포획 CP — {'Lv.20 고정' if boss.get('max') else 'Lv.20 · Lv.25'}</h2>
<p>{cp_paragraph(data, boss, cp, catch_weathers)}</p>
{cp_block}
<p class="fineprint">{stats_txt}{(' ' + form_note) if form_note else ''}</p></section>

<section class="guide-sec" id="raid-tips">
<h2>레이드 팁</h2>
{note_html}
<p>인원이 모자라면 <strong>파티 플레이</strong>로 파티 파워를 채우는 쪽이 빠르단다. 일반 공격을 정해진 횟수만큼 넣으면 다음 차지 공격이 2배가 되니, 일반 공격이 빠른 포켓몬이 유리하단다.</p>
<p>몇 명이면 깰지 계산하고 싶으면 허브 레이드 탭의 <strong>인원별 클리어 계산</strong>을 쓰렴. 인원·레벨·날씨·프렌드 보너스를 넣으면 예상 클리어 시간이 나온단다.</p>
</section>

</div>

{tools}

<p class="fineprint guide-fineprint">기준일 {build_date} · 상성·수치는 게임 표기 기준이고 이벤트·업데이트로 달라질 수 있단다. 게임 화면의 값이 우선이란다. 약점·카운터는 사이트의 타입 상성표(data/types.js)와 레이드 카운터 데이터로 계산했고, 포획 CP는 게임 CP 공식으로 계산했단다.</p>

{related_guides(data, related_guide_slugs(boss))}
  </article>

{policy_links(current='raids')}

  <section class="related-guides" aria-labelledby="raid-neighbors">
    <h2 id="raid-neighbors">{neighbor_title}</h2>
    <p class="fineprint">{neighbor_lead}</p>
    <div class="boss-grid">{neighbors_html}</div>
    <a class="guide-hub-back" href="/raid/">{raid_total_text()} 전체 보기 →</a>
  </section>
</main>

{site_footer()}
<script src="../assets/site-search.js?v={SEARCH_V}" defer></script>
</body>
</html>
'''


# ────────────────────────────── 목록 페이지 ──────────────────────────────

def build_index_page(data, now, build_date):
    groups = {'now': [], 'rot': [], 'soon': [], 'past': [], 'ref': []}
    for b in data.bosses:
        groups[phase_of(b, now)].append(b)

    def group_block(key, title, lead):
        items = groups[key]
        if not items:
            return ''
        return (f'<section class="related-guides" aria-labelledby="raid-group-{key}">'
                f'<h2 id="raid-group-{key}">{title} <span class="rel-no">{len(items)}</span></h2>'
                f'<p class="fineprint">{lead}</p>'
                f'<div class="boss-grid">{"".join(boss_chip(data, b, now) for b in items)}</div>'
                f'</section>')

    total = len(data.bosses)
    title = f'레이드 보스 {total}종 약점·카운터·포획 CP 총정리 | {SITE_NAME}'
    desc = (f'포켓몬고 레이드 보스 {total}종의 약점과 추천 카운터 TOP 6, 날씨 부스트, '
            f'Lv.20·Lv.25 포획 CP를 보스별 한 장으로 정리했단다. 지금 열린 레이드부터 곧 시작하는 '
            f'로테이션까지 목록에서 바로 고르렴.')
    keywords = ('포켓몬고 레이드 보스, 레이드 보스 약점, 포켓몬고 카운터, 레이드 CP, '
                '전설 레이드 보스 목록, 메가 레이드, 그림자 레이드, 다이맥스 맥스배틀')
    url = SITE + '/raid/'
    crumb = [('홈', SITE + '/'), (raid_total_text(), url)]
    head = build_head(title, desc, keywords, url, crumb, build_date,
                     og_title=f'레이드 보스 카운터 총정리 — 약점·졸업 기술·포획 CP {total}종 한눈에',
                     og_image='assets/og-raid-20261228.jpg',
                     og_alt=f'레이드 보스 카운터 총정리 — 약점·졸업 기술·포획 CP {total}종 한눈에')

    item_list = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        'name': f'포켓몬고 레이드 보스 {total}종',
        'itemListElement': [
            {'@type': 'ListItem', 'position': i + 1, 'name': b['kr'], 'url': f'{SITE}/raid/{b["id"]}.html'}
            for i, b in enumerate(data.bosses)
        ],
    }

    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
{head}
<script type="application/ld+json">
{json.dumps(item_list, ensure_ascii=False, indent=1)}
</script>
</head>
<body>
{site_header('/#raids', '← 레이드 카운터')}

<main id="main" class="policy-main">
  <nav class="policy-crumb" aria-label="위치">
    <a href="/">홈</a><span aria-hidden="true">›</span><span>레이드 보스 {total}종</span>
  </nav>

{pinned_event_html(now, prefix='../')}

  <article class="panel prose guide-article">
<header class="guide-head"><p class="guide-eyebrow">RAID BOSS INDEX</p><h1 class="guide-title" tabindex="-1">레이드 보스 {total}종 — 약점·카운터·포획 CP</h1><p class="guide-kicker">지금 열린 레이드부터 다음 로테이션까지</p><p class="guide-summary">보스마다 약점 배율·날씨 부스트·포획 CP·추천 카운터 TOP 6을 한 장에 정리했단다.
목록에서 보스를 고르면 그 보스의 카운터와 졸업 기술까지 바로 나온단다.</p><div class="guide-meta"><span>🏹 {total}종</span><span>최종 확인 {build_date}</span></div></header>
<div class="gkey"><p class="gkey-title">읽는 순서</p><ul>
<li><strong>진행 중</strong> — 지금 체육관에서 만날 수 있는 보스란다.</li>
<li><strong>로테이션</strong> — 기간은 같지만 매일 06:00에 보스가 바뀌는 묶음이란다. 여덟 종이 한꺼번에 열리지는 않으니 그날 보스를 확인하렴.</li>
<li><strong>곧 시작</strong> — 다음 로테이션 보스란다. 미리 카운터를 육성해 두면 좋단다.</li>
<li><strong>지난·참고</strong> — 이미 끝났거나 일정이 확정되지 않은 보스도 카운터는 그대로 쓸 수 있단다.</li>
</ul></div>
<p>보스별 페이지에는 <strong>약점 배율(×1.6·×2.56)</strong>, 약점을 부스트하는 날씨, Lv.20·Lv.25 포획 CP, 추천 카운터 TOP 6의 졸업 기술과 DPS가 들어 있단다. 표만 훑어도 파티를 짤 수 있게 정리했단다.</p>
<div class="gtip"><strong>레이드 도는 날 같이 챙기기</strong><p>레이드를 찾아 걷는 날은 거리가 길어서, 같은 걸음으로 다른 보상도 같이 쌓인단다. 일요일 밤에 알 칸을 비워 두면 <a href="/guide/eggs-adventure-sync.html">언제나 모험 모드 주간 보상 알</a>을 받고, 집 근처 짧은 루트를 하나 끼워 걸으면 <a href="/guide/routes-zygarde-cells.html">지가르데 셀</a>까지 챙긴단다. 레이드 딜러를 버디로 두고 돌면 <a href="/guide/buddy-best-buddy.html">최고의 파트너 CP 부스트</a>도 따라온단다.</p></div>
  </article>

{group_block('now', '지금 레이드', '지금 체육관에서 만나는 보스란다. 끝나는 시각이 빠른 순서로 놓았단다.')}
{group_block('rot', '챔피언스 5성 로테이션', '기간은 같고 매일 06:00에 보스가 바뀌는 묶음이란다. 그날 열린 보스는 게임 안 레이드 탭에서 확인하고, 카운터는 여기서 미리 골라 두렴.')}
{group_block('soon', '곧 시작', '시작이 빠른 순서란다. 카운터를 미리 준비해 두렴.')}
{group_block('past', '지난 레이드', '이미 끝난 보스도 다음 재등장 때 카운터를 그대로 쓸 수 있단다.')}
{group_block('ref', '참고 (일정 미확정)', '로테이션 정보가 확정되지 않은 보스란다.')}

{policy_links()}
</main>

{site_footer()}
<script src="../assets/site-search.js?v={SEARCH_V}" defer></script>
</body>
</html>
'''


# ────────────────────────────── 사이트맵 ──────────────────────────────

def sitemap_block(loc, lastmod, changefreq, priority):
    return ('  <url>\n'
            f'    <loc>{loc}</loc>\n'
            f'    <lastmod>{lastmod}</lastmod>\n'
            f'    <changefreq>{changefreq}</changefreq>\n'
            f'    <priority>{priority}</priority>\n'
            '  </url>\n')


def build_sitemap(data, build_date, existing_path, now=None):
    """기존 항목(홈·친구추가·공략·정책)은 그대로 두고 레이드 항목만 새로 만든다.

    기간이 끝난 보스(phase 'past')는 색인 대상이 아니라 사이트맵에서도 뺀다.
    """
    kept = []
    if os.path.exists(existing_path):
        src = open(existing_path, encoding='utf-8').read()
        for m in re.finditer(r'<url>(.*?)</url>', src, re.S):
            body = m.group(1)

            def field(tag, default=''):
                hit = re.search(rf'<{tag}>(.*?)</{tag}>', body, re.S)
                return hit.group(1).strip() if hit else default

            loc = field('loc')
            if not loc or '/raid/' in loc:
                continue
            kept.append(sitemap_block(loc, field('lastmod'), field('changefreq', 'monthly'),
                                      field('priority', '0.5')))

    now = now or datetime.now(KST)
    open_bosses = [b for b in data.bosses if phase_of(b, now) != 'past']
    raid_blocks = [sitemap_block(SITE + '/raid/', build_date, 'daily', '0.9')]
    for b in open_bosses:
        raid_blocks.append(sitemap_block(f'{SITE}/raid/{b["id"]}.html', build_date, 'weekly', '0.7'))

    total = len(kept) + len(raid_blocks)
    # 정적 페이지 수는 사이트가 늘 때마다 바뀌므로(공략 허브·소개 등) 고정 문구 대신 실제 개수로 적는다.
    header = (f'<?xml version="1.0" encoding="UTF-8"?>\n'
              f'<!-- {SITE_NAME} (포켓몬고 허브) — {SITE}/\n'
              f'     정적 페이지 {len(kept)} + 레이드 {len(raid_blocks)} = 총 {total}개 URL.\n'
              f'     끝난 옛 보스 {len(data.bosses) - len(open_bosses)}개는 noindex 라 사이트맵에서 뺐다.\n'
              f'     정적 페이지 항목은 기존 sitemap.xml 값을 그대로 두고, 레이드 항목만 tools/build_raid_pages.py 가,\n'
              f'     이벤트 항목만 tools/build_event_pages.py 가 다시 만든다. -->\n'
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    return header + ''.join(kept) + ''.join(raid_blocks) + '</urlset>\n'


# ────────────────────────────── 실행 ──────────────────────────────

def neighbors_of(data, boss):
    """'같은 시기'에 열리는 보스 — 기간이 실제로 겹치는 보스만 고른다.

    예전에는 시작·종료가 똑같은 보스만 골랐고, 없으면 목록 앞쪽 6종을 그대로 붙여서
    아머드 뮤츠(12/19 하루) 페이지에 이미 끝난 테오키스·메가메타그로스가 '같은 시기'로 붙었다.
    """
    def spans(b):
        return b.get('start'), b.get('end')

    s, e = spans(boss)
    overlapping = []
    if s and e:
        for b in data.bosses:
            if b['id'] == boss['id']:
                continue
            bs, be = spans(b)
            if bs and be and bs < e and be > s:
                overlapping.append(b)
    if overlapping:
        return overlapping[:8], True
    # 기간이 없거나 겹치는 보스가 없으면 목록에서 가까운 보스로 채우되, '같은 시기'라고 쓰지 않는다
    idx = next((i for i, b in enumerate(data.bosses) if b['id'] == boss['id']), 0)
    rest = [b for b in data.bosses if b['id'] != boss['id']]
    rest.sort(key=lambda b: abs(data.bosses.index(b) - idx))
    return rest[:6], False


# ────────────────────────────── 검사 ──────────────────────────────

HREF_RE = re.compile(r'href="([^"]+)"')


def local_target(href, page_name):
    """페이지 안의 href 가 가리키는 저장소 안 경로. 외부·앵커 링크는 None."""
    if href.startswith(('http://', 'https://', 'mailto:', 'data:', '#', 'tel:')):
        return None
    path = href.split('#')[0].split('?')[0]
    if not path:
        return None
    if path.startswith('/'):
        return os.path.join(ROOT, path.lstrip('/'))
    return os.path.normpath(os.path.join(ROOT, 'raid', path))


def check_note_consistency(data):
    """보스 note 의 '○○가 1.6배' 같은 숫자가 타입 상성표 계산값과 맞는지 본다.

    note 는 사람이 쓴 문장이고 약점 표는 data/types.js 계산이라, 둘이 어긋나면
    한 페이지 안에서 서로 다른 말을 하게 된다.
    """
    problems = []
    names = {t['ko']: t['id'] for t in data.types}
    particles = ('이', '가', '은', '는', '도', '을', '를', '과', '와', '만', '의')

    def lookup(word):
        for _ in range(2):
            if word in names:
                return names[word]
            if word and word[-1] in particles:
                word = word[:-1]
            else:
                break
        return names.get(word)

    for boss in data.bosses:
        note = (boss.get('note') or '').replace('\n', ' ')
        if not note:
            continue
        weak = {r['type']: r['mult'] for r in data.weaknesses(boss['types'])}
        for m in re.finditer(r'([가-힣]{1,6}(?:·[가-힣]{1,6})*)\s*(\d(?:\.\d+)?)배', note):
            stated = float(m.group(2))
            for token in m.group(1).split('·'):
                tid = lookup(token)
                if not tid:
                    continue
                actual = weak.get(tid)
                if actual is None or abs(actual - stated) > 0.01:
                    problems.append(
                        f'{boss["id"]}: note 는 {token} ×{stated:g} 라는데 상성표로는 '
                        + ('약점 아님' if actual is None else f'×{actual:g}'))
    return problems


def check_pages(pages, data, sitemap, build_date, now=None):
    """생성한 페이지·사이트맵이 배포해도 되는 상태인지 검사한다. 문제 목록을 돌려준다."""
    problems = []
    now = now or datetime.now(KST)
    past_ids = {b['id'] for b in data.bosses if phase_of(b, now) == 'past'}
    titles, descs, canonicals = {}, {}, {}

    problems += check_note_consistency(data)

    for name, html_text in pages.items():
        where = f'raid/{"index" if name == "index" else name}.html'

        title_m = re.search(r'<title>(.*?)</title>', html_text)
        desc_m = re.search(r'<meta name="description" content="(.*?)">', html_text)
        can_m = re.search(r'<link rel="canonical" href="(.*?)">', html_text)
        og_url = re.search(r'<meta property="og:url" content="(.*?)">', html_text)
        if not title_m:
            problems.append(f'{where}: <title> 없음')
        if not desc_m:
            problems.append(f'{where}: description 없음')
        if not can_m:
            problems.append(f'{where}: canonical 없음')

        title = html.unescape(title_m.group(1)) if title_m else ''
        desc = html.unescape(desc_m.group(1)) if desc_m else ''
        if len(title) > 72:
            problems.append(f'{where}: title {len(title)}자 (72자 이내 권장)')
        if not 40 <= len(desc) <= 165:
            problems.append(f'{where}: description {len(desc)}자 (40~165자 권장)')
        titles.setdefault(title, []).append(where)
        descs.setdefault(desc, []).append(where)

        if can_m and og_url and can_m.group(1) != og_url.group(1):
            problems.append(f'{where}: canonical 과 og:url 이 다르다')
        if can_m:
            canonicals.setdefault(can_m.group(1), []).append(where)

        if html_text.count('<h1') != 1:
            problems.append(f'{where}: h1 이 {html_text.count("<h1")}개')
        if 'None' in re.sub(r'<script.*?</script>', '', html_text, flags=re.S):
            problems.append(f'{where}: 본문에 None 문자열')

        # JSON-LD 는 반드시 해석되는 JSON 이어야 한다
        for i, block in enumerate(re.findall(r'<script type="application/ld\+json">(.*?)</script>', html_text, re.S)):
            try:
                json.loads(block)
            except json.JSONDecodeError as exc:
                problems.append(f'{where}: JSON-LD {i + 1}번 해석 실패 ({exc})')

        # 내부 링크가 실제 파일을 가리키는지
        for href in set(HREF_RE.findall(html_text)):
            target = local_target(html.unescape(href), name)
            if target is None:
                continue
            if not (os.path.isfile(target) or os.path.isdir(target)):
                problems.append(f'{where}: 끊긴 링크 {href}')

        # 이 페이지가 사이트맵에 있는지 — 끝난 보스는 반대로 없어야 한다
        url = can_m.group(1) if can_m else ''
        robots_m = re.search(r'<meta name="robots" content="(.*?)">', html_text)
        robots = robots_m.group(1) if robots_m else ''
        if name in past_ids:
            if 'noindex' not in robots:
                problems.append(f'{where}: 끝난 보스인데 robots 가 {robots!r}')
            if url and f'<loc>{url}</loc>' in sitemap:
                problems.append(f'{where}: 끝난 보스인데 사이트맵에 남아 있다')
        elif name != 'index':
            if 'noindex' in robots:
                problems.append(f'{where}: 진행·예정 보스인데 noindex 다')
            if url and f'<loc>{url}</loc>' not in sitemap:
                problems.append(f'{where}: 사이트맵에 {url} 없음')
        elif url and f'<loc>{url}</loc>' not in sitemap:
            problems.append(f'{where}: 사이트맵에 {url} 없음')

    for title, where in titles.items():
        if len(where) > 1:
            problems.append(f'중복 title: {title} ({where})')
    for desc, where in descs.items():
        if len(where) > 1:
            problems.append(f'중복 description ({where})')
    for url, where in canonicals.items():
        if len(where) > 1:
            problems.append(f'중복 canonical {url} ({where})')

    # 사이트맵: XML 로 해석되고, 모든 loc 이 저장소 파일과 연결되는지
    import xml.etree.ElementTree as ET
    try:
        root = ET.fromstring(sitemap)
    except ET.ParseError as exc:
        problems.append(f'sitemap.xml 해석 실패: {exc}')
    else:
        ns = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
        locs = [e.text for e in root.iter(f'{ns}loc')]
        if len(locs) != len(set(locs)):
            problems.append('sitemap.xml: 중복 URL 있음')
        for loc in locs:
            if not loc.startswith(SITE + '/'):
                problems.append(f'sitemap.xml: 사이트 밖 URL {loc}')
                continue
            rel = loc[len(SITE) + 1:]
            path = os.path.join(ROOT, rel) if rel else ROOT
            if rel == '' or rel.endswith('/'):
                path = os.path.join(path, 'index.html')
            if not os.path.isfile(path):
                problems.append(f'sitemap.xml: 파일이 없는 URL {loc}')
        want_raid = len([b for b in data.bosses if b['id'] not in past_ids]) + 1
        got_raid = len([l for l in locs if '/raid/' in l])
        if got_raid != want_raid:
            problems.append(f'sitemap.xml: 레이드 URL 이 {got_raid}개 (진행·예정 {want_raid}개여야 한다)')

    return problems


def main(argv=None):
    ap = argparse.ArgumentParser(description='레이드 보스 정적 페이지 생성')
    ap.add_argument('--check', action='store_true', help='파일을 쓰지 않고 검사만 한다')
    ap.add_argument('--date', default='', help='기준일 (YYYY-MM-DD, 기본: 오늘 KST)')
    args = ap.parse_args(argv)

    now = datetime.now(KST)
    build_date = args.date or now.strftime('%Y-%m-%d')

    data = Data()
    global BOSS_TOTAL
    BOSS_TOTAL = len(data.bosses)
    pages = {}
    for b in data.bosses:
        nb, same_period = neighbors_of(data, b)
        pages[b['id']] = build_boss_page(data, b, now, build_date, nb, same_period)
    pages['index'] = build_index_page(data, now, build_date)
    sitemap = build_sitemap(data, build_date, os.path.join(ROOT, 'sitemap.xml'), now)

    if args.check:
        problems = check_pages(pages, data, sitemap, build_date, now)
        print(f'[check] 보스 페이지 {len(pages) - 1}개 + 목록 1개 · 사이트맵 {sitemap.count("<url>")}개 URL')
        if problems:
            print(f'[check] 문제 {len(problems)}건')
            for p in problems:
                print('  -', p)
            return 1
        print('[check] 문제 없음')
        return 0

    outdir = os.path.join(ROOT, 'raid')
    os.makedirs(outdir, exist_ok=True)
    for name, content in pages.items():
        path = os.path.join(outdir, 'index.html' if name == 'index' else f'{name}.html')
        with open(path, 'w', encoding='utf-8') as f:
            f.write(content)
    with open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8') as f:
        f.write(sitemap)

    print(f'생성 완료: raid/*.html {len(pages)}개 · sitemap.xml {sitemap.count("<url>")} URL')
    return 0


if __name__ == '__main__':
    sys.exit(main())
