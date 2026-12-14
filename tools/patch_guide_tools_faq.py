#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""공략 13~17편(박스·버디·루트·친구·알)에 인터랙티브 도구 · FAQ · FAQPage 스키마를 넣는다.

이 다섯 편의 HTML은 tools/build_guide_static.py(+build_guide_static_18_21.py)가 만든다.
그 스크립트를 다시 돌리면 페이지가 통째로 새로 쓰이므로, 이 파일을 **생성 뒤에** 실행하면
도구·FAQ 블록이 원래대로 돌아온다. (블록은 sentinel 주석으로 감싸 두어 몇 번을 돌려도
중복되지 않고 한 번만 들어간다.)

넣는 것 (페이지마다)
- 본문 맨 앞: 인터랙티브 도구 섹션 1개 + 목차 항목
- 본문 맨 뒤: FAQ 섹션(접기) + 목차 항목
- head 의 JSON-LD @graph 에 FAQPage 노드
- 최종 확인·기준일·dateModified 를 UPDATED 로, styles.css 버전 쿼리도 함께 올린다

실행: python3 tools/patch_guide_tools_faq.py
"""
import html as _html
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BASE = 'https://pogo-obaksa.github.io'
UPDATED = '2026-12-15'
CSS_VER = '20261215b'

TOOL_START = '<!-- guide-tool:start -->'
TOOL_END = '<!-- guide-tool:end -->'
FAQ_START = '<!-- guide-faq:start -->'
FAQ_END = '<!-- guide-faq:end -->'


def esc(s):
    return _html.escape(s, quote=False)


def plain(s):
    """JSON-LD 답변용 — 태그를 지우고 공백을 정리한다."""
    s = re.sub(r'<br\s*/?>', ' ', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = s.replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>').replace('&nbsp;', ' ')
    return re.sub(r'\s+', ' ', s).strip()


# ─────────────────────────────────────────────────────────────
# 공용 JS — 복사 도우미
# ─────────────────────────────────────────────────────────────
COPY_JS = r"""
  function gcalcCopy(text){
    if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(text);}
    return new Promise(function(res,rej){
      try{
        var ta=document.createElement('textarea');
        ta.value=text;ta.setAttribute('readonly','');
        ta.style.position='fixed';ta.style.top='-1000px';ta.style.opacity='0';
        document.body.appendChild(ta);ta.select();
        var ok=document.execCommand('copy');
        document.body.removeChild(ta);
        if(ok){res();}else{rej(new Error('copy'));}
      }catch(e){rej(e);}
    });
  }
  function gcalcLog(name){
    try{if(window.gtag){window.gtag('event','guide_tool_use',{tool:name});}}catch(e){}
  }
