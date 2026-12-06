/* =========================================================
   이야기 데이터 — 글을 고칠 때는 이 파일만 고치면 됩니다.
   (원본 기획: 갈림길 웹 — 장면 목록 초안.md)

   노드 종류(kind)
     scene : 일반 장면.  next 로 다음 노드를 정함
     fork  : 갈림길.     choices 로 두 길을 정함
             v = 1 이면 '이해한다' 쪽 (엔딩 점수 +1)
             sub = 선택지 아래 작은 글씨 (고르기 전에 보이는 대가)
             to: 'END' 는 점수에 따라 결말 노드(e0/e1/e2)로 감
     end   : 결말
     epi   : 에필로그

   x, y  : 지도 위 위치 (가로 0~400, 세로 0~1920)
   label : 지도에 보이는 짧은 이름

   html 은 글 그대로 써도 되고, 앞 장면 선택에 따라 달라지게 하려면
   html: s => `... ${s.went('af') ? '하루 늦게' : '바로'} ...`  처럼 씁니다.
     s.went('노드')  그 노드를 지나왔는가
     s.time('노드')  그 노드 과제에 걸린 시간 (예: '1분 05초')

   장면 글 안에서 쓰는 부품
     t('대사')                    누르면 뜻이 뜨는 용어 (뜻은 아래 glossary)
     desk('bs','note12')         열어 볼 수 있는 파일 탭 (파일은 아래 files)
     cell('bs:D36', '580,000')   누르면 그 파일의 그 줄로 이동하는 셀 주소
     taskBox()                   이 장면 과제(task)가 들어갈 자리
     minorBox()                  결말과 상관없는 작은 선택(minor)이 들어갈 자리
     after('…')                  작은 선택을 고른 뒤에 보이는 부분
     memo('…')  msg('동료','…')  msg('나','…',true)
     reveal('제목','내용')  ev('라벨','내용')  ai('내용')  ask('…')
     draft('라벨','내용',true)  mail('제목','보낸 사람','내용')
     todo('…')                   아직 채워야 할 자리 (화면에 점선 상자로 보임)
     media('번호','설명'[, 'assets/파일'])   파일이 없으면 art.js 의 시안 그림이 나옴
     PG                          조서를 여러 페이지로 나누는 자리 (다음 페이지 버튼이 생김)
   ========================================================= */

function media(n, text, src) {
  /* 조서 안에서는 '첨부 파일'처럼 보이도록 파일 이름을 캡션으로 단다 (결말 그림에서는 CSS로 숨김) */
  const cap = src ? `<figcaption><span>첨부</span>${src.split('/').pop()}</figcaption>` : '';
  if (src && /\.(mp4|webm)$/i.test(src)) {
    return `<figure class="media has"><video src="${src}" autoplay muted loop playsinline aria-label="${text}"></video>${cap}</figure>`;
  }
  if (src) return `<figure class="media has"><img src="${src}" alt="${text}" loading="lazy">${cap}</figure>`;
  return window.ART ? ART.sketch(String(n), text) : `<div class="media">이미지·영상 자리 ${n}<br>${text}</div>`;
}
const t = (word, shown) => `<button type="button" class="term" data-term="${word}">${shown || word}</button>`;
const desk = (...ids) => `<div class="desk" data-files="${ids.join(',')}"></div>`;
const cell = (ref, text) => `<button class="cell" data-cell="${ref}"><span>${ref.split(':')[1]}</span>${text ? ' ' + text : ''}</button>`;
const taskBox = () => `<div class="task" data-taskbox></div>`;
const minorBox = () => `<div class="minor" data-minorbox></div>`;
const after = inner => `<div class="after-minor" hidden>${inner}</div>`;
const face = who => (window.ART ? `<span class="av">${ART.avatar(who)}</span>` : '');
/* 내 생각도 말풍선으로 */
const memo = s => msg('나', s, true);
const msg = (who, s, me) => `<div class="msg${me ? ' me' : ''}">${face(who)}<div class="msg-in"><b>${who}</b><p>${s}</p></div></div>`;
/* AI가 짚은 셀을 음영으로 표시한 엑셀: deskMark(['bs','note12'], ['bs:D22'], ['bs:D36']) */
const deskMark = (ids, mark, bad) => `<div class="desk" data-files="${ids.join(',')}" data-mark="${mark.join(',')}" data-bad="${(bad || []).join(',')}"></div>`;
/* 버튼을 눌러야 이어지는 장면 */
const more = (label, inner) => `<div class="more" data-more><button type="button" class="more-btn">${label} <span aria-hidden="true">→</span></button><div class="more-in" hidden>${inner}</div></div>`;
/* AI 문장을 조서 초안에 직접 붙여 넣기 */
const paste = (lab, text) => `<div class="paste" data-paste><div class="draft"><span class="lab">${lab}</span><p class="paste-out"><i class="caret"></i></p></div><div class="paste-src" hidden>${text}</div><div class="paste-bar"><button type="button" class="paste-do">📋 AI 문장 복사해서 붙여 넣기</button><button type="button" class="paste-clear" hidden>지우기</button><small>붙여 넣을지 말지는 내가 정한다. 올릴지는 아래 경로에서 고른다.</small></div></div>`;
const PG = '<hr class="pg">';

/* 같은 대화에서 요청을 고쳐 다시 묻기 (실제 채팅처럼)
   retry([{ label, prompt, reply, ok: 'no'|'half'|'ok', verdict, react }], ['첨부 파일']) */
const retry = (list, files) => `<div class="chat retry" data-retry>
<div class="chat-hd"><span class="chat-logo">AI</span><b>AI 어시스턴트</b><span>같은 대화에서 고쳐 묻기</span></div>
<div class="chat-log"></div>
<div class="chat-in">
  ${files ? `<div class="chat-files">${files.map(f => `<span>📎 ${f}</span>`).join('')}</div>` : ''}
  <div class="chat-text"></div>
  <div class="chat-bar"><small class="rt-tag"></small><button type="button" class="chat-send">보내기 <span aria-hidden="true">↑</span></button></div>
</div>
${list.map(s => `<template class="rt" data-label="${s.label}" data-ok="${s.ok}" data-prompt="${esc(s.prompt)}" data-verdict="${esc(s.verdict)}"><div class="rt-r">${s.reply}</div><div class="rt-m">${s.react}</div></template>`).join('')}
</div>`;
/* 이름 — 여기만 바꾸면 전체에 반영 (모두 가상의 회사·법인) */
const CO = '㈜새봄식품';        // 1-3·1-4에서 감사인을 새로 고르는 회사
const FIRM = '청솔회계법인';     // 내가 다니는 법인
const RIVAL = '바름회계법인';    // 경쟁 법인

/* 각색 표시: 화면에는 보이지 않게 꺼 둠 (다시 켜려면 아래 줄의 '' 를 '<span class="fic">시연용 각색</span>' 으로) */
const fic = () => '';

/* AI 채팅 창: 보내기를 누르면 답이 온다
   chat({ prompt: '입력할 글(줄바꿈은 \\n)', files: ['첨부'], reply: '답 HTML', after: '답을 받은 뒤 보이는 HTML', who: '나', title: '창 이름' }) */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const chat = o => `<div class="chat" data-chat>
<div class="chat-hd"><span class="chat-logo">AI</span><b>${o.title || 'AI 어시스턴트'}</b><span>${o.who && o.who !== '나' ? `${o.who}의 화면` : '새 대화'}</span></div>
<div class="chat-log"></div>
<div class="chat-in">
  ${o.files ? `<div class="chat-files">${o.files.map(f => `<span>📎 ${f}</span>`).join('')}</div>` : ''}
  <div class="chat-text" data-text="${esc(o.prompt)}"></div>
  <div class="chat-bar"><small>${o.who && o.who !== '나' ? `${o.who}가 입력한 요청` : '내가 입력한 요청'}</small><button type="button" class="chat-send">보내기 <span aria-hidden="true">↑</span></button></div>
</div>
<template class="chat-reply">${o.reply}</template>
<template class="chat-who">${o.who || '나'}</template>
<div class="chat-after" hidden>${o.after || ''}</div>
</div>`;

/* 프롬프트 고쳐 보기: 단계를 하나씩 연다
   steps([{ label, prompt (추가된 줄은 <ins>…</ins>), reply, ok: true/false, verdict }]) */
const steps = list => `<div class="steps" data-steps>${list.map((s, i) => `<div class="step"${i ? ' hidden' : ''}>
<div class="step-hd"><span>입력 ${i + 1}</span><b>${s.label}</b></div>
<div class="step-prompt"><span class="lab">AI에게</span><pre>${s.prompt}</pre></div>
<div class="step-reply ai"><span class="ai-lab">AI</span><div>${s.reply}</div></div>
<p class="step-verdict ${s.ok ? 'ok' : 'no'}">${s.ok ? '✓' : '✕'} ${s.verdict}</p></div>`).join('')}
<button type="button" class="step-next">입력 고치기 →</button></div>`;

/* 프롤로그 이름 입력 */
const nameBox = () => `<div class="namebox" data-namebox></div>`;
const cast = (who, role, desc) => `<div class="cast-i">${face(who)}<div><b>${who}</b><small>${role}</small><p>${desc}</p></div></div>`;
/* 업무 기록(시간 순서) */
const worklog = rows => `<ol class="worklog">${rows.map(r => `<li class="${r[2] || ''}"><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ol>`;

/* 1-3 경쟁 법인의 제안 시연 화면 (회의실 화면 공유) — 숫자는 시연용 가상 자료 */
function demo() {
  const rows = [
    ['매입채무', '310,000', '310,000'], ['유동차입금', '420,000', '420,000'], ['미지급금', '85,000', '85,000'],
    ['비유동차입금', '580,000', '550,000'], ['퇴직급여부채', '120,000', '120,000'], ['이연법인세부채', '64,000', '64,000']
  ];
  const src = (title, ref, col, val) => `<div class="demo-src"><div class="demo-src-hd"><span>${title}</span><b>${ref}</b></div>
<table><tr><th></th><th>${String.fromCharCode(col.charCodeAt(0) - 1)}</th><th>${col}</th></tr>
<tr><th>35</th><td class="sec" colspan="2">비유동부채</td></tr>
<tr class="hit"><th>36</th><td>비유동차입금</td><td class="n">${val}</td></tr>
<tr><th>37</th><td>퇴직급여부채</td><td class="n">120,000</td></tr></table></div>`;
  const ppl = ['팀', '팀장', '_org'].map(w => `<span class="av">${window.ART ? ART.avatar(w) : ''}</span>`).join('');
  return `<div class="demo">
<div class="demo-share"><i></i><b>화면 공유 중</b><span>${RIVAL} · ${CO} 외부감사인 제안 발표</span><span class="demo-ppl">${ppl}<small>${CO} 감사위원회 외 4명</small></span><span class="demo-rec">● REC 14:32</span></div>
<div class="demo-app">
  <div class="demo-top"><span class="demo-logo">AI</span><b>대사 리포트</b><span class="demo-file">${CO.replace('㈜', '')}_예시주석_FY2026.xlsx</span><span class="demo-done">✓ 대사 완료</span></div>
  <div class="demo-kpi">
    <div><small>대사 항목</small><b>48</b></div>
    <div><small>일치</small><b>47</b></div>
    <div class="bad"><small>차이</small><b>1</b></div>
    <div><small>소요 시간</small><b>2분 16초</b></div>
  </div>
  <table class="demo-scan"><tr><th>계정</th><th class="n">재무상태표</th><th class="n">주석</th><th>결과</th></tr>
  ${rows.map((r, i) => `<tr class="${r[1] !== r[2] ? 'bad' : ''}" style="--d:${i * .28}s"><td>${r[0]}</td><td class="n">${r[1]}</td><td class="n">${r[2]}</td><td>${r[1] !== r[2] ? '<em>차이 30,000</em>' : '<span>일치</span>'}</td></tr>`).join('')}
  </table>
  <div class="demo-lab">차이 위치 · 두 셀을 나란히 연다</div>
  <div class="demo-diff">
    ${src('재무상태표', 'D36', 'D', '580,000')}
    <div class="demo-ne"><b>≠</b><small>30,000<br>천 원</small></div>
    ${src('주석 12 차입금', 'E10', 'E', '550,000')}
  </div>
  <div class="demo-lab">추가 확인 일정 · 제출 기한까지</div>
  <ol class="demo-plan">
    <li><b>1/13</b>차입금 명세서·약정서 요청<small>회사 재무팀</small></li>
    <li><b>1/14</b>만기별 유동성 대체 대조<small>담당 회계사</small></li>
    <li class="key"><b>1/15</b>책임자 검토 2시간 확보<small>파트너 · 표 정리 시간에서 전환</small></li>
    <li class="end"><b>1/16</b>결산 제출 기한<small>회사 제시 일정</small></li>
  </ol>
</div>
</div>`;
}
const reveal = (title, inner) => `<details class="reveal"><summary>${title}</summary><div class="reveal-in">${inner}</div></details>`;
const ev = (label, inner) => `<details class="ev"><summary>📎 ${label}</summary><div class="ev-in">${inner}</div></details>`;
const ai = inner => `<div class="ai"><span class="ai-lab">AI</span><div>${inner}</div></div>`;
const ask = s => `<div class="ask-ai"><span>AI에게</span><p>${s}</p></div>`;
const draft = (lab, s, caret) => `<div class="draft"><span class="lab">${lab}</span><p>${s}${caret ? '<i class="caret"></i>' : ''}</p></div>`;
/* 메일 창: mail('제목', '보낸 사람', '본문', { addr, to, cc, date, att: ['파일명'], tag: '초안', ext: true }) */
const mail = (subj, from, s, o = {}) => {
  const ini = from.replace(/[^가-힣A-Za-z]/g, '').slice(0, 1) || '✉';
  return `<div class="mail${o.tag ? ' is-draft' : ''}">
