#!/usr/bin/env python3
"""이벤트 단톡방 요약 · 카드 저장 검사 — 로컬 서버를 띄워 PC·모바일에서 실제로 눌러 본다.

확인 항목
  - 허브(/) 일정 카드 → 상세 시트에 '단톡방 요약 복사' · '카드 저장 (PNG)' 두 단추가 보이는지
  - 복사 단추: 클립보드에 들어간 문구에 제목·기간·핵심 내용·팁·링크가 모두 있는지
  - 카드 저장: 내려받은 PNG 가 1080px 폭의 실제 PNG 인지(용량 0 이 아닌지)
  - /events/ 정적 페이지에서도 같은 두 단추가 같은 문구로 동작하는지
  - 콘솔 에러·페이지 에러 0건 · 가로 넘침 0건
  - 카드 PNG 와 화면 스크린샷을 저장 폴더에 남긴다

사용법
  python3 tools/check_event_share.py [저장 폴더]
"""

import functools
import http.server
import os
import pathlib
import socketserver
import struct
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8899
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent.parent / 'attachments' / '2026-12-12'
SAME_EVENT = 'dec-community-day'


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


def png_size(path):
    """PNG IHDR 에서 (width, height) 를 읽는다."""
    with open(path, 'rb') as f:
        head = f.read(33)
    if head[:8] != b'\x89PNG\r\n\x1a\n':
        return None
    return struct.unpack('>II', head[16:24])


def clipboard(page):
    return page.evaluate("() => navigator.clipboard.readText()")


def check_text(label, text, must):
    missing = [m for m in must if m not in text]
    print(f'  · 복사 문구 {len(text)}자 · 누락 {missing or "없음"}')
    print('  · ' + text.replace('\n', '\n  · '))
    if missing:
        problems.append(f'{label}: 복사 문구에 {missing} 없음')
    if '•' not in text or '🔗' not in text:
        problems.append(f'{label}: 이모지·불릿 줄맞춤 아님')


with sync_playwright() as p:
    browser = p.chromium.launch()
    for label, w, h, mobile in [('mobile', 390, 844, True), ('pc', 1280, 900, False)]:
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if mobile else 1,
                                  is_mobile=mobile, has_touch=mobile, accept_downloads=True)
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        page = ctx.new_page()
        errs = []
        page.on('console', lambda m: errs.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))

        # ── 허브: 일정 카드 → 상세 시트 ──
        page.goto(f'{BASE}/', wait_until='networkidle')
        page.wait_for_timeout(500)
        page.evaluate("(id) => { const b = document.querySelector('[data-open-event=\"' + id + '\"]'); b && b.click(); }", SAME_EVENT)
        page.wait_for_selector('#ev-sheet-backdrop:not([hidden])', timeout=8000)
        page.wait_for_timeout(300)

        buttons = page.evaluate("""() => {
          const box = document.querySelector('#ev-sheet-actions, .ev-sheet-actions');
          const c = document.querySelector('[data-event-share="copy"]');
          const k = document.querySelector('[data-event-share="card"]');
          const r = c ? c.getBoundingClientRect() : null;
          return {
            hasCopy: !!c, hasCard: !!k,
            copyLabel: c ? c.textContent.trim() : '',
            cardLabel: k ? k.textContent.trim() : '',
            inView: r ? (r.width > 0 && r.top >= 0 && r.bottom <= innerHeight + 1) : false,
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
          };
        }""")
        print(f'[{label}] 허브 시트 단추 {buttons}')
        if not (buttons['hasCopy'] and buttons['hasCard']):
            problems.append(f'{label}: 허브 시트에 단추 없음 {buttons}')
        if buttons['overflow'] > 1:
            problems.append(f'{label}: 허브 가로 넘침 {buttons["overflow"]}px')
        if not buttons['inView']:
            problems.append(f'{label}: 시트를 열면 두 단추가 바로 보이지 않음')

        # 복사
        page.click('[data-event-share="copy"]')
        page.wait_for_timeout(500)
        text = clipboard(page)
        check_text(label, text, ['📢', '🏷️', '🗓️', '📌', '💡', '🔗', 'pogo-obaksa.github.io'])
        toast = page.evaluate("() => { const t = document.querySelector('#toast'); return t ? t.textContent : ''; }")
        print(f'[{label}] 토스트: {toast}')
        if '복사' not in toast:
            problems.append(f'{label}: 복사 토스트 없음')

        # 카드 저장
        with page.expect_download(timeout=30000) as dl_info:
            page.click('[data-event-share="card"]')
        dl = dl_info.value
        path = OUT / f'{label}-hub-{dl.suggested_filename}'
        dl.save_as(str(path))
        size = png_size(path)
        print(f'[{label}] 내려받음 {dl.suggested_filename} · {os.path.getsize(path)}바이트 · {size}')
        if not size or size[0] != 1080:
            problems.append(f'{label}: 허브 카드 PNG 규격 이상 {size}')
        if os.path.getsize(path) < 5000:
            problems.append(f'{label}: 허브 카드 PNG 가 너무 작음')
        page.screenshot(path=str(OUT / f'{label}-hub-event-sheet.png'))

        # ── /events/ 정적 페이지 ──
        page.goto(f'{BASE}/events/dec-community-day.html', wait_until='networkidle')
        page.wait_for_timeout(400)
        stat = page.evaluate("""() => {
          const c = document.querySelector('[data-ev-share-copy]');
          const k = document.querySelector('[data-ev-share-card]');
          const data = document.querySelector('.ev-share-data');
          let ok = false;
          try { ok = !!JSON.parse(data.textContent).title; } catch (e) { ok = false; }
          return { hasCopy: !!c, hasCard: !!k, payload: ok,
                   overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        }""")
        print(f'[{label}] /events/ 단추 {stat}')
        if not (stat['hasCopy'] and stat['hasCard'] and stat['payload']):
            problems.append(f'{label}: /events/ 단추·payload 없음 {stat}')
        if stat['overflow'] > 1:
            problems.append(f'{label}: /events/ 가로 넘침 {stat["overflow"]}px')

        page.click('[data-ev-share-copy]')
        page.wait_for_timeout(500)
        text2 = clipboard(page)
        check_text(label + '/events/', text2, ['📢', '📌', '🔗', '/events/dec-community-day.html'])
        if text2 != text:
            problems.append(f'{label}: 허브와 /events/ 문구가 다름')

        with page.expect_download(timeout=30000) as dl2_info:
            page.click('[data-ev-share-card]')
        dl2 = dl2_info.value
        path2 = OUT / f'{label}-static-{dl2.suggested_filename}'
        dl2.save_as(str(path2))
        size2 = png_size(path2)
        print(f'[{label}] /events/ 내려받음 {dl2.suggested_filename} · {os.path.getsize(path2)}바이트 · {size2}')
        if not size2 or size2[0] != 1080:
            problems.append(f'{label}: /events/ 카드 PNG 규격 이상 {size2}')
        page.screenshot(path=str(OUT / f'{label}-static-share-block.png'))

        print(f'[{label}] errors: {errs or "none"}')
        if errs:
            problems.append(f'{label}: 콘솔/JS 에러 {errs[:3]}')
        ctx.close()
    browser.close()

print('PROBLEMS:', problems or 'none')
sys.exit(1 if problems else 0)
