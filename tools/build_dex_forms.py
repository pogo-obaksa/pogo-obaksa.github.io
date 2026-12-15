#!/usr/bin/env python3
"""data/pokedex-forms.js 생성기 — 도감에 넣는 지역 폼·특수 폼 목록.

도감의 기본 데이터(data/pokedex.js)는 한 종족에 한 항목(대표 폼)만 담고 있어서
알로라 나인테일·루가루암 (황혼)·기라티나 (오리진폼)처럼 종족값·타입·기술·진화가
다른 폼은 도감에서 찾을 수 없다. 이 스크립트가 그 폼만 골라 따로 담는다.

원본
  · data/pokedex.js        기본 종 목록 — 한글 이름·이로치·파트너 거리·진화 사탕
  · data/trade-forms.js    사이트가 이미 쓰는 폼 이름표(지역 폼 한글 이름)
  · pogoapi.net            pokemon_stats · pokemon_types · current_pokemon_moves
                           (tools/cache/pogoapi — 없으면 내려받는다)

담는 기준
  · 지역 폼(알로라·가라르·히스이·팔데아) — 타입이 달라 배틀 결과가 갈리는 폼
  · 종족값·타입·진화·전용 기술이 기본 종과 다른 특수 폼
  제외: 의상(코스튬)·안농 글자·얼루기 무늬·비비용 날개무늬·사철록 계절·메테노 색처럼
        겉모습만 다른 폼, 그리고 전용 그림이 없어 기술 하나만 다른 폼(체리꼬 맑은 모습·
        게노세크트 카세트).

사용법
  python3 tools/build_dex_forms.py               # 생성
  python3 tools/build_dex_forms.py --check       # 지금 파일이 규칙에 맞는지 검사
  python3 tools/build_dex_forms.py --list        # 만들 목록만 출력
  python3 tools/build_dex_forms.py --verify-art  # 폼 그림(official-artwork) 주소 확인
"""

import argparse
import json
import os
import sys
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsdata import read_literal  # noqa: E402
from build_recommended_moves import build_move_map  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'pokedex-forms.js')
CACHE = os.path.join(ROOT, 'tools', 'cache', 'pogoapi')
API = 'https://pogoapi.net/api/v1/'
FILES = {
    'pokemon_stats': 'pokemon_stats.json',
    'pokemon_types': 'pokemon_types.json',
    'current_pokemon_moves': 'current_pokemon_moves.json',
}
ART = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/%d.png'

# ── 지역 폼 ───────────────────────────────────────────────────────
# (기본 종 도감번호, trade-forms 폼 종류, pogoapi 폼 이름)
REGIONAL = [
    (19, 'alola', 'Alola'), (20, 'alola', 'Alola'), (26, 'alola', 'Alola'),
    (27, 'alola', 'Alola'), (28, 'alola', 'Alola'), (37, 'alola', 'Alola'),
    (38, 'alola', 'Alola'), (50, 'alola', 'Alola'), (51, 'alola', 'Alola'),
    (52, 'alola', 'Alola'), (53, 'alola', 'Alola'), (74, 'alola', 'Alola'),
    (75, 'alola', 'Alola'), (76, 'alola', 'Alola'), (88, 'alola', 'Alola'),
    (89, 'alola', 'Alola'), (103, 'alola', 'Alola'), (105, 'alola', 'Alola'),
    (52, 'galar', 'Galarian'), (77, 'galar', 'Galarian'), (78, 'galar', 'Galarian'),
    (79, 'galar', 'Galarian'), (80, 'galar', 'Galarian'), (83, 'galar', 'Galarian'),
    (110, 'galar', 'Galarian'), (122, 'galar', 'Galarian'), (144, 'galar', 'Galarian'),
    (145, 'galar', 'Galarian'), (146, 'galar', 'Galarian'), (199, 'galar', 'Galarian'),
    (222, 'galar', 'Galarian'), (263, 'galar', 'Galarian'), (264, 'galar', 'Galarian'),
    (554, 'galar', 'Galarian'), (562, 'galar', 'Galarian'), (618, 'galar', 'Galarian'),
    (58, 'hisui', 'Hisuian'), (59, 'hisui', 'Hisuian'), (100, 'hisui', 'Hisuian'),
    (101, 'hisui', 'Hisuian'), (157, 'hisui', 'Hisuian'), (211, 'hisui', 'Hisuian'),
    (215, 'hisui', 'Hisuian'), (503, 'hisui', 'Hisuian'), (549, 'hisui', 'Hisuian'),
    (570, 'hisui', 'Hisuian'), (571, 'hisui', 'Hisuian'), (628, 'hisui', 'Hisuian'),
    (705, 'hisui', 'Hisuian'), (706, 'hisui', 'Hisuian'), (713, 'hisui', 'Hisuian'),
    (724, 'hisui', 'Hisuian'),
    (128, 'paldea', 'Paldea_combat'), (128, 'paldea', 'Paldea_blaze'), (128, 'paldea', 'Paldea_aqua'),
    (194, 'paldea', 'Paldea'),
]