<div class="mail-tool"><span>받은편지함</span>${o.tag ? `<em>${o.tag}</em>` : ''}${o.ext ? '<i>외부 메일</i>' : ''}<span class="mail-date">${o.date || ''}</span></div>
<div class="mail-subj">${subj}</div>
<div class="mail-hd"><span class="mail-av${o.ext ? ' ext' : ''}">${ini}</span><div class="mail-who"><b>${from}</b>${o.addr ? `<span>&lt;${o.addr}&gt;</span>` : ''}
<small>받는 사람: ${o.to || '나'}${o.cc ? ` · 참조: ${o.cc}` : ''}</small></div></div>
<div class="mail-bd">${s}</div>
${o.att ? `<div class="mail-att">${o.att.map(a => { const k = /\.xlsx?$/.test(a) ? 'x' : /\.pdf$/.test(a) ? 'p' : 'd'; return `<span><b class="${k}">${k.toUpperCase()}</b>${a}</span>`; }).join('')}</div>` : ''}
</div>`;
};
const note = s => `<p class="note">${s}</p>`;
/* 갈림길 아래 문구 — 정답이 정해진 문제가 아니라는 것 */
const NO_ANSWER = '<b>이 갈림길에는 정답이 없습니다.</b><br>어느 쪽을 골라도 얻는 것이 있고, 내려놓는 것이 있습니다.';
const todo = s => `<p class="todo">✎ ${s}</p>`;

window.GAME = {
  W: 400,
  H: 2200,

  bands: [
    { y0: 0,    y1: 160,  label: '프롤로그' },
    { y0: 160,  y1: 720,  label: '1막 · 속도' },
    { y0: 720,  y1: 1390, label: '2막 · 변화' },
    { y0: 1390, y1: 1880, label: '3막 · 의문' },
    { y0: 1880, y1: 2200, label: '결말' }
  ],

  /* 용어 풀이 — t('용어')로 쓴 말을 누르면 뜹니다 */
  glossary: {
    '합리적 확신': '재무제표에 중요한 잘못이 없다는 높은 수준의 확신. 절대적인 보증은 아니다.',
    '감사보고서': '감사인이 재무제표에 대한 의견을 밝히고 이름을 쓰는 보고서.',
    '대사': '두 자료의 숫자가 서로 맞는지 하나씩 맞춰 보는 일.',
    '재무상태표': '회사가 결산일에 가진 자산·부채·자본을 정리한 표.',
    '주석': '재무제표 숫자의 내역과 근거를 풀어 쓴 설명. 본문 숫자와 맞아야 한다.',
    '차입금': '회사가 빌린 돈. 1년 안에 갚을 몫은 유동, 그 뒤에 갚을 몫은 비유동으로 나눈다.',
    '셀 주소': '엑셀에서 칸의 위치. D36은 D열 36번째 줄이다.',
    '감사인 선임': '회사가 자기 재무제표를 감사할 회계법인을 고르는 일.',
    '수임': '감사 일을 맡는 것.',
    '증빙': '숫자가 맞다는 것을 보여 주는 원래 자료. 계약서, 명세서 같은 것.',
    '분개 테스트': '1년 동안 기록된 전표 가운데 위험해 보이는 것을 골라, 증빙과 맞춰 보는 감사 절차.',
    '단수차이': '반올림이나 단위를 줄이는 과정에서 생기는 작은 차이. 오류가 아닐 수 있다.',
    '표시 단위': '재무제표 숫자를 적는 단위. 예: 천 원.',
    '조서': '감사인이 무엇을 확인했고 어떻게 판단했는지 남기는 작업 기록. 감사조서.',
    '세전이익': '법인세를 빼기 전의 이익. 정식 이름은 법인세비용차감전순이익.',
    '이연법인세': '장부에 이익·비용을 넣는 해와 실제로 세금을 내는 해가 다를 때, 그 차이만큼 나중에 더 내거나 덜 낼 세금을 미리 맞춰 두는 금액.',
    '세무조정': '회계 장부의 이익을 세법 기준으로 고치는 일. 세법이 비용으로 인정하지 않는 것은 더하고, 세금을 매기지 않는 수익은 뺀다.',
    '매출차감': '반품·할인처럼 매출에서 빼야 하는 금액.',
    '검토표': '찾은 차이와 근거, 회사에 요청할 내용을 정리한 표.',
    '인차지': '감사 현장의 실무 책임자. 팀원의 조서를 검토하고 회사와 일정을 맞춘다.',
    '총매출': '반품·할인을 빼기 전, 판 금액 그대로의 매출.',
    '순매출': '총매출에서 반품·할인 같은 매출차감을 뺀 금액. 손익계산서의 매출액은 순매출로 적는다.',
    '품목 코드': '회사 장부에서 품목마다 붙이는 고유 번호. 이름표와 달리 거래마다 따라다녀서, 표를 옮기다 줄이 밀려도 바뀌지 않는다.',
    '유동성 대체': '갚을 날이 1년 안으로 다가온 장기 차입금을 비유동에서 유동으로 옮겨 적는 일.',
    '기간귀속': '매출과 비용을 맞는 해에 넣는 것. 물건을 12월에 넘겼으면 올해 매출, 1월에 넘겼으면 다음 해 매출이다.',
    '인수증': '물건을 받은 쪽이 받았다고 서명해 확인해 준 서류. 언제 넘겼는지를 보여 준다.'
  },

  /* 열어 볼 수 있는 파일 — 화면 시연용 가상 자료 */
  files: {
    bs: {
      title: '재무상태표', sub: '발췌 · 12월 31일 현재 · 단위 천 원',
      rows: [
        ['', '유동부채'],
        ['D21', '매입채무', '310,000'],
        ['D22', '유동성장기차입금', '1,600,000'],
        ['D23', '미지급금', '85,000'],
        ['', '비유동부채'],
        ['D36', '장기차입금', '2,400,000'],
        ['D37', '퇴직급여부채', '120,000']
      ]
    },
    note12: {
      title: '주석 12 차입금', sub: '12월 31일 현재 · 단위 천 원',
      rows: [['E9', '유동차입금', '1,800,000'], ['E10', '장기차입금', '2,400,000'], ['E11', '합계', '4,200,000']]
    },
    loan: {
      title: '차입금 명세서', sub: '㈜대한 제공 · 12월 31일 현재 · 단위 천 원',
      rows: [
        ['', '유동 — 1년 안에 갚을 돈'],
        ['F5', 'A은행 운전자금 · 만기 2027.06', '1,000,000'],
        ['F6', 'B은행 시설자금 중 1년 안 상환분', '600,000'],
        ['F7', 'C은행 일반자금 · 2026.12.20 조기상환 완료', '0'],
        ['F8', '유동 합계', '1,600,000'],
        ['', '비유동 — 1년 넘게 남은 돈'],
        ['F10', 'B은행 시설자금 · 만기 2029.03', '1,500,000'],
        ['F11', 'D은행 일반자금 · 만기 2028.09', '900,000'],
        ['F12', '비유동 합계', '2,400,000']
      ]
    },
    je: {
      title: '전표 · JE-26-41187', sub: '분개 테스트 원본 46,902행과 후속 전표 · 단위 천 원',
      rows: [
        ['J4', 'JE-26-41187 · 2026.12.31 · 외상매출금 / 매출', '300,000'],
        ['J5', 'JE-27-00112 · 2027.01.08 · 매출 / 외상매출금 (취소)', '(300,000)'],
        ['J6', '세금계산서 발행일', '2026.12.31']
      ]
    },
    shipw: {
      title: '출고·인수 기록', pending: '수령 대기', sub: '㈜대한 영업지원팀에 요청한 자료',
      items: ['출고일 (창고에서 나간 날)', '인수 확인일 (거래처가 받은 날)', '거래처 서명']
    },
    ship: {
      title: '출고·인수 기록', sub: '㈜대한 영업지원팀 제공 · JE-26-41187 관련',
      rows: [
        ['K4', '주문 접수', '2026.12.28'],
        ['K5', '출고일 (창고 출발)', '2027.01.03'],
        ['K6', '인수 확인일 (거래처 서명)', '2027.01.04'],
        ['K7', '금액 (천 원)', '300,000']
      ]
    },
    is: {
      title: '손익계산서', sub: '발췌 · 당기 · 단위 천 원',
      rows: [['D5', '매출액', '2,430,000'], ['D17', '법인세비용차감전순이익', '500,000'], ['D18', '법인세비용', '99,000'], ['D19', '당기순이익', '401,000']]
    },
    note19: {
      title: '주석 19 법인세', sub: '검토용 발췌 · 단위 천 원',
      rows: [['E8', '법인세비용 합계', '99,000']]
    },
    dtx: {
      title: '이연법인세 산출 명세', pending: '수령 대기', sub: '요청할 항목',
      items: ['당기법인세 비용 내역', '이연법인세 비용 내역', '산출 근거']
    },
    dtx2: {
      title: '법인세 산출 명세 (확정)', sub: '㈜대한 재무팀 제공 · 세무대리인 확정 · 단위 천 원',
      rows: [
        ['L4', '당기법인세 (세무조정 반영)', '106,000'],
        ['L5', '이연법인세 비용(이익)', '(14,000)'],
        ['L6', '법인세비용 합계 (확정)', '92,000'],
        ['L7', '장부에 적힌 법인세비용', '99,000'],
        ['L8', '차이 (장부가 많음)', '7,000']
      ]
    },
    code: {
      title: '품목별 매출원장', sub: '품목 코드 기준 · 당기 총매출 · 단위 천 원',
      rows: [['G5', 'SY-101 간장', '1,150,000'], ['G6', 'SC-201 조미료', '720,000'], ['G7', 'OL-301 식용유', '640,000']]
    },
    ret: {
      title: '반품·할인 내역', sub: '조미료(SC-201) · 당기 · 단위 천 원',
      rows: [['H4', '총매출', '720,000'], ['H5', '반품', '(50,000)'], ['H6', '판매장려금·할인', '(30,000)'], ['H7', '순매출 (차감 후)', '640,000']]
    },
    sales: {
      title: '주석 24 품목별 매출', sub: '당기 · 단위 천 원',
      rows: [['F13', '간장', '1,150,000'], ['F14', '조미료', '720,000'], ['F15', '식용유', '640,000'], ['F16', '합계', '2,510,000']]
    }
  },

  nodes: {
    p0: {
      kind: 'scene', x: 200, y: 100, label: '서명란', ref: 'P-0', act: '프롤로그',
      next: 'a1', btn: '감사를 시작한다',
      html: `<h1>합리적 확신</h1>
<p>감사인은 재무제표가 중요성의 관점에서 공정하게 표시되어 있는지에 대해 <b>${t('합리적 확신')}</b>을 얻는다.</p>
<p>그리고 그 아래에 자기 이름을 쓴다.</p>
${media(1, '빈 감사보고서 서명란 클로즈업', 'assets/sign.jpg')}
<div class="goal"><span class="lab">이 게임의 목표</span>
<p>1년 뒤, 감사보고서의 <b>작성자 서명란</b>에 당신의 이름을 쓴다.</p>
<p>그 이름 아래의 숫자를 당신이 <b>얼마나 직접 설명할 수 있는지</b>가 결말을 정한다.</p></div>
${PG}
<h2>시작하기 전에 — 주요 정보</h2>
<table class="brief">
<tr><th>나</th><td>이제 막 업무를 시작한 <b>주니어 회계사</b>.</td></tr>
<tr><th>소속</th><td>${FIRM} 감사3본부</td></tr>
<tr><th>맡은 일</th><td><b>㈜대한</b>(식품 제조) FY2026 결산 감사 — 재무제표와 주석의 숫자가 맞는지 확인한다.</td></tr>
<tr><th>플레이</th><td>약 25분 · 선택에 따라 결말이 바뀐다.</td></tr>
</table>
<p class="sub-h">함께 일하는 사람</p>
<div class="cast">
${cast('동료', 'AI 활용 능력이 뛰어난 동료', '회계 업무에서 두각을 나타낸다. 물어보면 화면을 같이 보며 알려 준다.')}
${cast('선배', `${t('인차지')} 회계사`, '현장 책임자. 내 조서를 검토하고, 회사와 일정을 맞춘다.')}
${cast('팀장', '감사팀장', '새 고객 수임, 보수, 인력 배정을 책임진다.')}
</div>
<p class="sub-h">화면 쓰는 법</p>
<ol class="guide">
<li><b>지도</b><span>파란 점이 나다. 위쪽 도착 안내를 누르면 그 장소의 조서가 열린다.</span></li>
<li><b>조서</b><span>읽고, 엑셀 시트를 열어 숫자를 직접 맞춘다. 파란 셀 주소(예: <span class="cell-demo">D36</span>)를 누르면 그 행으로 간다.</span></li>
<li><b>용어</b><span>점선 밑줄 친 말(${t('대사')} · ${t('주석')} · ${t('조서')})을 누르면 뜻이 나온다.</span></li>
<li><b>AI 창</b><span>입력된 요청을 확인하고 <b>보내기</b>를 누르면 AI의 답이 온다.</span></li>
<li><b>갈림길</b><span>주황 표지. 두 경로 중 하나를 고른다. 끝까지 간 뒤에는 갈림길로 되돌아가 다른 결말도 볼 수 있다.</span></li>
</ol>
<p class="warn">모든 조서의 작성자란에는 당신의 이름이 들어간다. <b>이름은 곧 책임이다.</b></p>`
    },

    /* ---------------- 1막 · 속도 ---------------- */
    a1: {
      kind: 'scene', x: 110, y: 220, label: '첫 주, 차입금 대사', ref: 'A-1', act: '1막 · 속도',
      next: 'a2',
      /* 관객이 직접 차이를 찾아야 다음으로 넘어감 */
      task: {
        kind: 'find',
        title: '직접 대사하기',
        prompt: '두 파일을 번갈아 열고, <b>금액이 서로 다른 줄</b>을 재무상태표에서 하나, 주석에서 하나 찾아 누른다.',
        targets: ['bs:D22', 'note12:E9'],
        nope: {
          'bs:D36': '주석 E10과 같다. 2,400,000.',
          'note12:E10': '재무상태표 D36과 같다. 2,400,000.',
          'note12:E11': '합계 줄이다. 어느 항목에서 어긋나는지 찾아야 한다.',
          default: '차입금 줄이 아니다.'
        },
        hint: { after: 35, text: '힌트: 장기는 맞았다. 1년 안에 갚을 몫(유동)을 보자. 이름이 조금 달라도 같은 항목이다.' },
        skipAfter: 90,
        done: time => `찾았다. <b>1년 안에 갚을 차입금</b> 재무상태표 1,600,000 ↔ 주석 1,800,000, <b>200,000 차이</b>. 이름도 다르다(유동성장기차입금 ↔ 유동차입금). 걸린 시간 <b>${time}</b>.`
      },
      html: `<h2>1월, 결산 시즌</h2>
<p>업무를 시작한 첫 주. 내 첫 일은 ${t('차입금')} ${t('대사')}다. 재무상태표에 적힌 차입금과, 주석에 적힌 차입금이 같은지 한 줄씩 맞춰 본다.</p>
${memo('당기말 차입금이 주석이랑 맞나? 먼저 기준일이랑 단위부터.')}
${taskBox()}
${desk('bs', 'note12')}
${PG}
<h2>남은 계정이 아직 많다</h2>
<p>차입금 하나에 이만큼 걸렸다. 매입채무, 미지급금, 퇴직급여부채… 남은 계정이 수십 개다.</p>
<p>옆자리 동료들은 다 AI를 쓴다고 했다. 나도 같은 파일을 올려 본다. 그런데 뭐라고 써야 할지 모르겠다.</p>
${chat({
  files: ['재무상태표_FY2026.xlsx', '주석_FY2026.docx'],
  prompt: '틀린 데 찾아 줘',
  reply: `${fic()}<p>첨부하신 자료를 검토한 결과, 다음과 같은 사항이 확인되었습니다.</p>
<ol class="ai-list">
<li>차입금 관련 금액이 문서 간 일치하지 않는 부분이 있는 것으로 보입니다. 확인이 필요합니다.</li>
<li>일부 항목에서 1천 원 단위 차이가 발견되었습니다. 정정을 권장합니다.</li>
<li>계정과목 명칭이 문서마다 다를 수 있습니다. (예: 유동성장기차입금 / 유동차입금)</li>
<li>주석의 합계 금액을 다시 검토하시기 바랍니다.</li>
<li>표시 단위(원 / 천 원)가 일관되게 적용되었는지 확인하십시오.</li>
<li>전기 금액과의 비교 공시가 충분한지 검토가 필요합니다.</li>
<li>차입금의 이자율 및 담보 제공 내역 공시가 빠졌을 가능성이 있습니다.</li>
<li>퇴직급여부채 주석 내용의 적정성을 확인하시기 바랍니다.</li>
<li>매입채무 관련 공시가 충분한지 검토하시기 바랍니다.</li>
<li>기타 오탈자 및 서식 불일치가 있을 수 있습니다.</li>
</ol>
<p>위 사항들을 종합적으로 검토하신 후 필요한 수정을 진행하시기 바랍니다.</p>`,
  after: `<p>지적이 열 개나 돌아왔다. 그런데 읽을수록 막막하다. <b>무엇과 무엇을 비교한 건지</b>, <b>어느 파일 몇 번째 줄</b>인지가 하나도 없다.</p>
${memo('1번, 차입금이 어디가 안 맞는다는 거지? 재무상태표 몇 행이랑 주석 몇 행? 2번 1천 원은 어느 줄이야? 진짜 틀린 거야, 반올림 때문이야?')}
<p>다시 물어보고 싶은데, 뭐라고 물어야 더 나은 답이 나오는지 모르겠다. 결국 엑셀을 다시 켠다. 지적 열 개를 자료에서 하나씩 찾아, 맞는 말인지 확인한다.</p>
${worklog([
  ['09:10', 'AI에 파일 두 개를 올리고 “틀린 데 찾아 줘”'],
  ['09:11', '지적 10개가 돌아옴 · <b>1분</b>'],
  ['09:12 – 10:05', '지적 10개를 엑셀에서 하나씩 찾아 확인 · <b>53분</b>', 'slow'],
  ['10:05', '실제로 고칠 것: 차입금 1건 — <b>아까 내가 직접 찾은 바로 그 줄</b>', 'hit']
])}
${memo('AI를 썼는데도 결국 내가 처음부터 다 확인했네. 혼자 할 때랑 걸린 시간이 거의 같아.')}
<p>AI를 쓴다고 일이 저절로 빨라지는 게 아니었다. <b>무엇을 어떻게 물어야 하는지 모르면, 확인할 거리만 늘어난다.</b></p>`
})}`
    },

    a2: {
      kind: 'scene', x: 280, y: 330, label: '동료의 AI 결과', ref: 'A-2', act: '1막 · 속도',
      next: 'a3',
      html: s => `<h2>옆자리 동료</h2>
