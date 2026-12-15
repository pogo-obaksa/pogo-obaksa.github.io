#!/usr/bin/env python3
"""data/recommended-moves.js 생성기 — 도감 '추천 졸업스킬' + 타입별 레이드(PvE) 티어.

원본
  · data/pokedex.js        종족값·타입·보유 기술(노말 f · 스페셜 c · 엘리트 ef/ec)
  · pogoapi.net           기술 위력·쿨타임·에너지(fast_moves·charged_moves),
                          현재 기술 배치(current_pokemon_moves), 메가·원시 종족값(mega_pokemon),
                          섀도 개체 목록(shadow_pokemon)
  · data/pvp-tier.js      배틀리그 TOP 30 의 추천 기술(PvP) — 도감에 있는 기술만 남겨 옮긴다

계산
  · 사이클 DPS = (노말 n회 + 스페셜 1회 데미지) / (노말 n회 + 스페셜 1회 시간)
    n = ceil(스페셜 에너지 / 노말 에너지) · 자속 보정 1.2 · 상성은 중립(1.0) 기준
  · TDO(내구 포함 화력) = DPS × (방어 × 체력) / 1000
  · 종합 지수 = DPS^0.75 × TDO^0.25   (딥스 위주, 내구는 가중)
  · 그림자 = 공격 ×1.2 · 방어 ×0.8 · 메가·원시는 pogoapi 공개 종족값

사용법
  python3 tools/build_recommended_moves.py            # 생성
  python3 tools/build_recommended_moves.py --cache X  # pogoapi 캐시 위치 지정
"""
import argparse
import json
import math
import os
import re
import sys
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsdata import read_literal  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://pogoapi.net/api/v1/'
FILES = {
    'fast_moves': 'fast_moves.json',
    'charged_moves': 'charged_moves.json',
    'pokemon_stats': 'pokemon_stats.json',
    'current_pokemon_moves': 'current_pokemon_moves.json',
    'mega_pokemon': 'mega_pokemon.json',
    'shadow_pokemon': 'shadow_pokemon.json',
}

TYPES = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
         'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark',
         'steel', 'fairy']
TYPE_KO = {'normal': '노말', 'fire': '불꽃', 'water': '물', 'electric': '전기', 'grass': '풀',
           'ice': '얼음', 'fighting': '격투', 'poison': '독', 'ground': '땅', 'flying': '비행',
           'psychic': '에스퍼', 'bug': '벌레', 'rock': '바위', 'ghost': '고스트', 'dragon': '드래곤',
           'dark': '악', 'steel': '강철', 'fairy': '페어리'}
TYPE_EN = {v: k for k, v in TYPE_KO.items()}
TYPE_ID = {''.join(v): k for k, v in TYPE_KO.items()}

# data/pokedex-forms.js 가 붙이는 기술(HUB_DEX_MOVES_EXTRA)의 영문 이름
EXTRA_EN = {
    '섀도본': 'Shadow Bone',
    '찬바람폭풍': 'Bleakwind Storm',
    '번개폭풍': 'Wildbolt Storm',
    '열사의폭풍': 'Sandsear Storm',
    '시간의포효': 'Roar of Time',
    '공간절단': 'Spacial Rend',
    '프리즈볼트': 'Freeze Shock',
    '콜드플레어': 'Ice Burn',
    '메테오드라이브': 'Sunsteel Strike',
    '섀도레이': 'Moongeist Beam',
    '거수참': 'Behemoth Blade',
    '거수탄': 'Behemoth Bash',
}

LEGENDARY = set("""144 145 146 150 151 243 244 245 249 250 251 377 378 379 380 381 382 383 384 385
386 480 481 482 483 484 485 486 487 488 489 490 491 492 493 494 638 639 640 641 642 643 644 645
646 647 648 649 716 717 718 719 720 721 772 773 785 786 787 788 789 790 791 792 793 794 795 796
797 798 799 800 801 802 803 804 805 806 807 808 809 888 889 890 891 892 893 894 895 896 897 898
905 1001 1002 1003 1004 1007 1008 1009 1010 1020 1021 1022 1023 1024 1025""".split())


def load_cache(cache_dir):
    os.makedirs(cache_dir, exist_ok=True)
    out = {}
    for key, name in FILES.items():
        path = os.path.join(cache_dir, name)
        if not os.path.exists(path):
            print('· 내려받기', name)
            with urllib.request.urlopen(API + name, timeout=90) as r:
                data = r.read()
            with open(path, 'wb') as f:
                f.write(data)
        with open(path, encoding='utf-8') as f:
            out[key] = json.load(f)
    return out


