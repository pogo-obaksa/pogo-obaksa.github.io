#!/usr/bin/env python3
"""data/trade-themes.js 를 만든다 — 교환 목록 카드에 까는 스페셜·로케이션 배경 목록.

포켓몬고에는 잡은 장소·이벤트가 찍힌 '로케이션 카드' 배경이 있고, 게임 안에서
포켓몬 카드 뒤에 깔린다. 교환 목록도 그 배경을 그대로 쓰면 어느 이벤트에서 만난
개체인지 한눈에 보인다. 그림은 PokeMiners/pogo_assets 의 LocationCards 폴더에서
그대로 받아 쓴다(공개 저장소 · CORS 열려 있음).

각 배경에서 같이 재는 것
  ch   : 그림이 실제로 있는 높이 비율. 카드 아래쪽은 게임에서 잘려 나가는 단색
         여백이라(그림 512×512 중 아래가 비어 있음) 그만큼 잘라 낸다.
  dark : 어두운 배경인지 — 포켓몬 뒤에 옅은 빛무리를 깔지 정한다.
  tint : 그림을 못 받았을 때 대신 까는 색.

사용:  python3 tools/build_trade_themes.py            (캐시된 그림으로 다시 생성)
       python3 tools/build_trade_themes.py --refresh  (그림을 새로 받고 생성)
       python3 tools/build_trade_themes.py --check    (지금 파일이 규칙에 맞는지 검사)
"""

import json
import os
import sys
import time
import urllib.request

BASE = ('https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/'
        'Images/LocationCards/')
CACHE_DIR = os.path.join('tools', 'cache', 'themes')
THUMB_DIR = os.path.join('assets', 'trade-bg')
THUMB_W = 256          # 배경 고르기 판 썸네일 가로 크기(px)
OUT = 'data/trade-themes.js'