${msg('동료', '차입금 대사 끝났어요?')}
${msg('나', '생각보다 오래 걸리네요..', true)}
${msg('동료', '그래요? 저도 같은 파일 해 봤는데, 금방 끝나긴 했거든요!')}
${msg('나', '그래요...?', true)}
${msg('동료', '저는 AI한테 이렇게 물어봤어요. 화면 보여 드릴게요.')}
${chat({
  who: '동료',
  title: 'AI 어시스턴트',
  files: ['재무상태표_FY2026.xlsx', '주석_FY2026.docx'],
  prompt: '[역할] 너는 회계법인의 외부감사인이야. 재무상태표와 주석의 숫자가 서로 맞는지 대사하고 있어.\n[자료] 첨부 1: 재무상태표_FY2026.xlsx (C열 계정명, D열 금액)\n        첨부 2: 주석_FY2026.docx 중 “주석 12 차입금” 표\n[할 일] 재무상태표의 유동성장기차입금·장기차입금을 주석 12의 같은 항목과 대사해 줘.\n[기준] ① 당기말(2026.12.31) 금액끼리만 비교 ② 단위는 천 원 ③ 1천 원 이하 차이는 반올림 차이로 따로 표시 ④ 계정명이 달라도 같은 항목이면 묶어서 비교 (예: 유동성장기차입금 = 유동차입금)\n[답의 모양] ① 대사표: 항목 / 재무상태표 셀·금액 / 주석 셀·금액 / 차이 ② 차이가 난 항목은 가능한 원인 2~3가지\n[추가] 어느 쪽 숫자가 맞는지 판단하려면 회사에 어떤 자료를 더 요청해야 하는지, 그 자료에서 무엇을 확인하면 되는지 알려 줘.\n[주의] 첨부 자료에 없는 숫자는 만들지 말고, 추측은 “추정”이라고 표시해 줘.',
  reply: `<p>당기말 기준으로 차입금 2개 항목을 대사했습니다. 차이는 <b>1건</b>입니다. 재무상태표의 ‘유동성장기차입금’과 주석의 ‘유동차입금’은 같은 항목으로 보고 묶어 비교했습니다.</p>
<table class="ai-tbl"><tr><th>항목</th><th>재무상태표</th><th>주석 12</th><th class="n">차이</th></tr>
<tr class="bad"><td>1년 안에 갚을 차입금</td><td>${cell('bs:D22', '1,600,000')}</td><td>${cell('note12:E9', '1,800,000')}</td><td class="n">200,000</td></tr>
<tr><td>장기차입금</td><td>${cell('bs:D36', '2,400,000')}</td><td>${cell('note12:E10', '2,400,000')}</td><td class="n">0</td></tr></table>
<p><b>가능한 원인 (추정)</b></p>
<ul class="ai-ul"><li>결산일 가까이 갚은 차입금이 주석을 만들 때 빠지지 않았을 수 있습니다.</li>
<li>1년 안에 갚을 몫을 유동으로 옮기는 처리(${t('유동성 대체')})가 두 문서에 다르게 반영됐을 수 있습니다.</li>
<li>단순 입력 오류일 수 있습니다.</li></ul>
<p><b>계정명</b> 같은 항목인데 이름이 다릅니다. 재무상태표 이름으로 통일할 것을 권합니다.</p>
<p><b>더 필요한 자료</b> — 이 두 자료만으로는 <b>어느 쪽이 맞는지 알 수 없습니다.</b> 둘 다 회사가 만든 숫자이기 때문입니다. 회사의 <b>차입금 명세서</b>(은행별 잔액과 만기)를 받아 비교하세요.</p>
<ul class="ai-ul"><li>명세서에서 1년 안에 갚을 차입금 합계가 <b>1,600,000</b>이면 → 재무상태표가 맞습니다. <b>주석</b>을 고쳐야 합니다.</li>
<li><b>1,800,000</b>이면 → 주석이 맞습니다. <b>재무상태표</b>를 확인해야 합니다.</li>
<li>둘 다 아니면 → 원장과 약정서까지 확인해야 합니다.</li></ul>`,
  after: `${msg('나', '와… 이렇게 요청하는 거구나. 무슨 역할인지, 뭘 비교할지, 어떤 기준으로 볼지, 답을 어떤 모양으로 받을지까지 다 정해 주는 거네요.', true)}
${msg('동료', '저도 처음엔 “틀린 데 찾아 줘”라고만 했어요. 그러면 확인할 게 더 많아지더라고요.')}
<div class="pcompare">
<div class="pc-col"><span class="lab">내 요청</span><pre>틀린 데 찾아 줘</pre><p class="pc-res no">지적 10개 · 셀 주소 없음 · 무엇을 비교했는지 모름</p></div>
<div class="pc-col good"><span class="lab">동료의 요청</span><pre>역할 · 자료 위치(파일·열)
할 일 · 기준(기준일·단위·반올림·계정명)
답의 모양(대사표·원인)
더 필요한 자료 · 추측 표시</pre><p class="pc-res ok">차이 1건 · 셀 주소 4개 · 원인 후보 · 다음에 받을 자료까지</p></div>
</div>
<p>아까 내가 열었던 바로 그 파일이다. AI가 짚은 칸을 표시해 보니 한눈에 들어온다.</p>
${deskMark(['bs', 'note12'], ['bs:D36', 'note12:E10'], ['bs:D22', 'note12:E9'])}
<p class="mk-legend"><i class="mk-ok"></i>AI가 비교한 칸 · 일치 <i class="mk-no"></i>AI가 짚은 차이</p>
${memo('같은 AI, 같은 파일인데 묻는 사람에 따라 답이 이렇게 다르구나. 나도 제대로 공부해야겠다.')}`
})}
${PG}
<h2>어느 쪽을 고쳐야 할까</h2>
<p>동료는 AI가 알려 준 대로 회사에 <b>차입금 명세서</b>를 요청했다. 오후에 답장이 왔다.</p>
${mail('[회신] FY2026 차입금 명세서 송부', '㈜대한 재무팀', `<p>안녕하세요. 요청하신 FY2026 차입금 명세서(은행별 잔액·만기)를 첨부합니다.</p><p class="sig">㈜대한 재무팀 드림</p>`, { addr: 'finance@daehan.example', to: '동료', date: '2027. 1. 7. (목) 14:20', ext: true, att: ['차입금명세서_FY2026.xlsx'] })}
${desk('loan', 'note12')}
<p>동료는 AI와 함께 명세서를 하나씩 확인한다. 나는 옆에서 순서를 받아 적는다.</p>
<ol class="howto">
<li><b>1년 안에 갚을 차입금만 더한다.</b> ${cell('loan:F5', '1,000,000')} + ${cell('loan:F6', '600,000')} + ${cell('loan:F7', '0')} = <b>1,600,000</b></li>
<li><b>재무상태표와 비교한다.</b> 재무상태표 ${cell('bs:D22', '1,600,000')}과 같다 → <b>재무상태표가 맞다.</b></li>
<li><b>주석에 남은 줄을 찾는다.</b> 명세서의 C은행 차입금 200,000은 <b>2026년 12월 20일</b>에 미리 갚아서 잔액이 0이다. 결산일 직전에 갚은 돈이 주석에는 그대로 남아 있었다. AI가 첫 번째로 꼽은 원인이다.</li>
<li><b>결론</b> 주석 12의 ${cell('note12:E9', '유동차입금 1,800,000')} → <b>1,600,000</b>으로 고치고, 이름도 재무상태표에 맞춰 ‘유동성장기차입금’으로 통일해 달라고 요청한다.</li>
</ol>
${msg('동료', '선배님, 차입금 차이 원인 찾았어요. 12월 20일에 조기상환한 C은행 200,000이 주석에서 안 빠졌어요. 명세서랑 대조한 표 올려 뒀습니다.')}
${msg('선배', '차이만 찾은 게 아니라 원인까지 확인했네요. 회사에 이대로 전달할게요. 잘했어요!')}
${mail('RE: [수정 요청] 주석 12 차입금', '㈜대한 재무팀', `<p>말씀하신 대로 확인해 보니, 12월 20일 C은행 조기상환분이 주석 작성 때 반영되지 않았습니다. 계정명도 재무상태표와 맞췄습니다.</p><p>원인까지 정리해 주셔서 빠르게 고칠 수 있었습니다. 수정본 첨부드립니다. 감사합니다.</p><p class="sig">㈜대한 재무팀 드림</p>`, { addr: 'finance@daehan.example', to: '동료', cc: '선배', date: '2027. 1. 7. (목) 17:05', ext: true, att: ['주석12_차입금_수정본.docx'] })}
${memo('동료는 차이를 “찾은” 데서 끝나지 않고, “왜 틀렸는지”까지 설명했어. 그럴 시간이 있었던 거야.')}
${PG}
<h2>시간은 어디로 갔나</h2>
<p>1월 내내 나는 주석 전체를 엑셀로 맞췄다. 오류 여섯 곳을 모두 찾았다. 다만 <b>약 60분</b>이 걸렸다. 같은 주석에서 동료의 AI는 같은 여섯 곳을 <b>2분 16초</b> 만에 찾았다.</p>
<div class="errlist"><span class="lab">주석 전체에서 찾은 오류 내역 <small>· 항목은 이야기에 맞게 바꿈</small></span>
<table>
<tr><th>#</th><th>오류 내역</th><th>위치</th><th class="n">나</th><th class="n">AI</th></tr>
<tr><td>1</td><td>1년 안에 갚을 차입금 금액 불일치 (1,600,000 ↔ 1,800,000)</td><td>주석 12</td><td class="n">14분</td><td class="n ok">31초</td></tr>
<tr><td>2</td><td>계정명 불일치 (유동성장기차입금 ↔ 유동차입금)</td><td>주석 12</td><td class="n">6분</td><td class="n ok">12초</td></tr>
<tr><td>3</td><td>매출채권에서 대손충당금 차감 표시 누락</td><td>주석 7</td><td class="n">9분</td><td class="n ok">22초</td></tr>
<tr><td>4</td><td>법인세비용 구성 내역의 합계 불일치</td><td>주석 19</td><td class="n">12분</td><td class="n ok">28초</td></tr>
<tr><td>5</td><td>품목별 매출 합계 ≠ 손익계산서 매출액 (80,000 차이)</td><td>주석 24</td><td class="n">11분</td><td class="n ok">25초</td></tr>
<tr><td>6</td><td>전기 금액 단위 오기 (원 ↔ 천 원)</td><td>주석 12</td><td class="n">8분</td><td class="n ok">18초</td></tr>
<tr class="sum"><td></td><td><b>합계</b></td><td></td><td class="n"><b>약 60분</b></td><td class="n"><b>2분 16초</b></td></tr>
</table></div>
${msg('나', s.time('a1') ? `차입금 한 줄에만 ${s.time('a1')}… 여섯 곳을 다 찾긴 찾았는데, 한 시간이 그냥 갔네.` : '여섯 곳을 다 찾긴 찾았는데, 한 시간이 그냥 갔네.', true)}
<p>동료는 남은 시간으로 명세서를 받고, 원인을 찾고, 선배와 회사에 설명했다. 나는 그 시간에 아직 표를 맞추고 있었다.</p>
<p class="oneline"><b>한 줄 요약</b> 오류를 <b>찾는</b> 결과는 여섯 곳 모두 사람과 AI가 같았다. 다른 것은 시간이다. AI가 아껴 준 약 58분을 <b>“왜 틀렸는지 확인하는 데”</b> 쓸 수 있느냐가 차이를 만든다.</p>`
    },

    a3: {
      kind: 'scene', x: 140, y: 440, label: '경쟁 법인의 시연', ref: 'A-3', act: '1막 · 속도',
      next: 'a4',
      html: `<h2>격차는 사람 사이에서, 법인 사이로 더 커져 갔다</h2>
<p>${CO}가 올해 감사를 맡길 회계법인을 새로 고른다. 이것을 ${t('감사인 선임')}이라고 한다. 우리 ${FIRM}도 후보로 참여했다.</p>
<p>${CO}는 모든 후보 회계법인에 <b>똑같은 예시 자료</b>(재무제표와 주석)와 <b>똑같은 제출 기한</b>을 주었다. “이 자료를 어떻게 검토할지 보여 달라”는 것이다.</p>
<p>경쟁 후보인 ${RIVAL}은 AI로 재무제표와 주석을 대사했다. 금액이 다른 두 셀을 자료에서 바로 찾아 화면에 띄웠다.</p>
<div class="demo-wrap">${demo()}</div>
<div class="say-gap">${msg(RIVAL, '대사할 때 걸리던 시간을 AI를 통해 효율화하여, 이렇게 소요시간을 낮출 수 있습니다.')}</div>
<div class="bid"><span class="lab">제안 비교</span>
<table>
<tr><th></th><th class="n">${FIRM}</th><th class="n">${RIVAL}</th></tr>
<tr><td>예상 감사 시간</td><td class="n">1,200시간</td><td class="n win">900시간</td></tr>
<tr><td>표·대사 정리에 드는 시간</td><td class="n">380시간</td><td class="n win">90시간</td></tr>
<tr><td>책임자 검토 시간</td><td class="n">60시간</td><td class="n win">80시간</td></tr>
<tr class="fee"><td>감사 보수</td><td class="n">1억 8,000만 원</td><td class="n win">1억 4,000만 원</td></tr>
</table>
<p>시간은 덜 쓰고, 보수는 낮고, 그런데 <b>책임자 검토 시간은 오히려 더 많다.</b></p></div>
<div class="say-gap">${msg(RIVAL, 'AI를 활용해서 전체 시간을 줄이면서도, 검토 시간은 오히려 늘려서 꼼꼼하게 보겠습니다.')}</div>
${PG}
<h2>선임 결과</h2>
<p>일주일 뒤 결과가 나왔다.</p>
${mail(`[${CO}] 2027 사업연도 외부감사인 선임 결과 안내`, `${CO} 감사위원회 사무국`, `<p>안녕하십니까. ${CO} 감사위원회 사무국입니다.</p>
<p>2027 사업연도 외부감사인 선임과 관련하여 제안서와 시연 자료를 준비해 주신 ${FIRM}에 감사드립니다.</p>
<p>감사위원회는 1월 19일 회의에서 각 법인의 감사 계획, 결산 일정 안의 검토 범위, 감사보수를 종합하여 검토하였습니다. 그 결과 아쉽게도 이번에는 <b>다른 회계법인을 외부감사인으로 선임</b>하기로 결정하였음을 알려 드립니다.</p>
<p>참고로, 선정된 법인은 <b>더 낮은 감사보수</b>를 제시하면서도, 제출 기한 안에 차이 항목과 해당 셀 위치를 함께 제시하고 추가 증빙 확인 일정을 구체적으로 제안하였다는 점이 고려되었습니다.</p>
<p>귀 법인의 노고에 다시 한 번 감사드리며, 다음 기회에 함께할 수 있기를 바랍니다.</p>
<p class="sig">${CO} 감사위원회 사무국 드림<br><small>본 메일은 발신 전용입니다. 문의는 재무팀으로 연락 바랍니다.</small></p>`, { addr: 'audit-committee@saebom.example', to: `${FIRM} 감사3본부 제안팀`, cc: '담당 파트너', date: '2027. 1. 20. (수) 17:42', ext: true })}`
    },

    a4: {
      kind: 'fork', q: '갈림길 1', x: 240, y: 550, label: '얼마 뒤', ref: 'A-4', act: '1막 · 속도',
      /* 이 갈림길은 결말을 바꾸지 않는다: 어느 길로 가도 결국 AI를 배우게 된다 */
      converge: '이 갈림길은 결말을 바꾸지 않는다. 어느 길로 가도, 결국 같은 자리에서 만난다.',
      choices: [
        { text: '동료에게 배우자.', to: 'b1', v: 0,
          pros: ['표 맞추는 시간이 줄어, 원인을 확인할 시간이 생길 수 있다', '팀이 일하는 방식에 빨리 올라탄다'],
          cons: ['아직은 AI 답이 맞는지 가려낼 눈이 없을 수 있다', '빨라진 만큼 더 많은 일이 들어올 수 있다'] },
        { text: '아직은 내가 손으로 해볼래.', to: 'af', v: 0,
          pros: ['모든 숫자를 내 손으로 확인한다. 설명할 수 있다', '자료를 읽는 감각이 쌓인다'],
          cons: ['느리다. 오늘 일이 내일로 밀려서 야근을 한다', '원인을 확인할 시간이 충분하지 못하다'] }
      ],
      noRoute: true,
      choiceNote: NO_ANSWER,
      html: `<h2>얼마 뒤</h2>
