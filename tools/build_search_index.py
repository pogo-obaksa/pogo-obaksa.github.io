"""사이트 통합 검색 인덱스(data/search-index.js)를 만든다.

상단 돋보기(assets/site-search.js)가 처음 열릴 때 이 파일을 한 번만 불러 쓴다.
그래서 항목은 짧은 키로 줄인다 — t 제목 / u 주소 / c 분류 / d 설명 / k 검색어 / i 그림 번호.

  c  tool(도구·계산기) · guide(공략) · event(일정) · raid(레이드 보스) · page(안내)
  u  루트 기준 상대 주소('guide/x.html') 또는 허브 안 주소('?tab=pokedex')
  k  제목·소제목·태그를 붙여 둔 검색용 문자열(사람이 읽지 않는다)

도감 1,124종은 dex 배열에 [도감번호, 이름, 영문명, 초성] 네 칸으로만 넣는다.

원본이 바뀌면 이 스크립트를 다시 돌린다.

  python3 tools/build_search_index.py            # 쓰기
  python3 tools/build_search_index.py --check    # 현재 파일과 대조만
"""
import json
import os
import re
import sys
import html as htmllib
from datetime import datetime, timezone, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from jsdata import read_literal  # noqa: E402

OUT = os.path.join(ROOT, 'data', 'search-index.js')
KST = timezone(timedelta(hours=9))
VERSION = '20261216a'

GUIDE_DIR = os.path.join(ROOT, 'guide')
RAID_DIR = os.path.join(ROOT, 'raid')
EVENT_DIR = os.path.join(ROOT, 'events')

# 공략 본문에서 검색어로 넣지 않을 소제목(모든 글에 똑같이 붙는 틀)
SKIP_H2 = {
    '이 글과 함께 쓰는 도구', '함께 읽을 공략', '먼저 결론부터',
}

