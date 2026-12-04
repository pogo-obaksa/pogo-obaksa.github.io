#!/usr/bin/env python3
"""data/trade-forms.js 를 만든다 — 교환 목록 이미지 생성기의 '폼' 목록.

도감(data/pokedex.js)은 기본 종(1~1025)만 담고 있어서 알로라·가라르·히스이·팔데아
지역 폼과 거다이맥스 폼이 빠져 있다. 교환 목록에는 그 폼들이 자주 올라오므로,
PokeAPI 의 포켓몬 목록에서 폼 id 를 받아 도감의 한글 이름과 이어 붙인다.

  · 입력  : https://pokeapi.co/api/v2/pokemon?limit=100000  (폼 id = 10000 이상)
  · 이름  : 도감의 영문명(e) → 한글명(n). '이름 (알로라)' 처럼 괄호로 폼을 붙인다.
  · 그림  : 공식 일러스트(other/official-artwork/{id}.png)가 실제로 있는 폼만 넣는다.

사용:  python3 tools/build_trade_forms.py            (내려받아 다시 생성)
       python3 tools/build_trade_forms.py --check    (파일만 검사)
"""

import json
import re
import sys
import time
import urllib.request

from jsdata import read_literal  # 같은 폴더의 최소 JS 리터럴 파서

API = 'https://pokeapi.co/api/v2/pokemon?limit=100000'
ART = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/'
ART_RAW = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/'
OUT = 'data/trade-forms.js'

# 폼 꼬리표 → 한글 폼 이름. 끝에 붙는 순서대로 본다(긴 것 먼저).
FORM_LABEL = [
    ('-totem-alola', None),          # 토템 폼은 교환 대상이 아니라 뺀다
    ('-amped-gmax', '거다이맥스'),
    ('-low-key-gmax', '거다이맥스'),
    ('-single-strike-gmax', '거다이맥스'),
    ('-rapid-strike-gmax', '거다이맥스'),
    ('-gmax', '거다이맥스'),
    ('-alola', '알로라'),
    ('-galar', '가라르'),
    ('-hisui', '히스이'),
    ('-paldea-combat-breed', '팔데아 컴뱃'),
    ('-paldea-blaze-breed', '팔데아 블레이즈'),
    ('-paldea-aqua-breed', '팔데아 아쿠아'),
    ('-paldea', '팔데아'),
]

# 영문 기본 이름이 도감 영문명과 글자로 맞지 않는 예외
BASE_ALIAS = {
    'toxtricity': 'Toxtricity',
    'urshifu': 'Urshifu',
}

# 같은 이름이 두 번 나오면 목록에서 헷갈린다 — 폼이 둘인 종은 이름에 폼을 더 붙인다
NAME_OVERRIDE = {
    'toxtricity-amped-gmax': '스트린더 (거다이맥스·하이톤)',
    'toxtricity-low-key-gmax': '스트린더 (거다이맥스·로우톤)',
    'urshifu-single-strike-gmax': '우라오스 (거다이맥스·일격)',
    'urshifu-rapid-strike-gmax': '우라오스 (거다이맥스·연격)',
}

HEADER = """/* =========================================================
   오박사의 포켓몬고 허브 — 교환 목록용 폼 데이터 (자동 생성 파일, 직접 고치지 마세요)
   생성: tools/build_trade_forms.py
   원본: data/pokedex.js (한글 이름) + PokeAPI 포켓몬 목록 (폼 id·공식 일러스트)
   HUB_TRADE_FORMS : 도감에 없는 지역 폼·거다이맥스 폼 배열
     id 그림 id / n 화면에 보일 이름 / b 기본 종 도감번호 / k 폼 종류(alola·galar·hisui·paldea·gmax)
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
    return dex


def get(url, method='GET'):
    req = urllib.request.Request(url, method=method, headers={'User-Agent': 'pogo-obaksa-build/1.0'})
    return urllib.request.urlopen(req, timeout=60)


def fetch_index():
    with get(API) as res:
        payload = json.load(res)
    rows = []
    for item in payload['results']:
        m = re.search(r'/pokemon/(\d+)/$', item['url'])
        if m:
            rows.append((int(m.group(1)), item['name']))
    return rows


def artwork_ok(poke_id, tries=3):
    """공식 일러스트가 실제로 있는지. jsDelivr 가 연속 요청을 잠깐 막을 때가 있어 두어 번 다시 본다."""
    for host in (ART, ART_RAW):
        for attempt in range(tries):
            try:
                with get(host + str(poke_id) + '.png', 'HEAD') as res:
                    if res.status == 200 and int(res.headers.get('content-length') or 0) > 2000:
                        return True
            except Exception:
                pass
            time.sleep(0.4 * (attempt + 1))
    return False


def build():
    dex = load_dex()
    by_en = {}
    for p in dex:
        by_en[norm(p['e'])] = p
    by_en.update({norm(k): by_en[norm(v)] for k, v in BASE_ALIAS.items() if norm(v) in by_en})

    rows = []
    skipped = []
    for poke_id, slug in sorted(fetch_index()):
        if poke_id < 10000:
            continue
        label = kind = None
        base_slug = slug
        for suffix, name in FORM_LABEL:
            if slug.endswith(suffix):
                label, kind = name, suffix.lstrip('-')
                base_slug = slug[:-len(suffix)]
                break
        if kind is None or label is None:
            continue
        base = by_en.get(norm(base_slug))
        if not base:
            skipped.append(slug)
            continue
        if not artwork_ok(poke_id):
            skipped.append(slug + ' (그림 없음)')
            continue
        kind_key = 'gmax' if kind.endswith('gmax') else kind.split('-')[0]
        rows.append({
            'id': poke_id,
            'n': NAME_OVERRIDE.get(slug) or '%s (%s)' % (base['n'], label),
            'b': base['id'],
            'k': kind_key,
        })

    order = {'alola': 0, 'galar': 1, 'hisui': 2, 'paldea': 3, 'gmax': 4}
    rows.sort(key=lambda r: (order[r['k']], r['b'], r['id']))

    body = ',\n'.join(
        '{"id":%d,"n":"%s","b":%d,"k":"%s"}' % (r['id'], r['n'], r['b'], r['k']) for r in rows
    )
    return HEADER + '\nwindow.HUB_TRADE_FORMS = [\n' + body + '\n];\n', skipped


def main():
    text, skipped = build()
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(text)
    print('%s — 폼 %d개' % (OUT, text.count('{"id"')))
    if skipped:
        print('건너뜀:', ', '.join(skipped))


if __name__ == '__main__':
    if '--check' in sys.argv:
        with open(OUT, encoding='utf-8') as fh:
            print('줄 수', len(fh.readlines()))
    else:
        main()
