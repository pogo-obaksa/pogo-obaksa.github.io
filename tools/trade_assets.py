"""교환 목록 이미지 생성기 — 코스튬·폼 목록의 공통 재료.

data/trade-costumes.js · data/trade-forms.js 를 만드는 build_trade_costumes.py /
build_trade_forms.py 가 함께 쓴다.

원본은 포켓몬고 인게임 아이콘(PokeMiners/pogo_assets)이다. 이 저장소에는 같은
아이콘이 두 폴더에 나뉘어 있고, 최근(2025~2026) 의상은 256×256 폴더에만 있다
(예: 고글 쓴 파이리 = pm4.fGOGGLES_2026.icon.png). 그래서 두 폴더를 합쳐서 본다.

  · images/Pokemon/Addressable Assets/            … 기본 판 (오래된 것 다수)
  · images/Pokemon - 256x256/Addressable Assets/  … 256 판 (최신 것 포함)

아이콘 이름 규칙
  pm{도감}.{폼·의상 꼬리표}.icon.png   기본
  pm{도감}.{꼬리표}.s.icon.png         이로치
  pm{도감}.{꼬리표}.g2.icon.png        암컷(성별 차이)
  pm{도감}.icon.png                    기본 종

여기서는 꼬리표(예: cHALLOWEEN_2017 · fGOGGLES_2026 · fALOLA) 하나하나에
한글 이름을 붙여 두고, 그 표를 그대로 데이터 파일로 굽는다.

사용:
    python3 tools/build_trade_costumes.py --refresh   (아이콘 목록을 새로 받고 생성)
    python3 tools/build_trade_costumes.py             (캐시로 생성)
    python3 tools/build_trade_costumes.py --check     (지금 파일이 규칙에 맞는지 검사)
"""

import json
import os
import re
import sys
import time
import urllib.request

TREE_URL = ('https://api.github.com/repos/PokeMiners/pogo_assets/git/trees/master'
            '?recursive=1')
CACHE = os.path.join('tools', 'cache', 'pogo_assets_icons.json')

ICON_RAW = ('https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/'
            'Images/Pokemon/Addressable%20Assets/')
ICON2_RAW = ('https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/'
             'Images/Pokemon%20-%20256x256/Addressable%20Assets/')