# ── 특수 폼 ───────────────────────────────────────────────────────
# (기본 종, pogoapi 폼 이름, 폼 그림 번호(PokeAPI), 화면 이름, 이름표, 폼 종류)
SPECIAL = [
    (386, 'Attack', 10001, '테오키스 (어택폼)', '어택폼', 'deoxys'),
    (386, 'Defense', 10002, '테오키스 (디펜스폼)', '디펜스폼', 'deoxys'),
    (386, 'Speed', 10003, '테오키스 (스피드폼)', '스피드폼', 'deoxys'),
    (351, 'Rainy', 10014, '캐스퐁 (빗방울 모습)', '빗방울', 'castform'),
    (351, 'Snowy', 10015, '캐스퐁 (설운 모습)', '설운', 'castform'),
    (351, 'Sunny', 10013, '캐스퐁 (태양의 모습)', '태양', 'castform'),
    (413, 'Sandy', 10004, '도롱마담 (모래땅도롱)', '모래땅도롱', 'wormadam'),
    (413, 'Trash', 10005, '도롱마담 (슈레도롱)', '슈레도롱', 'wormadam'),
    (479, 'Heat', 10008, '로토무 (히트)', '히트', 'rotom'),
    (479, 'Wash', 10009, '로토무 (워시)', '워시', 'rotom'),
    (479, 'Frost', 10010, '로토무 (프로스트)', '프로스트', 'rotom'),
    (479, 'Fan', 10011, '로토무 (스핀)', '스핀', 'rotom'),
    (479, 'Mow', 10012, '로토무 (커트)', '커트', 'rotom'),
    (483, 'Origin', 10245, '디아루가 (오리진폼)', '오리진폼', 'origin'),
    (484, 'Origin', 10246, '펄기아 (오리진폼)', '오리진폼', 'origin'),
    (487, 'Origin', 10007, '기라티나 (오리진폼)', '오리진폼', 'origin'),
    (492, 'Sky', 10006, '쉐이미 (스카이폼)', '스카이폼', 'sky'),
    (646, 'Black', 10022, '큐레무 (블랙)', '블랙', 'kyurem'),
    (646, 'White', 10023, '큐레무 (화이트)', '화이트', 'kyurem'),
    (641, 'Therian', 10019, '토네로스 (영물폼)', '영물폼', 'therian'),
    (642, 'Therian', 10020, '볼트로스 (영물폼)', '영물폼', 'therian'),
    (645, 'Therian', 10021, '랜드로스 (영물폼)', '영물폼', 'therian'),
    (905, 'Therian', 10249, '러브로스 (영물폼)', '영물폼', 'therian'),
    (648, 'Pirouette', 10018, '메로엣타 (스텝폼)', '스텝폼', 'meloetta'),
    (555, 'Zen', 10017, '불비달마 (달마모드)', '달마모드', 'darmanitan'),
    (555, 'Galarian_standard', 10177, '불비달마 (가라르 노말모드)', '가라르 노말모드', 'darmanitan_galar'),
    (555, 'Galarian_zen', 10178, '불비달마 (가라르 달마모드)', '가라르 달마모드', 'darmanitan_galar'),
    (681, 'Blade', 10026, '킬가르도 (블레이드폼)', '블레이드폼', 'aegislash'),
    (718, 'Ten_percent', 10181, '지가르데 (10% 폼)', '10% 폼', 'zygarde'),
    (718, 'Complete', 10120, '지가르데 (퍼펙트폼)', '퍼펙트폼', 'zygarde'),
    (720, 'Unbound', 10086, '후파 (해방)', '해방', 'hoopa'),
    (741, 'Pompom', 10123, '춤추새 (파칙파칙)', '파칙파칙', 'oricorio'),
    (741, 'Pau', 10124, '춤추새 (훌라훌라)', '훌라훌라', 'oricorio'),
    (741, 'Sensu', 10125, '춤추새 (하늘하늘)', '하늘하늘', 'oricorio'),
    (744, 'Dusk', 10151, '암멍이 (황혼)', '황혼', 'dusk'),
    (745, 'Midnight', 10126, '루가루암 (한밤중)', '한밤중', 'midnight'),
    (745, 'Dusk', 10152, '루가루암 (황혼)', '황혼', 'dusk'),
    (800, 'Dusk_mane', 10155, '네크로즈마 (황혼의 갈기)', '황혼의 갈기', 'necrozma'),
    (800, 'Dawn_wings', 10156, '네크로즈마 (새벽의 날개)', '새벽의 날개', 'necrozma'),
    (800, 'Ultra', 10157, '네크로즈마 (울트라)', '울트라', 'necrozma'),
    (876, 'Female', 10186, '에써르 (암컷)', '암컷', 'indeedee'),
    (888, 'Crowned_sword', 10188, '자시안 (검왕)', '검왕', 'zacian'),
    (889, 'Crowned_shield', 10189, '자마젠타 (방패왕)', '방패왕', 'zamazenta'),
    (892, 'Rapid_strike', 10191, '우라오스 (연격의 태세)', '연격의 태세', 'urshifu'),
]

