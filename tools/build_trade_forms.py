#!/usr/bin/env python3
"""data/trade-forms.js 를 만든다 — 교환 목록 이미지 생성기의 '폼' 목록.

도감(data/pokedex.js)은 기본 종(1~1025)만 담고 있어서 지역 폼·메가진화·거다이맥스·
합체·모습 변화 같은 폼이 빠져 있다. 교환 글에는 그 폼이 자주 올라오므로,
PokeMiners/pogo_assets 의 인게임 아이콘 목록 전체에서 폼 꼬리표(f*)를 모아 만든다.

  · 이름 : 도감의 한글 이름 + ' (폼 이름)'   예) 리자몽 (메가 X) · 큐레무 (블랙)
  · 그림 : 인게임 아이콘 pm{도감}.{꼬리표}.icon.png
  · id   : PokeAPI 폼 번호(동결 표 · 예전 저장값 호환). 없으면 기본 종 도감번호.

거다이맥스처럼 인게임 아이콘이 아직 없는 폼(멜메탈·아머까오 등)은 PokeAPI 폼 번호를
그대로 두고, 화면에서는 공식 일러스트로 대신 그린다.

사용:  python3 tools/build_trade_forms.py            (캐시로 다시 생성)
       python3 tools/build_trade_forms.py --refresh  (아이콘 목록을 새로 받고 생성)
       python3 tools/build_trade_forms.py --check    (지금 파일이 규칙에 맞는지 검사)
       python3 tools/build_trade_forms.py --list     (생성될 목록만 출력)
"""

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trade_assets as ta  # noqa: E402

OUT = 'data/trade-forms.js'

# PokeAPI 폼 번호 — 예전 파일에서 그대로 가져온 표(기본 종|폼 이름 → 폼 번호).
# 도감에 폼 id 가 따로 있는 폼(지역 폼·거다이맥스)만 값이 있고, 나머지는 기본 종 번호를 쓴다.
POKEAPI_IDS = {
    19: {'알로라': 10091}, 20: {'알로라': 10092}, 26: {'알로라': 10100},
    27: {'알로라': 10101}, 28: {'알로라': 10102}, 37: {'알로라': 10103},
    38: {'알로라': 10104}, 50: {'알로라': 10105}, 51: {'알로라': 10106},
    52: {'알로라': 10107, '가라르': 10161}, 53: {'알로라': 10108},
    74: {'알로라': 10109}, 75: {'알로라': 10110}, 76: {'알로라': 10111},
    88: {'알로라': 10112}, 89: {'알로라': 10113}, 103: {'알로라': 10114},
    105: {'알로라': 10115},
    77: {'가라르': 10162}, 78: {'가라르': 10163}, 79: {'가라르': 10164},
    80: {'가라르': 10165}, 83: {'가라르': 10166}, 110: {'가라르': 10167},
    122: {'가라르': 10168}, 144: {'가라르': 10169}, 145: {'가라르': 10170},
    146: {'가라르': 10171}, 199: {'가라르': 10172}, 222: {'가라르': 10173},
    263: {'가라르': 10174}, 264: {'가라르': 10175}, 554: {'가라르': 10176},
    562: {'가라르': 10179}, 618: {'가라르': 10180},
    58: {'히스이': 10229}, 59: {'히스이': 10230}, 100: {'히스이': 10231},
    101: {'히스이': 10232}, 157: {'히스이': 10233}, 211: {'히스이': 10234},
    215: {'히스이': 10235}, 503: {'히스이': 10236}, 549: {'히스이': 10237},
    570: {'히스이': 10238}, 571: {'히스이': 10239}, 628: {'히스이': 10240},
    705: {'히스이': 10241}, 706: {'히스이': 10242}, 713: {'히스이': 10243},
    724: {'히스이': 10244},
    128: {'팔데아 컴뱃': 10250, '팔데아 블레이즈': 10251, '팔데아 아쿠아': 10252},
    194: {'팔데아': 10253},
    3: {'거다이맥스': 10195}, 6: {'거다이맥스': 10196}, 9: {'거다이맥스': 10197},
    12: {'거다이맥스': 10198}, 25: {'거다이맥스': 10199}, 52: {'거다이맥스': 10200},
    68: {'거다이맥스': 10201}, 94: {'거다이맥스': 10202}, 99: {'거다이맥스': 10203},
    131: {'거다이맥스': 10204}, 133: {'거다이맥스': 10205}, 143: {'거다이맥스': 10206},
    569: {'거다이맥스': 10207}, 809: {'거다이맥스': 10208}, 812: {'거다이맥스': 10209},
    815: {'거다이맥스': 10210}, 818: {'거다이맥스': 10211}, 823: {'거다이맥스': 10212},
    826: {'거다이맥스': 10213}, 834: {'거다이맥스': 10214}, 839: {'거다이맥스': 10215},
    841: {'거다이맥스': 10216}, 842: {'거다이맥스': 10217}, 844: {'거다이맥스': 10218},
    849: {'거다이맥스·하이톤': 10219, '거다이맥스·로우톤': 10228},
    851: {'거다이맥스': 10220}, 858: {'거다이맥스': 10221}, 861: {'거다이맥스': 10222},
    869: {'거다이맥스': 10223}, 879: {'거다이맥스': 10224}, 884: {'거다이맥스': 10225},
    892: {'거다이맥스·일격': 10226, '거다이맥스·연격': 10227},
}

