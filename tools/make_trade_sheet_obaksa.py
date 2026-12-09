#!/usr/bin/env python3
"""교환표(전체 캔버스) 배경에 까는 오박사 워터마크 PNG를 만든다.

소스는 사이트가 이미 쓰는 오박사 일러스트(assets/og-obaksa.jpg) — 하늘색 배경을 떼고
'먹(線)만 남긴 흰색 알파 그림'으로 바꿔 assets/trade-sheet-obaksa.png 로 굽는다.
흰색 + 알파로 구워 두면 브라우저(trade.js)가 색만 입혀 밝은 테마·어두운 테마 어디에나 쓴다.

  python3 tools/make_trade_sheet_obaksa.py

- 배경(하늘)은 테두리에서 번지는 flood fill 로 지운다(검은 외곽선이 벽 역할).
- 알파 = 어두운 정도. 흰 옷·얼굴의 옅은 회색은 거의 투명해지고, 눈·머리카락·외곽선만 남는다.
- 결과는 여백을 잘라 낸 뒤 폭 640px 로 줄여 저장한다(캔버스에서 크게 늘려 쓴다).
"""

import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'og-obaksa.jpg')
OUT = os.path.join(ROOT, 'assets', 'trade-sheet-obaksa.png')
PREVIEW_DIR = '/workspace/downloads'


def background_mask(rgb):
    """하늘색 배경 마스크 — 테두리에서 번지게 해서 옷 안쪽 흰색은 건드리지 않는다."""
    h, w = rgb.shape[:2]
    blueish = ((rgb[:, :, 2].astype(np.int16) - rgb[:, :, 0].astype(np.int16)) > 45) & \
              (rgb[:, :, 2] > 150)
    cand = (blueish.astype(np.uint8)) * 255
    # 테두리에서 시작하는 연결 성분만 배경으로
    flood = cand.copy()
    pad = cv2.copyMakeBorder(flood, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=0)
    mask = np.zeros((h + 4, w + 4), np.uint8)
    for seed in [(0, 0), (w, 0), (0, h), (w, h)]:
        if pad[seed[1], seed[0]]:
            cv2.floodFill(pad, mask, seed, 255)
    # floodFill 로 255 로 채워진 픽셀 = 배경
    filled = pad[1:h + 1, 1:w + 1]
    bg = (filled == 255) & blueish
    return bg.astype(np.uint8)


def main():
    rgb = np.array(Image.open(SRC).convert('RGB'))
    h, w = rgb.shape[:2]

    bg = background_mask(rgb)

    # 배경 경계를 1px 부드럽게 (계단 방지)
    hard = (1 - bg).astype(np.float32)
    soft = cv2.GaussianBlur(hard, (3, 3), 0)

    # 먹의 진하기 = 1 - 밝기 (검은 선 1.0, 흰 옷 0.0)
    lum = (0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]) / 255.0
    dark = np.clip(1.0 - lum, 0.0, 1.0)
    # 넓은 면(셔츠·머리카락)은 깎고 선(외곽선·눈·눈썹)만 남긴다 — 판 위에 회색 덩어리가 지지 않게
    flat = cv2.GaussianBlur(dark, (0, 0), 9)
    ink = np.clip(dark - flat * 0.96 - 0.01, 0.0, 1.0)
    top = float(np.percentile(ink[bg == 0], 99.4)) or 1.0
    ink = np.clip(ink / top, 0.0, 1.0) ** 0.85
    alpha = np.clip(ink * soft, 0.0, 1.0)

    out = np.zeros((h, w, 4), np.uint8)
    out[:, :, 0:3] = 255                                # 흰색 — 브라우저가 색을 입힌다
    out[:, :, 3] = (alpha * 255).round().astype(np.uint8)

    # 내용이 있는 부분만 잘라 낸다
    ys, xs = np.where(out[:, :, 3] > 8)
    if len(xs) == 0:
        raise SystemExit('워터마크로 남길 내용이 없습니다')
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = out[y0:y1, x0:x1]

    im = Image.fromarray(crop, 'RGBA')
    target_w = 640
    target_h = round(im.height * target_w / im.width)
    im = im.resize((target_w, target_h), Image.LANCZOS)
    im.save(OUT, optimize=True)
    print('wrote', OUT, os.path.getsize(OUT), 'bytes', im.size)

    # 눈으로 확인할 미리보기 — 밝은 판·어두운 판 위에 8.5%로 얹어 본다
    for name, bgcol, tint in (('light', (245, 243, 254), (70, 62, 160)),
                              ('dark', (22, 28, 62), (200, 210, 255))):
        plate = Image.new('RGB', (im.width * 2, im.height * 2), bgcol)
        ink_layer = Image.new('RGBA', im.size, tint + (0,))
        ink_layer.putalpha(im.getchannel('A').point(lambda a: int(a * 0.085)))
        plate.paste(ink_layer.resize((im.width, im.height)), (im.width // 2, im.height // 2), ink_layer.resize((im.width, im.height)))
        path = os.path.join(PREVIEW_DIR, 'obaksa-watermark-%s.png' % name)
        plate.save(path)
        print('wrote', path)


if __name__ == '__main__':
    main()
