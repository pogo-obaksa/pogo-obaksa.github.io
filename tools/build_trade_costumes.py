#!/usr/bin/env python3
"""data/trade-costumes.js 를 만든다 — 교환 목록 이미지 생성기의 '의상(코스튬)' 목록.

포켓몬고에는 같은 종이라도 옷을 입은 '의상(코스튬)' 개체가 있고, 교환 목록에는
'피카츄 (할로윈 2017)' 처럼 의상을 밝혀 올리는 일이 많다. 그런데 의상은 도감의
지역 폼과 달리 도감번호가 따로 없고, 인게임 아이콘 파일 이름에만 의상 꼬리표가
붙는다(PokeMiners/pogo_assets 의 pm{도감}.cHALLOWEEN_2017.icon.png 처럼).

그래서 여기서는 교환 수요가 많은 의상을 직접 골라(CURATED) 두고,
  · 이름  : 도감의 한글 이름 + ' (의상 이름)'
  · 그림  : 인게임 아이콘 pm{도감}.{의상 꼬리표}.icon.png (없으면 그 항목은 뺀다)
로 목록을 만든다. 그림이 실제로 있는 것만 넣으므로 깨지는 이미지는 0건이다.

사용:  python3 tools/build_trade_costumes.py            (확인하고 다시 생성)
       python3 tools/build_trade_costumes.py --check    (파일만 검사)
       python3 tools/build_trade_costumes.py --list     (고른 의상 목록만 출력)
"""

import json
import re
import sys
import time
import urllib.request

from jsdata import read_literal  # 같은 폴더의 최소 JS 리터럴 파서

ICON_RAW = ('https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/'
            'Images/Pokemon/Addressable%20Assets/')
ICON_CDN = ('https://cdn.jsdelivr.net/gh/PokeMiners/pogo_assets@master/'
            'Images/Pokemon/Addressable%20Assets/')
OUT = 'data/trade-costumes.js'

# ── 교환 수요가 많은 의상 ────────────────────────────────────────────────
# (도감번호, 인게임 아이콘 꼬리표, 화면에 보일 의상 이름)
# 꼬리표는 PokeMiners/pogo_assets 의 아이콘 파일 이름에서 그대로 가져왔다.
CURATED = [
    # 피카츄 가족 — 교환 글에 가장 자주 올라오는 의상들
    (25, 'cHALLOWEEN_2017', '할로윈 2017'),
    (25, 'cHOLIDAY_2016', '홀리데이 2016'),
    (25, 'cONE_YEAR_ANNIVERSARY', '파티모자'),
    (25, 'fPOP_STAR', '팝스타'),
    (25, 'fROCK_STAR', '록스타'),
    (25, 'fDOCTOR', '의사'),
    (25, 'fWCS_2023', 'WCS 2023'),
    (25, 'fGOFEST_2025_GOGGLES_RED', '고페스트 2025'),
    (26, 'cHALLOWEEN_2017', '할로윈 2017'),
    (172, 'cHOLIDAY_2016', '홀리데이 2016'),
    # 잠만보 잠모자 · 할로윈 2020 세 마리
    (143, 'cNIGHTCAP', '잠모자'),
    (94, 'fCOSTUME_2020', '할로윈 2020'),
    (131, 'fCOSTUME_2020', '할로윈 2020'),
    (302, 'fCOSTUME_2020', '할로윈 2020'),
    # 할로윈 2019·2022·2023·2024
    (1, 'fFALL_2019', '할로윈 2019'),
    (4, 'fFALL_2019', '할로윈 2019'),
    (7, 'fFALL_2019', '할로윈 2019'),
    (37, 'cFALL_2022', '할로윈 2022'),
    (38, 'cFALL_2022', '할로윈 2022'),
    (104, 'cFALL_2023', '할로윈 2023'),
    (149, 'cFALL_2023', '할로윈 2023'),
    (656, 'cFALL_2024', '할로윈 2024'),
    (722, 'cFALL_2024', '할로윈 2024'),
    (658, 'cFALL_2024', '할로윈 2024'),
    # 겨울·홀리데이
    (133, 'cHOLIDAY_2022', '홀리데이 2022'),
    (197, 'cHOLIDAY_2022', '홀리데이 2022'),
    (471, 'cHOLIDAY_2022', '홀리데이 2022'),
    (54, 'cHOLIDAY_2023', '홀리데이 2023'),
    (225, 'fWINTER_2020', '겨울 2020'),
    # 봄·여름·GO페스트
    (133, 'cSPRING_2023', '봄 2023'),
    (196, 'fGOFEST_2024_SSCARF', '고페스트 2024'),
    (197, 'fGOFEST_2024_MSCARF', '고페스트 2024'),
    (54, 'fSWIM_2025', '수영 2025'),
]