# pogoapi 의 폼 기술 목록에 빠진 전용기 — 포켓몬고 공식 한국어 이름(gameinfo 기술 목록)으로 더한다.
#   폼을 바꾸면 자동으로 따라오는 기술이라 일반 스페셜 기술(c)에 넀는다.
#   483 시간의포효(Roar of Time) · 484 공간절단(Spacial Rend)
#   646 프리즈볼트(Freeze Shock) · 콜드플레어(Ice Burn)
#   800 메테오드라이브(Sunsteel Strike) · 섀도레이(Moongeist Beam)
#   888 거수참(Behemoth Blade) · 889 거수탄(Behemoth Bash)
ADD_CHARGED = {
    (483, 'Origin'): ['시간의포효'],
    (484, 'Origin'): ['공간절단'],
    (646, 'Black'): ['프리즈볼트'],
    (646, 'White'): ['콜드플레어'],
    (800, 'Dusk_mane'): ['메테오드라이브'],
    (800, 'Dawn_wings'): ['섀도레이'],
    (888, 'Crowned_sword'): ['거수참'],
    (889, 'Crowned_shield'): ['거수탄'],
}

# 진화 조건이 기본 종과 다른 폼 — data/evolutions.js 의 조건을 덮어쓴다.
#   루가루암은 낮→한낮 · 밤→한밤중 · 황혼은 시간 조건 없음 (암멍이 (황혼)에서 진화)
EVO_REQ_OVERRIDE = {
    745: {'c': 50, 'd': 1},        # 기본 종 = 한낮
    10126: {'c': 50, 'n': 1},      # 루가루암 (한밤중)
    10152: {'c': 50},              # 루가루암 (황혼)
    # 이벤트 때만 진화하는 폼 (포켓몬고) — 카드에 '이벤트 한정'을 붙인다
    10114: {'c': 50, 'ev': 1},     # 알로라 나시 (아라리에서)
    10115: {'c': 50, 'ev': 1},     # 알로라 텅구리 (탕구리에서)
    10167: {'c': 50, 'ev': 1},     # 가라르 또도가스 (또가스에서)
}

# ── 폼별 진화 계열 ───────────────────────────────────────────────
# data/evolutions.js 의 계열은 도감번호 단위라, 같은 번호를 쓰는 지역 폼끼리 진화체가
# 섞인다(가라르 나옹 → 관동 페르시온, 알로라 나옹 → 나이킹). 폼이 갈리는 계열만
# 포켓몬고 실제 진화 경로를 노드(기본 종 번호 · 폼 그림 번호)로 직접 적어 덮어쓴다.
#   출처: pokemondb.net/go/evolution 진화표 · pokemon.gameinfo.io 폼별 Evolution
#   · 한 단계에 여럿이면 갈래 카드로 나란히 그린다 (루가루암 한낮·한밤중·황혼)
#   · 진화로 얻을 수 없는 폼(알로라 라이츄·히스이 블래범 등)은 계열을 적지 않고
#     FORM_NOTE 에 이유를 적는다
FORM_CHAIN = {}


def form_line(*stages, viewers=None):
    """진화 계열 하나 — 계열에 나오는 노드는 모두 이 계열을 본다(views 로 덮어쓸 수 있다)."""
    nodes = [n for st in stages for n in st]
    for v in (viewers if viewers is not None else nodes):
        FORM_CHAIN[v] = [list(st) for st in stages]


# 꼬렛·모래두지·식스테일·디그다·꼬마돌·포니타·야돈·질퍽이·찌리리공 — 지역 폼이 그대로 이어진다
form_line([19], [20]); form_line([10091], [10092])
form_line([27], [28]); form_line([10101], [10102])
form_line([37], [38]); form_line([10103], [10104])
form_line([50], [51]); form_line([10105], [10106])
form_line([74], [75], [76]); form_line([10109], [10110], [10111])
form_line([77], [78]); form_line([10162], [10163])
form_line([79], [80, 199]); form_line([10164], [10165, 10172])
form_line([88], [89]); form_line([10112], [10113])
form_line([100], [101]); form_line([10231], [10232])

# 나옹 — 관동·알로라·가라르가 각자 진화체로만 이어진다
form_line([52], [53])          # 관동 나옹 → 페르시온
form_line([10107], [10108])    # 알로라 나옹 → 알로라 페르시온
form_line([10161], [863])      # 가라르 나옹 → 나이킹만