def build_move_map(moves, dex, current_moves):
    """HUB_DEX_MOVES(한국어) → pogoapi 영문 기술명.

    각 포켓몬의 f/c/ef/ec 는 pogoapi 현재 기술 배치와 순서·개수가 같다는 것을
    전수 확인했으므로(3860개 목록) 그 대응을 투표로 모아 사전을 만든다.
    """
    forms = {}
    for row in current_moves:
        forms.setdefault(row['pokemon_id'], {})[row['form']] = row
    votes = {}
    for p in dex:
        row = forms.get(p['id'], {}).get('Normal')
        if not row:
            continue
        for key, field in (('f', 'fast_moves'), ('c', 'charged_moves'),
                           ('ef', 'elite_fast_moves'), ('ec', 'elite_charged_moves')):
            kr = p.get(key) or []
            en = row.get(field) or []
            if len(kr) != len(en):
                raise SystemExit('기술 배치 불일치: %s %s' % (p['n'], key))
            for i, idx in enumerate(kr):
                votes.setdefault(moves[idx], {})
                votes[moves[idx]][en[i]] = votes[moves[idx]].get(en[i], 0) + 1
    k2e = {}
    for kr, cand in votes.items():
        k2e[kr] = sorted(cand.items(), key=lambda kv: -kv[1])[0][0]
    return k2e


def move_tables(moves_data):
    fast, charged = {}, {}
    for m in moves_data['fast_moves']:
        fast[m['name']] = m
    for m in moves_data['charged_moves']:
        charged[m['name']] = m
    return fast, charged


def ko_type(en_type):
    return TYPE_KO.get(str(en_type).lower(), str(en_type).lower())