# ── 코스튬(옷) 꼬리표 → 화면에 보일 의상 이름 ─────────────────────────────
# 이벤트 이름 + 연도 + 소품 순서로 적는다. 검색은 이 이름과 부모 이름으로 걸린다.
COSTUME = {
    # 피카츄 가족 · 주년
    'cANNIVERSARY': '주년 기념',
    'cONE_YEAR_ANNIVERSARY': '1주년',
    'cANNIVERSARY_2022_NOEVOLVE': '주년 기념 2022',
    'cANNIVERSARY_2024': '주년 기념 2024',
    'fANNIVERSARY_2026': '주년 기념 2026',
    'fANNIVERSARY_2026_MALAYSIA_01': '주년 기념 2026 · 말레이시아',
    'fANNIVERSARY_2026_PHILIPPINE_01': '주년 기념 2026 · 필리핀',
    'fANNIVERSARY_2026_SINGAPORE_01': '주년 기념 2026 · 싱가포르',
    'fANNIVERSARY_2026_TAIWAN_01': '주년 기념 2026 · 대만',
    'fANNIVERSARY_2026_THAILAND_01': '주년 기념 2026 · 태국',
    # 할로윈
    'cCOSTUME_1': '코스튬 1',
    'cCOSTUME_2': '코스튬 2',
    'cHALLOWEEN_2017': '할로윈 2017',
    'cFALL_2018': '할로윈 2018',
    'cFALL_2019': '할로윈 2019',
    'fFALL_2019': '할로윈 2019',
    'cFALL_2020_NOEVOLVE': '할로윈 2020',
    'fCOSTUME_2020': '할로윈 2020',
    'cHALLOWEEN_2021_NOEVOLVE': '할로윈 2021',
    'cFALL_2022': '할로윈 2022',
    'cFALL_2022_NOEVOLVE': '할로윈 2022',
    'fAVERAGE.cFALL_2022': '할로윈 2022 · 보통',
    'fSMALL.cFALL_2022': '할로윈 2022 · 작은',
    'fLARGE.cFALL_2022': '할로윈 2022 · 큰',
    'fSUPER.cFALL_2022': '할로윈 2022 · 특대',
    'cFALL_2023': '할로윈 2023',
    'cFALL_2023_NOEVOLVE': '할로윈 2023',
    'cFALL_2024': '할로윈 2024',
    'cHALLOWEEN_2025': '할로윈 2025',
    'fHALLOWEEN_2026': '할로윈 2026',
    'fHALLOWEEN_2026_01': '할로윈 2026',
    'fA_HALLOWEEN_2026_01': '할로윈 2026 · 진품',
    'fP_HALLOWEEN_2026_01': '할로윈 2026 · 위작',
    # 겨울 · 홀리데이 · 새해
    'cHOLIDAY_2016': '홀리데이 2016',
    'cWINTER_2018': '겨울 2018',
    'cNOVEMBER_2018': '11월 2018',
    'cFEB_2019': '2월 2019',
    'cMAY_2019_NOEVOLVE': '5월 2019',
    'cJAN_2020_NOEVOLVE': '새해 2020',
    'f2020': '새해 2020',
    'fADVENTURE_HAT_2020': '어드벤처 모자 2020',
    'cROYAL_NOEVOLVE': '로열 2020',
    'cAPRIL_2020_NOEVOLVE': '부활절 2020',
    'cSPRING_2020_NOEVOLVE': '봄 2020 · 꽃관',
    'cSAFARI_2020_NOEVOLVE': '사파리 2020',
    'cKANTO_2020_NOEVOLVE': '관동 2020',
    'cJOHTO_2020_NOEVOLVE': '성도 2020',
    'cHOENN_2020_NOEVOLVE': '호연 2020',
    'cSINNOH_2020_NOEVOLVE': '신오 2020',
    'cHOLIDAY_2021_NOEVOLVE': '홀리데이 2021',
    'f2021': '새해 2021',
    'cJAN_2022_NOEVOLVE': '새해 2022',
    'f2022': '새해 2022',
    'cHOLIDAY_2022': '홀리데이 2022',
    'cJAN_2023_NOEVOLVE': '새해 2023',
    'cSPRING_2023': '봄 2023 · 꽃관',
    'cSPRING_2023_INSTINCT': '봄 2023 · 인스팅트',
    'cSPRING_2023_MYSTIC': '봄 2023 · 미스틱',
    'cSPRING_2023_VALOR': '봄 2023 · 발러',
    'cMAY_2023': '5월 2023 · 꽃관',
    'cHOLIDAY_2023': '홀리데이 2023',
    'cJAN_2024': '새해 2024',
    'cSPRING_2024': '봄 2024',
    'cSUMMER_2024': '여름 2024',
    'cWINTER_2024': '겨울 2024',
    'fWINTER_2025': '겨울 2025',
    'fSPRING_2026': '봄 2026',
    'fSPRING_2026_A': '봄 2026 · A',
    'fSPRING_2026_B': '봄 2026 · B',
    # 여름 · 수영 · 선글라스
    # 2021·2023 복각도 같은 모델이라 연도를 붙이면 2018년산으로 오해된다 — 연도 없이
    'cSUMMER_2018': '선글라스',
    'fWINTER_2020': '겨울 2020',
    'fSWIM_2025': '수영 2025',
    # GO Fest · GO Tour · WCS
    'cGOFEST_2021_NOEVOLVE': '고페스트 2021',
    'cGOFEST_2022_NOEVOLVE': '고페스트 2022',
    'fGOFEST_2022': '고페스트 2022',
    'fGOFEST_2024_SSCARF': '고페스트 2024 · 스카프',
    'fGOFEST_2024_MSCARF': '고페스트 2024 · 스카프',
    'fGOFEST_2024_STIARA': '고페스트 2024 · 티아라(주황)',
    'fGOFEST_2024_MTIARA': '고페스트 2024 · 티아라(파랑)',
    'fGOFEST_2025_GOGGLES_RED': '고페스트 2025 · 고글(빨강)',
    'fGOFEST_2025_GOGGLES_BLUE': '고페스트 2025 · 고글(파랑)',
    'fGOFEST_2025_GOGGLES_YELLOW': '고페스트 2025 · 고글(노랑)',
    'fGOFEST_2025_MONOCLE_RED': '고페스트 2025 · 외알 안경(빨강)',
    'fGOFEST_2025_MONOCLE_BLUE': '고페스트 2025 · 외알 안경(파랑)',
    'fGOFEST_2025_MONOCLE_YELLOW': '고페스트 2025 · 외알 안경(노랑)',
    'fGOFEST_2025_TRAIN_CONDUCTOR': '고페스트 2025 · 차장',
    'fGOFEST_2026': '고페스트 2026',
    'fGOFEST_2026_CAP_RED': '고페스트 2026 · 모자(빨강)',
    'fGOFEST_2026_CAP_BLUE': '고페스트 2026 · 모자(파랑)',
    'fGOFEST_2026_CAP_YELLOW': '고페스트 2026 · 모자(노랑)',
    'cGOTOUR_2023_HAT': 'GO투어 2023 · 모자',
    'cGOTOUR_2023_HAT_NOEVOLVE': 'GO투어 2023 · 모자',
    'cGOTOUR_2023_BANDANA': 'GO투어 2023 · 반다나',
    'cGOTOUR_2023_BANDANA_NOEVOLVE': 'GO투어 2023 · 반다나',
    'fGOTOUR_2024_A': 'GO투어 2024 · 모자 A',
    'fGOTOUR_2024_A_02': 'GO투어 2024 · 모자 A(2)',
    'fGOTOUR_2024_B': 'GO투어 2024 · 모자 B',
    'fGOTOUR_2024_B_02': 'GO투어 2024 · 모자 B(2)',
    'fGOTOUR_2025_A': 'GO투어 2025 · 모자 A',
    'fGOTOUR_2025_A_02': 'GO투어 2025 · 모자 A(2)',
    'fGOTOUR_2025_B': 'GO투어 2025 · 모자 B',
    'fGOTOUR_2025_B_02': 'GO투어 2025 · 모자 B(2)',
    'fGOTOUR_2026_A': 'GO투어 2026 · 모자 A',
    'fGOTOUR_2026_A_02': 'GO투어 2026 · 모자 A(2)',
    'fGOTOUR_2026_B': 'GO투어 2026 · 모자 B',
    'fGOTOUR_2026_B_02': 'GO투어 2026 · 모자 B(2)',
    'fGOTOUR_2026_C': 'GO투어 2026 · 모자 C',
    'fGOTOUR_2026_C_02': 'GO투어 2026 · 모자 C(2)',
    'fWCS_2022': 'WCS 2022',
    'fWCS_2023': 'WCS 2023',
    'fWCS_2024': 'WCS 2024',
    'fWCS_2025': 'WCS 2025',
    'fWCS_2026': 'WCS 2026',
    'fWILDAREA_2024': '와일드에리어 2024',
    'fWILDAREA_2025': '와일드에리어 2025',
    'fWILDAREA_2026_01': '와일드에리어 2026',
    # 모자 · 소품
    'cNIGHTCAP': '잠모자',
    'fDOCTOR': '의사',
    'fPOP_STAR': '팝스타',
    'fROCK_STAR': '록스타',
    'fVS_2019': 'VS 2019',
    'fFLYING_01': '비행 2020 · 풍선',
    'fFLYING_02': '비행 2020 · 풍선 2',
    'fFLYING_03': '비행 2020 · 풍선 3',
    'fFLYING_04': '비행 2020 · 풍선 4',
    'fFLYING_5TH_ANNIV': '비행 5주년 · 풍선',
    'fFLYING_OKINAWA': '비행 오키나와 · 풍선',
    'fTSHIRT_01': '티셔츠 01',
    'fTSHIRT_02': '티셔츠 02',
    'fTSHIRT_03': '티셔츠 03',
    'fSUMMER_2023': '여름 2023',
    'fSUMMER_2023_A': '여름 2023 · A',
    'fSUMMER_2023_B': '여름 2023 · B',
    'fSUMMER_2023_C': '여름 2023 · C',
    'fSUMMER_2023_D': '여름 2023 · D',
    'fSUMMER_2023_E': '여름 2023 · E',
    'fCOPY_2019': '복제 2019',
    'cFASHION_2021_NOEVOLVE': '패션위크 2021',
    'cFASHION_2025': '패션위크 2025',
    'cGEMS_1_2021_NOEVOLVE': '보석 2021 · 1',
    'cGEMS_2_2021_NOEVOLVE': '보석 2021 · 2',
    'cTCG_2022_NOEVOLVE': 'TCG 2022',
    'fDIWALI_2024': '디왈리 2024',
    'fGLASS_HELMET_2026': '유리 헬멧 2026',
    'fVISOR_2026': '선바이저 2026',
    'fFOSSIL_2026': '화석 2026',
    'fHORIZONS': '호라이즌스',
    'cHORIZONS_2025_NOEVOLVE': '호라이즌스 2025',
    'fJEJU': '제주',
    'fKARIYUSHI': '가리유시',
    'fKURTA': '쿠르타',
    'fK_2026_A_01': '한국 2026',
    'cINDONESIA_2025_NOEVOLVE': '인도네시아 2025',
    'fPXP_2026': 'PokémonXP 2026',
    'fGOGGLES_2026': '고글 2026',
    'fGALARIAN.cGOFEST_2021_NOEVOLVE': '가라르 · 고페스트 2021',
}