# 파오리 — 관동 파오리는 진화하지 않는다
form_line([83])
form_line([10166], [865])      # 가라르 파오리 → 창파나이트

# 마임맨 — 흉내내는 관동 마임맨으로만, 가라르 마임맨 → 마임꽁꽁
form_line([439], [122])
form_line([10168], [866])

# 아라리·탕구리·또가스 — 알로라 나시·알로라 텅구리·가라르 또도가스는 이벤트 때만 진화한다
# (기본 종 카드는 그 폼을 섞지 않고, 폼 카드에서만 이벤트 진화를 보여 준다)
form_line([102], [103])
form_line([104], [105])
form_line([109], [110])
form_line([102], [10114], viewers=[10114])
form_line([104], [10115], viewers=[10115])
form_line([109], [10167], viewers=[10167])

# 우파 — 성도 우파 → 누오 / 팔데아 우파 → 토오
form_line([194], [195])
form_line([10253], [980])

# 침바루 — 성도 침바루는 진화하지 않는다
form_line([211])
form_line([10234], [904])

# 포푸니 — 성도 → 포푸니라 / 히스이 → 포푸니크
form_line([215], [461])
form_line([10235], [903])

# 코산호 — 성도 코산호는 진화하지 않는다
form_line([222])
form_line([10173], [864])

# 지그제구리 — 호연은 직구리에서 끝, 가라르만 가로막구리까지
form_line([263], [264])
form_line([10174], [10175], [862])

# 달막화 — 가라르 달막화는 가라르 불비달마로 (달마모드는 모습 전환)
form_line([554], [10017], viewers=[10017])
form_line([10176], [10177])
form_line([10176], [10178])

# 데스마스 — 성도 → 데스니칸 / 가라르 → 데스판
form_line([562], [563])
form_line([10179], [867])

# 조로아·미끄네일 — 히스이 폼끼리만 잇는다 (미끄네일 히스이는 미끄메라에서 오지 않는다)
form_line([10238], [10239])
form_line([10241], [10242])

# 도롱마담 — 도롱충이의 모습별 진화
form_line([412], [10004], viewers=[10004])
form_line([412], [10005], viewers=[10005])

# 킬가르도 — 블레이드폼도 쌍검킬에서
form_line([679], [680], [10026], viewers=[10026])

# 암멍이 — 기본 암멍이는 세 갈래, 황혼 암멍이는 루가루암 (황혼)으로만
form_line([744], [745, 10126, 10152], viewers=[744, 745])
form_line([744], [10126], viewers=[10126])
form_line([10151], [10152], viewers=[10151, 10152])

# 치고마 — 우라오스 일격·연격 두 갈래
form_line([891], [892, 10191], viewers=[891])
form_line([891], [10191], viewers=[10191])

# 진화로 얻을 수 없는 지역 폼 — 계열 대신 이유를 적는다
FORM_NOTE = {
    10100: '진화로는 얻을 수 없는 폼이란다. 레이드나 이벤트에서 만난단다.',   # 알로라 라이츄
    10233: '진화로는 얻을 수 없는 폼이란다. 레이드나 이벤트에서 만난단다.',   # 히스이 블레이범
    10236: '진화로는 얻을 수 없는 폼이란다. 레이드나 이벤트에서 만난단다.',   # 히스이 대검귀
    10237: '진화로는 얻을 수 없는 폼이란다. 레이드나 이벤트에서 만난단다.',   # 히스이 드레디어
    10240: '진화로는 얻을 수 없는 폼이란다. 레이드나 이벤트에서 만난단다.',   # 히스이 워글
    10243: '진화로는 얻을 수 없는 폼이란다. 레이드나 이벤트에서 만난단다.',   # 히스이 크레베이스
    10244: '진화로는 얻을 수 없는 폼이란다. 레이드나 이벤트에서 만난단다.',   # 히스이 모크나이퍼
}

# 기본 종 카드에 붙는 폼 이름표 — '루가루암 (한낮)'처럼 폼까지 불러 줄 때 쓴다
DEFAULT_LABEL = {
    351: '노말 모습', 386: '노말폼', 413: '초목도롱', 487: '어나더폼', 492: '랜드폼',
    555: '노말모드', 641: '화신폼', 642: '화신폼', 645: '화신폼', 648: '보이스폼',
    681: '실드폼', 718: '50% 폼', 720: '굴레', 741: '이글이글', 745: '한낮',
    800: '노말', 888: '역전의 용사',
    889: '역전의 용사', 892: '일격의 태세', 905: '화신폼',
}

