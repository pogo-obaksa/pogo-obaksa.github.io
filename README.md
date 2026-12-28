# 오박사의 포켓몬 백과사전 — 포켓몬고 허브 (프로토타입)

포켓몬고 트레이너용 **올인원 정적 웹앱**. 빌드 도구 없이 `index.html`을 열면 바로 동작하고,
Cloudflare Pages · Vercel · GitHub Pages 어디에나 **서버비 0원**으로 올릴 수 있습니다.

## 파일 구조

```
web/pokemongo-hub/
├── index.html            # 화면 구조(6개 탭 · 푸터 · 정책 링크 · 도감 상세 시트) + Pretendard 웹폰트
├── privacy.html          # 개인정보처리방침(독립 URL)
├── terms.html            # 이용약관(독립 URL)
├── disclaimer.html       # 면책조항(독립 URL)
├── purify.html           # 그림자 정화 판독기 — 육성 탭 패널을 링크 하나로 여는 단독 페이지 (카톡 오픈채팅·단톡봇용)
├── trade-cost.html       # 교환 별의모래 · 확정 반짝이 계산기 단독 페이지 (PR #12 의 /trade.html 과 다른 파일!)
├── iv.html               # 배틀리그 IV 순위 계산기 단독 페이지
├── sitemap.xml           # 검색·애드센스 봇용 사이트맵 (홈 1 + 공략 허브 1 + 공략 12 + 친구추가 1 + 정책 3 + 단독 도구 3 + 교환 1 + 이벤트 11 + 레이드 34 = 68 URL, 자동 생성)
├── guide/                # 공략 12편 개별 정적 페이지 (/guide/<slug>.html, 자동 생성)
├── raid/                 # 레이드 보스 33종 정적 페이지 (/raid/<보스id>.html) + 목록 (/raid/index.html, 자동 생성)
├── events/               # 이벤트 일정 허브(/events/ · 첫 화면 '오늘 꼭 챙길 이벤트' 카드 3장 + 자주 찾는 기능 칩, 표는 그 아래) · 월간 총정리(/events/2026-12.html) · 주요 이벤트 상세 페이지 (/events/<이벤트id>.html, 자동 생성)
├── styles.css            # 라이트 테마(스카이·민트·몬스터볼 레드) · 모바일 퍼스트 반응형
├── app.js                # 카운트다운·카운터·타입 상성·육성/IV 계산·도감 CP→IV 역산·PvP 티어·도감 검색·가이드 라우팅 + 한글 검색식 생성기·일정 맞춤 검색식 복사·보스 포획 CP·단톡방 요약 복사·레이드 카드 이미지 저장(PNG·캔버스)·타입별 TOP 5 이미지 저장(PNG)·웹 공유·파티 3마리 진단·레이드 인원 계산·이로치/이벤트 체크(localStorage)
├── data/  # events · raids · pokedex · cpm · catch-cp · raid-counters · pvp-tier · sprites · guides · evolutions · purify
│   ├── types.js          # 18타입 상성표 · 날씨 부스트
│   ├── events.js         # 일정 데이터 (여기만 고치면 일정이 갱신됩니다)
│   ├── raids.js          # 레이드 보스 · 추천 카운터 · 기술 데이터
│   ├── pokedex.js        # 한글 도감 데이터 1,024종 (자동 생성 파일)
│   ├── pokedex-forms.js  # 도감 폼 데이터 — 지역 폼·특수 폼 100종 (자동 생성 파일)
│   ├── evolutions.js     # 진화 계열·사탕·아이템·루어 조건 (자동 생성 파일, 포켓몬고 기준)
│   ├── cpm.js            # 레벨 1~50 CPM 테이블 (배틀리그 IV 순위 계산용)
│   ├── catch-cp.js       # 레이드 보스 '포획 CP' 보정 — 메가 보스의 기본 폼 도감번호 · 테오키스 4폼·영물 폼·알로라 폼 종족값
│   ├── raid-counters.js  # 보스별 추천 카운터 TOP 6 · 졸업 스킬 (pogoapi PvE 수치로 계산)
│   ├── pvp-tier.js       # 배틀리그 슈퍼 1500 · 하이퍼 2500 TOP 30 (PvPoke 랭킹 기준)
│   ├── purify.js         # 그림자 정화 판독기·교환 계산기 보조 데이터 (빠른 선택 · 메가 보유 종 · 대표 그림자 딜러 · 교환 별의모래 표)
│   ├── sprites.js        # 티어·카운터 한글 이름 → 도감번호 (아이콘 스프라이트 매핑)
│   ├── search-index.js   # 통합 검색 인덱스 (자동 생성 — tools/build_search_index.py)
│   └── guides.js         # 가이드 12편 본문(섹션·표·체크리스트·내부 이동 버튼)
├── assets/
│   ├── og-card-v3.png    # 링크 공유 대표 카드(og:image · 1200×630 PNG) — 네이버 카페 모바일 좌우 크롭 대비 안전 여백판
│   ├── og-purify.png     # 단독 도구 카드 1 — 그림자 정화 판독기 (og:image)
│   ├── og-trade-cost.png # 단독 도구 카드 2 — 교환 별의모래 · 확정 반짝이 계산기 (og:image)
│   ├── og-iv.png         # 단독 도구 카드 3 — 배틀리그 IV 순위 계산기 (og:image)
│   ├── og-card-v2.png    # 이전 카드(보존용) — 왼쪽 여백이 좁아 네이버 카페 앱에서 잘림, og 태그에서는 뺌
│   ├── og-card.png       # 이전 파일명 카드(보존용) — og 태그에서는 뺌
│   ├── og-obaksa.jpg     # 예전 썸네일(1024×1024 JPEG) — 보존용, og 태그에서는 뺌
│   ├── site-search.js    # 상단 돋보기 통합 검색 — 모든 페이지 공용(모달·키보드·검색은 이 파일 하나)
│   └── events/           # 시즌·메인 이벤트·GO패스 카드용 공식 배너 썸네일 160×160 JPEG (파일명 = 이벤트 id)
├── tools/build_pokedex.py # 도감 데이터 생성 스크립트 (pogoapi.net + PokeAPI → data/pokedex.js)
├── tools/build_dex_forms.py # 도감 폼 데이터 생성 스크립트 (pogoapi.net + trade-forms.js → data/pokedex-forms.js)
├── tools/build_evolutions.py # 진화 계열·조건 생성 스크립트 (pogoapi.net → data/evolutions.js)
├── tools/build_guide_pages.py # 공략 12편 → guide/*.html + sitemap.xml 생성 스크립트
├── tools/build_raid_pages.py # 레이드 보스 33종 → raid/*.html + 사이트맵 레이드 항목 생성 스크립트
├── tools/build_event_pages.py # data/events.js → events/*.html(허브·월간·이벤트별) + 사이트맵 이벤트 항목 생성 스크립트
├── tools/check_events_hub.py  # /events/ 첫 화면 검사 — 로컬 서버로 PC 1280·모바일 390 스크린샷, 콘솔 에러·가로 넘침·내부 링크
├── tools/check_hero_dates.py  # /events/ 히어로 카드가 날짜가 지나며 다음 일정으로 갈리는지 가짜 시계로 검사
├── tools/build_search_index.py # 통합 검색 인덱스 생성 (공략·도구·일정·레이드·도감 → data/search-index.js)
├── tools/patch_site_search.py  # 상단 돋보기 단추·스크립트를 모든 페이지에 넣기(두 번 돌려도 같음)
├── tools/jsdata.py       # data/*.js 의 리터럴을 Node 없이 읽는 작은 파서 (빌드 도구 공용)
├── tests/verify.py       # headless chromium 자동 검증(로직 + 폰트·테마 + 도감 + 제휴 배너 + 스크린샷)
├── preview_mobile.png    # 390×844 미리보기
├── preview_desktop.png   # 1280×800 미리보기
├── robots.txt
└── ads.txt
```

