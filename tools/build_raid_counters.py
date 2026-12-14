#!/usr/bin/env python3
"""data/raid-counters.js 생성기 — 보스별 추천 카운터 TOP 6 와 사이클 DPS.

원본
  · data/raids.js        보스 목록(HUB_BOSSES) — 맥스배틀(max) 보스는 맥스 전용 풀을 쓰므로 제외
  · data/pokedex.js      종족값·타입·보유 기술
  · data/types.js        18타입 상성표
  · pogoapi.net 캐시     기술 위력·쿨타임·에너지, 메가·원시 종족값, 그림자 목록

계산
  · 후보 = 모든 도감 종족(일반) + 그림자 + 메가/원시
  · 기술 조합마다 노말 n회 + 스페셜 1회 사이클의 실제 데미지를 게임 공식으로 더한다.
      n = ceil(스페셜 에너지 / 노말 에너지)
      타격당 데미지 = floor(0.5 × 위력 × 공격/보스방어 × 자속1.2 × 상성) + 1
      사이클 DPS = 합계 데미지 / (n × 노말 쿨 + 스페셜 쿨)
  · 종합 지수 = DPS^0.75 × TDO^0.25  (TDO = DPS × 방어×체력/1000)
  · 같은 종족은 일반·그림자 한 자리만 두고, 메가·원시는 종족 기준 2자리까지 넣는다
    (같은 종족의 X·Y 폼은 그 한 자리를 나눠 쓰므로 둘 다 표시된다)
    (한 파티에 메가진화는 1마리뿐이라 6마리를 모두 메가로 채우면 쓸 수 없는 목록이 된다)

사용법
  python3 tools/build_raid_counters.py             # 생성
  python3 tools/build_raid_counters.py --dry-run   # 쓰지 않고 요약만
"""
import argparse
import json
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsdata import read_literal  # noqa: E402
from build_recommended_moves import load_cache, build_move_map, move_tables, ko_type, TYPE_KO  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EN_KO = {v: k for k, v in TYPE_KO.items()}

# 도감에 폼별 종족값이 없는 보스 — pogoapi pokemon_stats 의 폼 값
BOSS_DEF = {'deoxys-normal': 115, 'deoxys-attack': 46, 'deoxys-defense': 330, 'deoxys-speed': 218,
            # 아머드 뮤츠 — 방어 278 (기본 뮤츠 182). pogoapi.net pokemon_stats 'Mewtwo' form 'A'
            'armored-mewtwo': 278}
# 폼 표기 보스는 기술 배치가 기본 폼과 같다고 보고 도감 종족값을 그대로 쓴다
BOSS_SPECIES = {'gmax-inteleon': '인텔리레온', 'shadow-tornadus': '토네로스',
                'tornadus-therian': '토네로스', 'thundurus-therian': '볼트로스',
                'landorus-therian': '랜드로스'}

# pogoapi.net 캐시(mega_pokemon.json)에 아직 없는 메가폼 — 2026 GO Fest 에서 정식 출시된 메가뮤츠 X·Y.
#   종족값·타입 출처: Pokémon GO Hub · Serebii · Bulbapedia (2026-12)
#   X 399/215/228 (에스퍼·격투) · Y 413/223/228 (에스퍼), 둘 다 체력 228
#   캐시가 나중에 이 폼을 담으면 캐시 쪽을 쓰고 여기 값은 건너뛴다.
MEGA_FORMS = [
    {'pokemon_id': 150, 'form': 'X', 'mega_name': 'Mega Mewtwo X', 'type': ['Psychic', 'Fighting'],
     'stats': {'base_attack': 399, 'base_defense': 215, 'base_stamina': 228}},
    {'pokemon_id': 150, 'form': 'Y', 'mega_name': 'Mega Mewtwo Y', 'type': ['Psychic'],
     'stats': {'base_attack': 413, 'base_defense': 223, 'base_stamina': 228}},
]