# (화면 id, 화면 이름, 묶음, 파일 이름)
# 화면 id 는 예전 저장값(localStorage)과 이어지도록 기존 것을 그대로 쓴다.
THEMES = [
    ('wormhole', '울트라홀', '고페스트 · GO투어', 'sb_GoFest2024_wormhole.png'),
    ('wormhole_moon', '울트라홀 · 달', '고페스트 · GO투어', 'sb_GoFest2024_wormhole_moon.png'),
    ('wormhole_sun', '울트라홀 · 해', '고페스트 · GO투어', 'sb_GoFest2024_wormhole_sun.png'),
    ('radiance', '고페스트 2024 · 빛', '고페스트 · GO투어', 'sb_GoFest2024_radiance.png'),
    ('umbra', '고페스트 2024 · 어둠', '고페스트 · GO투어', 'sb_GoFest2024_umbra.png'),
    ('go_fest25', '고페스트 2025', '고페스트 · GO투어', 'sb_GoFest2025.png'),
    ('dmax', '다이맥스 · 에터나투스', '고페스트 · GO투어', 'sb_GoFest2025_Eternatus.png'),
    ('gofest26', '고페스트 2026', '고페스트 · GO투어', 'sb_GoFest2026_global.png'),
    ('gofest26_mewtwo', '고페스트 2026 · 뮤츠', '고페스트 · GO투어', 'sb_GoFest2026_mewtwo.png'),
    ('wild', '와일드에어리어', '고페스트 · GO투어', 'sb_GOWA2025_Global.png'),
    ('wild_fukuoka', '와일드에어리어 후쿠오카', '고페스트 · GO투어', 'sb_GOWA_fukuoka.png'),
    ('black', '블랙 (GO투어 2025)', '고페스트 · GO투어', 'sb_GoTour2025_black.png'),
    ('white', '화이트 (GO투어 2025)', '고페스트 · GO투어', 'sb_GoTour2025_white.png'),
    ('black_white', '블랙·화이트 (GO투어 2025)', '고페스트 · GO투어', 'sb_GoTour2025_black_white.png'),
    ('enigma', '이니그마 (GO투어 2025)', '고페스트 · GO투어', 'sb_GoTour2025_enigma.png'),
    ('gold', '골드 (GO투어 2026)', '고페스트 · GO투어', 'sb_GoTour2026_gold.png'),
    ('silver', '실버 (GO투어 2026)', '고페스트 · GO투어', 'sb_GoTour2026_silver.png'),
    ('ruby', '루비 (GO투어 2026)', '고페스트 · GO투어', 'sb_GoTour2026_ruby.png'),
    ('sapphire', '사파이어 (GO투어 2026)', '고페스트 · GO투어', 'sb_GoTour2026_sapphire.png'),
    ('diamond', '다이아 (GO투어 2026)', '고페스트 · GO투어', 'sb_GoTour2026_diamond.png'),
    ('pearl', '펄 (GO투어 2026)', '고페스트 · GO투어', 'sb_GoTour2026_pearl.png'),
    ('mega', '메가 (GO투어 2026)', '고페스트 · GO투어', 'sb_GoTour2026_mega.png'),
    ('tour26_x', 'X (GO투어 2026)', '고페스트 · GO투어', 'sb_GoTour2026_x.png'),
    ('tour26_y', 'Y (GO투어 2026)', '고페스트 · GO투어', 'sb_GoTour2026_y.png'),
    ('midautumn', '한가위', '고페스트 · GO투어', 'sb_MidAutumn.png'),
    ('colors', '축제의 색', '고페스트 · GO투어', 'sb_FestivalofColors_2026.png'),
    ('anniv9', '9주년', '고페스트 · GO투어', 'sb_9thAnniversary.png'),
    ('cd2024', '12월 커뮤니티데이 (2024)', '고페스트 · GO투어', 'sb_2024_decemberCdRecap.png'),
    ('community26', '커뮤니티데이 2026', '고페스트 · GO투어', 'sb_Community_2026.png'),
    ('concierge25', '컨시어지 2025', '고페스트 · GO투어', 'sb_Concierge2025.png'),
    ('diademuertos', '망자의 날 2026', '고페스트 · GO투어', 'sb_DiaDeMuertos_2026.png'),
    ('season20', '시즌 20 (변신)', '고페스트 · GO투어', 'sb_Season20_TalesOfTransformation.png'),
    ('season19', '시즌 19', '고페스트 · GO투어', 'sb_Season19_DelightfulDays.png'),
    ('season18', '시즌 18', '고페스트 · GO투어', 'sb_Season18_MightAndMastery.png'),
    ('season17', '시즌 17 (결투의 운명)', '고페스트 · GO투어', 'sb_Season17_DuelDestiny.png'),
    ('season24', '시즌 24 (2026)', '고페스트 · GO투어', 'sb_s24_sep_2026.png'),
    ('patternwild', '패턴 와일드', '고페스트 · GO투어', 'sb_PatternWild.png'),
    ('observatory', '천문대 전시 투어', '고페스트 · GO투어', 'sb_ObservatoryExhibitionTour.png'),
    ('arraia', '아라이아 2026', '고페스트 · GO투어', 'sb_arraia_2026.png'),
    ('lego26', '레고 2026', '고페스트 · GO투어', 'sb_lego_2026.png'),
    ('team_red', '팀 발러 (리더)', '고페스트 · GO투어', 'sb_TeamLeader_red.png'),
    ('team_blue', '팀 블루 (리더)', '고페스트 · GO투어', 'sb_TeamLeader_blue.png'),
    ('team_yellow', '팀 스파크 (리더)', '고페스트 · GO투어', 'sb_TeamLeader_yellow.png'),
    ('world_blue', '월드 스페셜', '고페스트 · GO투어', 'sb_WorldSpecial_Blue.png'),

    ('seoul', '서울 (시티사파리 2023)', '로케이션', 'lc_CitySafari2023_seoul_2023.png'),
    ('incheon', '인천 (시티사파리 2024)', '로케이션', 'lc_CitySafari2024_incheon.png'),
    ('busan', '부산 (불꽃축제 2025)', '로케이션', 'lc_busanFireworksFestival_2025.png'),
    ('yeouido', '여의도 벚꽃 (2025)', '로케이션', 'lc_CherryBlossomFest2025_yeouido.png'),
    ('pyeongchang', '평창 겨울축제 (2025)', '로케이션', 'lc_2025_kr_pyeongchangWinterFestival.png'),
    ('fcseoul', 'FC 서울 (2026)', '로케이션', 'lc_fc2026_seoul.png'),
    ('jeju', '제주 (스탬프랠리 2025)', '로케이션', 'lc_stampRally2025_Jeju.png'),
    ('jangheung', '장흥 물축제 (2025)', '로케이션', 'lc_Jangheung_Water_Festival_2025.png'),
    ('osaka', '오사카 (고페스트 2025)', '로케이션', 'lc_GoFest2025_osaka.png'),
    ('paris', '파리 (고페스트 2025)', '로케이션', 'lc_GoFest2025_paris.png'),
    ('gofest23_london', '런던 (고페스트 2023)', '로케이션', 'lc_GoFest2023_london.png'),
    ('gofest23_newyork', '뉴욕 (고페스트 2023)', '로케이션', 'lc_GoFest2023_newyork.png'),
    ('gofest24_madrid', '마드리드 (고페스트 2024)', '로케이션', 'lc_GoFest2024_madrid.png'),
    ('gofest24_newyork', '뉴욕 (고페스트 2024)', '로케이션', 'lc_GoFest2024_newyork.png'),
    ('gofest24_sendai', '센다이 (고페스트 2024)', '로케이션', 'lc_GoFest2024_sendai.png'),
    ('gofest25_jersey', '저지시티 (고페스트 2025)', '로케이션', 'lc_GoFest2025_jerseycity.png'),
    ('gofest26_tokyo', '도쿄 (고페스트 2026)', '로케이션', 'lc_GoFest2026_tokyo.png'),
    ('gofest26_chicago', '시카고 (고페스트 2026)', '로케이션', 'lc_GoFest2026_chicago.png'),
    ('gofest26_copenhagen', '코펜하겐 (고페스트 2026)', '로케이션', 'lc_GoFest2026_copenhagen.png'),
    ('tour23', 'GO투어 2023', '로케이션', 'lc_GoTour2023.png'),
    ('tour24_la', 'LA (GO투어 2024)', '로케이션', 'lc_GoTour2024_losAngeles.png'),
    ('tour25_taipei', '타이베이 (GO투어 2025)', '로케이션', 'lc_GoTour2025_newTaipeiCity.png'),
    ('tour26_tainan', '타이난 (GO투어 2026)', '로케이션', 'lc_GoTour2026_tainan.png'),
    ('safari_hongkong', '홍콩 (시티사파리 2024)', '로케이션', 'lc_CitySafari2024_hongkong.png'),
    ('safari_singapore', '싱가포르 (시티사파리 2024)', '로케이션', 'lc_CitySafari2024_singapore.png'),
    ('safari_tainan', '타이난 (시티사파리 2024)', '로케이션', 'lc_CitySafari2024_tainan.png'),
    ('safari_bangkok', '방콕 (시티사파리 2025)', '로케이션', 'lc_CitySafari2025_bangkok.png'),
    ('safari_sydney', '시드니 (시티사파리 2025)', '로케이션', 'lc_CitySafari2025_sydney.png'),

    ('wcs24', '호놀룰루 (WCS 2024)', '월드챔피언십', 'lc_Wcs2024_honolulu.png'),
    ('wcs25', '애너하임 (WCS 2025)', '월드챔피언십', 'lc_Wcs2025_anaheim.png'),
    ('wcs26', '샌프란시스코 (WCS 2026)', '월드챔피언십', 'lc_Wcs2026_sanFrancisco.png'),
]