# 영문 기술명 → 한국어 (도감 기술 사전에 없는 것만. 게임 공식 표기)
#   Shadow Force = 섀도다이브 · Seed Flare = 시드플레어 · Aura Wheel = 오라휠
#   Weather Ball 은 타입이 붙어 와도 도감표에는 '웨더볼' 하나만 둔다
#   찬바람폭풍 · 번개폭풍 · 열사의폭풍은 도감 기술 사전에 없어 EXTRA 로 붙인다
MOVE_KO_DIRECT = {
    'Shadow Force': '섀도다이브', 'Seed Flare': '시드플레어', 'Shadow Bone': '섀도본',
    'Aura Wheel Electric': '오라휠', 'Aura Wheel Dark': '오라휠',
    'Weather Ball Normal': '웨더볼', 'Weather Ball Fire': '웨더볼',
    'Weather Ball Water': '웨더볼', 'Weather Ball Ice': '웨더볼', 'Weather Ball Rock': '웨더볼',
    'Bleakwind Storm': '찬바람폭풍', 'Wildbolt Storm': '번개폭풍', 'Sandsear Storm': '열사의폭풍',
}


# 영문 폼 이름표 — 상세 화면 영문 이름(Ninetales (Alolan))에 쓴다
EN_FORM = {
    'Alola': 'Alolan', 'Galarian': 'Galarian', 'Hisuian': 'Hisuian', 'Paldea': 'Paldean',
    'Paldea_combat': 'Paldean Combat', 'Paldea_blaze': 'Paldean Blaze', 'Paldea_aqua': 'Paldean Aqua',
    'Attack': 'Attack Forme', 'Defense': 'Defense Forme', 'Speed': 'Speed Forme',
    'Rainy': 'Rainy Form', 'Snowy': 'Snowy Form', 'Sunny': 'Sunny Form',
    'Sandy': 'Sandy Cloak', 'Trash': 'Trash Cloak',
    'Heat': 'Heat Rotom', 'Wash': 'Wash Rotom', 'Frost': 'Frost Rotom', 'Fan': 'Fan Rotom',
    'Mow': 'Mow Rotom', 'Origin': 'Origin Forme', 'Sky': 'Sky Forme',
    'Black': 'Black Kyurem', 'White': 'White Kyurem', 'Therian': 'Therian Forme',
    'Pirouette': 'Pirouette Forme', 'Zen': 'Zen Mode',
    'Galarian_standard': 'Galarian Standard Mode', 'Galarian_zen': 'Galarian Zen Mode',
    'Blade': 'Blade Forme', 'Ten_percent': '10% Forme', 'Complete': 'Complete Forme',
    'Unbound': 'Unbound Hoopa', 'Pompom': 'Pom-Pom Style', 'Pau': 'Pa’u Style',
    'Sensu': 'Sensu Style', 'Dusk': 'Dusk Form', 'Midnight': 'Midnight Form',
    'Dusk_mane': 'Dusk Mane', 'Dawn_wings': 'Dawn Wings', 'Ultra': 'Ultra Necrozma',
    'Female': 'Female', 'Crowned_sword': 'Crowned Sword', 'Crowned_shield': 'Crowned Shield',
    'Rapid_strike': 'Rapid Strike Style',
}

# 폼 그림 주소 — 기본 CDN(cdn.jsdelivr.net)이 이 파일만 403 으로 막는 경우가 있어
# 그 폼만 다른 미러(fastly.jsdelivr.net, 같은 저장소)에서 받는다.
ART_HOST = {
    10005: 'https://fastly.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/',
}

# 폼 그림 번호 — 교환 목록(trade-forms.js)이 기본 종 번호를 그대로 쓴 폼만 따로 적는다
REGIONAL_ART = {(52, 'alola'): 10107, (52, 'galar'): 10161}

# pogoapi 캐시에 아직 없는 폼 — 포켓몬고 공식 표기(gameinfo)로 직접 적는다.
#   705 미끄네일(히스이) 153/190/151 · 706 미끄래곤(히스이) 211/255/190 — 네 곳
#   (gameinfo·pogolab·wikidock·pogohelp)의 종족값이 모두 같다.
#   기술도 gameinfo '모든 기술' 표 그대로다.
OVERRIDE = {
    (705, 'Hisuian'): {
        'a': 153, 'd': 190, 's': 151, 't': ['dragon', 'steel'],
        'f': ['Tackle', 'Water Gun'], 'c': ['Dragon Pulse', 'Heavy Slam', 'Water Pulse', 'Sludge Wave'],
    },
    (706, 'Hisuian'): {
        'a': 211, 'd': 255, 's': 190, 't': ['dragon', 'steel'],
        'f': ['Dragon Tail', 'Iron Tail', 'Water Gun'],
        'c': ['Draco Meteor', 'Heavy Slam', 'Hydro Pump', 'Sludge Wave'],
    },
    # 네크로즈마 (울트라) — pogoapi 에는 기술이 자리표시(튀어오르기·발버둥)만 있어
    # 게임 데이터에 올라온 기술 배치로 적는다. 아직 얻을 수 없는 폼이란다.
    (800, 'Ultra'): {
        'a': 337, 'd': 196, 's': 200, 't': ['psychic', 'dragon'],
        'f': ['Metal Claw', 'Psycho Cut', 'Shadow Claw'],
        'c': ['Dark Pulse', 'Futuresight', 'Iron Head', 'Outrage'],
    },
}


