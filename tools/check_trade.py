#!/usr/bin/env python3
"""교환 목록(trade.html) 회귀 점검 — 로컬 서버나 라이브 주소에서 실제 화면을 열어 본다.

확인하는 것
  1) 페이지가 콘솔 오류 없이 뜨는지 (데이터 파일 3종 로드 포함)
  2) 검색: '고글' → 파이리, '메가' → 리자몽 메가 X, '언노운' → 안농, '비비용' → 무늬, '의상' 칩
  3) 목록에 넣고 이로치·암컷·볼·배경·배지를 바꿨을 때 캔버스가 오염(CORS)되지 않는지
  4) 전체 배경 테마 6종 랜덤 뽑기 — 고정 선택 버튼 없이 '🎲 다른 배경 뽑기' 하나뿐인지,
     뽑을 때마다 직전과 다른 테마가 나오는지, 어두운 테마에서 제목 글씨가 읽히는지,
     새로고침하면 다시 뽑히는지 (마지막으로 뽑힌 테마만 localStorage 에 남는지)
  5) '저장 (PNG)' 로 실제 PNG 파일이 떨어지는지 (크기까지)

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
    ('꼬부기', '꼬부기 (선글라스)'),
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

        # 이로치·암컷·볼·배지 바꾸기 (배경은 아래 배경 판에서 고른다)
        page.evaluate("""() => {
            const row = document.querySelector('#tl-want-rows .tl-row');
            row.querySelector('[data-act="shiny"]').click();
            const g = row.querySelector('[data-act="gender"]'); if (g) g.click();
            const ball = row.querySelector('[data-act="ball"]');
            ball.value = 'master'; ball.dispatchEvent(new Event('change', {bubbles:true}));
            const mark = row.querySelector('[data-act="mark"]');
            mark.value = 'dmax'; mark.dispatchEvent(new Event('change', {bubbles:true}));
        }""")
        page.wait_for_timeout(600)

        # ── 배경 고르기 판: 열기 → 썸네일 76종 → 탭 → 검색 → 고르기 ──
        page.evaluate("""() => {
            const row = document.querySelector('#tl-want-rows .tl-row');
            row.querySelector('[data-act="theme"]').click();
        }""")
        page.wait_for_timeout(500)
        picker = page.evaluate("""() => {
            const dlg = document.querySelector('#tl-picker');
            return {
                open: !!(dlg && dlg.open),
                cards: document.querySelectorAll('#tl-picker-grid [data-theme-id]').length,
                tabs: Array.from(document.querySelectorAll('#tl-picker [data-bg-tab]'))
                    .map(b => b.textContent.replace(/\\s+/g, ' ').trim()),
                thumbImgs: document.querySelectorAll('#tl-picker-grid .tl-bg-pic img').length,
                overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
            };
        }""")
        print('배경 판:', picker)
        if not picker['open'] or picker['cards'] != 76:
            fails.append('배경 판이 열리지 않았거나 76종이 아님: %s' % picker)
        if picker['overflowX']:
            fails.append('배경 판에서 가로 넘치기 발생')

        special = page.evaluate("""() => {
            document.querySelector('#tl-picker [data-bg-tab="special"]').click();
            return document.querySelectorAll('#tl-picker-grid [data-theme-id]').length;
        }""")
        print('스페셜 탭 카드 수(배경 없음 포함):', special)
        if special != 45:
            fails.append('스페셜 탭 카드 수가 45가 아님: %s' % special)
        page.evaluate("() => document.querySelector('#tl-picker [data-bg-tab=\"all\"]').click()")

        for q, must in (('서울', 'seoul'), ('고페스트', 'gofest26')):
            ids = page.evaluate("""(q) => {
                const el = document.querySelector('#tl-picker-q');
                el.value = q; el.dispatchEvent(new Event('input', {bubbles:true}));
                return Array.from(document.querySelectorAll('#tl-picker-grid [data-theme-id]'))
                    .map(b => b.getAttribute('data-theme-id'));
            }""", q)
            ok = must in ids and 0 < len(ids) < 76
            print('배경 검색 %-6s %s  %s' % (q, 'OK ' if ok else 'MISS', ids[:6]))
            if not ok:
                fails.append('배경 검색 %s 에서 %s 없음: %s' % (q, must, ids[:8]))
            if q == '서울':
                page.screenshot(path=os.path.join(OUT, 'trade-check-picker-search.png'))

        # 검색으로 고르기
        page.evaluate("""() => {
            const el = document.querySelector('#tl-picker-q');
            el.value = '2026'; el.dispatchEvent(new Event('input', {bubbles:true}));
        }""")
        page.wait_for_timeout(250)
        page.click('#tl-picker-grid [data-theme-id="gofest26"]')
        page.wait_for_timeout(500)
        picked = page.evaluate("""() => {
            const row = document.querySelector('#tl-want-rows .tl-row');
            const btn = row.querySelector('[data-act="theme"]');
            const img = row.querySelector('.tl-theme-pic img');
            return {
                open: document.querySelector('#tl-picker').open,
                name: (row.querySelector('.tl-theme-name') || {}).textContent || '',
                thumb: img ? img.getAttribute('src') : '',
                expanded: btn.getAttribute('aria-expanded'),
                stored: (JSON.parse(localStorage.getItem('pgoTradeList.v1') || '{}').items || [])[0]
            };
        }""")
        print('배경 고르기:', picked['name'], picked['thumb'].split('/')[-1], picked['expanded'])
        if picked['open'] or picked['name'] != '고페스트 2026':
            fails.append('배경 고르기가 반영되지 않음: %s' % picked['name'])
        if 'trade-bg/gofest26.webp' not in picked['thumb']:
            fails.append('줄 썸네일이 고른 배경이 아님: %s' % picked['thumb'])

        # ‘배경 없음’으로도 돌아가는지, 그리고 다시 고르기
        page.evaluate("""() => {
            const row = document.querySelector('#tl-want-rows .tl-row');
            row.querySelector('[data-act="theme"]').click();
        }""")
        page.wait_for_timeout(300)
        page.evaluate("""() => {
            const el = document.querySelector('#tl-picker-q');
            el.value = '없음'; el.dispatchEvent(new Event('input', {bubbles:true}));
        }""")
        page.wait_for_timeout(200)
        page.click('#tl-picker-grid [data-theme-id=""]')
        page.wait_for_timeout(300)
        none_name = page.evaluate("() => document.querySelector('#tl-want-rows .tl-row .tl-theme-name').textContent")
        print('배경 없음:', none_name)
        if none_name != '배경 없음':
            fails.append('배경 없음 되돌리기 실패: %s' % none_name)
        page.evaluate("""() => {
            document.querySelector('#tl-want-rows .tl-row [data-act="theme"]').click();
        }""")
        page.wait_for_timeout(300)
        page.click('#tl-picker [data-bg="close"]')
        page.wait_for_timeout(300)
        page.evaluate("""() => {
            const row = document.querySelector('#tl-want-rows .tl-row');
            row.querySelector('[data-act="theme"]').click();
        }""")
        page.wait_for_timeout(300)
        page.click('#tl-picker-grid [data-theme-id="gofest26"]')
        page.wait_for_timeout(4000)

        taint = page.evaluate("""() => {
            const c = document.querySelector('#tl-canvas');
            try { const d = c.toDataURL('image/png'); return d.length > 1000 ? 'ok' : 'short'; }
            catch (e) { return 'tainted:' + e.name; }
        }""")
        print('캔버스:', taint)
        if taint != 'ok':
            fails.append('캔버스가 오염됨: %s' % taint)

        # ── 전체 배경 테마 6종: UI는 '🎲 다른 배경 뽑기' 하나뿐(고정 선택 버튼 없음) ──
        SHEET_IDS = ['megaAll', 'megaMewtwo', 'megaRayquaza', 'lab', 'night', 'clean']
        ui = page.evaluate("""() => {
            const btns = Array.from(document.querySelectorAll('#tl-sheets button'));
            const badge = document.querySelector('#tl-sheet-now');
            return {
                fixed: document.querySelectorAll('#tl-sheets [data-sheet]').length,
                btns: btns.map(b => b.textContent.replace(/\\s+/g, ' ').trim()),
                label: (document.querySelector('#tl-sheet-name') || {}).textContent || '',
                id: badge ? badge.getAttribute('data-sheet-id') : ''
            };
        }""")
        print('랜덤 뽑기 UI:', ui)
        if ui['fixed'] != 0:
            fails.append('고정 테마 버튼이 남아 있음: %s개' % ui['fixed'])
        if len(ui['btns']) != 1 or '다른 배경 뽑기' not in ui['btns'][0]:
            fails.append('뽑기 버튼이 하나가 아님: %s' % ui['btns'])
        if ui['id'] not in SHEET_IDS or not ui['label'].strip():
            fails.append('들어왔을 때 뽑힌 테마 이름표가 없음: %s' % ui)

        # 40번 뽑기 — 여섯 안에서만, 직전과 다르게, 여섯이 다 한 번씩은 나오는지
        page.evaluate("() => { if (performance.setResourceTimingBufferSize) performance.setResourceTimingBufferSize(1000); }")
        series = page.evaluate("""() => {
            const badge = document.querySelector('#tl-sheet-now');
            const name = document.querySelector('#tl-sheet-name');
            const btn = document.querySelector('#tl-sheet-roll');
            const out = [];
            for (let i = 0; i < 40; i++) {
                btn.click();
                out.push([badge.getAttribute('data-sheet-id'), name.textContent.trim()]);
            }
            return out;
        }""")
        ids = [r[0] for r in series]
        print('뽑기 40회:', ids[:14], '…')
        if any(i not in SHEET_IDS for i in ids):
            fails.append('여섯 밖의 테마가 나옴: %s' % sorted(set(ids)))
        if any(ids[i] == ids[i - 1] for i in range(1, len(ids))):
            fails.append('직전과 같은 테마가 연달아 나옴: %s' % ids)
        missing = [i for i in SHEET_IDS if i not in ids]
        if missing:
            fails.append('40회 안에 한 번도 안 나온 테마: %s' % missing)
        if any(not r[1] or r[1] == r[0] for r in series):
            fails.append('이름표 글자가 비었음: %s' % series[:3])
        page.wait_for_timeout(1500)   # 바닥 그림(webp)은 뽑힌 뒤에 비동기로 받는다
        loaded = page.evaluate("""() => performance.getEntriesByType('resource')
            .filter(e => e.name.indexOf('trade-sheet-mega') >= 0)
            .map(e => e.name.split('/').pop().split('?')[0])""")
        print('받은 바닥 그림:', sorted(set(loaded)))
        for f in ('trade-sheet-mega-allstars.webp', 'trade-sheet-mega-mewtwo.webp',
                  'trade-sheet-mega-rayquaza.webp'):
            if f not in loaded:
                fails.append('바닥 그림을 받지 못함: %s' % f)
        page.wait_for_timeout(600)
        saved_sheet = page.evaluate("() => (JSON.parse(localStorage.getItem('pgoTradeList.v1') || '{}').sheet) || ''")
        print('저장된 마지막 테마:', saved_sheet, '/ 화면:', ids[-1])
        if saved_sheet != ids[-1]:
            fails.append('마지막으로 뽑힌 테마만 저장되지 않음: %s ≠ %s' % (saved_sheet, ids[-1]))

        def roll_to(want):
            hit = page.evaluate("""(want) => {
                const badge = document.querySelector('#tl-sheet-now');
                const btn = document.querySelector('#tl-sheet-roll');
                for (let i = 0; i < 80; i++) {
                    if (badge.getAttribute('data-sheet-id') === want) return true;
                    btn.click();
                }
                return badge.getAttribute('data-sheet-id') === want;
            }""", want)
            page.wait_for_timeout(900)
            return hit

        def board_probe():
            return page.evaluate("""() => {
                const c = document.querySelector('#tl-canvas');
                const cx = c.getContext('2d');
                const corner = cx.getImageData(8, c.height - 8, 1, 1).data;
                const t = cx.getImageData(52, 48, 640, 60).data;
                let mn = 255, mx = 0;
                for (let i = 0; i < t.length; i += 4) {
                    const l = (t[i] + t[i + 1] + t[i + 2]) / 3;
                    if (l < mn) mn = l;
                    if (l > mx) mx = l;
                }
                let data = 'ok';
                try { data = c.toDataURL('image/png').length > 1000 ? 'ok' : 'short'; }
                catch (e) { data = 'tainted:' + e.name; }
                return {
                    lum: Math.round((corner[0] + corner[1] + corner[2]) / 3),
                    inkMin: Math.round(mn), inkMax: Math.round(mx), data: data
                };
            }""")

        # 테마마다: 어두운 테마는 바탕이 어둡게, 제목 글씨는 어느 쪽이든 대비가 서게, 캔버스는 안 오염
        for want, dark in (('megaAll', True), ('megaMewtwo', True), ('megaRayquaza', True),
                           ('night', True), ('lab', False), ('clean', False)):
            if not roll_to(want):
                fails.append('뽑기로 %s 를 만나지 못함' % want)
                continue
            pr = board_probe()
            print('%-12s 바탕 %3d · 제목 밝기 %3d~%3d · 캔버스 %s' %
                  (want, pr['lum'], pr['inkMin'], pr['inkMax'], pr['data']))
            if dark and pr['lum'] > 90:
                fails.append('%s 바탕이 어둡지 않음: %s' % (want, pr['lum']))
            if (not dark) and pr['lum'] < 200:
                fails.append('%s 바탕이 밝지 않음: %s' % (want, pr['lum']))
            if pr['inkMax'] - pr['inkMin'] < 120:
                fails.append('%s 제목 글씨 대비가 모자람: %s' % (want, pr))
            if pr['data'] != 'ok':
                fails.append('%s 에서 캔버스가 오염됨: %s' % (want, pr['data']))

        # 새로고침해도 여섯 중 하나가 다시 뽑히는지 (직전에 보고 있던 테마와 다른 테마)
        before = page.evaluate("() => document.querySelector('#tl-sheet-now').getAttribute('data-sheet-id')")
        page.reload(wait_until='networkidle')
        page.wait_for_timeout(900)
        again = page.evaluate("""() => {
            const badge = document.querySelector('#tl-sheet-now');
            return {
                id: badge ? badge.getAttribute('data-sheet-id') : '',
                label: (document.querySelector('#tl-sheet-name') || {}).textContent || '',
                stored: (JSON.parse(localStorage.getItem('pgoTradeList.v1') || '{}').sheet) || ''
            };
        }""")
        print('새로고침 뒤:', again)
        if again['id'] not in SHEET_IDS or not again['label'].strip():
            fails.append('새로고침 뒤 뽑힌 테마가 없음: %s' % again)
        if again['id'] == before:
            fails.append('새로고침해도 직전 테마 그대로: %s (직전 %s)' % (again['id'], before))

        # PNG 는 메가 테마(그림 바닥) 위에서 떠 본다 — 그림이 섞여도 저장이 되는지
        roll_to('megaMewtwo')
        page.wait_for_timeout(500)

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
