#!/usr/bin/env python3
"""교환 목록(trade.html) 회귀 점검 — 로컬 서버나 라이브 주소에서 실제 화면을 열어 본다.

확인하는 것
  1) 페이지가 콘솔 오류 없이 뜨는지 (데이터 파일 3종 로드 포함)
  2) 검색: '고글' → 파이리, '메가' → 리자몽 메가 X, '언노운' → 안농, '비비용' → 무늬, '의상' 칩
  3) 목록에 넣고 이로치·암컷·볼·배경·배지를 바꿨을 때 캔버스가 오염(CORS)되지 않는지
  4) '저장 (PNG)' 로 실제 PNG 파일이 떨어지는지 (크기까지)

사용:  python3 -m http.server 8123 &        (프로젝트 폴더에서)
       python3 tools/check_trade.py http://127.0.0.1:8123
       python3 tools/check_trade.py https://pogo-obaksa.github.io --shots
"""

import os
import sys

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8123'
SHOTS = '--shots' in sys.argv
OUT = '/workspace/downloads'

CASES = [
    # (검색어, 결과에 반드시 있어야 하는 이름)
    ('고글', '파이리 (고글 2026)'),
    ('파이리', '파이리 (할로윈 2019)'),
    ('꼬부기', '꼬부기 (여름 2018 · 선글라스)'),
    ('메가', '리자몽 (메가 X)'),
    ('언노운', '안농 (A)'),
    ('비비용', '비비용 (몬스터볼 모양)'),
    ('아머드', '뮤츠 (아머드)'),
    ('네크로즈마', '네크로즈마 (황혼의 갈기)'),
    ('와일드에리어', '괴력몬 (와일드에리어 2026)'),
    ('꽃관', '이브이 (봄 2023 · 꽃관)'),
]