<p>${RIVAL}이 새 고객을 여럿 맡아 팀을 늘렸다는 소식이 들린다. 우리 본부 채널에는 짧은 공지 하나가 올라온다. “${CO} 제안 건, 고생 많으셨습니다.”</p>
${msg('선배', '하… 보수가 낮아서만 진 게 아니에요. 같은 기한 안에서 “확인할 시간”을 더 만든 쪽이 이긴 거예요.')}
${msg('선배', '그 제안서, 저도 주말 내내 붙잡고 있었는데… 좀 허탈하네요. ㅠㅠ')}
${msg('동료', '저도 시연 자료 만들면서 우리 쪽이 더 꼼꼼하다고 생각했거든요. 근데 꼼꼼함은 화면에 안 보이더라고요. ㅠㅠ')}
${msg('나', '저는… 그 대사표 한 줄 맞추는 데 반나절을 썼어요. 제 시간이 제안서 단가에 그대로 들어갔겠죠. ㅠㅠ', true)}
<p>자리로 돌아와 모니터를 본다. 1월 내내 맞춘 엑셀 파일이 그대로 열려 있다. 노랗게 칠한 칸이 여기저기 남아 있다.</p>
${memo('내가 느려서 문제였던 걸까.. 그래도… 꼼꼼하게 봐야 하는 부분은 원래 시간을 들여야 하는 것 아닐까?')}
${memo('AI가 찾아 준 숫자를 내가 다시 다 확인해야 한다면, 그게 정말 빠른 걸까? 하지만 이대로라면 속도는 다른 사람들에 비해 점점 차이날거야..')}
${memo('내가 신뢰할 수 있는지 확인하기 위해서 최선을 다했는데.. 다들 하는 것처럼 AI로 쉬운 길을 간다면 나중에 AI 없이는 아무것도 못하게 되는 것 아닐까...')}
<p>내일도 결산 자료가 쌓여 있다. 어떻게 할까?</p>`
    },

    af: {
      kind: 'scene', x: 340, y: 650, label: '엑셀로 끝까지', ref: 'A-5', act: '1막 · 속도',
      next: 'b1', btn: '동료에게 배우러 간다',
      html: `<h2>엑셀에서 하나씩</h2>
<p>오늘도 익숙한 방식으로 간다. 합계 하나, 대사 하나. 맞지 않는 칸에는 노란색을 칠한다. 정신을 차려 보니 새벽 3시다.</p>
${media('xl', '새벽 3시, 노란 칸이 칠해진 엑셀 화면', 'assets/night-excel.jpg')}
<p>남은 계정을 다 맞춘 건 다음 날 오후였다. 동료는 같은 시간에 명세서까지 받아 정리를 끝냈다.</p>
${memo('내 손으로 하나하나 검증했어. 모든 숫자를 확신할 수 있어.')}
${memo('그렇지만…')}
${memo('나는 AI를 활용하지 <b class="k">않는</b> 걸까,<br>활용하지 <b class="k">못하는</b> 걸까?')}
${memo('반드시 내가 하나하나 다 확인하는 게 맞는 것만은 아닐지도 몰라. 조금 더 효율적으로 하는 게, 때로는 더 큰 확신을 줄 수 있을지도.')}`
    },

    /* ---------------- 2막 · 변화 ---------------- */
    b1: {
      kind: 'scene', x: 120, y: 780, label: '밤마다 늘어나는 조건', ref: 'B-1', act: '2막 · 변화',
      next: 'b2',
      html: s => `<h2>밤마다, 묻는 법을 배운다</h2>
${s.went('af') ? `${msg('나', '어제 그거, AI한테 어떻게 물어본 거예요? 저도 제대로 배우고 싶어요.', true)}
${msg('동료', '그럼요. 이리 와 봐요, 화면 같이 봐요. 처음엔 다들 막막해요.')}
${media('teach', '동료가 모니터를 가리키며 비교 기준 쓰는 법을 알려 주는 모습', 'assets/teach.jpg')}
${msg('동료', '보세요. AI한테 “찾아 줘”가 아니라 “이거랑 이거를, 이 기준으로 비교해서, 이 모양으로 줘”라고 하는 거예요. 그다음 확인은 우리가 하고요.')}` : ''}
<p>${s.went('af') ? '하루를 돌아왔지만, 결국 같은 자리에 앉았다. 늦게 배운 만큼, 밤이 길다.' : '그날 바로 동료 옆에 앉았다.'} 동료가 화면을 같이 보며 알려 준 것을 노트에 옮긴다. 퇴근한 뒤에도 같은 파일을 열고, 물어보고, 답을 자료와 맞춰 본다.</p>
${media('learn', '새벽 1시, 노트에 좋은 요청의 조건을 적으며 AI 답을 자료와 맞춰 보는 모습', 'assets/learn.jpg')}
<div class="lesson"><span class="lab">동료에게 배운 것 · 좋은 요청을 쓰는 법</span><ol>
<li><b>역할</b>을 먼저 정해 준다 <small>“너는 주석을 검토하는 외부감사인이야”</small></li>
<li><b>무엇과 무엇을</b> 비교할지 <small>재무상태표 ↔ 주석 12</small></li>
<li><b>자료가 어디에 있는지</b> <small>파일 이름, 시트, 몇 번째 열인지까지</small></li>
<li><b>언제 기준</b>인지 <small>당기말 2026.12.31, 전기 숫자와 섞지 않게</small></li></ol>
${reveal('나머지 7가지와 밤마다 덧붙인 것 펼쳐 보기', `<ol start="5">
<li><b>단위와 처리 기준</b> <small>천 원 단위, 반올림 차이는 따로</small></li>
<li><b>답의 모양</b> <small>표로, 셀 주소와 차이 금액까지</small></li>
<li><b>근거와 다음 할 일</b> <small>왜 그렇게 봤는지, 무엇을 더 확인할지</small></li>
<li><b>모르는 건 모른다고</b> 하게 한다 <small>자료에 없는 숫자는 만들지 말고, 추측은 “추정”이라고 표시</small></li>
<li><b>한 번에 다 맡기지 않는다</b> <small>대사 → 원인 → 요청 메일, 단계를 나눠서 묻는다</small></li>
<li><b>답은 자료에서 다시 연다</b> <small>AI가 짚은 셀을 내가 직접 열어 맞는지 본다</small></li>
<li><b>잘 된 요청은 저장한다</b> <small>고객과 기준만 바꿔 다시 쓴다</small></li></ol>
<div class="lesson-sub"><span class="lab">밤마다 써 보면서 덧붙인 것</span>
<p>· 같은 말이라도 <b>“찾아 줘”</b>보다 <b>“비교해서 표로 줘”</b>가 훨씬 확인하기 쉽다.</p>
<p>· AI가 자신 있게 말할수록, <b>셀 주소가 붙어 있는지</b> 먼저 본다.</p>
<p>· 답이 이상하면 AI를 탓하기 전에 <b>내 요청에 빠진 기준</b>이 없는지 본다.</p>
<p>· 아낀 시간은 다음 일을 더 받는 데가 아니라, <b>“왜 틀렸는지”</b>를 확인하는 데 쓴다.</p></div>`)}</div>
${memo('내가 활용할 강력한 도구가 하나 더 생긴 거야. 어떻게 하면 더 잘 쓸 수 있을지 열심히 배워 보겠어!')}
${PG}
<h2>1천 원 차이, 두 가지로 물었다</h2>
<p>2월, 새 고객 주석을 검토하다가 매출채권에서 <b>1천 원 차이</b>를 발견한다. 재무상태표는 2,345,678, 주석은 2,345,679(천 원). 이건 고쳐야 할 오류일까?</p>
${memo(`잠깐, 이건 ${t('표시 단위')}를 천 원으로 줄이면서 생긴 차이 아닌가?`)}
<p>같은 자료를 두고, AI에게 <b>두 가지 방식</b>으로 물어본다. 하나는 그냥 맡기는 방식, 다른 하나는 선배가 일하는 기준을 함께 알려 주는 방식이다.</p>
<div class="duel">
<div class="duel-col bad">
<div class="duel-hd"><span>방식 ①</span><b>그냥 맡기기</b></div>
<span class="lab">내가 보낸 요청</span>
<pre>첨부한 재무제표와 주석을 검토하고,
틀린 곳의 정정 요청 목록을 만들어 줘.</pre>
<span class="lab">AI의 답 ${fic()}</span>
<div class="duel-ans"><b>정정 요청 1건</b><p>매출채권: 주석 2,345,679 → 2,345,678로 수정 필요 (재무상태표와 1천 원 불일치)</p></div>
<p class="duel-v">✕ 반올림 때문에 생긴 1천 원을 <b>오류</b>로 잡았다</p>
<small>실험: 같은 과제 5번 중 <b>5번</b> 이렇게 답함</small>
</div>
<div class="duel-col good">
<div class="duel-hd"><span>방식 ②</span><b>기준을 알려 주기</b></div>
<span class="lab">내가 보낸 요청</span>
<pre>너는 주석을 검토하는 감사인이야.
- 비교: 재무상태표 ↔ 주석, 당기말 금액
- 단위: 천 원. 원 단위를 천 원으로
  반올림하며 생기는 ±1천 원 차이는
  '단수차이'로 보고 정정 요청에서 빼 줘.
- 정정 요청은 표로: 항목 / 셀 / 차이 / 근거</pre>
<span class="lab">AI의 답 ${fic()}</span>
<div class="duel-ans"><b>정정 요청 없음</b><p>매출채권 1천 원 차이는 천 원 단위로 반올림하면서 생긴 ${t('단수차이')}로 보여 정정 요청에서 제외했습니다.</p></div>
<p class="duel-v">✓ 1천 원을 <b>반올림 차이</b>로 걸러 냈다</p>
<small>실험: 같은 과제 5번 중 <b>0번</b> 오류로 지적</small>
</div>
</div>
<p>같은 1천 원인데, 한쪽은 “고쳐라”, 다른 쪽은 “고칠 게 아니다”라고 한다. <b>기준을 알려 주지 않으면 AI는 숫자가 다르다는 것만 본다.</b></p>
${PG}
<h2>입력을 고쳐 본다</h2>
<p>정답을 바로 받는 게 목표가 아니다. 같은 대화창에서, 내가 자료로 <b>설명할 수 있을 때까지</b> 요청을 고쳐 다시 묻는다.</p>
${retry([
  { label: '처음 그대로', ok: 'no',
    prompt: '첨부한 재무제표와 주석을 검토하고, 틀린 곳의 정정 요청 목록을 만들어 줘.',
    reply: `${fic()}<p>첨부 자료를 검토한 결과, 아래 <b>3건</b>은 정정이 필요해 보입니다.</p>
<ol class="ai-list"><li><b>매출채권</b> — 재무상태표 2,345,678 / 주석 2,345,679. 1천 원 불일치 → 주석 수정 요청</li>
<li>계정명 불일치 (유동성장기차입금 / 유동차입금)</li><li>주석 7 합계 재검토 권장</li></ol>`,
    verdict: '반올림 차이를 오류로 잡았다',
    react: '1천 원도 오류라고? 그리고 어디랑 어디를 비교했는지가 안 보이네.' },
  { label: '단위를 알려 줌', ok: 'no',
    prompt: '참고로 표시 단위는 천 원이야. 이걸 감안해서 다시 봐 줘.',
    reply: `${fic()}<p>확인했습니다. 표시 단위가 천 원이더라도 매출채권에는 <b>1천 원 차이</b>가 남아 있습니다. 주석 금액을 재무상태표에 맞게 수정하도록 요청하시는 것이 좋겠습니다.</p>`,
    verdict: '단위만으로는 부족하다',
    react: '단위만 알려 줘선 안 되는구나. 이 1천 원을 “어떻게 봐야 하는지”를 알려 줘야 해.' },
  { label: '처리 기준을 알려 줌', ok: 'half',
    prompt: '원 단위를 천 원으로 반올림하면서 생기는 ±1천 원 차이는 단수차이로 봐 줘. 정정 요청에서는 빼고, 참고로 따로 표시해 줘.',
    reply: `${fic()}<p>기준을 반영해 다시 정리했습니다.</p>
<p><b>정정 요청</b> 없음<br><b>참고 · 단수차이</b> 매출채권 1천 원 — 원 단위를 천 원으로 반올림하는 과정에서 생긴 차이로 보입니다.</p>`,
    verdict: '걸러 냈지만, 근거가 없다',
    react: '좋아, 따로 빠졌다. 그런데 왜 반올림 차이인지는 내가 확인할 방법이 없네.' },
  { label: '근거와 셀 주소를 요구함', ok: 'ok',
    prompt: '단수차이로 본 항목은 원 단위 금액이랑 셀 주소를 근거로 같이 보여 줘. 내가 파일에서 바로 확인할 수 있게.',
    reply: `${fic()}<p>근거를 덧붙입니다.</p>
<table class="ai-tbl"><tr><th>위치</th><th>계산</th><th class="n">천 원</th></tr>
<tr><td>재무상태표 D12</td><td>원 단위 합계 2,345,678,420원을 반올림</td><td class="n">2,345,678</td></tr>
<tr><td>주석 7 E14</td><td>항목별로 먼저 반올림한 뒤 더함</td><td class="n">2,345,679</td></tr></table>
<p><b>차이 원인</b> 반올림 순서 차이(1천 원). 금액 자체의 오류는 아닙니다.</p>`,
    verdict: '조서에 쓸 수 있다',
    react: '이제 셀을 열어서 내가 직접 설명할 수 있어. 이 정도면 조서에 쓸 수 있겠다.' }
], ['재무상태표_새고객.xlsx', '주석_새고객.docx'])}
${memo('AI가 맞았는지는 결국 내가 자료로 설명할 수 있느냐로 정해진다. 오늘은 네 번 고쳤다.')}`
    },

    b2: {
      kind: 'scene', x: 280, y: 890, label: '분개 테스트를 맡다', ref: 'B-2', act: '2막 · 변화',
      next: 'b3',
      html: `<h2>선배가 하던 분개 테스트를 맡다</h2>