def load_cache():
    out = {}
    for key, name in FILES.items():
        path = os.path.join(CACHE, name)
        if not os.path.exists(path):
            os.makedirs(CACHE, exist_ok=True)
            print('· 내려받기', name)
            req = urllib.request.Request(API + name, headers={'User-Agent': 'obaksa-pogo-hub-build'})
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            with open(path, 'wb') as f:
                f.write(data)
        with open(path, encoding='utf-8') as f:
            out[key] = json.load(f)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--verify-art', action='store_true')
    args = ap.parse_args()

    dex = read_literal(open(os.path.join(ROOT, 'data', 'pokedex.js'), encoding='utf-8').read(),
                       'HUB_POKEDEX')
    moves_ko = read_literal(open(os.path.join(ROOT, 'data', 'pokedex.js'), encoding='utf-8').read(),
                            'HUB_DEX_MOVES')
    trade = read_literal(open(os.path.join(ROOT, 'data', 'trade-forms.js'), encoding='utf-8').read(),
                         'HUB_TRADE_FORMS')
    data = load_cache()

    by_id = {p['id']: p for p in dex}
    k2e = build_move_map(moves_ko, dex, data['current_pokemon_moves'])
    e2k = {}
    for kr, en in k2e.items():
        e2k.setdefault(en, kr)
    midx = {m: i for i, m in enumerate(moves_ko)}
    extra_moves = []

    stats = {}
    for r in data['pokemon_stats']:
        stats.setdefault(r['pokemon_id'], {})[r['form']] = r
    types = {}
    for r in data['pokemon_types']:
        types.setdefault(r['pokemon_id'], {})[r['form']] = r
    moves = {}
    for r in data['current_pokemon_moves']:
        moves.setdefault(r['pokemon_id'], {})[r['form']] = r

    trade_name = {}
    trade_id_by_name = {}
    for f in trade:
        trade_name.setdefault((f['b'], f['k']), []).append(f['n'])
        trade_id_by_name.setdefault((f['b'], f['n']), f['id'])

    rows, missing = [], []
    for base, kind, form in REGIONAL:
        names = trade_name.get((base, kind)) or []
        if kind == 'paldea':
            tag = {'Paldea_combat': '컴뱃', 'Paldea_blaze': '블레이즈', 'Paldea_aqua': '아쿠아'}.get(form)
            cand = [n for n in names if tag and tag in n] if tag else names
        else:
            cand = names
        if len(cand) != 1:
            raise SystemExit('지역 폼 이름을 찾지 못했습니다: %s %s → %s' % (base, kind, names))
        sprite = REGIONAL_ART.get((base, kind)) or trade_id_by_name.get((base, cand[0])) or base
        rows.append({
            'base': base, 'form': form, 'sprite': sprite,
            'name': cand[0], 'label': cand[0].split('(')[-1].rstrip(') '), 'kind': kind,
        })
    for base, form, sprite, name, label, kind in SPECIAL:
        rows.append({'base': base, 'form': form, 'sprite': sprite, 'name': name,
                     'label': label, 'kind': kind})

    out = []
    seen = set()
    for r in rows:
        base = r['base']
        b = by_id.get(base)
        if not b:
            raise SystemExit('도감에 없는 기본 종: %s' % base)
        ov = OVERRIDE.get((base, r['form']))
        if ov:
            st = {'base_attack': ov['a'], 'base_defense': ov['d'], 'base_stamina': ov['s']}
            ty = {'type': ov['t']}
            mv = {'fast_moves': ov['f'], 'charged_moves': ov['c'],
                  'elite_fast_moves': ov.get('ef'), 'elite_charged_moves': ov.get('ec')}
        else:
            st = stats.get(base, {}).get(r['form'])
            ty = types.get(base, {}).get(r['form'])
            mv = moves.get(base, {}).get(r['form'])
        if not st or not ty or not mv:
            raise SystemExit('pogoapi 에 없는 폼: %s %s' % (base, r['form']))
        if r['sprite'] in seen:
            raise SystemExit('폼 그림 번호가 겹칩니다: %s %s' % (r['name'], r['sprite']))
        seen.add(r['sprite'])

        def ko_list(names):
            idx = []
            for en in names or []:
                kr = e2k.get(en) or MOVE_KO_DIRECT.get(en)
                if kr is None:
                    missing.append((r['name'], en))
                    continue
                if kr not in midx:
                    if kr not in extra_moves:
                        extra_moves.append(kr)
                    idx.append(len(moves_ko) + extra_moves.index(kr))
                    continue
                idx.append(midx[kr])
            return idx

        e = {'id': r['sprite'], 'b': base, 'k': r['kind'], 'fm': r['label'],
             'n': r['name'],
             'e': (b.get('e') or '') + ' (' + EN_FORM.get(r['form'], r['label']) + ')',
             't': [t.lower() for t in ty['type']],
             'a': st['base_attack'], 'd': st['base_defense'], 's': st['base_stamina']}
        if b.get('sh'):
            e['sh'] = 1
        if b.get('bd'):
            e['bd'] = b['bd']
        if b.get('ev'):
            e['ev'] = b['ev']
        e['f'] = ko_list(mv.get('fast_moves'))
        e['c'] = ko_list(mv.get('charged_moves'))
        ef = ko_list(mv.get('elite_fast_moves'))
        ec = ko_list(mv.get('elite_charged_moves'))
        if ef:
            e['ef'] = ef
        if ec:
            e['ec'] = ec
        if not e['f'] or not e['c']:
            raise SystemExit('기술이 비었습니다: %s' % r['name'])
        # pogoapi 에 없는 전용기 — 폼을 바꾸면 자동으로 따라오는 스페셜 기술
        for kr in ADD_CHARGED.get((base, r['form']), []):
            if kr not in midx:
                if kr not in extra_moves:
                    extra_moves.append(kr)
                idx = len(moves_ko) + extra_moves.index(kr)
            else:
                idx = midx[kr]
            if idx not in e['c']:
                e['c'].append(idx)
        # 기본 종과 종족값·타입·기술이 모두 같으면 도감에 따로 둘 이유가 없다
        # (암멍이 (황혼)은 종족값은 같고 진화만 달라서 예외로 둔다 → 744)
        same = (e['t'] == b['t'] and (e['a'], e['d'], e['s']) == (b['a'], b['d'], b['s'])
                and e['f'] == (b.get('f') or []) and e['c'] == (b.get('c') or []))
        if same and base != 744:
            raise SystemExit('기본 종과 같은 폼: %s' % r['name'])
        out.append(e)

    # 진화: 같은 폼 종류가 계열 안에 있으면 그 폼으로 잇는다 (암멍이 (황혼) → 루가루암 (황혼))
    out.sort(key=lambda x: (x['b'], x['id']))

    # 폼별 진화 계열 검사 — 노드가 도감(기본 종·폼)에 있는지, 진화 설명이 폼에 붙었는지
    form_ids = {e['id'] for e in out}
    known = set(by_id) | form_ids
    for viewer, stages in FORM_CHAIN.items():
        if viewer not in known:
            raise SystemExit('진화 계열의 기준이 도감에 없습니다: %s' % viewer)
        for stage in stages:
            if not stage:
                raise SystemExit('진화 단계가 비었습니다: %s' % viewer)
            for node in stage:
                if node not in known:
                    raise SystemExit('진화 계열의 진화체가 도감에 없습니다: %s → %s' % (viewer, node))
    for node in FORM_NOTE:
        if node not in form_ids:
            raise SystemExit('진화 설명을 붙인 폼이 없습니다: %s' % node)
    for node in EVO_REQ_OVERRIDE:
        if node not in known:
            raise SystemExit('진화 조건을 붙인 노드가 도감에 없습니다: %s' % node)

    if args.list:
        for e in out:
            print('%-4s %-6s %s' % (e['b'], e['id'], e['n']))
        print('폼 %d개' % len(out))
        return
    if missing:
        print('· 한국어 이름을 못 붙인 기술:', sorted(set(missing)))

    if args.check:
        text = open(OUT, encoding='utf-8').read()
        cur = read_literal(text, 'HUB_DEX_FORMS')
        same = json.loads(json.dumps(cur, ensure_ascii=False)) == json.loads(json.dumps(out, ensure_ascii=False))
        print('· 폼 목록', '같습니다.' if same else '다릅니다 — 다시 만들어 주세요.')
        want_aux = {
            'HUB_DEX_FORM_EVO': {str(k): v for k, v in sorted(EVO_REQ_OVERRIDE.items())},
            'HUB_DEX_FORM_CHAIN': {str(k): v for k, v in sorted(FORM_CHAIN.items())},
            'HUB_DEX_FORM_NOTE': {str(k): v for k, v in sorted(FORM_NOTE.items())},
            'HUB_DEX_FORM_DEFAULT': {str(k): v for k, v in sorted(DEFAULT_LABEL.items())},
        }
        for name, want in want_aux.items():
            try:
                got = read_literal(text, name)
            except Exception:  # noqa: BLE001
                got = None
            ok = json.loads(json.dumps(got, ensure_ascii=False)) == json.loads(json.dumps(want, ensure_ascii=False))
            print('·', name, '같습니다.' if ok else '다릅니다 — 다시 만들어 주세요.')
            same = same and ok
        return
    if args.verify_art:
        bad = []
        for e in out:
            url = (ART_HOST.get(e['id']) or ART) % e['id']
            req = urllib.request.Request(url, method='HEAD')
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    code = r.status
            except Exception as exc:  # noqa: BLE001
                code = getattr(exc, 'code', 0)
            if code != 200:
                bad.append((e['n'], e['id'], code))
        print('· 그림 확인 %d개 · 실패 %d개 %s' % (len(out), len(bad), bad[:10]))
        return

    def js(v):
        return json.dumps(v, ensure_ascii=False, separators=(',', ':'))

    lines = []
    lines.append('/* =========================================================')
    lines.append('   오박사의 포켓몬고 허브 — 도감 폼 데이터 (자동 생성 파일, 직접 고치지 마세요)')
    lines.append('   생성: tools/build_dex_forms.py')
    lines.append('   원본: pogoapi.net(pokemon_stats·pokemon_types·current_pokemon_moves,')
    lines.append('         2026-12 캐시) + data/pokedex.js(기본 종) + data/trade-forms.js(폼 이름)')
    lines.append('   HUB_DEX_FORMS : 도감에 더하는 폼 배열 — 기본 종 바로 뒤에 붙는다')
    lines.append('     id 폼 그림 번호(PokeAPI — official-artwork/{id}.png) / b 기본 종 도감번호')
    lines.append('     k 폼 종류 / fm 이름표 / n 화면 이름 / e 영문 이름')
    lines.append('     t 타입 / a·d·s 종족값 / sh 이로치(기본 종과 같음) / bd·ev 기본 종 값')
    lines.append('     f·c·ef·ec 기술 (HUB_DEX_MOVES 인덱스. 뒤에 붙는 HUB_DEX_MOVES_EXTRA 포함)')
    lines.append('   HUB_DEX_MOVES_EXTRA : 도감 기술 사전에 없는 폼 전용기 — HUB_DEX_MOVES 뒤에 이어진다')
    lines.append('   HUB_DEX_FORM_ART : 폼 그림 미러 (기본 CDN 이 막는 폼만)')
    lines.append('   HUB_DEX_FORM_DEFAULT : 기본 종 카드에 붙는 폼 이름표 (745 → 한낮)')
    lines.append('   HUB_DEX_FORM_EVO : 기본 종과 진화 조건이 다른 폼의 조건 (루가루암 황혼 등)')
    lines.append('   HUB_DEX_FORM_CHAIN : 폼이 갈리는 계열의 진화 단계 — 노드(기본 종 번호·폼 그림 번호)')
    lines.append('                        배열. 이 계열이 있으면 도감번호 계열 대신 이것을 그린다')
    lines.append('   HUB_DEX_FORM_NOTE : 진화로 얻을 수 없는 폼의 설명 (알로라 라이츄·히스이 블래범 등)')
    lines.append('   ========================================================= */')
    lines.append('')
    lines.append('window.HUB_DEX_MOVES_EXTRA = %s;' % js(extra_moves))
    lines.append('')
    if ART_HOST:
        lines.append('window.HUB_DEX_FORM_ART = %s;' % js({str(k): v for k, v in sorted(ART_HOST.items())}))
        lines.append('')
    lines.append('window.HUB_DEX_FORMS = [')
    lines.append(',\n'.join(js(e) for e in out))
    lines.append('];')
    lines.append('')
    if EVO_REQ_OVERRIDE:
        lines.append('window.HUB_DEX_FORM_EVO = %s;' % js({str(k): v for k, v in sorted(EVO_REQ_OVERRIDE.items())}))
        lines.append('')
    lines.append('window.HUB_DEX_FORM_DEFAULT = %s;' % js({str(k): v for k, v in sorted(DEFAULT_LABEL.items())}))
    lines.append('')
    if FORM_CHAIN:
        lines.append('window.HUB_DEX_FORM_CHAIN = %s;' % js({str(k): v for k, v in sorted(FORM_CHAIN.items())}))
        lines.append('')
    if FORM_NOTE:
        lines.append('window.HUB_DEX_FORM_NOTE = %s;' % js({str(k): v for k, v in sorted(FORM_NOTE.items())}))
    text = '\n'.join(lines) + '\n'
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(text)
    size = os.path.getsize(OUT)
    print('· %s — 폼 %d개 · %.1fKB' % (os.path.relpath(OUT, ROOT), len(out), size / 1024))
    for e in out[:4]:
        print('  ', e['n'], e['t'], e['a'], e['d'], e['s'])


if __name__ == '__main__':
    main()