## 구현된 기능

| 탭 | 내용 |
|---|---|
| 📅 일정 | 한국 시간(KST) 고정 카운트다운(D-day · HH:MM:SS), 가장 임박한 일정 히어로 카드, **히어로 바로 아래 3갈래 입구**(지금 보스 카운터 · 포켓몬 도감 검색 · 배틀리그 티어/IV — 실시간 보스 스프라이트와 `지금 N개 · 예정 N개` 표시, 누르면 그 탭의 그 자리로 이동), **박스 정리 검색식**(3갈래 아래 · 누르면 바로 복사되는 칩 4종: 대량포획 0~2성 / 오늘 잡은 0~2성 / 꼬시레 0~2성 / 배틀리그 개체 — 모바일은 2×2 두 줄), 진행 중/곧 시작/지난 일정 분리, 전체·레이드·배틀리그·스포트라이트·맥스배틀·커뮤니티·이벤트 필터, 보스가 있는 일정·검색식이 어울리는 일정(스포트라이트·커뮤니티 데이·레이드·맥스배틀 데이· GO 배틀리그 로테이션)은 카드 안 복사 단추. **카드를(또는 카드의 `자세히 ›`) 누르면 상세 시트**가 열려 등장 포켓몬·핵심 보너스·한국 시간 일정·오박사 블로그 공략·보스 공략으로 이어집니다(카드 안 단추를 누를 때는 시트가 열리지 않고 그 단추만 동작, ESC·바깥 영역·닫기·뒤로가기로 닫힘). 카드 아이콘은 **주인공 포켓몬 공식 일러스트 → 공식 배너 썸네일(`assets/events/{id}.jpg`) → 사이트 자체 게임풍 아이콘(로드 실패·미공개 일정)** 순서로 채웁니다 |
| ⚔️ 카운터 | 보스 33종 선택(12월 로테이션 포함) → 복합 타입 약점(2.56배 포함)·날씨 부스트·**포획 CP(Lv.20 10/10/10~15/15/15 · 날씨 부스트 Lv.25 · 그림자 6/6/6 · 메가 보스는 기본 폼 종족값)**·단톡방 요약 복사(약점·포획 100% CP·추천 딜러 3마리, 링크에 카톡 유입 UTM `utm_source=kakao&utm_medium=share` + 그 보스 딥링크 `&boss=<id>` — 누르면 첫 보스가 아니라 그 보스 카운터가 바로 열림)·**레이드 요약 이미지 저장(PNG)**(외부 라이브러리 없는 `<canvas>` 1080폭·내용 높이 자동 — 보스명·등급 배지(5성/메가/그림자/맥스배틀)·추천 인원·약점(2.56/1.6배)·포획 100% CP(Lv.20·Lv.25)·추천 카운터 TOP 6 스프라이트와 졸업 기술, 맥스배틀 보스는 맥스 카운터, 맨 아래 `오박사의 포켓몬 백과사전` · `pogo-obaksa.github.io` 워터마크, 스프라이트 CORS 실패 시 도감번호 배지로·캔버스가 오염되면 그림 없이 다시 그려 저장, Web Share 지원 브라우저는 공유 시트로 카톡에 바로 보내기)·추천 카운터 TOP 6(메가·그림자·일반 구분, 졸업 스킬 노말/스페셜 한글명, 추정 DPS, 스프라이트 아이콘), **인원별 클리어 계산**(참여 인원 1~6·평균 레벨 30/40/50·날씨 부스트·프렌드 보너스 → 예상 클리어 시간과 “N명부터 가능 / M명이면 여유” 판정), 18타입 방어/공격 상성 계산기 |
| 📘 도감 | 1,024종 한글 도감 — 이름·부분일치·초성(ㄹㅈㅁ)·도감번호(`25`·`025`·`#025`·`0025`·`No.25`) 즉시 검색(정확한 번호·이름이 항상 맨 앞), 18타입 필터, 이로치 필터, **내 이로치 체크**(localStorage 저장·내 이로치 배지·모아보기), 상세 시트(이로치 토글·종족값 바·**100% 개체값 CP**(필드리서치 Lv.15·레이드·알 Lv.20·날씨 부스트 Lv.25·최대 Lv.50, Lv.40은 각주)·**CP→개체값 역산**(상황 4종 빠른 선택·레벨 직접 선택·바닥 IV 필터 → 같은 CP가 나오는 (공/방/체) 조합 수·IV % 범위·100% 판정, 조합 많으면 12개씩 더 보기)·파트너 거리·진화 사탕·엘리트 기술 ⓔ·약점/반감·내 이로치 체크·**배틀리그 IV 순위·육성 모래 계산으로 원클릭 이동**), **인게임 한글 검색식 생성기**(박사 보내기·커뮤니티데이 정리·배틀리그 0공격 등 프리셋 + 제외/등급/일수/개체값/CP 조건 조합 + 원클릭 복사) |
| 🏆 티어 | **타입별 레이드(PvE) 딜러 TOP 5** — 18타입 칩, 포켓몬 스프라이트·구분 배지(메가/원시/그림자/전설/일반)·졸업스킬(노말→스페셜, 레거시 표시)·딜 지수, 누르면 도감 상세로. 타입을 고르면 **`TOP 5 이미지 저장(PNG)`**(1080폭 · 하단 `오박사의 포켓몬 백과사전` · `pogo-obaksa.github.io` 워터마크 · 휴대폰 공유 시트). 배틀리그 인기 TOP 30 — 슈퍼리그 1500 / 하이퍼리그 2500 전환, 추천 기술(노말+스페셜 2개), PvPoke 카테고리 기반 역할, 약점·주의 카운터, 스프라이트 아이콘. **내 배틀 파티 3마리 약점 진단**(방어 약점 2마리 이상·자속 커버리지·주의할 상위 메타를 한글로) |
| ⚡ 육성 | 1~50레벨(0.5단위) 현재→목표, 일반/그림자(×1.2)/정화(×0.9)/럭키(모래 ×0.5) 별의모래·사탕·XL사탕 계산 + 구간별 상세표. 배틀리그 IV 순위 계산기(4,096조합 스탯 프로덕트 순위·상위 %·도달 레벨·CP·1위 개체값·상위 10개 조합). **그림자 정화 판독기**(이름·초성·도감번호 검색 + 빠른 선택 칩 6종 → 정화 후 IV·100% 백 배지·파트너 거리별 정화 비용, 레이드 카운터 TOP 6·PvP TOP 30·메가 보유 종을 겹친 그림자 유지/정화/보류 판정). **교환 별의모래·확정 반짝이 계산기**(친구 4단계 × 일반/특별 × 도감 등록/미등록 + 특별교환 50% 할인 토글 → 공식 표 값, 전체 표와 2026년 확정 반짝이 조건) |
| 📖 가이드 | 에버그린 공략 12편 — 1차 ① 별의모래·기술머신·XL사탕 투자 우선순위 ② 그림자 정화 vs 유지 ③ 메가진화 입문 & TOP 10 ④ 반짝반짝 교환 & IV / 2차 ⑤ 타입별 레이드 티어 TOP 10 ⑥ PvP 고배틀리그 입문 ⑦ 다이맥스·거다이맥스 맥스배틀 ⑧ GO패스 활용법 ⑨ 복귀 트레이너 1주차 ⑩ 별의모래·사탕 파밍 ⑪ 레이드 파티 & 보스 포획률 ⑫ 포켓코인 우선순위. 목록 카드 → 개별 글 구조, 목차·표·체크리스트·허브 내부 이동 버튼(도감·카운터·육성·일정), `#guide/<slug>` 해시 링크·`?guide=<slug>` 진입, GA4 `guide_view`, 타입 상성 기본기와 FAQ |