"""

# ═════════════════════════════════════════════════════════════
# 13편 · 박스 정리 — 검색식 조합 빌더
# ═════════════════════════════════════════════════════════════
BOX_TERMS = [
    ('일수0', '오늘 잡은 것', '일수0', True),
    ('0*,1*', '낮은 등급', '0*,1*', True),
    ('!색이 다른', '이로치 제외', '!색이 다른', True),
    ('!전설의 포켓몬', '전설 제외', '!전설의 포켓몬', True),
    ('!즐겨찾기', '즐겨찾기 제외', '!즐겨찾기', True),
    ('!반짝반짝', '럭키(반짝반짝) 제외', '!반짝반짝', False),
    ('!#', '태그 안 붙은 것', '!#', False),
]
BOX_PRESETS = [
    ('커뮤니티 데이 다음 날', '일수0&0*,1*&!색이 다른&!즐겨찾기'),
    ('좋은 개체만 확인', '일수0&3*,4*'),
    ('교환 재료', '!교환&!전설의 포켓몬&!환상&일수30-'),
    ('안전하게 보낼 목록', '!색이 다른&!반짝반짝&!전설의 포켓몬&!환상&!즐겨찾기&!4*&!#'),
]


def box_widget():
    checks = []
    for term, label, code, on in BOX_TERMS:
        attr = ' data-term="%s"' % _html.escape(term, quote=True)
        ck = ' checked' if on else ''
        checks.append('<label class="gcalc-check"><input type="checkbox"%s%s><span>%s <code>%s</code></span></label>'
                      % (attr, ck, label, esc(code)))
    chips = []
    for name, expr in BOX_PRESETS:
        chips.append('<button type="button" class="gcalc-chip" data-copy="%s">%s</button>'
                     % (_html.escape(expr, quote=True), esc(name)))
    init = '&amp;'.join(t for t, _l, _c, on in BOX_TERMS if on)
    return (
        '<div class="gcalc" id="gcb">'
        '<p class="gcalc-label">1 · 뺄 조건만 골라 보렴</p>'
        '<div class="gcalc-checks">' + ''.join(checks) + '</div>'
        '<p class="gcalc-label">2 · 만들어진 검색식</p>'
        '<div class="gcalc-out">'
        '<output class="gcalc-result" id="gcbOut" aria-live="polite">' + init + '</output>'
        '<div class="gcalc-btns"><button type="button" class="gcalc-copy" id="gcbCopy">검색식 복사</button></div>'
        '<p class="gcalc-note" id="gcbNote">조건을 고르면 검색식이 바로 바뀐단다. 복사해서 게임 검색창에 붙여 넣으렴.</p>'
        '</div>'
        '<p class="gcalc-label">3 · 자주 쓰는 프리셋 — 누르면 바로 복사된단다</p>'
        '<div class="gcalc-chips">' + ''.join(chips) + '</div>'
        '<p class="gcalc-note">느낌표(<strong>!</strong>)는 바로 뒤 한 단어에만 붙는단다. '
        '그래서 이 도구도 조건마다 <strong>&amp;</strong>로 끊어 붙인단다.</p>'
        '</div>'
        '<script>(function(){' + COPY_JS + r"""
  var root=document.getElementById('gcb');
  if(!root){return;}
  var out=document.getElementById('gcbOut');
  var note=document.getElementById('gcbNote');
  var copyBtn=document.getElementById('gcbCopy');
  var boxes=[].slice.call(root.querySelectorAll('input[data-term]'));
  var chips=[].slice.call(root.querySelectorAll('.gcalc-chip'));
  var timer=null;
  function terms(){
    var list=[];
    for(var i=0;i<boxes.length;i++){if(boxes[i].checked){list.push(boxes[i].getAttribute('data-term'));}}
    return list;
  }
  function render(){
    var q=terms().join('&');
    if(q){out.textContent=q;out.className='gcalc-result';}
    else{out.textContent='(조건 없음)';out.className='gcalc-result is-empty';}
    note.textContent=q
      ?'이대로 게임 검색창에 붙여 넣으면 된단다. 결과가 이상하면 쉼표와 &를 섞지 않았는지 보렴.'
      :'조건을 모두 빼면 검색창이 전체 목록을 보여 준단다.';
  }
  function flash(msg,mark){
    note.textContent=msg;
    if(mark&&copyBtn){copyBtn.className='gcalc-copy is-done';}
    if(timer){clearTimeout(timer);}
    timer=setTimeout(function(){
      if(copyBtn){copyBtn.className='gcalc-copy';}
      render();
    },2600);
  }
  for(var i=0;i<boxes.length;i++){boxes[i].addEventListener('change',render);}
  if(copyBtn){
    copyBtn.addEventListener('click',function(){
      var q=terms().join('&');
      if(!q){note.textContent='조건을 하나는 골라야 복사할 검색식이 생긴단다.';return;}
      gcalcLog('box_builder');
      gcalcCopy(q).then(function(){flash('검색식을 복사했단다. 게임 검색창에 붙여 넣으렴.',true);})
        .catch(function(){flash('복사가 막혔단다. 위 검색식을 길게 눌러 직접 복사하렴.',false);});
    });
  }
  for(var j=0;j<chips.length;j++){
    (function(btn){
      btn.addEventListener('click',function(){
        var text=btn.getAttribute('data-copy')||'';
        gcalcLog('box_preset');
        gcalcCopy(text).then(function(){flash('「'+btn.textContent+'」 검색식을 복사했단다.',false);})
          .catch(function(){flash('복사가 막혔단다. 검색식을 직접 옮겨 적으렴: '+text,false);});
      });
    })(chips[j]);
  }
  render();
})();</script>"""
    )


# ═════════════════════════════════════════════════════════════
# 14편 · 버디 — 최고의 파트너 달성일 & 사탕 거리 계산기
# ═════════════════════════════════════════════════════════════
def buddy_widget():
    return (
        '<div class="gcalc" id="gbc">'
        '<div class="gcalc-grid">'
        '<label class="gcalc-field" for="gbcNow"><span>지금 하트</span>'
        '<input type="number" id="gbcNow" value="120" min="0" max="300" step="1" inputmode="numeric"></label>'
        '<label class="gcalc-field" for="gbcDay"><span>하루에 모으는 하트</span>'
        '<input type="number" id="gbcDay" value="10" min="1" max="20" step="1" inputmode="numeric"></label>'
        '<label class="gcalc-field" for="gbcKm"><span>사탕 거리(기본)</span>'
        '<select id="gbcKm">'
        '<option value="1">1km</option><option value="3">3km</option>'
        '<option value="5" selected>5km</option><option value="12">12km</option>'
        '<option value="20">20km</option></select></label>'
        '<label class="gcalc-check" for="gbcEx"><input type="checkbox" id="gbcEx">'
        '<span>매우 기쁨(포핀) 유지 — 사탕 거리 절반</span></label>'
        '</div>'
        '<div class="gcalc-out">'
        '<p class="gcalc-label">계산 결과</p>'
        '<dl class="gcalc-stats">'
        '<div class="gcalc-stat"><dt>남은 하트</dt><dd id="gbcLeft">180<small>개</small></dd></div>'
        '<div class="gcalc-stat"><dt>예상 소요</dt><dd id="gbcDays">18<small>일</small></dd></div>'
        '<div class="gcalc-stat"><dt>최고의 파트너</dt><dd id="gbcDate">-</dd></div>'
        '<div class="gcalc-stat"><dt>다음 단계</dt><dd id="gbcNext">-</dd></div>'
        '<div class="gcalc-stat"><dt>사탕 1개</dt><dd id="gbcCandy">5<small>km</small></dd></div>'
        '<div class="gcalc-stat"><dt>사탕 10개</dt><dd id="gbcCandy10">50<small>km</small></dd></div>'
        '</dl>'
        '<p class="gcalc-note" id="gbcNote">하루 하트를 넣으면 300하트까지 남은 날짜가 나온단다.</p>'
        '</div>'
        '</div>'
        '<script>(function(){' + COPY_JS + r"""
  var nowI=document.getElementById('gbcNow');
  var dayI=document.getElementById('gbcDay');
  var kmS=document.getElementById('gbcKm');
  var exC=document.getElementById('gbcEx');
  if(!nowI||!dayI||!kmS){return;}
  var outL=document.getElementById('gbcLeft');
  var outD=document.getElementById('gbcDays');
  var outT=document.getElementById('gbcDate');
  var outN=document.getElementById('gbcNext');
  var outC=document.getElementById('gbcCandy');
  var outC10=document.getElementById('gbcCandy10');
  var note=document.getElementById('gbcNote');
  var STEPS=[[1,'좋은 파트너'],[70,'위대한 파트너'],[150,'엄청난 파트너'],[300,'최고의 파트너']];
  function intVal(el,lo,hi,def){
    var v=parseInt(el.value,10);
    if(isNaN(v)){v=def;}
    if(v<lo){v=lo;} if(v>hi){v=hi;}
    return v;
  }
  function fmtDate(d){
    try{return d.toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'short',timeZone:'Asia/Seoul'});}
    catch(e){return (d.getMonth()+1)+'월 '+d.getDate()+'일';}
  }
  function render(){
    var now=intVal(nowI,0,300,0);
    var per=intVal(dayI,1,20,10);
    var base=parseFloat(kmS.value);
    if(isNaN(base)){base=5;}
    var ex=!!(exC&&exC.checked);
    var left=Math.max(0,300-now);
    var days=left===0?0:Math.ceil(left/per);
    outL.innerHTML=left+'<small>개</small>';
    outD.innerHTML=(days===0?'0':days)+'<small>일</small>';
    if(days===0){outT.innerHTML='오늘';}
    else{
      var d=new Date();
      d.setDate(d.getDate()+days);
      outT.innerHTML='<span class="gcalc-date">'+fmtDate(d)+'</span>';
    }
    var next=null;
    for(var i=0;i<STEPS.length;i++){if(now<STEPS[i][0]){next=STEPS[i];break;}}
    if(!next){outN.innerHTML='완료<small>최고의 파트너</small>';}
    else{outN.innerHTML=(next[0]-now)+'<small>개 · '+next[1]+'</small>';}
    var half=Math.round(base*5)/10;
    var perOne=ex?half:base;
    var perTen=Math.round(perOne*10*10)/10;
    outC.innerHTML=perOne+'<small>km</small>';
    outC10.innerHTML=perTen+'<small>km</small>';
    if(days===0){
      note.textContent='이미 최고의 파트너란다. 다른 개체로 넘어가면 그 개체는 0하트부터 시작한단다.';
    }else if(ex&&per<20){
      note.textContent='매우 기쁨이면 하루 하트가 두 배라 20하트까지 찬단다. 20으로 바꾸면 '+Math.ceil(left/20)+'일이란다.';
    }else if(!ex&&per>10){
      note.textContent='매우 기쁨 없이 하루 10하트가 기본치란다. 20하트는 포핀(매우 기쁨)을 유지해야 찬단다.';
    }else if(ex){
      note.textContent='매우 기쁨을 유지하면 사탕 거리가 절반이 되고, 하루 최대 20하트까지 쌓인단다.';
    }else{
      note.textContent='하루 10하트면 30일, 매우 기쁨으로 20하트를 채우면 15일이란다.';
    }
  }
  var fields=[nowI,dayI];
  for(var a=0;a<fields.length;a++){
    fields[a].addEventListener('input',render);
    fields[a].addEventListener('change',render);
  }
  kmS.addEventListener('change',render);
  if(exC){exC.addEventListener('change',render);}
  render();
})();</script>"""
    )


# ═════════════════════════════════════════════════════════════
# 15편 · 루트/지가르데 — 셀 파밍 진행도 계산기
# ═════════════════════════════════════════════════════════════
def zygarde_widget():
    opts = ''.join('<option value="%d"%s>%d개</option>' % (n, ' selected' if n == 3 else '', n) for n in (1, 2, 3, 4, 5))
    return (
        '<div class="gcalc" id="gzc">'
        '<div class="gcalc-grid">'
        '<label class="gcalc-field" for="gzcCells"><span>지금 보유한 셀</span>'
        '<input type="number" id="gzcCells" value="24" min="0" max="300" step="1" inputmode="numeric"></label>'
        '<label class="gcalc-field" for="gzcRoutes"><span>하루에 도는 루트 수</span>'
        '<select id="gzcRoutes">' + opts + '</select></label>'
        '</div>'
        '<div class="gcalc-out">'
        '<div class="gcalc-bar-row">'
        '<p>50% 폼 <strong id="gzcP50">24 / 50</strong></p>'
        '<div class="gcalc-bar"><span id="gzcBar50" style="width:48%"></span></div>'
        '<p>완성 폼 <strong id="gzcP250">24 / 250</strong></p>'
        '<div class="gcalc-bar"><span id="gzcBar250" style="width:9.6%"></span></div>'
        '</div>'
        '<dl class="gcalc-stats">'
        '<div class="gcalc-stat"><dt>50% 폼까지</dt><dd id="gzcD50">26<small>개 · 9일</small></dd></div>'
        '<div class="gcalc-stat"><dt>완성 폼까지</dt><dd id="gzcD250">226<small>개 · 76일</small></dd></div>'
        '<div class="gcalc-stat"><dt>하루 최대</dt><dd id="gzcPerDay">3<small>개</small></dd></div>'
        '<div class="gcalc-stat"><dt>큐브 여유</dt><dd id="gzcFree">276<small>개</small></dd></div>'
        '</dl>'
        '<p class="gcalc-note" id="gzcNote">여기에 적은 값은 이 브라우저에 저장돼서, 다시 열면 그대로 나온단다.</p>'
        '</div>'
        '<div class="gcalc-btns"><button type="button" class="gcalc-copy" id="gzcReset">기록 지우기</button></div>'
        '</div>'
        '<script>(function(){' + COPY_JS + r"""
  var cellsI=document.getElementById('gzcCells');
  var routesS=document.getElementById('gzcRoutes');
  if(!cellsI||!routesS){return;}
  var bar50=document.getElementById('gzcBar50');
  var bar250=document.getElementById('gzcBar250');
  var p50=document.getElementById('gzcP50');
  var p250=document.getElementById('gzcP250');
  var d50=document.getElementById('gzcD50');
  var d250=document.getElementById('gzcD250');
  var perDay=document.getElementById('gzcPerDay');
  var free=document.getElementById('gzcFree');
  var note=document.getElementById('gzcNote');
  var resetBtn=document.getElementById('gzcReset');
  var KEY='pgoZygarde.v1';
  function intVal(el,lo,hi,def){
    var v=parseInt(el.value,10);
    if(isNaN(v)){v=def;}
    if(v<lo){v=lo;} if(v>hi){v=hi;}
    return v;
  }
  function save(){
    try{
      window.localStorage.setItem(KEY,JSON.stringify({cells:cellsI.value,routes:routesS.value}));
    }catch(e){}
  }
  function load(){
    try{
      var raw=window.localStorage.getItem(KEY);
      if(!raw){return;}
      var obj=JSON.parse(raw);
      if(obj&&obj.cells!==undefined&&obj.cells!==null&&obj.cells!==''){cellsI.value=obj.cells;}
      if(obj&&obj.routes){routesS.value=obj.routes;}
    }catch(e){}
  }
  function render(){
    var cur=intVal(cellsI,0,300,0);
    var routes=intVal(routesS,1,5,3);
    var cap=Math.min(routes,3);
    perDay.innerHTML=cap+'<small>개</small>';
    p50.textContent=cur+' / 50';
    p250.textContent=cur+' / 250';
    bar50.style.width=Math.min(100,cur/50*100)+'%';
    bar250.style.width=Math.min(100,cur/250*100)+'%';
    var rest50=Math.max(0,50-cur);
    var rest250=Math.max(0,250-cur);
    var day50=rest50===0?0:Math.ceil(rest50/cap);
    var day250=rest250===0?0:Math.ceil(rest250/cap);
    d50.innerHTML=rest50+'<small>개 · '+(rest50===0?'완료':day50+'일')+'</small>';
    d250.innerHTML=rest250+'<small>개 · '+(rest250===0?'완료':day250+'일')+'</small>';
    free.innerHTML=Math.max(0,300-cur)+'<small>개</small>';
    var lines=[];
    if(rest250===0){lines.push('셀 250개를 다 모았단다. 큐브가 300개를 넘기 전에 폼 변환부터 하렴.');}
    else if(routes>3){lines.push('하루 셀 한도가 3개라, 루트를 4~5개 돌아도 셀은 최대 '+cap+'개란다.');}
    if(cur>=50&&rest250>0){lines.push('50% 폼은 이미 만들 수 있단다. 남은 셀은 완성 폼(200개)에 쓰면 된단다.');}
    if(cur<50){lines.push('50% 폼까지 '+rest50+'개란다. 짧은 루트를 여러 개 도는 게 빠르단다.');}
    lines.push('확률이라 세 개를 다 못 채우는 날도 있으니, 실제로는 조금 더 걸린단다.');
    note.textContent=lines.join(' ');
    save();
  }
  load();
  cellsI.addEventListener('input',render);
  cellsI.addEventListener('change',render);
  routesS.addEventListener('change',render);
  if(resetBtn){
    resetBtn.addEventListener('click',function(){
      try{window.localStorage.removeItem(KEY);}catch(e){}
      cellsI.value='0';routesS.value='3';
      render();
    });
  }
  render();
})();</script>"""
    )


# ═════════════════════════════════════════════════════════════
# 16편 · 친구 — 우정 XP 계산기 + 비비용 18종 체크리스트
# ═════════════════════════════════════════════════════════════
VIVILLON = [
    ('arch', '제도', 'Archipelago', '카리브해 · 남아프리카'),
    ('cont', '대륙', 'Continental', '한국 · 독일 · 폴란드 · 덴마크'),
    ('eleg', '우아', 'Elegant', '일본'),
    ('gard', '정원', 'Garden', '영국 · 아일랜드 · 뉴질랜드'),
    ('high', '고원', 'High Plains', '미국 서부 · 동유럽'),
    ('icy', '빙하', 'Icy Snow', '그린란드 · 북캐나다 · 북유럽'),
    ('jung', '정글', 'Jungle', '콜롬비아 · 중앙아프리카'),
    ('mari', '해양', 'Marine', '스페인 · 그리스 · 칠레'),
    ('mead', '목초지', 'Meadow', '프랑스 · 이탈리아'),
    ('mode', '현대', 'Modern', '미국 동부'),
    ('mons', '몬순', 'Monsoon', '동남아시아 · 인도'),
    ('ocea', '바다', 'Ocean', '하와이 · 갈라파고스 · 마다가스카르'),
    ('pola', '극지', 'Polar', '알래스카 · 캐나다 · 북유럽'),
    ('rive', '강', 'River', '이집트 · 남아프리카 · 호주 남부'),
    ('sand', '모래', 'Sandstorm', '중동'),
    ('sava', '사바나', 'Savanna', '브라질 · 호주 북부'),
    ('sun', '태양', 'Sun', '멕시코 · 마다가스카르'),
    ('tund', '툰드라', 'Tundra', '아이슬란드 · 북일본'),
]


def friends_widget():
    vchecks = []
    for key, ko, en, region in VIVILLON:
        vchecks.append('<label class="gcalc-check gcalc-viv"><input type="checkbox" data-pattern="%s">'
                       '<span><strong>%s</strong> %s <span class="gcalc-viv-region">%s</span></span></label>'
                       % (key, ko, en, esc(region)))
    return (
        '<div class="gcalc" id="gfc">'
        '<p class="gcalc-label">1 · 우정 레벨업 인원 넣기</p>'
        '<div class="gcalc-grid">'
        '<label class="gcalc-field" for="gfcGood"><span>굿 프렌드 <small>3,000 XP</small></span>'
        '<input type="number" id="gfcGood" value="0" min="0" max="200" step="1" inputmode="numeric"></label>'
        '<label class="gcalc-field" for="gfcGreat"><span>그레이트 프렌드 <small>10,000 XP</small></span>'
        '<input type="number" id="gfcGreat" value="2" min="0" max="200" step="1" inputmode="numeric"></label>'
        '<label class="gcalc-field" for="gfcUltra"><span>울트라 프렌드 <small>50,000 XP</small></span>'
        '<input type="number" id="gfcUltra" value="1" min="0" max="200" step="1" inputmode="numeric"></label>'
        '<label class="gcalc-field" for="gfcBest"><span>베스트 프렌드 <small>100,000 XP</small></span>'
        '<input type="number" id="gfcBest" value="3" min="0" max="200" step="1" inputmode="numeric"></label>'
        '</div>'
        '<label class="gcalc-check" for="gfcEgg"><input type="checkbox" id="gfcEgg" checked>'
        '<span>행복의알 켜기 <code>XP 2배</code></span></label>'
        '<div class="gcalc-out">'
        '<dl class="gcalc-stats">'
        '<div class="gcalc-stat"><dt>우정 XP 합계</dt><dd id="gfcSum">370,000 XP</dd></div>'
        '<div class="gcalc-stat"><dt>행복의알 적용</dt><dd id="gfcEggSum">740,000 XP</dd></div>'
        '<div class="gcalc-stat"><dt>레벨업 인원</dt><dd id="gfcCount">6<small>명</small></dd></div>'
        '<div class="gcalc-stat"><dt>1명당 평균</dt><dd id="gfcAvg">61,667 XP</dd></div>'
        '</dl>'
        '<p class="gcalc-note" id="gfcNote">레벨업 XP는 마지막 상호작용 순간에 양쪽 모두에게 들어간단다.</p>'
        '</div>'
        '<p class="gcalc-label">2 · 비비용 18종 수집 체크 <span id="gfcVivCount">0 / 18</span></p>'
        '<div class="gcalc-bar gcalc-viv-bar"><span id="gfcVivBar" style="width:0%"></span></div>'
        '<div class="gcalc-checks gcalc-viv-grid">' + ''.join(vchecks) + '</div>'
        '<div class="gcalc-btns"><button type="button" class="gcalc-copy" id="gfcVivReset">체크 기록 지우기</button></div>'
        '<p class="gcalc-note">체크한 패턴은 이 브라우저에 저장돼서, 다시 열어도 그대로 남아 있단다.</p>'
        '</div>'
        '<script>(function(){' + COPY_JS + r"""
  var ids=['gfcGood','gfcGreat','gfcUltra','gfcBest'];
  var els=[];
  for(var i=0;i<ids.length;i++){els.push(document.getElementById(ids[i]));}
  var eggC=document.getElementById('gfcEgg');
  if(!els[0]||!els[3]){return;}
  var XP=[3000,10000,50000,100000];
  var outSum=document.getElementById('gfcSum');
  var outEgg=document.getElementById('gfcEggSum');
  var outCount=document.getElementById('gfcCount');
  var outAvg=document.getElementById('gfcAvg');
  var note=document.getElementById('gfcNote');
  var KEY='pgoVivillon.v1';
  var boxes=[].slice.call(document.querySelectorAll('input[data-pattern]'));
  var vCount=document.getElementById('gfcVivCount');
  var vBar=document.getElementById('gfcVivBar');
  var vReset=document.getElementById('gfcVivReset');
  function intVal(el){
    var v=parseInt(el.value,10);
    if(isNaN(v)||v<0){v=0;}
    if(v>200){v=200;}
    return v;
  }
  function money(n){
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  }
  function render(){
    var total=0, people=0;
    for(var i=0;i<els.length;i++){
      var n=intVal(els[i]);
      people+=n;
      total+=n*XP[i];
    }
    var dbl=!!(eggC&&eggC.checked);
    outSum.textContent=money(total)+' XP';
    outEgg.textContent=money(dbl?total*2:total)+' XP';
    outCount.innerHTML=people+'<small>명</small>';
    outAvg.textContent=people>0?money(Math.round(total/people))+' XP':'—';
    if(people===0){note.textContent='인원을 넣으면 총 경험치가 바로 나온단다. 베스트 프렌드 1명이 10만 XP란다.';}
    else if(dbl){note.textContent='행복의알 30분 안에 이 레벨업을 모두 받으면 '+money(total*2)+' XP란다. 알은 각자 켜야 각자 두 배란다.';}
    else{note.textContent='행복의알을 켜면 '+money(total*2)+' XP가 된단다. 레벨업은 마지막 상호작용 순간에 들어간단다.';}
  }
  function saveViv(){
    try{
      var on=[];
      for(var i=0;i<boxes.length;i++){if(boxes[i].checked){on.push(boxes[i].getAttribute('data-pattern'));}}
      window.localStorage.setItem(KEY,JSON.stringify(on));
    }catch(e){}
  }
  function loadViv(){
    try{
      var raw=window.localStorage.getItem(KEY);
      if(!raw){return;}
      var arr=JSON.parse(raw)||[];
      for(var i=0;i<boxes.length;i++){
        if(arr.indexOf(boxes[i].getAttribute('data-pattern'))>=0){boxes[i].checked=true;}
      }
    }catch(e){}
  }
  function renderViv(){
    var n=0;
    for(var i=0;i<boxes.length;i++){if(boxes[i].checked){n++;}}
    vCount.textContent=n+' / '+boxes.length;
    if(vBar){vBar.style.width=(boxes.length?n/boxes.length*100:0)+'%';}
    saveViv();
  }
  for(var a=0;a<els.length;a++){
    els[a].addEventListener('input',render);
    els[a].addEventListener('change',render);
  }
  if(eggC){eggC.addEventListener('change',render);}
  for(var b=0;b<boxes.length;b++){boxes[b].addEventListener('change',renderViv);}
  if(vReset){
    vReset.addEventListener('click',function(){
      try{window.localStorage.removeItem(KEY);}catch(e){}
      for(var i=0;i<boxes.length;i++){boxes[i].checked=false;}
      renderViv();
    });
  }
  loadViv();
  renderViv();
  render();
})();</script>"""
    )


# ═════════════════════════════════════════════════════════════
# 17편 · 알 — 알 거리·부화장치 효율 계산기
# ═════════════════════════════════════════════════════════════
EGG_DATA = [
    ('2', 2, 400, 800, 200),
    ('5', 5, 800, 1600, 500),
    ('7', 7, 800, 1600, 500),
    ('10', 10, 1600, 3200, 1000),
    ('12', 12, 3200, 6400, 2000),
]


def eggs_widget():
    opts = ''.join('<option value="%s"%s>%skm</option>'
                   % (k, ' selected' if k == '10' else '', k) for k, _d, _lo, _hi, _xp in EGG_DATA)
    rows = []
    for k, d, lo, hi, xp in EGG_DATA:
        avg = (lo + hi) // 2
        perkm = round(avg / d)
        rows.append(['%skm' % k, '%s ~ %s' % (format(lo, ','), format(hi, ',')),
                     format(avg, ','), '%s' % format(perkm, ','), format(xp, ',')])
    table = ('<figure class="gtable-fig"><div class="gtable-wrap"><table class="gtable">'
             '<caption>알별 부화 보상 — 1km당 모래는 12km가 가장 높단다</caption>'
             '<thead><tr><th scope="col">알</th><th scope="col">모래 범위</th><th scope="col">평균</th>'
             '<th scope="col">1km당 모래</th><th scope="col">XP</th></tr></thead><tbody>')
    for r in rows:
        table += '<tr><td>%s</td><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>' % tuple(r)
    table += '</tbody></table></div></figure>'
    return (
        '<div class="gcalc" id="gec">'
        '<div class="gcalc-grid">'
        '<label class="gcalc-field" for="gecEgg"><span>알 종류</span>'
        '<select id="gecEgg">' + opts + '</select></label>'
        '<label class="gcalc-field" for="gecInc"><span>부화장치</span>'
        '<select id="gecInc">'
        '<option value="normal" selected>일반·무한 부화장치 (거리 그대로)</option>'
        '<option value="super">슈퍼 부화장치 (거리 3분의 1 감소)</option>'
        '</select></label>'
        '</div>'
        '<div class="gcalc-out">'
        '<dl class="gcalc-stats">'
        '<div class="gcalc-stat"><dt>걸어야 할 거리</dt><dd id="gecDist">10<small>km</small></dd></div>'
        '<div class="gcalc-stat"><dt>별의모래 평균</dt><dd id="gecDust">2,400</dd></div>'
        '<div class="gcalc-stat"><dt>1km당 모래</dt><dd id="gecPer">240</dd></div>'
        '<div class="gcalc-stat"><dt>별의조각(+50%)</dt><dd id="gecPiece">3,600</dd></div>'
        '</dl>'
        '<p class="gcalc-note" id="gecNote">모래는 최소·최대 사이에서 매번 무작위로 정해진단다.</p>'
        '</div>'
        '<p class="gcalc-label">알별 효율 비교</p>' + table +
        '<p class="gcalc-note">1km당 모래는 평균값으로 계산했단다. 슈퍼 부화장치를 쓰면 거리가 줄어 '
        '같은 모래를 더 짧은 거리에 받으니, 효율은 알 종류와 상관없이 똑같이 1.5배가 된단다.</p>'
        '</div>'
        '<script>(function(){' + COPY_JS + r"""
  var eggS=document.getElementById('gecEgg');
  var incS=document.getElementById('gecInc');
  if(!eggS||!incS){return;}
  var DATA={'2':[2,400,800,200],'5':[5,800,1600,500],'7':[7,800,1600,500],'10':[10,1600,3200,1000],'12':[12,3200,6400,2000]};
  var outDist=document.getElementById('gecDist');
  var outDust=document.getElementById('gecDust');
  var outPer=document.getElementById('gecPer');
  var outPiece=document.getElementById('gecPiece');
  var note=document.getElementById('gecNote');
  function money(n){
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  }
  function render(){
    var d=DATA[eggS.value]||DATA['10'];
    var base=d[0], lo=d[1], hi=d[2];
    var avg=(lo+hi)/2;
    var superOn=incS.value==='super';
    var dist=superOn?Math.round(base*2/3*10)/10:base;
    var perkm=avg/dist;
    outDist.innerHTML=dist+'<small>km'+(superOn?' · 슈퍼':'')+'</small>';
    outDust.textContent=money(avg);
    outPer.textContent=money(perkm);
    outPiece.textContent=money(avg*1.5);
    var lines=[];
    lines.push(base+'km 알은 모래 '+money(lo)+'~'+money(hi)+'을 준단다.');
    if(superOn){lines.push('슈퍼 부화장치는 3분의 1을 줄여 줘서 '+base+'km가 '+dist+'km가 된단다.');}
    if(base===7){lines.push('7km 알은 5km와 같은 모래를 주니, 1km당으로는 가장 낮은 편이란다.');}
    if(base===12){lines.push('12km 알은 1km당 모래가 가장 높단다. 로켓단 리더를 이길 때 칸을 비워 두렴.');}
    if(base===2){lines.push('2km 알은 거리가 짧아 무한 부화장치로 계속 돌리기 좋단다.');}
    lines.push('별의조각을 부화 직전에 켜면 모래가 1.5배가 된단다.');
    note.textContent=lines.join(' ');
  }
  eggS.addEventListener('change',render);
  incS.addEventListener('change',render);
  render();
})();</script>"""
    )


# ═════════════════════════════════════════════════════════════
# 페이지별 정의
# ═════════════════════════════════════════════════════════════
PAGES = [
    dict(
        slug='box-search-filters',
        tool_toc='검색식 조합 빌더 (도구)',
        tool_title='검색식 조합 빌더 — 눌러서 만들렴',
        tool_lead='뺄 조건만 눌러 보렴. 아래 칸의 검색식이 바로 바뀌고, 복사 버튼을 누르면 게임 검색창에 그대로 붙여 넣을 수 있단다.',
        tool_html=box_widget(),
        faq=[
            ('영문 shiny·age0은 왜 한국어판에서 안 먹히나?',
             '한국어판 검색창은 게임에 표시되는 언어로 색인한단다. 그래서 이로치는 <code>색이 다른</code>, '
             '오늘 잡은 개체는 <code>일수0</code>처럼 한국어로 써야 걸린단다. 쉼표(<strong>,</strong>)와 기호'
             '(<strong>&amp;</strong>, <strong>!</strong>, <strong>-</strong>, <strong>#</strong>)는 언어와 상관없이 그대로 먹으니 '
             '조합 방식만 익히면 된단다. 영문 표기로 검색이 된다면 그건 게임 언어가 English로 설정된 계정이란다.'),
            ('! 느낌표 뒤에 쉼표를 쓰면 왜 꼬이나?',
             '느낌표는 <strong>바로 뒤 한 단어</strong>에만 붙는단다. <code>!색이 다른,전설의 포켓몬</code>이라고 쓰면 '
             '"이로치가 아니거나, 또는 전설"로 읽혀서 빼려던 전설이 도로 들어온단다. 두 가지를 빼려면 '
             '<code>!색이 다른&amp;!전설의 포켓몬</code>처럼 <strong>!</strong>를 하나씩 붙이고 <strong>&amp;</strong>로 이어야 한단다.'),
            ('반짝반짝과 색이 다른은 무엇이 다른가?',
             '한국어판에서 <code>색이 다른</code>은 이로치, <code>반짝반짝</code>은 럭키 포켓몬이란다. '
             '결과 화면의 반짝임이 비슷해 헷갈리기 쉬운데 검색어는 완전히 다르단다. 정리 목록에서 이로치를 빼려면 '
             '반드시 <strong>!색이 다른</strong>을 써야 하고, 럭키까지 빼려면 <strong>!반짝반짝</strong>을 따로 붙이렴.'),
            ('안전 검색식을 써도 100% 개체가 걸릴 수 있나?',
             '걸릴 수 있단다. <code>!4*</code>는 평가 4별을 빼지만, 이벤트 의상·특별 배경·다이맥스·XXL처럼 값이 붙은 개체는 '
             '검색식만으로 완전히 걸러지지 않는다. 그래서 전송 버튼을 누르기 전에 목록을 한 번 눈으로 훑어보는 게 마지막 안전장치란다. '
             '남길 개체를 즐겨찾기로 잠가 두면 그다음이 훨씬 편하단다.'),
        ],
    ),
    dict(
        slug='buddy-best-buddy',
        tool_toc='최고의 파트너 달성일 계산기 (도구)',
        tool_title='최고의 파트너 달성일 & 사탕 거리 계산기',
        tool_lead='지금 하트와 하루에 모으는 하트를 넣으면, 300하트까지 남은 날짜와 사탕 거리가 바로 나온단다.',
        tool_html=buddy_widget(),
        faq=[
            ('버디를 바꾸면 하트가 초기화되나?',
             '하트는 개체별로 쌓인단다. 다른 개체를 버디로 세우면 그 개체는 0하트부터 시작하지만, '
             '원래 버디로 돌아오면 그 개체에 쌓아 둔 하트는 그대로 남아 있단다. 그래서 한 마리를 300하트까지 채워 '
             '최고의 파트너를 만들고 다음 개체로 넘어가는 순서가 가장 빠르단다.'),
            ('최고의 파트너 CP 부스트는 언제 붙나?',
             '그 개체를 <strong>버디로 두고 있을 때만</strong> 붙는단다. 정확히는 한 레벨분(강화 두 번)이라 '
             '40레벨 개체는 41레벨 상당, 50레벨 개체는 51레벨 상당이 된단다. 레이드 직전에 버디를 바꾸면 부스트가 빠지니 '
             '입장 전에 딜러가 버디인지 먼저 확인하렴.'),
            ('포핀 없이 매우 기쁨은 얼마나 걸리나?',
             '기분 포인트 32를 채워야 하는데 활동마다 <strong>30분 쿨다운</strong>이 있단다. 그래서 알람을 30분에 맞추고 '
             '스냅샷·간식·배틀을 한 번씩 네다섯 번 반복하면 두 시간 남짓이면 된단다. 하루가 지나면 풀리니, '
             '사탕을 많이 모을 날에만 만들어도 충분하단다.'),
            ('하루에 하트는 몇 개까지 쌓이나?',
             '기본이 10개고, 매우 기쁨 상태에서는 활동 하트가 두 배라 20개까지 쌓인단다. 그래서 300하트까지 '
             '하루 10개면 30일, 20개면 15일이란다. 걷기 하트는 한 번에 몰아서 걸어도 하루치가 다 차지 않으니 '
             '나눠서 걷는 게 유리하단다.'),
        ],
    ),
    dict(
        slug='routes-zygarde-cells',
        tool_toc='지가르데 셀 진행도 계산기 (도구)',
        tool_title='지가르데 셀 파밍 진행도 계산기',
        tool_lead='지금 모은 셀과 하루에 도는 루트 수를 넣으면, 50% 폼과 완성 폼까지 남은 날짜가 나온단다. 적은 값은 브라우저에 저장돼서 다시 열어도 그대로란다.',
        tool_html=zygarde_widget(),
        faq=[
            ('하루에 셀을 3개 넘게 모을 수 있나?',
             '못 한단다. 셀은 하루 한도가 3개란다. 루트를 더 돌아도 그날은 더 안 나오니, 남은 기회는 다음 날로 넘기렴. '
             '그래서 짧은 루트를 여러 개 준비해 두는 게 중요하단다.'),
            ('같은 루트를 반복하면 셀이 나오나?',
             '그날 <strong>첫 도보에서만</strong> 기회가 있단다. 같은 루트를 두 번째 걸으면 다른 보상은 나와도 셀은 나오지 않는다. '
             '그래서 1km짜리 긴 루트 하나보다 300~500m짜리 서로 다른 짧은 루트를 3~5개 이어 걷는 게 정석이란다.'),
            ('루트 끝에서 셀이 안 보일 때는 어떻게 하나?',
             '2026년 10월 패치 뒤로는 셀이 <strong>완료 보상에 자동으로</strong> 들어온단다. 끝점에서 빛을 찾을 필요 없이 '
             '보상 목록에 셀이 있는지만 보면 된단다. 보상 자체가 안 떴다면 추적 거리가 짧았을 수 있으니 조금 더 걸어 '
             '완료를 다시 눌러 보렴. 기회가 있어도 확률이라 안 나오는 날도 있단다.'),
            ('셀은 어디에 쓰고, 큐브가 넘치면 어떻게 하나?',
             '10% 폼에서 50% 폼까지 50개, 50% 폼에서 완성 폼까지 200개(누적 250개)가 든단다. '
             '큐브는 300개까지 보관하니, 250개가 모이면 폼 변환부터 하렴. 넘치는 셀은 사라진단다.'),
        ],
    ),
    dict(
        slug='friends-vivillon-xp',
        tool_toc='우정 XP 계산기 · 비비용 체크 (도구)',
        tool_title='우정 레벨 XP 계산기 & 비비용 18종 체크리스트',
        tool_lead='레벨업이 걸린 친구 수를 넣으면 행복의알까지 계산해 주고, 비비용 18종은 체크한 그대로 브라우저에 남아 있단다.',
        tool_html=friends_widget(),
        faq=[
            ('우정 레벨업 경험치는 언제 들어오고, 행복의알 2배는 어떻게 적용되나?',
             '레벨업은 <strong>마지막 상호작용을 한 순간</strong>에 정해진 XP가 들어온단다. 그래서 그 순간이 행복의알 30분 안에 있으면 '
             '두 배가 된단다. 알은 각자 켜야 각자 두 배이니, 레벨업 날을 맞출 때 서로 알을 켜자고 말해 두렴. '
             '베스트 프렌드 네 명을 한 번에 받으면 40만 XP, 알을 켜면 80만 XP란다.'),
            ('비비용 엽서 핀은 하루 몇 장까지 쌓이나?',
             '내가 받은 엽서는 하루 <strong>2장까지만</strong> 진도가 쌓인단다. 그래서 18종을 모으려면 하루 두 장을 꾸준히 쓰는 게 빠르단다. '
             '이미 핀을 꽂았던 엽서는 다시 진도가 쌓이지 않으니, 새 엽서인지 확인하고 고정하렴.'),
            ('선물을 열지 않고도 우정을 올릴 수 있나?',
             '된단다. 함께 레이드·체육관 배틀·로켓단 배틀·교환도 그날 상호작용 하나로 친단다. 하루에 여러 번 해도 하루 한 번으로 세니, '
             '선물이 없어도 매일 한 번은 손을 대면 90일이 밀리지 않는다. 다만 90일은 <strong>서로 상호작용한 날</strong>의 합이라 '
             '오래 접속이 없는 친구는 진도가 안 나간단다.'),
            ('비비용 18종을 다 만들려면 사탕이 얼마나 드나?',
             '분이벌레에서 분떠도리까지 25개, 분떠도리에서 비비용까지 100개라 한 마리에 125개란다. '
             '18종이면 2,000개가 넘으니 파인열매를 아껴 두고, 한 지역씩 끝내는 방식으로 모으렴.'),
        ],
    ),
    dict(
        slug='eggs-adventure-sync',
        tool_toc='알 효율 계산기 (도구)',
        tool_title='알 거리·부화장치 효율 계산기',
        tool_lead='알 종류와 부화장치를 고르면 걸어야 할 거리와 별의모래 기대치, 1km당 효율이 바로 나온단다.',
        tool_html=eggs_widget(),
        faq=[
            ('주간 보상 알을 받으려면 알 칸을 몇 개 비워야 하나?',
             '두 개 이상이란다. 50km를 넘기면 10km 알이 먼저 자리를 잡고 5km 알이 그다음이라, 일요일 밤에 칸 두 개를 비워 두면 '
             '둘 다 노릴 수 있단다. 칸이 없으면 보상은 들어와도 알은 그냥 사라지니, 월요일 오전 9시 전에 확인하렴.'),
            ('12km 알은 어떻게 얻나?',
             'GO 로켓단 리더(알로·시에라·클리프)를 이기면 들어온단다. 이기고 나서 칸이 없으면 못 받으니, '
             '리더전을 하기 전에 알 칸을 하나 비워 두렴. 칸이 꽉 차 있으면 보너스 보관함으로 들어간단다.'),
            ('부화할 때 속도 제한이 있나?',
             '시속 10.5km를 넘으면 거리가 기록되지 않는다. 본문에는 10km로 적었는데 정확한 상한이 10.5km/h란다. '
             '조깅이나 아주 느린 자전거까지는 되고, 차량은 안 된단다. 실내에서 걸어도 걸음으로 쌓인단다.'),
            ('7km 알은 효율이 나쁘다는데 사실인가?',
             '별의모래는 5km 알과 같은 800~1,600인데 거리는 7km를 걸어야 한단다. 1km당으로 보면 2km·10km보다 낮단다. '
             '다만 7km 알에서만 나오는 종이 있어서 도감을 채우는 목적이라면 깨 볼 만하단다.'),
        ],
    ),
]


def tool_section(page):
    return ('%s<section class="guide-sec" id="guide-%s-tool"><h2>%s</h2>\n<p>%s</p>\n%s\n</section>%s'
            % (TOOL_START, page['slug'], page['tool_title'], page['tool_lead'], page['tool_html'], TOOL_END))


def faq_section(page):
    items = []
    for q, a in page['faq']:
        items.append('<details class="gfaq-item"><summary>%s</summary><div class="gfaq-a"><p>%s</p></div></details>'
                     % (esc(q), a))
    return ('%s<section class="guide-sec" id="guide-%s-faq"><h2>자주 묻는 질문</h2>\n'
            '<p>검색창에 자주 올라오는 질문만 모았단다. 본문에서 설명한 내용을 한 번 더 짚어 둔단다.</p>\n'
            '%s\n</section>%s'
            % (FAQ_START, page['slug'], '\n'.join(items), FAQ_END))


def faq_node(page):
    return {
        '@type': 'FAQPage',
        '@id': '%s/guide/%s.html#faq' % (BASE, page['slug']),
        'mainEntity': [
            {'@type': 'Question', 'name': plain(q),
             'acceptedAnswer': {'@type': 'Answer', 'text': plain(a)}}
            for q, a in page['faq']
        ],
    }


def strip_blocks(src):
    for start, end in ((TOOL_START, TOOL_END), (FAQ_START, FAQ_END)):
        src = re.sub(re.escape(start) + r'.*?' + re.escape(end), '', src, flags=re.S)
    return src


def patch(src, page):
    src = strip_blocks(src)

    # 1) 본문 맨 앞에 도구 섹션
    body_open = '<div class="guide-body">'
    assert body_open in src, page['slug']
    src = src.replace(body_open, body_open + tool_section(page), 1)

    # 2) 본문 맨 뒤(도구 안내 섹션 앞)에 FAQ 섹션
    tools_open = '<section class="guide-tools"'
    idx = src.index(tools_open)
    close = src.rindex('</div>', 0, idx)
    src = src[:close] + faq_section(page) + src[close:]

    # 3) 목차 항목 추가/갱신
    toc_re = re.compile(r'(<nav class="guide-toc"[^>]*>.*?<ol>)(.*?)(</ol>)', re.S)
    m = toc_re.search(src)
    assert m, page['slug']
    items = re.findall(r'<li>.*?</li>', m.group(2), re.S)
    items = [it for it in items if ('guide-%s-tool' % page['slug']) not in it
             and ('guide-%s-faq' % page['slug']) not in it]
    tool_li = '<li><a class="guide-toc-link" href="#guide-%s-tool">%s</a></li>' % (page['slug'], page['tool_toc'])
    faq_li = '<li><a class="guide-toc-link" href="#guide-%s-faq">자주 묻는 질문</a></li>' % page['slug']
    new_items = [tool_li] + items + [faq_li]
    src = src[:m.start(2)] + ''.join(new_items) + src[m.end(2):]

    # 4) JSON-LD — FAQPage 노드 + dateModified
    ld_re = re.compile(r'<script type="application/ld\+json">\s*(\{.*?\})\s*</script>', re.S)
    m = ld_re.search(src)
    assert m, page['slug']
    data = json.loads(m.group(1))
    graph = data.get('@graph') or []
    graph = [g for g in graph if g.get('@type') != 'FAQPage']
    for g in graph:
        if g.get('@type') == 'Article':
            g['dateModified'] = UPDATED
    graph.append(faq_node(page))
    data['@graph'] = graph
    ld = json.dumps(data, ensure_ascii=False, indent=2)
    src = src[:m.start(1)] + ld + src[m.end(1):]

    # 5) 날짜·스타일시트 버전
    src = re.sub(r'(<meta property="article:modified_time" content=")[\d-]+(">)',
                 lambda mm: mm.group(1) + UPDATED + mm.group(2), src, count=1)
    src = re.sub(r'최종 확인 [\d-]+', '최종 확인 ' + UPDATED, src, count=1)
    src = re.sub(r'기준일 [\d-]+', '기준일 ' + UPDATED, src, count=1)
    src = re.sub(r'styles\.css\?v=[0-9a-z]+', 'styles.css?v=' + CSS_VER, src, count=1)
    return src


def update_sitemap():
    """공략 5편의 lastmod 를 UPDATED 로 올린다."""
    path = os.path.join(ROOT, 'sitemap.xml')
    if not os.path.exists(path):
        return
    with open(path, encoding='utf-8') as f:
        src = f.read()
    for page in PAGES:
        loc = '%s/guide/%s.html' % (BASE, page['slug'])
        pat = re.compile(r'(<loc>' + re.escape(loc) + r'</loc>\s*<lastmod>)[\d-]+(</lastmod>)')
        src, n = pat.subn(lambda m: m.group(1) + UPDATED + m.group(2), src)
        if not n:
            print('warn: sitemap entry not found for', page['slug'])
    with open(path, 'w', encoding='utf-8') as f:
        f.write(src)
    print('sitemap lastmod →', UPDATED)


def main():
    for page in PAGES:
        path = os.path.join(ROOT, 'guide', page['slug'] + '.html')
        with open(path, encoding='utf-8') as f:
            src = f.read()
        out = patch(src, page)
        with open(path, 'w', encoding='utf-8') as f:
            f.write(out)
        print('patched', os.path.relpath(path, ROOT), len(out), 'bytes')
    update_sitemap()


if __name__ == '__main__':
    main()