# ── 폼 꼬리표 → (종류, 화면에 보일 폼 이름) ────────────────────────────────
# 종류는 카드 배지 색을 고르는 데만 쓴다: alola galar hisui paldea gmax mega special
FORM = {
    # 지역 폼
    'fALOLA': ('alola', '알로라'),
    'fGALARIAN': ('galar', '가라르'),
    'fHISUIAN': ('hisui', '히스이'),
    'fPALDEA': ('paldea', '팔데아'),
    'fPALDEA_COMBAT': ('paldea', '팔데아 컴뱃'),
    'fPALDEA_BLAZE': ('paldea', '팔데아 블레이즈'),
    'fPALDEA_AQUA': ('paldea', '팔데아 아쿠아'),
    # 진화 · 합체
    'fMEGA': ('mega', '메가'),
    'fMEGA_X': ('mega', '메가 X'),
    'fMEGA_Y': ('mega', '메가 Y'),
    'fPRIMAL': ('mega', '원시회귀'),
    'fGIGANTAMAX': ('gmax', '거다이맥스'),
    'fETERNAMAX': ('gmax', '무한다이맥스'),
    'fORIGIN': ('special', '오리진폼'),
    'fBLACK': ('special', '블랙'),
    'fWHITE_KYUREM': ('special', '화이트'),
    'fDAWN_WINGS': ('special', '새벽의 날개'),
    'fDUSK_MANE': ('special', '황혼의 갈기'),
    'fCROWNED_SWORD': ('special', '검왕'),
    'fCROWNED_SHIELD': ('special', '방패왕'),
    'fHERO': ('special', '역전의 용사'),
    # 모습 · 모드
    'fA': ('special', '아머드'),
    'fALTERED': ('special', '어나더폼'),
    'fINCARNATE': ('special', '화신폼'),
    'fTHERIAN': ('special', '영물폼'),
    'fARIA': ('special', '보이스폼'),
    'fPIROUETTE': ('special', '스텝폼'),
    'fORDINARY': ('special', '평상시'),
    'fRESOLUTE': ('special', '각오의 모습'),
    'fBLADE': ('special', '블레이드폼'),
    'fSHIELD': ('special', '실드폼'),
    'fCONFINED': ('special', '굴레'),
    'fUNBOUND': ('special', '해방'),
    'fBUSTED': ('special', '들킨 모습'),
    'fDISGUISED': ('special', '둔갑한 모습'),
    'fGULPING': ('special', '그대로 먹기'),
    'fGORGING': ('special', '통째로 먹기'),
    'fFULL_BELLY': ('special', '배부른 모양'),
    'fHANGRY': ('special', '배고픈 모양'),
    'fSCHOOL': ('special', '군집'),
    'fSOLO': ('special', '단독'),
    'fGALARIAN_STANDARD': ('special', '가라르 노말모드'),
    'fGALARIAN_ZEN': ('special', '가라르 달마모드'),
    'fZEN': ('special', '달마모드'),
    'fCOMPLETE': ('special', '퍼펙트폼'),
    'fCOMPLETE_FIFTY_PERCENT': ('special', '퍼펙트 50%'),
    'fCOMPLETE_TEN_PERCENT': ('special', '퍼펙트 10%'),
    'fFIFTY_PERCENT': ('special', '50% 폼'),
    'fTEN_PERCENT': ('special', '10% 폼'),
    'fSINGLE_STRIKE': ('special', '일격의 태세'),
    'fRAPID_STRIKE': ('special', '연격의 태세'),
    'fAMPED': ('special', '하이한 모습'),
    'fLOW_KEY': ('special', '로우한 모습'),
    'fFAMILY_OF_THREE': ('special', '세 식구'),
    'fFAMILY_OF_FOUR': ('special', '네 식구'),
    'fARTISAN': ('special', '진짜배기'),
    'fCOUNTERFEIT': ('special', '가짜배기'),
    'fMASTERPIECE': ('special', '걸작'),
    'fUNREMARKABLE': ('special', '평범'),
    'fANTIQUE': ('special', '진품'),
    'fPHONY': ('special', '위작'),
    'fCURLY': ('special', '젖힌 모습'),
    'fDROOPY': ('special', '늘어진 모습'),
    'fSTRETCHY': ('special', '뻗은 모습'),
    'fTWO': ('special', '두 마디'),
    'fTHREE': ('special', '세 마디'),
    'fMIDDAY': ('special', '한낮'),
    'fMIDNIGHT': ('special', '한밤중'),
    'fDUSK': ('special', '황혼'),
    'fDANDY': ('special', '댄디 커트'),
    'fDEBUTANTE': ('special', '레이디 커트'),
    'fDIAMOND': ('special', '다이아 커트'),
    'fHEART': ('special', '하트 커트'),
    'fKABUKI': ('special', '가부키 커트'),
    'fLA_REINE': ('special', '퀸 커트'),
    'fMATRON': ('special', '마담 커트'),
    'fNATURAL': ('special', '내추럴'),
    'fPHARAOH': ('special', '킹 커트'),
    'fSTAR': ('special', '스타 커트'),
    'fBAILE': ('special', '이글이글'),
    'fPAU': ('special', '훌라훌라'),
    'fPOMPOM': ('special', '파칙파칙'),
    'fSENSU': ('special', '하늘하늘'),
    'fFEMALE': ('special', '암컷'),
    'fMALE': ('special', '수컷'),
    # 로톰 · 캐스트폼 · 체리버 · 데오키시스 · 도롱충이 · 암컷/수컷
    'fFAN': ('special', '스핀'),
    'fFROST': ('special', '프로스트'),
    'fHEAT': ('special', '히트'),
    'fMOW': ('special', '커트'),
    'fWASH': ('special', '워시'),
    'fSUNNY_WEATHER': ('special', '태양의 모습'),
    'fRAINY': ('special', '빗방울 모습'),
    'fSNOWY': ('special', '설운 모습'),
    'fSUNNY_CHERRIM': ('special', '맑은 모습'),
    'fOVERCAST': ('special', '흐린 모습'),
    'fATTACK': ('special', '어택폼'),
    'fDEFENSE': ('special', '디펜스폼'),
    'fSPEED': ('special', '스피드폼'),
    'fNORMAL_DEOXYS': ('special', '노말폼'),
    'fBURMY_PLANT': ('special', '초목도롱'),
    'fBURMY_SANDY': ('special', '모래땅도롱'),
    'fBURMY_TRASH': ('special', '슈레도롱'),
    'fWORMADAM_PLANT': ('special', '초목도롱'),
    'fWORMADAM_SANDY': ('special', '모래땅도롱'),
    'fWORMADAM_TRASH': ('special', '슈레도롱'),
    'fWEST_SEA': ('special', '서쪽바다'),
    'fEAST_SEA': ('special', '동쪽바다'),
    'fSPRING_DEERLING': ('special', '봄'),
    'fSUMMER_DEERLING': ('special', '여름'),
    'fAUTUMN': ('special', '가을'),
    'fWINTER_DEERLING': ('special', '겨울'),
    # 아르세우스 타입
    'fBUG': ('special', '벌레'),
    'fDARK': ('special', '악'),
    'fDRAGON': ('special', '드래곤'),
    'fELECTRIC': ('special', '전기'),
    'fFAIRY': ('special', '페어리'),
    'fFIGHTING': ('special', '격투'),
    'fFIRE': ('special', '불꽃'),
    'fFLYING': ('special', '비행'),
    'fGHOST': ('special', '고스트'),
    'fGRASS': ('special', '풀'),
    'fGROUND': ('special', '땅'),
    'fICE': ('special', '얼음'),
    'fPOISON': ('special', '독'),
    'fPSYCHIC': ('special', '에스퍼'),
    'fROCK': ('special', '바위'),
    'fSTEEL': ('special', '강철'),
    'fWATER': ('special', '물'),
    # 부레 · 형태
    'fLAND': ('special', '랜드폼'),
    'fSKY': ('special', '스카이폼'),
    'fNEUTRAL': ('special', '릴랙스모드'),
    'fRED_STRIPED': ('special', '붉은 줄무늬'),
    'fBLUE_STRIPED': ('special', '푸른 줄무늬'),
    'fWHITE_STRIPED': ('special', '흰 줄무늬'),
    'fWHITE': ('special', '하양'),
    # 제노섹트 카세트
    'fBURN': ('special', '블레이즈카세트'),
    'fCHILL': ('special', '프리즈카세트'),
    'fDOUSE': ('special', '아쿠아카세트'),
    'fSHOCK': ('special', '일렉카세트'),
    'fNORMAL_GENESECT': ('special', '노말카세트'),
    # 미니어 · 꼬시레 · 스왈로 · 미니어 메테오
    'fMETEOR': ('special', '메테오'),
    'fMETEOR_RED': ('special', '메테오 · 빨강'),
    'fMETEOR_ORANGE': ('special', '메테오 · 주황'),
    'fMETEOR_YELLOW': ('special', '메테오 · 노랑'),
    'fMETEOR_GREEN': ('special', '메테오 · 초록'),
    'fMETEOR_BLUE': ('special', '메테오 · 파랑'),
    'fMETEOR_INDIGO': ('special', '메테오 · 남색'),
    'fMETEOR_VIOLET': ('special', '메테오 · 보라'),
    'fRED': ('special', '빨강'),
    'fORANGE': ('special', '주황'),
    'fYELLOW': ('special', '노랑'),
    'fGREEN': ('special', '초록'),
    'fBLUE': ('special', '파랑'),
    'fINDIGO': ('special', '남색'),
    'fVIOLET': ('special', '보라'),
    # 박스 크기
    'fSMALL': ('special', '작은 크기'),
    'fLARGE': ('special', '큰 크기'),
    'fSUPER': ('special', '특대 크기'),
}

