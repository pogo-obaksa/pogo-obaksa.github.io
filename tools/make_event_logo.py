#!/usr/bin/env python3
"""새해 2027 이벤트 공식 Pokémon GO 로고 자산 만들기.

왜 만드는가
  새해 2027 이벤트 카드·히어로에 쓰던 주인공 포켓몬(캐이시) 그림 대신
  공식 Pokémon GO 로고를 쓴다.
    - assets/events/new-years-2027-logo.png  투명 배경 정식 로고(원본)
        → events/new-years-2027.html 상세 페이지 로고 배너(.ev-logo)
        → js/event-share.js 카드 저장 PNG 의 주인공 자리
    - assets/events/hero/new-years-2027.png  320×320 딥네이비 둥근 타일
        → events/index.html 히어로 카드 48px 썸네일 (tools/build_event_pages.HERO_THUMBS 'logo')
        → index.html 홈 히어로 주인공 자리(hero-mon.is-logo, data/events.js heroLogo)
        → index.html 일정 카드 아이콘(ev.thumb) · 상단 고정 배너 아이콘

  로고 원본: Niantic 공식 Pokémon GO 웹스토어 사이트 자산
    https://assets.pgo.webstore.nianticlabs.com/pgo/site_assets/Logo-Outline.png
  (흰 테두리 포함 정식 로고, 512×327 RGBA — 딥네이비 배경에서 흰 테두리가 살아난다)

사용법
  python3 tools/make_event_logo.py            # 내려받아 다시 만든다
  python3 tools/make_event_logo.py --keep-src # 이미 받아 둔 tools/cache 로고로 다시 만든다
"""
import argparse
import os
import sys
import urllib.request

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_event_pages as B  # noqa: E402

ROOT = B.ROOT
SRC_URL = 'https://assets.pgo.webstore.nianticlabs.com/pgo/site_assets/Logo-Outline.png'
CACHE = os.path.join(ROOT, 'tools', 'cache', 'pgo-logo-outline.png')
OUT_LOGO = os.path.join(ROOT, 'assets', 'events', 'new-years-2027-logo.png')
OUT_TILE = os.path.join(ROOT, B.HERO_MON_DIR, 'new-years-2027.png')

TILE = 320          # 최종 타일 한 변(px) — 48px 썸네일 3x·84px 히어로 2x 에 충분
SS = 2              # 슈퍼샘플 배수(작은 아이콘에서 가장자리를 매끄럽게)
RADIUS = 0.29       # 둥근 모서리 비율 — 사이트 썸네일(.ev-hero-thumb 14/48 ≈ 29%)과 같은 결


def fetch():
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    req = urllib.request.Request(SRC_URL, headers={'User-Agent': 'Mozilla/5.0 (pogo-obaksa logo build)'})
    with urllib.request.urlopen(req, timeout=30) as r:
        raw = r.read()
    with open(CACHE, 'wb') as f:
        f.write(raw)
    return raw


def load_logo(keep_src=False):
    if not keep_src or not os.path.exists(CACHE):
        fetch()
    im = Image.open(CACHE).convert('RGBA')
    bbox = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    if bbox:
        im = im.crop(bbox)
    return im


def rounded_mask(size, radius, ss=1):
    m = Image.new('L', (size * ss, size * ss), 0)
    d = ImageDraw.Draw(m)
    r = int(radius * size * ss)
    d.rounded_rectangle([0, 0, size * ss - 1, size * ss - 1], radius=r, fill=255)
    return m.resize((size, size), Image.LANCZOS) if ss > 1 else m


def diagonal_gradient(size, c0, c1, ss=SS):
    """왼쪽 위 c0 → 오른쪽 아래 c1 대각선 그라데이션."""
    w = size * ss
    small = 64
    g = Image.new('RGB', (small, small))
    px = g.load()
    for y in range(small):
        for x in range(small):
            t = (x + y) / (2 * (small - 1))
            px[x, y] = tuple(round(c0[i] + (c1[i] - c0[i]) * t) for i in range(3))
    return g.resize((size, size), Image.BICUBIC)


def radial_glow(size, cx, cy, radius, color, alpha, ss=SS):
    w = size * ss
    layer = Image.new('L', (w, w), 0)
    d = ImageDraw.Draw(layer)
    steps = 40
    for i in range(steps, 0, -1):
        t = i / steps
        r = radius * t
        a = int(alpha * (1 - t) ** 1.6)
        d.ellipse([cx * ss - r, cy * ss - r, cx * ss + r, cy * ss + r], fill=a)
    layer = layer.filter(ImageFilter.GaussianBlur(radius * ss * 0.08))
    layer = layer.resize((size, size), Image.LANCZOS)
    col = Image.new('RGBA', (size, size), color + (0,))
    col.putalpha(layer)
    return col