def main():
    fails = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={'width': 1280, 'height': 1000})
        errors = []
        bad = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append('console:' + m.text) if m.type == 'error' else None)
        page.on('response', lambda r: bad.append('%d %s' % (r.status, r.url))
                if r.status >= 400 and not any(h in r.url for h in ('raw.githubusercontent.com', 'jsdelivr.net'))
                else None)
        page.goto(f'{BASE}/trade.html', wait_until='networkidle')
        page.wait_for_timeout(800)

        counts = page.evaluate("""() => ({
            dex: (window.HUB_POKEDEX||[]).length,
            forms: (window.HUB_TRADE_FORMS||[]).length,
            costumes: (window.HUB_TRADE_COSTUMES||[]).length,
            themes: (window.HUB_TRADE_THEMES||[]).length,
            g2: (window.HUB_TRADE_G2||[]).length,
            hint: (document.querySelector('#tl-add-hint')||{}).textContent || ''
        })""")
        print('데이터:', counts)
        if counts['forms'] < 300:
            fails.append('폼 데이터가 모자람: %s' % counts['forms'])
        if counts['costumes'] < 300:
            fails.append('의상 데이터가 모자람: %s' % counts['costumes'])
        if counts['themes'] < 50:
            fails.append('배경 데이터가 모자람: %s' % counts['themes'])

        # ── 예전 저장값(폼 id · 의상)이 그대로 살아나는지 ──
        page.evaluate("""() => {
            localStorage.setItem('pgoTradeList.v1', JSON.stringify({v:1, title:'교환 목록', comment:'', dir:'want', items:[
                {dex:10091, name:'꼬렛 (알로라)', form:'alola', dir:'want', shiny:false, theme:'', mark:'', memo:''},
                {dex:25, name:'피카츄 (할로윈 2017)', form:'costume', icon:'cHALLOWEEN_2017', dir:'want', shiny:true, theme:'seoul', mark:'', memo:''}
            ]}));
        }""")
        page.reload(wait_until='networkidle')
        page.wait_for_timeout(1200)
        old = page.evaluate("""() => Array.from(document.querySelectorAll('#tl-want-rows .tl-row')).map(r => ({
            name: r.querySelector('.tl-name').textContent.trim(),
            src: r.querySelector('.tl-thumb').getAttribute('src') || ''
        }))""")
        print('예전 저장값 복원:', [(o['name'], o['src'].split('/')[-1]) for o in old])
        if len(old) != 2 or 'cHALLOWEEN_2017' not in old[1]['src'] or 'fALOLA' not in old[0]['src']:
            fails.append('예전 저장값 복원 실패: %s' % old)
        page.evaluate("() => localStorage.removeItem('pgoTradeList.v1')")
        page.reload(wait_until='networkidle')
        page.wait_for_timeout(800)

        # ── 검색 ──
        for query, must in CASES:
            names = page.evaluate("""(q) => {
                const el = document.querySelector('#tl-query');
                el.focus();
                el.value = q;
                el.dispatchEvent(new Event('input', {bubbles:true}));
                return Array.from(document.querySelectorAll('#tl-suggest .tl-suggest-name'))
                    .map(n => n.textContent);
            }""", query)
            ok = must in names
            print('%-8s %s  %s' % (query, 'OK ' if ok else 'MISS', names[:4]))
            if not ok:
                fails.append('검색 %s 에서 %s 없음' % (query, must))
        page.screenshot(path=os.path.join(OUT, 'trade-check-search.png'))

        # ── 넣기: 고글 파이리 + 메가 리자몽 + 꼬부기 ──
        page.evaluate("""() => {
            const el = document.querySelector('#tl-query');
            for (const q of ['파이리 (고글 2026)', '리자몽 (메가 X)', '꼬부기',
                             '이상해꽃 (봄 2020 · 꽃관)', '피카츄 (할로윈 2017)']) {
                el.focus(); el.value = q;
                el.dispatchEvent(new Event('input', {bubbles:true}));
                const item = document.querySelector('#tl-suggest .tl-suggest-item');
                if (item) item.dispatchEvent(new MouseEvent('mousedown', {bubbles:true}));
            }
        }""")
        page.wait_for_timeout(2600)
        rows = page.evaluate("() => document.querySelectorAll('#tl-want-rows .tl-row').length")
        print('목록에 들어간 수:', rows)
        if rows < 5:
            fails.append('목록에 넣기가 실패: %s' % rows)

        # 암컷 그림이 있는 항목에 ♀ 버튼이 붙고, 누르면 g2 아이콘으로 바뀌는지
        female = page.evaluate("""() => {
            const rows = Array.from(document.querySelectorAll('#tl-want-rows .tl-row'));
            const row = rows.find(r => r.textContent.includes('이상해꽃'));
            if (!row) return {found:false};
            const btn = row.querySelector('[data-act="gender"]');
            if (!btn) return {found:true, button:false};
            btn.click();
            const src = row.querySelector('.tl-thumb').getAttribute('src');
            return {found:true, button:true, on: btn.classList.contains('is-on'), g2: src.includes('.g2.')};
        }""")
        print('암컷 토글:', female)
        if not female.get('found') or not female.get('button') or not female.get('g2'):
            fails.append('암컷 토글이 동작하지 않음: %s' % female)

        # 이로치·암컷·볼·배경 바꾸기
        page.evaluate("""() => {
            const row = document.querySelector('#tl-want-rows .tl-row');
            row.querySelector('[data-act="shiny"]').click();
            const g = row.querySelector('[data-act="gender"]'); if (g) g.click();
            const ball = row.querySelector('[data-act="ball"]');
            ball.value = 'master'; ball.dispatchEvent(new Event('change', {bubbles:true}));
            const theme = row.querySelector('[data-act="theme"]');
            theme.value = 'gofest26'; theme.dispatchEvent(new Event('change', {bubbles:true}));
            const mark = row.querySelector('[data-act="mark"]');
            mark.value = 'dmax'; mark.dispatchEvent(new Event('change', {bubbles:true}));
        }""")
        page.wait_for_timeout(4000)

        taint = page.evaluate("""() => {
            const c = document.querySelector('#tl-canvas');
            try { const d = c.toDataURL('image/png'); return d.length > 1000 ? 'ok' : 'short'; }
            catch (e) { return 'tainted:' + e.name; }
        }""")
        print('캔버스:', taint)
        if taint != 'ok':
            fails.append('캔버스가 오염됨: %s' % taint)

        # 실제 PNG 저장
        try:
            with page.expect_download(timeout=30000) as dl:
                page.click('#tl-save')
            path = dl.value.path()
            size = os.path.getsize(path)
            dl.value.save_as(os.path.join(OUT, 'trade-check-sample.png'))
            print('PNG 저장:', size, 'bytes')
            if size < 20000:
                fails.append('PNG 가 너무 작음: %s' % size)
        except Exception as e:
            fails.append('PNG 저장 실패: %s' % str(e)[:120])

        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(OUT, 'trade-check-page.png'), full_page=False)
        if SHOTS:
            box = page.query_selector('#tl-canvas')
            if box:
                box.screenshot(path=os.path.join(OUT, 'trade-check-canvas.png'))
        print('콘솔 오류:', errors[:6] if errors else '없음')
        print('404 등 실패 요청(아이콘 대체 시도 제외):', bad[:8] if bad else '없음')
        if errors:
            real = [e for e in errors if 'Failed to load resource' not in e]
            if real:
                fails.append('콘솔 오류 %d건: %s' % (len(real), real[:3]))
        b.close()

    if fails:
        print('\n실패:')
        for f in fails:
            print(' -', f)
        sys.exit(1)
    print('\n모두 통과')


if __name__ == '__main__':
    main()