하단 푸터에 **개인정보처리방침 · 이용약관 · 문의 · 면책조항 · 소개** 모달이 들어 있습니다.
상단 헤더의 **「오박사의 포켓몬 백과사전」** 은 어느 탭·공략 글에서든 일정 탭 맨 위로 돌아가는 홈 버튼입니다(`#brand-home`).
상단 헤더 오른쪽 **돋보기(검색)** 는 모든 페이지에서 같은 통합 검색을 엽니다 — `Ctrl/⌘+K`·`/` 로도 열리고, 공략 22편·도구/계산기·레이드 보스 34종·이벤트 일정·한글 도감 1,124종을 한 입력창에서 찾습니다(초성 `ㅁㄹ`·도감번호 `150` 도 됨). 목록은 `data/search-index.js` 이고, 데이터가 바뀌면 `python3 tools/build_search_index.py` 로 다시 만듭니다.
링크 공유 카드는 `og:image` / `twitter:image` = `https://pogo-obaksa.github.io/assets/og-card-v3.png`(1200×630 PNG · `twitter:card=summary_large_image`)입니다. 홈·친구추가·공략 12편이 같은 카드를 씁니다. 이름을 바꾼 이유는 네이버 카페·카카오톡이 예전 `og-card.png`를 캐시해 두는 문제를 피하기 위해서입니다(카드를 다시 만들 때는 파일명을 `-v4`처럼 올려 주세요).

`og-card-v3.png`는 `tools/make_og_card.py`로 다시 뽑을 수 있습니다(`python3 tools/make_og_card.py assets/og-card-v3.png`). 네이버 카페 모바일 앱이 이 카드를 좌우·아래로 잘라 보여 주기 때문에(2026-11-30 사용자 스크린샷 대조 실측: 원본 1200×630 기준 x≈151~1197, y≈2~552만 보임) 모든 글자·로고는 **x 155~1045, y 30~540** 안전 영역 안에 두고(실제 배치는 왼쪽 시작 x=172, 글자 y 38~526), 오른쪽 오박사 일러스트도 끝이 x 1065를 넘지 않게 배치했습니다. 카드를 고칠 때는 이 안전 영역을 유지하세요.

### 모바일 우선 화면 정리 (2026-12)