def star(size, cx, cy, r, color, alpha=255):
    """가느다란 네 갈래 반짝임."""
    layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    w = r * 0.26
    pts = [(cx, cy - r), (cx + w, cy - w), (cx + r, cy), (cx + w, cy + w),
           (cx, cy + r), (cx - w, cy + w), (cx - r, cy), (cx - w, cy - w)]
    d.polygon(pts, fill=color + (alpha,))
    return layer


def build_tile(logo):
    S = TILE * SS
    # 1) 딥네이비 대각선 그라데이션 + 위쪽 은은한 하늘빛 글로우
    tile = diagonal_gradient(S, (23, 55, 110), (9, 24, 56)).convert('RGBA')
    tile = Image.alpha_composite(tile, radial_glow(S, S * 0.5, S * 0.42, S * 0.62, (56, 189, 248), 92))

    # 2) 로고 — 가로 84% 안에 맞춰 가운데. 뒤에 옅은 하늘빛 후광
    target_w = int(S * 0.84)
    k = target_w / logo.width
    lw, lh = target_w, round(logo.height * k)
    lg = logo.resize((lw, lh), Image.LANCZOS)

    # 후광은 로고 상자 밖으로도 번지게 넉넉한 캔버스에 얹고 흐린다(상자 경계가 보이지 않게)
    pad = int(S * 0.18)
    blur = S * 0.035
    hw, hh = lw + pad * 2, lh + pad * 2
    halo_a = Image.new('L', (hw, hh), 0)
    halo_a.paste(lg.getchannel('A'), (pad, pad))
    halo_a = halo_a.filter(ImageFilter.GaussianBlur(blur))
    halo_a = halo_a.point(lambda v: min(255, int(v * 0.80)))
    halo = Image.new('RGBA', (hw, hh), (125, 211, 252, 0))
    halo.putalpha(halo_a)
    ox, oy = (S - lw) // 2, (S - lh) // 2 - int(S * 0.01)
    tile.alpha_composite(halo, (ox - pad, oy - pad))
    tile.alpha_composite(lg, (ox, oy))

    # 3) 모서리 반짝임 두 점 — 새해 느낌만 살짝
    tile = Image.alpha_composite(tile, star(S, S * 0.145, S * 0.17, S * 0.052, (253, 230, 138), 235))
    tile = Image.alpha_composite(tile, star(S, S * 0.86, S * 0.80, S * 0.038, (226, 240, 255), 215))
    tile = Image.alpha_composite(tile, star(S, S * 0.82, S * 0.17, S * 0.024, (226, 240, 255), 180))

    # 4) 둥근 모서리 마스크 + 안쪽 테두리(하늘빛) 한 줄
    tile = tile.resize((TILE, TILE), Image.LANCZOS)
    mask = rounded_mask(TILE, RADIUS)
    out = Image.new('RGBA', (TILE, TILE), (0, 0, 0, 0))
    out.paste(tile, (0, 0), mask)

    ring = Image.new('RGBA', (TILE * SS, TILE * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(ring)
    inset = int(TILE * SS * 0.022)
    r = int(RADIUS * TILE * SS) - inset
    d.rounded_rectangle([inset, inset, TILE * SS - 1 - inset, TILE * SS - 1 - inset], radius=r,
                        outline=(147, 197, 253, 70), width=int(TILE * SS * 0.014))
    ring = ring.resize((TILE, TILE), Image.LANCZOS)
    out = Image.alpha_composite(out, Image.composite(ring, Image.new('RGBA', (TILE, TILE), (0, 0, 0, 0)), mask))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description='새해 2027 공식 Pokémon GO 로고 자산')
    ap.add_argument('--keep-src', action='store_true', help='받아 둔 원본(tools/cache)을 그대로 쓴다')
    args = ap.parse_args(argv)

    logo = load_logo(keep_src=args.keep_src)
    os.makedirs(os.path.dirname(OUT_LOGO), exist_ok=True)
    os.makedirs(os.path.dirname(OUT_TILE), exist_ok=True)

    logo.save(OUT_LOGO, 'PNG', optimize=True)
    tile = build_tile(logo)
    tile.save(OUT_TILE, 'PNG', optimize=True)
    print(f'로고 원본  {os.path.relpath(OUT_LOGO, ROOT)}  {logo.size[0]}×{logo.size[1]}  {os.path.getsize(OUT_LOGO) // 1024}KB')
    print(f'네이비 타일 {os.path.relpath(OUT_TILE, ROOT)}  {TILE}×{TILE}  {os.path.getsize(OUT_TILE) // 1024}KB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