HEADER = """/* =========================================================
   오박사의 포켓몬고 허브 — 교환 목록 카드 배경 데이터 (자동 생성 파일, 직접 고치지 마세요)
   생성: tools/build_trade_themes.py
   원본: PokeMiners/pogo_assets 의 Images/LocationCards (인게임 스페셜·로케이션 배경)
   HUB_TRADE_THEMES : 카드 뒤에 깔 배경 배열
     id 저장값 id / label 화면 이름 / g 묶음 / file 인게임 파일 이름
     ch 그림이 있는 높이 비율(아래 단색 여백은 잘라 낸다) / dark 어두운 배경 / tint 대체 색
     t 배경 고르기 판에 쓰는 작은 썸네일(assets/trade-bg/{id}.webp)
   ========================================================= */
"""


def fetch(file, force=False):
    os.makedirs(CACHE_DIR, exist_ok=True)
    path = os.path.join(CACHE_DIR, file)
    if os.path.exists(path) and not force:
        return path
    req = urllib.request.Request(BASE + file, headers={'User-Agent': 'pogo-obaksa-build/1.0'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as res:
                data = res.read()
            if len(data) < 5000:
                raise ValueError('too small')
            with open(path, 'wb') as fh:
                fh.write(data)
            return path
        except Exception:
            if attempt == 2:
                raise
            time.sleep(1.5 * (attempt + 1))


def make_thumb(path, tid, ch):
    """배경 고르기 판에 쓸 작은 그림 — assets/trade-bg/{id}.webp.

    원본은 몇 백 KB씩 되는 PNG 라 76장을 한 번에 받으면 느리다. 게임에서 잘려 나가는
    아래 여백(ch)을 덜어 내고 256px 로 줄여 두면 판이 자기 사이트에서 바로 뜬다.
    """
    from PIL import Image
    os.makedirs(THUMB_DIR, exist_ok=True)
    out = os.path.join(THUMB_DIR, tid + '.webp')
    im = Image.open(path).convert('RGB')
    w, h = im.size
    keep = max(1, int(round(h * ch)))
    im = im.crop((0, 0, w, keep))
    if w > THUMB_W:
        im = im.resize((THUMB_W, max(1, int(round(keep * THUMB_W / w)))), Image.LANCZOS)
    im.save(out, 'WEBP', quality=76, method=4)
    return out


def measure(path):
    """ch(그림이 있는 높이 비율)·dark·tint 를 잰다."""
    from PIL import Image
    import numpy as np
    im = Image.open(path).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]
    rows = a.reshape(h, w * 3)
    std = rows.std(axis=1)
    flat = std < 2.5
    i = h - 1
    while i >= 0 and flat[i]:
        i -= 1
    keep = max(1, i + 1)
    ch = round(keep / h, 3)
    if ch < 0.55:                      # 너무 많이 잘라 내면 그림이 뭉개진다 — 하한
        ch = 0.55
    top = a[:keep]
    lum = float((top * (0.2126, 0.7152, 0.0722)).sum(axis=2).mean())
    mean = top.reshape(-1, 3).mean(axis=0)
    tint = '#%02X%02X%02X' % tuple(int(max(0, min(255, c))) for c in mean)
    return ch, lum, tint


def build(refresh=False):
    rows = []
    for tid, label, group, file in THEMES:
        src = fetch(file, force=refresh)
        ch, lum, tint = measure(src)
        make_thumb(src, tid, ch)
        rows.append({
            'id': tid, 'label': label, 'g': group, 'file': file,
            'ch': ch, 'dark': 1 if lum < 128 else 0, 'tint': tint,
            't': THUMB_DIR.replace(os.sep, '/') + '/' + tid + '.webp',
        })
    lines = []
    for r in rows:
        lines.append('{"id":"%s","label":"%s","g":"%s","file":"%s","ch":%s%s,"tint":"%s","t":"%s"}' % (
            r['id'], r['label'], r['g'], r['file'], r['ch'],
            ',"dark":1' if r['dark'] else '', r['tint'], r['t']))
    text = (HEADER + '\nwindow.HUB_TRADE_THEMES = [\n{"id":"","label":"배경 없음"},\n' +
            ',\n'.join(lines) + '\n];\n')
    return text, rows


def check():
    with open(OUT, encoding='utf-8') as fh:
        text = fh.read()
    start = text.index('window.HUB_TRADE_THEMES = ') + len('window.HUB_TRADE_THEMES = ')
    rows = json.loads(text[start:text.rindex(']') + 1])
    print('배경 %d종 (묶음 %d개)' % (len(rows), len({r.get('g') for r in rows})))
    ids = [r['id'] for r in rows]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    if dupes:
        raise SystemExit('id 가 겹칩니다: %s' % dupes)
    for r in rows:
        if not r.get('id'):
            continue
        if not (0.5 <= r['ch'] <= 1):
            raise SystemExit('ch 값이 이상합니다: %s' % r)
        if not r['tint'].startswith('#'):
            raise SystemExit('tint 값이 이상합니다: %s' % r)
        thumb = r.get('t') or ''
        if not thumb or not os.path.exists(thumb):
            raise SystemExit('썸네일이 없습니다: %s — build_trade_themes.py 를 다시 돌려 주세요' % r['id'])
    print('id 겹침 없음 · ch·tint 값 정상 · 썸네일 75장 있음')


def main():
    if '--check' in sys.argv:
        check()
        return
    text, rows = build(refresh='--refresh' in sys.argv)
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(text)
    print('%s — 배경 %d종 · 썸네일 %s' % (OUT, len(rows), THUMB_DIR))
    for r in rows[:3]:
        print('  %s ch=%s dark=%d %s' % (r['label'], r['ch'], r['dark'], r['tint']))


if __name__ == '__main__':
    main()
