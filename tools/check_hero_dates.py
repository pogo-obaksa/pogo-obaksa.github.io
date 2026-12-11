"""허브 히어로의 '날짜가 바뀌어도 카드가 알아서 갈리는지' 가짜 시계로 검사한다."""
import functools
import http.server
import pathlib
import socketserver
import threading

ROOT = pathlib.Path('/workspace/pogo-obaksa.github.io')
PORT = 8896


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = functools.partial(H, directory=str(ROOT))
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(('127.0.0.1', PORT), h) as s:
        s.serve_forever()


threading.Thread(target=serve, daemon=True).start()
from playwright.sync_api import sync_playwright  # noqa: E402

SHIFT = """
(() => {
  const OFFSET = %d;
  const Real = Date;
  class Fake extends Real {
    constructor(...a) { if (a.length === 0) { super(Real.now() + OFFSET); } else { super(...a); } }
    static now() { return Real.now() + OFFSET; }
  }
  window.Date = Fake;
})();
"""

READ = """() => [...document.querySelectorAll('.ev-hero-card')]
  .map(c => ({href: c.getAttribute('href'), hidden: c.hidden,
              pill: c.querySelector('.ev-hero-pill').textContent,
              name: c.querySelector('.ev-hero-name').textContent,
              date: document.querySelector('.ev-hero-date').textContent}))
  .filter(c => !c.hidden)"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for label, days in [('오늘(12/11)', 0), ('+3일(12/14)', 3), ('+6일(12/17)', 6),
                        ('+11일(12/22)', 11), ('+21일(1/1)', 21)]:
        pg = b.new_page(viewport={'width': 390, 'height': 844})
        if days:
            pg.add_init_script(SHIFT % (days * 86400000))
        pg.goto(f'http://127.0.0.1:{PORT}/events/', wait_until='networkidle')
        pg.wait_for_timeout(200)
        vis = pg.evaluate(READ)
        print(f'[{label}] 보이는 카드 {len(vis)}장 · {vis[0]["date"] if vis else "-"}')
        for c in vis:
            print('   -', c['pill'], '|', c['name'], '|', c['href'])
        pg.close()
    b.close()
