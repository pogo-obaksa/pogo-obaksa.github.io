#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""공략 1~12편(다른 스크립트로 만든 초기 페이지)의 페이저·전체 목록·편수 표기를 21편 기준으로 맞춘다.

본문은 건드리지 않고, 아래 세 가지만 바꾼다.
  1) <nav class="guide-pager"> ... </nav>  → 21편 순환 페이저
  2) <section class="related-guides"> ... </section> → 21편 전체 목록
  3) "공략 17편" → "공략 21편"

실행: python3 tools/patch_guide_1_12_to_21.py
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import build_guide_static_18_21 as NEW  # noqa: E402  (TOTAL=21, GUIDES 21편, ALL 재계산)

B = NEW.B

PAGER_RE = re.compile(r'<nav class="guide-pager" aria-label="다른 가이드">.*?</nav>', re.S)
LIST_RE = re.compile(r'<section class="related-guides" aria-labelledby="related-title">.*?</section>', re.S)


def main():
    for row in B.EXISTING:
        slug = row[1]
        path = os.path.join(B.ROOT, 'guide', slug + '.html')
        with open(path, encoding='utf-8') as f:
            src = f.read()
        pager = B.pager_html({'slug': slug})
        alllist = B.all_list_html({'slug': slug})
        out, n1 = PAGER_RE.subn(lambda m: pager, src)
        out, n2 = LIST_RE.subn(lambda m: alllist, out)
        n3 = out.count('공략 17편')
        out = out.replace('공략 17편', '공략 21편')
        with open(path, 'w', encoding='utf-8') as f:
            f.write(out)
        print('%s pager:%d list:%d count:%d' % (slug, n1, n2, n3))


if __name__ == '__main__':
    main()