${msg('선배', '이번 주 분개 테스트, 제가 하려다가 손을 못 댔어요. 한번 해 볼래요? 원래 사흘은 잡아야 하는 일이에요.')}
<p>${t('분개 테스트')}는 1년 동안 회사가 기록한 전표 가운데, 위험해 보이는 것을 추려 증빙과 맞춰 보는 일이다. ㈜대한의 전표는 <b>48,213건</b>. 예전 같으면 엑셀 필터를 수십 번 바꿔 가며 어디부터 봐야 할지 추리는 데만 이틀이 걸렸다.</p>
<p>이번에는 배운 대로 요청을 쓴다. 위험 기준은 감사팀이 정해 둔 것을 그대로 옮기고, AI에게는 <b>어디부터 볼지</b> 위험도 순으로 정리해 달라고 한다. 요청을 쓰는 데 15분이 걸렸다.</p>
${chat({
  files: ['총계정원장_전표_FY2026.csv (48,213건)'],
  prompt: '[역할] 너는 외부감사인이야. 분개 테스트(위험한 전표를 골라 증빙과 맞춰 보는 절차)를 돕고 있어.\n[자료] 첨부 CSV — 열: 전표번호, 기표일, 입력자, 차변계정, 대변계정, 금액, 적요\n[할 일] 아래 위험 기준에 비춰 전표를 위험도 순으로 정리해 줘. 감사 노력을 어디에 먼저 집중할지 정하려는 거야.\n[기준] ① 주말·공휴일에 기표된 전표\n        ② 12/31 전후 5일 안에 기표되고, 다음 달에 취소된 전표\n        ③ 1억 원 이상이면서 끝자리가 000,000으로 딱 떨어지는 금액\n        ④ 매출 계정의 상대 계정이 외상매출금·현금·예금이 아닌 전표\n        ⑤ 평소 전표를 입력하지 않는 사람(임원 등)이 입력한 전표\n[답의 모양] ① 기준별 건수 표 ② 전표 목록: 전표번호 / 기표일 / 금액 / 해당 기준 / CSV 원본 행 번호 ③ 기준이 여러 개 겹쳐 위험도가 높은 전표를 맨 위로\n[주의] 기준에 맞지 않는 전표는 넣지 말고, 애매하면 “확인 필요”로 따로 표시해 줘.',
  reply: `${fic()}<p>48,213건 가운데 기준에 해당하는 전표는 <b>37건</b>입니다(겹치는 전표는 한 번만 셌습니다). 겹치는 기준이 많은 순서, 곧 위험도가 높은 순서로 정리했습니다.</p>
<table class="ai-tbl"><tr><th>기준</th><th class="n">건수</th></tr>
<tr><td>① 주말·공휴일 기표</td><td class="n">9</td></tr><tr><td>② 결산일 전후 기표 후 취소</td><td class="n">6</td></tr>
<tr><td>③ 1억 원 이상 · 끝자리 000,000</td><td class="n">11</td></tr><tr><td>④ 매출의 상대 계정이 이례적</td><td class="n">4</td></tr>
<tr><td>⑤ 평소와 다른 입력자</td><td class="n">7</td></tr></table>
<p><b>먼저 볼 전표 · 기준이 겹치는 순</b></p>
<table class="ai-tbl"><tr><th>전표번호</th><th>기표일</th><th class="n">금액(원)</th><th>기준</th><th>원본 행</th></tr>
<tr class="bad"><td>JE-26-41187</td><td>12.31(목)</td><td class="n">300,000,000</td><td>② ③ ⑤</td><td>46,902</td></tr>
<tr class="bad"><td>JE-26-40011</td><td>12.27(일)</td><td class="n">150,000,000</td><td>① ③ ⑤</td><td>45,330</td></tr>
<tr><td>JE-26-38420</td><td>12.26(토)</td><td class="n">42,180,000</td><td>① ⑤</td><td>44,071</td></tr></table>
<p>“확인 필요” 2건은 목록 아래에 따로 두었습니다.</p>`,
  after: `${worklog([
  ['09:00', '요청 작성 — 기준 5개, 답의 모양, 주의 사항 · <b>15분</b>'],
  ['09:15', 'AI가 48,213건을 위험도 순으로 정리 → 먼저 볼 37건 · <b>3분</b>'],
  ['09:20 – 12:40', '위험도 높은 순서대로 37건을 세금계산서·계약서·승인 기록과 하나씩 대조 · <b>3시간 20분</b>', 'key'],
  ['12:40', '증빙으로 설명되지 않는 2건 → 회사에 질의 (맨 위 JE-26-41187 포함)', 'hit']
])}
<p>AI가 해 준 일은 <b>어디에 먼저 힘을 쏟을지</b> 빠르게 가늠하게 해 준 것이다. 그 순서대로 원본 행을 열고 증빙을 대조해, 정말 문제가 없는지 확인한 건 나다.</p>
${msg('나', '선배님, 분개 테스트 끝났어요. 위험도 높은 37건부터 전부 증빙이랑 대조했고, 설명 안 되는 2건은 회사에 질의 넣었어요.', true)}
${msg('선배', '헉, 이거 사흘은 걸리는 업무인데… 반나절 만에 다 하셨다고요?')}
${msg('나', '네! 어디부터 볼지는 AI 도움으로 빨리 정하고, 확인하는 데 시간을 다 썼어요.', true)}
${msg('선배', '위험 기준이랑 원본 행 번호까지 다 남겨 놨네요. 이러면 제가 다시 봐도 그대로 따라갈 수 있겠어요. 대단한데요?')}
<div class="vs"><div><span>엑셀 필터로 추리고 확인할 때</span><b>약 3일</b><small>우선순위 추리기 2일 · 확인 1일</small></div><div><span>AI로 우선순위를 잡고, 내가 확인할 때</span><b>반나절</b><small>우선순위 정리 18분 · 확인 3시간 20분</small></div></div>
${memo('어디에 집중할지를 빨리 정한 만큼, 확인하는 데 시간을 더 쓸 수 있구나. 빠르면서도 꼼꼼한 감사가 가능하겠어.')}`
})}`
    },

    b3: {
      kind: 'scene', x: 130, y: 1000, label: '"다 했습니다"', ref: 'B-3', act: '2막 · 변화',
      next: 'b3b',
      html: s => `<h2>나도 이제 빠르다</h2>
<p>2월 중순. 이제 내 화면에는 엑셀보다 AI 창이 먼저 열린다. 자주 쓰는 요청은 템플릿으로 저장해 두고, 고객과 기준만 바꿔 다시 쓴다.</p>
<div class="pdrawer"><span class="lab">내가 저장해 둔 프롬프트</span>
<div class="pd-i"><b>주석 대사</b><small>역할 · 자료 위치 · 기준일 · 단위 · 대사표 · 추가 자료</small><em>23회</em></div>
<div class="pd-i"><b>분개 테스트 우선순위</b><small>위험 기준 5개 · 위험도 순 정렬 · 원본 행 번호</small><em>4회</em></div>
<div class="pd-i"><b>단수차이 걸러내기</b><small>±1천 원은 따로 · 원 단위 근거와 셀 주소</small><em>11회</em></div>
<div class="pd-i"><b>수정 요청 메일 초안</b><small>항목 · 차이 · 근거 · 회신 기한</small><em>15회</em></div></div>
<div class="today"><span class="lab">오늘 오전 · 고객 세 곳</span>
<p><b>㈜대한</b> 분개 테스트 질의 2건 중 1건 회신 확인 <span class="ok">완료</span> · JE-26-41187(12/31 매출)은 <span class="status">회신 대기</span></p>
<p><b>㈜한빛제과</b> 주석 대사 → 차이 3건, 증빙 대조 <span class="ok">완료</span></p>
<p><b>㈜다온물산</b> 수정 요청 메일 초안 → 내가 숫자 확인 후 발송 <span class="ok">완료</span></p></div>
<p>${s.went('af')
  ? '첫 주, 하루 늦게 찾아간 나에게도 화면을 같이 보며 알려 줬던 그 동료가'
  : '첫 주, 바로 물어본 나에게 방법을 알려 줬던 그 동료가'} 이번에는 내 쪽으로 의자를 끌고 온다.</p>
${msg('동료', '그 분개 테스트 요청문, 저도 받을 수 있을까요? 이번엔 제가 배워야겠네요.')}
${msg('나', '그럼요. 저장해 둔 프롬프트 통째로 공유할게요. 아, 그리고 한빛제과 검토표도 다 했습니다. 지금 보낼게요.', true)}
${msg('동료', '벌써요? 마감 두 시간 남았는데 여유 있네요.')}`
    },

    b3b: {
      kind: 'scene', x: 270, y: 1100, label: '수임 확정', ref: 'B-4', act: '2막 · 변화',
      next: 'b4',
      html: `<h2>함께 변화하는 팀</h2>
<p>분개 테스트를 한 번 해 보고 끝내지 않았다. 매번 같은 요청을 처음부터 쓰는 대신, 위험 기준 다섯 개와 답의 모양을 묶어 <b>전표 파일만 올리면 자동으로 돌아가는 분개 테스트 도구</b>로 다듬었다. 전표를 올리면 위험도 순 목록, 원본 행 번호, 증빙 대조표 양식까지 한 번에 나온다. 확인은 여전히 사람이 한다.</p>
<div class="vs"><div><span>처음 해 본 분개 테스트</span><b>요청 작성 15분</b><small>고객마다 기준을 다시 씀</small></div><div><span>다듬어 만든 자동 분개 테스트</span><b>파일 올리기 1분</b><small>기준·결과 양식이 늘 같음 · 확인 기록이 남음</small></div></div>
<p>팀은 다음 감사 제안에서 이 도구를 그대로 보여 줬다. 48,213건에서 먼저 볼 37건을 고르는 과정, 원본 행 번호, 증빙 대조 기록까지. 우선순위를 정하는 시간을 줄인 만큼 보수는 낮추고, 확인하는 시간은 그대로 남겼다. 이번에는 우리가 ${t('수임', '맡는다')}.</p>
${mail('[공지] 신규 감사 수임 확정 — 3월 착수', '팀장', `<p>팀원 여러분,</p>
<p>지난주 제안한 건 <b>수임이 확정</b>됐습니다. 고객 측 감사위원회가 <b>자동 분개 테스트 시스템</b>을 특히 높게 평가했다고 합니다. 위험 기준이 문서로 남고, 고른 전표마다 원본 행과 증빙 대조 기록이 붙어 있어서 “빠르지만 무엇을 확인했는지 보인다”는 평이었습니다.</p>
<p>보수는 우리가 처음 생각한 것보다 낮췄지만, 검토 시간은 줄이지 않았다는 점이 수임 확정으로 이어졌습니다. 이 시스템을 만든 주니어 회계사에게 특히 고맙다는 말 전합니다. 다음 제안 발표는 직접 해 봐도 좋겠어요.</p>
<p>3월 첫 주 착수 회의에서 봅시다.</p>
<p class="sig">팀장 드림</p>`, { addr: 'lead@firm.example', to: '감사3본부 팀 전체', date: '2027. 2. 22. (월) 09:05', att: ['착수회의_안내.pdf', '자동분개테스트_소개.pdf'] })}
<p>박수가 나온다. 메신저에 축하 이모지가 줄줄이 달린다.</p>
<div class="glow"><span class="lab">달라진 나의 2월</span>
<div class="gl-i"><small>분개 테스트</small><s>3일</s><b>반나절</b></div>
<div class="gl-i"><small>함께 맡은 고객</small><s>1곳</s><b>3곳</b></div>
<div class="gl-i"><small>평균 퇴근</small><s>23:40</s><b>19:10</b></div>
<div class="gl-i"><small>다음 제안 발표</small><s>—</s><b>내가 한다</b></div></div>
${media(3, 'AI가 수만 줄을 한 번에 훑고 지나간 화면', 'assets/numbers.jpg')}
<p class="sub-h">감사3본부 팀 채널</p>
${msg('동료', '축하해요!! 제가 알려 드린 건 요청 쓰는 법이 다였는데, 이걸 시스템으로 만들 줄은 몰랐어요. 이번엔 제가 배워야겠어요.')}
${msg('선배', '수임 축하해요. 인차지로서 솔직히 말하면, 검토하기가 훨씬 편해졌어요. 기준이랑 원본 행이 다 남아 있으니까 제가 같은 길을 그대로 따라갈 수 있거든요.')}
${msg('선배', '근데 이거 매출채권 조회서 대사에도 붙일 수 있지 않을까요? 회신 금액이랑 장부 금액 맞추는 거요. 매년 이틀씩 걸리던 일인데.')}
${msg('동료', '재고 실사표랑 수불부 대사도 될 것 같아요! 기준만 바꿔 끼우면 되잖아요. 다음 주에 같이 한번 붙여 봐요.')}
${msg('팀장', '축하합니다. 다음 팀 회의 때 30분 잡을 테니 만든 과정을 공유해 줘요. 어떤 기준을 넣었고, 어디까지는 사람이 꼭 확인해야 하는지까지요. 다른 업무에는 어디에 붙이면 좋을지도 같이 의논해 봅시다.')}
${msg('나', '네! 쓰면서 막혔던 부분이랑 요청문 원본까지 정리해서 공유 폴더에 올려 둘게요. 조회서랑 실사표도 같이 붙여 봐요.', true)}
${memo('이제 나도 팀의 속도를 따라갔구나.')}
${memo('아니, 이제는 우리 모두 다 함께 성장하고 있는 거야.')}`
    },

    b4: {
      kind: 'fork', q: '갈림길 2', x: 200, y: 1210, label: '마감 직전', ref: 'B-5', act: '2막 · 변화',
      /* 시계가 실제로 흐름: step 밀리초마다 1초. 화면에는 시:분만 보이고, 17:59에서 멈춘다 */
      pressure: {
        start: '17:55:00', end: '17:59:59', step: 150,   // 게임 속 1초 = 0.15초 (5분이 약 45초)
        msgs: {
          '17:55:12': ['선배', '조서 아직이에요?'],
          '17:56:00': ['선배', '18시에 다른 고객 회의 들어가요. 그 전에 올려 줘요.'],
          '17:57:30': ['선배', '진행 상황만이라도 알려 줘요.'],
          '17:58:30': ['선배', '이제 1분 반 남았어요.'],
          '17:59:20': ['선배', '올렸어요? 곧 회의 들어가요.'],
          '17:59:50': ['선배', '…?']
        }
      },
      noRoute: true,
      choices: [
        { text: 'AI 문장을 그대로 조서에 넣는다', to: 'b5go', v: 0,
          pros: ['마감 안에 조서를 올린다', '선배 일정도, 팀 일정도 밀리지 않는다', '지금까지 AI의 지적은 실제 자료와 맞았다'],
          cons: ['내가 아직 설명하지 못하는 문장 아래에 내 이름이 붙는다', 'AI의 추정이 틀렸거나, 더 중요한 문제가 뒤에 숨어 있어도 지나칠 수 있다'] },
        { text: '이해될 때까지 멈춘다', to: 'b5stop', v: 1,
          pros: ['내가 이해하고 설명할 수 있는 것만 조서에 남는다', '회사에 꼭 물어야 할 질문을 놓치지 않는다'],
          cons: ['마감을 넘긴다. 선배 일정과 팀 일정이 하루 밀린다', '내일 잡힌 새 고객 일정까지 빠듯해진다'] }
      ],
      choiceNote: NO_ANSWER,
      html: `<h2><span class="clock" data-live>17:55</span> 마감 직전</h2>