# 같은 꼬리표라도 종에 따라 다른 폼 (예: fSUNNY = 캐스트폼 태양 / 체리버 맑음)
FORM_BY_DEX = {
    (351, 'fSUNNY'): 'fSUNNY_WEATHER',
    (421, 'fSUNNY'): 'fSUNNY_CHERRIM',
    (386, 'fNORMAL'): 'fNORMAL_DEOXYS',
    (649, 'fNORMAL'): 'fNORMAL_GENESECT',
    (646, 'fWHITE'): 'fWHITE_KYUREM',
    (585, 'fSPRING'): 'fSPRING_DEERLING',
    (586, 'fSPRING'): 'fSPRING_DEERLING',
    (585, 'fSUMMER'): 'fSUMMER_DEERLING',
    (586, 'fSUMMER'): 'fSUMMER_DEERLING',
    (585, 'fWINTER'): 'fWINTER_DEERLING',
    (586, 'fWINTER'): 'fWINTER_DEERLING',
}

# 폼 표에 넣지 않는 꼬리표 — 아이콘이 기본 종과 똑같거나(중복), 무엇인지 확인이 안 된 것
FORM_SKIP = {
    'f', 'fS',               # fS = 그림자/APEX 추정, 아이콘이 기본과 같아 뺀다
    'fNORMAL',               # 646 기본과 같은 그림 (386·649 는 FORM_BY_DEX 로 따로)
    'fSTANDARD',             # 555 기본과 같은 그림
    'fAVERAGE',              # 710 기본과 같은 그림
    'fBB_2026',
    'fBREAD_DOUGH_MODE', 'fBREAD_DOUGH_MODE_2',
    'fCOIN_A1', 'fCOIN_A2_2026',
}

