#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""sitemap.xml 의 lastmod 를 파일별 실제 최종 수정일로 갱신한다 (2026-12-23)

기존 lastmod 가 2026-12-09·11-30 처럼 낡아 있어서, 색인엔진에 "정말 바뀐 날"을 알려 준다.
값은 각 URL 의 실제 파일이 마지막으로 바뀐 날이다:
  · 저장소에서 그 파일의 마지막 git 커밋 날짜 (YYYY-MM-DD, 커밋 날짜 기준)
  · 아직 커밋하지 않은 수정이 있으면 오늘 날짜 (KST)
URL 을 새로 넣거나 빼지는 않는다 — raid/*.html noindex 규칙에 따른 제외는
tools/build_raid_pages.py·build_event_pages.py 가 그대로 관리한다.

사용법
  python3 tools/update_sitemap_lastmod.py           # sitemap.xml 갱신
  python3 tools/update_sitemap_lastmod.py --check   # 바뀔 값만 보고 (파일은 안 씀)
"""
import argparse
import os
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SITEMAP = os.path.join(ROOT, 'sitemap.xml')
SITE = 'https://pogo-obaksa.github.io'
KST = timezone(timedelta(hours=9))


def git(*args):
    return subprocess.run(['git'] + list(args), cwd=ROOT, capture_output=True, text=True).stdout.strip()


def url_to_file(loc):
    rel = loc[len(SITE):].lstrip('/')
    if rel == '':
        return 'index.html'
    if rel.endswith('/'):
        return rel + 'index.html'
    return rel


def last_changed(path, today):
    dirty = git('status', '--porcelain', '--', path)
    if dirty:
        return today
    date = git('log', '-1', '--format=%cs', '--', path)
    return date or today


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args(argv)

    today = datetime.now(KST).date().isoformat()
    src = open(SITEMAP, encoding='utf-8').read()

    missing, changes = [], []

    def repl(m):
        loc = m.group(2).strip()
        path = url_to_file(loc)
        if not os.path.isfile(os.path.join(ROOT, path)):
            missing.append(loc)
            return m.group(0)
        new = last_changed(path, today)
        old = m.group(4).strip()
        if new != old:
            changes.append((loc, old, new))
        return '%s%s%s%s%s' % (m.group(1), m.group(2), m.group(3), new, m.group(5))

    out = re.sub(r'(<url>\s*<loc>)(.*?)(</loc>\s*<lastmod>)(.*?)(</lastmod>)', repl, src, flags=re.S)

    print('URL %d개 · lastmod 변경 %d개' % (out.count('<url>'), len(changes)))
    for loc, old, new in changes:
        print('  %-62s %s → %s' % (loc, old, new))
    if missing:
        print('파일 없는 URL: ' + ', '.join(missing))

    if args.check:
        return 1 if changes else 0
    if out != src:
        open(SITEMAP, 'w', encoding='utf-8').write(out)
        print('sitemap.xml 갱신 완료')
    else:
        print('변경 없음')
    return 0


if __name__ == '__main__':
    sys.exit(main())
