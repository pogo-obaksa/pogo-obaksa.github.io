#!/usr/bin/env python3
"""data/trade-costumes.js 를 만든다 — 교환 목록 이미지 생성기의 '의상(코스튬)' 목록.

포켓몬고에는 같은 종이라도 옷을 입은 개체가 있고, 교환 글에는 '피카츄 (할로윈 2017)',
'파이리 (고글 2026)'처럼 의상을 밝혀 올리는 일이 많다. 의상은 도감번호가 따로 없고
인게임 아이콘 파일 이름에만 꼬리표가 붙으므로, PokeMiners/pogo_assets 의 아이콘 목록
전체에서 의상 꼬리표(c*)와 옷으로 분류한 꼬리표(fGOFEST_… 등)를 모아 만든다.

  · 이름 : 도감의 한글 이름 + ' (의상 이름)'
  · 그림 : 인게임 아이콘 pm{도감}.{꼬리표}.icon.png (없으면 그 항목은 넣지 않는다)

같이 굽는 것
  · HUB_TRADE_G2 — 암컷 아이콘(pm{도감}.{꼬리표}.g2.icon.png)이 있는 조합.
    성별 토글을 켜면 이 목록에 있는 항목만 암컷 그림으로 바뀐다.

사용:  python3 tools/build_trade_costumes.py            (캐시로 다시 생성)
       python3 tools/build_trade_costumes.py --refresh  (아이콘 목록을 새로 받고 생성)
       python3 tools/build_trade_costumes.py --check    (지금 파일이 규칙에 맞는지 검사)
       python3 tools/build_trade_costumes.py --list     (생성될 목록만 출력)
"""

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trade_assets as ta  # noqa: E402

OUT = 'data/trade-costumes.js'

HEADER = """/* =========================================================
   오박사의 포켓몬고 허브 — 교환 목록용 의상(코스튬) 데이터 (자동 생성 파일, 직접 고치지 마세요)
   생성: tools/build_trade_costumes.py
   원본: data/pokedex.js (한글 이름) + PokeMiners/pogo_assets (인게임 의상 아이콘)
   HUB_TRADE_COSTUMES : 도감 기본 종에 옷을 입힌 의상 배열
     b 기본 종 도감번호 / n 화면에 보일 이름 / c 인게임 아이콘 꼬리표 / l 의상 이름
   HUB_TRADE_G2 : 암컷 아이콘(g2)이 있는 조합 — '도감번호|꼬리표'
   ========================================================= */
"""


def build(refresh=False):
    icons, female = ta.fetch_inventory(force=refresh)
    dex = ta.load_dex()

    rows = []
    missing_label = []
    skipped = []
    same_as_base = []
    for poke_id in sorted(icons):
        base = dex.get(poke_id)
        if not base:
            skipped.append('도감에 없음: %d' % poke_id)
            continue
        sufs = icons[poke_id]
        for suffix in sorted(sufs):
            if not ta.is_costume(poke_id, suffix):
                continue
            if suffix in ta.COSTUME_SKIP or (poke_id, suffix) in ta.COSTUME_SKIP_BY_DEX:
                continue
            # 같은 그림의 재등장판(_NOEVOLVE)이 같은 종에 또 있으면 한 번만 남긴다
            if suffix.endswith('_NOEVOLVE') and suffix[:-len('_NOEVOLVE')] in sufs:
                continue
            label = ta.costume_label(poke_id, suffix)
            if not label:
                missing_label.append('%d %s' % (poke_id, suffix))
                continue
            # 이름만 다르고 그림이 기본 종과 똑같은 에셋(예: 뮤츠 '1주년')은 뺀다
            if ta.same_art(poke_id, suffix, ''):
                same_as_base.append('%s %s' % (base['n'], label))
                continue
            rows.append({
                'b': poke_id,
                'n': '%s (%s)' % (base['n'], label),
                'c': suffix,
                'l': label,
                'g': 1 if '%d|%s' % (poke_id, suffix) in female else 0,
            })

    if missing_label:
        raise SystemExit('의상 이름표가 없는 꼬리표: ' + ', '.join(missing_label))

    names = [r['n'] for r in rows]
    dupes = sorted({n for n in names if names.count(n) > 1})
    if dupes:
        raise SystemExit('이름이 겹칩니다: ' + ', '.join(dupes))

    rows.sort(key=lambda r: (r['b'], r['l'], r['c']))
    lines = []
    for r in rows:
        lines.append('{"b":%d,"n":"%s","c":"%s","l":"%s"%s}' % (
            r['b'], r['n'], r['c'], r['l'], ', "g":1' if r['g'] else ''))
    body = ',\n'.join(lines)

    g2 = '"' + '","'.join(sorted(female)) + '"' if female else ''
    text = (HEADER +
            '\nwindow.HUB_TRADE_COSTUMES = [\n' + body + '\n];\n' +
            '\nwindow.HUB_TRADE_G2 = [' + g2 + '];\n')
    return text, rows, skipped, same_as_base


def check():
    with open(OUT, encoding='utf-8') as fh:
        text = fh.read()
    start = text.index('window.HUB_TRADE_COSTUMES = [')
    end = text.index('window.HUB_TRADE_G2 = [')
    body = text[start:end]
    body = body[body.index('['):body.rindex(']') + 1]
    rows = json.loads(body)
    print('줄 수 %d · 의상 %d종' % (len(text.splitlines()), len(rows)))
    bad = [r for r in rows if not r.get('n') or not r.get('c') or not r.get('b')]
    if bad:
        raise SystemExit('빈 항목이 있습니다: %s' % bad[:3])
    names = [r['n'] for r in rows]
    dupes = sorted({n for n in names if names.count(n) > 1})
    if dupes:
        raise SystemExit('이름이 겹칩니다: ' + ', '.join(dupes))
    print('이름 겹침 없음 · 모두 꼬리표(아이콘)가 있음')


def main():
    if '--check' in sys.argv:
        check()
        return
    text, rows, skipped, same_as_base = build(refresh='--refresh' in sys.argv)
    if '--list' in sys.argv:
        for r in rows:
            print('%-4d %-28s %s' % (r['b'], r['c'], r['n']))
        return
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(text)
    print('%s — 의상 %d종 (기본 종 %d)' % (
        OUT, len(rows), len({r['b'] for r in rows})))
    if same_as_base:
        print('기본 그림과 같아 뺀 것:', ', '.join(same_as_base))
    if skipped:
        print('건너뜀:', ', '.join(skipped[:10]))


if __name__ == '__main__':
    main()
