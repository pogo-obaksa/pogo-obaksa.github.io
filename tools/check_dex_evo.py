#!/usr/bin/env python3
"""도감 폼 진화 계열 검사 — app.js 의 도감 진화 카드와 같은 규칙으로 계열을 계산해 본다.

app.js 의 evoLevels() 는
  1) data/pokedex-forms.js 의 HUB_DEX_FORM_CHAIN[보고 있는 항목] 이 있으면 그 단계를 그대로
  2) 없으면 data/evolutions.js 의 도감번호 계열을 훑고, 같은 폼 종류(k)의 폼으로 잇는다
순서로 계열을 만든다. 이 스크립트는 그 계산을 그대로 옮겨 두고, 아래를 검사한다.

  · 기대 계열 — 브리프에 적힌 나옹·지그제구리·파오리·마임맨·코산호·포푸니·야돈·암멍이 등
  · 지역 폼 혼입 — 한 계열 안에 서로 다른 지역 폼(알로라·가라르·히스이·팔데아)이 섞였는지
  · 계열 가족 — 한 계열의 항목이 모두 같은 진화 가족(도감번호 계열 첫 단계)인지
  · 빠짐 — 폼마다 계열이나 '진화로 얻을 수 없는 이유'(HUB_DEX_FORM_NOTE)가 있는지

사용법
  python3 tools/check_dex_evo.py          # 검사 + 폼별 계열 표
  python3 tools/check_dex_evo.py --quiet  # 검사만 (맞으면 조용히 끝)
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsdata import read_literal  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REGIONAL = {'alola', 'galar', 'hisui', 'paldea'}


def load():
    dex = read_literal(open(os.path.join(ROOT, 'data', 'pokedex.js'), encoding='utf-8').read(),
                       'HUB_POKEDEX')
    forms = read_literal(open(os.path.join(ROOT, 'data', 'pokedex-forms.js'), encoding='utf-8').read(),
                         'HUB_DEX_FORMS')
    pf = {name: read_literal(open(os.path.join(ROOT, 'data', 'pokedex-forms.js'),
                                  encoding='utf-8').read(), name)
          for name in ('HUB_DEX_FORM_EVO', 'HUB_DEX_FORM_CHAIN', 'HUB_DEX_FORM_NOTE',
                       'HUB_DEX_FORM_DEFAULT')}
    ev = {name: read_literal(open(os.path.join(ROOT, 'data', 'evolutions.js'),
                                  encoding='utf-8').read(), name)
          for name in ('HUB_EVO_ROOT', 'HUB_EVO_PARENT', 'HUB_EVO_REQ')}
    return dex, forms, pf, ev


class Dex:
    """app.js 의 도감 배열·DEX_FORM_INDEX·evoLevels 를 옮긴 것."""

    def __init__(self, dex, forms, pf, ev):
        self.base = {p['id']: p for p in dex}
        self.forms = forms
        self.form_req = {int(k): v for k, v in pf['HUB_DEX_FORM_EVO'].items()}
        self.chain = {int(k): v for k, v in pf['HUB_DEX_FORM_CHAIN'].items()}
        self.note = {int(k): v for k, v in pf['HUB_DEX_FORM_NOTE'].items()}
        self.root = {int(k): v for k, v in ev['HUB_EVO_ROOT'].items()}
        self.parent = {int(k): v for k, v in ev['HUB_EVO_PARENT'].items()}
        self.req = {int(k): v for k, v in ev['HUB_EVO_REQ'].items()}
        self.by_base = {}
        self.form_index = {}
        for f in forms:
            self.by_base.setdefault(f['b'], []).append(f)
            self.form_index[(f['b'], f['k'])] = f['id']
        self.items = dict(self.base)
        for f in forms:
            self.items[f['id']] = f
        self.kids = {}
        for child, parent in self.parent.items():
            self.kids.setdefault(parent, []).append(child)

    def label(self, i):
        p = self.items.get(i)
        return p['n'] if p else '없음(%s)' % i

    def family(self, i):
        """진화 가족의 첫 단계 — 기본 종 번호 계열을 끝까지 올라간다."""
        p = self.items.get(i)
        b = (p or {}).get('b') or i
        seen = set()
        while b in self.parent and b not in seen:
            seen.add(b)
            b = self.parent[b]
        return b if b in self.items else self.root.get(b, b)

    def levels(self, i):
        if i in self.note:
            return None
        if i in self.chain:
            return self.chain[i] if len(self.chain[i]) > 1 else None
        mon = self.items.get(i)
        if not mon:
            return None
        sid = mon.get('b') or i
        root = self.root.get(sid)
        if root is None:
            if not any(v == sid for v in self.root.values()):
                return None
            root = sid
        levels, cur, seen = [], [root], set()
        while cur and len(levels) < 12:
            levels.append(cur)
            nxt = []
            for x in cur:
                seen.add(x)
                for c in self.kids.get(x, []):
                    if c not in seen and c not in nxt:
                        nxt.append(c)
            cur = nxt
        kind = mon.get('k') if mon.get('b') else None
        out = []
        for li, ids in enumerate(levels):
            row = []
            for x in ids:
                y = mon['id'] if x == sid else (self.form_index.get((x, kind)) if kind else None) or x
                if y not in row:
                    row.append(y)
                if li > 0:
                    for f in self.by_base.get(x, []):
                        if self.form_req.get(f['id']) and (not kind or f['k'] == kind):
                            if f['id'] not in row:
                                row.append(f['id'])
            out.append(row)
        return out if len(out) > 1 else None

    def text(self, i):
        lv = self.levels(i)
        if not lv:
            return self.note.get(i, '진화 없음')
        return ' → '.join('[' + ', '.join(self.label(x) for x in st) + ']' for st in lv)


# 기대 계열 — 브리프의 필수 케이스를 이름으로 적는다 (포켓몬고 실제 진화)
EXPECT = {
    52: [[52], [53]],                              # 관동 나옹 → 페르시온
    10107: [[10107], [10108]],                     # 알로라 나옹 → 알로라 페르시온
    10161: [[10161], [863]],                       # 가라르 나옹 → 나이킹만
    53: [[52], [53]],
    263: [[263], [264]],                           # 호연 지그제구리 → 직구리 (끝)
    10174: [[10174], [10175], [862]],              # 가라르 지그제구리 → 가라르 직구리 → 가로막구리
    862: [[10174], [10175], [862]],
    83: None,                                      # 관동 파오리 진화 없음
    10166: [[10166], [865]],                       # 가라르 파오리 → 창파나이트
    439: [[439], [122]],                           # 흉내내 → 관동 마임맨
    122: [[439], [122]],                           # 관동 마임맨 진화 없음
    10168: [[10168], [866]],                       # 가라르 마임맨 → 마임꽁꽁
    866: [[10168], [866]],
    222: None,                                     # 성도 코산호 진화 없음
    10173: [[10173], [864]],                       # 가라르 코산호 → 산호르곤
    215: [[215], [461]],                           # 성도 포푸니 → 포푸니라
    10235: [[10235], [903]],                       # 히스이 포푸니 → 포푸니크
    79: [[79], [80, 199]],                         # 관동 야돈 → 야도란·야도킹
    10164: [[10164], [10165, 10172]],              # 가라르 야돈 → 가라르 야도란·야도킹
    744: [[744], [745, 10126, 10152]],             # 암멍이 → 루가루암 3갈래
    10151: [[10151], [10152]],                     # 암멍이 (황혼) → 루가루암 (황혼)
    10152: [[10151], [10152]],
    10126: [[744], [10126]],                       # 루가루암 (한밤중)은 기본 암멍이에서
    10100: None,                                   # 알로라 라이츄는 진화로 얻을 수 없다
    10233: None, 10236: None, 10237: None, 10240: None, 10243: None, 10244: None,
    10114: [[102], [10114]],                       # 알로라 나시 — 이벤트 한정 진화
    10115: [[104], [10115]],
    10167: [[109], [10167]],
    10253: [[10253], [980]],                       # 팔데아 우파 → 토오
    194: [[194], [195]],
    10234: [[10234], [904]],                       # 히스이 침바루 → 장침바루
    211: None,
    109: [[109], [110]],                           # 또가스 → 또도가스 (가라르는 이벤트)
    10179: [[10179], [867]],                       # 가라르 데스마스 → 데스판
    562: [[562], [563]],                           # 성도 데스마스 → 데스니칸
    10241: [[10241], [10242]],                     # 히스이 미끄네일 → 히스이 미끄래곤
    705: [[704], [705], [706]],
    891: [[891], [892, 10191]],                    # 치고마 → 우라오스 일격·연격
    10191: [[891], [10191]],
}


def main():
    quiet = '--quiet' in sys.argv
    dex, forms, pf, ev = load()
    d = Dex(dex, forms, pf, ev)
    bad = []

    for viewer, want in EXPECT.items():
        got = d.levels(viewer)
        if got != want:
            bad.append('기대 계열 다름 · %s: %s (기대 %s)' % (d.label(viewer), d.text(viewer), want))

    # 폼마다 계열이나 이유가 있어야 한다 — 기본 종이 진화하는 폼만 본다
    for f in forms:
        if d.levels(f['id']) or f['id'] in d.note:
            continue
        if d.levels(f['b']):
            bad.append('계열도 이유도 없음 · %s' % f['n'])

    # 한 계열에 다른 지역 폼이 섞이지 않았는지 · 같은 가족인지
    def kind_of(i):
        p = d.items.get(i) or {}
        return p.get('k') if p.get('b') else None

    nodes = list(d.base) + [f['id'] for f in forms]
    for viewer in nodes:
        lv = d.levels(viewer)
        if not lv:
            continue
        fam = d.family(viewer)
        my_kind = kind_of(viewer)
        kinds = set()
        for stage in lv:
            for x in stage:
                if x == viewer:
                    continue
                p = d.items.get(x)
                if not p:
                    bad.append('없는 항목 · %s 계열의 %s' % (d.label(viewer), x))
                    continue
                if d.family(x) != fam:
                    bad.append('다른 가족 · %s 계열에 %s' % (d.label(viewer), p['n']))
                k = kind_of(x)
                if k in REGIONAL:
                    kinds.add(k)
        if len(kinds) > 1:
            bad.append('지역 폼 혼입 · %s 계열에 %s' % (d.label(viewer), ', '.join(sorted(kinds))))
        if my_kind in REGIONAL and kinds - {my_kind}:
            bad.append('지역 폼 혼입 · %s 계열에 %s' % (d.label(viewer), ', '.join(sorted(kinds - {my_kind}))))

    if not quiet:
        print('폼 %d개 · 기본 종 %d개' % (len(forms), len(dex)))
        # 폼이 걸린 진화 가족만 표로 보여 준다
        nodes = list(d.base) + [f['id'] for f in forms]
        fams = {d.family(f['id']) for f in forms}
        for fam in sorted(fams):
            for i in [x for x in nodes if d.family(x) == fam]:
                print('  %-24s %s' % (d.label(i), d.text(i)))

    if bad:
        print('· 문제 %d건' % len(bad))
        for line in bad:
            print('  -', line)
        sys.exit(1)
    if not quiet:
        print('· 폼 진화 계열 이상 없음')
    else:
        print('· 폼 진화 계열 이상 없음')


if __name__ == '__main__':
    main()
