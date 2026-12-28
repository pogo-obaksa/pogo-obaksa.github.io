#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""공략 18~21편을 허브(/guide/)와 첫 화면(index.html)에 붙인다.

[일회용 기록 — 재실행 금지] 2026-12-12 공략 18~21편 추가 당시 한 번 돌린 패치 스크립트다.
지금의 index.html 은 22편 + #home-guides <details> 요약 배너 구조라 이 스크립트를 다시 돌리면
assert 에서 멈춘다. #home-guides 를 다시 만들지 않으니 평소 빌드·배포와 무관하다.
(첫 화면 .guide-grid 를 읽어 가이드 탭에 복사하는 쪽은 tools/build_static_fallbacks.py 의
 guide_list_from_home() 이다.)
"""
import re

ROOT = 'guide/index.html'
HOME = 'index.html'

# ── guide/index.html ──────────────────────────────────────────────
s = open(ROOT, encoding='utf-8').read()
s = s.replace('17편', '21편')

# ItemList 4개 추가
old_items = '''        { "@type": "ListItem", "position": 17, "name": "알 부화 & 언제나 모험 모드 주간 보상 관리법", "url": "https://pogo-obaksa.github.io/guide/eggs-adventure-sync.html" }
'''
new_items = '''        { "@type": "ListItem", "position": 17, "name": "알 부화 & 언제나 모험 모드 주간 보상 관리법", "url": "https://pogo-obaksa.github.io/guide/eggs-adventure-sync.html" },
        { "@type": "ListItem", "position": 18, "name": "필드리서치·리서치 브레이크스루 완벽 가이드", "url": "https://pogo-obaksa.github.io/guide/research-guide.html" },
        { "@type": "ListItem", "position": 19, "name": "GO 로켓단 & 그림자 포켓몬 사냥 가이드", "url": "https://pogo-obaksa.github.io/guide/rocket-balloon.html" },
        { "@type": "ListItem", "position": 20, "name": "리모트 레이드 & 친구 초대 완벽 가이드", "url": "https://pogo-obaksa.github.io/guide/remote-raid-invite.html" },
        { "@type": "ListItem", "position": 21, "name": "날씨 부스트 완벽 가이드 — 오늘 날씨로 무엇이 세지나", "url": "https://pogo-obaksa.github.io/guide/weather-boost.html" }
'''
assert old_items in s
s = s.replace(old_items, new_items)
s = s.replace('"numberOfItems": 21', '"numberOfItems": 21')  # 17→21 치환으로 이미 21
s = s.replace('"dateModified": "2026-12-12"', '"dateModified": "2026-12-13"')

# 메타(키워드·설명) 보강
s = s.replace('박스 검색어, 포켓몬고 검색어, 버디 하트, 최고의 파트너, 지가르데 셀, 루트, 비비용, 언제나 모험 모드, 알 부화',
              '박스 검색어, 포켓몬고 검색어, 버디 하트, 최고의 파트너, 지가르데 셀, 루트, 비비용, 언제나 모험 모드, 알 부화, 필드리서치, 리서치 브레이크스루, GO 로켓단, 그림자 포켓몬, 리모트 레이드, 레이드 초대, 날씨 부스트')
s = s.replace('박스 검색어·버디 하트·루트 지가르데 셀·우정 경험치·알 부화까지 더했다.',
              '박스 검색어·버디 하트·루트 지가르데 셀·우정 경험치·알 부화에 필드리서치·로켓단·리모트 레이드·날씨 부스트까지 더했다.')

# ② 레이드 카테고리 소개 + 카드 2장
s = s.replace('<p>약점 타입을 찌르는 딜러를 고르고, 6마리 파티를 짜고, 이긴 보스를 놓치지 않는 것까지. 레이드 한 판에 필요한 판단을 네 편으로 나눠 두었단다.</p>',
              '<p>약점 타입을 찌르는 딜러를 고르고, 6마리 파티를 짜고, 이긴 보스를 놓치지 않는 것까지. 레이드 한 판에 필요한 판단을 여섯 편으로 나눠 두었단다. 멀리 있는 보스에 들어가는 리모트와, 그날 날씨가 딜을 바꾸는 이야기까지 같이 넣었단다.</p>')

max_battle_card_end = '''          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#맥스배틀</span><span class="guide-tag">#다이맥스</span><span class="guide-tag">#입문</span></span><span class="guide-go">읽기 →</span></span>
        </a>
'''
assert max_battle_card_end in s
new_raid_cards = max_battle_card_end + '''        <a class="guide-card" href="remote-raid-invite.html">
          <span class="guide-card-top"><span class="guide-num">20</span><span class="guide-card-emoji" aria-hidden="true">📡</span><span class="guide-read">12분</span></span>
          <span class="guide-card-title">리모트 레이드 &amp; 친구 초대 완벽 가이드</span>
          <span class="guide-card-kicker">멀리 있는 보스에 들어가고, 친구를 로비로 부르는 법</span>
          <span class="guide-card-summary">리모트 레이드패스 한 장이면 지도에 없는 보스와도 붙을 수 있단다. 초대는 로비 120초 안에 끝나니 순서와 인원을 미리 정하렴.</span>
          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#리모트 레이드</span><span class="guide-tag">#초대</span><span class="guide-tag">#레이드</span></span><span class="guide-go">읽기 →</span></span>
        </a>
        <a class="guide-card" href="weather-boost.html">
          <span class="guide-card-top"><span class="guide-num">21</span><span class="guide-card-emoji" aria-hidden="true">🌦️</span><span class="guide-read">11분</span></span>
          <span class="guide-card-title">날씨 부스트 완벽 가이드 — 오늘 날씨로 무엇이 세지나</span>
          <span class="guide-card-kicker">일곱 가지 날씨, 부스트 타입, 레이드와 파밍에 쓰는 법</span>
          <span class="guide-card-summary">게임 속 날씨는 실제 날씨를 따라간단다. 부스트 타입을 알면 오늘 무엇을 잡고 누구를 데려갈지가 정해진단다.</span>
          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#날씨 부스트</span><span class="guide-tag">#레이드</span><span class="guide-tag">#파밍</span></span><span class="guide-go">읽기 →</span></span>
        </a>
'''
s = s.replace(max_battle_card_end, new_raid_cards, 1)

# ⑤ 매일 돌리기 소개 + 카드 2장
s = s.replace('<p>버디 하트, 루트 셀, 선물 우정, 알 칸. 네 가지는 하루에 몇 분씩만 써도 한 달 뒤에 차이가 크게 벌어진단다. 매일 할 일이 아니라, 하는 김에 같이 챙기는 일이란다.</p>',
              '<p>버디 하트, 루트 셀, 선물 우정, 알 칸, 그리고 리서치 세 칸과 로켓단 풍선. 여섯 가지는 하루에 몇 분씩만 써도 한 달 뒤에 차이가 크게 벌어진단다. 매일 할 일이 아니라, 하는 김에 같이 챙기는 일이란다.</p>')

egg_card_end = '''          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#알</span><span class="guide-tag">#언제나 모험 모드</span><span class="guide-tag">#주간 보상</span></span><span class="guide-go">읽기 →</span></span>
        </a>
'''
assert egg_card_end in s
new_daily_cards = egg_card_end + '''        <a class="guide-card" href="research-guide.html">
          <span class="guide-card-top"><span class="guide-num">18</span><span class="guide-card-emoji" aria-hidden="true">🔎</span><span class="guide-read">11분</span></span>
          <span class="guide-card-title">필드리서치·리서치 브레이크스루 완벽 가이드</span>
          <span class="guide-card-kicker">하루 세 칸을 어떻게 받고, 7일 스탬프를 언제 채우나</span>
          <span class="guide-card-summary">리서치는 포켓스톱을 돌리면 받는 숙제란다. 세 칸을 어떻게 쓰고 일곱 번째 스탬프를 언제 채우느냐가 보상을 가른단다.</span>
          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#리서치</span><span class="guide-tag">#브레이크스루</span><span class="guide-tag">#스탬프</span></span><span class="guide-go">읽기 →</span></span>
        </a>
        <a class="guide-card" href="rocket-balloon.html">
          <span class="guide-card-top"><span class="guide-num">19</span><span class="guide-card-emoji" aria-hidden="true">🎈</span><span class="guide-read">12분</span></span>
          <span class="guide-card-title">GO 로켓단 &amp; 그림자 포켓몬 사냥 가이드</span>
          <span class="guide-card-kicker">하루 네 번 뜨는 풍선, 부품 여섯 개, 그리고 레이더</span>
          <span class="guide-card-summary">로켓단 풍선은 여섯 시간마다, 하루 네 번 뜬단다. 부품을 모아 레이더를 만들면 간부와 보스가 열린단다.</span>
          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#로켓단</span><span class="guide-tag">#그림자</span><span class="guide-tag">#레이더</span></span><span class="guide-go">읽기 →</span></span>
        </a>
'''
s = s.replace(egg_card_end, new_daily_cards, 1)

# 읽는 순서
s = s.replace('<li><strong>레이드 중심</strong> — 05 타입 티어 → 11 파티·포획 → 03 메가진화 → 07 맥스배틀</li>',
              '<li><strong>레이드 중심</strong> — 05 타입 티어 → 11 파티·포획 → 03 메가진화 → 07 맥스배틀 → 20 리모트 → 21 날씨 부스트</li>')
s = s.replace('<li><strong>매일 루틴</strong> — 14 버디 → 15 루트 → 17 알 → 16 친구</li>',
              '<li><strong>매일 루틴</strong> — 14 버디 → 15 루트 → 17 알 → 16 친구 → 18 리서치 → 19 로켓단</li>')
open(ROOT, 'w', encoding='utf-8').write(s)

# ── index.html ────────────────────────────────────────────────────
h = open(HOME, encoding='utf-8').read()
h = h.replace('17편', '21편')

# 첫 화면 공략 블록 소개
h = h.replace('매번 다시 찾게 되는 판단을 21편에 나눠 정리했단다.',
              '매번 다시 찾게 되는 판단을 21편에 나눠 정리했단다. 하루 루틴 쪽은 리서치와 로켓단까지, 레이드 쪽은 리모트와 날씨 부스트까지 넣었단다.')

# 첫 화면 카드 4장 추가
home_egg_end = '''          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#알</span><span class="guide-tag">#주간 보상</span></span><span class="guide-go">읽기 →</span></span>
        </a>
      </div>
      <p class="home-guides-more">'''
assert home_egg_end in h
new_home = '''          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#알</span><span class="guide-tag">#주간 보상</span></span><span class="guide-go">읽기 →</span></span>
        </a>
        <a class="guide-card" href="/guide/research-guide.html">
          <span class="guide-card-top"><span class="guide-num">18</span><span class="guide-card-emoji" aria-hidden="true">🔎</span><span class="guide-read">11분</span></span>
          <span class="guide-card-title">필드리서치·리서치 브레이크스루 완벽 가이드</span>
          <span class="guide-card-kicker">하루 세 칸, 7일 스탬프, 브레이크스루 타이밍</span>
          <span class="guide-card-summary">리서치는 스톱을 돌리면 받는 숙제란다. 세 칸을 어떻게 쓰고 일곱 번째 스탬프를 언제 채우느냐가 보상을 가른단다.</span>
          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#리서치</span><span class="guide-tag">#브레이크스루</span></span><span class="guide-go">읽기 →</span></span>
        </a>
        <a class="guide-card" href="/guide/rocket-balloon.html">
          <span class="guide-card-top"><span class="guide-num">19</span><span class="guide-card-emoji" aria-hidden="true">🎈</span><span class="guide-read">12분</span></span>
          <span class="guide-card-title">GO 로켓단 &amp; 그림자 포켓몬 사냥 가이드</span>
          <span class="guide-card-kicker">풍선 시간표부터 부품·레이더·간부·보스까지</span>
          <span class="guide-card-summary">로켓단 풍선은 여섯 시간마다, 하루 네 번 뜬단다. 부품을 모아 레이더를 만들면 간부와 보스가 열린단다.</span>
          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#로켓단</span><span class="guide-tag">#그림자</span></span><span class="guide-go">읽기 →</span></span>
        </a>
        <a class="guide-card" href="/guide/remote-raid-invite.html">
          <span class="guide-card-top"><span class="guide-num">20</span><span class="guide-card-emoji" aria-hidden="true">📡</span><span class="guide-read">12분</span></span>
          <span class="guide-card-title">리모트 레이드 &amp; 친구 초대 완벽 가이드</span>
          <span class="guide-card-kicker">로비 120초, 초대 인원, 비용과 제한까지</span>
          <span class="guide-card-summary">리모트 레이드패스 한 장이면 지도에 없는 보스와도 붙을 수 있단다. 초대는 로비 120초 안에 끝나니 순서를 미리 정하렴.</span>
          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#리모트</span><span class="guide-tag">#초대</span></span><span class="guide-go">읽기 →</span></span>
        </a>
        <a class="guide-card" href="/guide/weather-boost.html">
          <span class="guide-card-top"><span class="guide-num">21</span><span class="guide-card-emoji" aria-hidden="true">🌦️</span><span class="guide-read">11분</span></span>
          <span class="guide-card-title">날씨 부스트 완벽 가이드 — 오늘 날씨로 무엇이 세지나</span>
          <span class="guide-card-kicker">일곱 날씨의 부스트 타입과 레이드·파밍 활용</span>
          <span class="guide-card-summary">게임 속 날씨는 실제 날씨를 따라간단다. 부스트 타입을 알면 오늘 무엇을 잡고 누구를 데려갈지가 정해진단다.</span>
          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#날씨 부스트</span><span class="guide-tag">#파밍</span></span><span class="guide-go">읽기 →</span></span>
        </a>
      </div>
      <p class="home-guides-more">'''
h = h.replace(home_egg_end, new_home, 1)

# 가이드 탭 머리말·칩
h = h.replace('박스 검색어·버디·루트·친구·알까지, 헷갈리기 쉬운 시스템을 표와 체크리스트로 정리해 두었단다.',
              '박스 검색어·버디·루트·친구·알, 필드리서치·로켓단·리모트 레이드·날씨 부스트까지, 헷갈리기 쉬운 시스템을 표와 체크리스트로 정리해 두었단다.')
h = h.replace('<span class="guide-chip is-soft">2026.11 기준</span>',
              '<span class="guide-chip is-soft">2026.12 기준</span>')

# guides.js 캐시 버전
h = h.replace('data/guides.js?v=20261212c', 'data/guides.js?v=20261213a')
open(HOME, 'w', encoding='utf-8').write(h)
print('done')
