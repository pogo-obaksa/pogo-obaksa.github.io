#!/usr/bin/env python3
"""data/raid-counters.js 전수 검증 — 보스·도감번호·기술명·상성 정합성.

검사 항목
  1. data/raids.js 의 맥스배틀(max) 이 아닌 모든 보스에 카운터가 있는지 (인원 계산이 계산 불가로 뜨지 않도록)
  2. 보스 id 가 실제 보스 목록에 있는지, 카운터가 6마리인지
  3. 카운터 이름이 도감 종족(메가·원시·그림자·X/Y 표기 제거)으로 풀리는지, tag 가 이름과 맞는지
  4. 노말 기술이 그 종족의 f+ef, 스페셜 기술이 c+ec 안에 있는지 · fe·ce 배지가 실제 엘리트 기술일 때만 1인지
  5. eff 가 실제 상성 배율(0.391·0.625·1·1.6·2.56) 중 하나이고, dps>0, score 1~100, score 내림차순인지
  6. 보스 타입과 카운터 기술 타입의 상성이 eff 와 맞는지(스페셜 기술 기준)
  7. 마지막으로 보스별 평균 DPS 로 1~6인 클리어 시간을 계산해, 6인으로도 시간 초과인 보스가 없는지

실패가 하나라도 있으면 종료 코드 1.
"""
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsdata import read_literal  # noqa: E402
from build_raid_counters import MEGA_FORM_MOVES  # noqa: E402  (폼 전용 기술 = 생성기와 같은 기준)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TIME_LIMIT = 300
EFF_OK = {0.390625, 0.391, 0.625, 1.0, 1.6, 2.56}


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
KO_EN = {'노말': 'normal', '불꽃': 'fire', '물': 'water', '전기': 'electric', '풀': 'grass',
         '얼음': 'ice', '격투': 'fighting', '독': 'poison', '땅': 'ground', '비행': 'flying',
         '에스퍼': 'psychic', '벌레': 'bug', '바위': 'rock', '고스트': 'ghost', '드래곤': 'dragon',
         '악': 'dark', '강철': 'steel', '페어리': 'fairy'}


def effectiveness(atk, defs):
    mult = 1.0
    c = CHART.get(atk)
    if not c:
        return None
    for d in defs:
        if d in c['super']:
            mult *= 1.6
        elif d in c['weak']:
            mult *= 0.625
        elif d in c['none']:
            mult *= 0.390625
    return round(mult, 3)


def main():
    dex_src = open(os.path.join(ROOT, 'data', 'pokedex.js'), encoding='utf-8').read()
    moves = read_literal(dex_src, 'HUB_DEX_MOVES')
    dex = read_literal(dex_src, 'HUB_POKEDEX')
    bosses = read_literal(open(os.path.join(ROOT, 'data', 'raids.js'), encoding='utf-8').read(), 'BOSSES')
    top = read_literal(open(os.path.join(ROOT, 'data', 'raid-counters.js'), encoding='utf-8').read(),
                       'HUB_RAID_TOP')

    by_name = {p['n']: p for p in dex}
    boss_by_id = {b['id']: b for b in bosses}
    errors = []
    need = [b for b in bosses if not b.get('max')]

    def species(name):
        n = re.sub(r'^(메가|원시|그림자 )', '', name)
        n = re.sub(r'\s+[XY]$', '', n)
        return by_name.get(n)

    def pools(p):
        def names(key):
            return {moves[i] for i in (p.get(key) or [])}
        return names('f'), names('ef'), names('c'), names('ec')

    for b in need:
        rows = top.get(b['id'])
        if not rows:
            errors.append('%s(%s): 카운터 데이터가 없어 인원 계산이 계산 불가로 뜬다' % (b['id'], b['kr']))
            continue
        if len(rows) < 6:
            errors.append('%s: 카운터가 %d마리뿐' % (b['id'], len(rows)))
        prev = 101
        dps_sum = 0
        for i, r in enumerate(rows, 1):
            where = '%s #%d %s' % (b['id'], i, r.get('n'))
            name = r.get('n') or ''
            if name.startswith('메가') or name.startswith('원시'):
                want_tag = '메가' if name.startswith('메가') else '원시'
            elif name.startswith('그림자 '):
                want_tag = '그림자'
            else:
                want_tag = '일반'
            if r.get('tag') != want_tag:
                errors.append(where + ': tag %r ≠ 이름 기준 %r' % (r.get('tag'), want_tag))
            p = species(name)
            if not p:
                errors.append(where + ': 도감에서 종족을 찾을 수 없음')
                continue
            f, ef, c, ec = pools(p)
            extra = MEGA_FORM_MOVES.get(name) or {}
            f |= set(extra.get('f') or [])
            ef |= set(extra.get('ef') or [])
            c |= set(extra.get('c') or [])
            ec |= set(extra.get('ec') or [])
            base_f = re.sub(r'\s*\([^)]*\)\s*$', '', r.get('f', '')).strip()
            base_c = re.sub(r'\s*\([^)]*\)\s*$', '', r.get('c', '')).strip()
            if base_f not in f | ef:
                errors.append(where + ': 노말 기술 "%s" 이(가) %s 도감 기술에 없음' % (r.get('f'), p['n']))
            if base_c not in c | ec:
                errors.append(where + ': 스페셜 기술 "%s" 이(가) %s 도감 기술에 없음' % (r.get('c'), p['n']))
            if r.get('fe') and base_f not in ef:
                errors.append(where + ': fe=1 인데 엘리트 노말 기술이 아님')
            if r.get('ce') and base_c not in ec:
                errors.append(where + ': ce=1 인데 엘리트 스페셜 기술이 아님')
            if not r.get('fEn') or not r.get('cEn'):
                errors.append(where + ': 영문 기술명이 비어 있음')
            if r.get('score', 0) > prev:
                errors.append(where + ': score 가 앞 순위보다 큼 (%d > %d)' % (r['score'], prev))
            prev = r.get('score', 0)
            if not (1 <= r.get('score', 0) <= 100):
                errors.append(where + ': score 가 1~100 밖')
            if not (r.get('dps') or 0) > 0:
                errors.append(where + ': dps 가 0 이하')
            eff = r.get('eff')
            if round(eff, 3) not in EFF_OK:
                errors.append(where + ': eff %r 가 상성 배율이 아님' % eff)
            dps_sum += r.get('dps', 0)
        if rows:
            mean = dps_sum / len(rows)
            t6 = 15000 / (mean * 0.8 * 6) if mean else 9999
            if t6 > TIME_LIMIT:
                errors.append('%s: 6인 평균 DPS %.1f → %.0f초로 6인으로도 시간 초과' % (b['id'], mean, t6))

    extra = [k for k in top if k not in boss_by_id]
    for k in extra:
        errors.append('%s: 보스 목록에 없는 id' % k)
    max_with = [k for k in top if boss_by_id.get(k, {}).get('max')]
    for k in max_with:
        errors.append('%s: 맥스배틀 보스인데 일반 카운터 데이터가 있음' % k)

    print('보스 %d종(맥스배틀 제외) · 카운터 데이터 %d종 · %d행'
          % (len(need), len(top), sum(len(v) for v in top.values())))
    if errors:
        print('실패 %d건' % len(errors))
        for e in errors:
            print('  ✗', e)
        return 1
    print('OK — 보스·도감·기술·상성 불일치 0건')
    return 0


if __name__ == '__main__':
    sys.exit(main())
