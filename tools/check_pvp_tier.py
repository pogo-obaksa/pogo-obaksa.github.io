#!/usr/bin/env python3
"""data/pvp-tier.js 전수 검증 — 순위·이름·타입·기술이 서로 맞는지.

검사 항목
  1. 리그(1500·2500·10000)마다 행이 있고, 순위 r 이 1부터 빠짐없이 오름차순인지
  2. 같은 리그 안에 같은 이름이 두 번 나오지 않는지
  3. 행의 타입(t)이 도감 타입과 같은지 (폼 행은 FORM_MAP 의 타입과 대조)
  4. 노말 기술이 그 종족의 f+ef, 스페셜 기술이 c+ec 안에 있는지
  5. weak 의 타입 이름이 실제 18타입 한국어 이름인지 · score 가 숫자인지 · role 이 비어 있지 않은지
  6. 도감에 폼 자료가 없는 지역 폼(가라르·히스이·알로라)은 기술 검사만 건너뛰고, 그 사실을 출력에 남긴다

폼 처리
  · FORM_MAP  : 도감 기본 폼의 기술 배치를 그대로 쓰는 폼(오리진·검왕·화이트/블랙·새벽의 날개 …).
                종족 이름과 그 폼의 타입을 적어 둔다.
  · EXEMPT_FORM: 기술 배치가 기본 폼과 다른 지역 폼. 기술 검사 예외(타입만 확인).

실패가 하나라도 있으면 종료 코드 1.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsdata import read_literal  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

TYPE_KO = {'노말', '불꽃', '물', '전기', '풀', '얼음', '격투', '독', '땅', '비행', '에스퍼',
           '벌레', '바위', '고스트', '드래곤', '악', '강철', '페어리'}
TYPE_EN = {'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
           'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark',
           'steel', 'fairy'}
LEAGUES = ['1500', '2500', '10000']

# 이름 → (도감 종족 이름, 그 폼의 타입). 기술은 도감 기본 폼의 f·ef·c·ec 로 검사한다.
FORM_MAP = {
    '펄기아 (오리진 폼)': ('펄기아', ['water', 'dragon']),
    '자시안 (검왕)': ('자시안', ['fairy', 'steel']),
    '큐레무 (화이트)': ('큐레무', ['dragon', 'ice']),
    '큐레무 (블랙)': ('큐레무', ['dragon', 'ice']),
    '지가르데 (퍼펙트폼)': ('지가르데', ['dragon', 'ground']),
    '디아루가 (오리진 폼)': ('디아루가', ['steel', 'dragon']),
    '네크로즈마 (새벽의 날개)': ('네크로즈마', ['psychic', 'ghost']),
    '네크로즈마 (황혼의 갈기)': ('네크로즈마', ['psychic', 'steel']),
    '자마젠타 (방패왕)': ('자마젠타', ['fighting', 'steel']),
    '랜드로스 (영물 폼)': ('랜드로스', ['ground', 'flying']),
    '케르디오 (각오의 모습)': ('케르디오', ['water', 'fighting']),
    '기라티나 (어나더)': ('기라티나', ['ghost', 'dragon']),
}

# 기술 배치가 기본 폼과 다른 지역 폼 — 기술 검사 예외(타입만 확인)
EXEMPT_FORM = {
    '코산호 (가라르)': ('코산호', ['ghost']),
    '붐볼 (히스이)': ('붐볼', ['electric', 'grass']),
    '나인테일 (알로라)': ('나인테일', ['ice', 'fairy']),
    '파이어 (가라르)': ('파이어', ['dark', 'flying']),
}


def base_move(move):
    """'웨더볼(불꽃)' → '웨더볼' 처럼 괄호 종류 표기를 떼어 낸다."""
    return move.split('(')[0].strip()


def main():
    dex_src = open(os.path.join(ROOT, 'data', 'pokedex.js'), encoding='utf-8').read()
    moves = read_literal(dex_src, 'HUB_DEX_MOVES')
    dex = read_literal(dex_src, 'HUB_POKEDEX')
    src = open(os.path.join(ROOT, 'data', 'pvp-tier.js'), encoding='utf-8').read()
    pvp = read_literal(src, 'HUB_PVP_TIER')

    by_name = {p['n']: p for p in dex}
    errors = []
    checked_moves = 0
    exempt_rows = 0

    def pools(p):
        def names(key):
            return {moves[i] for i in (p.get(key) or [])}
        return names('f'), names('ef'), names('c'), names('ec')

    for lg in LEAGUES:
        rows = pvp.get(lg)
        if not rows:
            errors.append('%s: 리그 데이터가 없음' % lg)
            continue
        ranks = [r.get('r') for r in rows]
        if ranks != list(range(1, len(rows) + 1)):
            errors.append('%s: 순위가 1..%d 오름차순이 아님 (%s)' % (lg, len(rows), ranks))
        seen = set()
        for row in rows:
            where = '%s #%s %s' % (lg, row.get('r'), row.get('n'))
            name = row.get('n') or ''
            if not name:
                errors.append(where + ': 이름이 없음')
                continue
            if name in seen:
                errors.append(where + ': 같은 리그에 같은 이름이 중복')
            seen.add(name)

            shadow = name.startswith('그림자 ')
            core = name[4:] if shadow else name
            form_types = None
            skip_moves = False
            if core in EXEMPT_FORM:
                core, form_types = EXEMPT_FORM[core]
                skip_moves = True
            elif core in FORM_MAP:
                core, form_types = FORM_MAP[core]
            p = by_name.get(core)
            if not p:
                errors.append(where + ': 도감에 없는 종족 "%s"' % core)
                continue

            want = form_types if form_types is not None else p['t']
            if row.get('t') != want:
                errors.append(where + ': 타입 %s ≠ 기대 %s' % (row.get('t'), want))

            if skip_moves:
                exempt_rows += 1
            else:
                f, ef, c, ec = pools(p)
                mv = row.get('mv') or []
                if len(mv) < 2:
                    errors.append(where + ': 기술이 2개 미만')
                    continue
                checked_moves += 1
                if base_move(mv[0]) not in f | ef:
                    errors.append(where + ': 노말 기술 "%s" 이(가) 도감 %s 에 없음' % (mv[0], sorted(f | ef)))
                for m in mv[1:]:
                    if base_move(m) not in c | ec:
                        errors.append(where + ': 스페셜 기술 "%s" 이(가) 도감 %s 에 없음' % (m, sorted(c | ec)))

            for w in row.get('weak') or []:
                if w not in TYPE_KO:
                    errors.append(where + ': 약점 타입 이름이 이상함 "%s"' % w)
            for t in row.get('t') or []:
                if t not in TYPE_EN:
                    errors.append(where + ': 타입 id 가 이상함 "%s"' % t)
            if not isinstance(row.get('score'), (int, float)):
                errors.append(where + ': score 가 숫자가 아님')
            if not (row.get('role') or '').strip():
                errors.append(where + ': role 이 비어 있음')

    print('%s — 리그 %s · 기술 검사 %d행 · 지역 폼 예외 %d행'
          % (os.path.relpath(os.path.join(ROOT, 'data', 'pvp-tier.js'), ROOT),
             ' / '.join('%s:%d' % (lg, len(pvp.get(lg) or [])) for lg in LEAGUES),
             checked_moves, exempt_rows))
    if errors:
        print('실패 %d건' % len(errors))
        for e in errors:
            print('  ✗', e)
        return 1
    print('OK — 불일치 0건')
    return 0


if __name__ == '__main__':
    sys.exit(main())
