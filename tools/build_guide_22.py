#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""오박사의 포켓몬고 허브 — 공략 22편 «분이벌레·비비용 18종 수집 완벽 가이드»

만드는 것
- guide/vivillon-scatterbug.html   (FAQ 섹션 + FAQPage/Article/BreadcrumbList JSON-LD 포함)
- data/guides.js 22편 항목 (허브 공략 탭에서도 읽힌다)
- 공략 1~21편 페이지의 '공략 22편' 표기·전체 목록·페이저 다시 맞추기
- guide/index.html · index.html 에 22편 카드 추가
- sitemap.xml 에 22편 URL 추가
- 16편(우정·비비용)의 패턴 이름을 한국판 표기로 바로잡고 22편 링크 상자 추가

실행: python3 tools/build_guide_22.py
      python3 tools/build_guide_22.py --check   (파일을 쓰지 않고 확인만)
"""
import argparse
import html as _html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import build_guide_static as B            # noqa: E402
import build_guide_static_18_21  # noqa: E402,F401  (18~21편을 B.GUIDES 에 올린다)

T = B.T
K = B.K
C = B.C
W = B.W
P = B.P

SLUG = 'vivillon-scatterbug'
NO = 22
BASE = 'https://pogo-obaksa.github.io'
UPDATED = '2026-12-16'
CSS_VER = '20261216b'

# ───────────────────────────────────────────── 18종 무늬 표
PATTERNS = [
    ('군도', 'Archipelago', '카리브해(푸에르토리코·도미니카공화국), 아프리카 남단'),
    ('대륙', 'Continental', '한국, 독일·폴란드 등 유럽 중부, 중앙아시아'),
    ('우아', 'Elegant', '일본 대부분(도쿄·오사카)'),
    ('정원', 'Garden', '영국·아일랜드·뉴질랜드'),
    ('황야', 'High Plains', '미국 서부, 멕시코 북부'),
    ('빙설', 'Icy Snow', '그린란드, 캐나다 북부, 스칸디나비아 최북부'),
    ('정글', 'Jungle', '콜롬비아 등 남아메리카 북부, 중앙아프리카, 동남아시아 일부'),
    ('마린', 'Marine', '스페인·포르투갈, 칠레, 그리스'),
    ('화원', 'Meadow', '프랑스·스위스 등 유럽 중서부'),
    ('모던', 'Modern', '미국 동부'),
    ('스콜', 'Monsoon', '대만, 일본 오키나와, 동남아시아'),
    ('오션', 'Ocean', '하와이, 갈라파고스 제도, 마다가스카르'),
    ('설국', 'Polar', '알래스카, 캐나다 동부, 남아메리카 최남단'),
    ('대하', 'River', '이집트, 남아프리카, 호주 남부'),
    ('모래바람', 'Sandstorm', '아랍에미리트·사우디아라비아 등 중동'),
    ('사바나', 'Savanna', '브라질, 우루과이, 호주 북부'),
    ('태양', 'Sun', '멕시코 남부, 중앙아메리카, 마다가스카르'),
    ('설원', 'Tundra', '아이슬란드, 노르웨이 일부, 일본 홋카이도'),
]

SECTIONS = [
    dict(id='summary', h='비비용 수집 세 줄 요약', html=(
        K('비비용 수집, 세 줄 요약', [
            '<strong>분이벌레는 야생에 나오지 않는다.</strong> 친구가 보낸 선물의 엽서를 핀으로 고정해야 그 지역 서브 메달이 차고, 3장을 채우면 조우가 열린단다.',
            '<strong>한 마리 더 볼 때마다 장수가 늘어난다.</strong> 첫 번째 3장, 두 번째 9장, 세 번째부터는 15장이란다.',
            '<strong>18종을 다 만들려면 사탕 2,250개.</strong> 파인열매와 벌레 메가진화를 같이 써야 끝이 보인단다.',
        ]) +
        '<p>비비용은 인분포켓몬이란다. 사는 지역의 기후와 풍토에 따라 날개 무늬가 달라져서, 한 마리로 끝나지 않고 열여덟 가지가 있단다. 그래서 이 수집은 포켓몬을 잡는 일이라기보다 <strong>세계 지도를 엽서로 채우는 일</strong>에 가깝단다.</p>'
        '<p>16편 「우정 레벨 경험치 극대화 &amp; 비비용 수집법」은 선물과 우정 레벨을 중심으로 친구 시스템을 다뤘단다. 이 글은 그중 <strong>엽서와 무늬 수집만</strong> 떼어 내서, 오늘 무엇을 눌러야 분이벌레가 나오는지 순서대로 정리했단다.</p>' +
        P('이 글에서 다루는 것', '엽서 핀을 어디서 누르는지, 서브 메달 3·9·15장 규칙, 조우를 남겨 두면 생기는 함정, 18종 사탕 계산, 루트 마테오로 해외 엽서 모으기, 그리고 열여덟 무늬와 지역 표란다.')
    )),
    dict(id='postcard', h='엽서 앨범과 핀 고정 — 어디서 누르나', html=(
        '<p>엽서는 선물에 붙어 온단다. 내가 포켓스톱이나 체육관에서 받은 선물에도, 친구가 보내온 선물에도 엽서 한 장이 붙어 있단다. 핀을 눌러 엽서 앨범에 넣으면 그 순간부터 그 지역 서브 메달이 올라간단다.</p>'
        '<p>중요한 건 <strong>선물을 열기 전</strong>이란다. 친구 선물은 열어 버리면 그 엽서를 앨범에 넣을 수 없단다. 내가 보낼 선물도 보내기 전에 핀을 눌러야 한단다.</p>' +
        T('엽서를 어디서 저장하나', ['엽서가 붙은 곳', '누르는 곳', '주의'], [
            ['친구가 보낸 선물', '선물을 열기 전에 핀', '한 번 열면 그 엽서는 저장할 수 없다'],
            ['내가 받은 선물(도구 가방)', '친구에게 보내기 전에 핀', '보낸 뒤에는 저장할 수 없다'],
            ['엽서 앨범', '프로필의 엽서첩 또는 도구 가방', '기본 350장, 상점 엽서 페이지로 50장씩 늘려 최대 1,000장'],
        ]) +
        '<p>엽서첩이 꽉 차면 새 엽서를 넣지 못한단다. 그래서 진도가 끝난 엽서는 미련 없이 지우렴. 핀을 풀어도 이미 쌓인 진도는 사라지지 않는다란다.</p>' +
        W('연 선물은 되돌릴 수 없다', '친구 선물은 열기 전, 내 선물은 보내기 전에 핀을 눌러야 한단다. 이 순서를 놓치면 그 엽서는 그냥 지나간단다. 하루 선물을 한 번에 열기 전에, 필요한 지역 엽서부터 핀을 찍는 습관을 들이렴.')
    )),
    dict(id='progress', h='서브 메달 — 3장 · 9장 · 15장의 규칙', html=(
        '<p>비비용 컬렉터 메달 안에는 지역별 서브 메달이 열여덟 개 있단다. 엽서를 핀 고정할 때마다 그 엽서의 포켓스톱이 속한 지역 서브 메달이 올라간단다.</p>' +
        T('같은 지역에서 한 마리 더 보려면', ['몇 번째 분이벌레', '필요한 엽서', '메모'], [
            ['첫 번째', '3장', '서브 메달이 처음 열리는 장수란다'],
            ['두 번째', '9장', '같은 지역 엽서를 9장까지 채운다'],
            ['세 번째부터', '15장마다', '한 마리 볼 때마다 15장이 새로 필요하단다'],
        ]) +
        '<p>조우로 만나는 분이벌레는 <strong>Lv.15에 개체값 하한 10/10/10</strong>이란다. CP는 189에서 211 사이로 나오니, 조우 화면에서 CP만 봐도 대략 알 수 있단다.</p>'
        '<p>내가 가진 선물의 엽서로 진도를 올리는 건 <strong>하루 두 장까지</strong>란다. 게임 도움말 기준이고, 세 장까지라고 적은 옛 글도 있으니 핀을 찍은 뒤 서브 메달 숫자가 올라갔는지 직접 확인하렴. 친구가 보낸 엽서에는 이 제한이 없어서, 하루 진도는 결국 친구 수가 결정한단다.</p>' +
        W('비비용이 사는 지역이 아니면 카운트되지 않는다', '세계 어디에나 비비용이 사는 건 아니란다. 같은 나라 안에서도 경계가 갈리니, 처음 받는 지역은 엽서 한 장을 고정해 어느 서브 메달이 올라가는지 먼저 확인하렴.')
    )),
    dict(id='trap', h='가장 많이 걸리는 함정 — 조우를 남겨 두면 진도가 멈춘다', html=(
        '<p>여기서 많이 걸리는 함정이 있단다. 서브 메달이 가득 차면 상태가 <strong>잡아보자!</strong>로 바뀌는데, 이때부터 엽서를 더 고정해도 다음 마리 진도가 쌓이지 않는다란다.</p>'
        '<p>조우를 열어 두고 잡지 않은 채로 엽서를 계속 모으면, 그 지역은 조우를 잡을 때까지 멈춰 있단다. 그래서 순서는 <strong>조우가 뜨면 먼저 잡고, 그다음 엽서를 모은다</strong>란다.</p>' +
        T('상황별로 이렇게', ['상황', '결과', '할 일'], [
            ['서브 메달이 가득 참', '메달이 잡아보자!로 바뀐다', '메달을 열어 분이벌레를 잡는다'],
            ['조우를 열어 두고 엽서를 더 고정', '그 지역 진도가 멈춘다', '잡기 전에는 그 지역 엽서를 고정하지 않는다'],
            ['조우에서 도망침', '조우는 사라지지 않는다', '메달에서 그 지역을 다시 눌러 연다'],
            ['같은 엽서를 다시 고정', '다시 세지 않는다', '새 엽서만 진도가 오른다'],
        ]) +
        P('핀을 풀어도 진도는 남는다', '엽서첩이 꽉 차서 엽서를 지워도, 이미 쌓인 서브 메달 진도는 그대로란다. 지워도 되는 건 <strong>진도가 끝난 엽서</strong>뿐이니, 이 구분만 기억하렴.')
    )),
    dict(id='candy', h='진화 사탕 — 한 마리 125개, 18종 2,250개', html=(
        '<p>분이벌레에서 분떠도리까지 사탕 25개, 분떠도리에서 비비용까지 100개란다. 그래서 한 마리에 <strong>125개</strong>, 열여덟 종이면 <strong>2,250개</strong>란다.</p>'
        '<p>진화할 때마다 사탕 1개씩 돌아오니 실제로 필요한 양은 2,214개쯤이란다. 그래도 만만한 숫자가 아니라서, 사탕을 불리는 방법을 같이 써야 한단다.</p>' +
        T('사탕을 불리는 방법', ['방법', '얼마나', '준비'], [
            ['파인열매', '잡기 사탕 2배', '가장 기본이란다'],
            ['은파인열매', '2배보다 조금 더, 포획률도 올라간다', '조우가 뜬 분이벌레에 아껴 쓰렴'],
            ['벌레 메가진화(메가독침붕·메가핫삼)', '메가레벨 3이면 사탕 +2, 사탕XL 확률 +25%', '메가에너지를 미리 모아 둔다'],
            ['사탕 2배 이벤트·스포트라이트', '2배', '이벤트 일정에서 날짜를 확인'],
        ]) +
        '<p>메가 보너스는 <strong>벌레 타입이 붙은 메가진화</strong>를 켜 두면 분이벌레를 잡을 때마다 사탕이 더 들어온단다. 메가독침붕과 메가핫삼이 대표적이고, 메가레벨이 3(맥스)이면 사탕 2개가 더 붙는다란다.</p>'
        '<p>메가레벨은 개체마다 따로 오르니, 사탕을 모으는 동안은 같은 메가를 꾸준히 진화시켜 레벨을 올려 두렴. 레벨이 낮아도 사탕 1개는 붙으니, 켜 두는 것만으로 이득이란다.</p>' +
        P('한 지역씩 끝내렴', '18종을 한꺼번에 벌이면 사탕이 여기저기 흩어진단다. 한 지역 3장에서 조우, 진화까지 끝내고 다음 지역으로 넘어가면 사탕이 모자라 멈추는 일이 적단다.')
    )),
    dict(id='mateo', h='루트 마테오로 해외 엽서 모으기', html=(
        '<p>해외 엽서는 친구만으로는 모으기 어렵단다. 이때 루트가 도움이 된단다. 루트 끝에 서 있는 마테오와 선물을 교환하면, 그 선물에 붙은 엽서를 내 앨범에 넣을 수 있단다.</p>'
        '<p>마테오가 가진 선물은 루트 시작 지점, 루트 끝 지점, 근처 포켓스톱, 그리고 다른 트레이너가 교환한 선물 중에서 고를 수 있단다. 먼 지역 엽서가 섞여 나오기도 해서, 해외 친구가 없을 때 한 칸을 채우는 통로가 된단다.</p>'
        '<p>교환은 <strong>하루 한 번</strong>이란다. 그리고 루트를 완료하기 전에 마테오에게 먼저 말을 걸렴. 완료를 누르면 마테오가 사라지는 경우가 있단다.</p>' +
        P('엽서는 교환한 선물에서 핀을 찍는다', '마테오와 교환해 받은 선물도 열기 전에 핀을 눌러야 한단다. 교환만 하고 그냥 열어 버리면 엽서는 앨범에 들어가지 않으니, 받자마자 핀부터 찍으렴.')
    )),
    dict(id='patterns', h='열여덟 무늬와 지역 — 게임 표기 그대로', html=(
        '<p>무늬 이름은 게임 표기 그대로 적었단다. 필요한 지역을 물을 때 영어 이름을 같이 적으면 훨씬 빨리 통한단다.</p>' +
        T('비비용 18종 무늬와 대표 엽서 지역', ['무늬', '영문', '대표 엽서 지역'], [
            [p[0], p[1], p[2]] for p in PATTERNS
        ]) +
        '<p>한국에서 받은 엽서는 대부분 <strong>대륙</strong>이란다. 울릉도 쪽 엽서는 우아로 잡히기도 하니, 받으면 한 장 고정해 어느 서브 메달이 올라가는지 확인해 보렴.</p>'
        '<p>일본처럼 한 나라에 여러 무늬가 섞인 곳도 있단다. 홋카이도는 설원, 오키나와는 스콜, 나머지 지역은 우아란다. 그래서 나라 이름만 보고 판단하면 어긋날 수 있단다.</p>' +
        W('국경과 무늬 경계는 다르다', '무늬의 경계는 나라 경계가 아니라 지역이란다. 같은 나라 친구에게 받은 엽서라도 사는 곳에 따라 다른 서브 메달이 올라가니, 정확히 알려면 한 장 고정해 확인하는 게 가장 빠르단다.')
    )),
    dict(id='plan', h='18종 완성 루틴 — 순서를 정해 두면 시간 문제', html=(
        '<p>순서를 정해 두면 18종은 시간 문제란다. 내가 쓰는 순서는 이렇단다.</p>' +
        T('18종 수집 순서', ['단계', '할 일', '포인트'], [
            ['0일', '컬렉터 메달에서 지도를 열어 필요한 무늬 3개를 고른다', '지도에서 지역을 먼저 확인한다'],
            ['1일부터', '친구 이름 뒤에 무늬 이름을 붙여 둔다', '어느 친구가 어느 지역인지 한눈에 보인다'],
            ['매일', '내 선물 엽서 2장과 친구 엽서를 핀 고정', '열기 전·보내기 전에 누른다'],
            ['지역마다', '3장에서 조우, 바로 잡고 9장, 그다음 15장', '조우를 남겨 두지 않는다'],
            ['사탕', '한 지역 진화를 끝내고 다음 지역으로', '파인열매와 벌레 메가를 같이 쓴다'],
            ['마무리', '개체값 좋은 것과 이로치만 남긴다', '이로치는 몸통만 하얗게 바뀐다'],
        ]) +
        '<p>지역을 고를 때는 <strong>내가 이미 많이 받는 지역</strong>부터 시작하렴. 국내 친구 엽서로 대륙을 먼저 끝내 두면, 그다음부터는 해외 엽서를 모으는 데만 집중할 수 있단다.</p>' +
        C([
            '친구 이름에 무늬 이름을 붙였다.',
            '내 선물 엽서는 하루 두 장까지만 인정되는 걸 확인했다.',
            '조우가 뜨면 먼저 잡는다.',
            '한 지역 3장, 9장, 15장 순서를 지킨다.',
        ])
    )),
    dict(id='vivillon', h='비비용 성능과 활용 — 수집이 본체인 이유', html=(
        '<p>비비용은 벌레·비행에 공격 176·방어 103·체력 190이란다. 최대 CP는 Lv.40 1,855, Lv.50 2,097이고, 파트너 거리는 1km라 사탕이 빨리 모인단다.</p>' +
        T('비비용 타입 상성', ['구분', '타입', '배율'], [
            ['약점', '바위', '2.56배 — 이중 약점이란다'],
            ['약점', '불꽃 · 전기 · 얼음 · 비행', '1.6배'],
            ['반감', '벌레', '0.625배'],
            ['반감', '풀 · 격투', '0.39배'],
            ['거의 무효', '땅', '0.24배 — 비행이 땅을 막는다'],
        ]) +
        '<p>기술은 바람일으키기·벌레의저항에 벌레의야단법석·제비반환·에너지볼·폭풍을 배운단다. 폭풍과 바람일으키기를 쓰면 비행 딜러로 쓸 수 있어서, 비행 파티가 얇을 때 한 자리 채우는 정도란다.</p>'
        '<p>레이드 1군은 아니고, 슈퍼리그에서도 내구가 낮아 1픽은 아니란다. 이 수집의 목적은 성능이 아니라 <strong>도감과 이로치</strong>란다. 이로치는 몸통만 하얗게 바뀌고 무늬는 그대로라, 무늬별 이로치까지 모으면 열여덟 마리가 또 생긴단다.</p>' +
        W('진화 장소를 바꿔도 무늬는 안 바뀐다', '무늬는 분이벌레를 잡은 지역에서 정해진단다. 나중에 다른 지역에서 진화해도 그대로니, 진화 버튼에 뜨는 무늬 아이콘을 보고 올리렴.')
    )),
    dict(id='check', h='엽서 핀 고정 체크리스트', html=(
        C([
            '친구 선물은 열기 전에, 내 선물은 보내기 전에 핀을 찍었다.',
            '내 선물 엽서는 하루 두 장까지만 진도가 쌓이는 걸 확인했다.',
            '조우가 뜬 지역은 먼저 잡고 다음 엽서를 모았다.',
            '한 지역 3장, 9장, 15장 순서를 지켰다.',
            '파인열매와 벌레 메가진화를 켜 두고 잡았다.',
            '루트 끝에서 마테오와 선물을 교환했다.',
            '엽서첩이 꽉 차면 진도가 끝난 엽서부터 지웠다.',
        ]) +
        '<p>비비용 수집은 하루에 몇 분이면 되는 일이란다. 선물을 열 때 핀을 한 번 더 누르는 습관만 들면, 열여덟 칸이 한 칸씩 차간단다.</p>'
    )),
]

FAQ = [
    ('분이벌레는 야생에서 나오나?',
     '나오지 않는다란다. 선물의 엽서를 핀 고정해 그 지역 서브 메달을 채우면 조우로만 만난단다. 조우 개체는 Lv.15에 개체값 하한 10/10/10이고, CP는 189에서 211 사이란다.'),
    ('내 엽서도 진도가 쌓이나, 하루 몇 장까지인가?',
     '쌓인단다. 다만 내가 가진 선물의 엽서는 하루 두 장까지만 인정된단다. 세 장까지라고 적은 옛 글도 있으니, 핀을 찍은 뒤 서브 메달 숫자가 올라갔는지 직접 확인하렴. 친구가 보낸 엽서에는 이 제한이 없단다.'),
    ('조우를 안 잡고 엽서를 더 모으면 어떻게 되나?',
     '그 지역 진도가 멈춘단다. 잡아보자! 상태에서는 엽서를 고정해도 다음 마리로 넘어가지 않으니, 조우가 뜨면 먼저 잡으렴.'),
    ('조우에서 도망쳤을 때는?',
     '메달 화면에서 그 지역을 다시 누르면 조우를 열 수 있단다. 놓친 조우가 사라지는 건 아니란다.'),
    ('같은 엽서를 다시 고정하면 다시 세지나?',
     '세지 않는다란다. 핀을 풀었다 다시 꽂아도 마찬가지고, 새 엽서만 진도가 오른단다. 대신 핀을 풀어도 이미 쌓인 진도는 사라지지 않으니, 엽서첩이 꽉 차면 진도가 끝난 엽서부터 지우렴.'),
    ('18종을 진화하려면 사탕이 얼마나 드나?',
     '한 마리에 125개, 열여덟 종이면 2,250개란다. 진화할 때 사탕 1개씩 돌아와 실제로는 2,214개쯤 든다. 파인열매와 벌레 메가진화, 사탕 2배 이벤트를 같이 써야 한단다.'),
    ('무늬는 진화하는 장소에 따라 바뀌나?',
     '바뀌지 않는다란다. 분이벌레를 잡은 지역에서 정해지고, 그 뒤에 어디서 진화하든 그대로란다.'),
    ('한국에서는 어떤 무늬를 모을 수 있나?',
     '국내 엽서는 대부분 대륙이란다. 울릉도 쪽 엽서는 우아로 잡히기도 한단다. 나머지 무늬는 해외 친구의 엽서나 루트 마테오가 가져온 엽서로 모아야 한단다.'),
]

TOOLS = [
    dict(tab='pokedex', label='분이벌레 도감 보기', desc='오박사의 한마디와 22편 링크까지', q='분이벌레'),
    dict(tab='pokedex', label='비비용 도감 보기', desc='종족값과 100% CP 확인', q='비비용'),
    dict(tab='events', label='이번 주 일정 보기', desc='사탕 2배·루트 이벤트 날짜', boss=''),
]

PAGE = dict(
    slug=SLUG,
    no=NO,
    emoji='🦋',
    title='분이벌레·비비용 18종 수집 완벽 가이드',
    kicker='엽서 3장에서 시작해 열여덟 무늬를 모으는 순서',
    summary='분이벌레는 야생에 없고, 선물 엽서를 핀으로 고정해야 만난단다.\n3장, 9장, 15장 규칙과 조우 함정, 사탕 2,250개 계산까지 한 장에 정리했단다.',
    tags=['비비용', '분이벌레', '엽서'],
    related=['friends-vivillon-xp', 'routes-zygarde-cells', 'stardust-candy-farming'],
    readMin=13,
    tools=TOOLS,
    sections=SECTIONS,
)


# ───────────────────────────────────────────── FAQ 붙이기
def esc(s):
    return _html.escape(s, quote=False)


def plain(s):
    s = re.sub(r'<br\s*/?>', ' ', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = (s.replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')
          .replace('&nbsp;', ' '))
    return re.sub(r'\s+', ' ', s).strip()


def faq_section():
    items = ''.join(
        '<details class="gfaq-item"><summary>%s</summary><div class="gfaq-a"><p>%s</p></div></details>'
        % (esc(q), esc(a)) for q, a in FAQ)
    return ('<section class="guide-sec" id="guide-%s-faq"><h2>자주 묻는 질문</h2>\n'
            '<p>검색창에 자주 올라오는 질문만 모았단다. 본문에서 설명한 내용을 한 번 더 짚어 둔단다.</p>\n'
            '%s\n</section>' % (SLUG, items))


def faq_node():
    return {
        '@type': 'FAQPage',
        '@id': '%s/guide/%s.html#faq' % (BASE, SLUG),
        'mainEntity': [
            {'@type': 'Question', 'name': plain(q),
             'acceptedAnswer': {'@type': 'Answer', 'text': plain(a)}}
            for q, a in FAQ
        ],
    }


def with_faq(src):
    """생성된 22편 HTML 에 FAQ 섹션·목차 항목·FAQPage 스키마를 넣는다."""
    # 1) 본문 끝(도구 안내 앞)에 FAQ
    idx = src.index('<section class="guide-tools"')
    close = src.rindex('</div>', 0, idx)
    src = src[:close] + faq_section() + src[close:]
    # 2) 목차 마지막 항목
    src = src.replace('</ol></nav><div class="guide-body">',
                      '<li><a class="guide-toc-link" href="#guide-%s-faq">자주 묻는 질문</a></li></ol></nav>'
                      '<div class="guide-body">' % SLUG, 1)
    # 3) JSON-LD @graph 에 FAQPage
    m = re.search(r'<script type="application/ld\+json">\s*(\{.*?\})\s*</script>', src, re.S)
    assert m, 'JSON-LD 없음'
    data = json.loads(m.group(1))
    graph = [g for g in (data.get('@graph') or []) if g.get('@type') != 'FAQPage']
    graph.append(faq_node())
    data['@graph'] = graph
    src = src[:m.start(1)] + json.dumps(data, ensure_ascii=False, indent=1) + src[m.end(1):]
    return src


# ───────────────────────────────────────────── 1~21편 다시 맞추기
PAGER_RE = re.compile(r'<nav class="guide-pager" aria-label="다른 가이드">.*?</nav>', re.S)
LIST_RE = re.compile(r'<section class="related-guides" aria-labelledby="related-title">.*?</section>', re.S)


def refresh_old_pages(check=False):
    report = []
    for no, slug, _emoji, _title, _kicker in B.ALL:
        if slug == SLUG:
            continue
        path = os.path.join(B.ROOT, 'guide', slug + '.html')
        with open(path, encoding='utf-8') as f:
            src = f.read()
        pager = B.pager_html({'slug': slug})
        alllist = B.all_list_html({'slug': slug})
        out, n1 = PAGER_RE.subn(lambda m: pager, src)
        out, n2 = LIST_RE.subn(lambda m: alllist, out)
        n3 = out.count('공략 21편')
        out = out.replace('공략 21편', '공략 22편')
        out = out.replace('styles.css?v=20261216a', 'styles.css?v=' + CSS_VER)
        report.append((slug, n1, n2, n3))
        if not check:
            with open(path, 'w', encoding='utf-8') as f:
                f.write(out)
    return report


# ───────────────────────────────────────────── 16편 보정 + 22편 링크
PATTERN_FIX = [
    ('<strong>제도</strong> Archipelago', '<strong>군도</strong> Archipelago'),
    ('<strong>빙하</strong> Icy Snow', '<strong>빙설</strong> Icy Snow'),
    ('<strong>해양</strong> Marine', '<strong>마린</strong> Marine'),
    ('<strong>목초지</strong> Meadow', '<strong>화원</strong> Meadow'),
    ('<strong>현대</strong> Modern', '<strong>모던</strong> Modern'),
    ('<strong>몬순</strong> Monsoon', '<strong>스콜</strong> Monsoon'),
    ('<strong>바다</strong> Ocean', '<strong>오션</strong> Ocean'),
    ('<strong>극지</strong> Polar', '<strong>설국</strong> Polar'),
    ('<strong>강</strong> River', '<strong>대하</strong> River'),
    ('<strong>모래</strong> Sandstorm', '<strong>모래바람</strong> Sandstorm'),
    ('<strong>툰드라</strong> Tundra', '<strong>설원</strong> Tundra'),
    ('<strong>고원</strong> High Plains', '<strong>황야</strong> High Plains'),
    ('<td>내 엽서</td><td>하루 2장까지만 진도가 쌓인단다</td>',
     '<td>내 선물 엽서</td><td>하루 2장까지만 진도가 쌓인단다</td>'),
    ('내가 받은 엽서는 하루 2장까지만 진도가 쌓인단다',
     '내가 가진 선물의 엽서는 하루 2장까지만 진도가 쌓인단다'),
    ('내가 받은 엽서는 하루 <strong>2장까지만</strong> 진도가 쌓인단다',
     '내가 가진 선물의 엽서는 하루 <strong>2장까지만</strong> 진도가 쌓인단다'),
]

LINK_BOX = ('<div class="gtip"><strong>18종을 처음부터 끝까지</strong>'
            '<p>엽서 핀을 어디서 누르는지, 3·9·15장 규칙, 조우를 남겨 두면 진도가 멈추는 함정, '
            '사탕 2,250개 계산은 22편에 따로 정리했단다. '
            '<a href="vivillon-scatterbug.html">분이벌레·비비용 18종 수집 완벽 가이드 →</a></p></div>')


def fix_guide_16(check=False):
    path = os.path.join(B.ROOT, 'guide', 'friends-vivillon-xp.html')
    src = open(path, encoding='utf-8').read()
    hits = []
    for old, new in PATTERN_FIX:
        if old in src:
            hits.append(old[:34])
            src = src.replace(old, new)
    anchor = '<div class="gwarn"><strong>분이벌레를 놓쳐도 된다</strong>'
    assert anchor in src
    if 'vivillon-scatterbug.html">분이벌레·비비용 18종 수집 완벽 가이드' not in src:
        src = src.replace(anchor, LINK_BOX + anchor, 1)
    if not check:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(src)
    return hits


# ───────────────────────────────────────────── 허브·첫 화면 카드
CARD_22 = '''        <a class="guide-card" href="vivillon-scatterbug.html">
          <span class="guide-card-top"><span class="guide-num">22</span><span class="guide-card-emoji" aria-hidden="true">🦋</span><span class="guide-read">13분</span></span>
          <span class="guide-card-title">분이벌레·비비용 18종 수집 완벽 가이드</span>
          <span class="guide-card-kicker">엽서 3장에서 시작해 열여덟 무늬를 모으는 순서</span>
          <span class="guide-card-summary">분이벌레는 야생에 없고, 선물 엽서를 핀으로 고정해야 만난단다. 3장·9장·15장 규칙과 조우 함정, 사탕 2,250개 계산까지 정리했단다.</span>
          <span class="guide-card-foot"><span class="guide-tags"><span class="guide-tag">#비비용</span><span class="guide-tag">#분이벌레</span><span class="guide-tag">#엽서</span></span><span class="guide-go">읽기 →</span></span>
        </a>
'''


def patch_guide_index(check=False):
    path = os.path.join(B.ROOT, 'guide', 'index.html')
    src = open(path, encoding='utf-8').read()
    before = src.count('공략 21편')
    src = src.replace('공략 21편', '공략 22편')
    src = src.replace('"numberOfItems": 21', '"numberOfItems": 22')
    # ItemList 마지막 항목 뒤에 22편 추가
    last = ('        { "@type": "ListItem", "position": 21, "name": "날씨 부스트 완벽 가이드 — 오늘 날씨로 무엇이 세지나", '
            '"url": "https://pogo-obaksa.github.io/guide/weather-boost.html" }\n')
    if '"position": 22' not in src:
        assert last in src, 'ItemList 21편 항목을 찾지 못했다'
        src = src.replace(last, last.rstrip('\n') + ',\n'
                          '        { "@type": "ListItem", "position": 22, "name": "분이벌레·비비용 18종 수집 완벽 가이드", '
                          '"url": "https://pogo-obaksa.github.io/guide/vivillon-scatterbug.html" }\n', 1)
    # ⑤ 매일 돌리기 섹션 끝(19편 카드 뒤)에 22편 카드
    if 'href="vivillon-scatterbug.html"' not in src:
        i = src.index('<a class="guide-card" href="rocket-balloon.html">')
        j = src.index('        </a>\n', i) + len('        </a>\n')
        src = src[:j] + CARD_22 + src[j:]
    src = src.replace('박스 검색어·버디 하트·루트 지가르데 셀·우정 경험치·알 부화에',
                      '박스 검색어·버디 하트·루트 지가르데 셀·우정 경험치·비비용 18종·알 부화에')
    if not check:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(src)
    return before


def patch_home(check=False):
    path = os.path.join(B.ROOT, 'index.html')
    src = open(path, encoding='utf-8').read()
    before = src.count('공략 21편')
    src = src.replace('공략 21편', '공략 22편')
    src = src.replace('초보·복귀용 공략 21편까지', '초보·복귀용 공략 22편까지')
    src = src.replace('<span class="hq-title">핵심 공략 21편</span>', '<span class="hq-title">핵심 공략 22편</span>')
    src = src.replace('판단을 21편에 나눠 정리했단다', '판단을 22편에 나눠 정리했단다')
    src = src.replace('> 21편</span>', '> 22편</span>')
    # 첫 화면 공략 카드 — 21편 카드 뒤에 22편
    if 'href="/guide/vivillon-scatterbug.html"' not in src:
        i = src.index('<a class="guide-card" href="/guide/weather-boost.html">')
        j = src.index('        </a>\n', i) + len('        </a>\n')
        card = CARD_22.replace('href="vivillon-scatterbug.html"', 'href="/guide/vivillon-scatterbug.html"')
        src = src[:j] + card + src[j:]
    src = src.replace('공략 허브에서 21편 전체 보기', '공략 허브에서 22편 전체 보기')
    if not check:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(src)
    return before


def patch_sitemap(check=False):
    path = os.path.join(B.ROOT, 'sitemap.xml')
    src = open(path, encoding='utf-8').read()
    loc = '%s/guide/%s.html' % (BASE, SLUG)
    if loc in src:
        return 'already'
    anchor = '''  <url>
    <loc>https://pogo-obaksa.github.io/guide/weather-boost.html</loc>
    <lastmod>2026-12-13</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
'''
    assert anchor in src, 'sitemap 에서 21편 항목을 찾지 못했다'
    block = '''  <url>
    <loc>%s</loc>
    <lastmod>%s</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
''' % (loc, UPDATED)
    src = src.replace(anchor, anchor + block, 1)
    if not check:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(src)
    return 'added'


def patch_guides_js(check=False):
    path = os.path.join(B.ROOT, 'data', 'guides.js')
    src = open(path, encoding='utf-8').read()
    if "slug: 'vivillon-scatterbug'" in src:
        return 'already'
    entry = B.js_entry(PAGE)
    tail = '  ];\n})();\n'
    assert src.rstrip().endswith('})();'), 'guides.js 끝 모양이 다르다'
    idx = src.rindex('  ];\n})();')
    src = src[:idx] + entry + '\n' + src[idx:]
    if not check:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(src)
    return 'added'


# ───────────────────────────────────────────── 실행
def main(argv=None):
    ap = argparse.ArgumentParser(description='공략 22편 생성')
    ap.add_argument('--check', action='store_true', help='파일을 쓰지 않고 확인만')
    args = ap.parse_args(argv)

    B.TOTAL = NO
    B.UPDATED = UPDATED
    B.GUIDES.append(PAGE)
    B.ALL = B.EXISTING + [(g['no'], g['slug'], g['emoji'], g['title'], g['kicker']) for g in B.GUIDES]
    B.BY_SLUG = {row[1]: row for row in B.ALL}

    page = with_faq(B.page_html(PAGE))
    page = page.replace('styles.css?v=20261216a', 'styles.css?v=' + CSS_VER)
    # 도구 카드 첫 두 개는 도감 상세로 바로 보낸다
    page = page.replace('<a class="guide-tool" href="/#pokedex"><span class="guide-tool-label">분이벌레 도감 보기</span>',
                        '<a class="guide-tool" href="/?tab=pokedex&amp;dex=664"><span class="guide-tool-label">분이벌레 도감 보기</span>')
    page = page.replace('<a class="guide-tool" href="/#pokedex"><span class="guide-tool-label">비비용 도감 보기</span>',
                        '<a class="guide-tool" href="/?tab=pokedex&amp;dex=666"><span class="guide-tool-label">비비용 도감 보기</span>')

    out = os.path.join(B.ROOT, 'guide', SLUG + '.html')
    print('22편 미리보기:', len(page), 'bytes')
    if args.check:
        print('  goals: FAQ' if 'gfaq-item' in page else '  FAQ 없음',
              '/ FAQPage' if 'FAQPage' in page else '/ FAQPage 없음',
              '/ 돋보기 검색 버튼' if 'data-site-search-open' in page else '/ 검색 버튼 없음')
        return 0

    with open(out, 'w', encoding='utf-8') as f:
        f.write(page)
    print('wrote', os.path.relpath(out, B.ROOT), os.path.getsize(out), 'bytes')

    rows = refresh_old_pages()
    print('1~21편 페이저·목록 갱신:', len(rows), '편')
    print('16편 보정:', fix_guide_16())
    print('guide/index.html: 공략 21편 표기', patch_guide_index(), '곳 교체')
    print('index.html: 공략 21편 표기', patch_home(), '곳 교체')
    print('sitemap:', patch_sitemap())
    print('guides.js:', patch_guides_js())
    return 0


if __name__ == '__main__':
    sys.exit(main())