# 비비용(666) 무늬 — 꼬리표 → 무늬 이름. 폼으로 따로 만든다.
VIVILLON = {
    'fARCHIPELAGO': '군도의 모양', 'fCONTINENTAL': '대륙의 모양',
    'fELEGANT': '기품의 모양', 'fFANCY': '팬시한 모양',
    'fGARDEN': '정원의 모양', 'fHIGH_PLAINS': '황야의 모양',
    'fICY_SNOW': '빙설의 모양', 'fJUNGLE': '정글의 모양',
    'fMARINE': '마린의 모양', 'fMEADOW': '화원의 모양',
    'fMODERN': '모던한 모양', 'fMONSOON': '뇌우의 모양',
    'fOCEAN': '대해의 모양', 'fPOKEBALL': '몬스터볼 모양',
    'fPOLAR': '설국의 모양', 'fRIVER': '하천의 모양',
    'fSANDSTORM': '사막의 모양', 'fSAVANNA': '사바나의 모양',
    'fSUN': '태양의 모양', 'fTUNDRA': '툰드라의 모양',
}

# 언노운(201) 글자 — 꼬리표 → 글자
UNOWN = {
    'fUNOWN_A': 'A', 'fUNOWN_B': 'B', 'fUNOWN_C': 'C', 'fUNOWN_D': 'D',
    'fUNOWN_E': 'E', 'fUNOWN_F': 'F', 'fUNOWN_G': 'G', 'fUNOWN_H': 'H',
    'fUNOWN_I': 'I', 'fUNOWN_J': 'J', 'fUNOWN_K': 'K', 'fUNOWN_L': 'L',
    'fUNOWN_M': 'M', 'fUNOWN_N': 'N', 'fUNOWN_O': 'O', 'fUNOWN_P': 'P',
    'fUNOWN_Q': 'Q', 'fUNOWN_R': 'R', 'fUNOWN_S': 'S', 'fUNOWN_T': 'T',
    'fUNOWN_U': 'U', 'fUNOWN_V': 'V', 'fUNOWN_W': 'W', 'fUNOWN_X': 'X',
    'fUNOWN_Y': 'Y', 'fUNOWN_Z': 'Z',
    'fUNOWN_EXCLAMATION_POINT': '!', 'fUNOWN_QUESTION_MARK': '?',
}

