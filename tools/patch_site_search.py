"""상단 돋보기(통합 검색) 단추와 스크립트를 모든 페이지에 넣는다.

이미 넣은 페이지는 건드리지 않는다(두 번 돌려도 결과가 같다).
  - .header-inner 안에 .header-actions 상자와 함께 <button class="site-search-btn">
  - </body> 앞에 assets/site-search.js?v=… (하위 폴더는 ../assets/…)
  - styles.css?v=… 를 새 판으로 올린다

  python3 tools/patch_site_search.py            # 쓰기
  python3 tools/patch_site_search.py --check    # 바뀔 파일만 확인
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = '20261216a'
SCRIPT_V = '20261216a'

BUTTON = ('<button class="site-search-btn" type="button" data-site-search-open '
          'aria-label="사이트 통합 검색" title="사이트 통합 검색 (Ctrl+K / Cmd+K)">'
          '<svg class="ss-btn-ico" viewBox="0 0 24 24" aria-hidden="true">'
          '<circle cx="11" cy="11" r="6.2"/><path d="M15.4 15.4 20 20"/></svg>'
          '<span class="ss-btn-txt">검색</span>'
          '<span class="ss-btn-key" aria-hidden="true">Ctrl K</span>'
          '</button>')

# 사이트 페이지(허브·공략·일정·레이드·정책)만 고친다.
# 저장소의 다른 폴더(bongtu·phonetool·promptlab)와 네이버 소유확인 파일은 건드리지 않는다.
SKIP_DIRS = {'bongtu', 'phonetool', 'promptlab', 'tools', 'data', 'assets', 'js', '.git'}


def targets():
    out = []
    for name in sorted(os.listdir(ROOT)):
        if name.endswith('.html') and not name.startswith('naver'):
            out.append((name, ''))
    for sub in ('guide', 'events', 'raid'):
        d = os.path.join(ROOT, sub)
        for name in sorted(os.listdir(d)):
            if name.endswith('.html'):
                out.append((os.path.join(sub, name), '../'))
    return out


def patch(src, prefix):
    changed = []

    # 1) styles.css 판 올리기
    new = re.sub(r'styles\.css\?v=[0-9a-z]+', 'styles.css?v=' + V, src)
    if new != src:
        changed.append('styles')
        src = new

    # 2) 돋보기 단추 (한 번만)
    if 'data-site-search-open' not in src:
        home = re.search(r'\n([ \t]*)<a class="home-link"[^>]*>.*?</a>\n([ \t]*)</div>\n</header>', src, re.S)
        if home:
            indent = home.group(1)
            block = ('\n' + indent + '<div class="header-actions">'
                     + '\n' + indent + '  ' + home.group(0).split('\n')[1].strip()
                     + '\n' + indent + '  ' + BUTTON
                     + '\n' + indent + '</div>'
                     + '\n' + home.group(2) + '</div>\n</header>')
            src = src[:home.start()] + block + src[home.end():]
            changed.append('button')
        else:
            # 홈(index.html): 브랜드 오른쪽에 검색 단추만
            inner = re.search(r'(<div class="header-inner">.*?)(\n([ \t]*)</div>\n\n[ \t]*<nav class="tabbar")', src, re.S)
            if inner:
                indent = inner.group(3)
                block = (inner.group(1)
                         + '\n' + indent + '<div class="header-actions">' + BUTTON + '</div>'
                         + inner.group(2))
                src = src[:inner.start()] + block + src[inner.end():]
                changed.append('button')

    # 3) 스크립트 (한 번만)
    if 'assets/site-search.js' not in src:
        tag = '<script src="%sassets/site-search.js?v=%s" defer></script>\n' % (prefix, SCRIPT_V)
        if '</body>' in src:
            src = src.replace('</body>', tag + '</body>', 1)
            changed.append('script')

    return src, changed


def main():
    check = '--check' in sys.argv
    touched, missed = [], []
    for rel, prefix in targets():
        path = os.path.join(ROOT, rel)
        with open(path, encoding='utf-8') as f:
            src = f.read()
        out, changed = patch(src, prefix)
        if changed:
            touched.append((rel, changed))
            if not check and 'button' in changed:
                pass
            if not check:
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(out)
        if 'data-site-search-open' not in out:
            missed.append(rel)
    for rel, changed in touched:
        print(('would touch ' if check else 'patched ') + rel + ' [' + ','.join(changed) + ']')
    print('%s %d pages, %d without button' % ('checked' if check else 'patched', len(touched), len(missed)))
    if missed:
        print('단추를 못 넣은 페이지: ' + ', '.join(missed))
    return 0


if __name__ == '__main__':
    sys.exit(main())