HEADER = """/* =========================================================
   오박사의 포켓몬고 허브 — 교환 목록용 의상(코스튬) 데이터 (자동 생성 파일, 직접 고치지 마세요)
   생성: tools/build_trade_costumes.py
   원본: data/pokedex.js (한글 이름) + PokeMiners/pogo_assets (인게임 의상 아이콘)
   HUB_TRADE_COSTUMES : 도감 기본 종에 옷을 입힌 의상 배열
     b 기본 종 도감번호 / n 화면에 보일 이름 / c 인게임 아이콘 꼬리표 / l 의상 이름
   ========================================================= */
"""


def norm(text):
    return re.sub(r'[^a-z0-9]', '', str(text).lower())


def load_dex():
    with open('data/pokedex.js', encoding='utf-8') as fh:
        src = fh.read()
    dex = read_literal(src, 'HUB_POKEDEX')
    if not dex:
        raise SystemExit('data/pokedex.js 에서 HUB_POKEDEX 를 찾지 못했습니다')
    return {p['id']: p for p in dex}


def head_ok(url, tries=3):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, method='HEAD',
                                         headers={'User-Agent': 'pogo-obaksa-build/1.0'})
            with urllib.request.urlopen(req, timeout=30) as res:
                if res.status == 200 and int(res.headers.get('content-length') or 0) > 1000:
                    return True
        except Exception:
            pass
        time.sleep(0.4 * (attempt + 1))
    return False


def icon_ok(dex, suffix):
    name = 'pm%d.%s.icon.png' % (dex, suffix)
    return head_ok(ICON_RAW + name) or head_ok(ICON_CDN + name)


def build():
    dex = load_dex()
    rows = []
    seen = set()
    skipped = []
    for poke_id, suffix, label in CURATED:
        if (poke_id, suffix) in seen:
            continue
        seen.add((poke_id, suffix))
        base = dex.get(poke_id)
        if not base:
            skipped.append('도감에 없음: %d' % poke_id)
            continue
        if not icon_ok(poke_id, suffix):
            skipped.append('아이콘 없음: pm%d.%s' % (poke_id, suffix))
            continue
        rows.append({
            'b': poke_id,
            'n': '%s (%s)' % (base['n'], label),
            'c': suffix,
            'l': label,
        })
    names = [r['n'] for r in rows]
    dupes = sorted({n for n in names if names.count(n) > 1})
    if dupes:
        raise SystemExit('이름이 겹칩니다: %s' % ', '.join(dupes))
    rows.sort(key=lambda r: (r['b'], r['n']))
    body = ',\n'.join(
        '{"b":%d,"n":"%s","c":"%s","l":"%s"}' % (r['b'], r['n'], r['c'], r['l']) for r in rows
    )
    return HEADER + '\nwindow.HUB_TRADE_COSTUMES = [\n' + body + '\n];\n', skipped


def main():
    if '--check' in sys.argv:
        with open(OUT, encoding='utf-8') as fh:
            text = fh.read()
        print('줄 수', len(text.splitlines()), '· 의상', text.count('{"b"'))
        return
    text, skipped = build()
    if '--list' in sys.argv:
        for line in text.splitlines():
            if line.startswith('{"b"'):
                print(line)
        return
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(text)
    print('%s — 의상 %d개' % (OUT, text.count('{"b"')))
    if skipped:
        print('건너뜀:', ', '.join(skipped))


if __name__ == '__main__':
    main()
