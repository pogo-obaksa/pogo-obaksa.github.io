/* 오박사의 포켓몬 백과사전 — 보스별 추천 카운터 TOP 6
   생성: tools/build_raid_counters.py (직접 고치지 마세요)
   원본: data/raids.js 보스 목록 + pogoapi.net 기술 위력·종족값(레벨 40·개체값 15 기준)
   · dps: 그 보스의 방어 종족값을 넣고 계산한 실제 사이클 DPS(자속·상성 반영)
   · eff: 스페셜 기술의 상성 배율(1.6 배 · 2.56 이중 약점 · 1.0 중립)
   · score: DPS^0.75 × TDO^0.25 를 100점 만점으로 환산한 종합 지수
   · 같은 종족은 일반·그림자 한 자리, 메가·원시는 종족 기준 2자리(같은 종족의 X·Y 폼은 한 자리를 나눠 씀)
   · fe·ce 가 1이면 엘리트(기술머신·이벤트 한정) 기술
   · 맥스배틀(max) 보스는 data/raids.js 의 MAX_COUNTERS 를 따로 쓴다
   ========================================================= */
window.HUB_RAID_TOP = {
  'deoxys-normal': [
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:48.0, eff:1.60, score:100},
    {n:'메가팬텀', tag:'메가', t:['고스트', '독'], f:'핥기', fEn:'Lick', c:'섀도볼', cEn:'Shadow Ball', fe:1, ce:0, dps:56.9, eff:1.60, score:100},
    {n:'그림자 마기라스', tag:'그림자', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:47.4, eff:1.60, score:87},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:40.3, eff:1.00, score:80},
    {n:'루나아라', tag:'일반', t:['에스퍼', '고스트'], f:'섀도클로', fEn:'Shadow Claw', c:'섀도볼', cEn:'Shadow Ball', fe:0, ce:0, dps:40.2, eff:1.60, score:80},
    {n:'다크라이', tag:'일반', t:['악'], f:'바크아웃', fEn:'Snarl', c:'섀도볼', cEn:'Shadow Ball', fe:0, ce:0, dps:43.9, eff:1.60, score:79}
  ],
  'deoxys-attack': [
    {n:'메가팬텀', tag:'메가', t:['고스트', '독'], f:'핥기', fEn:'Lick', c:'섀도볼', cEn:'Shadow Ball', fe:1, ce:0, dps:141.6, eff:1.60, score:100},
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:118.6, eff:1.60, score:100},
    {n:'그림자 마기라스', tag:'그림자', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:115.5, eff:1.60, score:86},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'독찌르기', fEn:'Poison Jab', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:100.4, eff:1.00, score:81},
    {n:'루나아라', tag:'일반', t:['에스퍼', '고스트'], f:'섀도클로', fEn:'Shadow Claw', c:'섀도볼', cEn:'Shadow Ball', fe:0, ce:0, dps:99.9, eff:1.60, score:80},
    {n:'다크라이', tag:'일반', t:['악'], f:'바크아웃', fEn:'Snarl', c:'섀도볼', cEn:'Shadow Ball', fe:0, ce:0, dps:108.6, eff:1.60, score:79}
  ],
  'deoxys-defense': [
    {n:'메가팬텀', tag:'메가', t:['고스트', '독'], f:'핥기', fEn:'Lick', c:'섀도볼', cEn:'Shadow Ball', fe:1, ce:0, dps:20.8, eff:1.60, score:100},
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:17.4, eff:1.60, score:100},
    {n:'그림자 마기라스', tag:'그림자', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:17.1, eff:1.60, score:86},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:14.7, eff:1.00, score:80},
    {n:'루나아라', tag:'일반', t:['에스퍼', '고스트'], f:'섀도클로', fEn:'Shadow Claw', c:'섀도볼', cEn:'Shadow Ball', fe:0, ce:0, dps:14.7, eff:1.60, score:80},
    {n:'다크라이', tag:'일반', t:['악'], f:'바크아웃', fEn:'Snarl', c:'섀도볼', cEn:'Shadow Ball', fe:0, ce:0, dps:15.7, eff:1.60, score:77}
  ],
  'deoxys-speed': [
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:26.2, eff:1.60, score:100},
    {n:'메가팬텀', tag:'메가', t:['고스트', '독'], f:'핥기', fEn:'Lick', c:'섀도볼', cEn:'Shadow Ball', fe:1, ce:0, dps:30.1, eff:1.60, score:97},
    {n:'그림자 마기라스', tag:'그림자', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:24.5, eff:1.60, score:82},
    {n:'루나아라', tag:'일반', t:['에스퍼', '고스트'], f:'섀도클로', fEn:'Shadow Claw', c:'섀도볼', cEn:'Shadow Ball', fe:0, ce:0, dps:21.5, eff:1.60, score:78},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:21.2, eff:1.00, score:77},
    {n:'다크라이', tag:'일반', t:['악'], f:'바크아웃', fEn:'Snarl', c:'섀도볼', cEn:'Shadow Ball', fe:0, ce:0, dps:23.0, eff:1.60, score:76}
  ],
  'mega-metagross': [
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:28.1, eff:1.60, score:100},
    {n:'메가리자몽 Y', tag:'메가', t:['불꽃', '비행'], f:'회오리불꽃', fEn:'Fire Spin', c:'블라스트번', cEn:'Blast Burn', fe:0, ce:1, dps:28.4, eff:1.60, score:92},
    {n:'레시라무', tag:'일반', t:['드래곤', '불꽃'], f:'불꽃엄니', fEn:'Fire Fang', c:'크로스플레임', cEn:'Fusion Flare', fe:0, ce:1, dps:25.4, eff:1.60, score:84},
    {n:'그림자 칠색조', tag:'그림자', t:['불꽃', '비행'], f:'불태우기', fEn:'Incinerate', c:'성스러운불꽃', cEn:'Sacred Fire', fe:0, ce:1, dps:25.5, eff:1.60, score:84},
    {n:'메가리자몽 X', tag:'메가', t:['불꽃', '드래곤'], f:'회오리불꽃', fEn:'Fire Spin', c:'블라스트번', cEn:'Blast Burn', fe:0, ce:1, dps:24.0, eff:1.60, score:78},
    {n:'그림자 파이어', tag:'그림자', t:['불꽃', '비행'], f:'회오리불꽃', fEn:'Fire Spin', c:'오버히트', cEn:'Overheat', fe:0, ce:0, dps:25.4, eff:1.60, score:77}
  ],
  'mega-clefable': [
    {n:'메가메타그로스', tag:'메가', t:['강철', '에스퍼'], f:'불릿펀치', fEn:'Bullet Punch', c:'코멧펀치', cEn:'Meteor Mash', fe:0, ce:1, dps:35.7, eff:1.60, score:100},
    {n:'레지에레키', tag:'일반', t:['전기'], f:'록온', fEn:'Lock On', c:'썬더프리즌', cEn:'Thunder Cage', fe:0, ce:1, dps:41.7, eff:1.60, score:95},
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'10만볼트', cEn:'Thunderbolt', fe:0, ce:0, dps:33.8, eff:1.60, score:93},
    {n:'그림자 메타그로스', tag:'그림자', t:['강철', '에스퍼'], f:'불릿펀치', fEn:'Bullet Punch', c:'코멧펀치', cEn:'Meteor Mash', fe:0, ce:1, dps:37.1, eff:1.60, score:92},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'독찌르기', fEn:'Poison Jab', c:'오물폭탄', cEn:'Sludge Bomb', fe:0, ce:0, dps:32.1, eff:1.60, score:88},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'염동력', fEn:'Confusion', c:'10만볼트', cEn:'Thunderbolt', fe:0, ce:0, dps:32.2, eff:1.60, score:88}
  ],
  'shadow-tornadus': [
    {n:'레지에레키', tag:'일반', t:['전기'], f:'록온', fEn:'Lock On', c:'썬더프리즌', cEn:'Thunder Cage', fe:0, ce:1, dps:41.2, eff:1.60, score:100},
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'10만볼트', cEn:'Thunderbolt', fe:0, ce:0, dps:33.5, eff:1.60, score:98},
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'떨어뜨리기', fEn:'Smack Down', c:'스톤에지', cEn:'Stone Edge', fe:1, ce:0, dps:31.4, eff:1.60, score:97},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'염동력', fEn:'Confusion', c:'10만볼트', cEn:'Thunderbolt', fe:0, ce:0, dps:31.5, eff:1.60, score:92},
    {n:'제크로무', tag:'일반', t:['드래곤', '전기'], f:'차지빔', fEn:'Charge Beam', c:'크로스썬더', cEn:'Fusion Bolt', fe:0, ce:1, dps:32.2, eff:1.60, score:91},
    {n:'그림자 썬더', tag:'그림자', t:['전기', '비행'], f:'전기쇼크', fEn:'Thunder Shock', c:'전자포', cEn:'Zap Cannon', fe:1, ce:0, dps:33.5, eff:1.60, score:87}
  ],
  'regidrago': [
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:72.4, eff:1.60, score:100},
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:1, dps:69.5, eff:1.60, score:94},
    {n:'메가한카리아스', tag:'메가', t:['드래곤', '땅'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:0, dps:62.5, eff:1.60, score:87},
    {n:'그림자 보만다', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:64.2, eff:1.60, score:77},
    {n:'그림자 망나뇽', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:1, dps:60.4, eff:1.60, score:75},
    {n:'펄기아', tag:'일반', t:['물', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:54.2, eff:1.60, score:71}
  ],
  'mega-slowbro': [
    {n:'메가팬텀', tag:'메가', t:['고스트', '독'], f:'핥기', fEn:'Lick', c:'섀도볼', cEn:'Shadow Ball', fe:1, ce:0, dps:36.9, eff:1.60, score:100},
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:30.5, eff:1.60, score:98},
    {n:'레지에레키', tag:'일반', t:['전기'], f:'록온', fEn:'Lock On', c:'썬더프리즌', cEn:'Thunder Cage', fe:0, ce:1, dps:37.8, eff:1.60, score:96},
    {n:'제크로무', tag:'일반', t:['드래곤', '전기'], f:'차지빔', fEn:'Charge Beam', c:'크로스썬더', cEn:'Fusion Bolt', fe:0, ce:1, dps:29.4, eff:1.60, score:87},
    {n:'그림자 마기라스', tag:'그림자', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:30.0, eff:1.60, score:85},
    {n:'그림자 라이코', tag:'그림자', t:['전기'], f:'전기쇼크', fEn:'Thunder Shock', c:'와일드볼트', cEn:'Wild Charge', fe:0, ce:0, dps:30.0, eff:1.60, score:82}
  ],
  'shadow-dialga': [
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'카운터', fEn:'Counter', c:'기합구슬', cEn:'Focus Blast', fe:1, ce:0, dps:35.0, eff:1.60, score:100},
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:31.2, eff:1.60, score:93},
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'기합구슬', cEn:'Focus Blast', fe:0, ce:0, dps:24.1, eff:1.60, score:69},
    {n:'그란돈', tag:'일반', t:['땅'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:23.3, eff:1.60, score:66},
    {n:'테라키온', tag:'일반', t:['바위', '격투'], f:'두번차기', fEn:'Double Kick', c:'성스러운칼', cEn:'Sacred Sword', fe:0, ce:1, dps:24.0, eff:1.60, score:65},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:22.5, eff:1.00, score:65}
  ],
  'armored-mewtwo': [
    {n:'메가팬텀', tag:'메가', t:['고스트', '독'], f:'핥기', fEn:'Lick', c:'섀도볼', cEn:'Shadow Ball', fe:1, ce:0, dps:24.5, eff:1.60, score:100},
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:20.5, eff:1.60, score:99},
    {n:'그림자 마기라스', tag:'그림자', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:20.2, eff:1.60, score:86},
    {n:'루나아라', tag:'일반', t:['에스퍼', '고스트'], f:'섀도클로', fEn:'Shadow Claw', c:'섀도볼', cEn:'Shadow Ball', fe:0, ce:0, dps:17.6, eff:1.60, score:81},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:17.0, eff:1.00, score:79},
    {n:'다크라이', tag:'일반', t:['악'], f:'바크아웃', fEn:'Snarl', c:'섀도볼', cEn:'Shadow Ball', fe:0, ce:0, dps:18.1, eff:1.60, score:76}
  ],
  'palkia': [
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:34.6, eff:1.60, score:100},
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:1, dps:32.7, eff:1.60, score:93},
    {n:'메가한카리아스', tag:'메가', t:['드래곤', '땅'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:0, dps:29.8, eff:1.60, score:87},
    {n:'그림자 보만다', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:30.1, eff:1.60, score:75},
    {n:'그림자 망나뇽', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:1, dps:28.6, eff:1.60, score:74},
    {n:'펄기아', tag:'일반', t:['물', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:25.6, eff:1.60, score:70}
  ],
  'mega-dragonite': [
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'냉동빔', cEn:'Ice Beam', fe:0, ce:0, dps:40.3, eff:2.56, score:100},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'사이코커터', fEn:'Psycho Cut', c:'냉동빔', cEn:'Ice Beam', fe:0, ce:0, dps:38.1, eff:2.56, score:94},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:37.0, eff:1.60, score:92},
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:1, dps:35.5, eff:1.60, score:87},
    {n:'그림자 포푸니라', tag:'그림자', t:['악', '얼음'], f:'얼음뭉치', fEn:'Ice Shard', c:'눈사태', cEn:'Avalanche', fe:0, ce:0, dps:41.1, eff:2.56, score:84},
    {n:'드닐레이브', tag:'일반', t:['드래곤', '얼음'], f:'얼음엄니', fEn:'Ice Fang', c:'눈보라', cEn:'Blizzard', fe:0, ce:0, dps:35.9, eff:2.56, score:83}
  ],
  'mega-gengar': [
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:53.8, eff:1.60, score:100},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:51.9, eff:1.60, score:96},
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:44.3, eff:1.60, score:85},
    {n:'그림자 뮤츠', tag:'그림자', t:['에스퍼'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:47.2, eff:1.60, score:78},
    {n:'그림자 마기라스', tag:'그림자', t:['바위', '악'], f:'물기', fEn:'Bite', c:'세차게휘두르기', cEn:'Brutal Swing', fe:0, ce:0, dps:36.2, eff:1.60, score:62},
    {n:'그림자 라티오스', tag:'그림자', t:['드래곤', '에스퍼'], f:'사념의박치기', fEn:'Zen Headbutt', c:'사이코키네시스', cEn:'Psychic', fe:0, ce:0, dps:37.2, eff:1.60, score:62}
  ],
  'latias': [
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:30.5, eff:1.60, score:100},
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:1, dps:28.7, eff:1.60, score:92},
    {n:'메가한카리아스', tag:'메가', t:['드래곤', '땅'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:0, dps:25.8, eff:1.60, score:85},
    {n:'그림자 보만다', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:26.8, eff:1.60, score:76},
    {n:'그림자 망나뇽', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:1, dps:25.4, eff:1.60, score:75},
    {n:'펄기아', tag:'일반', t:['물', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:22.5, eff:1.60, score:70}
  ],
  'latios': [
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:34.8, eff:1.60, score:100},
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:1, dps:32.8, eff:1.60, score:92},
    {n:'메가한카리아스', tag:'메가', t:['드래곤', '땅'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:0, dps:30.0, eff:1.60, score:87},
    {n:'그림자 보만다', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:31.0, eff:1.60, score:77},
    {n:'그림자 망나뇽', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:1, dps:29.6, eff:1.60, score:76},
    {n:'펄기아', tag:'일반', t:['물', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:25.8, eff:1.60, score:70}
  ],
  'heatran': [
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:49.3, eff:2.56, score:100},
    {n:'메가한카리아스', tag:'메가', t:['드래곤', '땅'], f:'머드샷', fEn:'Mud Shot', c:'지진', cEn:'Earthquake', fe:0, ce:0, dps:42.8, eff:2.56, score:85},
    {n:'그란돈', tag:'일반', t:['땅'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:37.0, eff:2.56, score:71},
    {n:'그림자 맘모꾸리', tag:'그림자', t:['얼음', '땅'], f:'진흙뿌리기', fEn:'Mud Slap', c:'10만마력', cEn:'High Horsepower', fe:0, ce:0, dps:41.0, eff:2.56, score:69},
    {n:'거대코뿌리', tag:'일반', t:['땅', '바위'], f:'진흙뿌리기', fEn:'Mud Slap', c:'지진', cEn:'Earthquake', fe:0, ce:0, dps:33.3, eff:2.56, score:64},
    {n:'한카리아스', tag:'일반', t:['드래곤', '땅'], f:'머드샷', fEn:'Mud Shot', c:'지진', cEn:'Earthquake', fe:0, ce:0, dps:33.3, eff:2.56, score:64}
  ],
  'cobalion': [
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'카운터', fEn:'Counter', c:'기합구슬', cEn:'Focus Blast', fe:1, ce:0, dps:32.2, eff:1.60, score:100},
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:28.0, eff:1.60, score:91},
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'기합구슬', cEn:'Focus Blast', fe:0, ce:0, dps:25.2, eff:1.60, score:79},
    {n:'그림자 칠색조', tag:'그림자', t:['불꽃', '비행'], f:'불태우기', fEn:'Incinerate', c:'성스러운불꽃', cEn:'Sacred Fire', fe:0, ce:1, dps:25.5, eff:1.60, score:76},
    {n:'레시라무', tag:'일반', t:['드래곤', '불꽃'], f:'불꽃엄니', fEn:'Fire Fang', c:'크로스플레임', cEn:'Fusion Flare', fe:0, ce:1, dps:24.4, eff:1.60, score:74},
    {n:'그림자 파이어', tag:'그림자', t:['불꽃', '비행'], f:'회오리불꽃', fEn:'Fire Spin', c:'오버히트', cEn:'Overheat', fe:0, ce:0, dps:25.4, eff:1.60, score:70}
  ],
  'terrakion': [
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:42.0, eff:1.60, score:100},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'카운터', fEn:'Counter', c:'사이코브레이크', cEn:'Psystrike', fe:1, ce:1, dps:40.7, eff:1.60, score:96},
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:34.8, eff:1.60, score:86},
    {n:'그림자 뮤츠', tag:'그림자', t:['에스퍼'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:36.7, eff:1.60, score:77},
    {n:'그림자 메타그로스', tag:'그림자', t:['강철', '에스퍼'], f:'불릿펀치', fEn:'Bullet Punch', c:'코멧펀치', cEn:'Meteor Mash', fe:0, ce:1, dps:31.3, eff:1.60, score:68},
    {n:'그림자 라티오스', tag:'그림자', t:['드래곤', '에스퍼'], f:'사념의박치기', fEn:'Zen Headbutt', c:'파동탄', cEn:'Aura Sphere', fe:0, ce:0, dps:30.2, eff:1.60, score:64}
  ],
  'virizion': [
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'에어슬래시', fEn:'Air Slash', c:'폭풍', cEn:'Hurricane', fe:0, ce:1, dps:43.2, eff:2.56, score:100},
    {n:'메가피죤투', tag:'메가', t:['노말', '비행'], f:'바람일으키기', fEn:'Gust', c:'브레이브버드', cEn:'Brave Bird', fe:1, ce:0, dps:40.0, eff:2.56, score:85},
    {n:'그림자 루기아', tag:'그림자', t:['에스퍼', '비행'], f:'신통력', fEn:'Extrasensory', c:'에어로블라스트', cEn:'Aeroblast', fe:0, ce:1, dps:34.1, eff:2.56, score:83},
    {n:'그림자 파이어', tag:'그림자', t:['불꽃', '비행'], f:'날개치기', fEn:'Wing Attack', c:'불새', cEn:'Sky Attack', fe:0, ce:1, dps:38.1, eff:2.56, score:79},
    {n:'그림자 찌르호크', tag:'그림자', t:['노말', '비행'], f:'바람일으키기', fEn:'Gust', c:'브레이브버드', cEn:'Brave Bird', fe:1, ce:0, dps:40.4, eff:2.56, score:77},
    {n:'이벨타르', tag:'일반', t:['악', '비행'], f:'바람일으키기', fEn:'Gust', c:'데스윙', cEn:'Oblivion Wing', fe:0, ce:1, dps:33.6, eff:2.56, score:77}
  ],
  'regieleki': [
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:51.3, eff:1.60, score:100},
    {n:'메가한카리아스', tag:'메가', t:['드래곤', '땅'], f:'머드샷', fEn:'Mud Shot', c:'지진', cEn:'Earthquake', fe:0, ce:0, dps:46.0, eff:1.60, score:88},
    {n:'그란돈', tag:'일반', t:['땅'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:40.2, eff:1.60, score:74},
    {n:'그림자 맘모꾸리', tag:'그림자', t:['얼음', '땅'], f:'진흙뿌리기', fEn:'Mud Slap', c:'10만마력', cEn:'High Horsepower', fe:0, ce:0, dps:43.9, eff:1.60, score:71},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'독찌르기', fEn:'Poison Jab', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:37.3, eff:1.00, score:70},
    {n:'한카리아스', tag:'일반', t:['드래곤', '땅'], f:'머드샷', fEn:'Mud Shot', c:'지진', cEn:'Earthquake', fe:0, ce:0, dps:36.2, eff:1.60, score:66}
  ],
  'ho-oh': [
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'떨어뜨리기', fEn:'Smack Down', c:'스톤에지', cEn:'Stone Edge', fe:1, ce:0, dps:34.0, eff:2.56, score:100},
    {n:'메가디안시', tag:'메가', t:['바위', '페어리'], f:'돌떨구기', fEn:'Rock Throw', c:'스톤샤워', cEn:'Rock Slide', fe:0, ce:0, dps:37.7, eff:2.56, score:94},
    {n:'그림자 마기라스', tag:'그림자', t:['바위', '악'], f:'떨어뜨리기', fEn:'Smack Down', c:'스톤에지', cEn:'Stone Edge', fe:1, ce:0, dps:32.9, eff:2.56, score:85},
    {n:'거대코뿌리', tag:'일반', t:['땅', '바위'], f:'떨어뜨리기', fEn:'Smack Down', c:'암석포', cEn:'Rock Wrecker', fe:0, ce:1, dps:28.4, eff:2.56, score:78},
    {n:'견고라스', tag:'일반', t:['바위', '드래곤'], f:'돌떨구기', fEn:'Rock Throw', c:'메테오빔', cEn:'Meteor Beam', fe:0, ce:0, dps:29.9, eff:2.56, score:77},
    {n:'그림자 보스로라', tag:'그림자', t:['강철', '바위'], f:'떨어뜨리기', fEn:'Smack Down', c:'메테오빔', cEn:'Meteor Beam', fe:0, ce:0, dps:30.0, eff:2.56, score:77}
  ],
  'mega-skarmory': [
    {n:'메가리자몽 Y', tag:'메가', t:['불꽃', '비행'], f:'회오리불꽃', fEn:'Fire Spin', c:'블라스트번', cEn:'Blast Burn', fe:0, ce:1, dps:28.5, eff:1.60, score:100},
    {n:'메가번치코', tag:'메가', t:['불꽃', '격투'], f:'회오리불꽃', fEn:'Fire Spin', c:'블라스트번', cEn:'Blast Burn', fe:0, ce:1, dps:29.7, eff:1.60, score:99},
    {n:'레시라무', tag:'일반', t:['드래곤', '불꽃'], f:'불꽃엄니', fEn:'Fire Fang', c:'크로스플레임', cEn:'Fusion Flare', fe:0, ce:1, dps:25.4, eff:1.60, score:91},
    {n:'그림자 칠색조', tag:'그림자', t:['불꽃', '비행'], f:'불태우기', fEn:'Incinerate', c:'성스러운불꽃', cEn:'Sacred Fire', fe:0, ce:1, dps:25.6, eff:1.60, score:91},
    {n:'레지에레키', tag:'일반', t:['전기'], f:'록온', fEn:'Lock On', c:'썬더프리즌', cEn:'Thunder Cage', fe:0, ce:1, dps:29.4, eff:1.60, score:91},
    {n:'메가리자몽 X', tag:'메가', t:['불꽃', '드래곤'], f:'회오리불꽃', fEn:'Fire Spin', c:'블라스트번', cEn:'Blast Burn', fe:0, ce:1, dps:24.8, eff:1.60, score:87}
  ],
  'lugia': [
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'떨어뜨리기', fEn:'Smack Down', c:'세차게휘두르기', cEn:'Brutal Swing', fe:1, ce:0, dps:18.3, eff:1.60, score:100},
    {n:'메가팬텀', tag:'메가', t:['고스트', '독'], f:'핥기', fEn:'Lick', c:'섀도볼', cEn:'Shadow Ball', fe:1, ce:0, dps:21.7, eff:1.60, score:100},
    {n:'레지에레키', tag:'일반', t:['전기'], f:'록온', fEn:'Lock On', c:'썬더프리즌', cEn:'Thunder Cage', fe:0, ce:1, dps:21.8, eff:1.60, score:94},
    {n:'그림자 마기라스', tag:'그림자', t:['바위', '악'], f:'떨어뜨리기', fEn:'Smack Down', c:'세차게휘두르기', cEn:'Brutal Swing', fe:1, ce:0, dps:18.0, eff:1.60, score:87},
    {n:'제크로무', tag:'일반', t:['드래곤', '전기'], f:'차지빔', fEn:'Charge Beam', c:'크로스썬더', cEn:'Fusion Bolt', fe:0, ce:1, dps:16.8, eff:1.60, score:84},
    {n:'전수목', tag:'일반', t:['전기'], f:'전기쇼크', fEn:'Thunder Shock', c:'방전', cEn:'Discharge', fe:0, ce:0, dps:18.4, eff:1.60, score:83}
  ],
  'mega-glalie': [
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'카운터', fEn:'Counter', c:'기합구슬', cEn:'Focus Blast', fe:1, ce:0, dps:45.4, eff:1.60, score:100},
    {n:'메가루카리오', tag:'메가', t:['격투', '강철'], f:'발경', fEn:'Force Palm', c:'파동탄', cEn:'Aura Sphere', fe:1, ce:0, dps:43.3, eff:1.60, score:84},
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'기합구슬', cEn:'Focus Blast', fe:0, ce:0, dps:35.5, eff:1.60, score:79},
    {n:'그림자 칠색조', tag:'그림자', t:['불꽃', '비행'], f:'불태우기', fEn:'Incinerate', c:'성스러운불꽃', cEn:'Sacred Fire', fe:0, ce:1, dps:35.9, eff:1.60, score:76},
    {n:'레시라무', tag:'일반', t:['드래곤', '불꽃'], f:'불꽃엄니', fEn:'Fire Fang', c:'크로스플레임', cEn:'Fusion Flare', fe:0, ce:1, dps:35.2, eff:1.60, score:75},
    {n:'그림자 메타그로스', tag:'그림자', t:['강철', '에스퍼'], f:'불릿펀치', fEn:'Bullet Punch', c:'코멧펀치', cEn:'Meteor Mash', fe:0, ce:1, dps:37.1, eff:1.60, score:75}
  ],
  'tornadus-therian': [
    {n:'레지에레키', tag:'일반', t:['전기'], f:'록온', fEn:'Lock On', c:'썬더프리즌', cEn:'Thunder Cage', fe:0, ce:1, dps:41.2, eff:1.60, score:100},
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'10만볼트', cEn:'Thunderbolt', fe:0, ce:0, dps:33.5, eff:1.60, score:98},
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'떨어뜨리기', fEn:'Smack Down', c:'스톤에지', cEn:'Stone Edge', fe:1, ce:0, dps:31.4, eff:1.60, score:97},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'염동력', fEn:'Confusion', c:'10만볼트', cEn:'Thunderbolt', fe:0, ce:0, dps:31.5, eff:1.60, score:92},
    {n:'제크로무', tag:'일반', t:['드래곤', '전기'], f:'차지빔', fEn:'Charge Beam', c:'크로스썬더', cEn:'Fusion Bolt', fe:0, ce:1, dps:32.2, eff:1.60, score:91},
    {n:'그림자 썬더', tag:'그림자', t:['전기', '비행'], f:'전기쇼크', fEn:'Thunder Shock', c:'전자포', cEn:'Zap Cannon', fe:1, ce:0, dps:33.5, eff:1.60, score:87}
  ],
  'thundurus-therian': [
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'냉동빔', cEn:'Ice Beam', fe:0, ce:0, dps:33.1, eff:1.60, score:100},
    {n:'메가마기라스', tag:'메가', t:['바위', '악'], f:'떨어뜨리기', fEn:'Smack Down', c:'스톤에지', cEn:'Stone Edge', fe:1, ce:0, dps:31.4, eff:1.60, score:100},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'염동력', fEn:'Confusion', c:'냉동빔', cEn:'Ice Beam', fe:0, ce:0, dps:31.3, eff:1.60, score:94},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'독찌르기', fEn:'Poison Jab', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:28.7, eff:1.00, score:87},
    {n:'그림자 마기라스', tag:'그림자', t:['바위', '악'], f:'떨어뜨리기', fEn:'Smack Down', c:'스톤에지', cEn:'Stone Edge', fe:1, ce:0, dps:30.3, eff:1.60, score:85},
    {n:'레지기가스', tag:'일반', t:['노말'], f:'잠재파워', fEn:'Hidden Power', c:'묵사발', cEn:'Crush Grip', fe:0, ce:1, dps:27.1, eff:1.00, score:80}
  ],
  'landorus-therian': [
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'냉동빔', cEn:'Ice Beam', fe:0, ce:0, dps:43.2, eff:2.56, score:100},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'사이코커터', fEn:'Psycho Cut', c:'냉동빔', cEn:'Ice Beam', fe:0, ce:0, dps:42.0, eff:2.56, score:96},
    {n:'원시가이오가', tag:'원시', t:['물'], f:'폭포오르기', fEn:'Waterfall', c:'눈보라', cEn:'Blizzard', fe:0, ce:0, dps:38.8, eff:2.56, score:93},
    {n:'그림자 포푸니라', tag:'그림자', t:['악', '얼음'], f:'얼음뭉치', fEn:'Ice Shard', c:'눈사태', cEn:'Avalanche', fe:0, ce:0, dps:44.7, eff:2.56, score:85},
    {n:'그림자 맘모꾸리', tag:'그림자', t:['얼음', '땅'], f:'눈싸라기', fEn:'Powder Snow', c:'눈사태', cEn:'Avalanche', fe:0, ce:0, dps:42.6, eff:2.56, score:85},
    {n:'드닐레이브', tag:'일반', t:['드래곤', '얼음'], f:'얼음엄니', fEn:'Ice Fang', c:'눈보라', cEn:'Blizzard', fe:0, ce:0, dps:39.0, eff:2.56, score:84}
  ],
  'mega-falinks': [
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:47.3, eff:1.60, score:100},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:45.5, eff:1.60, score:95},
    {n:'그림자 뮤츠', tag:'그림자', t:['에스퍼'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:41.2, eff:1.60, score:77},
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'에어슬래시', fEn:'Air Slash', c:'폭풍', cEn:'Hurricane', fe:0, ce:1, dps:36.3, eff:1.60, score:75},
    {n:'그림자 루기아', tag:'그림자', t:['에스퍼', '비행'], f:'신통력', fEn:'Extrasensory', c:'에어로블라스트', cEn:'Aeroblast', fe:0, ce:1, dps:33.0, eff:1.60, score:72},
    {n:'러브로스', tag:'일반', t:['페어리', '비행'], f:'요정의바람', fEn:'Fairy Wind', c:'공중날기', cEn:'Fly', fe:0, ce:0, dps:33.8, eff:1.60, score:62}
  ],
  'mega-froslass': [
    {n:'메가리자몽 Y', tag:'메가', t:['불꽃', '비행'], f:'회오리불꽃', fEn:'Fire Spin', c:'블라스트번', cEn:'Blast Burn', fe:0, ce:1, dps:42.8, eff:1.60, score:100},
    {n:'메가메타그로스', tag:'메가', t:['강철', '에스퍼'], f:'불릿펀치', fEn:'Bullet Punch', c:'코멧펀치', cEn:'Meteor Mash', fe:0, ce:1, dps:39.1, eff:1.60, score:99},
    {n:'그림자 칠색조', tag:'그림자', t:['불꽃', '비행'], f:'불태우기', fEn:'Incinerate', c:'성스러운불꽃', cEn:'Sacred Fire', fe:0, ce:1, dps:38.7, eff:1.60, score:92},
    {n:'그림자 메타그로스', tag:'그림자', t:['강철', '에스퍼'], f:'불릿펀치', fEn:'Bullet Punch', c:'코멧펀치', cEn:'Meteor Mash', fe:0, ce:1, dps:39.7, eff:1.60, score:90},
    {n:'레시라무', tag:'일반', t:['드래곤', '불꽃'], f:'불꽃엄니', fEn:'Fire Fang', c:'크로스플레임', cEn:'Fusion Flare', fe:0, ce:1, dps:37.4, eff:1.60, score:89},
    {n:'메가리자몽 X', tag:'메가', t:['불꽃', '드래곤'], f:'회오리불꽃', fEn:'Fire Spin', c:'블라스트번', cEn:'Blast Burn', fe:0, ce:1, dps:36.6, eff:1.60, score:86}
  ],
  'winter-tangrowth': [
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'에어슬래시', fEn:'Air Slash', c:'폭풍', cEn:'Hurricane', fe:0, ce:1, dps:33.5, eff:1.60, score:100},
    {n:'메가리자몽 Y', tag:'메가', t:['불꽃', '비행'], f:'회오리불꽃', fEn:'Fire Spin', c:'블라스트번', cEn:'Blast Burn', fe:0, ce:1, dps:34.9, eff:1.60, score:100},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'독찌르기', fEn:'Poison Jab', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:31.3, eff:1.00, score:95},
    {n:'그림자 칠색조', tag:'그림자', t:['불꽃', '비행'], f:'불태우기', fEn:'Incinerate', c:'성스러운불꽃', cEn:'Sacred Fire', fe:0, ce:1, dps:31.5, eff:1.60, score:91},
    {n:'그림자 보만다', tag:'그림자', t:['드래곤', '비행'], f:'불꽃엄니', fEn:'Fire Fang', c:'공중날기', cEn:'Fly', fe:0, ce:0, dps:33.9, eff:1.60, score:89},
    {n:'레시라무', tag:'일반', t:['드래곤', '불꽃'], f:'불꽃엄니', fEn:'Fire Fang', c:'크로스플레임', cEn:'Fusion Flare', fe:0, ce:1, dps:30.6, eff:1.60, score:89}
  ],
  'winter-clodsire': [
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:52.9, eff:1.60, score:100},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:51.4, eff:1.60, score:96},
    {n:'원시가이오가', tag:'원시', t:['물'], f:'폭포오르기', fEn:'Waterfall', c:'근원의파동', cEn:'Origin Pulse', fe:0, ce:1, dps:43.6, eff:1.60, score:85},
    {n:'그림자 뮤츠', tag:'그림자', t:['에스퍼'], f:'염동력', fEn:'Confusion', c:'사이코브레이크', cEn:'Psystrike', fe:0, ce:1, dps:46.4, eff:1.60, score:77},
    {n:'그림자 라티오스', tag:'그림자', t:['드래곤', '에스퍼'], f:'사념의박치기', fEn:'Zen Headbutt', c:'사이코키네시스', cEn:'Psychic', fe:0, ce:0, dps:37.0, eff:1.60, score:62},
    {n:'가이오가', tag:'일반', t:['물'], f:'폭포오르기', fEn:'Waterfall', c:'근원의파동', cEn:'Origin Pulse', fe:0, ce:1, dps:33.4, eff:1.60, score:62}
  ],
  'shadow-palkia': [
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:34.6, eff:1.60, score:100},
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:1, dps:32.7, eff:1.60, score:93},
    {n:'메가한카리아스', tag:'메가', t:['드래곤', '땅'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:0, dps:29.8, eff:1.60, score:87},
    {n:'그림자 보만다', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:30.1, eff:1.60, score:75},
    {n:'그림자 망나뇽', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:1, dps:28.6, eff:1.60, score:74},
    {n:'펄기아', tag:'일반', t:['물', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:25.6, eff:1.60, score:70}
  ],
  'mega-latios': [
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:34.8, eff:1.60, score:100},
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:1, dps:32.8, eff:1.60, score:92},
    {n:'메가한카리아스', tag:'메가', t:['드래곤', '땅'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:0, dps:30.0, eff:1.60, score:87},
    {n:'그림자 보만다', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:31.0, eff:1.60, score:77},
    {n:'그림자 망나뇽', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:1, dps:29.6, eff:1.60, score:76},
    {n:'펄기아', tag:'일반', t:['물', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:25.8, eff:1.60, score:70}
  ],
  'mega-latias': [
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:30.5, eff:1.60, score:100},
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:1, dps:28.7, eff:1.60, score:92},
    {n:'메가한카리아스', tag:'메가', t:['드래곤', '땅'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:0, dps:25.8, eff:1.60, score:85},
    {n:'그림자 보만다', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:26.8, eff:1.60, score:76},
    {n:'그림자 망나뇽', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:1, dps:25.4, eff:1.60, score:75},
    {n:'펄기아', tag:'일반', t:['물', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:22.5, eff:1.60, score:70}
  ],
  'raikou': [
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:32.8, eff:1.60, score:100},
    {n:'메가한카리아스', tag:'메가', t:['드래곤', '땅'], f:'머드샷', fEn:'Mud Shot', c:'지진', cEn:'Earthquake', fe:0, ce:0, dps:29.4, eff:1.60, score:88},
    {n:'그란돈', tag:'일반', t:['땅'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:26.2, eff:1.60, score:76},
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'독찌르기', fEn:'Poison Jab', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:24.3, eff:1.00, score:72},
    {n:'그림자 맘모꾸리', tag:'그림자', t:['얼음', '땅'], f:'진흙뿌리기', fEn:'Mud Slap', c:'10만마력', cEn:'High Horsepower', fe:0, ce:0, dps:28.0, eff:1.60, score:71},
    {n:'한카리아스', tag:'일반', t:['드래곤', '땅'], f:'머드샷', fEn:'Mud Shot', c:'지진', cEn:'Earthquake', fe:0, ce:0, dps:23.5, eff:1.60, score:68}
  ],
  'entei': [
    {n:'원시가이오가', tag:'원시', t:['물'], f:'폭포오르기', fEn:'Waterfall', c:'근원의파동', cEn:'Origin Pulse', fe:0, ce:1, dps:38.1, eff:1.60, score:100},
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:37.4, eff:1.60, score:98},
    {n:'그란돈', tag:'일반', t:['땅'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:30.1, eff:1.60, score:75},
    {n:'가이오가', tag:'일반', t:['물'], f:'폭포오르기', fEn:'Waterfall', c:'근원의파동', cEn:'Origin Pulse', fe:0, ce:1, dps:29.2, eff:1.60, score:73},
    {n:'그림자 맘모꾸리', tag:'그림자', t:['얼음', '땅'], f:'진흙뿌리기', fEn:'Mud Slap', c:'10만마력', cEn:'High Horsepower', fe:0, ce:0, dps:31.9, eff:1.60, score:70},
    {n:'돌핀맨', tag:'일반', t:['물'], f:'폭포오르기', fEn:'Waterfall', c:'물의파동', cEn:'Water Pulse', fe:0, ce:0, dps:28.2, eff:1.60, score:69}
  ],
  'suicune': [
    {n:'레지에레키', tag:'일반', t:['전기'], f:'록온', fEn:'Lock On', c:'썬더프리즌', cEn:'Thunder Cage', fe:0, ce:1, dps:29.5, eff:1.60, score:100},
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'10만볼트', cEn:'Thunderbolt', fe:0, ce:0, dps:23.5, eff:1.60, score:96},
    {n:'메가나무킹', tag:'메가', t:['풀', '드래곤'], f:'씨기관총', fEn:'Bullet Seed', c:'하드플랜트', cEn:'Frenzy Plant', fe:0, ce:1, dps:26.3, eff:1.60, score:96},
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'사이코커터', fEn:'Psycho Cut', c:'10만볼트', cEn:'Thunderbolt', fe:0, ce:0, dps:22.9, eff:1.60, score:93},
    {n:'제크로무', tag:'일반', t:['드래곤', '전기'], f:'차지빔', fEn:'Charge Beam', c:'크로스썬더', cEn:'Fusion Bolt', fe:0, ce:1, dps:22.2, eff:1.60, score:87},
    {n:'종이신도', tag:'일반', t:['풀', '강철'], f:'잎날가르기', fEn:'Razor Leaf', c:'리프블레이드', cEn:'Leaf Blade', fe:0, ce:0, dps:24.4, eff:1.60, score:84}
  ],
  'mega-mawile': [
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:45.9, eff:1.60, score:100},
    {n:'메가리자몽 Y', tag:'메가', t:['불꽃', '비행'], f:'회오리불꽃', fEn:'Fire Spin', c:'블라스트번', cEn:'Blast Burn', fe:0, ce:1, dps:45.8, eff:1.60, score:90},
    {n:'그림자 칠색조', tag:'그림자', t:['불꽃', '비행'], f:'불태우기', fEn:'Incinerate', c:'성스러운불꽃', cEn:'Sacred Fire', fe:0, ce:1, dps:41.2, eff:1.60, score:83},
    {n:'레시라무', tag:'일반', t:['드래곤', '불꽃'], f:'불꽃엄니', fEn:'Fire Fang', c:'크로스플레임', cEn:'Fusion Flare', fe:0, ce:1, dps:40.2, eff:1.60, score:81},
    {n:'메가리자몽 X', tag:'메가', t:['불꽃', '드래곤'], f:'회오리불꽃', fEn:'Fire Spin', c:'블라스트번', cEn:'Blast Burn', fe:0, ce:1, dps:39.4, eff:1.60, score:78},
    {n:'그림자 파이어', tag:'그림자', t:['불꽃', '비행'], f:'회오리불꽃', fEn:'Fire Spin', c:'오버히트', cEn:'Overheat', fe:0, ce:0, dps:40.8, eff:1.60, score:75}
  ],
  'reshiram': [
    {n:'무한다이노', tag:'일반', t:['독', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'다이맥스포', cEn:'Dynamax Cannon', fe:0, ce:1, dps:34.9, eff:1.60, score:100},
    {n:'메가레쿠쟈', tag:'메가', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'와이드브레이커', cEn:'Breaking Swipe', fe:0, ce:1, dps:33.8, eff:1.60, score:95},
    {n:'원시그란돈', tag:'원시', t:['땅', '불꽃'], f:'머드샷', fEn:'Mud Shot', c:'단애의칼', cEn:'Precipice Blades', fe:0, ce:1, dps:31.2, eff:1.60, score:92},
    {n:'그림자 보만다', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:31.1, eff:1.60, score:77},
    {n:'그림자 망나뇽', tag:'그림자', t:['드래곤', '비행'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:1, dps:29.6, eff:1.60, score:76},
    {n:'펄기아', tag:'일반', t:['물', '드래곤'], f:'드래곤테일', fEn:'Dragon Tail', c:'용성군', cEn:'Draco Meteor', fe:0, ce:0, dps:25.8, eff:1.60, score:70}
  ],
  'mega-steelix': [
    {n:'메가뮤츠 X', tag:'메가', t:['에스퍼', '격투'], f:'카운터', fEn:'Counter', c:'기합구슬', cEn:'Focus Blast', fe:1, ce:0, dps:27.5, eff:1.60, score:100},
    {n:'원시가이오가', tag:'원시', t:['물'], f:'폭포오르기', fEn:'Waterfall', c:'근원의파동', cEn:'Origin Pulse', fe:0, ce:1, dps:24.5, eff:1.60, score:93},
    {n:'그림자 칠색조', tag:'그림자', t:['불꽃', '비행'], f:'불태우기', fEn:'Incinerate', c:'성스러운불꽃', cEn:'Sacred Fire', fe:0, ce:1, dps:21.5, eff:1.60, score:75},
    {n:'레시라무', tag:'일반', t:['드래곤', '불꽃'], f:'불꽃엄니', fEn:'Fire Fang', c:'크로스플레임', cEn:'Fusion Flare', fe:0, ce:1, dps:20.9, eff:1.60, score:74},
    {n:'메가뮤츠 Y', tag:'메가', t:['에스퍼'], f:'사이코커터', fEn:'Psycho Cut', c:'기합구슬', cEn:'Focus Blast', fe:0, ce:0, dps:19.6, eff:1.60, score:72},
    {n:'그림자 파이어', tag:'그림자', t:['불꽃', '비행'], f:'회오리불꽃', fEn:'Fire Spin', c:'오버히트', cEn:'Overheat', fe:0, ce:0, dps:21.2, eff:1.60, score:68}
  ]
};