# 팽도리(327) 무늬 — f00~f08 → 1~9
SPINDA = {'f00': '1', 'f01': '2', 'f02': '3', 'f03': '4', 'f04': '5',
          'f05': '6', 'f06': '7', 'f07': '8', 'f08': '9'}

# 코스튬으로 보지 않는 꼬리표 (그림이 기본 종과 똑같아 빼는 것들)
COSTUME_SKIP = {
    'cMay_2023',   # cMAY_2023 과 같은 것(대소문자만 다름)
    'cPI', 'cPI_NOEVOLVE',
}

# 같은 꼬리표라도 특정 종에서는 기본 그림과 같아 빼는 것
COSTUME_SKIP_BY_DEX = {
    (25, 'cGOFEST_2022_NOEVOLVE'),   # 피카츄는 이 해 의상이 기본과 같은 그림
}


def norm_suffix(raw):
    """아이콘 파일 이름의 꼬리표에서 성별(g2)·이로치(s) 표시를 떼어 낸다."""
    parts = [p for p in raw.split('.') if p not in ('s', 'g2')]
    return '.'.join(parts)


def fetch_inventory(force=False):
    """PokeMiners/pogo_assets 의 아이콘 목록을 받아 (도감번호 → 꼬리표 집합) 로 돌려준다.

    두 폴더(기본 판·256 판)를 합치고, 암컷(g2) 아이콘이 있는 조합도 함께 적는다.
    """
    if not force and os.path.exists(CACHE):
        with open(CACHE, encoding='utf-8') as fh:
            data = json.load(fh)
        return ({int(k): set(v) for k, v in data['icons'].items()},
                set(data.get('female', [])))

    req = urllib.request.Request(TREE_URL, headers={'User-Agent': 'pogo-obaksa-build/1.0'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=90) as res:
                tree = json.load(res)
            break
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2 * (attempt + 1))

    icons = {}
    female = set()
    for item in tree.get('tree', []):
        path = item.get('path') or ''
        if item.get('type') != 'blob' or '/Addressable Assets/' not in path:
            continue
        if not path.endswith('.icon.png'):
            continue
        name = path.rsplit('/', 1)[-1]
        m = re.match(r'pm(\d+)\.(.+)\.icon\.png$', name)
        if not m:
            continue
        dex = int(m.group(1))
        raw = m.group(2).split('.')
        suf = norm_suffix(m.group(2))
        icons.setdefault(dex, set()).add(suf)
        if 'g2' in raw:
            female.add('%d|%s' % (dex, suf))

    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    with open(CACHE, 'w', encoding='utf-8') as fh:
        json.dump({'icons': {str(k): sorted(v) for k, v in icons.items()},
                   'female': sorted(female)}, fh, ensure_ascii=False)
    return icons, female