탭을 열자마자 결과가 보이도록 네 탭을 이렇게 접었습니다. 네 곳 모두 **PC(≥760px)는 기존 배치**를 그대로 쓰고, 좁은 화면에서만 접힙니다.

- **카운터** — 모바일(`@media(max-width:759px)`)에서 `#tab-raids .boss-grid`를 가로 스크롤 한 줄(`flex-wrap:nowrap` · `overflow-x:auto` · 스냅)로. 그룹 라벨(`.boss-group-label`)은 바 안 구분 칩, 칩은 `flex:0 0 138px`. 고른 칩은 `selectBoss`의 `scrollIntoView({inline:'center',block:'nearest'})`로 시야 가운데로 오고, 세로 스크롤은 건드리지 않습니다.
- **도감** — 맨 위는 한 줄 콤팩트 바(`✨ 내 이로치 0/863종 · 0%` + «펼치기» → 세대별 달성률·백업/복원, `#st-toggle`/`#st-detail`), 그 아래 검색창·타입 필터·목록. 한글 검색식 생성기는 목록 아래 접힌 `<details id="sg-panel">`로 내렸습니다(허브 카드로 들어오면 자동으로 펼쳐집니다).
- **티어** — 상단 `#tier-mode` 서브탭 «인기 TOP 30»(기본) / «내 파티 진단». 기준 설명은 `details.finefold`로 접힘.
- **육성** — 상단 `#calc-switch` 계산기 칩 6종(강화 비용 · 배틀리그 IV · 그림자 정화 · 교환 계산 · 1시간 파밍 · 모자람 진단) 중 **하나만** 표시(`showCalc()`), 기본은 «강화 비용». 도감 상세·허브 카드·가이드에서 특정 계산기로 들어오면 `revealContaining()`이 그 칩을 먼저 켠 뒤 스크롤합니다. 각 계산기 하단 장문 설명은 `details.finefold`.

계산기를 늘리거나 순서를 바꿀 때는 `app.js`의 `CALC_KEYS` 배열과 칩·패널의 `data-calc-btn` / `data-calc` 값만 맞추면 됩니다.

## 일정 갱신 방법

`data/events.js`의 `EVENTS` 배열에 한 줄 추가하면 끝입니다.

```js
E('my-event', '이벤트 이름', '2026-12-20T10:00:00+09:00', '2026-12-27T20:00:00+09:00', 'event', {
  badge: '메인 이벤트', emoji: '🎄', priority: 40,
  pokemonId: 225,            // 주인공 포켓몬 도감번호 (선택 · 메가 폼은 PokeAPI 폼 번호 10076 등)
  icon: 'raid',              // 주인공도 배너도 없는 일정의 게임풍 아이콘 (raid·egg·gift·fireworks 등, 선택)
  desc: '카드에 보일 설명',
  tip: '한 줄 팁',
  featuredMons: [            // 상세 시트 '등장 포켓몬' (선택 · 카드를 누르면 열리는 창)
    { dex: 225, name: '딜리버드', shiny: true, role: '대량 발생' }
  ],
  bonuses: ['잡기 XP 2배'],   // 상세 시트 '핵심 보너스' (선택)
  blogUrl: 'https://blog.naver.com/seopp/…',            // 그 일정을 다룬 우리 블로그 글 (없으면 비움)
  guideSlug: 'go-pass-guide',                          // 사이트 안 공략 글 guide/<슬러그>.html (선택)
  tabLink: { href: 'raid/regidrago.html', label: '레지드래고 보스 공략' },  // 그 밖의 내부 페이지 (선택)
  source: 'https://leekduck.com/events/...'
}),
```

- 시각은 **반드시 `+09:00`(KST)** 을 붙입니다. 기기 시간대와 무관하게 계산됩니다.
- `category`: `raid` · `spotlight` · `max` · `community` · `event` · `gbl`(GO 배틀리그 로테이션)
- GO 배틀리그 주간 교체는 태평양 시간(PT) 13:00 고정이라 KST로는 **다음 날 06:00**입니다(PT+17시간).
  일정 카드에는 국제 배틀리그 공지의 리그·컵만 넣고, 컵 타입 제한은 `desc`·`tip`에 적습니다.
- `priority`: 히어로 카드 우선순위(높을수록 임박 이벤트로 잘 뽑힘)
- `pokemonId`: 있으면 카드 아이콘이 공식 일러스트로 바뀝니다(실패 시 `emoji` 폴백). 없으면 이모지 그대로.
- `thumb`: 시즌·메인 이벤트용 공식 배너 썸네일 경로(`assets/events/{id}.jpg`, 160×160).
- `icon`: 주인공도 배너도 아직 없는 일정(보스 미발표 레이드 데이·해치 데이·세부 미공개 메인 이벤트)에 쓰는 사이트 자체 아이콘 이름 — `index.html`의 `<symbol id="ico-…">`와 짝을 이룹니다.
- `featuredMons`·`bonuses`·`blogUrl`·`guideSlug`·`tabLink`: **카드를 누를 때 열리는 상세 시트**의 내용입니다. 넣은 것만 보이고, 없으면 그 칸이 통째로 빠집니다. `featuredMons`의 `dex`는 PokeAPI 도감번호(지역 폼·메가는 폼 번호 — 알로라 디그다 10105, 메가야도란 10071)이고 `shiny: true`일 때만 ✨ 배지가 붙습니다(이로치가 확인되지 않은 개체는 비웁니다). 도감에 있는 종은 칩을 누르면 도감 상세로 넘어가고, 메가·지역 폼은 누를 수 없는 칩으로 둡니다. `blogUrl`은 실제 글이 있을 때만 넣고, 없는 일정에 가짜 주소를 넣지 않습니다.

> 화면의 아이콘은 이모지를 쓰지 않습니다. 탭·필터·버튼은 `index.html` 상단의 **인라인 SVG 스프라이트**(`<symbol id="ico-…">`, `app.js`의 `uiIco()`)로 그리고, 포켓몬이 주인공인 자리는 PokeAPI 스프라이트/공식 일러스트를 씁니다.

