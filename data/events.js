/* =========================================================
   오박사의 포켓몬 백과사전 — 일정 데이터 (한국 시간 KST 기준)
   기준 확인일: 2026-12-29 (leekduck.com/events/ · pokemongohub.net 및 각 이벤트 상세 페이지·공식 공지 대조)
   - 모든 시각은 한국 표준시(+09:00) 고정값입니다. 기기 시간대와 무관하게 동작합니다.
   - desc·tip 은 사이트 말투와 같이 태초마을 오박사 말투(~단다·~란다·~구나·~하렴·~보렴·~자꾸나)로 쓴다.
     일반 반말(~야·~어·~나와·~사라져·~올라가·~열려)과 존댓말·'~다네'는 쓰지 않는다.
   - 모바일에서 문장이 뭉치지 않도록 문장 사이에 \n 을 넣는다(CSS white-space: pre-line).
   - 이벤트가 추가/변경되면 이 파일만 고치면 됩니다.
   category: raid | spotlight | max | community | event | gbl
     gbl 은 GO 배틀리그 로테이션 카드입니다. 배틀리그 주간 교체는 태평양 시간(PT) 13:00 고정이라
     한국 시간으로는 다음 날 06:00 입니다(PT+17시간) — 시즌 개막·레이드 교체와 같은 시각입니다.
   pokemonId: 이벤트 주인공 포켓몬 도감번호. 있으면 카드 아이콘이 공식 일러스트로 바뀌고,
              로드에 실패하면 emoji 로 자동 폴백합니다. 메가 포켓몬은 PokeAPI 폼 번호
              (메가메타그로스 10076 · 메가야도란 10071 · 메가픽시 10278)를 씁니다.
   boss: 카운터 탭(data/raids.js)의 보스 id. 넣으면 일정 카드에 '⚔️ 추천 카운터 보기' 단추가 붙어
         그 보스로 바로 넘어갑니다. 카운터 탭에 없는 보스면 단추를 달지 않습니다.
   searchPreset: 이 일정에 맞춘 '박스 정리 검색식' 복사 단추를 카드에 다는 값(선택).
         - 문자열이면 app.js 의 ES_PRESETS 카드 id('bulk' · 'today' · 'cd' · 'pvp')
         - 객체면 { base: 'clean'|'today'|'low'|'pvp', species: '꼬시레', label: '꼬시레 0~2성' }
           base 'low' 는 그 이벤트 주인공 한 종만 0~2성으로 골라내고, 전설·환상·울트라비스트는
           빼지 않습니다(전설 레이드에서 정작 잡은 개체가 걸러지면 안 되기 때문).
         - 이미 끝난 일정에는 단추를 달지 않습니다.
   featuredMons: 상세 시트에 띄울 등장 포켓몬 목록(선택).
         [{ dex: 771, name: '해무기', shiny: true, role: '첫 등장 · 3성 레이드' }, …]
         dex 는 PokeAPI 도감번호(지역 폼·메가는 폼 번호 — 알로라 디그다 10105, 메가야도란 10071)
         로 스프라이트를 부르고, shiny 가 true 일 때만 ✨ 배지를 붙인다.
         이로치가 확인되지 않은 개체는 shiny 를 비운다(없는 이로치를 만들지 않는다).
         group 을 넣으면 상세 시트가 그 이름으로 묶어 소제목을 붙인다
           — '포켓스톱' · '야생' · '1성 레이드' · '3성 레이드' · '5성 레이드' 처럼.
           같은 group 이 이어지는 동안 한 묶음이고, 묶음 첫 항목의 groupNote 가 소제목 옆에 작게 붙는다.
           group 을 넣으면 그 안에서 role 은 '희귀' 같은 짧은 덧붙임만 쓴다(묶음 이름과 겹치지 않게).
   tags: 일정 카드에 한눈에 보이는 짧은 꼬리표 목록(선택) — ['켈리몬 · 야생 5종', '1·3성 레이드', …]
         카드만 봐도 무엇이 열리는 일정인지 알 수 있게 2~4개로 짧게 적는다.
   relatedEvent: 같은 콜라보·같은 기간의 다른 일정 id(선택). 상세 시트에 그 일정으로 넘어가는 단추가 붙는다.
         relatedLabel 로 단추 글자를 정한다(없으면 '관련 일정 보기').
   bonuses: 상세 시트 '핵심 보너스' 목록(선택). 짧은 라벨로 쓴다 — ['잡기 XP 2배', …]
   blogUrl: 이 일정을 다룬 오박사 네이버 블로그 글 주소(선택).
         값이 있을 때만 상세 시트에 '블로그 공략 보기 ↗' 단추가 붙는다.
         확인된 글만 넣고, 없는 일정은 비워 둔다(가짜 주소 금지).
   guideSlug: 사이트 안 공략 글(/guide/<슬러그>.html) 연결(선택) — 'go-pass-guide' 처럼.
   tabLink: 그 밖의 내부 페이지 연결(선택) — { href: 'raid/regidrago.html', label: '레지드래고 보스 공략' }
   page: 이 일정을 글로 정리한 정적 페이지 주소(선택) — 'events/2026-12.html' 처럼.
         값이 있으면 상세 시트에 '이벤트 정리 보기' 단추가 붙는다(tools/build_event_pages.py 가 만든 페이지).
   icon: 주인공 포켓몬도, 공식 배너도 아직 없는 일정(보스 미발표 레이드 데이·해치 데이·
         세부 미공개 메인 이벤트 등)에 쓰는 사이트 자체 게임풍 아이콘 이름.
         index.html 의 <symbol id="ico-…"> 와 짝을 이룬다 — raid · egg · gift · fireworks ·
         calendar · sparkle · max · party.
   heroLogo: 주인공 포켓몬 대신 홈 히어로 배너에 띄우는 로고 그림(선택) — 사이트 루트 기준 경로.
         값이 있으면 featuredMons 첫 마리 대신 이 그림을 띄운다(새해 2027 — 공식 Pokémon GO 로고 타일
         assets/events/hero/new-years-2027.png, tools/make_event_logo.py 가 만든다).
   thumb: 주인공 포켓몬이 없는 시즌·메인 이벤트·GO패스 카드용 공식 배너 썸네일.
          assets/events/{id}.jpg (160×160, 배너를 중앙 크롭) — 로드 실패 시 emoji 폴백.
          ⓘ 썸네일 원본(공식 배너, leekduck.com 경유 배포본)을 새로 받을 때:
            - 시즌 24 Twilight Trails : article-images/2026/2026-09-08-season-24-twilight-trails/season-24-twilight-trails.jpg
            - 시즌 25 Daydream Destinations : article-images/2026/2026-12-01-season-25-daydream-destinations/season-25-daydream-destinations.jpg
            - 트로피컬 파라다이스 : events/tropical-paradise-2026.jpg
            - GO 패스 12월 : article-images/2026/2026-12-01-go-pass-december-2026/go-pass-december-2026.jpg
            - 맥스배틀 데이(12/5) : article-images/2026/2026-12-05-gigantamax-inteleon-max-battle-day-2026/gigantamax-inteleon-max-battle-day.jpg
            - 12월 커뮤니티 데이 : article-images/2026/2026-12-12-december-communityday2026/december-2026-community-day.jpg
            - 포켓몬 챔피언스 기념 : article-images/2026/2026-12-08-pokemon-champions-celebration-event-2026/pokemon-champions-celebration-event-2026.jpg
            - Choose Your Path (12/15) : events/choose-your-path-daydream-destinations-2026.jpg
          (앞의 경로는 https://cdn.leekduck.com/assets/img/ 아래)
   ========================================================= */