# ── 도구·계산기 목록 (손으로 관리) ─────────────────────────────────
TOOLS = [
    dict(t='한글 검색식 생성기', u='?tab=pokedex&anchor=sg-panel',
         d='박스 정리에 쓸 검색어를 한국어 그대로 만들어 복사',
         k='검색식 박스 정리 검색어 필터 복사 정리 검색식 만들기'),
    dict(t='배틀리그 IV 순위 계산기', u='iv.html',
         d='4,096가지 조합 중 내 개체값 순위·도달 레벨·실제 CP',
         k='배틀리그 IV 개체값 순위 슈퍼리그 하이퍼리그 스탯프로덕트 계산기'),
    dict(t='파티 3마리 약점 진단', u='?tab=tier&anchor=party-panel',
         d='내 파티가 어떤 타입에 약한지 한글로 정리',
         k='파티 약점 진단 상성 파티 짜기 3마리'),
    dict(t='레이드 덱 6마리 진단', u='?tab=raids&anchor=deck-panel',
         d='내 주력 딜러가 못 찌르는 타입과 이번 주 보스 빈틈',
         k='레이드 덱 6마리 진단 딜러 커버리지'),
    dict(t='1시간 파밍 계산기', u='?tab=powerup&calc=farm',
         d='커뮤니티 데이·스포트라이트에 쌓이는 모래·사탕·XL',
         k='파밍 계산기 별의모래 사탕 사탕XL 커뮤니티데이 스포트라이트'),
    dict(t='강화 비용 계산기 (육성)', u='?tab=powerup',
         d='레벨 구간별 별의모래·사탕·사탕XL 비용',
         k='육성 강화 비용 계산기 별의모래 사탕 사탕XL 레벨업'),
    dict(t='모자람 진단 (도달 레벨 역산)', u='?tab=powerup&calc=rev',
         d='가진 모래·사탕으로 몇 레벨까지 오르는지, 40·50까지 얼마나 모자란지',
         k='모자람 진단 역산 도달 레벨 계산기 사탕 별의모래'),
    dict(t='교환 별의모래 계산기', u='trade-cost.html',
         d='친구 단계·도감 등록·특별교환으로 드는 별의모래',
         k='교환 별의모래 계산기 확정 반짝이 럭키 특별교환 친구 단계'),
    dict(t='그림자 정화 판독기', u='purify.html',
         d='정화 후 IV·정화 비용·유지/정화 판정',
         k='그림자 정화 판독기 정화 비용 IV 유지 보류'),
    dict(t='교환 목록 이미지 만들기', u='trade.html',
         d='원해요·드려요 교환 목록을 이미지 한 장으로',
         k='교환 목록 이미지 원해요 드려요 코스튬 폼 시트'),
    dict(t='레이드 인원별 클리어 계산', u='?tab=raids&anchor=raid-count',
         d='몇 명이면 이 보스를 깰 수 있나, 남는 시간까지',
         k='레이드 인원 클리어 몇 명 계산 몇명이면'),
    dict(t='타입 상성 계산기', u='?tab=raids&anchor=type-panel',
         d='방어 타입 1~2개로 18타입 배율을 한 번에',
         k='타입 상성 배율 약점 반감 무효 계산기'),
    dict(t='PvP 티어 TOP 30', u='?tab=tier',
         d='슈퍼·하이퍼·마스터리그 인기 순위',
         k='PvP 티어 배틀리그 순위 TOP30 슈퍼리그 하이퍼리그 마스터리그'),
    dict(t='타입별 레이드 티어 TOP 10', u='?tab=tier&anchor=pve-panel',
         d='공격 타입별 레이드 딜러 순위',
         k='레이드 티어 TOP10 딜러 순위 타입별'),
    dict(t='한글 도감 (1,124종)', u='?tab=pokedex',
         d='이름·초성·도감번호 검색, 이로치·최대 CP·기술',
         k='도감 포켓몬 이름 초성 도감번호 이로치 최대CP 종족값 기술'),
    dict(t='레이드 보스 약점·카운터', u='?tab=raids',
         d='진행 중·예정 보스의 약점과 추천 딜러 TOP 6',
         k='레이드 카운터 약점 보스 추천 딜러 졸업스킬'),
    dict(t='이벤트 일정 (한국 시간)', u='?tab=events',
         d='진행 중·곧 시작하는 일정과 남은 시간',
         k='일정 이벤트 커뮤니티데이 레이드아워 스포트라이트 카운트다운'),
    dict(t='트레이너 코드 친구추가', u='friends.html',
         d='레이드 초대·선물 교환할 트레이너 찾기',
         k='친구추가 트레이너 코드 선물 레이드 초대 게시판'),
    dict(t='사이트 소개·데이터 출처', u='about.html',
         d='누가 어떤 자료로 만드나, 데이터 출처와 편집 원칙',
         k='소개 데이터 출처 운영자 편집 원칙'),
    dict(t='문의·오류 제보', u='contact.html',
         d='오류 제보·게시판 글 삭제 요청·광고 문의',
         k='문의 오류 제보 삭제 요청 광고 제휴'),
]


# ────────────────────────────── 도우미 ──────────────────────────────
def strip_tags(s):
    s = re.sub(r'<[^>]+>', ' ', s or '')
    return norm(htmllib.unescape(s))


def norm(s):
    s = (s or '').replace('\u00a0', ' ')
    s = re.sub(r'\\n|\s+', ' ', s)
    return s.strip()


def cut(s, n):
    s = norm(s)
    return s if len(s) <= n else s[:n - 1].rstrip() + '…'


def uniq_words(s):
    seen, out = set(), []
    for w in norm(s).split(' '):
        w = w.strip('·,()[]「」"\'')
        if len(w) < 2 or w in seen:
            continue
        seen.add(w)
        out.append(w)
    return ' '.join(out)


CHO = list('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ')