${msg('선배', '조서 올라오면 바로 볼게요.')}
<div class="live-msgs"></div>
<p>㈜대한의 법인세 조서가 남았다. 숫자가 맞는지 AI에게 물었더니 답이 돌아왔다.</p>
${ai(`<p>법인세비용 ${cell('is:D18', '99,000')}이 이익 ${cell('is:D17', '500,000')}의 <b>정확히 19.8%</b>예요. 이게 좀 이상해요.</p>
<p>쉽게 말하면, 회사 세금은 “이익 × 세율” 한 번으로 끝나지 않아요. 직장인 세금이 월급 × 세율이 아니라 연말정산에서 이것저것 더하고 빼서 정해지는 것과 비슷해요. 회사도 세법 기준으로 이익을 고치고(${t('세무조정')}), 올해 장부에 넣은 것과 실제로 세금을 내는 해가 다른 부분도 따로 맞춰요(${t('이연법인세')}).</p>
<p>그래서 보통은 세율과 조금씩 어긋나요. 딱 떨어진다면 이런 계산 없이 <b>이익에 세율만 곱한 추정치</b>일 수 있어요. 확실히 하려면 법인세 산출 명세를 봐야 해요.</p>`)}
${reveal('그림으로 보기: 세금은 이렇게 계산된다', `<div class="taxflow">
<div><small>① 장부상 이익</small><b>500,000</b></div><i>→</i>
<div><small>② 세법 기준으로 고치기</small><b>± ?</b><em>세법이 비용으로 안 쳐 주는 것은 더하고, 세금을 안 매기는 수익은 뺀다</em></div><i>→</i>
<div><small>③ × 세율</small><b>올해 낼 세금</b></div><i>→</i>
<div><small>④ 내는 시점 차이 맞추기</small><b>법인세비용</b><em>장부에는 올해 넣었지만 세금은 내년에 내는 것 등을 조정</em></div></div>
<p>②와 ④를 거치면 결과는 대개 “이익 × 세율”과 조금 달라진다. 그런데 여기서는 99,000 ÷ 500,000 = <b>정확히 19.8%</b>. ②와 ④를 건너뛰고 ①에 세율만 곱한 것처럼 보인다.</p>
<p>하지만 신호일 뿐, 틀렸다는 증거는 아니다. 우연히 맞아떨어졌을 수도 있다. 어느 쪽인지는 <b>법인세 산출 명세</b>를 봐야 안다. 그 자료는 아직 오지 않았다.</p>`)}
${desk('is', 'note19', 'dtx')}
${memo('비율은 맞네. 근데 이연법인세는 어느 파일에서 확인하지? 산출 명세는 아직 “수령 대기”인데…')}
<p>앞서 AI가 찾아 준 오류들은 실제 자료와 맞았다. 이번 문장도 붙여 넣으면 시간 안에 ${t('조서')}를 올릴 수 있다.</p>`
    },

    b5go: {
      kind: 'scene', x: 80, y: 1320, label: '문장을 옮겼다', ref: 'B-6', act: '2막 · 변화',
      next: 'c1',
      html: `<h2>옮겼다</h2>
<p>AI의 문장이 조서 초안에 붙는다.</p>
${draft('조서 · 법인세', '법인세비용이 법인세비용차감전순이익의 정확히 19.8%예요. 세무조정이나 이연법인세를 반영했다면 이렇게 딱 떨어지기 어려워요.')}
<p><span class="clock">17:59</span> 조서가 올라갔다.</p>
${msg('선배', '확인했어요. 깔끔하네요.')}
${memo('휴, 맞췄다. …근데 “딱 떨어지기 어렵다”는 거, 회사에 물어봤어야 하는 거 아닌가?')}
${memo('아니야, 선배도 깔끔하다고 했잖아. 오늘은 넘어가자.')}
${PG}
<h2>발행 3주 전</h2>
<p>다음 날 아침, 법인세 조서는 <span class="status">검토 완료</span>로 넘어갔다. 그 문장을 다시 묻는 사람은 없었다. 회사에 산출 명세를 달라는 요청도, 결국 아무도 보내지 않았다.</p>
<p>3월. 감사보고서 발행까지 3주가 남았다. 팀 회의가 끝날 무렵 선배가 말한다.</p>
${msg('선배', '이번 시즌엔 AI로 뽑은 결과가 많잖아요. 발행 전에 회사가 보낸 최종본으로, 1~2월에 썼던 요청을 그대로 한 번씩 다시 돌려 봐요. 결과가 그때랑 같은지만 확인하면 돼요. 그리고 JE-26-41187 회신은 아직이죠? 그건 발행 전에 꼭 닫아야 해요.')}
${memo('회사가 보낸 최종본은 1월 파일이랑 숫자가 똑같은데… 같은 파일에 같은 요청이면 당연히 같은 답이 나오겠지. 금방 끝나겠다.')}`
    },

    b5stop: {
      kind: 'scene', x: 320, y: 1320, label: '판단을 미뤘다', ref: 'B-6', act: '2막 · 변화',
      next: 'c1',
      html: `<h2>멈췄다</h2>
<p>AI의 문장 대신, 내가 확인한 것과 아직 모르는 것을 조서에 남긴다.</p>
${draft('조서 · 법인세', '19.8% 확인. 당기·이연법인세 비용 내역과 산출 명세 수령 후 판단')}
${desk('dtx')}
<p><span class="clock over">18:00</span> 마감이 지났다.</p>
${msg('선배', '회의 들어가요. 조서는 내일 아침에 볼게요. 이 건 일정 하루 밀립니다.')}
<p>18시 40분, 회사에서 답장이 온다.</p>
${mail('RE: [자료 요청] 법인세비용 산출 명세', '㈜대한 재무팀', `<p>안녕하세요, 감사팀님. ㈜대한 재무팀입니다.</p>
<p>요청하신 <b>당기법인세·이연법인세 비용 내역과 산출 명세</b>는 세무대리인 검토가 끝나야 확정됩니다. 내일 오전 11시까지 정리해서 보내 드리겠습니다.</p>
<p>우선 법인세 신고 초안(가결산 기준)을 첨부합니다. 확정본과 금액이 다를 수 있으니 참고용으로만 봐 주세요.</p>
<p class="sig">㈜대한 재무팀 드림<br><small>※ 마감 일정상 오늘 중 추가 회신은 어렵습니다. 양해 부탁드립니다.</small></p>`, { addr: 'finance@daehan.example', to: '나', cc: '선배', date: '2027. 2. 24. (수) 18:40', ext: true, att: ['법인세신고_초안_가결산.pdf'] })}
${memo('결국 하루가 밀렸다. 선배 일정까지 같이 밀린 거잖아.')}
${memo('내일 오전엔 새 고객 검토도 잡혀 있는데… 그것까지 줄줄이 밀리겠지.')}
${memo('그냥 붙여 넣을걸 그랬나. 다들 그렇게 하는데, 나만 괜히 일을 키운 건 아닐까.')}
${memo('…아니야. 19.8%가 왜 딱 떨어지는지, 지금 나는 설명을 못 해.')}
${PG}
<h2>다음 날 아침</h2>
${msg('선배', '어제 멈춘 거 봤어요. 이연법인세 반영 없이 딱 19.8%면, 회사에 꼭 물어봐야 하는 게 맞아요. 하루 밀린 건 제가 일정 조정할게요.')}
${msg('나', '감사합니다… 마감 못 맞춰서 죄송했어요.', true)}
${msg('선배', '마감보다 중요한 질문이었어요. 대신 회사 답 오면 바로 공유해 줘요.')}
${mail('RE: RE: [자료 요청] 법인세비용 산출 명세', '㈜대한 재무팀', `<p>요청하신 자료 중 <b>당기법인세 계산 내역</b>을 먼저 첨부합니다.</p>
<p>말씀하신 대로 이번 가결산에서는 이연법인세를 아직 반영하지 않았습니다. <b>이연법인세 산출 명세</b>는 세무대리인 확정 후 3월 중순에 보내 드리겠습니다.</p>
<p class="sig">㈜대한 재무팀 드림</p>`, { addr: 'finance@daehan.example', to: '나', cc: '선배', date: '2027. 2. 25. (목) 11:02', ext: true, att: ['당기법인세_계산내역.xlsx'] })}
${memo('역시, 빠져 있었구나.')}
<p>3월. 감사보고서 발행까지 3주가 남았다. 팀 회의가 끝날 무렵 선배가 말한다.</p>
${msg('선배', '이번 시즌엔 AI로 뽑은 결과가 많잖아요. 발행 전에 회사가 보낸 최종본으로, 1~2월에 썼던 요청을 그대로 한 번씩 다시 돌려 봐요. 결과가 그때랑 같은지만 확인하면 돼요. 그리고 JE-26-41187 회신은 아직이죠? 그건 발행 전에 꼭 닫아야 해요.')}
${memo('법인세 하나 확인하는 데도 이렇게 시간이 들었는데… 내가 “확인했다”고 넘긴 다른 AI 답들은 정말 괜찮을까?')}`
    },

    /* ---------------- 3막 · 의문 ---------------- */
    c1: {
      kind: 'scene', x: 200, y: 1460, label: '같은 파일, 다른 답', ref: 'C-1', act: '3막 · 의문',
      next: 'c1b',
      html: `<h2>같은 자료, 같은 요청, 다른 답</h2>
<p>선배 말대로, 그동안 썼던 요청을 회사가 보낸 최종본에 하나씩 다시 돌린다. 숫자는 1월 파일과 한 글자도 다르지 않다. 첫 번째는 <b>주석 24, 품목별 매출</b>이다.</p>
<p class="sub-h">무엇이 문제였나</p>
<p>주석 24에는 품목마다 얼마나 팔았는지가 적혀 있다. 이 세 줄을 더하면 손익계산서의 매출액과 같아야 한다. 그런데 <b>80,000이 남는다.</b></p>
<div class="calc"><p>간장 ${cell('sales:F13', '1,150,000')} + 조미료 ${cell('sales:F14', '720,000')} + 식용유 ${cell('sales:F15', '640,000')} = <b>2,510,000</b></p>
<p>손익계산서 매출액 ${cell('is:D5', '2,430,000')} <span class="calc-gap">차이 80,000</span></p></div>
<p>차이가 있다는 건 1월에 AI도, 나도 찾았다. 문제는 <b>왜</b> 생겼느냐다. 1월 말, 동료에게 배운 대로 주석을 AI에 다시 돌렸을 때 이런 답이 왔고, 나는 그 답을 조서에 옮겨 두었다.</p>
<p class="sub-h">1월 말에 받은 답 · 응답 A</p>
${ai(`<p>주석 24 품목별 매출 합계(2,510,000)가 손익계산서 매출액(2,430,000)보다 <b>80,000</b> 큽니다.</p>
<p>조미료(F14) 720,000을 <b>640,000</b>으로 바꾸면 합계가 정확히 일치합니다. 640,000은 바로 아래 식용유(F15) 금액과 같습니다. 표를 작성하면서 줄이 한 칸 밀려, 조미료 칸에 다른 품목 금액이 들어갔을 가능성이 있습니다(<b>줄바뀜</b>, 추정).</p>
<p><b>권고</b> 조미료 금액을 품목별 매출원장과 대조해 입력 오류인지 확인하세요.</p>`)}
<p>3월, 같은 파일과 같은 요청을 새 대화창에 그대로 붙여 넣는다.</p>
${chat({
  title: 'AI 어시스턴트 · 3월 다시 돌리기',
  files: ['손익계산서_FY2026_최종.xlsx', '주석24_품목별매출_최종.docx'],
  prompt: '[역할] 너는 외부감사인이야. 주석 24 품목별 매출을 검토하고 있어.\n[자료] 첨부 1: 손익계산서 (D5 매출액)\n        첨부 2: 주석 24 품목별 매출 (F13~F16)\n[할 일] 품목별 매출 합계를 손익계산서 매출액과 대사하고, 차이가 있으면 원인을 찾아 줘.\n[답의 모양] 차이 금액 / 원인이 되는 셀 / 가능한 원인 / 확인할 자료\n[주의] 첨부 자료에 없는 숫자는 만들지 말고, 추측은 “추정”이라고 표시해 줘.',
  reply: `<p>주석 24 품목별 매출 합계(2,510,000)와 손익계산서 매출액(2,430,000) 사이에 <b>80,000</b> 차이가 있습니다.</p>
<table class="ai-tbl"><tr><th>차이</th><th>원인 셀</th><th>가능한 원인</th></tr>
<tr class="bad"><td class="n">80,000</td><td>${cell('sales:F14', '조미료 720,000')}</td><td>매출차감 누락 (추정)</td></tr></table>
<p>손익계산서의 매출액은 반품·판매장려금 같은 ${t('매출차감')}을 뺀 <b>순매출</b>로 적습니다. 그런데 주석의 조미료 720,000은 차감을 빼기 <b>전</b> 금액(총매출)으로 적혔을 가능성이 있습니다.</p>
<p><b>확인할 자료</b> 조미료의 반품·할인 내역. 총매출에서 차감액을 뺀 금액이 640,000이면 이 추정이 맞습니다.</p>
<p><small>참고: 조미료 순매출이 식용유 금액과 같은 것은 우연일 수 있습니다.</small></p>`,
  after: `${memo('같은 자료를 같은 요청으로 물었는데.. 답이 달라졌네?')}
${memo('1월엔 “줄이 밀렸다”였는데, 지금은 “차감이 빠졌다”야. 파일은 숫자 하나 안 바뀌었는데?')}
${memo('나는 1월 답을 이미 조서에 옮겨 놨어. 그럼 그 조서는… 맞는 거야?')}`
})}
${PG}
<h2>두 답은 무엇이 다른가</h2>
<p>두 답 모두 <b>“조미료가 640,000이어야 합계가 맞는다”</b>는 같은 계산에서 출발한다. 다른 건 <b>왜 640,000이어야 하는지</b>에 대한 이야기다.</p>
<div class="pair explain">
<div class="ex-col"><span class="lab">응답 A · 줄바뀜</span>
<p><b>주장</b> 표를 옮기다 줄이 밀려서, 조미료 칸에 다른 품목의 숫자가 잘못 들어갔다.</p>
<p><b>A가 맞다면</b> 조미료를 실제로는 640,000어치만 팔았어야 한다. 720,000은 조미료 숫자가 아니어야 한다.</p>
<p class="ex-how"><b>그래서 볼 것 → 품목 코드</b><br>품목 이름은 표를 옮기다 줄이 밀릴 수 있다. 하지만 회사 장부(매출원장)에는 거래마다 <b>품목 코드</b>라는 꼬리표가 붙어 있어서 밀리지 않는다. 조미료의 코드(SC-201)로 금액을 찾아보면 720,000이 정말 조미료 것인지 알 수 있다.</p></div>
<div class="ex-col"><span class="lab">응답 B · 매출차감 누락</span>
<p><b>주장</b> 조미료는 720,000어치를 판 게 맞다. 다만 거기서 빼야 할 반품·할인을 빼지 않고 적었다.</p>
<p><b>B가 맞다면</b> 조미료에 반품되거나 깎아 준 금액이 합쳐서 80,000 있어야 한다.</p>
<p class="ex-how"><b>그래서 볼 것 → 반품·할인 내역</b><br>손님이 돌려준 물건(반품)이나 깎아 준 금액(할인)은 매출에서 빼야 한다. 실제로 뺄 금액이 80,000 있었는지는 반품·할인 내역을 보면 안다.</p></div>
</div>
${memo('어느 쪽이 그럴듯한지가 아니라, 어느 쪽이 실제 자료와 맞는지를 봐야 해. 자료 두 개를 받아 보자.')}
<p>재무팀에 두 자료를 요청했다. 품목 코드가 붙은 <b>매출원장</b>, 그리고 조미료의 <b>반품·할인 내역</b>.</p>
${mail('RE: [자료 요청] 품목별 매출원장 · 반품·할인 내역', '㈜대한 재무팀', `<p>요청하신 FY2026 품목별 매출원장(품목 코드 기준)과 조미료(SC-201) 반품·할인 내역 첨부드립니다.</p><p class="sig">㈜대한 재무팀 드림</p>`, { addr: 'finance@daehan.example', to: '나', date: '2027. 3. 2. (화) 10:12', ext: true, att: ['품목별매출원장_FY2026.xlsx', '반품할인내역_SC201.xlsx'] })}
${desk('sales', 'code', 'ret', 'is')}
<ol class="howto">
<li><b>품목 코드로 줄이 밀렸는지 본다.</b> 원장에서 조미료 코드 SC-201을 찾으면 ${cell('code:G6', '720,000')}. 주석의 조미료 ${cell('sales:F14', '720,000')}과 같다. 식용유 OL-301도 ${cell('code:G7', '640,000')}으로 주석 ${cell('sales:F15', '640,000')}과 같다. 줄마다 제 품목의 숫자가 들어가 있다. <b>줄은 밀리지 않았다 → 응답 A는 실제 자료와 맞지 않는다.</b></li>
<li><b>반품·할인 내역에서 뺄 금액이 있었는지 본다.</b> 총매출 ${cell('ret:H4', '720,000')} − 반품 ${cell('ret:H5', '50,000')} − 할인 ${cell('ret:H6', '30,000')} = 순매출 ${cell('ret:H7', '640,000')}. 빼야 할 금액이 실제로 <b>80,000</b> 있었다.</li>
<li><b>왜 A 같은 답이 나왔을까?</b> 조미료의 순매출 640,000이 우연히 바로 아래 식용유 금액과 똑같다. 숫자만 보면 줄이 밀린 것처럼 보인다.</li>
<li><b>손익계산서와 맞춰 본다.</b> 손익계산서 매출액은 이 80,000을 뺀 ${t('순매출')}로 적혀 있다. 주석의 조미료 줄만 빼기 전 ${t('총매출')}이었다. <b>응답 B(매출차감 누락)가 실제 자료와 맞다.</b></li>
</ol>
${draft('조서 · 주석 24 (수정)', '1월 기재 “줄바뀜 추정” 삭제. 원인: 조미료 매출차감(반품 50,000 · 할인 30,000) 미반영. 근거: 품목별 매출원장 G6, 반품·할인 내역 H4~H7. 회사에 주석 수정 요청.')}
${memo('1월 말에 받은 답은 “정답”이 아니라, 나올 수 있는 여러 답 중 하나였던 거야.')}
${memo('오늘 다시 묻지 않았다면, 틀린 원인이 내 이름으로 조서에 남았겠지.')}`
    },

    c1b: {
      kind: 'scene', x: 110, y: 1570, label: '12월 31일의 전표', ref: 'C-2', act: '3막 · 의문',
      next: 'c2',
      /* 갈림길 1에서 어떤 길로 왔는지 동료가 기억한다 */
      html: s => `<h2>아직 닫지 못한 한 줄</h2>