(function (global) {
  'use strict';

  var E = function (id, title, start, end, category, opts) {
    var o = opts || {};
    return {
      id: id,
      title: title,
      start: start,
      end: end,
      category: category,
      badge: o.badge || '',
      emoji: o.emoji || '📅',
      pokemonId: o.pokemonId || null,
      icon: o.icon || '',
      thumb: o.thumb || '',
      heroLogo: o.heroLogo || '',
      desc: o.desc || '',
      tip: o.tip || '',
      priority: o.priority || 0,
      boss: o.boss || '',
      searchPreset: o.searchPreset || null,
      featuredMons: o.featuredMons || null,
      bonuses: o.bonuses || null,
      tags: o.tags || null,
      relatedEvent: o.relatedEvent || '',
      relatedLabel: o.relatedLabel || '',
      blogUrl: o.blogUrl || '',
      guideSlug: o.guideSlug || '',
      tabLink: o.tabLink || null,
      page: o.page || '',
      source: o.source || 'https://leekduck.com/events/'
    };
  };

  var EVENTS = [
    // ── 진행 중 (2026-12-12 현재) ─────────────────────────────
    // ── 지난 일정 (기록용) ──────────────────────────────────
    E('cresselia-darkrai', '크레세리아 · 다크라이 5성 레이드 (종료)', null, '2026-11-24T22:00:00+09:00', 'raid', {
      badge: '5성 레이드', emoji: '🌑', pokemonId: 488, priority: 0,
      desc: '황혼의 소원 초반부 5성 레이드였단다.\n다음 재등장을 기다려 보렴.',
      source: 'https://leekduck.com/events/cresselia-darkrai-in-5-star-raid-battles-november-2026/'
    }),
    E('max-monday-espurr', '다이맥스 냐스퍼 맥스 먼데이 (종료)', null, '2026-11-23T21:00:00+09:00', 'max', {
      badge: '맥스 먼데이', emoji: '💜', pokemonId: 677, priority: 0,
      desc: '11/23 맥스 먼데이 메인 다이맥스 보스였단다.',
      source: 'https://leekduck.com/events/max-mondays-2026-11-23/',
      blogUrl: 'https://blog.naver.com/seopp/224487191936'
    }),

    E('deoxys-5star', '테오키스 4폼 5성 레이드', '2026-11-25T06:00:00+09:00', '2026-12-01T22:00:00+09:00', 'raid', {
      badge: '5성 레이드', emoji: '👾', pokemonId: 386, priority: 30, boss: 'deoxys-normal',
      searchPreset: { base: 'low', species: '테오키스', label: '테오키스 0~2성' },
      desc: '노말·어택·디펜스·스피드 4폼이 5성 레이드에 동시에 나온단다.\n어택폼은 물몸이고, 디펜스폼은 방어가 아주 높구나.',
      tip: '에스퍼 단일 타입이라 악·고스트·벌레로 두들겨 패면 된단다.\n2인 클리어도 되는 물량이란다.',
      source: 'https://leekduck.com/events/deoxys-normal-defense-attack-speed-formes-in-5-star-raid-battles-november-2026/',
      blogUrl: 'https://blog.naver.com/seopp/224490230292',
      tabLink: { href: 'raid/deoxys-normal.html', label: '테오키스 4폼 보스 공략' }
    }),
    E('deoxys-raid-hour', '테오키스 레이드 아워', '2026-11-25T18:00:00+09:00', '2026-11-25T19:00:00+09:00', 'raid', {
      badge: '레이드 아워', emoji: '⏰', pokemonId: 386, priority: 100,
      desc: '11/25 18:00~19:00, 모든 체육관 5성 레이드가 테오키스 4폼으로 바뀌었단다.',
      tip: '무료 레이드 패스는 하루 1장, 전날 안 쓴 1장까지 합쳐 최대 2장이란다.\n17:50까지 체육관 앞에서 기다려 보렴.',
      source: 'https://leekduck.com/events/raidhour20261125/'
    }),
    E('mega-metagross', '메가메타그로스 메가 레이드', '2026-11-25T06:00:00+09:00', '2026-12-01T22:00:00+09:00', 'raid', {
      badge: '메가 레이드', emoji: '🦾', pokemonId: 10076, priority: 25, boss: 'mega-metagross',
      desc: '강철·에스퍼 복합이란다. 불꽃·땅·고스트·악이 약점이구나.',
      tip: '메가 에너지를 모아 두면 강철 타입 딜러로 오래 써먹을 수 있단다.',
      source: 'https://leekduck.com/events/mega-metagross-in-mega-raids-november-2026/',
      blogUrl: 'https://blog.naver.com/seopp/224490820668',
      tabLink: { href: 'raid/mega-metagross.html', label: '메가메타그로스 보스 공략' }
    }),
    E('twilight-wishes', '황혼의 소원 (Twilight Wishes)', '2026-11-24T10:00:00+09:00', '2026-11-30T20:00:00+09:00', 'event', {
      badge: '메인 이벤트', emoji: '🌙', pokemonId: 197, priority: 40,
      desc: '해 스카프 에브이·달 스카프 블래키·록러프가 나오고, 별가사리와 엘리짐 이로치 확률이 올라간단다.',
      tip: 'GO패스 마일스톤을 채우면 교환 럭키 확률 업에 별의모래 2배 보너스까지 열린단다.',
      source: 'https://leekduck.com/events/twilight-wishes-2026/',
      blogUrl: 'https://blog.naver.com/seopp/224488379915'
    }),
    E('shadow-tornadus', '그림자 토네로스 (화신 폼) 그림자 레이드', '2026-11-16T06:00:00+09:00', '2026-12-01T22:00:00+09:00', 'raid', {
      badge: '그림자 5성', emoji: '🌪️', pokemonId: 641, priority: 20, boss: 'shadow-tornadus',
      desc: '주말마다 5성 그림자 레이드로 나온단다.\n비행 단일 타입이구나.',
      tip: '그림자 포켓몬은 정화하면 능력치가 오르지만, 공격용으로는 그림자 그대로 쓰는 편이 세단다.',
      source: 'https://leekduck.com/events/shadow-tornadus-incarnate-forme-in-shadow-raids-november-16-2026/',
      blogUrl: 'https://blog.naver.com/seopp/224485583043',
      tabLink: { href: 'raid/shadow-tornadus.html', label: '그림자 토네로스 보스 공략' }
    }),

    // ── 예정 ─────────────────────────────────────────────────
    E('noibat-spotlight', '음뱃 스포트라이트 아워', '2026-11-26T18:00:00+09:00', '2026-11-26T19:00:00+09:00', 'spotlight', {
      badge: '스포트라이트', emoji: '🦇', pokemonId: 714, priority: 60,
      desc: '18:00~19:00 음뱃 대량 발생이란다.\n음번까지 진화하려면 사탕 400개가 필요하단다.',
      tip: '파인열매를 먹여 잡으면 사탕 2배라 진화용으로 딱이란다.\n이로치도 노려 볼 만하구나.',
      source: 'https://leekduck.com/events/pokemonspotlighthour2026-11-26/',
      featuredMons: [
        { dex: 714, name: '음뱃', shiny: true, role: '대량 발생' }
      ],
      bonuses: [
        '잡기 사탕 2배'
      ],
      blogUrl: 'https://blog.naver.com/seopp/224492634333'
    }),
    E('clefable-raid-day', '메가픽시 슈퍼 메가 레이드 데이', '2026-11-28T14:00:00+09:00', '2026-11-28T17:00:00+09:00', 'raid', {
      badge: '슈퍼 메가 레이드 데이', emoji: '🌷', pokemonId: 10278, priority: 90, boss: 'mega-clefable',
      desc: '메가픽시(페어리·비행)가 포켓몬 GO에 처음 등장한단다.\n14:00~17:00 3시간 한정이구나.',
      tip: '체육관 돌리기로 레이드 패스 최대 6장, 티켓을 사면 14장까지란다.\n독·강철·전기·얼음·바위가 약점이란다.',
      source: 'https://leekduck.com/events/clefable-super-mega-raid-day-2026/',
      blogUrl: 'https://blog.naver.com/seopp/224494053586',
      tabLink: { href: 'raid/mega-clefable.html', label: '메가픽시 보스 공략' }
    }),
    E('max-monday-cryogonal', '다이맥스 프리지오 맥스 먼데이', '2026-11-30T06:00:00+09:00', '2026-11-30T21:00:00+09:00', 'max', {
      badge: '맥스 먼데이', emoji: '❄️', pokemonId: 615, priority: 50, boss: 'cryogonal',
      desc: '월요일 06:00~21:00 맥스배틀이 열린단다.\n이날 메인은 프리지오(얼음)란다.',
      tip: '18~19시에 파워스팟이 가장 많이 열린단다.\n불꽃·격투·바위·강철 다이맥스를 준비해 보렴.',
      source: 'https://leekduck.com/events/max-mondays-2026-11-30/',
      blogUrl: 'https://blog.naver.com/seopp/224496571583',
      tabLink: { href: 'raid/cryogonal.html', label: '프리지오 맥스배틀 공략' }
    }),
    E('twilight-trails-end', '시즌 24 「Twilight Trails」 종료', null, '2026-12-01T10:00:00+09:00', 'event', {
      badge: '시즌', emoji: '🌆', thumb: 'assets/events/twilight-trails-end.jpg', priority: 35,
      desc: '황혼 시즌이 12월 1일 10:00에 끝난단다.\n시즌 리서치도 같이 사라지니 미리 챙기렴.',
      tip: '시즌 리서치·GO패스 보상은 끝나기 전에 받으렴.\n안 받으면 그대로 사라진단다.',
      source: 'https://leekduck.com/events/season-24-twilight-trails/'
    }),
    E('daydream-destinations', '새 시즌 「Daydream Destinations」 개막', '2026-12-01T10:00:00+09:00', '2027-03-01T10:00:00+09:00', 'event', {
      badge: '새 시즌', emoji: '🌅', thumb: 'assets/events/daydream-destinations.jpg', priority: 80,
      desc: '12월 1일 10:00부터 2027년 3월 1일 10:00까지 이어지는 새 시즌이란다.',
      tip: '시즌 첫날은 야생·레이드 로테이션이 한 번에 바뀌니까 10시 전후로 접속해 두렴.',
      source: 'https://leekduck.com/events/season-25-daydream-destinations/',
      bonuses: [
        'GO패스 마일스톤 랭크 1·25·50·75 보너스가 시즌 내내 이어진단다',
        '2km·5km·7km·10km 알 구성이 시즌에 맞게 통째로 바뀌었단다',
        '메가눈여아·메가할비롱 레이드 데이가 예정되어 있단다',
        '거다이맥스 인텔리레온·스트린더 맥스배틀 데이도 예고됐단다'
      ],
      blogUrl: 'https://blog.naver.com/seopp/224489682087',
      page: 'events/daydream-destinations.html'
    }),
    E('tropical-paradise', '트로피컬 파라다이스', '2026-12-01T10:00:00+09:00', '2026-12-07T20:00:00+09:00', 'event', {
      badge: '메인 이벤트', emoji: '🏝️', thumb: 'assets/events/tropical-paradise.jpg', priority: 45,
      desc: '새 시즌 개막과 함께 시작하는 첫 이벤트란다.',
      tip: '이벤트가 시작되면 GO패스 12월 시즌도 같이 열린단다.',
      source: 'https://leekduck.com/events/tropical-paradise-2026/',
      featuredMons: [
        { dex: 771, name: '해무기', shiny: true, role: '첫 등장 · 3성 레이드' },
        { dex: 79, name: '야돈', shiny: true, role: '야생' },
        { dex: 90, name: '셀러', shiny: true, role: '야생' },
        { dex: 278, name: '갈모매', shiny: true, role: '야생' },
        { dex: 287, name: '게을로', shiny: true, role: '야생' },
        { dex: 143, name: '잠만보', shiny: true, role: '야생 · 드물게' },
        { dex: 10114, name: '알로라 나시', shiny: true, role: '12/4~ · 드물게' },
        { dex: 10105, name: '알로라 디그다', shiny: true, role: '1성 레이드' },
        { dex: 592, name: '탱그릴', shiny: true, role: '1성 레이드' },
        { dex: 769, name: '모래꿍', shiny: true, role: '1성 레이드' }
      ],
      bonuses: [
        'GO패스 랭크 10 · 레이드 XP 2배',
        'GO패스 랭크 20 · 야돈 계열 파트너 걷기로 메가에너지 5배',
        '해무기는 첫 등장부터 이로치',
        '메가야도란 슈퍼 맥스 메가 레벨 첫 개방'
      ],
      blogUrl: 'https://blog.naver.com/seopp/224497705876'
    }),
    E('go-pass-dec', 'GO 패스: 12월', '2026-12-01T10:00:00+09:00', '2027-01-05T10:00:00+09:00', 'event', {
      badge: 'GO 패스', emoji: '🎟️', thumb: 'assets/events/go-pass-dec.jpg', priority: 30,
      desc: '12월 GO 패스가 진행된단다.\n매일 미션을 채워 보상 트랙을 올려 보렴.',
      tip: 'GO 패스 델럭스는 별의모래·XP 보너스가 붙어서 육성 효율이 확 올라간단다.',
      source: 'https://leekduck.com/events/go-pass-december-2026/',
      featuredMons: [
        { dex: 646, name: '큐레무', shiny: true, role: '랭크 보상 만남' },
        { dex: 25, name: '피카츄', shiny: true, role: '랭크 3 다이맥스 피카츄' },
        { dex: 120, name: '별가사리', shiny: true, role: '랭크 7 보상' }
      ],
      bonuses: [
        '랭크 1 · 우정 레벨 XP 1.5배, 레이드 우정 데미지 2배',
        '랭크 25 · 선물 개봉 하루 40개, 포토디스크에서 125개',
        '랭크 50 · 산책향로 지속 시간 2배',
        '랭크 75 · 알 부화 XP와 별의모래 증가',
        '1/2~1/3 · GO 포인트 일일 획득 한도 없음'
      ],
      guideSlug: 'go-pass-guide',
      page: 'events/go-pass-dec.html'
    }),
    E('duolingo-timed-research', '포켓몬고 × 듀오링고 시간 제한 리서치', '2026-11-17T10:00:00+09:00', '2026-12-31T23:59:00+09:00', 'event', {
      badge: '시간 제한 리서치', emoji: '🎁', pokemonId: 448, icon: 'gift', priority: 25,
      desc: '듀오링고 앱에서 12/21까지 퀘스트에 참여하고 12/29까지 7일 이상 레슨을 완료하면, 포켓몬고 웹스토어용 시간 제한 리서치 코드를 받을 수 있단다.\n리서치를 완료하면 스페셜 배경이 붙은 피카츄·나옹·페라페·루카리오를 만날 수 있구나.',
      tip: '리서치 보상 수령 마감은 12/31 23:59까지란다.\n언어 경로를 한 번 고르면 바꿀 수 없으니 참고하렴.',
      source: 'https://leekduck.com/events/duolingo-timed-research-2026/',
      featuredMons: [
        { dex: 25, name: '피카츄', role: '스페셜 배경' },
        { dex: 52, name: '나옹', role: '스페셜 배경' },
        { dex: 441, name: '페라페', role: '스페셜 배경' },
        { dex: 448, name: '루카리오', role: '스페셜 배경' }
      ],
      tags: ['12/21까지 참여', '스페셜 배경 4종', '7일 레슨'],
      bonuses: [
        '12/21까지 듀오링고 참여 신청',
        '12/29까지 7일간 하루 1레슨 완료',
        '12/31 23:59까지 리서치 완료·수령'
      ]
    }),
    E('adidas-timed-research', 'adidas × 포켓몬 GO 시간 제한 리서치', '2026-09-25T10:00:00+09:00', '2027-01-15T20:00:00+09:00', 'event', {
      badge: '콜라보 리서치', pokemonId: 448, priority: 22,
      tags: ['adidas 매장 방문', '루카리오', '1/15까지'],
      desc: 'adidas 매장에 들어가 포켓몬 GO를 열면 3단계 시간 제한 리서치를 받는단다.\n루카리오 사탕과 메가에너지, 의상 아이템, 루카리오 조우가 보상으로 걸려 있구나.',
      tip: '리서치는 2027/1/15 20:00까지 받을 수 있고, 받은 뒤 보상은 2027/2/13 20:00까지 챙기면 된단다.\n웹스토어에서 ADIDASxPOKEMON 코드를 넣으면 아바타가 신을 adidas 운동화도 받는단다.',
      source: 'https://leekduck.com/events/pokemon-x-adidas-2026/',
      featuredMons: [
        { dex: 448, name: '루카리오', shiny: true, role: '리서치 조우' }
      ],
      bonuses: [
        '참여 매장에서 시간 제한 리서치 3단계',
        '루카리오 사탕·메가에너지·의상 아이템',
        '웹스토어 코드로 adidas 운동화'
      ]
    }),
    E('regidrago', '레지드래고 5성 레이드', '2026-12-02T06:00:00+09:00', '2026-12-08T22:00:00+09:00', 'raid', {
      badge: '5성 레이드', emoji: '🐉', pokemonId: 895, priority: 55, boss: 'regidrago',
      searchPreset: { base: 'low', species: '레지드래고', label: '레지드래고 0~2성' },
      desc: '드래곤 단일 타입 5성 레이드란다.\n얼음·드래곤·페어리가 약점이란다.',
      tip: '체력이 높아서 3인 이상을 권한단다.\n얼음 딜러는 최소 2마리 데려가렴.',
      source: 'https://leekduck.com/events/regidrago-in-5-star-raid-battles-december-2026/',
      featuredMons: [
        { dex: 895, name: '레지드래고', role: '5성 레이드 보스' }
      ],
      tabLink: { href: 'raid/regidrago.html', label: '레지드래고 보스 공략' }
    }),
    E('regidrago-raid-hour', '레지드래고 레이드 아워', '2026-12-02T18:00:00+09:00', '2026-12-02T19:00:00+09:00', 'raid', {
      badge: '레이드 아워', emoji: '⏰', pokemonId: 895, priority: 70, boss: 'regidrago',
      desc: '12월 2일 18:00~19:00, 모든 체육관이 레지드래고로 바뀐단다.',
      tip: '레이드 아워는 1시간뿐이란다.\n17:40에 체육관 3~4개를 미리 찍어 두렴.',
      source: 'https://leekduck.com/events/raidhour20261202/',
      featuredMons: [
        { dex: 895, name: '레지드래고', role: '레이드 아워 보스' }
      ],
      tabLink: { href: 'raid/regidrago.html', label: '레지드래고 보스 공략' }
    }),
    E('mega-slowbro', '메가야도란 메가 레이드', '2026-12-02T06:00:00+09:00', '2026-12-08T22:00:00+09:00', 'raid', {
      badge: '메가 레이드', emoji: '🛡️', pokemonId: 10071, priority: 35, boss: 'mega-slowbro',
      desc: '물·에스퍼 복합이란다. 전기·풀·벌레·고스트·악이 약점이란다.',
      tip: '전기 딜러 한 마리면 2인도 가능한 수준이란다.',
      source: 'https://leekduck.com/events/mega-slowbro-in-mega-raids-december-2026/',
      featuredMons: [
        { dex: 10071, name: '메가야도란', role: '메가 레이드 보스' },
        { dex: 80, name: '야도란', shiny: true, role: '레이드에서 잡히는 개체' }
      ],
      bonuses: [
        '슈퍼 맥스 메가 레벨 첫 개방 · 메가에너지로 강화한단다',
        '찬물끼얹기+ · 메가진화 중에만 레이드 위력 160',
        '트로피컬 파라다이스 GO패스 랭크 20 · 야돈 계열 걷기 메가에너지 5배'
      ],
      blogUrl: 'https://blog.naver.com/seopp/224499200949',
      tabLink: { href: 'raid/mega-slowbro.html', label: '메가야도란 보스 공략' }
    }),
    E('shadow-dialga', '그림자 디아루가 그림자 레이드', '2026-12-02T06:00:00+09:00', '2027-01-05T22:00:00+09:00', 'raid', {
      badge: '그림자 5성', emoji: '⏳', pokemonId: 483, priority: 40, boss: 'shadow-dialga',
      desc: '강철·드래곤 그림자 전설이란다.\n한 달 동안 주말 위주로 나온단다.',
      tip: '격투·땅이 각 1.6배로 꽂히고, 이중 약점은 없단다.\n그림자라 받는 피해가 아프니까 방어 위주로 가렴.',
      source: 'https://leekduck.com/events/shadow-dialga-in-shadow-raids-december-2026/',
      featuredMons: [
        { dex: 483, name: '그림자 디아루가', shiny: true, role: '그림자 5성 보스' }
      ],
      tabLink: { href: 'raid/shadow-dialga.html', label: '그림자 디아루가 보스 공략' }
    }),
    E('wimpod-spotlight', '꼬시레 스포트라이트 아워', '2026-12-03T18:00:00+09:00', '2026-12-03T19:00:00+09:00', 'spotlight', {
      badge: '스포트라이트', emoji: '🪲', pokemonId: 767, priority: 45,
      searchPreset: { base: 'today', species: '꼬시레', label: '꼬시레 0~2성' },
      desc: '18:00~19:00 꼬시레 대량 발생에 보내기 사탕 2배까지란다.',
      tip: '꼬시레는 도망을 잘 가니까 파인열매를 꼭 먹이렴.',
      source: 'https://leekduck.com/events/pokemonspotlighthour2026-12-03/',
      featuredMons: [
        { dex: 767, name: '꼬시레', shiny: true, role: '대량 발생' }
      ],
      bonuses: [
        '보내기 사탕 2배'
      ]
    }),
    E('max-battle-day', '거다이맥스 인텔리레온 맥스배틀 데이', '2026-12-05T14:00:00+09:00', '2026-12-05T17:00:00+09:00', 'max', {
      badge: '맥스배틀 데이', emoji: '💥', pokemonId: 818, thumb: 'assets/events/max-battle-day.jpg', priority: 60, boss: 'gmax-inteleon',
      searchPreset: { base: 'low', species: '인텔리레온', label: '인텔리레온 0~2성' },
      desc: '14:00~17:00 모든 파워스팟이 거다이맥스 배틀로 바뀐단다.\n6성 거다이맥스 인텔리레온(물 단일)이 이로치로 처음 나온다니 놓치지 보렴.',
      tip: '물 단일이라 풀·전기 맥스무브가 1.6배로 꽂힌단다.\n풀 타입은 물 공격도 반감하니까 다이맥스 풀 딜러 3마리로 가고, 이날 맥스파티클 한도는 1,600까지 열린단다.',
      source: 'https://leekduck.com/events/gigantamax-inteleon-max-battle-day-2026/',
      featuredMons: [
        { dex: 818, name: '거다이맥스 인텔리레온', shiny: true, role: '6성 맥스배틀 · 이로치 첫 등장' }
      ],
      bonuses: [
        '이날 맥스파티클 한도가 1,600까지 열린단다',
        '모든 파워스팟이 거다이맥스 배틀로 바뀐단다'
      ],
      tabLink: { href: 'raid/gmax-inteleon.html', label: '인텔리레온 보스 공략' }
    }),
    E('deino-max-monday', '다이맥스 모노두 맥스 먼데이', '2026-12-07T06:00:00+09:00', '2026-12-07T21:00:00+09:00', 'max', {
      badge: '맥스 먼데이', emoji: '🐲', pokemonId: 633, priority: 40,
      desc: '모노두(악·드래곤)가 맥스배틀 메인으로 나온단다.',
      tip: '다이맥스 삼삼드래는 악 타입 맥스무브로 레이드에서도 쓸 만하단다.',
      source: 'https://leekduck.com/events/max-mondays-2026-12-07/',
      featuredMons: [
        { dex: 633, name: '모노두', shiny: true, role: '맥스배틀 메인 · 다이맥스' }
      ],
      bonuses: [
        '06:00~21:00 파워스팟이 평소보다 많이 열린단다'
      ]
    }),
    E('dec-community-day', '12월 커뮤니티 데이 2026', '2026-12-12T14:00:00+09:00', '2026-12-13T17:00:00+09:00', 'community', {
      badge: '커뮤니티 데이', emoji: '🎉', thumb: 'assets/events/dec-community-day.jpg', priority: 75,
      searchPreset: { base: 'today', label: '커뮤니티 데이 0~2성' },
      desc: '12/12·13 이틀 모두 14:00~17:00 재등장이란다.\n토요일은 흥나숭·염버니·어리짱·팽도리 등, 일요일은 울머기·자망칼·조로아·드니차 등이 몰려온단다.',
      tip: '대도각참·드닐레이브·인텔리레온 전용 기술은 12/12 09:00~13 21:00 진화 창에만 배운단다.\n잡기 XP·별의모래 2배에 특별 교환 2회(별의모래 50% 할인)도 이 기간이니 챙기렴.',
      source: 'https://leekduck.com/events/december-communityday2026/',
      featuredMons: [
        { dex: 37, name: '식스테일', shiny: true, role: '토요일' },
        { dex: 10103, name: '알로라 식스테일', shiny: true, role: '토요일' },
        { dex: 810, name: '흥나숭', shiny: true, role: '토요일' },
        { dex: 813, name: '염버니', shiny: true, role: '토요일' },
        { dex: 915, name: '맛보돈', shiny: true, role: '토요일' },
        { dex: 957, name: '어리짱', shiny: true, role: '토요일' },
        { dex: 393, name: '팽도리', shiny: true, role: '토요일 · 드물게' },
        { dex: 570, name: '조로아', shiny: true, role: '일요일' },
        { dex: 624, name: '자망칼', shiny: true, role: '일요일' },
        { dex: 816, name: '울머기', shiny: true, role: '일요일' },
        { dex: 827, name: '훔처우', shiny: true, role: '일요일' },
        { dex: 996, name: '드니차', shiny: true, role: '일요일' },
        { dex: 443, name: '딥상어동', shiny: true, role: '일요일 · 드물게' },
        { dex: 633, name: '모노두', shiny: true, role: '일요일 · 드물게' }
      ],
      bonuses: [
        '잡기 XP 2배 · 잡기 별의모래 2배',
        '잡기 사탕 2배 · 31레벨 이상은 사탕XL 확률 2배',
        '알 부화 거리 1/2',
        '향로 3시간 · 미끼 1시간',
        '특별 교환 하루 2회 · 교환 별의모래 50% 할인',
        '12/12 09:00 ~ 12/13 21:00 · 자망칼을 대도각참으로 진화시키는 조건이 풀린단다'
      ],
      blogUrl: 'https://blog.naver.com/seopp/224484243878',
      page: 'events/dec-community-day.html'
    }),

    // ── 12월 중순 ~ 연말 (2026-11-30 leekduck.com/events/ 에 실제로 올라온 일정만) ──────
    E('champions-celebration', '포켓몬 챔피언스 기념 이벤트', '2026-12-08T10:00:00+09:00', '2026-12-14T20:00:00+09:00', 'event', {
      badge: '콜라보 이벤트', thumb: 'assets/events/champions-celebration.jpg', priority: 60,
      tags: ['켈리몬 · 야생 5종', '1·3·5성 레이드', 'GO패스 보너스'],
      desc: '켈리몬이 포켓스톱에, 파이리·찌르꼬·흥나숭이 야생에 쏟아진단다.\n1·3성 레이드와 5성 8종 로테이션, 이벤트 GO패스까지 한 주에 몰려오구나.',
      tip: 'GO패스 랭크 1은 HOME 전송 7배, 랭크 10은 사탕 2배, 랭크 20은 레이드 XP 3,000이란다.\n특별 배경은 12/14 20:00에 끝나니 그 전에 노려 보렴.\n이벤트 GO패스 보상은 12/16 20:00에 사라지니 그때까지 받으렴.',
      source: 'https://leekduck.com/events/pokemon-champions-celebration-event-2026/',
      featuredMons: [
        { dex: 352, name: '켈리몬', shiny: true, group: '포켓스톱', role: '만날 확률 상승' },
        { dex: 4, name: '파이리', shiny: true, group: '야생' },
        { dex: 396, name: '찌르꼬', shiny: true, group: '야생' },
        { dex: 810, name: '흥나숭', shiny: true, group: '야생' },
        { dex: 359, name: '앱솔', shiny: true, group: '야생', role: '희귀' },
        { dex: 443, name: '딥상어동', shiny: true, group: '야생', role: '희귀' },
        { dex: 371, name: '아공이', shiny: true, group: '1성 레이드' },
        { dex: 725, name: '냐오불', shiny: true, group: '1성 레이드' },
        { dex: 996, name: '드니차', shiny: true, group: '1성 레이드' },
        { dex: 26, name: '라이츄', shiny: true, group: '3성 레이드' },
        { dex: 445, name: '한카리아스', shiny: true, group: '3성 레이드' },
        { dex: 812, name: '고릴타', shiny: true, group: '3성 레이드' },
        { dex: 380, name: '라티아스', shiny: true, group: '5성 레이드', groupNote: '12/9~15 · 매일 06:00 교체 · 특별 배경 가능' },
        { dex: 381, name: '라티오스', shiny: true, group: '5성 레이드' },
        { dex: 485, name: '히드런', shiny: true, group: '5성 레이드' },
        { dex: 638, name: '코바르온', shiny: true, group: '5성 레이드' },
        { dex: 639, name: '테라키온', shiny: true, group: '5성 레이드' },
        { dex: 640, name: '비리디온', shiny: true, group: '5성 레이드' },
        { dex: 894, name: '레지에레키', shiny: true, group: '5성 레이드' },
        { dex: 895, name: '레지드래고', shiny: true, group: '5성 레이드' }
      ],
      bonuses: [
        '포켓스톱에서 켈리몬 만날 확률 증가',
        '이벤트 테마 필드리서치 완료 시 이상한사탕 획득',
        'GO패스 랭크 1 · 포켓몬 HOME 전송 에너지 충전량 7배',
        'GO패스 랭크 10 · 포획 사탕 2배 (12월 커뮤니티 데이와 중첩 불가)',
        'GO패스 랭크 20 · 레이드 완료 시 XP 3,000 추가',
        'GO패스 델럭스 · 일일 무료 레이드패스 최대 2개',
        '1·3·5성 레이드 보스 포획 시 특별 배경 등장 가능',
        '포켓몬 HOME → 챔피언스 전송 시 챔피언스 우편함 선물'
      ],
      page: 'events/champions-celebration.html',
      relatedEvent: 'champions-5star', relatedLabel: '5성 8종 시간표·카운터',
      tabLink: { href: '#raids', label: '지금 열린 레이드 보기' }
    }),
    E('champions-5star', '챔피언스 기념 5성 레이드 (8종 로테이션)', '2026-12-09T06:00:00+09:00', '2026-12-15T22:00:00+09:00', 'raid', {
      badge: '챔피언스 5성', pokemonId: 380, priority: 55,
      tags: ['챔피언스 콜라보', '8종 로테이션', '매일 06:00 교체'],
      desc: '챔피언스 기념 이벤트와 같은 콜라보로 열리는 5성 로테이션이란다.\n라티아스·라티오스·히드런·코바르온·테라키온·비리디온·레지에레키·레지드래고 8종이 12/15 22:00까지 나오구나.',
      tip: '매일 06:00에 보스가 바뀌는데, 어느 날 어떤 보스가 나오는지는 아직 공지되지 않았단다.\n특별 배경은 12/14 20:00에 먼저 끝나고, 5성 로테이션은 12/15 22:00까지 이어진단다.',
      source: 'https://leekduck.com/events/pokemon-champions-celebration-5-star-raid-battles-december-2026/',
      featuredMons: [
        { dex: 380, name: '라티아스', shiny: true, group: '5성 레이드 로테이션', groupNote: '매일 06:00 교체 · 특별 배경 가능' },
        { dex: 381, name: '라티오스', shiny: true, group: '5성 레이드 로테이션' },
        { dex: 485, name: '히드런', shiny: true, group: '5성 레이드 로테이션' },
        { dex: 638, name: '코바르온', shiny: true, group: '5성 레이드 로테이션' },
        { dex: 639, name: '테라키온', shiny: true, group: '5성 레이드 로테이션' },
        { dex: 640, name: '비리디온', shiny: true, group: '5성 레이드 로테이션' },
        { dex: 894, name: '레지에레키', shiny: true, group: '5성 레이드 로테이션' },
        { dex: 895, name: '레지드래고', shiny: true, group: '5성 레이드 로테이션' }
      ],
      bonuses: [
        '8종 모두 이로치가 열려 있단다',
        '1·3·5성 레이드 보스 포획 시 특별 배경 등장 가능',
        '12/9 18:00~19:00 · 8종 레이드 아워도 열린단다'
      ],
      page: 'events/champions-5star.html',
      relatedEvent: 'champions-celebration', relatedLabel: '챔피언스 기념 이벤트 전체 보기'
    }),
    E('mega-gengar', '메가팬텀 메가 레이드', '2026-12-09T06:00:00+09:00', '2026-12-15T22:00:00+09:00', 'raid', {
      badge: '메가 레이드', pokemonId: 10038, priority: 45, boss: 'mega-gengar',
      desc: '메가팬텀이 12/9 06:00 ~ 12/15 22:00 메가 레이드에 나온단다.\n고스트·독 복합이라 땅·에스퍼·고스트·악이 약점이구나.',
      tip: '독 타입이 붙어 있어 땅 공격이 1.6배로 꽂힌단다.\n메가 에너지를 모아 두면 고스트 딜러로 오래 써먹는단다.',
      source: 'https://leekduck.com/events/mega-gengar-in-mega-raids-december-2026/',
      featuredMons: [
        { dex: 10038, name: '메가팬텀', role: '메가 레이드 보스' },
        { dex: 94, name: '팬텀', shiny: true, role: '레이드에서 잡히는 개체' }
      ],
      bonuses: [
        '메가 에너지를 모아 두면 고스트 딜러로 오래 써먹는단다'
      ],
      tabLink: { href: 'raid/mega-gengar.html', label: '메가팬텀 보스 공략' }
    }),
    E('raid-hour-dec09', '레이드 아워 · 챔피언스 5성 8종', '2026-12-09T18:00:00+09:00', '2026-12-09T19:00:00+09:00', 'raid', {
      badge: '레이드 아워', icon: 'raid', priority: 70,
      tags: ['챔피언스 콜라보', '5성 8종', '18:00~19:00'],
      desc: '12/9 18:00~19:00 모든 체육관 5성 레이드가 챔피언스 기념 8종으로 바뀐단다.\n그중 어느 한 종이 주인공으로 따로 확정되는지는 아직 공지되지 않았구나.',
      tip: '8종 모두 이로치와 특별 배경이 열려 있단다.\n체육관 3~4개를 미리 찍어 두고 18시에 맞춰 돌아 보렴.',
      source: 'https://leekduck.com/events/raidhour20261209/',
      featuredMons: [
        { dex: 380, name: '라티아스', shiny: true, group: '챔피언스 5성 레이드', groupNote: '18:00~19:00 · 이로치 · 특별 배경 가능' },
        { dex: 381, name: '라티오스', shiny: true, group: '챔피언스 5성 레이드' },
        { dex: 485, name: '히드런', shiny: true, group: '챔피언스 5성 레이드' },
        { dex: 638, name: '코바르온', shiny: true, group: '챔피언스 5성 레이드' },
        { dex: 639, name: '테라키온', shiny: true, group: '챔피언스 5성 레이드' },
        { dex: 640, name: '비리디온', shiny: true, group: '챔피언스 5성 레이드' },
        { dex: 894, name: '레지에레키', shiny: true, group: '챔피언스 5성 레이드' },
        { dex: 895, name: '레지드래고', shiny: true, group: '챔피언스 5성 레이드' }
      ],
      bonuses: [
        '18:00~19:00 · 모든 체육관 5성 레이드가 챔피언스 8종으로 교체',
        '8종 모두 이로치 · 특별 배경 가능',
        '주인공 1종이 따로 확정되면 당일 게임 안 공지를 확인하렴'
      ],
      relatedEvent: 'champions-5star', relatedLabel: '5성 8종 로테이션·카운터',
      tabLink: { href: '#raids', label: '지금 레이드 보스 보기' }
    }),
    E('starly-spotlight', '찌르꼬 스포트라이트 아워 (포획 별의모래 2배)', '2026-12-10T18:00:00+09:00', '2026-12-10T19:00:00+09:00', 'spotlight', {
      badge: '스포트라이트', pokemonId: 396, priority: 50,
      searchPreset: { base: 'today', species: '찌르꼬', label: '찌르꼬 0~2성' },
      desc: '18:00~19:00 찌르꼬가 쏟아지고, 잡을 때마다 별의모래가 2배로 들어온단다.',
      tip: '별의모래가 모자랄 때 제일 이득인 스포트라이트란다.\n파인열매를 먹여 잡으면 사탕까지 같이 챙긴단다.',
      source: 'https://leekduck.com/events/pokemonspotlighthour2026-12-10/',
      featuredMons: [
        { dex: 396, name: '찌르꼬', shiny: true, role: '대량 발생' }
      ],
      bonuses: [
        '잡기 별의모래 2배'
      ],
      page: 'events/starly-spotlight.html'
    }),
    E('minior-geminids', '메테노 유성우: 쌍둥이자리', '2026-12-11T17:00:00+09:00', '2026-12-16T23:59:00+09:00', 'event', {
      badge: '유성우 이벤트', pokemonId: 774, priority: 40,
      desc: '12/11 17:00 ~ 12/16 23:59 메테노가 야생에 나온단다.\n매일 17~21시에 만날 확률이 가장 높구나.',
      tip: '메테노를 잡으면 별의모래 1,000을 준단다.\n북반구에서는 레드 코어, 남반구에서는 블루 코어가 처음 나오는데 우리나라는 레드 코어를 만난단다.\n메테오 폼으로 나오고, 체력이 절반 아래로 떨어지면 코어가 드러나 공격이 세진단다.',
      source: 'https://leekduck.com/events/minior-showers-geminids-2026/',
      featuredMons: [
        { dex: 774, name: '메테노', role: '야생 · 메테오 폼' }
      ],
      bonuses: [
        '잡으면 별의모래 1,000',
        '매일 17:00~21:00에 만날 확률이 가장 높단다',
        '이번 유성우에 코어 색 두 가지가 새로 열린단다'
      ],
      page: 'events/minior-geminids.html'
    }),
    E('max-monday-eevee', '다이맥스 이브이 맥스 먼데이', '2026-12-14T06:00:00+09:00', '2026-12-14T21:00:00+09:00', 'max', {
      badge: '맥스 먼데이', pokemonId: 133, priority: 45, boss: 'dmax-eevee',
      desc: '12/14 맥스 먼데이 메인은 이브이(노말)란다.\n06:00~21:00 파워스팟이 평소보다 많이 열린단다.',
      tip: '노말 단일이라 격투 맥스무브가 1.6배로 꽂힌단다.\n이브이는 진화 갈래가 많으니 좋은 개체는 남겨 두렴.',
      source: 'https://leekduck.com/events/max-mondays-2026-12-14/',
      featuredMons: [
        { dex: 133, name: '이브이', shiny: true, role: '맥스배틀 메인 · 다이맥스' }
      ],
      bonuses: [
        '06:00~21:00 파워스팟이 평소보다 많이 열린단다'
      ],
      tabLink: { href: 'raid/dmax-eevee.html', label: '이브이 맥스배틀 공략' }
    }),
    E('choose-your-path-dec', 'Choose Your Path (탐험·포획·배틀)', '2026-12-15T10:00:00+09:00', '2026-12-21T20:00:00+09:00', 'event', {
      badge: '타임드 리서치', thumb: 'assets/events/choose-your-path-dec.jpg', priority: 35,
      desc: '12/15 10:00 ~ 12/21 20:00, 세 갈래 타임드 리서치 중 하나를 고르는 주간이란다.\n고른 갈래에 따라 과제와 보너스가 달라지구나.',
      tip: '갈래별 보너스는 아직 공지되지 않았단다.\n받은 시점 기준으로 만료되니 12/21 20:00 전에 다 깨 두렴.',
      source: 'https://leekduck.com/events/choose-your-path-daydream-destinations-2026-12-15/'
    }),
    E('earn-xp-every-day', '매일 XP 받기 시간 제한 리서치', '2026-12-15T10:00:00+09:00', '2027-01-03T10:00:00+09:00', 'event', {
      badge: '타임드 리서치', emoji: '⭐', priority: 28,
      tags: ['하루 최대 27,000 XP', '매일 10:00 초기화', '1/3까지'],
      desc: '12/15 10:00 ~ 1/3 10:00, 이벤트 탭에 매일 10:00마다 새로 열리는 시간 제한 리서치가 진행 중이란다.\n포켓몬을 5·10·15마리 잡는 단계마다 XP가 차곡차곡 쌓여서 하루 최대 27,000 XP, 20일 합계 540,000 XP를 받을 수 있구나.',
      tip: '그날 과제를 깨고 보상은 다음 날 10:00에 초기화되기 전에 꼭 받으렴. 받지 않으면 그날 몫은 사라진단다.\n행복의알을 켜고 받으면 하루 54,000 XP까지 오르니 여유 있는 날에 몰아 챙기렴.',
      source: 'https://leekduck.com/events/earn-xp-every-day/',
      bonuses: [
        '포켓몬 5마리 잡기 · 3,000 XP',
        '포켓몬 10마리 잡기 · 6,000 XP',
        '포켓몬 15마리 잡기 · 9,000 XP',
        '단계 완료 보상 · 9,000 XP',
        '하루 최대 27,000 XP · 20일 합계 540,000 XP'
      ]
    }),
    E('ho-oh', '칠색조 5성 레이드', '2026-12-16T06:00:00+09:00', '2026-12-22T22:00:00+09:00', 'raid', {
      badge: '5성 레이드', pokemonId: 250, priority: 65, boss: 'ho-oh',
      searchPreset: { base: 'low', species: '칠색조', label: '칠색조 0~2성' },
      desc: '칠색조가 12/16 06:00 ~ 12/22 22:00 5성 레이드에 나온단다.\n불꽃·비행 복합이라 바위가 2.56배로 꽂히구나.',
      tip: '바위 딜러 3마리면 3인 클리어도 노려볼 만하단다.\n12/16 18~19시에는 칠색조 레이드 아워가 열린단다.',
      source: 'https://leekduck.com/events/ho-oh-in-5-star-raid-battles-december-2026/',
      featuredMons: [
        { dex: 250, name: '칠색조', shiny: true, role: '5성 레이드 보스' }
      ],
      bonuses: [
        '12/16 18:00~19:00 · 칠색조 레이드 아워가 함께 열린단다'
      ],
      tabLink: { href: 'raid/ho-oh.html', label: '칠색조 보스 공략' }
    }),
    E('mega-skarmory', '메가무장조 메가 레이드', '2026-12-16T06:00:00+09:00', '2026-12-22T22:00:00+09:00', 'raid', {
      badge: '메가 레이드', pokemonId: 227, priority: 40, boss: 'mega-skarmory',
      desc: '메가무장조가 12/16 06:00 ~ 12/22 22:00 메가 레이드에 나온단다.\n강철·비행이라 불꽃·전기가 1.6배로 들어가는데, 얼음·바위는 강철이 막아 1배로밖에 안 꽂히구나.',
      tip: '방어가 아주 높아서 시간이 걸린단다.\n불꽃 딜러를 넉넉히 데려가렴.',
      source: 'https://leekduck.com/events/mega-skarmory-in-mega-raids-december-2026/',
      featuredMons: [
        { dex: 227, name: '메가무장조', role: '메가 레이드 보스' },
        { dex: 227, name: '무장조', shiny: true, role: '레이드에서 잡히는 개체' }
      ],
      tabLink: { href: 'raid/mega-skarmory.html', label: '메가무장조 보스 공략' }
    }),
    E('ho-oh-raid-hour', '칠색조 레이드 아워', '2026-12-16T18:00:00+09:00', '2026-12-16T19:00:00+09:00', 'raid', {
      badge: '레이드 아워', pokemonId: 250, priority: 78, boss: 'ho-oh',
      desc: '12/16 18:00~19:00 모든 체육관이 칠색조로 바뀐단다.\n한 시간뿐이니 미리 체육관을 찍어 두렴.',
      tip: '바위 타입 딜러를 1군으로 올려 두렴.\n레이드로 체육관을 최대 4개까지 미리 찍어 둘 수 있단다.',
      source: 'https://leekduck.com/events/raidhour20261216/',
      featuredMons: [
        { dex: 250, name: '칠색조', shiny: true, role: '레이드 아워 보스' }
      ],
      tabLink: { href: 'raid/ho-oh.html', label: '칠색조 보스 공략' }
    }),
    E('bergmite-spotlight', '꽁어름 스포트라이트 아워 (진화 XP 2배)', '2026-12-17T18:00:00+09:00', '2026-12-17T19:00:00+09:00', 'spotlight', {
      badge: '스포트라이트', pokemonId: 712, priority: 45,
      searchPreset: { base: 'today', species: '꽁어름', label: '꽁어름 0~2성' },
      desc: '18:00~19:00 꽁어름이 쏟아지고, 이 시간에 진화하면 XP가 2배란다.',
      tip: '꽁어름은 얼음 단일이라 크레베이스까지 키워 두면 냉동빔 딜러로 쓸 만하단다.\n진화 XP 2배는 잡은 뒤에 바로 진화시켜 받으렴.',
      source: 'https://leekduck.com/events/pokemonspotlighthour2026-12-17/',
      featuredMons: [
        { dex: 712, name: '꽁어름', shiny: true, role: '대량 발생' }
      ],
      bonuses: [
        '진화 XP 2배'
      ]
    }),
    E('raid-day-dec19', '복제 포켓몬 · 아머드 뮤츠 스페셜 레이드 데이', '2026-12-19T06:00:00+09:00', '2026-12-19T21:00:00+09:00', 'raid', {
      badge: '스페셜 레이드 데이', pokemonId: 150, priority: 85, boss: 'armored-mewtwo',
      searchPreset: { base: 'low', species: '뮤츠', label: '뮤츠 0~2성' },
      desc: '12/19 06:00~21:00 복제 피카츄·이상해꽃·리자몽·거북왕이 1·3성 레이드에 나오고, 14:00~17:00에는 그 자리를 아머드 뮤츠가 5성 레이드로 채운단다.\n잡은 아머드 뮤츠는 전용기 사이코브레이크를 배우고 있구나.',
      tip: '체육관 포토디스크로 무료 레이드 패스를 최대 6장까지 받을 수 있단다(유료 티켓 시 14장).\n아머드 뮤츠와 복제 포켓몬 모두 이번 이벤트에서는 이로치가 나오지 않는단다.',
      source: 'https://leekduck.com/events/clone-special-raid-day-2026/',
      featuredMons: [
        { dex: 150, name: '아머드 뮤츠', shiny: false, role: '5성 레이드 (14~17시) · 사이코브레이크' },
        { dex: 3, name: '복제 이상해꽃', shiny: false, role: '3성 레이드 (06~21시)' },
        { dex: 6, name: '복제 리자몽', shiny: false, role: '3성 레이드 (06~21시)' },
        { dex: 9, name: '복제 거북왕', shiny: false, role: '3성 레이드 (06~21시)' },
        { dex: 25, name: '복제 피카츄', shiny: false, role: '1성 레이드 (06~21시)' }
      ],
      bonuses: [
        '무료 레이드 패스 최대 6장 (00:00~23:59)',
        '리모트 레이드 1일 상한 20회 (12/18 19:00 ~ 12/20 18:59)',
        '아머드 뮤츠 전용기 사이코브레이크 습득'
      ],
      page: 'events/raid-day-dec19.html'
    }),
    E('max-monday-sandshrew', '다이맥스 알로라 모래두지 맥스 먼데이', '2026-12-21T06:00:00+09:00', '2026-12-21T21:00:00+09:00', 'max', {
      badge: '맥스 먼데이', pokemonId: 10101, priority: 45, boss: 'dmax-sandshrew-alola',
      desc: '12/21 맥스 먼데이 메인은 알로라 모래두지(얼음·강철)란다.\n06:00~21:00 파워스팟이 평소보다 많이 열린단다.',
      tip: '불꽃·격투 맥스무브가 2.56배로 꽂히고, 땅은 1.6배로 들어간단다.\n얼음 기술은 강철에 막히니 불꽃과 격투를 같이 챙기렴.',
      source: 'https://leekduck.com/events/max-mondays-2026-12-21/',
      featuredMons: [
        { dex: 10101, name: '알로라 모래두지', shiny: true, role: '맥스배틀 메인 · 다이맥스' }
      ],
      bonuses: [
        '06:00~21:00 파워스팟이 평소보다 많이 열린단다'
      ],
      tabLink: { href: 'raid/dmax-sandshrew-alola.html', label: '알로라 모래두지 공략' }
    }),
    E('winter-holiday', '윈터 홀리데이 2026', '2026-12-22T10:00:00+09:00', '2026-12-28T20:00:00+09:00', 'event', {
      badge: '메인 이벤트', icon: 'gift', priority: 88,
      desc: '겨울 의상을 입은 덩쿠리·덩쿠림보·팔데아 우파·토오가 처음 등장하고, 탄동 이로치가 처음 풀린단다.\n메가얼음귀신 슈퍼 맥스 메가 레벨과 전용기 냉동빔+도 함께 열리는구나.',
      tip: 'GO 패스 랭크 1에서 알 부화 거리 1/2, 랭크 20에서 레이드 XP 1.5배가 열린단다.\n12/26~28에는 GO 포인트 일일 한도가 없어지니 랑딸랑 해치 데이와 묶어 몰아 채우렴.\nGO 패스 보상은 12/30 20:00에 사라지니 그 전에 받으렴.',
      source: 'https://leekduck.com/events/winter-holiday-2026/',
      featuredMons: [
        { dex: 837, name: '탄동', shiny: true, role: '이로치 첫 등장 · 1성 레이드' },
        { dex: 114, name: '겨울 의상 덩쿠리', shiny: true, role: '첫 등장 · 야생' },
        { dex: 465, name: '겨울 의상 덩쿠림보', shiny: true, role: '첫 등장 · 3성 레이드' },
        { dex: 10253, name: '겨울 의상 팔데아 우파', shiny: true, role: '첫 등장 · 야생' },
        { dex: 980, name: '겨울 의상 토오', shiny: true, role: '첫 등장 · 3성 레이드' },
        { dex: 225, name: '홀리데이 딜리버드', shiny: true, role: '야생 · 필드리서치' },
        { dex: 582, name: '바닐프티', shiny: true, role: '야생' },
        { dex: 615, name: '프리지오', shiny: true, role: '야생' }
      ],
      bonuses: [
        'GO 패스 랭크 1 · 알 부화 거리 1/2',
        'GO 패스 랭크 20 · 레이드 XP 1.5배',
        '메가얼음귀신 슈퍼 맥스 메가 레벨 · 냉동빔+ 첫 개방',
        '12/26~28 · GO 포인트 일일 획득 한도 없음'
      ],
      tabLink: { href: 'raid/winter-tangrowth.html', label: '겨울 의상 덩쿠림보 카운터' },
      page: 'events/winter-holiday.html'
    }),
    E('holiday-gift-timed-research', '홀리데이 기프트 시간 제한 리서치', '2026-12-25T00:00:00+09:00', '2026-12-28T20:00:00+09:00', 'event', {
      badge: '무료 리서치', pokemonId: 225, priority: 62,
      tags: ['12/25 로그인 무료 수령', '딜리버드·꼬지모·탄동', '행복의알·배틀패스'],
      desc: '12/25 00:00 이후에 게임에 로그인하면 「홀리데이 기프트」 시간 제한 리서치를 무료로 받는단다.\n다섯 과제는 이미 완료된 상태라, 보상을 다섯 개 받으면 홀리데이 딜리버드·겨울 의상 꼬지모 조우에 이어 탄동 조우까지 열린단다.\n한 번 받아 두면 되니 크리스마스 아침에 잠깐 들러 보렴.',
      tip: '보상 수령 마감은 12/28 20:00이란다.\n받아만 두면 보상은 나중에 받아도 되니 25일에는 꼭 한 번 로그인하렴.\n탄동은 이번 겨울에 이로치가 처음 풀린 개체라 이 리서치로 한 마리 더 노려 볼 만하구나.',
      source: 'https://leekduck.com/events/holiday-gift-timed-research/',
      featuredMons: [
        { dex: 225, name: '홀리데이 딜리버드', shiny: true, role: '리서치 조우' },
        { dex: 185, name: '겨울 의상 꼬지모', shiny: true, role: '리서치 조우' },
        { dex: 837, name: '탄동', shiny: true, role: '리서치 조우 · 이로치 첫 등장' }
      ],
      bonuses: [
        '행복의알 ×1',
        '프리미엄 배틀패스 ×1',
        '이상한사탕',
        '탄동·홀리데이 딜리버드·겨울 의상 꼬지모 조우'
      ]
    }),
    E('lugia', '루기아 5성 레이드', '2026-12-23T06:00:00+09:00', '2026-12-29T22:00:00+09:00', 'raid', {
      badge: '5성 레이드', pokemonId: 249, priority: 65, boss: 'lugia',
      searchPreset: { base: 'low', species: '루기아', label: '루기아 0~2성' },
      desc: '루기아가 12/23 06:00 ~ 12/29 22:00 5성 레이드에 나온단다.\n에스퍼·비행이라 바위·고스트·전기·얼음·악이 약점이구나.',
      tip: '체력이 두툼해 4인 이상을 권한단다.\n12/23 18~19시 루기아 레이드 아워를 노리렴.',
      source: 'https://leekduck.com/events/lugia-in-5-star-raid-battles-december-2026/',
      featuredMons: [
        { dex: 249, name: '루기아', shiny: true, role: '5성 레이드 보스' }
      ],
      bonuses: [
        '12/23 18:00~19:00 · 루기아 레이드 아워가 함께 열린단다'
      ],
      tabLink: { href: 'raid/lugia.html', label: '루기아 보스 공략' }
    }),
    E('mega-glalie', '메가얼음귀신 메가 레이드', '2026-12-23T06:00:00+09:00', '2026-12-29T22:00:00+09:00', 'raid', {
      badge: '메가 레이드', pokemonId: 10074, priority: 40, boss: 'mega-glalie',
      desc: '메가얼음귀신이 12/23 06:00 ~ 12/29 22:00 메가 레이드에 나온단다.\n얼음 단일이라 불꽃·격투·바위·강철이 1.6배로 들어가구나.',
      tip: '얼음 타입 딜러를 크게 올려 주는 메가진화란다.\n메가 에너지는 12/29 22:00 전에 모아 두렴.',
      source: 'https://leekduck.com/events/mega-glalie-in-mega-raids-december-2026/',
      featuredMons: [
        { dex: 10074, name: '메가얼음귀신', role: '메가 레이드 보스' },
        { dex: 362, name: '얼음귀신', shiny: true, role: '레이드에서 잡히는 개체' }
      ],
      bonuses: [
        '얼음 타입 딜러를 크게 올려 주는 메가진화란다'
      ],
      tabLink: { href: 'raid/mega-glalie.html', label: '메가얼음귀신 보스 공략' }
    }),
    E('lugia-raid-hour', '루기아 레이드 아워', '2026-12-23T18:00:00+09:00', '2026-12-23T19:00:00+09:00', 'raid', {
      badge: '레이드 아워', pokemonId: 249, priority: 78, boss: 'lugia',
      desc: '12/23 18:00~19:00 모든 체육관이 루기아로 바뀐단다.\n크리스마스 전에 루기아를 몰아 잡을 마지막 기회구나.',
      tip: '바위·악 딜러를 준비하렴.\n루기아는 비행이라 4인 이상이면 편하단다.',
      source: 'https://leekduck.com/events/raidhour20261223/',
      featuredMons: [
        { dex: 249, name: '루기아', shiny: true, role: '레이드 아워 보스' }
      ],
      tabLink: { href: 'raid/lugia.html', label: '루기아 보스 공략' }
    }),
    E('delibird-spotlight', '딜리버드 스포트라이트 아워 (포획 XP 2배)', '2026-12-24T18:00:00+09:00', '2026-12-24T19:00:00+09:00', 'spotlight', {
      badge: '스포트라이트', pokemonId: 225, priority: 55,
      searchPreset: { base: 'today', species: '딜리버드', label: '딜리버드 0~2성' },
      desc: '12/24 18:00~19:00 딜리버드가 쏟아지고, 잡을 때마다 XP가 2배란다.\n크리스마스 이브에 맞춘 산타 새란다.',
      tip: '딜리버드는 선물을 안고 있는 모습으로 나오기도 한단다.\nXP 2배는 행운의 알과 겹쳐 쓰면 더 크단다.',
      source: 'https://leekduck.com/events/pokemonspotlighthour2026-12-24/',
      featuredMons: [
        { dex: 225, name: '딜리버드', shiny: true, role: '대량 발생' }
      ],
      bonuses: [
        '잡기 XP 2배'
      ]
    }),
    E('hatch-day-dec26', '랑딸랑 해치 데이 (알 부화)', '2026-12-26T11:00:00+09:00', '2026-12-26T17:00:00+09:00', 'event', {
      badge: '해치 데이', pokemonId: 433, priority: 55,
      desc: '12/26 11:00~17:00 2km 알에서 랑딸랑이 쏟아지고, 이로치 부화 확률도 크게 오른단다.\n포켓스톱을 돌리면 2km 알이 평소보다 잘 나오구나.',
      tip: '알 부화 거리 1/2과 부화 사탕 2배 보너스가 열린단다.\n무료 타임드 리서치에서 부화장치도 주니 11시 전에 알 칸을 비워 두렴.',
      source: 'https://leekduck.com/events/chingling-hatch-day-2026/',
      featuredMons: [
        { dex: 433, name: '랑딸랑', shiny: true, role: '2km 알 · 이로치 확률 상승' },
        { dex: 358, name: '치렁', shiny: true, role: '진화형' }
      ],
      bonuses: [
        '2km 알 랑딸랑 부화 확률 및 이로치 확률 상승',
        '알 부화 거리 1/2 (유료 티켓 구매 시 1/4)',
        '알 부화 사탕 2배 · 무료 타임드 리서치(부화장치 지급)'
      ],
      blogUrl: 'https://blog.naver.com/seopp/224495585811'
    }),
    E('max-monday-magikarp', '다이맥스 잉어킹 맥스 먼데이', '2026-12-28T06:00:00+09:00', '2026-12-28T21:00:00+09:00', 'max', {
      badge: '맥스 먼데이', pokemonId: 129, priority: 45, boss: 'dmax-magikarp',
      desc: '12/28 맥스 먼데이 메인은 잉어킹(물)이란다.\n06:00~21:00 파워스팟이 평소보다 많이 열린단다.',
      tip: '다이맥스 갸라도스로 키워 둘 기회란다.\n사탕 400개를 미리 모아 두렴.',
      source: 'https://leekduck.com/events/max-mondays-2026-12-28/',
      featuredMons: [
        { dex: 129, name: '잉어킹', shiny: true, role: '맥스배틀 메인 · 다이맥스' }
      ],
      bonuses: [
        '06:00~21:00 파워스팟이 평소보다 많이 열린단다'
      ],
      tabLink: { href: 'raid/dmax-magikarp.html', label: '잉어킹 맥스배틀 공략' }
    }),
    E('new-years-2027', '새해 2027', '2026-12-29T10:00:00+09:00', '2027-01-04T20:00:00+09:00', 'event', {
      badge: '메인 이벤트', icon: 'fireworks', priority: 84,
      desc: '12/29 10:00부터 2027년 1월 4일 20:00까지 새해 이벤트가 이어진단다.\n커브볼은 캐이시·가라르 마임맨, 포켓스톱은 에이팜·가디안, 열매는 맘모꾸리·누리공을 만나는 3갈래 타임드 리서치 가운데 하나를 고르는 구성이구나.\n필드·타임드 리서치에서는 캐이시·에이팜·누리공 이로치 확률이 오른단다.',
      tip: '확정 반짝임 교환 상한이 45회에서 55회로 올라간단다 — 태평양 표준시 12/29 10:00, 한국 시간으로는 12/30 03:00부터 적용이구나.\n2021년 이전에 잡아 둔 포켓몬을 교환하면 확정 반짝이 되니, 묵혀 둔 개체를 이때 정리하렴.\n2km 알에서는 피츄·삐·푸푸린·토게피·배루키·뽀뽀라·에레키드·마그비·루리리·마자·꼬몽울·랑딸랑·꼬지지·핑복·먹고자·리오르·타만타·일레즌 18종이 나온단다.\n무료 상점 의상(새해 2027 정장 상의·재킷 상의)도 이때 챙기렴.',
      source: 'https://leekduck.com/events/new-years-2027/',
      thumb: 'assets/events/hero/new-years-2027.png',
      heroLogo: 'assets/events/hero/new-years-2027.png',
      featuredMons: [
        { dex: 63, name: '캐이시', shiny: true, role: '리서치 이로치 확률 업' },
        { dex: 190, name: '에이팜', shiny: true, role: '리서치 이로치 확률 업' },
        { dex: 728, name: '누리공', shiny: true, role: '리서치 이로치 확률 업' },
        { dex: 25, name: '파티 모자 피카츄', shiny: true, role: '1성 레이드' },
        { dex: 39, name: '리본 푸린', shiny: true, role: '1성 레이드' },
        { dex: 163, name: '새해 복장 부우부', shiny: true, role: '1성 레이드' },
        { dex: 447, name: '리오르', shiny: true, role: '2km 알 (베이비 18종)' },
        { dex: 848, name: '일레즌', shiny: true, role: '2km 알 (베이비 18종)' }
      ],
      bonuses: [
        '12/30 03:00(KST)부터 확정 반짝임 교환 상한 45 → 55회 상향 (2021년 이하)',
        '필드·타임드 리서치 캐이시·에이팜·누리공 이로치 확률 업',
        '1성 레이드 · 파티 모자 피카츄·리본 푸린·새해 복장 부우부',
        '2km 알 · 피츄·리오르·일레즌·랑딸랑 등 베이비 18종 부화',
        '3갈래 타임드 리서치 (커브볼 / 포켓스톱 / 열매) 및 무료 상점 의상 2종'
      ],
      tags: ['리서치 이로치 3종', '1성 레이드 3종', '2km 알 18종', '확정 반짝 55회'],
      page: 'events/new-years-2027.html'
    }),
    E('trio-therian', '토네로스·볼트로스·랜드로스 (영물 폼) 5성 레이드', '2026-12-30T06:00:00+09:00', '2027-01-05T22:00:00+09:00', 'raid', {
      badge: '5성 레이드', pokemonId: 10019, priority: 62, boss: 'tornadus-therian',
      desc: '12/30 06:00 ~ 1/5 22:00 영물 폼 세 전설이 5성 레이드에 나온단다.\n비행·전기·땅 조합이라 얼음이 셋 모두에게 1.6~2.56배로 꽂히고, 바위도 토네로스·볼트로스엔 잘 먹히구나.',
      tip: '세 마리 모두 이로치가 열려 있단다.\n12/30 18~19시 레이드 아워에 몰아 돌리렴.',
      source: 'https://leekduck.com/events/tornadus-thundurus-landorus-therian-formes-in-5-star-raid-battles-december-2026/',
      featuredMons: [
        { dex: 10019, name: '토네로스 (영물 폼)', shiny: true, role: '5성 레이드 보스' },
        { dex: 10020, name: '볼트로스 (영물 폼)', shiny: true, role: '5성 레이드 보스' },
        { dex: 10021, name: '랜드로스 (영물 폼)', shiny: true, role: '5성 레이드 보스' }
      ],
      bonuses: [
        '세 마리 모두 이로치가 열려 있단다',
        '12/30 18:00~19:00 · 영물 트리오 레이드 아워가 함께 열린단다'
      ],
      tabLink: { href: 'raid/tornadus-therian.html', label: '토네로스(영물) 보스 공략' }
    }),
    E('mega-falinks', '메가대여르 메가 레이드', '2026-12-30T06:00:00+09:00', '2027-01-05T22:00:00+09:00', 'raid', {
      badge: '메가 레이드', pokemonId: 870, priority: 40, boss: 'mega-falinks',
      desc: '메가대여르가 12/30 06:00 ~ 1/5 22:00 메가 레이드에 나온단다.\n격투 단일이라 에스퍼·비행·페어리가 1.6배로 꽂히구나.',
      tip: '격투 타입 딜러를 올려 주는 메가진화란다.\n에스퍼 딜러를 여럿 데려가렴.',
      source: 'https://leekduck.com/events/mega-falinks-in-mega-raids-december-2026/',
      featuredMons: [
        { dex: 870, name: '메가대여르', role: '메가 레이드 보스' },
        { dex: 870, name: '대여르', shiny: true, role: '레이드에서 잡히는 개체' }
      ],
      bonuses: [
        '격투 타입 딜러를 올려 주는 메가진화란다'
      ],
      tabLink: { href: 'raid/mega-falinks.html', label: '메가대여르 보스 공략' }
    }),
    E('trio-raid-hour', '영물 트리오 레이드 아워', '2026-12-30T18:00:00+09:00', '2026-12-30T19:00:00+09:00', 'raid', {
      badge: '레이드 아워', pokemonId: 10019, priority: 74, boss: 'tornadus-therian',
      desc: '12/30 18:00~19:00 토네로스·볼트로스·랜드로스(영물 폼)가 몰려온단다.\n체육관마다 열리는 보스가 다르구나.',
      tip: '얼음 딜러 한 파티를 만들어 두면 세 보스 모두에 쓸 수 있단다.\n한 해 마지막 레이드 아워란다.',
      source: 'https://leekduck.com/events/raidhour20261230/',
      featuredMons: [
        { dex: 10019, name: '토네로스 (영물 폼)', shiny: true, role: '레이드 아워 보스' },
        { dex: 10020, name: '볼트로스 (영물 폼)', shiny: true, role: '레이드 아워 보스' },
        { dex: 10021, name: '랜드로스 (영물 폼)', shiny: true, role: '레이드 아워 보스' }
      ],
      tabLink: { href: 'raid/tornadus-therian.html', label: '토네로스(영물) 보스 공략' }
    }),
    E('plusle-minun-spotlight', '플러시·마이농 스포트라이트 아워 (포획 사탕 2배)', '2026-12-31T18:00:00+09:00', '2026-12-31T19:00:00+09:00', 'spotlight', {
      badge: '스포트라이트', pokemonId: 311, priority: 55,
      desc: '12/31 18:00~19:00 플러시와 마이농이 함께 쏟아지고, 사탕이 2배로 들어온단다.\n한 해 마지막 스포트라이트 시간이구나.',
      tip: '플러스마이너스와 전기 기술을 노린다면 이때 사탕을 모아 두렴.\n마이농은 이로치 색이 눈에 띄니 한 마리 남겨 보렴.',
      source: 'https://leekduck.com/events/pokemonspotlighthour2026-12-31/',
      featuredMons: [
        { dex: 311, name: '플러시', shiny: true, role: '대량 발생' },
        { dex: 312, name: '마이농', shiny: true, role: '대량 발생' }
      ],
      bonuses: [
        '잡기 사탕 2배'
      ]
    }),

    // ── 2027년 1~2월 (2026-12-16 04:05 KST leekduck.com/events/ 및 공식 공지 대조) ──────
    E('jan-cd-classic-2027', '나무지기 커뮤니티 데이 클래식', '2027-01-02T14:00:00+09:00', '2027-01-02T17:00:00+09:00', 'community', {
      badge: '커뮤니티 데이', emoji: '🌿', pokemonId: 252, priority: 70,
      tags: ['나무지기', '하드플랜트', 'XP 3배', '루어 21시까지'],
      desc: '1/2 14:00~17:00, 새해 첫 커뮤니티 데이 클래식에 나무지기가 돌아온단다.\n야생에 대량으로 나타나니 이로치와 스페셜 배경 개체도 노려 보렴.\n나무돌이를 21:00까지 나무킹으로 진화시키면 풀 타입 스페셜 어택 하드플랜트를 배운단다.',
      tip: '14:00~21:00에는 일반 루어모듈을 켠 포켓스톱에서 나무지기가 훨씬 자주 나온단다.\n그 나무지기는 이로치 확률도 올라가고 스페셜 배경도 붙을 수 있으니, 이벤트가 끝난 뒤에도 루어를 돌려 보렴.\n사탕을 불리려면 풀 타입 메가(메가나무킹 등)를 진화시켜 두고 잡으렴. 고개체는 꼭 남겨 두고 21:00 진화 창을 넘기지 않게 하렴.',
      featuredMons: [
        { dex: 252, name: '나무지기', shiny: true, role: '대량 발생 · 스페셜 배경' }
      ],
      bonuses: [
        '포획 XP 3배',
        '향로 지속 3시간 (산책향로 제외)',
        '루어모듈 1시간 지속 · 14:00~21:00 일반 루어모듈 나무지기 대량 출현',
        '21:00까지 나무킹 진화 시 하드플랜트 습득',
        'GO 스냅샷 서프라이즈 · 한정 필드 리서치'
      ],
      source: 'https://leekduck.com/events/january-communitydayclassic2027/',
      page: 'events/jan-cd-classic-2027.html'
    }),
    E('max-monday-roggenrola', '다이맥스 단굴 맥스 먼데이', '2027-01-04T06:00:00+09:00', '2027-01-04T21:00:00+09:00', 'max', {
      badge: '맥스 먼데이', pokemonId: 524, priority: 45,
      desc: '1/4 맥스 먼데이 메인은 단굴(바위)이란다.\n06:00~21:00 파워스팟이 평소보다 자주 새로고침되고 많이 열린단다.',
      tip: '단굴은 1/4~1/10 주간 맥스배틀에도 나올 수 있구나.\n물·풀·격투·땅·강철 맥스무브로 맞서 보렴.',
      featuredMons: [
        { dex: 524, name: '단굴', role: '다이맥스 맥스배틀' }
      ],
      bonuses: ['06:00~21:00 파워스팟 추가 출현·빠른 갱신'],
      source: 'https://leekduck.com/events/max-mondays-2027-01-04/'
    }),
    E('go-pass-jan', 'GO 패스: 1월', '2027-01-05T10:00:00+09:00', '2027-02-02T10:00:00+09:00', 'event', {
      badge: 'GO 패스', emoji: '🎟️', priority: 30,
      tags: ['레시라무 조우', '1/30~31 한도 없음', '2/4까지 수령'],
      desc: '1/5 10:00 ~ 2/2 10:00, 새해 첫 GO 패스가 열린단다.\n과제를 깨 GO 포인트를 모아 랭크를 올리면 무료 트랙에서 레시라무 조우(이로치 가능)와 레어캔디XL·프리미엄 배틀패스·행복의알을 받을 수 있구나.',
      tip: '1/30 00:00 ~ 1/31 23:59 이틀은 GO 포인트 일일 획득 한도가 없어지니 밀린 랭크를 이때 몰아 올리렴.\n보상은 2/4 10:00에 만료되니 그 전에 다 받아 두렴.\n유료 델럭스 마지막 보상은 럭키 트링켓이고, 2/7 23:59까지 써야 한단다.',
      source: 'https://leekduck.com/events/go-pass-january-2027/',
      featuredMons: [
        { dex: 643, name: '레시라무', shiny: true, role: '랭크 보상 만남 · 이로치 가능' }
      ],
      bonuses: [
        '랭크 1 · 우정 레벨 XP 증가, 레이드 우정 데미지 2배',
        '랭크 25 · 선물 개봉 하루 40개(디럭스 50개), 포토디스크 125개(150개)',
        '랭크 50 · 산책향로 지속 시간 2배',
        '랭크 75 · 알 부화 XP와 별의모래 증가',
        '1/30~1/31 · GO 포인트 일일 획득 한도 없음',
        '무료 보상 · 레시라무 조우·레어캔디XL·프리미엄 배틀패스·행복의알 (2/4 10:00 만료)'
      ],
      guideSlug: 'go-pass-guide'
    }),
    E('winter-marathon-2027', '윈터 마라톤: 워밍업', '2027-01-05T10:00:00+09:00', '2027-01-11T20:00:00+09:00', 'event', {
      badge: '메인 이벤트', pokemonId: 852, priority: 60,
      tags: ['때때무노 이로치 첫 등장', '알통몬·곤율랭 확률 업', '무료 GO 패스', '5km 알'],
      desc: '1/5 10:00 ~ 1/11 20:00, 새해 첫 주를 여는 「윈터 마라톤: 워밍업」이 열린단다.\n때때무노가 이로치로 처음 등장하고, 5km 알과 필드 리서치, GO 패스 조우에서 만날 수 있구나.\n야생에는 망키·알통몬·마크탕·곤율랭이 몰려오고, 알통몬과 곤율랭은 이로치 확률이 올라간단다.',
      tip: '무료 GO 패스도 랭크 10에서 포켓스톱 XP 2배, 랭크 20에서 알 부화 거리 1/2가 열리니 포인트를 꾸준히 모으렴.\n1/9 10:00부터 1/11 20:00까지는 GO 포인트 일일 한도가 없어지니 밀린 과제를 이때 몰아 올리렴.\n무료 타임드 리서치의 XP·별의모래 12,600은 1/11 20:00까지, GO 패스 보상은 1/13 20:00까지 받을 수 있단다.\n1/8 10:00부터는 메가 요가램·메가 이어롭 메가 에너지가 걸린 추가 필드 리서치도 열리구나.',
      source: 'https://leekduck.com/events/winter-marathon-warming-up-2027/',
      featuredMons: [
        { dex: 56, name: '망키', shiny: true, group: '야생' },
        { dex: 66, name: '알통몬', shiny: true, role: '이로치 확률 업' },
        { dex: 296, name: '마크탕', shiny: true },
        { dex: 559, name: '곤율랭', shiny: true, role: '이로치 확률 업' },
        { dex: 10166, name: '가라르 파오리', shiny: true, group: '5km 알' },
        { dex: 236, name: '배루키', shiny: true },
        { dex: 447, name: '리오르', shiny: true },
        { dex: 852, name: '때때무노', shiny: true, role: '이로치 첫 등장' },
        { dex: 739, name: '오기지게', shiny: true, group: '필드 리서치', groupNote: '망키·알통몬·곤율랭·때때무노도 함께 나온단다' },
        { dex: 973, name: '꼬이밍고', shiny: true },
        { dex: 25, name: '피카츄 (마라톤 바이저)', shiny: true, group: '무료 타임드 리서치' }
      ],
      bonuses: [
        '알통몬·곤율랭 이로치 확률 업',
        'GO 패스 랭크 10 · 포켓스톱 XP 2배 (디럭스 3배)',
        'GO 패스 랭크 20 · 알 부화 거리 1/2 (디럭스 1/4)',
        '1/9 10:00~1/11 20:00 · GO 포인트 일일 한도 없음',
        '무료 타임드 리서치 · XP·별의모래 12,600 · 이상한사탕 20·XL 10'
      ],
      page: 'events/winter-marathon-2027.html'
    }),
    E('shadow-palkia-jan2027', '그림자 펄기아 그림자 레이드', '2027-01-06T06:00:00+09:00', '2027-02-02T22:00:00+09:00', 'raid', {
      badge: '그림자 5성', pokemonId: 484, priority: 68, boss: 'shadow-palkia',
      tags: ['물·드래곤', '정화 크리스탈'],
      desc: '1/6 06:00 ~ 2/2 22:00, 그림자 펄기아가 5성 그림자 레이드에 나온단다.\n물·드래곤이라 드래곤과 페어리가 1.6배 약점이구나.',
      tip: '그림자 레이드 보스는 체력이 깎이면 폭주하니 정화 크리스탈을 챙겨 가렴.\n이번 기간 공지에는 이로치 표기가 아직 없구나.',
      featuredMons: [
        { dex: 484, name: '펄기아 (그림자)', role: '5성 그림자 레이드 보스' }
      ],
      tabLink: { href: 'raid/shadow-palkia.html', label: '그림자 펄기아 보스 공략' },
      source: 'https://leekduck.com/events/shadow-palkia-in-shadow-raids-january-2027/'
    }),
    E('mega-latios-jan2027', '메가라티오스 메가 레이드', '2027-01-06T06:00:00+09:00', '2027-01-12T22:00:00+09:00', 'raid', {
      badge: '메가 레이드', pokemonId: 10063, priority: 52, boss: 'mega-latios',
      desc: '메가라티오스가 1/6 06:00 ~ 1/12 22:00 메가 레이드에 나온단다.\n드래곤·에스퍼 조합이라 얼음·드래곤·고스트·악·페어리·벌레가 약점이구나.',
      tip: '1/6 18:00~19:00에는 메가라티오스 레이드 아워도 열린단다.\n메가 전설 레이드라 난도가 높으니 인원을 넉넉히 모아 들어가렴.',
      featuredMons: [
        { dex: 10063, name: '메가라티오스', shiny: true, role: '메가 레이드 보스' },
        { dex: 381, name: '라티오스', shiny: true, role: '레이드 포획 · 이로치 가능' }
      ],
      bonuses: ['1/6 18:00~19:00 · 메가라티오스 레이드 아워'],
      tabLink: { href: 'raid/mega-latios.html', label: '메가라티오스 보스 공략' },
      source: 'https://leekduck.com/events/mega-latios-in-mega-raids-january-2027/'
    }),
    E('mega-latios-raid-hour', '메가라티오스 레이드 아워', '2027-01-06T18:00:00+09:00', '2027-01-06T19:00:00+09:00', 'raid', {
      badge: '레이드 아워', pokemonId: 10063, priority: 72, boss: 'mega-latios',
      desc: '1/6 18:00~19:00 체육관마다 메가라티오스가 몰려온단다.\n메가 에너지를 한 번에 모으기 좋은 시간이구나.',
      tip: '일반 메가 레이드보다 단단하니 화력 좋은 드래곤·얼음·악 딜러를 앞세우렴.',
      featuredMons: [
        { dex: 10063, name: '메가라티오스', shiny: true, role: '레이드 아워 보스' }
      ],
      tabLink: { href: 'raid/mega-latios.html', label: '메가라티오스 보스 공략' },
      source: 'https://leekduck.com/events/raidhour20270106/'
    }),
    E('machop-spotlight-jan07', '알통몬 스포트라이트 아워 (박사 전송 사탕 2배)', '2027-01-07T18:00:00+09:00', '2027-01-07T19:00:00+09:00', 'spotlight', {
      badge: '스포트라이트', pokemonId: 66, priority: 54,
      desc: '1/7 18:00~19:00 알통몬이 쏟아지고, 박사에게 보낼 때 사탕이 2배로 들어온단다.\n박스 정리하기 딱 좋은 한 시간이구나.',
      tip: '잡기 사탕이 아니라 전송 사탕 2배니 묵혀 둔 전설·커뮤니티 데이 잉여 개체를 이때 보내렴.',
      featuredMons: [
        { dex: 66, name: '알통몬', role: '대량 발생' }
      ],
      bonuses: ['박사 전송 사탕 2배'],
      source: 'https://leekduck.com/events/pokemonspotlighthour2027-01-07/'
    }),
    E('super-mega-raid-day-jan09', '눈여아 슈퍼 메가 레이드 데이', '2027-01-09T14:00:00+09:00', '2027-01-09T17:00:00+09:00', 'raid', {
      badge: '슈퍼 메가 레이드 데이', pokemonId: 10285, priority: 72, boss: 'mega-froslass',
      tags: ['메가눈여아 첫 등장', '슈퍼 맥스', '무료 패스 6장', '웨더볼+'],
      desc: '1/9 14:00~17:00, 메가눈여아가 처음 등장하는 슈퍼 메가 레이드 데이란다.\n얼음·고스트라 불꽃·바위·고스트·강철·악이 1.6배로 꽂히는구나.',
      tip: '슈퍼 메가 레이드는 아무 체육관이 아니라 정해진 체육관에서만 열리니, 지도로 자리부터 확인하렴.\n잡은 눈여아는 메가 레벨 1이 열려 있어 바로 메가진화할 수 있단다.\n메가진화하면 얼음 스페셜 어택 「웨더볼+」를 쓸 수 있구나.',
      featuredMons: [
        { dex: 10285, name: '눈여아 (메가눈여아)', shiny: true, role: '슈퍼 메가 레이드 (메가 레벨 1 해금)' }
      ],
      bonuses: [
        '체육관 포토디스크에서 무료 레이드패스 최대 6장',
        '포획한 눈여아 메가 레벨 1 자동 해금 · 이로치 확률 업',
        '메가진화 시 얼음 「웨더볼+」 (트레이너 배틀 50 · 레이드 125)',
        '슈퍼 맥스 해금 · 글로벌 챌린지 달성 시 1/12 05:00~1/25 05:00 웨더볼+·CP 강화',
        '리모트 레이드 1일 상한 20회 (1/9 09:00 ~ 1/10 13:00)',
        '무료 타임드 리서치 · 헬가 조우·헬가 메가 에너지 300·프리미엄 배틀패스 1'
      ],
      tabLink: { href: 'raid/mega-froslass.html', label: '메가눈여아 보스 공략' },
      source: 'https://leekduck.com/events/froslass-super-mega-raid-day-2027/'
    }),
    E('max-monday-slowpoke', '다이맥스 야돈 맥스 먼데이', '2027-01-11T06:00:00+09:00', '2027-01-11T21:00:00+09:00', 'max', {
      badge: '맥스 먼데이', pokemonId: 79, priority: 45,
      desc: '1/11 맥스 먼데이 메인은 야돈(물·에스퍼)이란다.\n06:00~21:00 파워스팟이 평소보다 자주 새로고침되고 많이 열린단다.',
      tip: '야돈은 1/11~1/17 주간 맥스배틀에도 나올 수 있구나.\n전기·풀·벌레·고스트·악 맥스무브로 맞서 보렴.',
      featuredMons: [
        { dex: 79, name: '야돈', role: '다이맥스 맥스배틀' }
      ],
      bonuses: ['06:00~21:00 파워스팟 추가 출현·빠른 갱신'],
      source: 'https://leekduck.com/events/max-mondays-2027-01-11/'
    }),
    E('choose-your-path-jan12', 'Choose Your Path (1월 12일 · 탐험·포획·배틀)', '2027-01-12T10:00:00+09:00', '2027-01-18T20:00:00+09:00', 'event', {
      badge: '타임드 리서치', icon: 'calendar', priority: 35,
      desc: '1/12 10:00 ~ 1/18 20:00, 세 갈래 타임드 리서치 중 하나를 고르는 주간이란다.\n고른 갈래에 따라 과제와 보너스가 달라지구나.',
      tip: '갈래별 보너스는 아직 공지되지 않았단다.\n받은 시점 기준으로 만료되니 1/18 20:00 전에 다 깨 두렴.',
      source: 'https://leekduck.com/events/choose-your-path-daydream-destinations-2027-01-12/'
    }),
    E('mega-latias-jan2027', '메가라티아스 메가 레이드', '2027-01-13T06:00:00+09:00', '2027-01-19T22:00:00+09:00', 'raid', {
      badge: '메가 레이드', pokemonId: 10062, priority: 52, boss: 'mega-latias',
      desc: '메가라티아스가 1/13 06:00 ~ 1/19 22:00 메가 레이드에 나온단다.\n방어가 단단한 드래곤·에스퍼 보스라 인원을 넉넉히 모아 도전하렴.',
      tip: '1/13 18:00~19:00에는 메가라티아스 레이드 아워도 열린단다.\n라티오스보다 체력이 오래 버티니 파티를 꽉 채워 들어가렴.',
      featuredMons: [
        { dex: 10062, name: '메가라티아스', shiny: true, role: '메가 레이드 보스' },
        { dex: 380, name: '라티아스', shiny: true, role: '레이드 포획 · 이로치 가능' }
      ],
      bonuses: ['1/13 18:00~19:00 · 메가라티아스 레이드 아워'],
      tabLink: { href: 'raid/mega-latias.html', label: '메가라티아스 보스 공략' },
      source: 'https://leekduck.com/events/mega-latias-in-mega-raids-january-2027/'
    }),
    E('mega-latias-raid-hour', '메가라티아스 레이드 아워', '2027-01-13T18:00:00+09:00', '2027-01-13T19:00:00+09:00', 'raid', {
      badge: '레이드 아워', pokemonId: 10062, priority: 72, boss: 'mega-latias',
      desc: '1/13 18:00~19:00 체육관마다 메가라티아스가 몰려온단다.\n방어력이 높으니 인원이 모이는 번화가 체육관을 노려 보렴.',
      tip: '드래곤·얼음·악·고스트 딜러를 미리 편성해 두렴.',
      featuredMons: [
        { dex: 10062, name: '메가라티아스', shiny: true, role: '레이드 아워 보스' }
      ],
      tabLink: { href: 'raid/mega-latias.html', label: '메가라티아스 보스 공략' },
      source: 'https://leekduck.com/events/raidhour20270113/'
    }),
    E('shroomish-spotlight-jan14', '버섯꼬 스포트라이트 아워 (별의모래 2배)', '2027-01-14T18:00:00+09:00', '2027-01-14T19:00:00+09:00', 'spotlight', {
      badge: '스포트라이트', pokemonId: 285, priority: 64,
      desc: '1/14 18:00~19:00 버섯꼬가 대량 발생하고, 잡을 때마다 별의모래가 2배로 들어온단다.\n버섯꼬 자체가 기본 별의모래가 500인 포켓몬이라 효율이 엄청나구나.',
      tip: '기본 별의모래 500 × 2배 = 마리당 1,000, 별의조각까지 켜면 마리당 1,500이란다.\n별의모래 파밍용으로 절대 놓치지 말아야 할 한 시간이구나.',
      featuredMons: [
        { dex: 285, name: '버섯꼬', role: '대량 발생 · 기본 별모래 500' }
      ],
      bonuses: ['잡기 별의모래 2배 (마리당 기본 1,000 · 별의조각 시 1,500)'],
      source: 'https://leekduck.com/events/pokemonspotlighthour2027-01-14/'
    }),
    E('jan-community-day-2027', '카르본 커뮤니티 데이', '2027-01-16T14:00:00+09:00', '2027-01-16T17:00:00+09:00', 'community', {
      badge: '커뮤니티 데이', emoji: '🔥', pokemonId: 935, priority: 84,
      tags: ['카르본', '전용기 2종', '별모래 3배', '진화 조건 완화'],
      desc: '1/16 14:00~17:00, 2027년 1월 커뮤니티 데이 주인공으로 카르본이 찾아온단다.\n14:00~21:00에 진화시키면 카디나르마는 아머캐논, 파라블레이즈는 원념의칼을 배운단다.\n같은 시간 동안 파트너로 두고 에스퍼 3마리(카디나르마) 또는 고스트 3마리(파라블레이즈)만 이기면 진화 조건도 풀리는구나.',
      tip: '원래는 각 타입 30마리씩 이겨야 진화하는데 21:00까지 단 3마리로 줄어드니 꼭 이날 진화시키렴.\n14:00~21:00 일반 루어모듈에서도 카르본이 많이 나오고 이로치·스페셜 배경을 노릴 수 있단다.\n잡기 별의모래 3배와 사탕 2배까지 붙으니 별의조각과 파인열매를 챙겨 두렴.',
      featuredMons: [
        { dex: 935, name: '카르본', shiny: true, role: '대량 발생 · 스페셜 배경' },
        { dex: 936, name: '카디나르마', shiny: true, role: '진화 · 전용기 아머캐논' },
        { dex: 937, name: '파라블레이즈', shiny: true, role: '진화 · 전용기 원념의칼' }
      ],
      bonuses: [
        '포획 별의모래 3배 · 포획 사탕 2배 · Lv.31+ 사탕XL 확률 2배',
        '14:00~21:00 진화 조건 완화 (에스퍼/고스트 각 3승) 및 전용기 습득',
        '향로 3시간 · 루어 1시간 (14:00~21:00 일반 루어 카르본 대량 출현)',
        '14:00~21:00 특별 교환 +1회(최대 2회) · 교환 별의모래 50% 할인',
        'GO 스냅샷 서프라이즈 · 한정 필드 리서치'
      ],
      source: 'https://leekduck.com/events/january-communityday2027/',
      page: 'events/jan-community-day-2027.html'
    }),
    E('gmax-inteleon-makeup', '거다이맥스 인텔리레온 맥스배틀 데이 (재개최)', '2027-01-17T14:00:00+09:00', '2027-01-17T17:00:00+09:00', 'max', {
      badge: '맥스배틀 데이', emoji: '💥', pokemonId: 818, priority: 66, boss: 'gmax-inteleon',
      tags: ['GMT+8~14 한정', '거다이맥스 인텔리레온', '이로치 가능', '재개최'],
      desc: '1/17 14:00~17:00, 지난 12/5 맥스배틀 데이 때 접속 장애를 겪은 지역을 위한 거다이맥스 인텔리레온 재개최가 열린단다.\nGMT+8~GMT+14 시간대만 대상이라 우리나라도 해당되고, 6성 거다이맥스 인텔리레온이 파워스팟에 다시 나온단다. 이로치도 열려 있구나.',
      tip: '모든 파워스팟이 거다이맥스 배틀로 바뀌고 맥스파티클 수집 한도가 1,600까지 열린단다.\n1/17 00:00~17:00에는 탐색 맥스파티클 2배에 걸음 거리 1/4 혜택이 붙으니 Nearby에서 맥스파티클을 먼저 다 받아 두렴.\n12/5 유료 티켓을 산 사람은 같은 티켓과 리서치가 자동으로 들어오고, 새 티켓은 팔지 않는다는구나.',
      source: 'https://leekduck.com/events/gigantamax-inteleon-max-battle-day-makeup/',
      featuredMons: [
        { dex: 818, name: '거다이맥스 인텔리레온', shiny: true, role: '6성 맥스배틀 · 이로치 가능' }
      ],
      bonuses: [
        '모든 파워스팟이 거다이맥스 배틀로 전환',
        '맥스파티클 수집 한도 1,600 · 파워스팟 맥스파티클 8배',
        '파워스팟 추가 활성 · 빠른 갱신',
        '1/17 00:00~17:00 · 탐색 맥스파티클 2배, 걸음 거리 1/4',
        '하루 스페셜 교환 최대 3회',
        '리모트 레이드 1일 한도 10→20회 (1/17 09:00~18:00)'
      ],
      tabLink: { href: 'raid/gmax-inteleon.html', label: '인텔리레온 보스 공략' }
    }),
    E('max-monday-mareanie', '다이맥스 시마사리 맥스 먼데이', '2027-01-18T06:00:00+09:00', '2027-01-18T21:00:00+09:00', 'max', {
      badge: '맥스 먼데이', pokemonId: 747, priority: 45,
      desc: '1/18 맥스 먼데이 메인은 시마사리(독·물)란다.\n06:00~21:00 파워스팟이 평소보다 자주 새로고침되고 많이 열린단다.',
      tip: '시마사리는 1/18~1/24 주간 맥스배틀에도 나올 수 있구나.\n전기·땅·에스퍼 맥스무브로 맞서 보렴.',
      featuredMons: [
        { dex: 747, name: '시마사리', role: '다이맥스 맥스배틀' }
      ],
      bonuses: ['06:00~21:00 파워스팟 추가 출현·빠른 갱신'],
      source: 'https://leekduck.com/events/max-mondays-2027-01-18/'
    }),
    E('gone-fishing-2027', 'Gone Fishing 이벤트', '2027-01-19T10:00:00+09:00', '2027-01-25T20:00:00+09:00', 'event', {
      badge: '메인 이벤트', pokemonId: 746, priority: 58,
      tags: ['약어리 첫 등장', '이로치 싸리용 첫 등장', '비 루어모듈 2배', 'GO 패스'],
      desc: '1/19 10:00 ~ 1/25 20:00, 낚시 테마의 「Gone Fishing」 이벤트가 열린단다.\n약어리가 파티 플레이 조우로 처음 등장하고, 싸리용은 1성 레이드에서 이로치로 처음 등장하구나.\n약어리는 트레이너 배틀에서 남은 HP가 25% 이상이면 군집 모습(공격·방어 1단계 상승), 25% 미만이면 단독 모습으로 바뀌며 부스트가 풀린단다. 약어리는 이로치가 아직 없구나.\n야생에는 콘치·잉어킹·총어·형광어가 몰려오고 모두 이로치가 열려 있단다.',
      tip: '싸리용은 한국이 속한 아시아태평양 지역에서 뻗은 모습(Stretchy)으로 나오고, 아메리카는 처진 모습(Droopy), 유럽·중동·아프리카는 젖힌 모습(Curly)이란다.\n비 루어모듈은 이벤트 기간에 맞춰 2배로 오래 가고 이벤트 포켓몬만 꾀는데, 1/22 10:00부터는 아쿠스타·만타인·고래왕·탱그릴·시마사리도 더 꾄단다. 갸라도스와 고래왕은 아주 운이 좋아야 이로치로 만난단다.\n필드 리서치는 이벤트 포켓몬 조우를 주고, 일부 과제에서는 야도란 메가 에너지도 준단다.\nGO 패스: Gone Fishing은 1/19 10:00에 자동으로 받아지고, 1/23 10:00~1/25 20:00에는 GO 포인트 일일 한도가 풀린단다. 보상은 1/27 20:00 전에 받아 두렴.',
      source: 'https://leekduck.com/events/gone-fishing-2027/',
      featuredMons: [
        { dex: 746, name: '약어리', role: '파티 플레이 첫 등장 · 이로치 불가', group: '파티 플레이' },
        { dex: 10127, name: '약어리 (군집 모습)', role: 'HP 25% 이상 · 공격·방어 1단계 상승' },
        { dex: 10259, name: '싸리용 (뻗은 모습)', shiny: true, group: '레이드', groupNote: '한국은 아시아태평양 · 뻗은 모습', role: '1성 레이드 · 이로치 첫 등장' },
        { dex: 771, name: '해무기', shiny: true, role: '3성 레이드' },
        { dex: 977, name: '어써러셔', shiny: true, role: '3성 레이드' },
        { dex: 118, name: '콘치', shiny: true, group: '야생' },
        { dex: 129, name: '잉어킹', shiny: true },
        { dex: 223, name: '총어', shiny: true },
        { dex: 456, name: '형광어', shiny: true },
        { dex: 79, name: '야돈', shiny: true, group: '비 루어모듈', groupNote: '1/22 10:00부터 아쿠스타·만타인·고래왕·탱그릴·시마사리 추가' },
        { dex: 90, name: '셀러', shiny: true },
        { dex: 120, name: '별가사리', shiny: true },
        { dex: 130, name: '갸라도스', shiny: true, role: '매우 희귀 이로치' },
        { dex: 131, name: '라프라스', shiny: true },
        { dex: 160, name: '장크로다일', shiny: true },
        { dex: 319, name: '샤크니아', shiny: true },
        { dex: 320, name: '고래왕자', shiny: true },
        { dex: 751, name: '물거미', shiny: true },
        { dex: 846, name: '찌로꼬치', role: '이로치 불가' },
        { dex: 121, name: '아쿠스타', shiny: true },
        { dex: 226, name: '만타인', shiny: true },
        { dex: 321, name: '고래왕', shiny: true, role: '매우 희귀 이로치' },
        { dex: 592, name: '탱그릴', shiny: true },
        { dex: 747, name: '시마사리', shiny: true }
      ],
      bonuses: [
        '약어리 파티 플레이 첫 등장 · 이로치 싸리용 1성 레이드 첫 등장',
        '야생 콘치·잉어킹·총어·형광어 (모두 이로치 가능)',
        '비 루어모듈 · 야돈·셀러·별가사리·잉어킹·갸라도스·라프라스·장크로다일·샤크니아·고래왕자·물거미·찌로꼬치 (찌로꼬치는 이로치 불가)',
        '1/22 10:00~ 추가 비 루어모듈 · 아쿠스타·만타인·고래왕·탱그릴·시마사리 (갸라도스·고래왕은 매우 희귀 이로치)',
        '레이드 · 1성 싸리용 / 3성 해무기·어써러셔 (모두 이로치 가능)',
        '필드 리서치 이벤트 조우 · 일부 과제 야도란 메가 에너지',
        'GO 패스 랭크 1 · 비 루어모듈 2배 지속 (디럭스 레이드 승리 XP 2배) · 랭크 20 Nice 이상 스로우 XP 2배',
        'GO 패스 1/23 10:00~1/25 20:00 GO 포인트 일일 한도 없음 · 보상 만료 1/27 20:00'
      ]
    }),
    E('raikou-entei-suicune-jan2027', '라이코·앤테이·스이쿤 5성 레이드', '2027-01-20T06:00:00+09:00', '2027-01-26T22:00:00+09:00', 'raid', {
      badge: '5성 레이드', pokemonId: 243, priority: 64, boss: 'raikou',
      tags: ['성도 전설 3종', '이로치 가능'],
      desc: '1/20 06:00 ~ 1/26 22:00, 성도 지방의 전설 라이코·앤테이·스이쿤이 5성 레이드에 나온단다.\n전기(땅 약점)·불꽃(물·땅·바위 약점)·물(전기·풀 약점) 세 마리가 번갈아 뜨는구나.',
      tip: '1/20 18:00~19:00에는 세 마리 레이드 아워도 열린단다.\n원하는 보스 알을 확인하고 파티를 골라 들어가렴.',
      featuredMons: [
        { dex: 243, name: '라이코', shiny: true, role: '5성 레이드 보스' },
        { dex: 244, name: '앤테이', shiny: true, role: '5성 레이드 보스' },
        { dex: 245, name: '스이쿤', shiny: true, role: '5성 레이드 보스' }
      ],
      bonuses: ['세 마리 모두 이로치 등장 가능', '1/20 18:00~19:00 · 라이코·앤테이·스이쿤 레이드 아워'],
      tabLink: { href: 'raid/raikou.html', label: '라이코 보스 공략' },
      source: 'https://leekduck.com/events/raikou-entei-suicune-in-5-star-raid-battles-january-2027/'
    }),
    E('mega-mawile-jan2027', '메가입치트 메가 레이드', '2027-01-20T06:00:00+09:00', '2027-01-26T22:00:00+09:00', 'raid', {
      badge: '메가 레이드', pokemonId: 10052, priority: 44, boss: 'mega-mawile',
      desc: '메가입치트가 1/20 06:00 ~ 1/26 22:00 메가 레이드에 나온단다.\n강철·페어리 조합이라 불꽃과 땅이 1.6배 약점이구나.',
      tip: '잡을 때는 일반 입치트로 나오고 이로치도 열려 있단다.\n불꽃·땅 딜러를 데려가면 편하게 끊을 수 있구나.',
      featuredMons: [
        { dex: 10052, name: '메가입치트', shiny: true, role: '메가 레이드 보스' },
        { dex: 303, name: '입치트', shiny: true, role: '레이드 포획 · 이로치 가능' }
      ],
      tabLink: { href: 'raid/mega-mawile.html', label: '메가입치트 보스 공략' },
      source: 'https://leekduck.com/events/mega-mawile-in-mega-raids-january-2027/'
    }),
    E('raikou-entei-suicune-raid-hour', '라이코·앤테이·스이쿤 레이드 아워', '2027-01-20T18:00:00+09:00', '2027-01-20T19:00:00+09:00', 'raid', {
      badge: '레이드 아워', pokemonId: 243, priority: 72, boss: 'raikou',
      desc: '1/20 18:00~19:00 라이코·앤테이·스이쿤이 체육관마다 몰려온단다.\n체육관마다 뜨는 전설이 다르니 가까운 곳부터 확인해 보렴.',
      tip: '라이코는 땅, 앤테이는 물·땅·바위, 스이쿤은 전기·풀로 찌르면 된단다.',
      featuredMons: [
        { dex: 243, name: '라이코', shiny: true, role: '레이드 아워 보스' },
        { dex: 244, name: '앤테이', shiny: true, role: '레이드 아워 보스' },
        { dex: 245, name: '스이쿤', shiny: true, role: '레이드 아워 보스' }
      ],
      tabLink: { href: 'raid/raikou.html', label: '라이코 보스 공략' },
      source: 'https://leekduck.com/events/raidhour20270120/'
    }),
    E('goldeen-remoraid-finneon-spotlight-jan21', '콘치·총어·형광어 스포트라이트 (진화 XP 2배)', '2027-01-21T18:00:00+09:00', '2027-01-21T19:00:00+09:00', 'spotlight', {
      badge: '스포트라이트', pokemonId: 118, priority: 50,
      desc: '1/21 18:00~19:00 콘치·총어·형광어가 함께 쏟아지고, 진화 XP가 2배가 된단다.\nGone Fishing 주간과 맞물린 물 타입 스포트라이트구나.',
      tip: '행복의알을 켜고 사탕 넉넉한 포켓몬을 몰아 진화시키면 XP를 크게 챙길 수 있단다.',
      featuredMons: [
        { dex: 118, name: '콘치', role: '대량 발생' },
        { dex: 223, name: '총어', role: '대량 발생' },
        { dex: 456, name: '형광어', role: '대량 발생' }
      ],
      bonuses: ['진화 XP 2배'],
      source: 'https://leekduck.com/events/pokemonspotlighthour2027-01-21/'
    }),
    E('max-battle-day-jan23', '거다이맥스 스트린더 맥스배틀 데이', '2027-01-23T14:00:00+09:00', '2027-01-23T17:00:00+09:00', 'max', {
      badge: '맥스배틀 데이', emoji: '💥', pokemonId: 849, priority: 68, boss: 'gmax-toxtricity',
      tags: ['거다이맥스 스트린더', '6성 맥스배틀', '이로치 가능', '하이·로우한 모습'],
      desc: '1/23 14:00~17:00 모든 파워스팟이 거다이맥스 배틀로 바뀌고, 6성 거다이맥스 스트린더가 나온단다.\n하이한 모습과 로우한 모습 중 어느 쪽이 나올지는 격파한 뒤에야 확인되구나. 이로치도 가능하단다.',
      tip: '전기·독 복합이라 땅 맥스무브가 2.56배 이중 약점으로 꽂힌단다. 에스퍼 맥스무브도 1.6배로 들어가니 함께 섞어 보렴.\n모든 파워스팟이 거다이맥스 배틀로 바뀌고 맥스파티클 한도가 1,600까지 열린단다. 1/23 00:00~17:00에는 탐색 맥스파티클 2배에 걸음 거리 1/4 혜택이 붙으니 Nearby에서 맥스파티클을 먼저 다 받아 두렴.\n리모트 레이드 1일 한도는 1/23 09:00 ~ 1/24 13:00에 20회로 오르고, 하루 스페셜 교환도 3회까지 열린단다.',
      source: 'https://leekduck.com/events/gigantamax-toxtricity-max-battle-day-2027/',
      featuredMons: [
        { dex: 10219, name: '거다이맥스 스트린더 (하이한 모습)', shiny: true, role: '6성 맥스배틀 · 격파 후 확인' },
        { dex: 10228, name: '거다이맥스 스트린더 (로우한 모습)', shiny: true, role: '6성 맥스배틀 · 격파 후 확인' }
      ],
      bonuses: [
        '모든 파워스팟이 거다이맥스 배틀로 전환',
        '맥스파티클 수집 한도 1,600 · 파워스팟 맥스파티클 8배',
        '파워스팟 추가 활성 · 빠른 갱신',
        '1/23 00:00~17:00 · 탐색 맥스파티클 2배, 걸음 거리 1/4',
        '하루 스페셜 교환 최대 3회',
        '리모트 레이드 1일 한도 10→20회 (1/23 09:00 ~ 1/24 13:00)'
      ],
      tabLink: { href: 'raid/gmax-toxtricity.html', label: '스트린더 보스 공략' }
    }),
    E('max-monday-trapinch', '다이맥스 톱치 맥스 먼데이', '2027-01-25T06:00:00+09:00', '2027-01-25T21:00:00+09:00', 'max', {
      badge: '맥스 먼데이', pokemonId: 328, priority: 45,
      desc: '1/25 맥스 먼데이 메인은 톱치(땅)란다.\n06:00~21:00 파워스팟이 평소보다 자주 새로고침되고 많이 열린단다.',
      tip: '톱치는 1/25~1/31 주간 맥스배틀에도 나올 수 있구나.\n물·풀·얼음 맥스무브로 맞서 보렴.',
      featuredMons: [
        { dex: 328, name: '톱치', role: '다이맥스 맥스배틀' }
      ],
      bonuses: ['06:00~21:00 파워스팟 추가 출현·빠른 갱신'],
      source: 'https://leekduck.com/events/max-mondays-2027-01-25/'
    }),
    E('choose-your-path-jan26', 'Choose Your Path (1월 26일 · 탐험·포획·배틀)', '2027-01-26T10:00:00+09:00', '2027-02-01T20:00:00+09:00', 'event', {
      badge: '타임드 리서치', icon: 'calendar', priority: 35,
      desc: '1/26 10:00 ~ 2/1 20:00, 세 갈래 타임드 리서치 중 하나를 고르는 주간이란다.\n고른 갈래에 따라 과제와 보너스가 달라지구나.',
      tip: '갈래별 보너스는 아직 공지되지 않았단다.\n받은 시점 기준으로 만료되니 2/1 20:00 전에 다 깨 두렴.',
      source: 'https://leekduck.com/events/choose-your-path-daydream-destinations-2027-01-26/'
    }),
    E('reshiram-jan2027', '레시라무 5성 레이드', '2027-01-27T06:00:00+09:00', '2027-02-02T22:00:00+09:00', 'raid', {
      badge: '5성 레이드', pokemonId: 643, priority: 70, boss: 'reshiram',
      tags: ['드래곤·불꽃', '이로치 가능'],
      desc: '1/27 06:00 ~ 2/2 22:00, 레시라무가 5성 레이드에 돌아온단다.\n드래곤·불꽃 조합이라 땅·바위·드래곤이 1.6배 약점이구나.',
      tip: '불꽃 레이드 1티어 딜러라 사탕·고개체 파밍 가치가 높단다.\n1/27 18:00~19:00 레이드 아워도 놓치지 마렴.',
      featuredMons: [
        { dex: 643, name: '레시라무', shiny: true, role: '5성 레이드 보스' }
      ],
      bonuses: ['이로치 등장 가능', '1/27 18:00~19:00 · 레시라무 레이드 아워'],
      tabLink: { href: 'raid/reshiram.html', label: '레시라무 보스 공략' },
      source: 'https://leekduck.com/events/reshiram-in-5-star-raid-battles-january-2027/'
    }),
    E('mega-steelix-jan2027', '메가강철톤 메가 레이드', '2027-01-27T06:00:00+09:00', '2027-02-02T22:00:00+09:00', 'raid', {
      badge: '메가 레이드', pokemonId: 10072, priority: 44, boss: 'mega-steelix',
      desc: '메가강철톤이 1/27 06:00 ~ 2/2 22:00 메가 레이드에 나온단다.\n강철·땅 조합이라 불꽃·물·격투·땅이 1.6배 약점이구나.',
      tip: '방어력이 매우 높은 보스니 화력이 좋은 불꽃·물·격투 딜러로 들어가렴.\n잡을 때는 강철톤으로 나오고 이로치도 가능하단다.',
      featuredMons: [
        { dex: 10072, name: '메가강철톤', shiny: true, role: '메가 레이드 보스' },
        { dex: 208, name: '강철톤', shiny: true, role: '레이드 포획 · 이로치 가능' }
      ],
      tabLink: { href: 'raid/mega-steelix.html', label: '메가강철톤 보스 공략' },
      source: 'https://leekduck.com/events/mega-steelix-in-mega-raids-january-2027/'
    }),
    E('reshiram-raid-hour', '레시라무 레이드 아워', '2027-01-27T18:00:00+09:00', '2027-01-27T19:00:00+09:00', 'raid', {
      badge: '레이드 아워', pokemonId: 643, priority: 74, boss: 'reshiram',
      desc: '1/27 18:00~19:00 체육관마다 레시라무가 몰려온단다.\n땅·바위·드래곤 파티로 빠르게 돌려 보렴.',
      tip: '원시그란돈이나 메가한카리아스·레쿠쟈를 세워 두면 화력과 사탕을 함께 챙길 수 있구나.',
      featuredMons: [
        { dex: 643, name: '레시라무', shiny: true, role: '레이드 아워 보스' }
      ],
      tabLink: { href: 'raid/reshiram.html', label: '레시라무 보스 공략' },
      source: 'https://leekduck.com/events/raidhour20270127/'
    }),
    E('stunky-spotlight-jan28', '스컹뿡 스포트라이트 아워 (포획 XP 2배)', '2027-01-28T18:00:00+09:00', '2027-01-28T19:00:00+09:00', 'spotlight', {
      badge: '스포트라이트', pokemonId: 434, priority: 50,
      desc: '1/28 18:00~19:00 스컹뿡이 대량 발생하고, 잡을 때마다 XP가 2배로 들어온단다.\n1월 마지막 스포트라이트 아워구나.',
      tip: '엑설런트 던지기 연습과 행복의알을 곁들이면 XP를 알차게 모을 수 있단다.',
      featuredMons: [
        { dex: 434, name: '스컹뿡', role: '대량 발생' }
      ],
      bonuses: ['잡기 XP 2배'],
      source: 'https://leekduck.com/events/pokemonspotlighthour2027-01-28/'
    }),
    E('super-mega-raid-day-jan30', '슈퍼 메가 레이드 데이 (1월 30일)', '2027-01-30T14:00:00+09:00', '2027-01-30T17:00:00+09:00', 'raid', {
      badge: '슈퍼 메가 레이드 데이', icon: 'raid', priority: 72,
      desc: '1/30 14:00~17:00, 1월 두 번째 슈퍼 메가 레이드 데이가 열린단다.\n보스는 아직 공개되지 않았구나.',
      tip: '연휴가 끝난 직후 주말이란다.\n메가 에너지가 모자란 포켓몬을 이날 하나 정해 두렴.',
      source: 'https://leekduck.com/events/super-mega-raid-day-january-30-2027/'
    }),
    E('feb-community-day-2027', '2월 커뮤니티 데이 2027', '2027-02-06T14:00:00+09:00', '2027-02-06T17:00:00+09:00', 'community', {
      badge: '커뮤니티 데이', icon: 'party', priority: 78,
      desc: '2/6 14:00~17:00, 2월 커뮤니티 데이가 열린단다.\n대상 포켓몬은 아직 공지되지 않았구나.',
      tip: '그날 세 시간은 볼과 향로를 넉넉히 챙기렴.\n세부 보너스가 풀리면 다시 짚어 보자꾸나.',
      source: 'https://leekduck.com/events/february-communityday2027/'
    }),
    E('raid-day-feb13', '레이드 데이 (2월 13일)', '2027-02-13T14:00:00+09:00', '2027-02-13T17:00:00+09:00', 'raid', {
      badge: '레이드 데이', icon: 'raid', priority: 70,
      desc: '2/13 14:00~17:00, 2월 레이드 데이가 열린단다.\n주인공 포켓몬은 아직 공지되지 않았구나.',
      tip: '레이드 데이는 그날 세 시간 동안 보스가 몰려오는 날이란다.\n체육관 몇 곳을 미리 찾아 두렴.',
      source: 'https://leekduck.com/events/raid-day-february-2027/'
    }),
    E('choose-your-path-feb16', 'Choose Your Path (2월 16일 · 탐험·포획·배틀)', '2027-02-16T10:00:00+09:00', '2027-02-21T20:00:00+09:00', 'event', {
      badge: '타임드 리서치', icon: 'calendar', priority: 35,
      desc: '2/16 10:00 ~ 2/21 20:00, 세 갈래 타임드 리서치 중 하나를 고르는 주간이란다.\n고른 갈래에 따라 과제와 보너스가 달라지구나.',
      tip: '갈래별 보너스는 아직 공지되지 않았단다.\nGO 투어 주간과 붙어 있으니 2/21 20:00 전에 다 깨 두렴.',
      source: 'https://leekduck.com/events/choose-your-path-daydream-destinations-2027-02-16/'
    }),
    E('go-tour-alola-kaohsiung-2027', 'GO 투어: 알로라 · 카오슝 2027 (현장)', '2027-02-19T10:00:00+09:00', '2027-02-21T18:00:00+09:00', 'event', {
      badge: '현장 이벤트', icon: 'party', priority: 88,
      tags: ['대만 카오슝', '타입:널 첫 등장', '현장 유료 티켓'],
      desc: '2027/2/19~21 사흘, 대만 카오슝 러브리버만·피어2아트센터에서 현지 09:00~17:00(한국 시각 10:00~18:00)에 열린단다.\n같은 주말 미국 LA 로즈볼 스타디움에서도 같은 이름의 현장 이벤트가 현지 시각으로 열린단다.',
      tip: '현장 티켓은 하루짜리 NT$818이고, 저녁 17:00~19:00(한국 18:00~20:00) 울트라 나이트는 NT$529를 따로 내야 한단다.\n타입:널이 5성 레이드와 스페셜리서치로 처음 나오고, 파트너로 하트 20개를 모은 뒤 사탕 50개를 쓰면 실버디로 진화한단다. 티켓 소지자는 고른 갈래에 따라 풀·불꽃·물 메모리 샤드를 받고 타입:널 레이드에서 메모리 샤드를 먼저 모을 수 있구나.\n실버디는 모은 메모리 샤드를 메모리 디스크로 바꿔 노말을 뺀 17타입으로 폼을 바꾸고, 전용기 멀티어택은 타입에 맞춰 어드벤처 이펙트를 낸단다. 같은 타입 포획 확률을 크게 올리고 울트라비스트·네크로즈마 레이드에서 공격을 강화하며, 최대 24시간까지 늘릴 수 있지만 다른 어드벤처 이펙트와 겹쳐 쓸 수 없단다.\n티켓에는 이로치 베베놈 마스터워크 리서치가 붙고, 10km 알에서는 이로치 큐아링이 처음 나온단다.',
      source: 'https://leekduck.com/events/pokemon-go-tour-alola-kaohsiung-2027/',
      featuredMons: [
        { dex: 772, name: '타입:널', shiny: true, role: '5성 레이드 · 스페셜리서치' },
        { dex: 773, name: '실버디', shiny: true, role: '타입:널 진화' },
        { dex: 764, name: '큐아링', shiny: true, role: '10km 알 · 이로치 첫 등장' },
        { dex: 803, name: '베베놈', shiny: true, role: '마스터워크 리서치' }
      ],
      bonuses: [
        '현장 하루 티켓 NT$818 · 울트라 나이트 NT$529 별도',
        '이로치 확률 상승 · 알 부화 거리 1/2',
        '특별 교환 하루 6회 · 교환 별의모래 1/2',
        '체육관 사진 디스크에서 하루 레이드 패스 9장',
        '메모리 샤드 → 메모리 디스크로 실버디 17타입 폼 체인지 (노말 타입 포획·레이드·알은 샤드 미획득)',
        '전용기 멀티어택 어드벤처 이펙트 · 같은 타입 포획률 대폭 상승, 울트라비스트·네크로즈마 레이드 공격 강화 (최대 24시간, 다른 어드벤처 이펙트 중복 불가)',
        '티켓 소지자 · 타입:널 레이드·활동으로 메모리 샤드 선획득 (일반 트레이너는 2/22부터)'
      ]
    }),
    E('go-tour-alola-global-2027', 'Pokémon GO Tour: Alola 글로벌 2027', '2027-02-27T10:00:00+09:00', '2027-02-28T18:00:00+09:00', 'event', {
      badge: 'GO 투어', icon: 'party', priority: 96,
      desc: '2/27~2/28 이틀, 매일 10:00~18:00 알로라 지방을 테마로 GO 투어 글로벌 이벤트가 열린단다.\n타입:널이 처음 등장하고, 이로치 큐아링이 10km 알에서 처음 나오구나.',
      tip: '무료로도 즐길 수 있고, 유료 티켓(US$14.99)을 사면 이로치 베베놈 마스터워크 리서치와 이로치 확률 상승이 붙는단다.\n토요일은 루나아라, 일요일은 솔가레오가 5성에 나오니 요일을 보고 계획을 세우렴.\n2/22(월)부터는 전 세계 트레이너가 타입:널 레이드에서 메모리 샤드를 얻을 수 있으니 글로벌 전에 미리 모아 두렴.\n글로벌 기간에는 모든 트레이너가 타입:널 스페셜리서치를 무료로 받고, 3/1 10:00부터는 Lv.33 이상이면 누구나 타입:널 스페셜리서치를 받는단다.\n실버디는 메모리 디스크로 17타입 폼 체인지를 하고, 전용기 멀티어택 어드벤처 이펙트는 같은 타입 포획 확률을 크게 올리며 울트라비스트·네크로즈마 레이드 공격을 강화한단다(최대 24시간, 다른 어드벤처 이펙트 중복 불가).',
      source: 'https://leekduck.com/events/pokemon-go-tour-alola-global-2027/',
      featuredMons: [
        { dex: 772, name: '타입:널', shiny: true, role: '첫 등장 · 5성 레이드 · 무료 스페셜리서치' },
        { dex: 773, name: '실버디', shiny: true, role: '타입:널 진화 · 이로치 첫 등장' },
        { dex: 764, name: '큐아링', shiny: true, role: '10km 알 · 이로치 첫 등장' },
        { dex: 792, name: '루나아라', shiny: true, role: '2/27 5성 레이드' },
        { dex: 791, name: '솔가레오', shiny: true, role: '2/28 5성 레이드' },
        { dex: 785, name: '카푸꼬꼬', role: '5성 레이드 · 향로 등장' },
        { dex: 786, name: '카푸나비나', role: '5성 레이드 · 향로 등장' },
        { dex: 787, name: '카푸브루루', role: '5성 레이드 · 향로 등장' },
        { dex: 788, name: '카푸느지느', role: '5성 레이드 · 향로 등장' },
        { dex: 25, name: '코스튬 피카츄 4종', shiny: true, role: '1성 레이드 (엘리오·셀레네 모자)' }
      ],
      bonuses: [
        '이틀 모두 교환 하루 6회 · 교환 별의모래 1/2',
        '파트너 하트 하루 3개 (포핀 쓰면 6개)',
        '유료 티켓: 이로치 확률 상승 · 향로 2배 · 하루 레이드 패스 9장',
        '유료 티켓: 이로치 베베놈 마스터워크 리서치',
        '2/22(월)부터 전 세계 타입:널 레이드에서 메모리 샤드 획득 가능',
        '글로벌 기간 타입:널 스페셜리서치 무료 지급 · 3/1 10:00~ Lv.33 이상 누구나 무료 지급',
        '메모리 샤드 → 메모리 디스크로 실버디 17타입 폼 체인지 (노말 타입 포획·레이드·알은 샤드 미획득)',
        '전용기 멀티어택 어드벤처 이펙트 · 같은 타입 포획률 대폭 상승, 울트라비스트·네크로즈마 레이드 공격 강화 (최대 24시간)'
      ]
    }),

    // ── GO 배틀리그 로테이션 (2026-12-08 leekduck 대조 · PT 13:00 = KST 다음 날 06:00) ────
    E('gbl-twilight-final', '배틀리그: 마스터리그 + 메가 캐치컵 (Twilight Trails 마지막 주)', '2026-11-25T06:00:00+09:00', '2026-12-02T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 20,
      desc: '11/25 06:00부터 12/2 06:00까지 마스터리그와 메가 캐치컵이 함께 열린단다.\n메가 캐치컵은 1,500 이하이면서 Twilight Trails 시즌에 잡은 포켓몬만 나갈 수 있구나.',
      tip: '이번 주는 승리 보상 별의모래가 4배란다(세트 완료 보상은 제외).\n12/2 06:00에 시즌이 끝나니 랭크 보상은 그 전에 받으렴.',
      source: 'https://leekduck.com/events/gbl-twilight-trails_master-league_mega-catch-cup-great-league-edition/'
    }),
    E('gbl-dec-w1', '배틀리그 개막: 슈퍼·하이퍼·마스터 메가 에디션', '2026-12-02T06:00:00+09:00', '2026-12-09T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 40, searchPreset: 'pvp',
      desc: '12/2 06:00에 새 시즌이 열리고 12/9 06:00까지 세 리그가 함께 진행된단다.\n슈퍼 1,500 · 하이퍼 2,500 · 마스터 무제한에 모두 메가진화가 허용이구나.',
      tip: '개막 주는 랭크가 초기화되고 승리 별의모래가 4배란다.\n목요일 GO 배틀 데이는 세트 한도가 5→10으로 늘어난단다.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_great-league-mega-edition_ultra-league-mega-edition_master-league-mega-edition-split-1/'
    }),
    E('gbl-dec-w2', '배틀리그: 슈퍼리그 메가 에디션 + 마운틴컵', '2026-12-09T06:00:00+09:00', '2026-12-16T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 30, searchPreset: 'pvp',
      desc: '12/9 06:00 ~ 12/16 06:00, 슈퍼리그 메가 에디션과 마운틴컵이 열린단다.\n마운틴컵은 1,500 이하에 바위·땅·얼음·강철만 나갈 수 있구나.',
      tip: '마운틴컵은 메가진화가 안 되니 메가 없이 파티를 짜렴.\n이번 주는 승리 별의모래 배수가 없으니 랭크 올리기를 목표로 하렴.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_great-league-mega-edition_mountain-cup-great-league-edition/'
    }),
    E('gbl-dec-w3', '배틀리그: 하이퍼리그 메가 에디션 + 홀리데이컵', '2026-12-16T06:00:00+09:00', '2026-12-23T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 30, searchPreset: 'pvp',
      desc: '12/16 06:00 ~ 12/23 06:00, 하이퍼리그 메가 에디션과 홀리데이컵이 열린단다.\n홀리데이컵은 1,500 이하에 노말·풀·전기·비행·얼음·고스트만 나갈 수 있구나.',
      tip: '홀리데이컵은 나갈 수 있는 타입이 여섯 개뿐이라 상성 짜기가 핵심이란다.\n하이퍼리그는 2,500 상한에 메가까지 허용이구나.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_ultra-league-mega-edition_holiday-cup-great-league-edition/'
    }),
    E('gbl-dec-w4', '배틀리그: 마스터리그 메가 에디션 + 홀리데이컵', '2026-12-23T06:00:00+09:00', '2026-12-30T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 35, searchPreset: 'pvp',
      desc: '12/23 06:00 ~ 12/30 06:00, 마스터리그 메가 에디션과 홀리데이컵이 열린단다.\n이번 주는 승리 보상 별의모래가 4배란다(세트 완료 보상은 제외).',
      tip: '마스터리그는 CP 제한이 없어서 50레벨 개체가 그대로 나간단다.\n연휴에 시간이 비면 이 주에 몰아 돌리렴.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_master-league-mega-edition_holiday-cup-great-league-edition/'
    }),
    E('gbl-dec-w5', '배틀리그: 슈퍼·하이퍼·마스터 메가 에디션 (연말)', '2026-12-30T06:00:00+09:00', '2027-01-06T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 30, searchPreset: 'pvp',
      desc: '12/30 06:00부터 새해 1/6 06:00까지 세 리그가 다시 함께 열린단다.\n슈퍼 1,500 · 하이퍼 2,500 · 마스터 무제한에 모두 메가진화가 허용이구나.',
      tip: '이 주도 승리 별의모래가 4배라 새해 연휴에 모으기 좋단다.\n시즌은 3월까지 이어지니 랭크는 천천히 올려도 된단다.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_great-league-mega-edition_ultra-league-mega-edition_master-league-mega-edition-split-2/'
    }),
    E('gbl-jan-w1', '배틀리그: 슈퍼리그 메가 에디션 + 파이팅컵', '2027-01-06T06:00:00+09:00', '2027-01-13T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 30, searchPreset: 'pvp',
      desc: '1/6 06:00 ~ 1/13 06:00, 슈퍼리그 메가 에디션과 파이팅컵이 열린단다.\n파이팅컵은 1,500 이하에 격투 타입만 나갈 수 있고, 비행·에스퍼·고스트는 빠진단다.',
      tip: '파이팅컵에는 메가진화 허용 표시가 없으니 메가 없이 파티를 짜렴.\n에스퍼·페어리 카운터를 한 장씩 챙겨 두렴.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_great-league-mega-edition_fighting-cup-great-league-edition/'
    }),
    E('gbl-jan-w2', '배틀리그: 하이퍼리그 메가 에디션 + 정글컵', '2027-01-13T06:00:00+09:00', '2027-01-20T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 30, searchPreset: 'pvp',
      desc: '1/13 06:00 ~ 1/20 06:00, 하이퍼리그 메가 에디션과 정글컵이 열린단다.\n정글컵은 1,500 이하에 노말·풀·전기·벌레·비행·독·땅·악 타입만 나갈 수 있구나.',
      tip: '정글컵은 나갈 수 있는 타입이 여덟 개라 상성 짜기가 핵심이란다.\n하이퍼리그는 2,500 상한에 메가까지 허용이구나.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_ultra-league-mega-edition_jungle-cup-great-league-edition/'
    }),
    E('gbl-jan-w3', '배틀리그: 마스터리그 메가 에디션 + 마스터리그', '2027-01-20T06:00:00+09:00', '2027-01-27T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 35, searchPreset: 'pvp',
      desc: '1/20 06:00 ~ 1/27 06:00, 마스터리그 메가 에디션과 마스터리그가 함께 열린단다.\n이번 주는 승리 보상 별의모래가 4배란다(세트 완료 보상은 제외).',
      tip: '마스터리그는 CP 제한이 없어서 50레벨 개체가 그대로 나간단다.\n별의모래 4배 주간이니 여기서 몰아 모으렴.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_master-league-mega-edition_master-league/'
    }),
    E('gbl-jan-w4', '배틀리그: 슈퍼·하이퍼·마스터 메가 에디션', '2027-01-27T06:00:00+09:00', '2027-02-03T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 35, searchPreset: 'pvp',
      desc: '1/27 06:00 ~ 2/3 06:00, 세 리그가 다시 함께 열린단다.\n슈퍼 1,500 · 하이퍼 2,500 · 마스터 무제한에 모두 메가진화가 허용이구나.',
      tip: '이 주도 승리 별의모래가 4배란다.\n세 리그가 다 열리니 자신 있는 리그로 랭크를 올리렴.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_great-league-mega-edition_ultra-league-mega-edition_master-league-mega-edition-split-3/'
    }),
    E('gbl-feb-w1', '배틀리그: 슈퍼리그 메가 에디션 + 마스터리그', '2027-02-03T06:00:00+09:00', '2027-02-10T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 30, searchPreset: 'pvp',
      desc: '2/3 06:00 ~ 2/10 06:00, 슈퍼리그 메가 에디션과 마스터리그가 열린단다.\n컵은 따로 없이 두 리그만 도는 주간이구나.',
      tip: '이번 주는 별의모래 배수가 없으니 랭크 올리기를 목표로 하렴.\n슈퍼는 1,500, 마스터는 제한 없이 메가까지 허용이란다.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_great-league-mega-edition_master-league/'
    }),
    E('gbl-feb-w2', '배틀리그: 하이퍼리그 메가 에디션 + 러브컵 + 2027 GO EUIC컵', '2027-02-10T06:00:00+09:00', '2027-02-17T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 40, searchPreset: 'pvp',
      desc: '2/10 06:00 ~ 2/17 06:00, 하이퍼리그 메가 에디션·러브컵·2027 GO EUIC컵이 함께 열린단다.\n러브컵은 1,500 이하에 빨강·분홍 포켓몬만 나갈 수 있구나.',
      tip: 'EUIC컵은 1,500 이하에 전기·바위·독·얼음·악만 나가고, 풀·땅·격투·강철·페어리는 빠진단다.\n금지 목록까지 따로 있으니 대회 규정을 한 번 훑어 보렴.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_ultra-league-mega-edition_love-cup-great-league-edition_2027-go-euic-cup/'
    }),
    E('gbl-feb-w3', '배틀리그: 마스터리그 메가 에디션 + 메가 캐치컵 + 2027 GO EUIC컵', '2027-02-17T06:00:00+09:00', '2027-02-24T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 40, searchPreset: 'pvp',
      desc: '2/17 06:00 ~ 2/24 06:00, 마스터리그 메가 에디션·메가 캐치컵·EUIC컵이 열린단다.\n메가 캐치컵은 1,500 이하이면서 Daydream Destinations 시즌에 잡은 포켓몬만 나갈 수 있구나.',
      tip: '이번 주는 승리 보상 별의모래가 4배란다(세트 완료 보상은 제외).\n캐치컵은 메가진화가 허용되지만 환상 포켓몬은 빠진단다.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_master-league-mega-edition_mega-catch-cup-great-league-edition_2027-go-euic-cup/'
    }),
    E('gbl-feb-w4', '배틀리그: 슈퍼·하이퍼·마스터 메가 에디션 + 메가 캐치컵', '2027-02-24T06:00:00+09:00', '2027-03-03T06:00:00+09:00', 'gbl', {
      badge: '배틀리그', icon: 'trophy', priority: 35, searchPreset: 'pvp',
      desc: '2/24 06:00 ~ 3/3 06:00, 네 리그가 한꺼번에 열린단다.\n슈퍼·하이퍼·마스터 메가 에디션에 메가 캐치컵까지 붙는구나.',
      tip: '이 주도 승리 별의모래가 4배란다.\n시즌 막바지라 랭크 보상을 노린다면 여기가 마지막 기회란다.',
      source: 'https://leekduck.com/events/gbl-daydream-destinations_great-league-mega-edition_ultra-league-mega-edition_master-league-mega-edition_mega-catch-cup-great-league-edition/'
    })
  ];

  global.HUB_EVENTS = EVENTS;

  global.HUB_META = {
    verifiedAt: '2026-12-29',
    verifiedFrom: 'leekduck.com/events/ · GO 배틀리그 시즌 공지 (한국 시간 기준으로 변환)',
    disclaimer: '일정은 해외 공지 기반을 한국 시간으로 정리한 값이란다. 게임 내 공지와 다르면 게임이 우선이니, 게임 안 공지를 믿으렴.'
  };
})(window);