def load_dex():
    """data/pokedex.js 의 HUB_POKEDEX — {도감번호: {'n': 한글명, 'e': 영문명}}"""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from jsdata import read_literal
    with open('data/pokedex.js', encoding='utf-8') as fh:
        src = fh.read()
    dex = read_literal(src, 'HUB_POKEDEX')
    if not dex:
        raise SystemExit('data/pokedex.js 에서 HUB_POKEDEX 를 찾지 못했습니다')
    return {p['id']: p for p in dex}


def is_costume(dex, suffix):
    """이 꼬리표가 '옷(의상)'인지."""
    if not suffix:
        return False
    if suffix in COSTUME:
        return True
    if suffix in COSTUME_SKIP:
        return False
    return suffix.startswith('c')


def costume_label(dex, suffix):
    return COSTUME.get(suffix)


def form_of(dex, suffix):
    """(종류, 폼 이름) 또는 None — 폼으로 넣지 않는 꼬리표면 None."""
    if not suffix:
        return None
    if is_costume(dex, suffix):
        return None
    key = FORM_BY_DEX.get((dex, suffix), suffix)
    if key in FORM_SKIP:
        return None
    if key in FORM:
        return FORM[key]
    if key in VIVILLON:
        return ('special', VIVILLON[key])
    if key in UNOWN:
        return ('special', UNOWN[key])
    if key in SPINDA:
        return ('special', '무늬 ' + SPINDA[key])
    return None