def choseong(text):
    """한글 음절만 초성으로 바꾼다 — '마릴' → 'ㅁㄹ'"""
    out = []
    for ch in text:
        o = ord(ch)
        if 0xAC00 <= o <= 0xD7A3:
            out.append(CHO[(o - 0xAC00) // 588])
    return ''.join(out)


def read_page(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def page_title(src, drop_site=True):
    m = re.search(r'<title>(.*?)</title>', src, re.S)
    t = strip_tags(m.group(1)) if m else ''
    if drop_site:
        t = re.split(r'\s*\|\s*오박사의 포켓몬 백과사전', t)[0]
    return t.strip()


def meta_desc(src):
    m = re.search(r'<meta name="description" content="(.*?)">', src, re.S)
    return strip_tags(m.group(1)) if m else ''


# ────────────────────────────── 공략 21편 ──────────────────────────────
def build_guides():
    items = []
    for name in sorted(os.listdir(GUIDE_DIR)):
        if not name.endswith('.html') or name == 'index.html':
            continue
        src = read_page(os.path.join(GUIDE_DIR, name))
        title = page_title(src)
        eb = re.search(r'class="guide-eyebrow">(.*?)</p>', src, re.S)
        eyebrow = strip_tags(eb.group(1)) if eb else ''
        kk = re.search(r'class="guide-kicker">(.*?)</p>', src, re.S)
        kicker = strip_tags(kk.group(1)) if kk else ''
        sm = re.search(r'class="guide-summary">(.*?)</p>', src, re.S)
        summary = strip_tags(sm.group(1)) if sm else meta_desc(src)
        h2s = []
        for h in re.findall(r'<h2[^>]*>(.*?)</h2>', src, re.S):
            h = strip_tags(h)
            if h and h not in SKIP_H2:
                h2s.append(h)
        no = ''
        m = re.match(r'GUIDE\s*(\d+)', eyebrow)
        if m:
            no = 'GUIDE ' + m.group(1)
        k = uniq_words(' '.join([no, eyebrow, kicker, cut(summary, 170)] + h2s[:12]))
        items.append(dict(t=title, u='guide/' + name, c='guide',
                          d=cut(kicker or summary, 90), k=k))
    # 공략 목록 페이지
    idx = read_page(os.path.join(GUIDE_DIR, 'index.html'))
    items.append(dict(t='공략 21편 전체 보기', u='guide/',
                      c='guide', d=cut(meta_desc(idx) or page_title(idx), 90),
                      k=uniq_words('공략 목록 전체 모음 가이드 초보 복귀 ' + meta_desc(idx))))
    return items


# ────────────────────────────── 레이드 보스 34종 ──────────────────────────────
def load_types():
    src = read_page(os.path.join(ROOT, 'data', 'types.js'))
    types = read_literal(src, 'TYPES')
    return {t['id']: t['ko'] for t in types}


def build_raids(type_ko):
    src = read_page(os.path.join(ROOT, 'data', 'raids.js'))
    bosses = read_literal(src, 'BOSSES')
    items = []
    for b in bosses:
        tko = ' · '.join(type_ko.get(t, t) for t in (b.get('types') or []))
        desc = ' · '.join(x for x in [b.get('tier', ''), tko, b.get('avail', '')] if x)
        k = uniq_words(' '.join([
            b.get('kr', ''), b.get('en', ''), b.get('tier', ''), tko,
            b.get('avail', ''), b.get('note', ''),
        ]))
        item = dict(t=b['kr'], u='raid/' + b['id'] + '.html', c='raid',
                    d=cut(desc, 90), k=k)
        if b.get('dex'):
            item['i'] = b['dex']
        items.append(item)
    idx = read_page(os.path.join(RAID_DIR, 'index.html'))
    items.append(dict(t='레이드 보스 전체 (약점·카운터)', u='raid/',
                      c='raid', d=cut(meta_desc(idx) or page_title(idx), 90),
                      k=uniq_words('레이드 보스 전체 목록 약점 카운터 ' + meta_desc(idx))))
    return items


# ────────────────────────────── 이벤트 일정 ──────────────────────────────
CAT_LABEL = {'raid': '레이드', 'spotlight': '스포트라이트 아워', 'max': '맥스배틀',
             'community': '커뮤니티 데이', 'event': '메인 이벤트', 'gbl': 'GO 배틀리그'}


def load_events():
    src = read_page(os.path.join(ROOT, 'data', 'events.js'))
    raw = read_literal(src, 'EVENTS')
    out = []
    for call in raw:
        args = call['args']
        ev = {'id': args[0], 'title': args[1], 'start': args[2], 'end': args[3],
              'category': args[4]}
        ev.update(args[5] or {})
        out.append(ev)
    return out


def build_events(now):
    items = []
    # 1) 일정을 글로 정리한 정적 페이지 (events/*.html)
    for name in sorted(os.listdir(EVENT_DIR)):
        if not name.endswith('.html') or name == 'index.html':
            continue
        src = read_page(os.path.join(EVENT_DIR, name))
        title = page_title(src)
        desc = meta_desc(src)
        k = uniq_words(title + ' ' + desc + ' ' +
                       ' '.join(strip_tags(h) for h in re.findall(r'<h2[^>]*>(.*?)</h2>', src, re.S)[:8]))
        items.append(dict(t=title, u='events/' + name, c='event', d=cut(desc, 96), k=k))
    idx = read_page(os.path.join(EVENT_DIR, 'index.html'))
    items.append(dict(t='이벤트 일정 전체 보기', u='events/',
                      c='event', d=cut(meta_desc(idx) or page_title(idx), 96),
                      k=uniq_words('이벤트 일정 전체 목록 이번 주 곧 시작 ' + meta_desc(idx))))

    # 2) 일정 데이터 중 아직 안 끝난 것 — 페이지가 있으면 그 페이지로 보낸다
    for ev in load_events():
        if ev.get('page'):
            continue
        end = ev.get('end') or ''
        try:
            end_dt = datetime.fromisoformat(end) if end else None
        except ValueError:
            end_dt = None
        if end_dt and end_dt < now:
            continue
        badge = ev.get('badge') or CAT_LABEL.get(ev.get('category'), '')
        desc = norm(ev.get('desc') or '')
        k = uniq_words(' '.join([ev['title'], badge, desc, norm(ev.get('tip') or ''),
                                 ' '.join(ev.get('tags') or []) if isinstance(ev.get('tags'), list) else '']))
        item = dict(t=ev['title'], u='?tab=events', c='event', d=cut(desc or badge, 96), k=k)
        if ev.get('start'):
            item['s'] = ev['start']
        if end:
            item['e'] = end
        if ev.get('pokemonId'):
            item['i'] = ev['pokemonId']
        items.append(item)
    return items


# ────────────────────────────── 도감 ──────────────────────────────
def build_dex():
    src = read_page(os.path.join(ROOT, 'data', 'pokedex.js'))
    base = read_literal(src, 'HUB_POKEDEX')
    forms = read_literal(read_page(os.path.join(ROOT, 'data', 'pokedex-forms.js')), 'HUB_DEX_FORMS')
    rows = []
    for p in base:
        rows.append([p['id'], p['n'], p.get('e', ''), choseong(p['n'])])
    for f in forms:
        n = f.get('n') or ''
        rows.append([f['id'], n, f.get('e', ''), choseong(re.sub(r'\s*\(.*?\)', '', n))])
    return rows


# ────────────────────────────── 쓰기 ──────────────────────────────
def build():
    now = datetime.now(KST)
    type_ko = load_types()
    items = []
    items += [dict(t=x['t'], u=x['u'], c='tool', d=x['d'], k=uniq_words(x['t'] + ' ' + x['k']))
              for x in TOOLS]
    items += build_guides()
    items += build_raids(type_ko)
    items += build_events(now)
    dex = build_dex()

    data = dict(v=VERSION, built=now.strftime('%Y-%m-%d'),
                quick=['별의모래', '그림자 정화', '박스 정리 검색식', '칠색조',
                       '배틀리그 IV', '메가진화', '커뮤니티 데이', '따라큐'],
                items=items, dex=dex)

    body = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    head = (
        '/* =========================================================\n'
        '   오박사의 포켓몬 백과사전 — 사이트 통합 검색 인덱스 (자동 생성 파일, 직접 고치지 마세요)\n'
        '   생성: tools/build_search_index.py\n'
        '   쓰는 곳: assets/site-search.js — 상단 돋보기 검색이 처음 열릴 때 한 번만 부른다.\n'
        '     v      인덱스 판(주소의 ?v= 와 함께 올린다)\n'
        '     quick  검색어를 넣기 전에 보여 줄 자주 찾는 검색어\n'
        '     items  {t 제목, u 주소, c 분류(tool|guide|event|raid), d 설명, k 검색어, i 그림 번호, s·e 일정 시각}\n'
        '     dex    [도감번호, 이름, 영문명, 초성] — 1,124종\n'
        '   데이터가 바뀌면 tools/build_search_index.py 를 다시 돌린다.\n'
        '   ========================================================= */\n'
        'window.HUB_SEARCH = ' + body + ';\n'
    )
    return head


def main():
    text = build()
    check = '--check' in sys.argv
    old = read_page(OUT) if os.path.exists(OUT) else ''
    if check:
        print('same' if old == text else 'different')
        return 0 if old == text else 1
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(text)
    print('wrote %s (%d bytes)' % (os.path.relpath(OUT, ROOT), len(text.encode('utf-8'))))
    return 0


if __name__ == '__main__':
    sys.exit(main())