# 폼 전용 기술 — 도감 종족 기술 목록에 없는, 그 폼만 배우는 기술(한글명).
#   메가뮤츠 X 는 기본 뮤츠가 배우지 못하는 카운터(격투 · 엘리트 노말 기술)를 쓴다.
MEGA_FORM_MOVES = {
    '메가뮤츠 X': {'ef': ['카운터']},
}


def type_chart():
    src = open(os.path.join(ROOT, 'data', 'types.js'), encoding='utf-8').read()
    chart = {}
    for m in re.finditer(r"(\w+):\s*\{ super: \[([^\]]*)\], weak: \[([^\]]*)\], none: \[([^\]]*)\] \}", src):
        chart[m.group(1)] = {
            'super': re.findall(r"'(\w+)'", m.group(2)),
            'weak': re.findall(r"'(\w+)'", m.group(3)),
            'none': re.findall(r"'(\w+)'", m.group(4)),
        }
    return chart


CHART = type_chart()


def effectiveness(atk, defs):
    mult = 1.0
    c = CHART.get(atk)
    if not c:
        return mult
    for d in defs:
        if d in c['super']:
            mult *= 1.6
        elif d in c['weak']:
            mult *= 0.625
        elif d in c['none']:
            mult *= 0.390625
    return mult


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cache', default=os.path.join(ROOT, 'tools', 'cache', 'pogoapi'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'data', 'raid-counters.js'))
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()

    dex_src = open(os.path.join(ROOT, 'data', 'pokedex.js'), encoding='utf-8').read()
    moves_ko = read_literal(dex_src, 'HUB_DEX_MOVES')
    dex = read_literal(dex_src, 'HUB_POKEDEX')
    bosses = read_literal(open(os.path.join(ROOT, 'data', 'raids.js'), encoding='utf-8').read(), 'BOSSES')

    data = load_cache(args.cache)
    k2e = build_move_map(moves_ko, dex, data['current_pokemon_moves'])
    fast, charged = move_tables(data)
    by_id = {p['id']: p for p in dex}
    by_name = {p['n']: p for p in dex}

    e2k = {}
    for kr, en in k2e.items():
        e2k.setdefault(en, kr)

    def ko_move(en):
        if en.startswith('Weather Ball'):
            return '웨더볼(' + ko_type(en.split(' ', 2)[2]) + ')'
        return e2k.get(en, en)

    def moveset_en(p):
        def conv(key):
            return [k2e.get(moves_ko[i]) for i in (p.get(key) or []) if k2e.get(moves_ko[i])]
        return conv('f'), conv('ef'), conv('c'), conv('ec')

    # ── 후보 만들기 (일반·그림자·메가·원시) ──────────────────────
    cands = []

    def add(pid, name, tag, types, stats, base, extra=None):
        cands.append(dict(pid=pid, name=name, tag=tag, types=types,
                          a=stats[0], d=stats[1], s=stats[2], base=base, extra=extra or {}))

    shadow_ids = {int(k) for k in data['shadow_pokemon'].keys()}
    for p in dex:
        ko_types = [ko_type(t) for t in p['t']]
        add(p['id'], p['n'], '일반', ko_types, (p['a'], p['d'], p['s']), p)
        if p['id'] in shadow_ids:
            add(p['id'], '그림자 ' + p['n'], '그림자', ko_types,
                (p['a'] * 1.2, p['d'] * 0.8, p['s']), p)
    cache_megas = list(data['mega_pokemon'])
    have = {(m['pokemon_id'], m['form']) for m in cache_megas}
    for m in cache_megas + [f for f in MEGA_FORMS if (f['pokemon_id'], f['form']) not in have]:
        base = by_id.get(m['pokemon_id'])
        if not base:
            continue
        primal = m['mega_name'].startswith('Primal')
        name = ('원시' if primal else '메가') + base['n']
        if m['form'] in ('X', 'Y'):
            name += ' ' + m['form']
        add(base['id'], name, '원시' if primal else '메가',
            [ko_type(t) for t in m['type']],
            (m['stats']['base_attack'], m['stats']['base_defense'], m['stats']['base_stamina']), base,
            MEGA_FORM_MOVES.get(name))

    def form_move(names):
        """폼 전용 기술 한글명 → 영문명. 캐시 기술 표에 없으면 빌드를 멈춘다."""
        out = []
        for kr in names:
            en = k2e.get(kr)
            if not en:
                raise SystemExit('폼 전용 기술의 영문명을 찾을 수 없다: %s' % kr)
            out.append(en)
        return out

    def best_combo(cand, boss_types, boss_def):
        f, ef, c, ec = moveset_en(cand['base'])
        extra = cand.get('extra') or {}
        f, ef = f + form_move(extra.get('f', [])), ef + form_move(extra.get('ef', []))
        c, ec = c + form_move(extra.get('c', [])), ec + form_move(extra.get('ec', []))
        best = None
        stab = cand['types']
        for fm in f + ef:
            F = fast.get(fm)
            if not F or not F.get('duration') or F.get('energy_delta', 0) <= 0:
                continue
            for cm in c + ec:
                C = charged.get(cm)
                if not C or not C.get('duration'):
                    continue
                cost = -C.get('energy_delta', 0)
                if cost <= 0:
                    continue
                n = max(1, math.ceil(cost / F['energy_delta']))
                t = (n * F['duration'] + C['duration']) / 1000.0
                ft, ct = ko_type(F['type']), ko_type(C['type'])
                sf = 1.2 if ft in stab else 1.0
                sc = 1.2 if ct in stab else 1.0
                fh = math.floor(0.5 * F['power'] * cand['a'] / boss_def
                                * sf * effectiveness(EN_KO.get(ft, ft), boss_types)) + 1
                ch = math.floor(0.5 * C['power'] * cand['a'] / boss_def
                                * sc * effectiveness(EN_KO.get(ct, ct), boss_types)) + 1
                dps = (n * fh + ch) / t
                if best is None or dps > best['dps']:
                    best = dict(f=fm, c=cm, dps=dps,
                                eff=effectiveness(EN_KO.get(ct, ct), boss_types),
                                fe=1 if fm in ef else 0, ce=1 if cm in ec else 0)
        return best

    def counters_for(boss_types, boss_def, top=6, mega_max=2):
        rows = []
        for cand in cands:
            b = best_combo(cand, boss_types, boss_def)
            if not b:
                continue
            bulk = cand['d'] * cand['s'] / 1000.0
            tdo = b['dps'] * bulk
            score = (b['dps'] ** 0.75) * (tdo ** 0.25)
            rows.append(dict(cand, **b, score=score))
        rows.sort(key=lambda x: -x['score'])
        out, seen, mega_species = [], set(), []
        for r in rows:
            is_mega = r['tag'] in ('메가', '원시')
            # 메가·원시 자리는 '종족'으로 센다 — 한 파티에서 메가진화는 한 마리뿐이라
            # 같은 종족의 다른 폼(메가뮤츠 X·Y)은 한 자리를 나눠 쓰고 둘 다 보여 준다.
            if is_mega and r['pid'] not in mega_species and len(mega_species) >= mega_max:
                continue
            key = ('mega', r['name']) if is_mega else ('normal', r['pid'])
            if key in seen:
                continue
            seen.add(key)
            if is_mega and r['pid'] not in mega_species:
                mega_species.append(r['pid'])
            out.append(r)
            if len(out) >= top:
                break
        top_score = out[0]['score'] if out else 1
        for r in out:
            r['rel'] = min(100, int(round(r['score'] / top_score * 100)))
        return out

    # ── 보스별 계산 ────────────────────────────────────────────
    result = {}
    skipped = []
    for boss in bosses:
        if boss.get('max'):
            skipped.append(boss['id'])
            continue
        name = BOSS_SPECIES.get(boss['id'])
        base = by_name.get(name) if name else by_id.get(boss.get('dex'))
        if not base:
            # 메가·원시 보스는 도감번호가 폼 번호(10038 등)라 한글 이름에서 기본 종족을 찾는다
            nm = re.sub(r'^(메가|원시|그림자 |다이맥스 |거다이맥스 )', '', boss['kr'])
            nm = re.sub(r'\s+(X|Y)$', '', nm)
            nm = re.sub(r'\s*\([^)]*\)\s*$', '', nm).strip()
            base = by_name.get(nm)
        if not base:
            raise SystemExit('도감에서 보스 종족을 찾을 수 없다: %s (%s)' % (boss['id'], boss['kr']))
        boss_def = BOSS_DEF.get(boss['id'], base['d'])
        rows = counters_for(boss['types'], boss_def)
        if not rows:
            raise SystemExit('카운터를 하나도 못 찾았다: %s' % boss['id'])
        result[boss['id']] = rows

    # ── 파일 쓰기 ──────────────────────────────────────────────
    lines = []
    lines.append('/* 오박사의 포켓몬 백과사전 — 보스별 추천 카운터 TOP 6')
    lines.append('   생성: tools/build_raid_counters.py (직접 고치지 마세요)')
    lines.append('   원본: data/raids.js 보스 목록 + pogoapi.net 기술 위력·종족값(레벨 40·개체값 15 기준)')
    lines.append('   · dps: 그 보스의 방어 종족값을 넣고 계산한 실제 사이클 DPS(자속·상성 반영)')
    lines.append('   · eff: 스페셜 기술의 상성 배율(1.6 배 · 2.56 이중 약점 · 1.0 중립)')
    lines.append('   · score: DPS^0.75 × TDO^0.25 를 100점 만점으로 환산한 종합 지수')
    lines.append('   · 같은 종족은 일반·그림자 한 자리, 메가·원시는 종족 기준 2자리(같은 종족의 X·Y 폼은 한 자리를 나눠 씀)')
    lines.append('   · fe·ce 가 1이면 엘리트(기술머신·이벤트 한정) 기술')
    lines.append('   · 맥스배틀(max) 보스는 data/raids.js 의 MAX_COUNTERS 를 따로 쓴다')
    lines.append('   ========================================================= */')
    lines.append('window.HUB_RAID_TOP = {')
    body = []
    for bid, rows in result.items():
        inner = ',\n'.join(
            "    {n:'%s', tag:'%s', t:[%s], f:'%s', fEn:'%s', c:'%s', cEn:'%s', fe:%d, ce:%d, dps:%.1f, eff:%.2f, score:%d}" % (
                r['name'], r['tag'], ', '.join("'%s'" % t for t in r['types']),
                ko_move(r['f']), r['f'], ko_move(r['c']), r['c'],
                r['fe'], r['ce'], r['dps'], r['eff'], r['rel'])
            for r in rows)
        body.append("  '%s': [\n%s\n  ]" % (bid, inner))
    lines.append(',\n'.join(body))
    lines.append('};')
    text = '\n'.join(lines) + '\n'

    print('· 보스 %d종(맥스배틀 %d종 제외) · %dKB' % (len(result), len(skipped), len(text.encode('utf-8')) / 1024))
    for bid in ('heatran', 'latias', 'latios', 'regieleki', 'ho-oh', 'lugia'):
        if bid in result:
            print('  %-14s %s' % (bid, ' / '.join('%s %.1f' % (r['name'], r['dps']) for r in result[bid])))
    if not args.dry_run:
        with open(args.out, 'w', encoding='utf-8') as f:
            f.write(text)
        print('· 씀', os.path.relpath(args.out, ROOT))


if __name__ == '__main__':
    main()