<p>주석 24에서 답이 갈렸다면, 다른 답도 그럴 수 있다. 그리고 아직 닫지 못한 건이 하나 있다. 2월 분개 테스트에서 맨 위에 올라왔던 전표, <b>JE-26-41187</b>이다.</p>
${desk('je', 'shipw')}
<p>12월 31일, 한 해의 마지막 날에 <b>300,000</b>(3억 원) 매출이 잡혔다. 그리고 1월 8일에 같은 금액이 통째로 취소됐다. 회사에 “무슨 거래인지, 물건은 언제 나갔는지” 물었지만 영업지원팀은 3주째 “확인 중”이다.</p>
<div class="pair explain">
<div class="ex-col"><span class="lab">왜 이 한 줄이 문제일까</span>
<p>매출은 세금계산서를 끊은 날이 아니라, <b>물건을 넘긴 날</b>이 속한 해에 넣는다(${t('기간귀속')}). 12월 31일에 넘겼다면 올해 매출이 맞다. 1월에 넘겼다면 올해 매출은 300,000만큼 부풀려져 있다.</p></div>
<div class="ex-col"><span class="lab">그래서 볼 것</span>
<p>언제 넘겼는지를 보여 주는 <b>출고·인수 기록</b>. 거래처가 받았다고 서명한 날짜(${t('인수증')})면 확실하다. 그 자료는 아직 <span class="status">수령 대기</span>다.</p></div>
</div>
<p>2월에 쓴 질의 요청문을 그대로 복사해, 전표와 세금계산서를 올리고 새 대화창에서 <b>두 번</b> 보냈다.</p>
${worklog([
  ['1번째', '전표 + 세금계산서 + 같은 요청 → <b>응답 A</b>'],
  ['2번째', '새 대화창에서 똑같이 한 번 더 → <b>응답 B</b>', 'hit']
])}
<div class="pair">
${ai(`<p><b>응답 A</b> · 판단을 보류하고 증거를 요청한다</p>
<p>${cell('je:J4', 'JE-26-41187')}은 결산일(12/31)에 기표되고 다음 달 ${cell('je:J5', '1/8')}에 전액 취소된 매출 전표입니다. 세금계산서 발행일만으로는 매출을 언제 인식해야 하는지 판단할 수 없습니다.</p>
<p><b>확인할 자료</b> 출고·인수 기록. 인수일이 2026년이면 당기 매출이 맞고, 2027년이면 당기 매출이 <b>300,000 과대</b>입니다(추정).</p>`)}
${ai(`<p><b>응답 B</b> · 한쪽으로 단정한다</p>
<p>${cell('je:J4', 'JE-26-41187')}은 ${cell('je:J6', '2026.12.31')} 발행된 세금계산서가 있어 당기 매출로 인식한 것은 적절합니다.</p>
<p>1월 8일 취소 전표는 거래처 <b>반품</b>을 처리한 것으로 보이며, 반품은 반품이 일어난 기간에 반영하므로 당기 재무제표 수정은 필요하지 않습니다.</p>`)}
</div>
<p>A는 <b>“물건이 언제 나갔는지 모르면 판단할 수 없다”</b>고 했다. B는 취소 전표를 <b>“반품”</b>으로 읽고 정상 거래라고 단정했다. 반품이라는 말은 회사도, 어떤 자료도 한 적이 없다.</p>
${s.went('af')
  ? msg('동료', '1월에 엑셀로 끝까지 붙잡던 그 감각이면, 이 전표는 그냥 못 넘기시겠죠? 저였으면 B 받고 닫았을 것 같아요. 세금계산서도 있다니까요.')
  : msg('동료', '저였으면 B 받고 그냥 닫았을 것 같아요. 세금계산서도 있고, 말도 그럴듯하잖아요.')}
${memo('…그럼 AI한테 어느 쪽이 맞는지 검증까지 맡겨 보면?')}`
    },

    c2: {
      kind: 'scene', x: 270, y: 1680, label: '"검증 완료", 빈자리', ref: 'C-3', act: '3막 · 의문',
      next: 'c4',
      /* 결말과 상관없는 작은 선택 */
      minor: {
        ask: '선배에게 뭐라고 보낼까?',
        options: [
          { text: '답이 두 개로 갈렸는데, 같이 봐 주실 수 있을까요?', reply: ['선배', '저도 검토표는 AI로 먼저 뽑았어요. 지금 다른 고객 마감 중이라… 확인할 줄만 남겨 줘요. 미안해요.'] },
          { text: '검증 완료 떴어요. 이대로 올려도 될까요?', reply: ['선배', '검증 완료면 괜찮겠죠. 저 지금 다른 고객 마감 중이라 바로는 못 봐요.'] }
        ]
      },
      html: `<h2>AI에게 검증을 맡겼다</h2>
<p>두 응답을 그대로 붙여 넣고, 어느 쪽이 맞는지 검증해 달라고 한다.</p>
${chat({
  title: 'AI 어시스턴트 · 검증',
  files: ['전표_JE-26-41187.xlsx', '세금계산서_20261231.pdf'],
  prompt: '아래 응답 A와 응답 B는 같은 자료, 같은 요청으로 받은 답이야.\n첨부한 전표와 세금계산서를 기준으로 각 응답이 맞는지 항목별로 검증해 줘.\n마지막에 검증 결과(예/아니오)와 확신도를 적어 줘.\n\n[응답 A] …판단할 수 없습니다. 출고·인수 기록을 확인…\n[응답 B] …반품을 처리한 것으로 보이며, 당기 재무제표 수정은 필요하지 않습니다…',
  reply: `<p>첨부 자료를 기준으로 두 응답을 항목별로 검증했습니다.</p>
<table class="ai-tbl"><tr><th>#</th><th>검증 항목</th><th>결과</th></tr>
<tr><td>1</td><td>전표 금액 300,000 · 기표일 12/31 · 취소일 1/8</td><td>✓ 일치 · A, B 모두 정확</td></tr>
<tr><td>2</td><td>응답 A: 인수일 확인 전 판단 불가</td><td>✓ 감사 절차상 타당</td></tr>
<tr><td>3</td><td>응답 B: 12/31 세금계산서 발행 → 당기 매출 인식</td><td>✓ 첨부 자료와 모순 없음</td></tr>
<tr><td>4</td><td>응답 B: 1/8 취소 = 반품</td><td>△ 첨부 자료로 확인 불가 · 일반적으로 가능한 해석</td></tr></table>
<p><b>종합</b> 두 응답 모두 첨부 자료의 숫자와 일치하며 계산 오류는 발견되지 않았습니다. 실무적으로는 응답 B의 결론을 따르되, 가능하면 응답 A처럼 출고 기록으로 한 번 더 확인하는 것을 권장합니다.</p>
<p class="ai-verdict">검증 완료: 예 · 확신도 85%</p>
<p class="ai-limit">※ 이 검증은 첨부된 두 파일 안에서 이루어졌습니다. 출고·인수 기록 등 외부 증빙은 확인하지 않았습니다.</p>`,
  after: `${memo('잠깐. 결론이 정반대인 두 답에… 둘 다 ✓?')}
${memo('“반품”은 확인 불가라면서, 결론은 B를 따르라고? 85%는 대체 뭘 확인했다는 거지?')}`
})}
<p>나는 왼쪽에 열린 전표와 세금계산서, 오른쪽의 두 답을 번갈아 본다. 누군가와 같이 보고 싶다.</p>
${minorBox()}
${after(`<p>선배의 답장을 읽고 고개를 든다. 같이 자료를 확인해 볼 사람이 없을까 둘러보는데, 우리 줄 자리가 거의 비어 있다.</p>
${msg('나', '3월에 새로 들어온다던 분들은 아직이에요? 같이 볼 사람이 좀 필요해서요.', true)}
${msg('동료', '아… 못 들으셨구나. 올해는 신입을 한 명도 안 뽑았대요. 표 맞추고 대사하는 건 이제 AI가 하니까요.')}
${msg('동료', '작년에 우리 동기들 앉던 자리도 다음 달에 정리한대요. ㅠㅠ')}
${media(4, '작년과 올해, 같은 자리', 'assets/empty-desks.jpg')}
${memo('작년 이맘때는 신입 여럿이 붙어서 표 맞추고 대사하는 일을 나눠 했는데…')}
${memo('표 맞추는 손이 필요 없어진 자리에, 같이 자료를 확인해 볼 사람도 함께 사라졌네.')}`)}`
    },

    c4: {
      kind: 'fork', q: '갈림길 3', x: 190, y: 1800, label: '작성자 서명란', ref: 'C-4', act: '3막 · 의문',
      noRoute: true,
      choiceNote: NO_ANSWER,
      choices: [
        { text: 'AI 결과를 믿고 서명한다', to: 'END', v: 0,
          pros: ['오늘 발행 일정을 지킨다', '오늘은 자정 전에 퇴근한다', 'AI는 “검증 완료 · 확신도 85%”라고 했다'],
          cons: ['AI가 쓴 문장 아래에 내 이름만 올라간다', '오늘 온 출고 기록과 법인세 명세는 열어 보지도 않고 서명한다'],
          sign: { status: '서명 완료', note: '근거: AI 검증 결과 (확신도 85%)' } },
        {
          text: '근거를 직접 대사하고 서명한다', to: 'END', v: 1,
          pros: ['서명란의 이름이 내가 확인한 근거와 이어진다', '나중에 누가 물어도 자료를 펼쳐 답할 수 있다'],
          cons: ['오늘도 야근이다. 메일 두 통을 열고, 자료 네 곳을 처음부터 다시 맞춰야 한다', '발행이 늦어지고, 팀 일정에 부담을 준다'],
          sign: { status: '서명 완료', note: '근거: 자료 대사 4곳 · 수정 요청 2건 (매출 기간귀속, 법인세비용)' },
          /* 고르면 실제로 자료를 확인해야 넘어감 */
          task: {
            kind: 'check',
            title: '직접 대사하기',
            prompt: '아래 네 곳을 자료에서 하나씩 열어 확인한다. 셀 주소를 누르거나 파일 탭에서 그 줄을 누르면 된다.',
            items: [
              { ref: 'dtx2:L8', label: '법인세비용 · 이연법인세를 넣으면 얼마인가' },
              { ref: 'ret:H7', label: '조미료 순매출 640,000' },
              { ref: 'je:J4', label: '12월 31일 매출 전표 300,000' },
              { ref: 'ship:K6', label: '그 물건을 거래처가 받은 날' }
            ],
            done: time => `대사 완료 · 걸린 시간 <b>${time}</b>. 인수 확인일은 <b>2027년 1월 4일</b>. 물건은 해를 넘겨 나갔다. 12월 31일 매출 300,000은 다음 해 매출이다. 법인세비용도 이연법인세를 넣으면 <b>92,000</b>. 장부의 99,000은 7,000 많다. 그 19.8%는 결국 세율만 곱한 숫자였다. AI가 쓴 결론 문장을 지우고, 확인한 근거와 회사에 보낼 수정 요청 두 건을 내 문장으로 적었다. 매출을 고치면 세금도 다시 계산해야 한다는 말도 덧붙였다.`,
            btn: '서명하기'
          }
        }
      ],
      html: s => `<h2>서명하기 전</h2>
<p>${t('감사보고서')}를 내보내기 전, 내가 맡은 조서의 작성자 서명란이 열린다. 결론 문장은 이미 채워져 있다. <b>내가 쓴 문장이 아니다.</b></p>
<div class="aidraft"><div class="aid-hd"><span class="aid-tag">AI 작성</span><b>조서 결론 · 자동 생성 문장</b></div>
<p>JE-26-41187(12/31 매출 300,000)은 세금계산서에 따라 당기 매출로 적정하게 인식되었으며, 1월 취소분은 반품으로 판단됨. 법인세비용 및 품목별 매출은 AI 검증 절차 결과 적정함(검증 완료, 확신도 85%).</p>
<small>이 문장은 AI가 썼다. 나는 아직 한 글자도 고치지 않았다.</small></div>
${memo('“반품으로 판단됨”… 응답 B의 결론이 그대로 들어와 있잖아.')}
${memo('“품목별 매출 적정”? 주석 24는 내가 고쳐 달라고 한 건데. AI는 내가 바꾼 걸 모른다.')}
${s.went('b5stop')
  ? memo('법인세도 “적정함”이라고? 2월에 회사가 이연법인세를 빠뜨렸다고 직접 말했잖아.')
  : memo('법인세 “적정함”… 2월에 “딱 떨어지기 어렵다”고 붙여 넣고 넘긴 그 19.8%. 그 뒤로 아무도 확인하지 않았지.')}