def cycleset(fast_moves, charged_moves, types_ko, fast, charged, atk):
    """가능한 (노말, 스페셜) 조합의 사이클 DPS 를 모두 계산해 돌려준다.

    데미지는 공격 종족값에 비례하므로 atk 를 곱해 둔다(방어는 1로 두고 비교).
    """
    out = []
    for f_name in fast_moves:
        fm = fast.get(f_name)
        if not fm or not fm.get('duration'):
            continue
        if fm.get('energy_delta', 0) <= 0:
            continue
        for c_name in charged_moves:
            cm = charged.get(c_name)
            if not cm:
                continue
            cost = -cm.get('energy_delta', 0)
            if cost <= 0 or not cm.get('duration'):
                continue
            n = max(1, math.ceil(cost / fm['energy_delta']))
            t = (n * fm['duration'] + cm['duration']) / 1000.0
            stab_f = 1.2 if ko_type(fm['type']) in types_ko else 1.0
            stab_c = 1.2 if ko_type(cm['type']) in types_ko else 1.0
            dmg = atk * (n * fm['power'] * stab_f + cm['power'] * stab_c)
            out.append({
                'f': f_name, 'c': c_name, 'dps': dmg / t,
                'eff_energy': n * fm['energy_delta'],
            })
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cache', default=os.path.join(ROOT, 'tools', 'cache', 'pogoapi'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'data', 'recommended-moves.js'))
    args = ap.parse_args()

    src = open(os.path.join(ROOT, 'data', 'pokedex.js'), encoding='utf-8').read()
    moves_ko = read_literal(src, 'HUB_DEX_MOVES')
    dex = read_literal(src, 'HUB_POKEDEX')
    pvp = read_literal(open(os.path.join(ROOT, 'data', 'pvp-tier.js'), encoding='utf-8').read(),
                       'HUB_PVP_TIER')

    # 도감 폼(data/pokedex-forms.js) — 폼도 보유 기술·종족값이 달라 따로 계산한다
    forms_path = os.path.join(ROOT, 'data', 'pokedex-forms.js')
    forms, moves_extra = [], []
    if os.path.exists(forms_path):
        fsrc = open(forms_path, encoding='utf-8').read()
        forms = read_literal(fsrc, 'HUB_DEX_FORMS')
        if 'HUB_DEX_MOVES_EXTRA' in fsrc:
            moves_extra = read_literal(fsrc, 'HUB_DEX_MOVES_EXTRA')

    data = load_cache(args.cache)
    k2e = build_move_map(moves_ko, dex, data['current_pokemon_moves'])
    fast, charged = move_tables(data)

    by_id = {p['id']: p for p in dex}
    by_name = {p['n']: p for p in dex}
    # 폼 파일 뒤에 붙는 기술(HUB_DEX_MOVES_EXTRA)의 영문 이름
    moves_ko_all = moves_ko + moves_extra
    moves_en = {i: (k2e.get(m) or EXTRA_EN.get(m)) for i, m in enumerate(moves_ko_all)}

    e2k = {}
    for kr, en in k2e.items():
        e2k.setdefault(en, kr)
    for kr, en in EXTRA_EN.items():
        e2k.setdefault(en, kr)

    def ko_move(en):
        # 영문 → 한국어. 웨더볼은 종류를 붙여 표기한다(같은 '웨더볼' 기술의 타입 차이).
        if en.startswith('Weather Ball'):
            return '웨더볼(' + ko_type(en.split(' ', 2)[2]) + ')'
        return e2k.get(en, en)

    def moveset(p):
        """(노말 영문 목록, 엘리트 노말, 스페셜 영문 목록, 엘리트 스페셜)"""
        f = [moves_en[i] for i in (p.get('f') or []) if moves_en.get(i)]
        ef = [moves_en[i] for i in (p.get('ef') or []) if moves_en.get(i)]
        c = [moves_en[i] for i in (p.get('c') or []) if moves_en.get(i)]
        ec = [moves_en[i] for i in (p.get('ec') or []) if moves_en.get(i)]
        return f, ef, c, ec

    # ── 후보(일반·그림자·메가·원시) ──────────────────────────────
    cands = []

    def add(pid, name, tag, types_ko, stats, base):
        f, ef, c, ec = moveset(base)
        cycles = cycleset(f + ef, c + ec, types_ko, fast, charged, stats[0])
        by_type = {}
        for t in TYPES:
            ko = TYPE_KO[t]
            # 그 타입 딜러 목록이므로 자속(같은 타입) 기술만 후보로 둔다
            if ko not in types_ko:
                continue
            rows = [x for x in cycles if ko_type(charged[x['c']]['type']) == ko]
            if not rows:
                continue
            best = max(rows, key=lambda x: (x['dps'], x['c']))
            a, d, s = stats
            bulk = d * s / 1000.0
            tdo = best['dps'] * bulk
            score = (best['dps'] ** 0.75) * (tdo ** 0.25)
            by_type[t] = {
                'dps': best['dps'], 'tdo': tdo, 'score': score,
                'f': best['f'], 'c': best['c'],
                'fe': 1 if best['f'] in ef else 0,
                'ce': 1 if best['c'] in ec else 0,
            }
        cands.append({'id': pid, 'n': name, 'tag': tag,
                      't': [TYPE_ID[x] for x in types_ko],
                      'types': types_ko, 'by_type': by_type})

    for p in dex:
        add(p['id'], p['n'], '전설' if str(p['id']) in LEGENDARY else '일반',
            [ko_type(t) for t in p['t']], (p['a'], p['d'], p['s']), p)

    shadow_ids = {int(k) for k in data['shadow_pokemon'].keys()}
    for p in dex:
        if p['id'] not in shadow_ids:
            continue
        add(p['id'], '그림자 ' + p['n'], '그림자',
            [ko_type(t) for t in p['t']],
            (p['a'] * 1.2, p['d'] * 0.8, p['s']), p)

    for m in data['mega_pokemon']:
        base = by_id.get(m['pokemon_id'])
        if not base:
            continue
        name = ('원시' if m['mega_name'].startswith('Primal') else '메가') + base['n']
        if m['form'] in ('X', 'Y'):
            name += ' ' + m['form']
        add(base['id'], name, '원시' if m['mega_name'].startswith('Primal') else '메가',
            [ko_type(t) for t in m['type']],
            (m['stats']['base_attack'], m['stats']['base_defense'], m['stats']['base_stamina']),
            base)

    # ── 타입별 정렬 (한 종족은 가장 센 형태 하나만) ──────────────
    ranked = {}
    for t in TYPES:
        rows = sorted([c for c in cands if t in c['by_type']],
                      key=lambda c: (-c['by_type'][t]['dps'], -c['by_type'][t]['score']))
        picked, seen = [], set()
        for c in rows:
            # 같은 종족은 '메가·원시'와 '일반·그림자'를 따로 한 자리씩만 둔다
            key = ('mega' if c['tag'] in ('메가', '원시') else 'normal', c['id'])
            if key in seen:
                continue
            seen.add(key)
            picked.append(c)
        top_dps = max([c['by_type'][t]['dps'] for c in picked] or [1])
        top_tdo = max([c['by_type'][t]['tdo'] for c in picked] or [1])
        ranked[t] = [{
            'r': i + 1, 'n': c['n'], 'dex': c['id'], 'tag': c['tag'], 't': c['t'],
            'f': ko_move(c['by_type'][t]['f']), 'c': ko_move(c['by_type'][t]['c']),
            'fe': c['by_type'][t]['fe'], 'ce': c['by_type'][t]['ce'],
            'di': int(round(c['by_type'][t]['dps'] / top_dps * 100)),
            'bi': int(round(c['by_type'][t]['tdo'] / top_tdo * 100)),
        } for i, c in enumerate(picked)]
    tier = {t: rows[:5] for t, rows in ranked.items()}

    # ── 도감용 추천 졸업스킬 (종족별) ──────────────────────────────
    type_en_full = {'노말': 'Normal', '불꽃': 'Fire', '물': 'Water', '전기': 'Electric',
                    '풀': 'Grass', '얼음': 'Ice', '격투': 'Fighting', '독': 'Poison',
                    '땅': 'Ground', '비행': 'Flying', '에스퍼': 'Psychic', '벌레': 'Bug',
                    '바위': 'Rock', '고스트': 'Ghost', '드래곤': 'Dragon', '악': 'Dark',
                    '강철': 'Steel', '페어리': 'Fairy'}

    def pvp_move_en(m):
        base = re.sub(r'\s*\(.*?\)\s*$', '', m).strip()
        if base == '웨더볼':
            mt = re.search(r'\(([^\)]+)\)', m)
            if mt:
                return 'Weather Ball ' + type_en_full.get(mt.group(1).strip(), mt.group(1).strip())
            return None
        return k2e.get(base)

    def pvp_reco(p):
        """pvp-tier.js 행 중 이 종족의 기술을 도감 보유 기술로 검증해 옮긴다.

        폼이 다른 행(가라르·히스이·알로라 등)과 그림자 행은 기술 배치가 같은지
        확인할 수 없어 건너뛴다. 검증을 통과한 기술만 남긴다.
        """
        f_pool, ef_pool, c_pool, ec_pool = moveset(p)
        pools = set(f_pool) | set(ef_pool) | set(c_pool) | set(ec_pool)
        best = None
        for lg in ('1500', '2500'):
            for row in pvp.get(lg, []):
                if row['n'] != p['n']:
                    continue
                mv = row['mv']
                fast_en = pvp_move_en(mv[0])
                if not fast_en or fast_en not in pools:
                    continue
                chg = []
                for m in mv[1:]:
                    en = pvp_move_en(m)
                    if en and en in pools:
                        chg.append((m, en))
                if not chg:
                    continue
                key = (len(chg), 1 if lg == '1500' else 0)
                if best is None or key > best[0]:
                    best = (key, {'league': lg, 'f': mv[0], 'c': [m for m, _ in chg[:2]],
                                  'fe': 1 if fast_en in ef_pool else 0,
                                  'ce': [1 if en in ec_pool else 0 for _, en in chg[:2]],
                                  'role': row.get('role', '')})
        return best[1] if best else None

    recommended = {}
    # 도감 노출 대상: PvE 티어에 오른 종족 + PvP 추천이 있는 종족
    ids = set()
    for t in TYPES:
        for row in ranked[t][:10]:
            ids.add(row['dex'])
    for p in dex:
        if pvp_reco(p):
            ids.add(p['id'])
    # 폼이 있는 종은 기본 종도 함께 보여 준다 — 폼에만 추천이 있으면 기본 폼이 번씩 빠진다
    for p in forms:
        ids.add(p['b'])

    for pid in sorted(ids):
        p = by_id[pid]
        base = next(c for c in cands if c['id'] == pid and c['tag'] in ('일반', '전설'))
        if not base['by_type']:
            continue
        t = max(base['by_type'], key=lambda k: base['by_type'][k]['score'])
        b = base['by_type'][t]
        note = []
        if b['ce'] or b['fe']:
            note.append('커뮤니티 데이·기술머신 한정 기술')
        rec = {'n': p['n'], 'pve': {
            'type': t, 'f': ko_move(b['f']), 'c': ko_move(b['c']),
            'fe': b['fe'], 'ce': b['ce'],
            'dps': round(b['dps'], 1),
            'note': ' · '.join(note),
        }}
        pv = pvp_reco(p)
        if pv:
            rec['pvp'] = pv
        recommended[str(pid)] = rec

    # ── 폼(지역 폼·특수 폼) 추천 ────────────────────────
    # 타입 티어 표에는 넣지 않는다(기본 종 기준 순위가 흔들리지 않게).
    # 폼 카드의 '추천 졸업스킬'에만 쓴다.
    form_count = 0
    for p in forms:
        f, ef, c, ec = moveset(p)
        if not f or not c:
            continue
        types_ko = [ko_type(t) for t in p['t']]
        stats = (p['a'], p['d'], p['s'])
        cycles = cycleset(f + ef, c + ec, types_ko, fast, charged, stats[0])
        by_type = {}
        for t in TYPES:
            ko = TYPE_KO[t]
            if ko not in types_ko:
                continue
            rows = [x for x in cycles if ko_type(charged[x['c']]['type']) == ko]
            if not rows:
                continue
            best = max(rows, key=lambda x: (x['dps'], x['c']))
            bulk = stats[1] * stats[2] / 1000.0
            by_type[t] = {
                'dps': best['dps'], 'tdo': best['dps'] * bulk,
                'score': (best['dps'] ** 0.75) * ((best['dps'] * bulk) ** 0.25),
                'f': best['f'], 'c': best['c'],
                'fe': 1 if best['f'] in ef else 0,
                'ce': 1 if best['c'] in ec else 0,
            }
        if not by_type:
            continue
        t = max(by_type, key=lambda k: by_type[k]['score'])
        b = by_type[t]
        note = []
        if b['ce'] or b['fe']:
            note.append('커뮤니티 데이·기술머신 한정 기술')
        rec = {'n': p['n'], 'pve': {
            'type': t, 'f': ko_move(b['f']), 'c': ko_move(b['c']),
            'fe': b['fe'], 'ce': b['ce'],
            'dps': round(b['dps'], 1),
            'note': ' · '.join(note),
        }}
        pv = pvp_reco(p)
        if pv:
            rec['pvp'] = pv
        recommended[str(p['id'])] = rec
        form_count += 1

    # ── 파일 쓰기 ────────────────────────────────────────────────
    def js(v):
        return json.dumps(v, ensure_ascii=False, separators=(',', ':'))

    lines = []
    lines.append('/* =========================================================')
    lines.append('   오박사의 포켓몬고 허브 — 추천 졸업스킬 · 타입별 레이드(PvE) 티어')
    lines.append('   생성: tools/build_recommended_moves.py (직접 고치지 마세요)')
    lines.append('   원본: data/pokedex.js 보유 기술 + pogoapi.net 기술 위력·쿨타임·에너지')
    lines.append('         · 메가·원시 종족값(mega_pokemon) · 섀도 목록(shadow_pokemon)')
    lines.append('         · 배틀리그 추천 기술은 data/pvp-tier.js 에서 도감 보유 기술만 옮김')
    lines.append('   HUB_PVE_TIER   : 18타입 × 레이드 딜러 TOP 5 (사이클 DPS·TDO 종합 지수)')
    lines.append('     r 순위 / n 이름 / dex 도감번호 / tag 메가·원시·그림자·전설·일반')
    lines.append('     t 타입(한국어) / f 노말 기술 / c 스페셜 기술 / fe·ce 1이면 엘리트(레거시) 기술')
    lines.append('     dps 중립 상대 사이클 DPS / tdo 내구 포함 화력 지수')
    lines.append('   HUB_RECOMMENDED: 도감번호 → { pve:{type,f,c,fe,ce,dps,note}, pvp:{league,f,c,fe,ce,role} }')
    lines.append('   ※ 실제 레이드에서는 보스 약점 상성으로 배율이 달라진단다. 여기 순위는')
    lines.append('     같은 조건(중립)에서 누가 더 세게 때리는지를 비교한 값이란다.')
    lines.append('   ========================================================= */')
    lines.append('window.HUB_PVE_TIER = {')
    body = []
    for t in TYPES:
        rows = tier[t]
        inner = ',\n'.join('    ' + js(r) for r in rows)
        body.append("  '%s': [\n%s\n  ]" % (t, inner))
    lines.append(',\n'.join(body))
    lines.append('};')
    lines.append('')
    lines.append('window.HUB_RECOMMENDED = {')
    rec_lines = []
    for pid, rec in recommended.items():
        rec_lines.append("  '%s': %s" % (pid, js(rec)))
    lines.append(',\n'.join(rec_lines))
    lines.append('};')
    text = '\n'.join(lines) + '\n'
    with open(args.out, 'w', encoding='utf-8') as f:
        f.write(text)

    print('· %s — 타입 %d종 × TOP 5 · 도감 추천 %d종(폼 %d) · %.1fKB' %
          (os.path.relpath(args.out, ROOT), len(TYPES), len(recommended), form_count,
           len(text.encode('utf-8')) / 1024))
    for t in ('fire', 'water', 'dragon', 'ghost'):
        print(' ', TYPE_KO[t], ':', ' / '.join(r['n'] for r in tier[t]))


if __name__ == '__main__':
    main()
