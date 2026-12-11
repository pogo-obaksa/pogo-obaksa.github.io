#!/usr/bin/env python3
"""이벤트 히어로 카드 썸네일 내려받기 — assets/events/hero/<이벤트id>.png

왜 만드는가
  events/index.html 히어로 카드의 큰 이모지(🌠·🎉)를 이벤트 주인공 포켓몬 그림으로 바꾼다.
  외부 CDN 을 매번 부르면 국내 네트워크에서 막히거나 깨질 수 있으니,
  PokeAPI 공식 일러스트를 한 번 받아 160×160 투명 PNG 로 저장소에 넣고 그 파일만 쓴다.

  - build_event_pages.HERO_THUMBS 의 ('mon', 도감번호) 항목만 받는다.
  - ('banner', 경로) 항목은 이미 저장소에 있는 공식 배너를 그대로 쓰므로 손대지 않는다.
  - 그림은 알파 영역만 잘라 148px 안에 맞춘 뒤 160×160 가운데에 놓는다(카드마다 크기가 고르게).

사용법
  python3 tools/fetch_event_hero_mons.py            # 없는 파일만 받는다
  python3 tools/fetch_event_hero_mons.py --force    # 전부 다시 받는다
"""
import argparse
import os
import sys
import time
import urllib.request

from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_event_pages as B  # noqa: E402

ROOT = B.ROOT
OUT_DIR = os.path.join(ROOT, B.HERO_MON_DIR)
SIZE = 160
PAD = 6          # 160 중 테두리 여백 — 둥근 카드 안에서 그림이 잘리지 않게
SOURCES = [
    'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/{dex}.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{dex}.png',
]


def fetch(dex):
    last = None
    for url in SOURCES:
        for attempt in range(3):
            try:
                req = urllib.request.Request(url.format(dex=dex),
                                             headers={'User-Agent': 'pogo-obaksa-build/1.0'})
                with urllib.request.urlopen(req, timeout=30) as r:
                    return r.read()
            except Exception as e:            # noqa: BLE001 — 다음 주소로 넘어간다
                last = e
                time.sleep(1 + attempt)
    raise SystemExit(f'#{dex} 일러스트를 받지 못했습니다: {last}')


def shrink(raw, path):
    """알파 영역을 잘라 가운데 정렬한 160×160 PNG 로 저장한다."""
    tmp = path + '.src'
    with open(tmp, 'wb') as f:
        f.write(raw)
    im = Image.open(tmp).convert('RGBA')
    box = im.getchannel('A').getbbox()
    if box:
        im = im.crop(box)
    inner = SIZE - PAD * 2
    w, h = im.size
    scale = min(inner / w, inner / h)
    im = im.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    canvas.paste(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2), im)
    canvas.save(path, 'PNG', optimize=True)
    os.remove(tmp)


def main(argv=None):
    ap = argparse.ArgumentParser(description='이벤트 히어로 카드 포켓몬 썸네일')
    ap.add_argument('--force', action='store_true', help='이미 있어도 다시 받는다')
    args = ap.parse_args(argv)

    os.makedirs(OUT_DIR, exist_ok=True)
    made, kept = [], []
    for pid, spec in B.HERO_THUMBS.items():
        if spec[0] != 'mon':
            continue
        dex = spec[1]
        path = os.path.join(OUT_DIR, f'{pid}.png')
        if os.path.exists(path) and not args.force:
            kept.append(pid)
            continue
        shrink(fetch(dex), path)
        made.append(pid)
        print(f'  {pid}.png  ← #{dex}  ({os.path.getsize(path) // 1024}KB)')
    print(f'받음 {len(made)}개 · 그대로 {len(kept)}개 · 저장 위치 {B.HERO_MON_DIR}/')
    return 0


if __name__ == '__main__':
    sys.exit(main())