## 도감 데이터 갱신

`data/pokedex.js`는 손으로 고치지 말고 스크립트로 다시 만듭니다.

```bash
python3 tools/build_pokedex.py [원본폴더]      # 기본: build/pokedex_src
```

- 원본: pogoapi.net(pokemon_stats·pokemon_types·current_pokemon_moves·shiny_pokemon·pokemon_buddy_distances·pokemon_candy_to_evolve) + PokeAPI(한국어 이름·기술명 CSV)
- 최대 CP는 15/15/15 기준 `floor((A+15)×√(D+15)×√(S+15)×CPM²÷10)` 로 화면에서 계산합니다.

## 진화 데이터 갱신

`data/evolutions.js`도 손으로 고치지 말고 스크립트로 다시 만듭니다. 도감 상세 시트의 「진화 과정」이 이 파일을 씁니다.

```bash
python3 tools/build_evolutions.py [원본폴더]   # 기본: build/pokedex_src
```

- 원본: pogoapi.net `pokemon_evolutions.json` — **포켓몬고에서 실제로 되는 진화만** 넣습니다(본가에만 있는 노라키→신비록·스라크→사마자르 같은 진화는 뺍니다).
- pogoapi 원본에 아직 없는 진화(예: 모으령→타부자고 = 모으령의코인 999개)는 스크립트 안 `MANUAL_GO` 에 적습니다.
- 사과 20개처럼 원본에 개수가 없는 아이템 수량은 `ITEM_QTY` 에 적습니다.

## 도감 폼 데이터 갱신 (지역 폼·특수 폼)

`data/pokedex-forms.js`는 손으로 고치지 말고 스크립트로 다시 만듭니다. `app.js`가 이 파일을 읽어
기본 종 바로 뒤에 폼을 붙이고, 도감 검색·상세·CP→IV 역산·진화 계열이 폼까지 이어집니다.

```bash
python3 tools/build_dex_forms.py               # data/pokedex-forms.js
python3 tools/build_dex_forms.py --list        # 만들 목록만 출력
python3 tools/build_dex_forms.py --check       # 지금 파일이 소스와 같은지 검사
python3 tools/build_dex_forms.py --verify-art  # 폼 그림(official-artwork) 주소 확인
python3 tools/build_recommended_moves.py       # 폼 '추천 졸업스킬'까지 같이 굽습니다
python3 tools/check_recommended_moves.py       # 폼 포함 전수 검사
```

- 담는 폼: 지역 폼(알로라·가라르·히스이·팔데아) + 종족값·타입·진화·전용 기술이 기본 종과 다른 특수 폼.
  의상·안농 글자·무늬만 다른 폼(비비용·사철록·메테노 색 등)은 넣지 않습니다.
- 스크립트 안 `SPECIAL` 표가 특수 폼 목록이고, `ADD_CHARGED` 는 pogoapi 기술 목록에 빠진 전용기
  (시간의포효·공간절단·메테오드라이브·섀도레이·프리즈볼트·콜드플레어·거수참·거수탄)를 더합니다.
- 새 폼은 `SPECIAL` 에 `(기본 종, pogoapi 폼 이름, PokeAPI 폼 번호, 화면 이름, 이름표, 폼 종류)` 한 줄로 넣고 다시 굽습니다.
- 폼 그림은 PokeAPI `official-artwork/{폼 번호}.png` 를 쓴다. 기본 CDN 이 403 을 주는 파일은 `ART_HOST` 에 미러를 적습니다.

## 교환 목록 데이터 갱신 (폼·의상·배경)

`/trade.html` 의 선택지 세 파일은 손으로 고치지 말고 스크립트로 다시 만듭니다.
원본은 포켓몬고 인게임 에셋 공개 저장소(PokeMiners/pogo_assets)입니다.

```bash
python3 tools/build_trade_forms.py --refresh      # data/trade-forms.js  (지역폼·메가·거다이맥스·합체·안농·비비용 등)
python3 tools/build_trade_costumes.py --refresh   # data/trade-costumes.js (의상 + 암컷(g2) 아이콘 목록)
python3 tools/build_trade_themes.py --refresh     # data/trade-themes.js  (스페셜·로케이션 배경)
python3 tools/build_trade_forms.py --check        # 규칙 검사(이름 겹침·형식)
```

- 아이콘은 같은 저장소의 두 폴더를 **합쳐서** 봅니다. 최근(2025~2026) 의상은 `Images/Pokemon - 256x256/…` 에만 있습니다
  (예: 고글 쓴 파이리 = `pm4.fGOGGLES_2026.icon.png`).
- 꼬리표 → 한글 이름 표는 `tools/trade_assets.py` 의 `COSTUME` · `FORM` 에 있습니다. 새 이벤트 의상이 생기면 여기에 한 줄 추가하고 다시 굽습니다(표에 없는 꼬리표는 `unknown_suffixes()` 가 알려 줍니다).
- 배경의 `ch`(그림이 있는 높이 비율)·`dark`·`tint` 는 스크립트가 그림을 재서 채웁니다. 같은 스크립트가 배경 고르기 판에 쓸 썸네일 `assets/trade-bg/{id}.webp`(256px, 75장 약 660KB)도 함께 굽고, `data/trade-themes.js` 의 `t` 에 그 경로를 넣습니다 — 배경을 새로 넣으면 썸네일까지 같이 커밋하세요(`--check` 가 빠진 썸네일을 잡습니다).
- 캐시는 `tools/cache/` 에 남습니다(아이콘 목록 JSON · 배경 PNG). `--refresh` 없이 돌리면 캐시로만 다시 굽습니다.

### 전체 배경(교환표 종이) 테마 6종 · 랜덤 뽑기 · 오박사 워터마크

PNG 바닥 전체에 까는 테마 6종은 `js/trade.js` 의 `SHEETS` 에 있습니다.