# 인게임 아이콘 없이 폼 번호만 있는 거다이맥스 — (기본 종, 화면에 보일 이름)
GMAX_EXTRA = [
    (809, '멜메탈'), (823, '아머까오'), (826, '이올브'), (834, '갈가부기'),
    (839, '석탄산'), (841, '애프룡'), (842, '단지래플'), (844, '사다이사'),
    (851, '다태우지네'), (858, '브리무음'), (869, '마휘핑'), (879, '대왕끼리동'),
]

KIND_RANK = {'alola': 0, 'galar': 1, 'hisui': 2, 'paldea': 3, 'mega': 4,
             'gmax': 5, 'special': 6}

HEADER = """/* =========================================================
   오박사의 포켓몬고 허브 — 교환 목록용 폼 데이터 (자동 생성 파일, 직접 고치지 마세요)
   생성: tools/build_trade_forms.py
   원본: data/pokedex.js (한글 이름) + PokeMiners/pogo_assets (인게임 폼 아이콘)
   HUB_TRADE_FORMS : 도감에 없는 지역 폼·메가진화·거다이맥스·특수 폼 배열
     id 그림 id(폼 번호·없으면 기본 종) / n 화면에 보일 이름 / b 기본 종 도감번호
     k 폼 종류(alola·galar·hisui·paldea·mega·gmax·special) / c 인게임 아이콘 꼬리표
   ========================================================= */
"""


def build(refresh=False):
    icons, _ = ta.fetch_inventory(force=refresh)
    dex = ta.load_dex()

    rows = []
    for poke_id in sorted(icons):
        base = dex.get(poke_id)
        if not base:
            continue
        for suffix in sorted(icons[poke_id]):
            got = ta.form_of(poke_id, suffix)
            if not got:
                continue
            kind, label = got
            alias = ta.form_alias(poke_id, suffix)
            rows.append({
                'id': POKEAPI_IDS.get(poke_id, {}).get(label, poke_id),
                'n': '%s (%s)' % (base['n'], label),
                'b': poke_id,
                'k': kind,
                'c': suffix,
                'l': label,
                't': alias,
            })

    have_gmax = {r['b'] for r in rows if r['k'] == 'gmax'}
    for poke_id, name in GMAX_EXTRA:
        base = dex.get(poke_id)
        if not base or poke_id in have_gmax:
            continue
        rows.append({
            'id': POKEAPI_IDS[poke_id]['거다이맥스'],
            'n': '%s (거다이맥스)' % name,
            'b': poke_id,
            'k': 'gmax',
            'c': '',
            'l': '거다이맥스',
            't': '',
        })

    names = [r['n'] for r in rows]
    dupes = sorted({n for n in names if names.count(n) > 1})
    if dupes:
        raise SystemExit('이름이 겹칩니다: ' + ', '.join(dupes))
    ids = [r['id'] for r in rows]
    id_dupes = sorted({i for i in ids if ids.count(i) > 1})
    if id_dupes:
        # 같은 종의 폼이 여럿이면 그림 id 가 같을 수 있다 — 아이콘 꼬리표로 구분되므로 괜찮다
        print('알림: 그림 id 공유 %d개' % len(id_dupes))

    rows.sort(key=lambda r: (KIND_RANK[r['k']], r['b'], r['l'], r['c']))
    lines = ['{"id":%d,"n":"%s","b":%d,"k":"%s","c":"%s"%s}' % (
        r['id'], r['n'], r['b'], r['k'], r['c'],
        ', "t":"%s"' % r['t'] if r['t'] else '') for r in rows]
    body = ',\n'.join(lines)
    return HEADER + '\nwindow.HUB_TRADE_FORMS = [\n' + body + '\n];\n', rows


def check():
    with open(OUT, encoding='utf-8') as fh:
        text = fh.read()
    start = text.index('window.HUB_TRADE_FORMS = [') + len('window.HUB_TRADE_FORMS = ')
    rows = json.loads(text[start:text.rindex(']') + 1])
    print('줄 수 %d · 폼 %d종 (기본 종 %d)' % (
        len(text.splitlines()), len(rows), len({r['b'] for r in rows})))
    names = [r['n'] for r in rows]
    dupes = sorted({n for n in names if names.count(n) > 1})
    if dupes:
        raise SystemExit('이름이 겹칩니다: ' + ', '.join(dupes))
    must = {'id', 'n', 'b', 'k', 'c'}
    bad = [r for r in rows if not must.issubset(set(r)) or not r['n'] or not r['b']]
    if bad:
        raise SystemExit('형식이 다른 항목: %s' % bad[:3])
    print('이름 겹침 없음 · 항목 형식 정상')


def main():
    if '--check' in sys.argv:
        check()
        return
    text, rows = build(refresh='--refresh' in sys.argv)
    if '--list' in sys.argv:
        for r in rows:
            print('%-4d %-10s %-30s %s' % (r['b'], r['k'], r['c'], r['n']))
        return
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(text)
    print('%s — 폼 %d종 (기본 종 %d)' % (OUT, len(rows), len({r['b'] for r in rows})))


if __name__ == '__main__':
    main()