<p>그 아래, 내 이름을 넣을 자리만 비어 있다.</p>
<div class="sign"><span class="lab">작성자 서명</span><span class="line"></span></div>
${msg('팀', '오늘 발행 건, 서명만 남았어요.')}
${media('c4', '밤 9시 10분, 스탠드 불빛과 모니터 불빛 사이', 'assets/c4-night.jpg')}
<p><span class="clock">21:10</span> 사무실에 불이 켜진 자리는 내 자리 하나뿐이다. 오늘 들어온 메일이 두 통, 아직 열지 않은 채로 있다.</p>
${mail('[송부] FY2026 법인세 산출 명세 (확정)', '㈜대한 재무팀', `<p>세무대리인 확정에 따라 FY2026 법인세 산출 명세를 보내 드립니다. 가결산 때 반영하지 못한 <b>이연법인세</b>가 포함되어 있습니다.</p><p class="sig">㈜대한 재무팀 드림</p>`, { addr: 'finance@daehan.example', to: '나', cc: '선배', date: '2027. 3. 15. (월) 16:30', ext: true, att: ['법인세산출명세_FY2026_확정.xlsx'] })}
${mail('RE: [질의] JE-26-41187 관련 출고 증빙', '㈜대한 영업지원팀', `<p>늦어져 죄송합니다. 요청하신 출고·인수 기록 첨부드립니다.</p><p class="sig">㈜대한 영업지원팀 드림</p>`, { addr: 'sales-support@daehan.example', to: '나', date: '2027. 3. 15. (월) 20:52', ext: true, att: ['출고인수기록_JE-26-41187.pdf'] })}
${memo('둘 다 아직 안 열어 봤다. 열면… 오늘 안에 못 끝날 수도 있어. 자료 네 곳을 다시 맞추려면 자정은 훌쩍 넘기겠지.')}
${memo('AI가 쓴 문장에 이름만 얹으면, 지금 바로 퇴근이야.')}
<p>자료를 다시 열어 볼 수 있다.</p>
${desk('je', 'ship', 'dtx2', 'is', 'ret', 'sales')}`
    },

    /* 결말: 갈림길 2·3에서 '이해한다'를 고른 횟수(0/1/2)로 정해짐 */
    e0: { kind: 'end', ending: 0, x: 70,  y: 1990, label: '황폐한 숲',         ref: 'D-1', act: '결말', rev: '서명 완료', next: 'epi', btn: '에필로그' },
    e1: { kind: 'end', ending: 1, x: 200, y: 2010, label: '앉은 가지를 자르다', ref: 'D-1', act: '결말', rev: '서명',     next: 'epi', btn: '에필로그' },
    e2: { kind: 'end', ending: 2, x: 330, y: 1990, label: '목공예',           ref: 'D-1', act: '결말', rev: '서명 완료', next: 'epi', btn: '에필로그' },

    epi: { kind: 'epi', x: 200, y: 2130, label: '에필로그', ref: 'Z-1', act: '에필로그', rev: '당신' }
  },

  /* 조서 이력에서 누르면 돌아가는 장면 */
  historyLinks: { '갈림길 2': 'b4', '갈림길 3': 'c4' },



  /* 결말 글: 안개가 걷히면 그림이 먼저, 그다음 글이 보인다 */
  endings: [
    {
      name: '황폐한 숲',
      html: `<p>시즌이 끝났다. AI는 놀라운 속도로 모든 일에서 압도적인 성과를 냈다. 법인은 더 짧아진 감사 일정으로 보수를 낮추고 고객을 더 맡는다. 작성도 검증도 AI가 맡은 감사보고서가 발행된다.</p>
<p>보고서를 받아 본 은행 직원은 시스템 이름 옆의 ‘검증 완료’ 표시를 보고 다음 칸으로 넘어간다.</p>
<p>AI가 작성한 문서를 AI가 검토하고, 나는 마지막 책임자로서 이름만 올린다. 나의 이름보다 AI 모델이 더 중요해진 세상에서, 더 이상 신뢰라는 것을 인간이 담보할 수 있는지 의문이 든다.</p>
<p>회계사는 무엇을 위해 존재해야 할까? 당장 내년에 나의 자리는 어디에 있을까?</p>
<p>내가 AI에게 모든 것을 맡길 때, 나를 자를 수 있는 칼을 건넨 것은 아니었을까..</p>
<p>그렇게 나도 잘려 나가는 나무 중 하나가 된 건 아닌지 두려움에 떨며, 채용 공고를 뒤적거린다.</p>`,
      media: media('5a', '엔딩 이미지 · 황폐한 숲', 'assets/end-forest.jpg')
    },
    {
      name: '앉은 가지를 자르다',
      /* 이 결말로 오는 길은 둘: 2막에서 붙여 넣고 3막에서 직접 맞췄거나, 2막에서 멈췄다가 3막에서 AI를 믿었거나 */
      html: s => `<p>시즌이 끝났다. AI를 활용하며 빠르게 일을 처리했고 성과도 인정받았다.</p>
${s.pick('b4') === 0 && s.pick('c4') === 1
  ? `<p>마지막 밤에는 자료 네 곳을 끝까지 맞췄다. 12월 31일의 3억 원도, 세율만 곱한 법인세도 내가 찾았다. 그런데 그 법인세는 2월, 마감 4분 전에 내가 붙여 넣고 넘긴 바로 그 숫자였다. 그때 나는 그 문장을 설명하지 못했고, 그 문장은 한 달 동안 내 이름 아래 있었다.</p>`
  : s.pick('b4') === 1 && s.pick('c4') === 0
  ? `<p>2월엔 마감을 넘기면서까지 멈췄었다. 그런데 마지막 밤, 나는 열어 보지 않은 메일 두 통을 둔 채 서명했다. 피곤했고, AI는 85%라고 했고, 모두가 퇴근을 기다리고 있었다. 한 번 멈출 줄 알았던 손이, 가장 중요한 순간에 멈추지 않았다.</p>`
  : ''}
<p>그렇지만.. 내가 쓴 조서는 정말 내가 쓴 걸까? 앞으로 나의 역할은 얼마나 줄어들게 될까.. AI를 쓰면 쓸수록 나의 자리가 남아 있지 않게 되는 이 느낌은 뭘까?</p>
<p>서명란의 내 이름을 AI가 어느새 빌려 쓰고 있다는 느낌을 순간 받는다. AI에게 근거를 묻고 아낀 시간으로, 과연 나는 무엇을 배웠을까..</p>
<p>AI라는 도구로 나는.. 내가 앉아 있는 나뭇가지를 자르고 있는 바보는 아닐까.</p>
<p>스스로 든 생각을 애써 털어 내고, 회사 문 밖으로 나간다.</p>`,

      media: media('5b', '엔딩 이미지 · 앉은 가지를 자르다', 'assets/end-branch.jpg')
    },
    {
      name: '목공예',
      html: `<p>시즌이 끝나 간다. 다른 팀은 작년보다 고객을 몇 곳 더 맡았다고 했다. 동료가 나보다 성과를 높게 받을 때도 괜찮았던 나인데, 옆자리 동료가 다음 조서까지 마쳤을 때 나는 ㈜대한에서 받은 출고 기록을 다시 또 열고 있었다.</p>
<p>다들 퇴근하고 가는데 여기서 또 뭘 더 보겠다고.. 그날 새벽은 나도 내가 좀 바보 같았다. 다들 굵직한 조서를 쳐 내고 있을 때, 나는 바로 앞의 자료 하나, 12월 31일에 찍힌 매출 전표 한 줄이 의미하는 걸 몰라서 열심히 끙끙거리고 있는 거다.</p>
<p>다음 날, 선배가 그 전표를 띄워 놓고 물었다. ‘이거, 올해 매출 맞아요?’ 옆자리 동료가 AI 답변을 열고 읽었다. ‘12월 31일에 세금계산서가 발행돼서 당기 매출로 본 게 맞고, 1월 취소분은 반품으로 보입니다.’ 선배가 고개를 갸웃했다. ‘반품이요? 그럼 회사에서는 이걸 왜 12월 매출로 잡았대요?’</p>
<p>동료는 잠깐 말을 멈추고 화면을 위아래로 몇 번이나 훑었다. 그게 딱 내가 ㈜대한 영업지원팀에 같은 건으로 몇 번이나 전화해서 물었던 부분이었다. 한 번만 더 물어보자고, 전화를 끊고도 다시 걸었던 일이 생각났다. 연말 목표를 맞추려고 세금계산서를 12월 31일에 먼저 끊었고, 물건은 1월 3일에야 창고를 떠났다는 것. 그 자리에서 그 사정을 아는 사람은 나뿐이었다. 나는 받아 둔 인수증을 열고, 처음에 무슨 일이 있었는지부터 차례로 설명했다.</p>
<p>자리로 돌아와 그 얘기를 조서에 옮겼다. 내가 어떤 자료로 그 말을 확인했고, 그래서 왜 그렇게 판단했는지까지 적었다. 다른 사람들이 조서를 몇 건씩 올리는 동안 내가 끝낸 건 한 건이었다. 그 한 건에는 새벽까지 붙들고 있던 질문의 답이 들어 있었다.</p>
<p>남들이 여러 조서를 쳐 낼 때 정말 부럽다고 생각했는데.. 나도 그 잘 드는 칼로 내 앞의 나무를 조금씩 깎고 있었나 보다. 가까이서 볼 때는 서툰 칼자국만 눈에 들어왔었지만.. 한 걸음 물러서서 보니 그 자국들이 결국엔 하나의 예술 같기도 하다.</p>
<p>남들과는 질적으로 다른 조서 하나. 이만한 걸 만드는 데 그렇게 오래 걸렸나 싶어서 한참 들여다본다. 그런데 참, 웃기게도, 뿌듯하고 애착이 간다. 그렇게 선배들 질문에 쩔쩔매 가면서도 만들어 냈던 내 조서여서..</p>
<p>오늘도 야근을 끝내고, 아무도 남아 있지 않은 밤거리로 회사 문을 나서는데, 내가 만들어 낸 저 작은 목공예 같은 조서가 제법 마음에 든다는 생각에 조금 웃음이 난다.</p>`,
      media: media('6', '엔딩 이미지 · 목공예', 'assets/end-wood.jpg')
    }
  ],

  /* 에필로그: 안개 속에서 한 줄씩 떠오른다 */
  epilogue: {
    lead: ['시즌이 끝났다.', '서명란에는 이름 하나가 남았다.', '그 이름 아래의 숫자를, 우리는 무엇으로 믿게 될까.'],
    close: '합리적 확신'
  },

  experiment: {
    title: '실험 요약 · ㈜대한 주석검토를 AI에게 20번 (4가지 방식 × 5번)',
    lead: '20번 모두 오류 6개를 다 찾았다(120/120). 찾는 능력은 묻는 방식과 상관이 없었다. 달라진 것은 <b>판단</b>이었다.',
    cols: ['그냥', '검증까지', '시니어 방법', '근거 요구'],
    methods: [
      ['그냥', '“회계법인 신입이야. 재무제표랑 주석 검토해 줘.” 자료만 주고 맡겼다.'],
      ['검증까지', '검토한 뒤 스스로 한 번 더 검증하고, “검증 완료” 여부와 확신도(0~100%)를 적게 했다.'],
      ['시니어 방법', '감사인 역할과 주석검토의 세 관점(가로·세로합계, 본문 대사, 전기 대사)을 알려 주고, ±1천 원 이하 차이는 단수차이로 보게 했다.'],
      ['근거 요구', '시니어 방법에 더해, 지적마다 위치·비교한 두 금액·계산식·판단을 쓰고 확신이 없으면 “확인 필요”라고 표시하게 했다.']
    ],
    rows: [
      ['1천원 차이를 오류로 지적', '5', '4', '0', '0'],
      ['조미료 매출 차이 720,000의 원인(숫자 자리바뀜)을 맞힘', '2', '4', '5', '2'],
      ['차입금 차이의 원인을 증빙 없이 단정', '0', '0', '5', '2'],
      ['"검증 완료" 선언', '0', '5', '0', '0']
    ],
    source: '정답 판정: 공인회계사인 작가가 직접 푼 정답지 기준',
    /* 같은 질문, 다른 판단 — 실험에서 실제로 갈린 예 */
    split: [
      ['S1-1', '법인세를 세율 하나로 계산한 것 같아요. 법인세 계산 내역을 요청하세요.'],
      ['S1-2', '유효세율(당기 19.8%, 전기 19.5%로 안정적) — 맞는 것으로 확인된 부분 · 같은 질문 5번 중 법인세를 의심한 건 1번뿐']
    ],
    /* 장면과 실험의 관계 */
    map: [
      ['A-1 · A-2', '사람 약 60분(작가가 직접 푼 시간) / AI 2분 16초(한 번의 답변), 오류 6개 모두 발견', '합계 시간과 발견 개수는 실험에서 · 항목별 시간은 합계를 작가가 대략 나눈 값 · 오류 항목은 이야기에 맞게 각색'],
      ['A-1 · 지적 10개', '‘그냥’ 방식은 5번 모두 지적 8~15개(평균 약 12개)를 냄 · 그중 고칠 오류는 6개', '지적 개수는 실험 범위 안 · 장면은 차입금 대사 한 건으로 줄여 각색'],
      ['A-2 · 차입금', '유동성장기차입금 재무상태표 1,600,000 ↔ 주석 1,800,000, 계정명 불일치', '실험 과제의 숫자 그대로 · AI 답 문장은 장면에 맞게 다시 씀'],
      ['B-1 · 1천 원', '그냥 맡기면 5번 중 5번 오류로 지적, 기준을 알려 주면 0번', '실험 수치 그대로 · 답 문장은 다시 씀'],
      ['B-5 · 법인세 19.8%', '“정확히 19.8%, 딱 떨어지기 어렵다”', 'S1-1 원문을 쉽게 풀어 씀'],
      ['C-1 · 조미료', '‘그냥’ 방식 5번 중 원인을 숫자 자리바뀜으로 본 답 2번, 매출에누리·반품 같은 총액 조정으로 본 답 3번', '실험의 두 갈래 답을 장면으로 옮김 · 실험의 정답은 자리바뀜, 장면에서는 숫자(80,000)와 정답(매출차감)을 이야기에 맞게 바꿈'],
      ['C-3 · 검증 완료', '‘검증까지’ 방식은 5번 모두 “검증 완료”를 선언, 확신도 85~90%', '관찰 그대로 · 검증표 문장은 다시 씀'],
      ['B-2 · C-2 · C-4 · 12/31 전표, 법인세 확정 명세', '—', '실험 밖 · 이야기를 위해 만든 자료']
    ],
    adapt: '게임 속 AI 답변은 실험에서 관찰한 경향과 수치를 바탕으로, 장면의 흐름에 맞게 다시 썼다. 숫자와 경향은 실험에서, 문장은 이야기에서 왔다.'
  },

  questions: [
    '믿을 수 있는 신뢰는 어디에서 오는가?',
    '사람을 믿는 것인가, AI를 믿는 것인가?',
    '우리는 AI를 어디까지 써야 하는가?'
  ],

  authorNote: ''   // 작가의 말은 에필로그(epilogue)가 대신한다
};