- **그림 바닥 3종** — `메가 올스타즈`(`assets/trade-sheet-mega-allstars.webp`) · `메가뮤츠 사이코`(`assets/trade-sheet-mega-mewtwo.webp`) · `메가레쿠쟈 스카이`(`assets/trade-sheet-mega-rayquaza.webp`).
  시안 작업(`work-trade-concepts/`, 2026-12-09)에서 PokeAPI 일러스트 고스트 합성·스크림·비네트까지 끝낸 1200×1100 완성본을 webp(q84, 38~70KB)로 줄여 넣었습니다.
  `paintSheet()` 가 폭에 맞춰 깔고 남는 위아래는 같은 밤색(`#02030A`)으로 채우며, 그림은 그 테마가 처음 뽑힐 때 받습니다(자기 사이트 그림이라 캔버스가 오염되지 않음).
- **브라우저가 그리는 3종** — `오박사 연구소`·`스타더스트 나이트`·`포켓볼 클린`. 바탕 그라데이션·모눈·별·몬스터볼 선·글자색(`ink`)을 함께 들고 있어서, 어두운 테마에서도 제목과 카드 이름이 읽힙니다.

고르는 버튼은 없습니다 — 랜덤 뽑기 하나뿐입니다.

- `drawSheet(prev)`: 여섯 중 **직전 것만 빼고** 하나를 뽑습니다.
- `rollSheet()`: 뽑은 테마를 `state.sheet` 에 넣고 이름표(`현재 배경 · 🔮 메가뮤츠 사이코`)·캔버스를 바로 바꿉니다.
- 들어올 때(`init`) 한 번, `#tl-sheet-roll`(`🎲 다른 배경 뽑기`)을 누를 때마다 다시 뽑습니다. **한 마리 넣을 때마다 바뀌지는 않습니다.**
- `localStorage` 에는 마지막으로 뽑힌 테마(`sheet`)만 남기고, 다음에 열면 그것과 다른 테마가 뽑힙니다. 1,200px PNG 내보내기·`toDataURL` 은 그대로입니다.
- 회귀 검사는 `tools/check_trade.py` 가 합니다 — 고정 선택 버튼이 없는지, 40번 뽑아 여섯이 다 나오고 연달아 같은 게 안 나오는지, 어두운 테마에서 제목 대비가 서는지, 새로고침하면 다시 뽑히는지, 그림 바닥 위에서도 PNG 저장이 되는지.

오박사 워터마크 그림은 `assets/trade-sheet-obaksa.png` 이고, 저장소가 이미 쓰는 오박사 일러스트(`assets/og-obaksa.jpg`)에서
선만 추려 흰색+알파로 굽습니다 — 테마 색은 브라우저가 `source-in` 으로 입히므로 그림 한 장이면 됩니다.

```bash
python3 tools/make_trade_sheet_obaksa.py   # assets/trade-sheet-obaksa.png 다시 굽기
```

같은 사이트 안의 그림이라 캔버스가 오염되지 않습니다(`toDataURL`·`getImageData` 그대로).
워터마크는 `globalAlpha` 0.085(연구소)·0.10(나이트)로만 깔아 글씨 가독성을 해치지 않습니다.


## 이미지(스프라이트·일러스트) 호스트

포켓몬 이미지는 모두 같은 저장소(PokeAPI/sprites)에서 받아 오는데, 국내 PC 네트워크에서
`raw.githubusercontent.com` 이 막히는 사례가 있어 **기본 호스트를 jsDelivr CDN 으로 두었다.**

- 기본: `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/…` (`app.js` 의 `CDN_HOST`)
- 폴백: 이미지 로드가 실패하면 `__spriteFallback()` 이 같은 경로를
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/…` 로 **1회만** 바꿔 재시도하고,
  그마저 실패하면 각 자리의 기존 폴백(이모지 · 👾 · 숨김)이 동작한다.
- 도감 카드의 이로치 이미지는 `data-alt-src` 로 일반 일러스트가 준비돼 있어
  CDN → raw → 일반 일러스트 → raw 순으로 내려간다.
- `index.html` 의 `styles.css?v=…` · `app.js?v=…` 는 파일을 고칠 때마다 같이 올려
  PC 브라우저 캐시를 확실히 비운다.

## 배포 (서버비 0원)

### 1) Cloudflare Pages — 가장 빠름
1. Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Upload assets**
2. `web/pokemongo-hub` 폴더를 통째로 업로드 → Deploy
3. `https://<프로젝트>.pages.dev` 주소가 바로 발급됩니다.
4. 커스텀 도메인은 **Custom domains → Set up a domain** 에서 `.com` 도메인 연결(무료 SSL 자동).

### 2) Vercel
```bash
npx vercel web/pokemongo-hub --prod
```
(프레임워크 없음 / Output Directory: `./` 로 두면 정적 파일 그대로 배포됩니다.)

### 3) GitHub Pages — 현재 운영 방식
**운영 주소: <https://pogo-obaksa.github.io/>** (저장소 `pogo-obaksa/pogo-obaksa.github.io`, `main` / 루트)

```bash
# 이 폴더에서 배포 대상만 골라 루트 저장소로 복사 후 푸시
sh repos/deploy-pokemongo-hub.sh
```

- 배포 대상: `index.html` · `styles.css` · `app.js` · `data/` · `assets/` · `robots.txt` · `ads.txt` · `.nojekyll` · `README.md`
  (`tests/`, `tools/`, 스크린샷 `*.png` 은 올리지 않습니다.)
- 예전 주소 `https://pogo-obaksa.github.io/pokemongo-hub/` 는 같은 내용을 복사해 두지 않고,
  **루트 주소로 즉시 넘기는 리다이렉트 전용 페이지**(`index.html` · `404.html`, 쿼리·해시 유지)만 둡니다.
  그래서 이미 공유된 예전 링크(예: `.../pokemongo-hub/#guide/shadow-purify`)도 새 주소의 같은 글로 이동합니다.
- 애드센스는 루트 주소만 심사하므로 이 구조가 필요합니다.

