#!/usr/bin/env python3
"""이벤트 허브(/events/) 첫 화면 검사 — 로컬 서버로 띄워 PC 1280 · 모바일 390 에서 확인한다.

확인 항목
  - 콘솔 에러·페이지 에러 0건
  - 가로 넘침 0건(documentElement.scrollWidth <= clientWidth + 1)
  - 첫 화면(스크롤 없이) 안에 히어로 카드와 상세 단추가 보이는지
  - 내부 링크 응답 200
  - 스크린샷 저장

사용법
  python3 tools/check_events_hub.py [저장 폴더]
"""

import functools
import http.server
import os
import pathlib
import socketserver
import sys
import threading
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8898
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / 'attachments' / '2026-12-11'


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Handler, directory=str(ROOT))
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(('127.0.0.1', PORT), handler) as httpd:
        httpd.serve_forever()


threading.Thread(target=serve, daemon=True).start()

from playwright.sync_api import sync_playwright  # noqa: E402

BASE = f'http://127.0.0.1:{PORT}'
OUT.mkdir(parents=True, exist_ok=True)
problems = []


def check_internal_links(page_url, html):
    import re
    hrefs = re.findall(r'href="([^"]+)"', html)
    bad = []
    seen = set()
    for href in hrefs:
        if href.startswith(('http', 'mailto:', 'data:', '#', 'javascript:')):
            continue
        path = href.split('#')[0].split('?')[0]
        if not path or path in seen:
            continue
        seen.add(path)
        url = urllib.parse.urljoin(page_url, path)
        try:
            req = urllib.request.Request(url, method='HEAD')
            with urllib.request.urlopen(req, timeout=8) as r:
                if r.status >= 400:
                    bad.append((href, r.status))
        except Exception as exc:  # noqa: BLE001
            bad.append((href, str(exc)))
    return bad, len(seen)


with sync_playwright() as p:
    browser = p.chromium.launch()
    for label, w, h, scale in [('pc', 1280, 900, 1), ('mobile', 390, 844, 2)]:
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale,
                                  is_mobile=(label == 'mobile'), has_touch=(label == 'mobile'))
        page = ctx.new_page()
        errs = []
        page.on('console', lambda m: errs.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        page.goto(f'{BASE}/events/', wait_until='networkidle')
        page.wait_for_timeout(600)

        info = page.evaluate("""() => {
          const doc = document.documentElement;
          const cards = [...document.querySelectorAll('.ev-hero-card')].filter(c => !c.hidden);
          const first = cards[0] ? cards[0].getBoundingClientRect() : null;
          const btn = cards[0] ? cards[0].querySelector('.ev-hero-cta').getBoundingClientRect() : null;
          const pills = cards.map(c => c.querySelector('.ev-hero-pill').textContent);
          const wide = [...document.querySelectorAll('body *')]
            .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > doc.clientWidth + 1; })
            .map(el => el.tagName + '.' + (el.className || '').toString().slice(0, 40)).slice(0, 6);
          return {
            overflow: doc.scrollWidth - doc.clientWidth,
            visibleCards: cards.length,
            firstCardBottom: first ? Math.round(first.bottom) : null,
            firstCtaBottom: btn ? Math.round(btn.bottom) : null,
            viewportH: innerHeight,
            pills: pills,
            wide: wide,
            heroDate: document.querySelector('.ev-hero-date')?.textContent,
            tablesBelow: document.querySelector('#ev-live-table') !== null,
          };
        }""")
        print(f'[{label}] {info}')
        print(f'[{label}] errors: {errs or "none"}')
        if info['overflow'] > 1:
            problems.append(f'{label}: 가로 넘침 {info["overflow"]}px {info["wide"]}')
        if errs:
            problems.append(f'{label}: 콘솔/JS 에러')
        if info['visibleCards'] != 3:
            problems.append(f'{label}: 히어로 카드 {info["visibleCards"]}장')
        if info['firstCtaBottom'] is None or info['firstCtaBottom'] > info['viewportH']:
            problems.append(f'{label}: 첫 화면에 상세 단추 안 보임')

        page.screenshot(path=str(OUT / f'events-hub-{label}-first-screen.png'))
        page.screenshot(path=str(OUT / f'events-hub-{label}-full.png'), full_page=True)

        bad, n = check_internal_links(f'{BASE}/events/', page.content())
        print(f'[{label}] 내부 링크 {n}개 · 깨짐 {len(bad)}건 {bad[:5]}')
        if bad:
            problems.append(f'{label}: 깨진 내부 링크 {bad[:3]}')
        ctx.close()
    browser.close()

print('PROBLEMS:', problems or 'none')
sys.exit(1 if problems else 0)
