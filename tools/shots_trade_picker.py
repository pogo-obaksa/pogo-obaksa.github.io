#!/usr/bin/env python3
"""카드 배경 고르기 판(모달) 화면 확인용 스크린샷 — 데스크톱 1280 · 모바일 390.

사용:  python3 -m http.server 8123 &   (프로젝트 폴더)
       python3 tools/shots_trade_picker.py http://127.0.0.1:8123
"""
import os
import sys

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8123'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/downloads'


def seed(page):
    page.goto(f'{BASE}/trade.html', wait_until='networkidle')
    page.evaluate("""() => {
        localStorage.setItem('pgoTradeList.v1', JSON.stringify({v:1, title:'교환 목록', comment:'', dir:'want', items:[
            {dex:6, base:6, name:'리자몽', form:'', dir:'want', shiny:true, theme:'gofest26', mark:'', ball:'master', gender:'', memo:''},
            {dex:25, base:25, name:'피카츄 (고글 2026)', form:'costume', icon:'cGOFEST_2026_GOGGLES', dir:'want', shiny:false, theme:'seoul', mark:'', ball:'', gender:'', memo:''},
            {dex:7, base:7, name:'꼬부기 (선글라스)', form:'costume', icon:'cSUMMER_2018', dir:'offer', shiny:false, theme:'', mark:'', ball:'', gender:'', memo:''}
        ]}));
    }""")
    page.reload(wait_until='networkidle')
    page.wait_for_timeout(2500)


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()

        # ── 데스크톱 ──
        page = b.new_page(viewport={'width': 1280, 'height': 1000})
        seed(page)
        page.locator('#tl-group-want').scroll_into_view_if_needed()
        page.wait_for_timeout(1200)
        page.locator('#tl-group-want').screenshot(path=os.path.join(OUT, 'trade-picker-rows-desktop.png'))
        page.evaluate("() => document.querySelector('#tl-want-rows .tl-row [data-act=\"theme\"]').click()")
        page.wait_for_timeout(2500)
        page.screenshot(path=os.path.join(OUT, 'trade-picker-desktop.png'))
        print('데스크톱 가로 넘침:', page.evaluate(
            "() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"))
        page.evaluate("() => { const el=document.querySelector('#tl-picker-q'); el.value='서울'; el.dispatchEvent(new Event('input',{bubbles:true})); }")
        page.wait_for_timeout(2000)
        page.screenshot(path=os.path.join(OUT, 'trade-picker-desktop-seoul.png'))
        page.close()

        # ── 모바일 390 ──
        page = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        seed(page)
        page.locator('#tl-group-want').scroll_into_view_if_needed()
        page.wait_for_timeout(1200)
        page.locator('#tl-group-want').screenshot(path=os.path.join(OUT, 'trade-picker-rows-390.png'))
        print('390 페이지 가로 넘침:', page.evaluate(
            "() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"))
        page.evaluate("() => document.querySelector('#tl-want-rows .tl-row [data-act=\"theme\"]').click()")
        page.wait_for_timeout(2500)
        page.screenshot(path=os.path.join(OUT, 'trade-picker-390.png'))
        print('390 판 가로 넘침:', page.evaluate(
            "() => { const g=document.querySelector('#tl-picker-grid'); return g.scrollWidth > g.clientWidth + 1; }"))
        print('390 판 위치:', page.evaluate(
            "() => { const r=document.querySelector('#tl-picker').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }"))
        page.evaluate("() => { const el=document.querySelector('#tl-picker-q'); el.value='고페스트'; el.dispatchEvent(new Event('input',{bubbles:true})); }")
        page.wait_for_timeout(2200)
        page.screenshot(path=os.path.join(OUT, 'trade-picker-390-search.png'))
        page.close()
        b.close()


if __name__ == '__main__':
    main()