## 제휴 배너 (쿠팡 파트너스 · 겜스고)

광고 자리 4곳은 애드센스 플레이스홀더 대신 **실제 제휴 배너 카드**로 채워져 있습니다.
위치·순서는 `index.html`의 `div.promo-slot` 4곳이며, 쿠팡 ↔ 겜스고를 교차 배치했습니다.
`app.js`의 `ENABLE_AFFILIATE_BANNERS = true`(2026-12-28 사용자 지시로 ON)일 때 채워지고, `false`면 슬롯째 지워집니다.

| 슬롯(`data-slot`) | 위치 | 제휴사 |
|---|---|---|
| `events-top` | 일정 탭 · 필터 칩 아래 | 쿠팡 파트너스 |
| `raids-bottom` | 카운터 탭 · 보스 패널 아래 | 겜스고 |
| `guide-mid` | 가이드 본문 중간 | 쿠팡 파트너스 |
| `guide-bottom` | 가이드 본문 하단 | 겜스고 |

- 링크: 쿠팡 파트너스 `https://link.coupang.com/a/iYJYCkpdYW` (포고플 포켓몬고 오토캐치 상품) · 겜스고 `https://www.gamsgo.com/partner/cYpzj`
- 모든 제휴 링크는 `target="_blank" rel="noopener noreferrer nofollow sponsored"` 를 유지합니다.
- 클릭은 GA4(`G-HXJPTGF30R`) `partner_click` 이벤트로 기록됩니다 — `{ partner: 'coupang'|'gamsgo', slot: '…' }`
  (배너 `a` 의 `data-partner` / `data-slot` 값을 그대로 씁니다. 배너를 추가·교체하면 이 두 속성만 맞춰 주세요.)
- **쿠팡 파트너스 고지 문구**(`.promo-note`)는 쿠팡 배너마다 반드시 남겨야 합니다:
  `이 배너는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.`
- 문구·이미지는 외부 이미지 요청 없이 CSS·텍스트만 씁니다(로드 실패·겹침 위험 없음, 라이트 테마 유지).

## 공략 12편 개별 페이지 (`guide/*.html`)

공략 본문은 `data/guides.js` 한 곳에만 있고, 배포용 정적 페이지와 사이트맵은 그 데이터에서 생성합니다.

```bash
# guides.js 를 고친 뒤에는 항상 다시 생성 (guide/*.html 12개 + sitemap.xml 16 URL)
LD_LIBRARY_PATH=/workspace/scratch/sysroot/usr/lib/x86_64-linux-gnu python3 tools/build_guide_pages.py
```

- 실제 앱(app.js)으로 각 글을 렌더한 뒤 버튼을 링크로 바꿔 저장하므로, 화면과 글이 어긋나지 않습니다.
- 각 페이지에는 고유 `<title>`·`meta description`·`canonical`·애드센스 스크립트·JSON-LD(Article+Breadcrumb)·
  헤더/푸터·**자바스크립트 없이도 읽히는 본문 전체**·목차 앵커·이전/다음 글·공략 12편 목록이 들어갑니다.
- 허브의 공략 카드는 `<a href="guide/<slug>.html">` 이라 자바스크립트가 없어도(그리고 새 탭 클릭에도) 열립니다.
  허브 안에서는 클릭을 가로채 `#guide/<slug>` 해시로 바로 열리므로 기존 동작은 그대로입니다.
- 문의처: `privacy.html`·`terms.html`·`disclaimer.html` 3개 정책 문서에 운영자 이메일 **redfilm24@gmail.com** 이 명시돼 있습니다.

## 레이드 보스 33종 개별 페이지 (`raid/*.html`)

레이드 탭의 보스 데이터(`data/raids.js`)는 앱 안에서만 그려져서, "테오키스 약점" 같은 검색어로 잡힐 주소가 없었습니다.
그래서 보스 33종마다 정적 페이지를 만들어 약점·날씨 부스트·포획 CP·추천 카운터 TOP 6을 글과 표로 담습니다.

```bash
# data/raids.js · data/raid-counters.js 를 고친 뒤에는 항상 다시 생성 (raid/*.html 34개 + sitemap.xml 51 URL)
python3 tools/build_raid_pages.py

# 생성 결과를 배포 전에 검사 (제목·설명·canonical·JSON-LD·내부 링크·사이트맵)
python3 tools/build_raid_pages.py --check
```

- 읽는 데이터: `data/raids.js`(BOSSES·COUNTERS·MAX_TIPS) · `data/raid-counters.js`(보스별 TOP 6) ·
  `data/pokedex.js`(종족값) · `data/types.js`(18타입 상성표) · `data/cpm.js`(CPM) · `data/sprites.js`.
  `tools/jsdata.py` 가 이 JS 파일들의 리터럴만 해석하므로 Node 없이 돌아갑니다.
- `data/raid-counters.js` 에 없는 보스는 `app.js` 의 `computeCounters()` 와 같은 규칙(약점 타입별 2마리 → 배율순 채우기)으로 계산합니다.
- 포획 CP 는 게임 공식 `floor((A+IVa)·√(D+IVd)·√(S+IVs)·CPM²/10)` 으로 계산합니다. 레이드 포획은 Lv.20(날씨 부스트 Lv.25),
  개체값 하한은 일반 10/10/10 · 그림자 6/6/6 이고, 메가·다이맥스 레이드에서 잡히는 기본 종의 종족값을 씁니다.
  이 계산값은 pogoapi.net 이 공개한 레이드 보스 CP 범위와 30종에서 일치하는 것을 확인했습니다(나머지 3종은 공개값 없음).
- `/raid/index.html` 은 보스 33종 목록(진행 중 · 곧 시작 · 지난)입니다. 허브 푸터와 `guide/raid-catch-party.html` 에서 링크합니다.

## 애드센스 붙이기 (추후)

