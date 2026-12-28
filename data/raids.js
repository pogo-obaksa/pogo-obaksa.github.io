/* =========================================================
   오박사의 포켓몬고 허브 — 레이드 보스 & 추천 카운터 데이터
   - types: PGO 타입 id 배열 (1~2개)
   - counters: 공격 타입별 추천 딜러 (tier S/A/B)
     fast/charged: { kr, en, type } — 한국어 표기 + 영문 원문 병기
   - 스킬 조합은 2026-11 기준 통용되는 레이드 세팅이며,
     게임 업데이트로 너프/변경될 수 있다.
   - start/end: 레이드 등장 기간(KST ISO). 화면은 이 값으로 '진행 중 / 곧 시작 / 지난 레이드'를
     계산해서, 기간이 지난 보스는 카운터 선택 목록 맨 아래 '지난 레이드' 접힘으로 내린다.
     (status 는 날짜가 없는 참고 항목의 표시용 — 'now' | 'soon' | 'past' | 'ref')
   ========================================================= */
(function (global) {
  'use strict';

  var BOSSES = [
    {
      id: 'deoxys-normal', kr: '테오키스 (노말 폼)', en: 'Deoxys (Normal)', types: ['psychic'],
      tier: '5성 레이드', status: 'past', dex: 386, avail: '11/25 06:00 ~ 12/01 22:00',
      start: '2026-11-25T06:00:00+09:00', end: '2026-12-01T22:00:00+09:00',
      note: '에스퍼 단일이란다. 공격·방어 밸런스형이라 4폼 중 가장 무난하구나.'
    },
    {
      id: 'deoxys-attack', kr: '테오키스 (어택 폼)', en: 'Deoxys (Attack)', types: ['psychic'],
      tier: '5성 레이드', status: 'past', dex: 386, avail: '11/25 06:00 ~ 12/01 22:00',
      start: '2026-11-25T06:00:00+09:00', end: '2026-12-01T22:00:00+09:00',
      note: '공격력이 매우 높지만 체력이 종이란다.\n2인 클리어도 노려볼 만하단다.'
    },
    {
      id: 'deoxys-defense', kr: '테오키스 (디펜스 폼)', en: 'Deoxys (Defense)', types: ['psychic'],
      tier: '5성 레이드', status: 'past', dex: 386, avail: '11/25 06:00 ~ 12/01 22:00',
      start: '2026-11-25T06:00:00+09:00', end: '2026-12-01T22:00:00+09:00',
      note: '방어가 극단적으로 높아 시간이 오래 걸린단다.\n4인 이상을 권한단다.'
    },
    {
      id: 'deoxys-speed', kr: '테오키스 (스피드 폼)', en: 'Deoxys (Speed)', types: ['psychic'],
      tier: '5성 레이드', status: 'past', dex: 386, avail: '11/25 06:00 ~ 12/01 22:00',
      start: '2026-11-25T06:00:00+09:00', end: '2026-12-01T22:00:00+09:00',
      note: '스피드 폼은 공격·방어 모두 중간값이란다. 무난한 5성 보스란다.'
    },
    {
      id: 'mega-metagross', kr: '메가메타그로스', en: 'Mega Metagross', types: ['steel', 'psychic'],
      tier: '메가 레이드', status: 'past', dex: 376, avail: '11/25 06:00 ~ 12/01 22:00',
      start: '2026-11-25T06:00:00+09:00', end: '2026-12-01T22:00:00+09:00',
      note: '강철·에스퍼란다. 불꽃·땅·고스트·악이 1.6배로 들어간단다.'
    },
    {
      id: 'mega-clefable', kr: '메가픽시', en: 'Mega Clefable', types: ['fairy', 'flying'],
      tier: '슈퍼 메가 레이드', status: 'past', dex: 36, avail: '11/28 14:00 ~ 17:00 (레이드 데이 종료)',
      start: '2026-11-28T14:00:00+09:00', end: '2026-11-28T17:00:00+09:00',
      note: '페어리·비행이 처음 나온단다.\n독이 1.6배로 가장 편하고, 전기·얼음·바위·강철도 약점이란다.'
    },
    {
      id: 'cryogonal', kr: '다이맥스 프리지오', en: 'Dynamax Cryogonal', types: ['ice'],
      tier: '다이맥스 (맥스배틀)', status: 'past', dex: 615, avail: '11/30 06:00 ~ 21:00 (맥스 먼데이 종료)', max: true,
      start: '2026-11-30T06:00:00+09:00', end: '2026-11-30T21:00:00+09:00',
      note: '맥스배틀은 일반 레이드와 계산이 다르단다.\n같은 타입 맥스무브를 가진 다이맥스로 맞서야 한단다.'
    },
    {
      id: 'shadow-tornadus', kr: '그림자 토네로스 (화신 폼)', en: 'Shadow Tornadus', types: ['flying'],
      tier: '그림자 5성', status: 'past', dex: 641, avail: '11/16 06:00 ~ 12/01 22:00 (주말)',
      start: '2026-11-16T06:00:00+09:00', end: '2026-12-01T22:00:00+09:00',
      note: '비행 단일이란다.\n전기·얼음·바위가 1.6배로 들어가고, 그림자라 받는 피해도 크단다.'
    },
    {
      id: 'regidrago', kr: '레지드래고', en: 'Regidrago', types: ['dragon'],
      tier: '5성 레이드', status: 'past', rot: true, dex: 895, avail: '12/09 06:00 ~ 12/15 22:00 (챔피언스 로테이션 · 매일 06:00 교대)',
      start: '2026-12-09T06:00:00+09:00', end: '2026-12-15T22:00:00+09:00',
      note: '드래곤 단일이고 체력이 두툼하단다. 얼음·드래곤·페어리로 찔러 보렴.'
    },
    {
      id: 'mega-slowbro', kr: '메가야도란', en: 'Mega Slowbro', types: ['water', 'psychic'],
      tier: '메가 레이드', status: 'past', dex: 80, avail: '12/02 06:00 ~ 12/08 22:00',
      start: '2026-12-02T06:00:00+09:00', end: '2026-12-08T22:00:00+09:00',
      note: '물·에스퍼란다. 전기·풀·벌레·고스트·악이 약점이란다.'
    },
    {
      id: 'shadow-dialga', kr: '그림자 디아루가', en: 'Shadow Dialga', types: ['steel', 'dragon'],
      tier: '그림자 5성', status: 'now', dex: 483, avail: '12/02 06:00 ~ 2027/01/05 22:00 (주말)',
      start: '2026-12-02T06:00:00+09:00', end: '2027-01-05T22:00:00+09:00',
      note: '강철·드래곤이란다.\n격투와 땅이 1.6배로 들어가고, 이중 약점은 없단다.'
    },
    {
      id: 'gmax-inteleon', kr: '거다이맥스 인텔리레온', en: 'Gigantamax Inteleon', types: ['water'],
      tier: '거다이맥스 (맥스배틀)', status: 'past', dex: 818, avail: '12/05 14:00 ~ 17:00 (맥스배틀 데이)', max: true, maxHp: 100000,
      start: '2026-12-05T14:00:00+09:00', end: '2026-12-05T17:00:00+09:00',
      note: '물 단일이란다.\n풀·전기 맥스무브가 1.6배로 꽂히고, 물 공격은 풀 타입이 반감하니 다이맥스 풀 딜러를 모아 가렴.'
    },
    {
      id: 'armored-mewtwo', kr: '아머드 뮤츠', en: 'Armored Mewtwo', types: ['psychic'],
      tier: '5성 레이드', status: 'past', dex: 150, avail: '12/19 06:00 ~ 21:00 (복제 스페셜 레이드 데이 종료)',
      start: '2026-12-19T06:00:00+09:00', end: '2026-12-19T21:00:00+09:00',
      note: '에스퍼 단일이란다.\n벌레·고스트·악이 1.6배로 꽂히고, 잡으면 전용기 사이코브레이크를 배우고 있구나.\n이번 레이드 데이에는 이로치가 나오지 않으니 그 점만 알고 가렴.'
    },
    {
      id: 'palkia', kr: '펄기아', en: 'Palkia', types: ['water', 'dragon'],
      tier: '참고 (현재 로테이션 아님)', status: 'ref', dex: 484, avail: '로테이션 대기',
      note: '물·드래곤이고 드래곤과 페어리가 약점이란다. 다음 재등장 때를 대비해 두렴.'
    },
    {
      id: 'mega-dragonite', kr: '메가망나뇽', en: 'Mega Dragonite', types: ['dragon', 'flying'],
      tier: '참고 (출시 정보 미확정)', status: 'ref', dex: 149, avail: '미확정',
      note: '드래곤·비행 조합이면 얼음이 2.56배로 가장 강한 카운터가 된단다.'
    },

    /* ── 12월 중순 이후 로테이션 (2026-12-12 leekduck.com/events/ 기준) ── */
    {
      id: 'mega-gengar', kr: '메가팬텀', en: 'Mega Gengar', types: ['ghost', 'poison'],
      tier: '메가 레이드', status: 'past', dex: 10038, avail: '12/09 06:00 ~ 12/15 22:00',
      start: '2026-12-09T06:00:00+09:00', end: '2026-12-15T22:00:00+09:00',
      note: '고스트·독이란다.\n에스퍼·고스트·악·땅이 1.6배로 들어가고, 이중 약점은 없단다.'
    },
    {
      id: 'latias', kr: '라티아스', en: 'Latias', types: ['dragon', 'psychic'],
      tier: '5성 레이드', status: 'past', rot: true, dex: 380, avail: '12/09 06:00 ~ 12/15 22:00 (챔피언스 로테이션 · 매일 06:00 교대)',
      start: '2026-12-09T06:00:00+09:00', end: '2026-12-15T22:00:00+09:00',
      note: '드래곤·에스퍼 복합이란다.\n얼음·드래곤·고스트·벌레·악·페어리가 약점이구나.'
    },
    {
      id: 'latios', kr: '라티오스', en: 'Latios', types: ['dragon', 'psychic'],
      tier: '5성 레이드', status: 'past', rot: true, dex: 381, avail: '12/09 06:00 ~ 12/15 22:00 (챔피언스 로테이션 · 매일 06:00 교대)',
      start: '2026-12-09T06:00:00+09:00', end: '2026-12-15T22:00:00+09:00',
      note: '라티아스보다 공격이 높고 방어가 얇단다.\n얼음·드래곤으로 빠르게 끊어 내렴.'
    },
    {
      id: 'heatran', kr: '히드런', en: 'Heatran', types: ['fire', 'steel'],
      tier: '5성 레이드', status: 'past', rot: true, dex: 485, avail: '12/09 06:00 ~ 12/15 22:00 (챔피언스 로테이션 · 매일 06:00 교대)',
      start: '2026-12-09T06:00:00+09:00', end: '2026-12-15T22:00:00+09:00',
      note: '불꽃·강철이란다.\n땅이 2.56배로 가장 잘 꽂히고, 격투·물도 1.6배로 들어간단다.'
    },
    {
      id: 'cobalion', kr: '코바르온', en: 'Cobalion', types: ['steel', 'fighting'],
      tier: '5성 레이드', status: 'past', rot: true, dex: 638, avail: '12/09 06:00 ~ 12/15 22:00 (챔피언스 로테이션 · 매일 06:00 교대)',
      start: '2026-12-09T06:00:00+09:00', end: '2026-12-15T22:00:00+09:00',
      note: '강철·격투란다.\n불꽃·격투·땅이 1.6배로 들어가구나.'
    },
    {
      id: 'terrakion', kr: '테라키온', en: 'Terrakion', types: ['rock', 'fighting'],
      tier: '5성 레이드', status: 'past', rot: true, dex: 639, avail: '12/09 06:00 ~ 12/15 22:00 (챔피언스 로테이션 · 매일 06:00 교대)',
      start: '2026-12-09T06:00:00+09:00', end: '2026-12-15T22:00:00+09:00',
      note: '바위·격투란다.\n물·풀·격투·땅·에스퍼·강철·페어리가 약점이구나.'
    },
    {
      id: 'virizion', kr: '비리디온', en: 'Virizion', types: ['grass', 'fighting'],
      tier: '5성 레이드', status: 'past', rot: true, dex: 640, avail: '12/09 06:00 ~ 12/15 22:00 (챔피언스 로테이션 · 매일 06:00 교대)',
      start: '2026-12-09T06:00:00+09:00', end: '2026-12-15T22:00:00+09:00',
      note: '풀·격투란다.\n비행·독·불꽃·에스퍼·얼음·페어리가 약점이구나.'
    },
    {
      id: 'regieleki', kr: '레지에레키', en: 'Regieleki', types: ['electric'],
      tier: '5성 레이드', status: 'past', rot: true, dex: 894, avail: '12/09 06:00 ~ 12/15 22:00 (챔피언스 로테이션 · 매일 06:00 교대)',
      start: '2026-12-09T06:00:00+09:00', end: '2026-12-15T22:00:00+09:00',
      note: '전기 단일이란다.\n땅이 1.6배인데 공격은 거의 다 막히니 땅 딜러로만 가렴.'
    },
    {
      id: 'ho-oh', kr: '칠색조', en: 'Ho-Oh', types: ['fire', 'flying'],
      tier: '5성 레이드', status: 'now', dex: 250, avail: '12/16 06:00 ~ 12/22 22:00',
      start: '2026-12-16T06:00:00+09:00', end: '2026-12-22T22:00:00+09:00',
      note: '불꽃·비행이란다.\n바위가 2.56배로 가장 세고, 물·전기도 1.6배로 꽂힌단다.'
    },
    {
      id: 'mega-skarmory', kr: '메가무장조', en: 'Mega Skarmory', types: ['steel', 'flying'],
      tier: '메가 레이드', status: 'now', dex: 227, avail: '12/16 06:00 ~ 12/22 22:00',
      start: '2026-12-16T06:00:00+09:00', end: '2026-12-22T22:00:00+09:00',
      note: '강철·비행이란다.\n불꽃·전기가 1.6배로 들어가는데, 얼음·바위는 강철이 막아 1배로밖에 안 꽂히구나.'
    },
    {
      id: 'lugia', kr: '루기아', en: 'Lugia', types: ['psychic', 'flying'],
      tier: '5성 레이드', status: 'soon', dex: 249, avail: '12/23 06:00 ~ 12/29 22:00',
      start: '2026-12-23T06:00:00+09:00', end: '2026-12-29T22:00:00+09:00',
      event: { href: '/events/winter-holiday.html', label: '윈터 홀리데이 2026', desc: '겨울 의상 4종 첫 등장 · 탄동 이로치 · 메가얼음귀신 슈퍼 맥스' },
      note: '에스퍼·비행이란다.\n바위·고스트·전기·얼음·악이 약점이고, 체력이 두툼하구나.'
    },
    {
      id: 'mega-glalie', kr: '메가얼음귀신', en: 'Mega Glalie', types: ['ice'],
      tier: '메가 레이드', status: 'soon', dex: 10074, avail: '12/23 06:00 ~ 12/29 22:00 (윈터 홀리데이 · 슈퍼 맥스 메가 레벨 개방)',
      start: '2026-12-23T06:00:00+09:00', end: '2026-12-29T22:00:00+09:00',
      event: { href: '/events/winter-holiday.html', label: '윈터 홀리데이 2026', desc: '겨울 의상 4종 첫 등장 · 탄동 이로치 · 메가얼음귀신 슈퍼 맥스' },
      note: '얼음 단일이란다.\n불꽃·격투·바위·강철이 1.6배로 들어가구나.\n이번 윈터 홀리데이부터 메가얼음귀신이 슈퍼 맥스 메가 레벨과 전용기 냉동빔+까지 열린단다.'
    },
    {
      id: 'tornadus-therian', kr: '토네로스 (영물 폼)', en: 'Tornadus (Therian)', types: ['flying'],
      tier: '5성 레이드', status: 'soon', dex: 10019, avail: '12/30 06:00 ~ 2027/01/05 22:00',
      start: '2026-12-30T06:00:00+09:00', end: '2027-01-05T22:00:00+09:00',
      note: '비행 단일이란다.\n전기·얼음·바위가 1.6배로 들어가구나.'
    },
    {
      id: 'thundurus-therian', kr: '볼트로스 (영물 폼)', en: 'Thundurus (Therian)', types: ['electric', 'flying'],
      tier: '5성 레이드', status: 'soon', dex: 10020, avail: '12/30 06:00 ~ 2027/01/05 22:00',
      start: '2026-12-30T06:00:00+09:00', end: '2027-01-05T22:00:00+09:00',
      note: '전기·비행이란다.\n바위·얼음이 1.6배로 강하고, 땅은 비행에 막혀 0.625배로 오히려 반감되니 땅 딜러는 피하렴.'
    },
    {
      id: 'landorus-therian', kr: '랜드로스 (영물 폼)', en: 'Landorus (Therian)', types: ['ground', 'flying'],
      tier: '5성 레이드', status: 'soon', dex: 10021, avail: '12/30 06:00 ~ 2027/01/05 22:00',
      start: '2026-12-30T06:00:00+09:00', end: '2027-01-05T22:00:00+09:00',
      note: '땅·비행이란다.\n얼음이 2.56배로 가장 세고, 물도 1.6배로 꽂힌단다.'
    },
    {
      id: 'mega-falinks', kr: '메가대여르', en: 'Mega Falinks', types: ['fighting'],
      tier: '메가 레이드', status: 'soon', dex: 870, avail: '12/30 06:00 ~ 2027/01/05 22:00',
      start: '2026-12-30T06:00:00+09:00', end: '2027-01-05T22:00:00+09:00',
      note: '격투 단일이란다.\n에스퍼·비행·페어리가 1.6배로 들어가구나.'
    },
    {
      id: 'dmax-eevee', kr: '다이맥스 이브이', en: 'Dynamax Eevee', types: ['normal'],
      tier: '다이맥스 (맥스배틀)', status: 'now', dex: 133, avail: '12/14 06:00 ~ 12/20 21:00 (12/14 맥스 먼데이 주인공)', max: true,
      start: '2026-12-14T06:00:00+09:00', end: '2026-12-20T21:00:00+09:00',
      note: '노말 단일이란다.\n격투 맥스무브가 1.6배로 꽂히구나.\n12/14~20 사이 파워스팟에 계속 나올 수 있으니 바쁘면 주중에 노려도 된단다.'
    },
    {
      id: 'dmax-sandshrew-alola', kr: '다이맥스 알로라 모래두지', en: 'Dynamax Alolan Sandshrew', types: ['ice', 'steel'],
      tier: '다이맥스 (맥스배틀)', status: 'soon', dex: 10101, avail: '12/21 06:00 ~ 12/27 21:00 (12/21 맥스 먼데이 주인공)', max: true,
      start: '2026-12-21T06:00:00+09:00', end: '2026-12-27T21:00:00+09:00',
      note: '얼음·강철이란다.\n불꽃·격투 맥스무브가 2.56배로 들어가고, 땅은 1.6배구나.\n12/21~27 사이 파워스팟에 계속 나올 수 있단다.'
    },
    {
      id: 'dmax-magikarp', kr: '다이맥스 잉어킹', en: 'Dynamax Magikarp', types: ['water'],
      tier: '다이맥스 (맥스배틀)', status: 'soon', dex: 129, avail: '12/28 06:00 ~ 2027/01/03 21:00 (12/28 맥스 먼데이 주인공)', max: true,
      start: '2026-12-28T06:00:00+09:00', end: '2027-01-03T21:00:00+09:00',
      note: '물 단일이란다.\n풀·전기 맥스무브가 1.6배로 꽂히구나.\n12/28~1/3 사이 파워스팟에 계속 나올 수 있단다.'
    },
    {
      id: 'mega-froslass', kr: '메가눈여아', en: 'Mega Froslass', types: ['ice', 'ghost'],
      tier: '슈퍼 메가 레이드', status: 'soon', dex: 478, avail: '2027/01/09 14:00 ~ 17:00 (슈퍼 메가 레이드 데이)',
      start: '2027-01-09T14:00:00+09:00', end: '2027-01-09T17:00:00+09:00',
      note: '얼음·고스트란다.\n불꽃·바위·고스트·강철·악이 1.6배로 들어가고, 이중 약점은 없구나.\n메가눈여아는 슈퍼 맥스까지 올릴 수 있어 메가 에너지가 넉넉히 필요하단다.'
    },
    {
      id: 'winter-tangrowth', kr: '겨울 의상 덩쿠림보', en: 'Winter Attire Tangrowth', types: ['grass'],
      tier: '3성 레이드', status: 'soon', dex: 465, avail: '12/22 10:00 ~ 12/28 20:00 (윈터 홀리데이)',
      start: '2026-12-22T10:00:00+09:00', end: '2026-12-28T20:00:00+09:00',
      event: { href: '/events/winter-holiday.html', label: '윈터 홀리데이 2026', desc: '겨울 의상 4종 첫 등장 · 탄동 이로치 · 메가얼음귀신 슈퍼 맥스' },
      note: '풀 단일이란다.\n불꽃·얼음·독·비행·벌레가 1.6배로 들어가고, 3성이라 둘이면 넉넉하단다.\n겨울 의상을 입은 덩쿠림보가 이번에 처음 나와 이로치도 이번 주에 노려 볼 만하구나.'
    },
    {
      id: 'winter-clodsire', kr: '겨울 의상 토오', en: 'Winter Attire Clodsire', types: ['poison', 'ground'],
      tier: '3성 레이드', status: 'soon', dex: 980, avail: '12/22 10:00 ~ 12/28 20:00 (윈터 홀리데이)',
      start: '2026-12-22T10:00:00+09:00', end: '2026-12-28T20:00:00+09:00',
      event: { href: '/events/winter-holiday.html', label: '윈터 홀리데이 2026', desc: '겨울 의상 4종 첫 등장 · 탄동 이로치 · 메가얼음귀신 슈퍼 맥스' },
      note: '독·땅이란다.\n땅·물·얼음·에스퍼가 1.6배로 들어가고, 전기는 아예 통하지 않구나.\n겨울 의상을 입은 토오가 이번에 처음 나와 이로치도 이번 주에 노려 볼 만하단다.'
    },
    {
      id: 'gmax-toxtricity', kr: '거다이맥스 스트린더', en: 'Gigantamax Toxtricity', types: ['electric', 'poison'],
      tier: '거다이맥스 (맥스배틀)', status: 'soon', dex: 849, avail: '2027/01/23 14:00 ~ 17:00 (맥스배틀 데이)', max: true, maxHp: 100000,
      start: '2027-01-23T14:00:00+09:00', end: '2027-01-23T17:00:00+09:00',
      note: '전기·독이란다.\n땅이 2.56배 이중 약점으로 가장 세고, 에스퍼가 1.6배로 들어가구나.\n강철·격투·독·벌레·비행·전기·페어리·풀 공격은 0.625배로 반감하니 다른 타입 맥스무브로 맞서렴.'
    },

    /* ── 2027년 1월 로테이션 (공식 1월 콘텐츠 업데이트 · leekduck.com/events/ 2027-01 기준) ── */
    {
      id: 'shadow-palkia', kr: '그림자 펄기아', en: 'Shadow Palkia', types: ['water', 'dragon'],
      tier: '그림자 5성', status: 'soon', dex: 484, avail: '2027/01/06 06:00 ~ 02/02 22:00 (주말)',
      start: '2027-01-06T06:00:00+09:00', end: '2027-02-02T22:00:00+09:00',
      note: '물·드래곤이란다.\n페어리와 드래곤이 1.6배로 들어가고, 얼음은 약점과 반감이 겹쳐 1배로밖에 안 꽂힌단다.\n물·불꽃·강철은 반감되니 다른 약점 딜러를 섞어 보렴.\n그림자 보스라 체력이 깎이면 공격이 세지니 정화 크리스탈을 챙겨 가렴.'
    },
    {
      id: 'mega-latios', kr: '메가라티오스', en: 'Mega Latios', types: ['dragon', 'psychic'],
      tier: '메가 레이드', status: 'soon', dex: 10063, avail: '2027/01/06 06:00 ~ 01/12 22:00',
      start: '2027-01-06T06:00:00+09:00', end: '2027-01-12T22:00:00+09:00',
      note: '드래곤·에스퍼란다.\n얼음·드래곤·고스트·악·벌레·페어리가 1.6배로 들어가고, 이중 약점은 없구나.\n메가 레이드에서 잡히는 건 라티오스고 이로치도 열려 있단다.'
    },
    {
      id: 'mega-latias', kr: '메가라티아스', en: 'Mega Latias', types: ['dragon', 'psychic'],
      tier: '메가 레이드', status: 'soon', dex: 10062, avail: '2027/01/13 06:00 ~ 01/19 22:00',
      start: '2027-01-13T06:00:00+09:00', end: '2027-01-19T22:00:00+09:00',
      note: '드래곤·에스퍼 복합이란다.\n약점은 얼음·드래곤·고스트·악·벌레·페어리로 라티오스와 같지만, 방어와 체력이 더 높아 시간이 오래 걸린단다.\n메가 레이드에서 잡히는 건 라티아스고 이로치도 열려 있구나.'
    },
    {
      id: 'raikou', kr: '라이코', en: 'Raikou', types: ['electric'],
      tier: '5성 레이드', status: 'soon', dex: 243, avail: '2027/01/20 06:00 ~ 01/26 22:00',
      start: '2027-01-20T06:00:00+09:00', end: '2027-01-26T22:00:00+09:00',
      note: '전기 단일이란다.\n땅이 1.6배로 꽂히고, 비행·강철·전기는 반감되니 땅 딜러로 가렴.'
    },
    {
      id: 'entei', kr: '앤테이', en: 'Entei', types: ['fire'],
      tier: '5성 레이드', status: 'soon', dex: 244, avail: '2027/01/20 06:00 ~ 01/26 22:00',
      start: '2027-01-20T06:00:00+09:00', end: '2027-01-26T22:00:00+09:00',
      note: '불꽃 단일이란다.\n물·땅·바위가 1.6배로 들어가고, 불꽃·풀·얼음·벌레·강철·페어리는 반감된단다.'
    },
    {
      id: 'suicune', kr: '스이쿤', en: 'Suicune', types: ['water'],
      tier: '5성 레이드', status: 'soon', dex: 245, avail: '2027/01/20 06:00 ~ 01/26 22:00',
      start: '2027-01-20T06:00:00+09:00', end: '2027-01-26T22:00:00+09:00',
      note: '물 단일이란다.\n전기·풀이 1.6배로 들어가고, 방어가 두툼해 시간이 오래 걸린단다.'
    },
    {
      id: 'mega-mawile', kr: '메가입치트', en: 'Mega Mawile', types: ['steel', 'fairy'],
      tier: '메가 레이드', status: 'soon', dex: 10052, avail: '2027/01/20 06:00 ~ 01/26 22:00',
      start: '2027-01-20T06:00:00+09:00', end: '2027-01-26T22:00:00+09:00',
      note: '강철·페어리란다.\n불꽃·땅이 1.6배로 들어가고, 드래곤과 벌레는 거의 막힌단다.\n메가 레이드에서 잡히는 건 입치트고 이로치도 열려 있구나.'
    },
    {
      id: 'reshiram', kr: '레시라무', en: 'Reshiram', types: ['dragon', 'fire'],
      tier: '5성 레이드', status: 'soon', dex: 643, avail: '2027/01/27 06:00 ~ 02/02 22:00',
      start: '2027-01-27T06:00:00+09:00', end: '2027-02-02T22:00:00+09:00',
      note: '드래곤·불꽃이란다.\n땅·바위·드래곤이 1.6배로 들어가고, 불꽃과 풀은 반감되니 얼음·드래곤·페어리 딜러로 가렴.'
    },
    {
      id: 'mega-steelix', kr: '메가강철톤', en: 'Mega Steelix', types: ['steel', 'ground'],
      tier: '메가 레이드', status: 'soon', dex: 10072, avail: '2027/01/27 06:00 ~ 02/02 22:00',
      start: '2027-01-27T06:00:00+09:00', end: '2027-02-02T22:00:00+09:00',
      note: '강철·땅이란다.\n불꽃·물·격투·땅이 1.6배로 들어가고, 전기와 비행은 거의 막힌단다.\n방어가 매우 높은 보스라 화력 좋은 딜러로 시간을 아껴야 하구나.'
    }
  ];

  var C = function (kr, en, tier, fkr, fen, ftype, ckr, cen, ctype) {
    return {
      kr: kr, en: en, tier: tier,
      fast: { kr: fkr, en: fen, type: ftype },
      charged: { kr: ckr, en: cen, type: ctype }
    };
  };

  var COUNTERS = {
    fire: [
      C('메가리자몽 Y', 'Mega Charizard Y', 'S', '회오리불꽃', 'Fire Spin', 'fire', '블라스트번', 'Blast Burn', 'fire'),
      C('메가리자몽 X', 'Mega Charizard X', 'S', '회오리불꽃', 'Fire Spin', 'fire', '블라스트번', 'Blast Burn', 'fire'),
      C('리자몽', 'Charizard', 'A', '회오리불꽃', 'Fire Spin', 'fire', '블라스트번', 'Blast Burn', 'fire'),
      C('레시라무', 'Reshiram', 'A', '회오리불꽃', 'Fire Spin', 'fire', '오버히트', 'Overheat', 'fire'),
      C('앤테이', 'Entei', 'A', '회오리불꽃', 'Fire Spin', 'fire', '오버히트', 'Overheat', 'fire'),
      C('히드런', 'Heatran', 'A', '회오리불꽃', 'Fire Spin', 'fire', '마그마스톰', 'Magma Storm', 'fire')
    ],
    water: [
      C('메가대짱이', 'Mega Swampert', 'S', '물대포', 'Water Gun', 'water', '하이드로캐논', 'Hydro Cannon', 'water'),
      C('메가거북왕', 'Mega Blastoise', 'S', '물대포', 'Water Gun', 'water', '하이드로캐논', 'Hydro Cannon', 'water'),
      C('대짱이', 'Swampert', 'A', '물대포', 'Water Gun', 'water', '하이드로캐논', 'Hydro Cannon', 'water'),
      C('메가갸라도스', 'Mega Gyarados', 'S', '폭포오르기', 'Waterfall', 'water', '하이드로펌프', 'Hydro Pump', 'water'),
      C('갸라도스', 'Gyarados', 'A', '폭포오르기', 'Waterfall', 'water', '하이드로펌프', 'Hydro Pump', 'water'),
      C('펄기아', 'Palkia', 'A', '드래곤테일', 'Dragon Tail', 'dragon', '하이드로펌프', 'Hydro Pump', 'water')
    ],
    electric: [
      C('제크로무', 'Zekrom', 'S', '차지빔', 'Charge Beam', 'electric', '크로스썬더', 'Fusion Bolt', 'electric'),
      C('라이코우', 'Raikou', 'A', '전기쇼크', 'Thunder Shock', 'electric', '와일드볼트', 'Wild Charge', 'electric'),
      C('에레키블', 'Electivire', 'A', '전기쇼크', 'Thunder Shock', 'electric', '와일드볼트', 'Wild Charge', 'electric'),
      C('메가전룡', 'Mega Ampharos', 'A', '차지빔', 'Charge Beam', 'electric', '전자포', 'Zap Cannon', 'electric'),
      C('썬더 (화신)', 'Thundurus', 'A', '전기쇼크', 'Thunder Shock', 'electric', '10만볼트', 'Thunderbolt', 'electric'),
      C('자포코일', 'Magnezone', 'B', '스파크', 'Spark', 'electric', '전자포', 'Zap Cannon', 'electric')
    ],
    grass: [
      C('메가이상해꽃', 'Mega Venusaur', 'S', '덩굴채찍', 'Vine Whip', 'grass', '하드플랜트', 'Frenzy Plant', 'grass'),
      C('메가나무킹', 'Mega Sceptile', 'S', '연속자르기', 'Fury Cutter', 'bug', '하드플랜트', 'Frenzy Plant', 'grass'),
      C('이상해꽃', 'Venusaur', 'A', '덩굴채찍', 'Vine Whip', 'grass', '하드플랜트', 'Frenzy Plant', 'grass'),
      C('나무킹', 'Sceptile', 'A', '연속자르기', 'Fury Cutter', 'bug', '하드플랜트', 'Frenzy Plant', 'grass'),
      C('로즈레이드', 'Roserade', 'A', '잎날가르기', 'Razor Leaf', 'grass', '풀묶기', 'Grass Knot', 'grass'),
      C('이상해풀', 'Ivysaur', 'B', '덩굴채찍', 'Vine Whip', 'grass', '파워휩', 'Power Whip', 'grass')
    ],
    ice: [
      C('맘모꾸리', 'Mamoswine', 'S', '눈싸라기', 'Powder Snow', 'ice', '눈사태', 'Avalanche', 'ice'),
      C('글레이시아', 'Glaceon', 'A', '얼음숨결', 'Frost Breath', 'ice', '눈사태', 'Avalanche', 'ice'),
      C('포푸니라', 'Weavile', 'A', '얼음뭉치', 'Ice Shard', 'ice', '눈사태', 'Avalanche', 'ice'),
      C('메가얼음귀신', 'Mega Glalie', 'A', '얼음숨결', 'Frost Breath', 'ice', '눈사태', 'Avalanche', 'ice'),
      C('메가눈설왕', 'Mega Abomasnow', 'B', '눈싸라기', 'Powder Snow', 'ice', '눈보라', 'Blizzard', 'ice'),
      C('레지아이스', 'Regice', 'B', '얼음숨결', 'Frost Breath', 'ice', '눈보라', 'Blizzard', 'ice')
    ],
    fighting: [
      C('메가루카리오', 'Mega Lucario', 'S', '카운터', 'Counter', 'fighting', '파동탄', 'Aura Sphere', 'fighting'),
      C('테라키온', 'Terrakion', 'S', '두번차기', 'Double Kick', 'fighting', '성스러운칼', 'Sacred Sword', 'fighting'),
      C('메가번치코', 'Mega Blaziken', 'S', '카운터', 'Counter', 'fighting', '기합구슬', 'Focus Blast', 'fighting'),
      C('루카리오', 'Lucario', 'A', '카운터', 'Counter', 'fighting', '파동탄', 'Aura Sphere', 'fighting'),
      C('괴력몬', 'Machamp', 'A', '카운터', 'Counter', 'fighting', '폭발펀치', 'Dynamic Punch', 'fighting'),
      C('노보청', 'Conkeldurr', 'A', '카운터', 'Counter', 'fighting', '폭발펀치', 'Dynamic Punch', 'fighting')
    ],
    poison: [
      C('로즈레이드', 'Roserade', 'A', '독찌르기', 'Poison Jab', 'poison', '오물폭탄', 'Sludge Bomb', 'poison'),
      C('메가독침붕', 'Mega Beedrill', 'A', '독찌르기', 'Poison Jab', 'poison', '오물폭탄', 'Sludge Bomb', 'poison'),
      C('크로뱃', 'Crobat', 'B', '독찌르기', 'Poison Jab', 'poison', '오물폭탄', 'Sludge Bomb', 'poison'),
      C('니드킹', 'Nidoking', 'B', '독찌르기', 'Poison Jab', 'poison', '오물웨이브', 'Sludge Wave', 'poison'),
      C('독개굴', 'Toxicroak', 'B', '독찌르기', 'Poison Jab', 'poison', '오물폭탄', 'Sludge Bomb', 'poison'),
      C('팬텀', 'Gengar', 'B', '핥기', 'Lick', 'ghost', '오물폭탄', 'Sludge Bomb', 'poison')
    ],
    ground: [
      C('랜드로스 (화신)', 'Landorus (Incarnate)', 'S', '머드샷', 'Mud Shot', 'ground', '지진', 'Earthquake', 'ground'),
      C('랜드로스 (영물)', 'Landorus (Therian)', 'S', '머드샷', 'Mud Shot', 'ground', '지진', 'Earthquake', 'ground'),
      C('한카리아스', 'Garchomp', 'A', '머드샷', 'Mud Shot', 'ground', '지진', 'Earthquake', 'ground'),
      C('거대코뿌리', 'Rhyperior', 'A', '진흙뿌리기', 'Mud-Slap', 'ground', '지진', 'Earthquake', 'ground'),
      C('맘모꾸리', 'Mamoswine', 'A', '진흙뿌리기', 'Mud-Slap', 'ground', '지진', 'Earthquake', 'ground'),
      C('몰드류', 'Excadrill', 'B', '진흙뿌리기', 'Mud-Slap', 'ground', '지진', 'Earthquake', 'ground')
    ],
    flying: [
      C('메가레쿠쟈', 'Mega Rayquaza', 'S', '에어슬래시', 'Air Slash', 'flying', '드래곤어센트', 'Dragon Ascent', 'flying'),
      C('레쿠쟈', 'Rayquaza', 'A', '에어슬래시', 'Air Slash', 'flying', '드래곤어센트', 'Dragon Ascent', 'flying'),
      C('메가피죤투', 'Mega Pidgeot', 'A', '바람일으키기', 'Gust', 'flying', '브레이브버드', 'Brave Bird', 'flying'),
      C('토네로스 (화신)', 'Tornadus (Incarnate)', 'A', '바람일으키기', 'Gust', 'flying', '폭풍', 'Hurricane', 'flying'),
      C('칠색조', 'Ho-Oh', 'B', '신통력', 'Extrasensory', 'psychic', '브레이브버드', 'Brave Bird', 'flying'),
      C('파이어', 'Moltres', 'B', '날개치기', 'Wing Attack', 'flying', '불새', 'Sky Attack', 'flying')
    ],
    psychic: [
      C('메가뮤츠 Y', 'Mega Mewtwo Y', 'S', '염동력', 'Confusion', 'psychic', '사이코브레이크', 'Psystrike', 'psychic'),
      C('메가뮤츠 X', 'Mega Mewtwo X', 'S', '염동력', 'Confusion', 'psychic', '사이코브레이크', 'Psystrike', 'psychic'),
      C('뮤츠', 'Mewtwo', 'S', '염동력', 'Confusion', 'psychic', '사이코브레이크', 'Psystrike', 'psychic'),
      C('후파 (굴레를 벗은 모습)', 'Hoopa (Unbound)', 'A', '염동력', 'Confusion', 'psychic', '사이코키네시스', 'Psychic', 'psychic'),
      C('메가가디안', 'Mega Gardevoir', 'A', '염동력', 'Confusion', 'psychic', '사이코키네시스', 'Psychic', 'psychic'),
      C('라티오스', 'Latios', 'B', '염동력', 'Confusion', 'psychic', '사이코키네시스', 'Psychic', 'psychic'),
      C('에브이', 'Espeon', 'B', '염동력', 'Confusion', 'psychic', '사이코키네시스', 'Psychic', 'psychic')
    ],
    bug: [
      C('메가독침붕', 'Mega Beedrill', 'A', '벌레먹기', 'Bug Bite', 'bug', '엑스시저', 'X-Scissor', 'bug'),
      C('볼카로나', 'Volcarona', 'A', '벌레먹기', 'Bug Bite', 'bug', '벌레의야단법석', 'Bug Buzz', 'bug'),
      C('헤라크로스', 'Heracross', 'A', '카운터', 'Counter', 'fighting', '메가혼', 'Megahorn', 'bug'),
      C('핫삼', 'Scizor', 'B', '연속자르기', 'Fury Cutter', 'bug', '엑스시저', 'X-Scissor', 'bug'),
      C('메가자리', 'Yanmega', 'B', '벌레먹기', 'Bug Bite', 'bug', '벌레의야단법석', 'Bug Buzz', 'bug'),
      C('메가핫삼', 'Mega Scizor', 'A', '연속자르기', 'Fury Cutter', 'bug', '엑스시저', 'X-Scissor', 'bug')
    ],
    rock: [
      C('거대코뿌리', 'Rhyperior', 'S', '떨어뜨리기', 'Smack Down', 'rock', '암석포', 'Rock Wrecker', 'rock'),
      C('램펄드', 'Rampardos', 'A', '떨어뜨리기', 'Smack Down', 'rock', '스톤샤워', 'Rock Slide', 'rock'),
      C('테라키온', 'Terrakion', 'A', '떨어뜨리기', 'Smack Down', 'rock', '스톤샤워', 'Rock Slide', 'rock'),
      C('메가마기라스', 'Mega Tyranitar', 'A', '떨어뜨리기', 'Smack Down', 'rock', '스톤에지', 'Stone Edge', 'rock'),
      C('마기라스', 'Tyranitar', 'A', '떨어뜨리기', 'Smack Down', 'rock', '스톤에지', 'Stone Edge', 'rock'),
      C('기가이어스', 'Gigalith', 'B', '떨어뜨리기', 'Smack Down', 'rock', '스톤에지', 'Stone Edge', 'rock')
    ],
    ghost: [
      C('메가팬텀', 'Mega Gengar', 'S', '핥기', 'Lick', 'ghost', '섀도볼', 'Shadow Ball', 'ghost'),
      C('기라티나 (오리진)', 'Giratina (Origin)', 'S', '섀도클로', 'Shadow Claw', 'ghost', '섀도볼', 'Shadow Ball', 'ghost'),
      C('팬텀', 'Gengar', 'A', '핥기', 'Lick', 'ghost', '섀도볼', 'Shadow Ball', 'ghost'),
      C('샹델라', 'Chandelure', 'A', '회오리불꽃', 'Fire Spin', 'fire', '섀도볼', 'Shadow Ball', 'ghost'),
      C('다크펫', 'Banette', 'B', '섀도클로', 'Shadow Claw', 'ghost', '섀도볼', 'Shadow Ball', 'ghost'),
      C('기라티나 (어나더)', 'Giratina (Altered)', 'B', '섀도클로', 'Shadow Claw', 'ghost', '섀도볼', 'Shadow Ball', 'ghost')
    ],
    dark: [
      C('다크라이', 'Darkrai', 'S', '바크아웃', 'Snarl', 'dark', '악의파동', 'Dark Pulse', 'dark'),
      C('이벨타르', 'Yveltal', 'A', '바크아웃', 'Snarl', 'dark', '악의파동', 'Dark Pulse', 'dark'),
      C('메가앱솔', 'Mega Absol', 'A', '바크아웃', 'Snarl', 'dark', '악의파동', 'Dark Pulse', 'dark'),
      C('마기라스', 'Tyranitar', 'A', '바크아웃', 'Snarl', 'dark', '깨물어부수기', 'Crunch', 'dark'),
      C('포푸니라', 'Weavile', 'B', '바크아웃', 'Snarl', 'dark', '속임수', 'Foul Play', 'dark'),
      C('삼삼드래', 'Hydreigon', 'B', '바크아웃', 'Snarl', 'dark', '악의파동', 'Dark Pulse', 'dark')
    ],
    steel: [
      C('메가메타그로스', 'Mega Metagross', 'S', '불릿펀치', 'Bullet Punch', 'steel', '코멧펀치', 'Meteor Mash', 'steel'),
      C('메타그로스', 'Metagross', 'S', '불릿펀치', 'Bullet Punch', 'steel', '코멧펀치', 'Meteor Mash', 'steel'),
      C('자시안', 'Zacian', 'A', '메탈클로', 'Metal Claw', 'steel', '아이언헤드', 'Iron Head', 'steel'),
      C('디아루가', 'Dialga', 'A', '메탈클로', 'Metal Claw', 'steel', '아이언헤드', 'Iron Head', 'steel'),
      C('몰드류', 'Excadrill', 'A', '메탈클로', 'Metal Claw', 'steel', '아이언헤드', 'Iron Head', 'steel'),
      C('멜메탈', 'Melmetal', 'A', '전기쇼크', 'Thunder Shock', 'electric', '더블펀처', 'Double Iron Bash', 'steel')
    ],
    fairy: [
      C('메가가디안', 'Mega Gardevoir', 'S', '애교부리기', 'Charm', 'fairy', '매지컬샤인', 'Dazzling Gleam', 'fairy'),
      C('가디안', 'Gardevoir', 'A', '애교부리기', 'Charm', 'fairy', '매지컬샤인', 'Dazzling Gleam', 'fairy'),
      C('토게키스', 'Togekiss', 'A', '애교부리기', 'Charm', 'fairy', '매지컬샤인', 'Dazzling Gleam', 'fairy'),
      C('자시안', 'Zacian', 'A', '메탈클로', 'Metal Claw', 'steel', '치근거리기', 'Play Rough', 'fairy'),
      C('님피아', 'Sylveon', 'B', '애교부리기', 'Charm', 'fairy', '문포스', 'Moonblast', 'fairy'),
      C('픽시', 'Clefable', 'B', '애교부리기', 'Charm', 'fairy', '문포스', 'Moonblast', 'fairy')
    ],
    dragon: [
      C('메가레쿠쟈', 'Mega Rayquaza', 'S', '드래곤테일', 'Dragon Tail', 'dragon', '역린', 'Outrage', 'dragon'),
      C('레쿠쟈', 'Rayquaza', 'S', '드래곤테일', 'Dragon Tail', 'dragon', '역린', 'Outrage', 'dragon'),
      C('펄기아', 'Palkia', 'A', '드래곤테일', 'Dragon Tail', 'dragon', '용성군', 'Draco Meteor', 'dragon'),
      C('디아루가', 'Dialga', 'A', '용의숨결', 'Dragon Breath', 'dragon', '용성군', 'Draco Meteor', 'dragon'),
      C('한카리아스', 'Garchomp', 'A', '드래곤테일', 'Dragon Tail', 'dragon', '역린', 'Outrage', 'dragon'),
      C('망나뇽', 'Dragonite', 'B', '드래곤테일', 'Dragon Tail', 'dragon', '역린', 'Outrage', 'dragon')
    ],
    normal: [
      C('메가캥카', 'Mega Kangaskhan', 'B', '할퀴기', 'Scratch', 'normal', '기가임팩트', 'Giga Impact', 'normal'),
      C('레지기가스', 'Regigigas', 'B', '짓밟기', 'Stomp', 'normal', '기가임팩트', 'Giga Impact', 'normal')
    ]
  };

  /* ═══════════════════════════════════════════════════════════
     맥스배틀 전용 카운터 풀 — MAX_COUNTERS
     맥스배틀(다이맥스·거다이맥스)에는 **다이맥스·거다이맥스 포켓몬만** 나갈 수 있어서,
     일반 레이드 카운터(메가진화·전설 포함)를 그대로 쓰면 안 된다.
       · form 'gmax'  : 거다이맥스 — 종마다 고정된 G-Max 무브(위력 350/400/450, Lv.1~3)
       · form 'dmax'  : 다이맥스 — 노말 기술 타입이 맥스무브 타입이 된다(위력 250/300/350)
       · form 'special': 다이맥스 없이 참가하는 예외(무한다이노·자시안·자마젠타)
       · fast          : 그 맥스무브를 쓰기 위해 끼는 노말 기술
     공격력(종족값)은 data/pokedex.js 의 dex 번호로 찾아 쓴다.
     출처: Bulbapedia Gigantamax(GO) 목록 · 공식 'Into the Wild' 이벤트 ·
           Pokémon GO 다이맥스 로스터(2026-12) 기준으로 실제 출시된 종만 넣었다. */
  var MAX_COUNTERS = [
    /* 거다이맥스 18종 — G-Max 무브는 종마다 고정 */
    { n: '거다이맥스 이상해꽃', dex: 3, form: 'gmax', types: ['grass', 'poison'], mv: { en: 'G-Max Vine Lash', type: 'grass' }, fast: { kr: '덩굴채찍', en: 'Vine Whip', type: 'grass' } },
    { n: '거다이맥스 리자몽', dex: 6, form: 'gmax', types: ['fire', 'flying'], mv: { en: 'G-Max Wildfire', type: 'fire' }, fast: { kr: '회오리불꽃', en: 'Fire Spin', type: 'fire' } },
    { n: '거다이맥스 거북왕', dex: 9, form: 'gmax', types: ['water'], mv: { en: 'G-Max Cannonade', type: 'water' }, fast: { kr: '물대포', en: 'Water Gun', type: 'water' } },
    { n: '거다이맥스 버터플', dex: 12, form: 'gmax', types: ['bug', 'flying'], mv: { en: 'G-Max Befuddle', type: 'bug' }, fast: { kr: '벌레먹기', en: 'Bug Bite', type: 'bug' } },
    { n: '거다이맥스 피카츄', dex: 25, form: 'gmax', types: ['electric'], mv: { en: 'G-Max Volt Crash', type: 'electric' }, fast: { kr: '전기쇼크', en: 'Thunder Shock', type: 'electric' } },
    { n: '거다이맥스 나옹', dex: 52, form: 'gmax', types: ['normal'], mv: { en: 'G-Max Gold Rush', type: 'normal' }, fast: { kr: '할퀴기', en: 'Scratch', type: 'normal' } },
    { n: '거다이맥스 괴력몬', dex: 68, form: 'gmax', types: ['fighting'], mv: { en: 'G-Max Chi Strike', type: 'fighting' }, fast: { kr: '카운터', en: 'Counter', type: 'fighting' } },
    { n: '거다이맥스 팬텀', dex: 94, form: 'gmax', types: ['ghost', 'poison'], mv: { en: 'G-Max Terror', type: 'ghost' }, fast: { kr: '핥기', en: 'Lick', type: 'ghost' } },
    { n: '거다이맥스 킹크랩', dex: 99, form: 'gmax', types: ['water'], mv: { en: 'G-Max Foam Burst', type: 'water' }, fast: { kr: '거품', en: 'Bubble', type: 'water' } },
    { n: '거다이맥스 라프라스', dex: 131, form: 'gmax', types: ['water', 'ice'], mv: { en: 'G-Max Resonance', type: 'ice' }, fast: { kr: '얼음숨결', en: 'Frost Breath', type: 'ice' } },
    { n: '거다이맥스 잠만보', dex: 143, form: 'gmax', types: ['normal'], mv: { en: 'G-Max Replenish', type: 'normal' }, fast: { kr: '핥기', en: 'Lick', type: 'ghost' } },
    { n: '거다이맥스 더스트나', dex: 569, form: 'gmax', types: ['poison'], mv: { en: 'G-Max Malodor', type: 'poison' }, fast: { kr: '돌진', en: 'Take Down', type: 'normal' } },
    { n: '거다이맥스 고릴타', dex: 812, form: 'gmax', types: ['grass'], mv: { en: 'G-Max Drum Solo', type: 'grass' }, fast: { kr: '할퀴기', en: 'Scratch', type: 'normal' } },
    { n: '거다이맥스 에이스번', dex: 815, form: 'gmax', types: ['fire'], mv: { en: 'G-Max Fireball', type: 'fire' }, fast: { kr: '회오리불꽃', en: 'Fire Spin', type: 'fire' } },
    { n: '거다이맥스 인텔리레온', dex: 818, form: 'gmax', types: ['water'], mv: { en: 'G-Max Hydrosnipe', type: 'water' }, fast: { kr: '물대포', en: 'Water Gun', type: 'water' } },
    { n: '거다이맥스 스트린더', dex: 849, form: 'gmax', types: ['electric', 'poison'], mv: { en: 'G-Max Stun Shock', type: 'electric' }, fast: { kr: '스파크', en: 'Spark', type: 'electric' } },
    { n: '거다이맥스 오롱털', dex: 861, form: 'gmax', types: ['dark', 'fairy'], mv: { en: 'G-Max Snooze', type: 'dark' }, fast: { kr: '물기', en: 'Bite', type: 'dark' } },
    { n: '거다이맥스 두랄루돈', dex: 884, form: 'gmax', types: ['steel', 'dragon'], mv: { en: 'G-Max Depletion', type: 'dragon' }, fast: { kr: '메탈클로', en: 'Metal Claw', type: 'steel' } },

    /* 다이맥스 — 노말 기술 타입 = 맥스무브 타입 */
    { n: '다이맥스 썬더', dex: 145, form: 'dmax', types: ['electric', 'flying'], mv: { type: 'electric' }, fast: { kr: '전기쇼크', en: 'Thunder Shock', type: 'electric' } },
    { n: '다이맥스 에레키블', dex: 466, form: 'dmax', types: ['electric'], mv: { type: 'electric' }, fast: { kr: '전기쇼크', en: 'Thunder Shock', type: 'electric' } },
    { n: '다이맥스 라이코', dex: 243, form: 'dmax', types: ['electric'], mv: { type: 'electric' }, fast: { kr: '전기쇼크', en: 'Thunder Shock', type: 'electric' } },
    { n: '다이맥스 쥬피썬더', dex: 135, form: 'dmax', types: ['electric'], mv: { type: 'electric' }, fast: { kr: '전기쇼크', en: 'Thunder Shock', type: 'electric' } },
    { n: '다이맥스 스트린더', dex: 849, form: 'dmax', types: ['electric', 'poison'], mv: { type: 'electric' }, fast: { kr: '스파크', en: 'Spark', type: 'electric' } },
    { n: '다이맥스 고릴타', dex: 812, form: 'dmax', types: ['grass'], mv: { type: 'grass' }, fast: { kr: '잎날가르기', en: 'Razor Leaf', type: 'grass' } },
    { n: '다이맥스 이상해꽃', dex: 3, form: 'dmax', types: ['grass', 'poison'], mv: { type: 'grass' }, fast: { kr: '덩굴채찍', en: 'Vine Whip', type: 'grass' } },
    { n: '다이맥스 달코퀸', dex: 763, form: 'dmax', types: ['grass'], mv: { type: 'grass' }, fast: { kr: '잎날가르기', en: 'Razor Leaf', type: 'grass' } },
    { n: '다이맥스 리피아', dex: 470, form: 'dmax', types: ['grass'], mv: { type: 'grass' }, fast: { kr: '잎날가르기', en: 'Razor Leaf', type: 'grass' } },
    { n: '다이맥스 가디안', dex: 282, form: 'dmax', types: ['psychic', 'fairy'], mv: { type: 'grass' }, fast: { kr: '매지컬리프', en: 'Magical Leaf', type: 'grass' } },
    { n: '다이맥스 거북왕', dex: 9, form: 'dmax', types: ['water'], mv: { type: 'water' }, fast: { kr: '물대포', en: 'Water Gun', type: 'water' } },
    { n: '다이맥스 킹크랩', dex: 99, form: 'dmax', types: ['water'], mv: { type: 'water' }, fast: { kr: '거품', en: 'Bubble', type: 'water' } },
    { n: '다이맥스 스이쿤', dex: 245, form: 'dmax', types: ['water'], mv: { type: 'water' }, fast: { kr: '물대포', en: 'Water Gun', type: 'water' } },
    { n: '다이맥스 갸라도스', dex: 130, form: 'dmax', types: ['water', 'flying'], mv: { type: 'water' }, fast: { kr: '폭포오르기', en: 'Waterfall', type: 'water' } },
    { n: '다이맥스 인텔리레온', dex: 818, form: 'dmax', types: ['water'], mv: { type: 'water' }, fast: { kr: '물대포', en: 'Water Gun', type: 'water' } },
    { n: '다이맥스 리자몽', dex: 6, form: 'dmax', types: ['fire', 'flying'], mv: { type: 'fire' }, fast: { kr: '회오리불꽃', en: 'Fire Spin', type: 'fire' } },
    { n: '다이맥스 에이스번', dex: 815, form: 'dmax', types: ['fire'], mv: { type: 'fire' }, fast: { kr: '회오리불꽃', en: 'Fire Spin', type: 'fire' } },
    { n: '다이맥스 앤테이', dex: 244, form: 'dmax', types: ['fire'], mv: { type: 'fire' }, fast: { kr: '회오리불꽃', en: 'Fire Spin', type: 'fire' } },
    { n: '다이맥스 칠색조', dex: 250, form: 'dmax', types: ['fire', 'flying'], mv: { type: 'fire' }, fast: { kr: '회오리불꽃', en: 'Fire Spin', type: 'fire' } },
    { n: '다이맥스 달막화', dex: 554, form: 'dmax', types: ['fire'], mv: { type: 'fire' }, fast: { kr: '불꽃엄니', en: 'Fire Fang', type: 'fire' } },
    { n: '다이맥스 글레이시아', dex: 471, form: 'dmax', types: ['ice'], mv: { type: 'ice' }, fast: { kr: '얼음숨결', en: 'Frost Breath', type: 'ice' } },
    { n: '다이맥스 프리지오', dex: 615, form: 'dmax', types: ['ice'], mv: { type: 'ice' }, fast: { kr: '얼음숨결', en: 'Frost Breath', type: 'ice' } },
    { n: '다이맥스 라프라스', dex: 131, form: 'dmax', types: ['water', 'ice'], mv: { type: 'ice' }, fast: { kr: '얼음숨결', en: 'Frost Breath', type: 'ice' } },
    { n: '다이맥스 괴력몬', dex: 68, form: 'dmax', types: ['fighting'], mv: { type: 'fighting' }, fast: { kr: '카운터', en: 'Counter', type: 'fighting' } },
    { n: '다이맥스 대여르', dex: 870, form: 'dmax', types: ['fighting'], mv: { type: 'fighting' }, fast: { kr: '카운터', en: 'Counter', type: 'fighting' } },
    { n: '다이맥스 내던숭이', dex: 766, form: 'dmax', types: ['fighting'], mv: { type: 'fighting' }, fast: { kr: '카운터', en: 'Counter', type: 'fighting' } },
    { n: '다이맥스 엘레이드', dex: 475, form: 'dmax', types: ['psychic', 'fighting'], mv: { type: 'fighting' }, fast: { kr: '안다리걸기', en: 'Low Kick', type: 'fighting' } },
    { n: '다이맥스 팬텀', dex: 94, form: 'dmax', types: ['ghost', 'poison'], mv: { type: 'ghost' }, fast: { kr: '핥기', en: 'Lick', type: 'ghost' } },
    { n: '다이맥스 깜까미', dex: 302, form: 'dmax', types: ['dark', 'ghost'], mv: { type: 'ghost' }, fast: { kr: '섀도클로', en: 'Shadow Claw', type: 'ghost' } },
    { n: '다이맥스 블래키', dex: 197, form: 'dmax', types: ['dark'], mv: { type: 'dark' }, fast: { kr: '바크아웃', en: 'Snarl', type: 'dark' } },
    { n: '다이맥스 삼삼드래', dex: 635, form: 'dmax', types: ['dark', 'dragon'], mv: { type: 'dark' }, fast: { kr: '물기', en: 'Bite', type: 'dark' } },
    { n: '다이맥스 메타그로스', dex: 376, form: 'dmax', types: ['steel', 'psychic'], mv: { type: 'steel' }, fast: { kr: '불릿펀치', en: 'Bullet Punch', type: 'steel' } },
    { n: '다이맥스 레지스틸', dex: 379, form: 'dmax', types: ['steel'], mv: { type: 'steel' }, fast: { kr: '메탈클로', en: 'Metal Claw', type: 'steel' } },
    { n: '다이맥스 두랄루돈', dex: 884, form: 'dmax', types: ['steel', 'dragon'], mv: { type: 'steel' }, fast: { kr: '메탈클로', en: 'Metal Claw', type: 'steel' } },
    { n: '다이맥스 님피아', dex: 700, form: 'dmax', types: ['fairy'], mv: { type: 'fairy' }, fast: { kr: '애교부리기', en: 'Charm', type: 'fairy' } },
    { n: '다이맥스 브리무음', dex: 858, form: 'dmax', types: ['psychic', 'fairy'], mv: { type: 'fairy' }, fast: { kr: '애교부리기', en: 'Charm', type: 'fairy' } },
    { n: '다이맥스 레지드래고', dex: 895, form: 'dmax', types: ['dragon'], mv: { type: 'dragon' }, fast: { kr: '용의숨결', en: 'Dragon Breath', type: 'dragon' } },
    { n: '다이맥스 라티아스', dex: 380, form: 'dmax', types: ['dragon', 'psychic'], mv: { type: 'dragon' }, fast: { kr: '용의숨결', en: 'Dragon Breath', type: 'dragon' } },
    { n: '다이맥스 라티오스', dex: 381, form: 'dmax', types: ['dragon', 'psychic'], mv: { type: 'dragon' }, fast: { kr: '용의숨결', en: 'Dragon Breath', type: 'dragon' } },
    { n: '다이맥스 펄기아', dex: 484, form: 'dmax', types: ['water', 'dragon'], mv: { type: 'dragon' }, fast: { kr: '용의숨결', en: 'Dragon Breath', type: 'dragon' } },
    { n: '다이맥스 잠만보', dex: 143, form: 'dmax', types: ['normal'], mv: { type: 'normal' }, fast: { kr: '몸통박치기', en: 'Tackle', type: 'normal' } },
    { n: '다이맥스 해피너스', dex: 242, form: 'dmax', types: ['normal'], mv: { type: 'normal' }, fast: { kr: '막치기', en: 'Pound', type: 'normal' } },
    { n: '다이맥스 배우르', dex: 832, form: 'dmax', types: ['normal'], mv: { type: 'normal' }, fast: { kr: '몸통박치기', en: 'Tackle', type: 'normal' } },
    { n: '다이맥스 요씽리스', dex: 820, form: 'dmax', types: ['normal'], mv: { type: 'normal' }, fast: { kr: '몸통박치기', en: 'Tackle', type: 'normal' } },
    { n: '다이맥스 이브이', dex: 133, form: 'dmax', types: ['normal'], mv: { type: 'normal' }, fast: { kr: '몸통박치기', en: 'Tackle', type: 'normal' } },
    { n: '다이맥스 몰드류', dex: 530, form: 'dmax', types: ['ground', 'steel'], mv: { type: 'ground' }, fast: { kr: '머드샷', en: 'Mud Shot', type: 'ground' } },
    { n: '다이맥스 두더류', dex: 529, form: 'dmax', types: ['ground'], mv: { type: 'ground' }, fast: { kr: '머드샷', en: 'Mud Shot', type: 'ground' } },
    { n: '다이맥스 아머까오', dex: 823, form: 'dmax', types: ['flying', 'steel'], mv: { type: 'flying' }, fast: { kr: '에어슬래시', en: 'Air Slash', type: 'flying' } },
    { n: '다이맥스 에브이', dex: 196, form: 'dmax', types: ['psychic'], mv: { type: 'psychic' }, fast: { kr: '염동력', en: 'Confusion', type: 'psychic' } },
    { n: '다이맥스 아그놈', dex: 482, form: 'dmax', types: ['psychic'], mv: { type: 'psychic' }, fast: { kr: '염동력', en: 'Confusion', type: 'psychic' } },
    { n: '다이맥스 엠라이트', dex: 481, form: 'dmax', types: ['psychic'], mv: { type: 'psychic' }, fast: { kr: '염동력', en: 'Confusion', type: 'psychic' } },
    { n: '다이맥스 루기아', dex: 249, form: 'dmax', types: ['psychic', 'flying'], mv: { type: 'psychic' }, fast: { kr: '신통력', en: 'Extrasensory', type: 'psychic' } },
    { n: '다이맥스 버터플', dex: 12, form: 'dmax', types: ['bug', 'flying'], mv: { type: 'bug' }, fast: { kr: '벌레먹기', en: 'Bug Bite', type: 'bug' } },

    /* 다이맥스 없이 참가하는 예외 — 다이맥스 캐논은 G-Max 급(450) */
    { n: '무한다이노', dex: 890, form: 'special', types: ['poison', 'dragon'], mv: { en: '다이맥스캐논', type: 'dragon' }, fast: { kr: '드래곤테일', en: 'Dragon Tail', type: 'dragon' }, special: 'dmax' }
  ];

  /* 맥스배틀 탱커·힐러 후보 — 4인 1팀에서 1명은 탱커(Max Guard), 1명은 힐러(Max Spirit)를 맡는다 */
  var MAX_TANKS = [
    { n: '해피너스', dex: 242, role: '힐러', note: 'Max Spirit 회복량이 최대 HP에 비례해 가장 많단다' },
    { n: '럭키', dex: 113, role: '힐러', note: '해피너스 다음으로 체력이 두툼한 힐러란다' },
    { n: '거다이맥스 잠만보', dex: 143, role: '탱커', note: '체력 330으로 버티며 Max Guard를 쌓기 좋단다' },
    { n: '거다이맥스 팬텀', dex: 94, role: '탱커', note: '고스트라 노말·격투 공격을 반감하고 체력도 단단하단다' },
    { n: '잠만보', dex: 143, role: '탱커', note: '체력 330으로 버티며 Max Guard를 쌓기 좋단다' },
    { n: '펄기아', dex: 484, role: '탱커', note: '물·드래곤이라 물 공격을 반감한단다' },
    { n: '스이쿤', dex: 245, role: '탱커', note: '물 타입이라 물 공격을 반감하고 방어가 높단다' },
    { n: '거다이맥스 라프라스', dex: 131, role: '탱커', note: '물·얼음이라 물 공격을 반감하고 체력이 두툼하단다' },
    { n: '라프라스', dex: 131, role: '탱커', note: '물·얼음이라 물 공격을 반감하고 체력이 두툼하단다' },
    { n: '아머까오', dex: 823, role: '탱커', note: '비행·강철이라 얼음·풀·독을 반감한단다' },
    { n: '레지스틸', dex: 379, role: '탱커', note: '방어 285로 Max Guard를 오래 유지한단다' },
    { n: '루기아', dex: 249, role: '탱커', note: '방어 310·체력 235로 오래 버틴단다' },
    { n: '무한다이노', dex: 890, role: '탱커', note: '체력 268에 독·드래곤이라 페어리만 조심하면 된단다' },
    { n: '자마젠타', dex: 889, role: '탱커', note: '다이맥스 없이 참가하고 방패 한 장을 들고 시작한단다' },
    { n: '자시안', dex: 888, role: '딜러', note: '다이맥스 없이 참가 — 비스트블레이드가 맥스무브급이란다' },
    { n: '고릴타', dex: 812, role: '탱커', note: '풀 타입이라 물 공격을 반감한단다' },
    { n: '이상해꽃', dex: 3, role: '탱커', note: '풀 타입이라 물 공격을 반감한단다' },
    { n: '거북왕', dex: 9, role: '탱커', note: '물 타입이라 물 공격을 반감하고 방어가 높단다' },
    { n: '메타그로스', dex: 376, role: '탱커', note: '강철·에스퍼라 얼음·페어리·드래곤을 반감한단다' }
  ];

  /* 다이맥스(맥스배틀) 보스용 안내 — 약점 타입별 맥스무브·탱커 팁 */
  var MAX_TIPS = {
    'normal': '노말 보스에게는 격투 맥스무브가 1.6배로 강하단다.\n거다이맥스 괴력몬(격투)·다이맥스 대여르가 1·2순위고, 고스트 탱커(팬텀)는 노말 공격을 반감한단다!',
    'fire': '불꽃 보스에게는 물·땅·바위 맥스무브가 1.6배로 강하단다.\n거다이맥스 거북왕(물)·다이맥스 몰드류(땅)를 앞세우고, 물 타입 탱커는 불꽃을 반감하니 든든하단다!',
    'water': '물 보스에게는 풀·전기 맥스무브가 1.6배로 강하단다.\n거다이맥스 고릴타(풀)·거다이맥스 스트린더(전기)가 1·2순위고, 물 공격은 풀·물·드래곤 타입이 반감하니 탱커를 그중에서 고르렴!',
    'grass': '풀 보스에게는 불꽃·얼음·비행·독·벌레 맥스무브가 1.6배로 강하단다.\n거다이맥스 리자몽(불꽃)·거다이맥스 팬텀(독)·다이맥스 글레이시아(얼음)가 좋단다!',
    'electric': '전기 보스에게는 땅 맥스무브가 1.6배로 강하단다.\n다이맥스 몰드류(땅)를 앞세우고, 전기 공격은 땅·풀·드래곤 타입이 반감하니 탱커를 그중에서 고르렴!',
    'ice': '얼음 보스에게는 불꽃·격투·바위·강철 맥스무브가 1.6배로 강하단다.\n거다이맥스 리자몽(불꽃)·거다이맥스 괴력몬(격투)이 1순위고, 얼음 공격은 물·강철 타입이 반감한단다!',
    'fighting': '격투 보스에게는 비행·에스퍼·페어리 맥스무브가 1.6배로 강하단다.\n다이맥스 아머까오(비행)·다이맥스 브리무음(페어리)을 앞세우렴!',
    'poison': '독 보스에게는 땅·에스퍼 맥스무브가 1.6배로 강하단다.\n다이맥스 몰드류(땅)·다이맥스 에브이(에스퍼)를 앞세우렴!',
    'ground': '땅 보스에게는 물·풀·얼음 맥스무브가 1.6배로 강하단다.\n거다이맥스 거북왕(물)·거다이맥스 라프라스(얼음)·거다이맥스 고릴타(풀)를 앞세우렴!',
    'flying': '비행 보스에게는 전기·얼음·바위 맥스무브가 1.6배로 강하단다.\n다이맥스 썬더(전기)·다이맥스 라이코·다이맥스 글레이시아(얼음)를 앞세우렴!',
    'psychic': '에스퍼 보스에게는 벌레·고스트·악 맥스무브가 1.6배로 강하단다.\n거다이맥스 팬텀(고스트)·거다이맥스 오롱털(악)을 앞세우렴!',
    'bug': '벌레 보스에게는 불꽃·비행·바위 맥스무브가 1.6배로 강하단다.\n거다이맥스 리자몽(불꽃)·다이맥스 아머까오(비행)를 앞세우렴!',
    'rock': '바위 보스에게는 물·풀·격투·땅·강철 맥스무브가 1.6배로 강하단다.\n거다이맥스 거북왕(물)·거다이맥스 고릴타(풀)·다이맥스 괴력몬(격투)을 앞세우렴!',
    'ghost': '고스트 보스에게는 고스트·악 맥스무브가 1.6배로 강하단다.\n거다이맥스 팬텀(고스트)·거다이맥스 오롱털(악)을 앞세우렴!',
    'dragon': '드래곤 보스에게는 얼음·드래곤·페어리 맥스무브가 1.6배로 강하단다.\n거다이맥스 라프라스(얼음)·거다이맥스 두랄루돈(드래곤)·다이맥스 님피아(페어리)를 앞세우렴!',
    'dark': '악 보스에게는 격투·벌레·페어리 맥스무브가 1.6배로 강하단다.\n거다이맥스 괴력몬(격투)·다이맥스 님피아(페어리)를 앞세우렴!',
    'steel': '강철 보스에게는 불꽃·격투·땅 맥스무브가 1.6배로 강하단다.\n거다이맥스 리자몽(불꽃)·거다이맥스 괴력몬(격투)·다이맥스 몰드류(땅)를 앞세우렴!',
    'fairy': '페어리 보스에게는 독·강철 맥스무브가 1.6배로 강하단다.\n거다이맥스 더스트나(독)·다이맥스 메타그로스(강철)를 앞세우렴!'
  };

  global.HUB_BOSSES = BOSSES;
  global.HUB_COUNTERS = COUNTERS;
  global.HUB_MAX_COUNTERS = MAX_COUNTERS;
  global.HUB_MAX_TANKS = MAX_TANKS;
  global.HUB_MAX_TIPS = MAX_TIPS;
})(window);
