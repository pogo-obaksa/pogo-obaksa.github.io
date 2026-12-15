#!/usr/bin/env python3
"""data/recommended-moves.js 전수 검증 — 추천 기술이 도감 보유 기술과 맞는지.

검사 항목
  1. 18타입 × 5순위, 순위 1~5 중복 없음, 같은 타입 안에 같은 이름 없음
  2. 티어 행의 dex 번호가 도감에 있고, 이름이 그 종족(또는 메가·원시·그림자)과 맞음
  3. 티어 행의 노말 기술이 f+ef, 스페셜 기술이 c+ec 안에 있음
  4. fe/ce 배지가 실제 엘리트(ef/ec) 기술일 때만 1
  5. HUB_RECOMMENDED 의 pve·pvp 기술도 같은 규칙으로 검사
  6. 웨더볼은 '웨더볼(불꽃)'처럼 종류를 붙여 쓰고, 기본 이름이 보유 기술에 있으면 통과

실패가 하나라도 있으면 종료 코드 1.
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsdata import read_literal  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TYPES = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
         'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark',
         'steel', 'fairy']
MEGA_PREFIX = ('메가', '원시', '그림자 ')


def main(path=None):
    path = path or os.path.join(ROOT, 'data', 'recommended-moves.js')
    dex_src = open(os.path.join(ROOT, 'data', 'pokedex.js'), encoding='utf-8').read()
    moves = read_literal(dex_src, 'HUB_DEX_MOVES')
    dex = read_literal(dex_src, 'HUB_POKEDEX')
    # 폼(data/pokedex-forms.js)도 도감의 한 칸이다 — 추천 기술 검사에 함께 넣는다
    forms_path = os.path.join(ROOT, 'data', 'pokedex-forms.js')
    if os.path.exists(forms_path):
        fsrc = open(forms_path, encoding='utf-8').read()
        forms = read_literal(fsrc, 'HUB_DEX_FORMS')
        if 'HUB_DEX_MOVES_EXTRA' in fsrc:
            moves = moves + read_literal(fsrc, 'HUB_DEX_MOVES_EXTRA')
        dex = dex + forms
    src = open(path, encoding='utf-8').read()
    tier = read_literal(src, 'HUB_PVE_TIER')
    rec = read_literal(src, 'HUB_RECOMMENDED')

    by_id = {p['id']: p for p in dex}
    by_name = {p['n']: p for p in dex}

    def move_set(p):
        """(노말, 엘리트 노말, 스페셜, 엘리트 스페셜) 한국어 기술 이름 집합"""
        def names(key):
            return {moves[i] for i in (p.get(key) or [])}
        return names('f'), names('ef'), names('c'), names('ec')

    def species_of(name):
        """'그림자 망나뇽'·'메가리자몽 Y'·'원시가이오가' → 도감 항목"""
        n = name
        for pre in ('그림자 ', '메가', '원시'):
            if n.startswith(pre):
                n = n[len(pre):]
                break
        n = re.sub(r'\s+[XY]$', '', n)
        return by_name.get(n)

    def base_of(move):
        m = re.sub(r'\s*\([^)]*\)\s*$', '', move).strip()
        return m

    errors = []
    checked = 0

    def check_move(where, move, fast_names, fast_elite, chg_names, chg_elite, is_fast):
        nonlocal checked
        checked += 1
        pool = fast_names | (fast_elite if is_fast else set())
        elite = fast_elite if is_fast else chg_elite
        normal = fast_names if is_fast else chg_names
        b = base_of(move)
        if b == '웨더볼':
            if '웨더볼' not in normal and '웨더볼' not in elite:
                errors.append('%s: 웨더볼이 보유 기술에 없음 (%s)' % (where, move))
            return 'elite' if '웨더볼' in elite else ('normal' if '웨더볼' in normal else 'elite')
        if b in normal:
            return 'normal'
        if b in elite:
            return 'elite'
        errors.append('%s: 도감 보유 기술에 없는 기술 "%s"' % (where, move))
        return None

    # ── 1·2·3·4 티어 ────────────────────────────────────────────
    if set(tier.keys()) != set(TYPES):
        errors.append('타입 키가 18종과 다름: %s' % sorted(set(tier) ^ set(TYPES)))
    for t in TYPES:
        rows = tier.get(t) or []
        if len(rows) != 5:
            errors.append('%s: 행이 %d개 (5개여야 함)' % (t, len(rows)))
        if [r['r'] for r in rows] != list(range(1, len(rows) + 1)):
            errors.append('%s: 순위 번호가 1..n 이 아님' % t)
        seen = set()
        for r in rows:
            where = '%s %d위 %s' % (t, r['r'], r['n'])
            if r['n'] in seen:
                errors.append('%s: 같은 타입에 중복' % where)
            seen.add(r['n'])
            p = by_id.get(r['dex'])
            sp = species_of(r['n'])
            if not p:
                errors.append('%s: 도감번호 %s 없음' % (where, r['dex']))
                continue
            if not sp or sp['id'] != p['id']:
                errors.append('%s: 이름과 도감번호가 맞지 않음 (도감 %s)' % (where, p['n']))
                continue
            f, ef, c, ec = move_set(p)
            kind_f = check_move(where + ' 노말', r['f'], f, ef, c, ec, True)
            kind_c = check_move(where + ' 스페셜', r['c'], f, ef, c, ec, False)
            if r['fe'] and kind_f != 'elite':
                errors.append('%s: fe=1 인데 엘리트 기술이 아님' % where)
            if r['ce'] and kind_c != 'elite':
                errors.append('%s: ce=1 인데 엘리트 기술이 아님' % where)
            if kind_f == 'elite' and not r['fe']:
                errors.append('%s: 엘리트 기술인데 fe 배지 없음' % where)
            if kind_c == 'elite' and not r['ce']:
                errors.append('%s: 엘리트 기술인데 ce 배지 없음' % where)

    # ── 5 도감 추천 ─────────────────────────────────────────────
    for key, item in rec.items():
        pid = int(key)
        p = by_id.get(pid)
        if not p:
            errors.append('추천 %s: 도감번호 없음' % key)
            continue
        if item.get('n') != p['n']:
            errors.append('추천 %s: 이름 불일치 (%s / %s)' % (key, item.get('n'), p['n']))
        f, ef, c, ec = move_set(p)
        if 'pve' in item:
            pve = item['pve']
            if pve.get('type') not in TYPES:
                errors.append('추천 %s: pve 타입 %r' % (key, pve.get('type')))
            kf = check_move('추천 %s PvE 노말' % p['n'], pve['f'], f, ef, c, ec, True)
            kc = check_move('추천 %s PvE 스페셜' % p['n'], pve['c'], f, ef, c, ec, False)
            if pve.get('fe') and kf != 'elite':
                errors.append('추천 %s: pve fe 표시 오류' % p['n'])
            if pve.get('ce') and kc != 'elite':
                errors.append('추천 %s: pve ce 표시 오류' % p['n'])
        if 'pvp' in item:
            pvp = item['pvp']
            if pvp.get('league') not in ('1500', '2500'):
                errors.append('추천 %s: pvp 리그 %r' % (key, pvp.get('league')))
            kf = check_move('추천 %s PvP 노말' % p['n'], pvp['f'], f, ef, c, ec, True)
            ce = pvp.get('ce')
            if isinstance(ce, int):
                ce = [ce] * len(pvp.get('c') or [])
            for i, m in enumerate(pvp.get('c') or []):
                kc = check_move('추천 %s PvP 스페셜' % p['n'], m, f, ef, c, ec, False)
                flag = ce[i] if i < len(ce) else 0
                if flag and kc != 'elite':
                    errors.append('추천 %s: pvp ce 표시 오류 (%s)' % (p['n'], m))
                if kc == 'elite' and not flag:
                    errors.append('추천 %s: 엘리트 기술인데 pvp ce 배지 없음 (%s)' % (p['n'], m))
            if pvp.get('fe') and kf != 'elite':
                errors.append('추천 %s: pvp fe 표시 오류' % p['n'])

    print('· 타입 18종 × 5순위 · 도감 추천 %d종 · 기술 이름 %d개 검사' % (len(rec), checked))
    if errors:
        print('✗ 불일치 %d건' % len(errors))
        for e in errors[:40]:
            print('  -', e)
        return 1
    print('✓ 추천 기술 전수 검증 통과 — 불일치 0건')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else None))