def form_alias(dex, suffix):
    """검색에만 쓰는 다른 이름 — 화면에는 안 보이지만 적어도 찾아진다."""
    key = FORM_BY_DEX.get((dex, suffix), suffix)
    if key in UNOWN:
        return '언노운 ' + UNOWN[key]
    return ''


def unknown_suffixes(icons):
    """표에 없어서 어디에도 못 넣은 꼬리표 (점검용)."""
    out = set()
    for dex, sufs in icons.items():
        for s in sufs:
            if not s:
                continue
            if is_costume(dex, s) or form_of(dex, s):
                continue
            out.add(s)
    return sorted(out)


def icon_name(dex, suffix, shiny=False, female=False):
    """아이콘 파일 이름 — pm{도감}.{꼬리표}.{g2.}{s.}icon.png"""
    mid = (suffix + '.') if suffix else ''
    return 'pm%d.%s%s%sicon.png' % (dex, mid, 'g2.' if female else '', 's.' if shiny else '')


# ── 그림이 기본 종과 똑같은 꼬리표 걸러 내기 ──────────────────────────────
# 게임 에셋에는 이름만 다르고 그림이 기본 종과 완전히 같은 꼬리표가 섞여 있다
# (예: cONE_YEAR_ANNIVERSARY 가 붙은 뮤츠·루기아는 그냥 기본 그림).
# 이름만 보고 넣으면 '뮤츠 (1주년)'처럼 없는 의상이 생기므로, 아이콘을 16×16
# 회색조로 줄여 지문을 만들고 기본 종과 비교해 같은 것은 뺀다.
HASH_CACHE = os.path.join('tools', 'cache', 'icon-hashes.json')
_hashes = None


def _load_hashes():
    global _hashes
    if _hashes is None:
        try:
            with open(HASH_CACHE, encoding='utf-8') as fh:
                _hashes = json.load(fh)
        except Exception:
            _hashes = {}
    return _hashes


def _save_hashes():
    os.makedirs(os.path.dirname(HASH_CACHE), exist_ok=True)
    with open(HASH_CACHE, 'w', encoding='utf-8') as fh:
        json.dump(_hashes, fh)


def icon_sig(dex, suffix):
    """16×16 회색조 지문(리스트) — 없거나 못 받으면 None."""
    cache = _load_hashes()
    key = '%d|%s' % (dex, suffix)
    if key in cache:
        return cache[key]
    try:
        import io
        from PIL import Image
    except Exception:
        return None
    name = icon_name(dex, suffix)
    data = None
    for host in (ICON_RAW, ICON2_RAW):
        for attempt in range(2):
            try:
                req = urllib.request.Request(host + name,
                                             headers={'User-Agent': 'pogo-obaksa-build/1.0'})
                with urllib.request.urlopen(req, timeout=30) as res:
                    data = res.read()
                break
            except Exception:
                data = None
                time.sleep(0.3)
        if data:
            break
    if not data:
        return None
    im = Image.open(io.BytesIO(data)).convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    small = bg.convert('L').resize((16, 16), Image.BILINEAR)
    sig = [int(v) for v in small.tobytes()]
    cache[key] = sig
    _save_hashes()
    return sig


def same_art(dex, a, b, tol=0.0):
    """두 꼬리표의 그림이 사실상 같은지 (평균 차이 tol 이하).

    기본값 0 = 픽셀까지 같은 복사본만 잡는다. 16×16 지문은 작아서 1~2 정도의
    차이는 진짜 의상에서도 나온다(모자·선글라스가 작은 경우).
    """
    sa, sb = icon_sig(dex, a), icon_sig(dex, b)
    if not sa or not sb or len(sa) != len(sb):
        return False
    diff = sum(abs(x - y) for x, y in zip(sa, sb)) / float(len(sa))
    return diff <= tol