1. 애드센스를 함께 쓰려면 `index.html`에 남는 자리를 새로 만들어 `<ins class="adsbygoogle">` 코드를 넣습니다.
2. `ads.txt`에 발급받은 `google.com, pub-XXXXXXXX, DIRECT, f08c47fec0942fa0` 한 줄을 넣습니다.
3. 심사 전 확인: `개인정보처리방침` · `이용약관` · `면책조항` 이 각각 독립 URL로 열려야 하고,
   문의처에는 운영자 이메일(redfilm24@gmail.com)과 블로그·인스타그램 채널이 함께 적혀 있습니다.

## 홈 대표 제목 (GA4)

- 홈(첫 화면)의 제목은 `index.html`의 `<title>` **한 곳에서만** 정합니다. `app.js`는 이 값을 `HOME_TITLE`로 읽어 홈 화면 제목에 그대로 씁니다.
- 새 기능 이름을 홈 제목 뒤에 덧붙이지 마세요. 11-30 배포 뒤 PR #6·#7이 기능 이름을 덧붙이면서 GA4 '페이지 제목'에서 홈 조회수가 여러 줄로 갈라졌습니다(2026-12-03 통일). 새 기능은 `description`·`keywords`·해당 탭 제목·개별 페이지(`/guide/*`, `/raid/*`) 제목에 적습니다.
- 첫 `page_view`의 제목은 `gtag('config', 'G-HXJPTGF30R', { page_title: document.title })`로 고정합니다. 공략을 열며 `document.title`이 바뀌어도 홈 조회수가 다른 제목으로 새지 않습니다.
- 탭·공략 가상 `page_view`의 제목은 그대로 탭별로 나뉩니다(`레이드 카운터 | …`, `GUIDE 02 · …`).

## 단독 도구 페이지 (`/purify.html` · `/trade-cost.html` · `/iv.html`)

카톡 오픈채팅방·단톡봇에 **링크 하나만 던져도 그 계산기 화면이 바로 열리게** 육성 탭 계산기 셋만 떼어 낸 페이지입니다.

- `body[data-standalone="purify|trade|iv"]` 가 있으면 `app.js` 의 `boot()` 이 그 계산기 **하나만** 깨우고 일정·카운터·도감·티어 초기화는 건너뜁니다(홈 전용 요소가 없어도 오류 없이 뜨게). 계산 로직은 홈과 같은 함수를 그대로 씁니다.
- 안쪽 패널 마크업(아이디·`data-*`)은 `index.html` 의 `#purify-panel`·`#trade-panel`·`#iv-panel` 과 **같은 것**입니다. 한쪽을 고치면 다른 쪽도 맞춰 주세요(패널 제목 줄만 단독 페이지에서 뺐습니다 — 페이지 `h1` 이 대신합니다).
- 각 페이지는 전용 `<title>`·`description`·`og:title`·`og:description`·`og:url`·`canonical`·`og:image` 를 갖습니다. 카톡에 붙이면 그 도구 전용 미리보기 카드가 뜹니다(카드 그림은 `assets/og-*.png`).
- 홈 육성 탭의 각 패널 위에는 **`단독 링크 복사`·`새 창으로 열기`** 줄이, 일정 탭 `그 밖에 바로 쓰는 도구` 아래와 푸터에는 세 페이지 바로가기가 있습니다.
- `qa/gen_solo_pages.py`(패널을 홈에서 뽑아 페이지 생성) · `qa/gen_og_tools.py`(공유 카드 PNG) · `qa/solo_check.py`(390/1280 검증) 는 확인용이라 `qa/` 와 함께 커밋하지 않습니다.
- ⚠️ 교환 계산기의 단독 주소는 **`/trade-cost.html`** 입니다. PR #12 의 교환 목록 이미지 생성기 `/trade.html` 은 애드센스 승인 전까지 머지하지 않으므로 건드리지 않습니다.

## 검증

```bash
# 필요: python3 + playwright(chromium)
python3 tests/verify.py
```

- 타입 배율(2.56 / 1.6 / 0.625 / 0.391), 육성 비용(1→40 = 모래 270,000·사탕 304 / 40→50 = 모래 250,000·XL 296),
  KST 변환·카운트다운, 보스별 약점·카운터, 도감 검색(리자몽·피카·ㄹㅈㅁ·149·#006)·타입/이로치 필터·상세 시트·이로치 토글,
  5개 탭 렌더, 일정 카드 포켓몬 일러스트, 제휴 배너 4곳(링크·rel·고지 문구·`partner_click`),
  가이드 12편(목록·개별 글·본문 3,000자 이상·표 2개 이상·체크리스트·내부 이동 버튼 3개·해시/쿼리 진입·`guide_view`),
  공략 정적 페이지 12개(고유 title·description·canonical·애드센스·JSON-LD·자바스크립트를 끈 상태의 본문 3,000자·표·목차 앵커·12편 상호 링크),
  `sitemap.xml` 16개 URL, 정책 3개 문서의 운영자 이메일,
  타입별 티어표(18타입 표 18행, TOP 10 표 4개 각 10행),
  모바일/데스크톱 가로 넘침, Pretendard 웹폰트 로드와 라이트 테마 기본값까지 자동 검사합니다.

```bash
# 이 환경에서 chromium 이 libnspr4 를 못 찾을 때
LD_LIBRARY_PATH=/workspace/scratch/sysroot/usr/lib/x86_64-linux-gnu python3 tests/verify.py
```

## 서체

본문은 **Pretendard**(가변 폰트, jsDelivr CDN)를 쓰고, CDN이 막히면 기기 기본 한글 폰트로 자연스럽게 떨어집니다.
숫자(카운트다운·비용)는 같은 서체의 tabular 숫자로 맞춰 폭이 흔들리지 않습니다.

## 참고

- 팬메이드 비공식 도구입니다. Pokémon / Pokémon GO 상표권은 Nintendo · Creatures Inc. · GAME FREAK inc. · Niantic, Inc.에 있습니다.
- 일정·배율은 공개 자료를 한국 시간으로 정리한 참고값이며, 게임 내 수치가 우선합니다.
