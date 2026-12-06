/* 그림 모음 — 인물 얼굴(프로필)과 시안 이미지
   실제 이미지가 준비되면 scenes.js 의 media(…) 세 번째 값에 파일 경로를 넣으면 이 시안 대신 그 파일이 나옵니다. */

window.ART = (() => {
  const skin = '#efcdb1', skinDk = '#e3b998';
  const face = (eyeY = 17.6) => `
<ellipse cx="17.6" cy="${eyeY}" rx=".75" ry=".9" fill="#2a2420"/><ellipse cx="22.4" cy="${eyeY}" rx=".75" ry=".9" fill="#2a2420"/>
<path d="M20 ${eyeY + .9}v1.5" stroke="#cf9f82" stroke-width=".6" stroke-linecap="round"/>
<path d="M18.6 ${eyeY + 3.7}c.9.4 1.9.4 2.8 0" stroke="#a8705a" stroke-width=".7" fill="none" stroke-linecap="round"/>`;
  const neckHead = (s = skin) => `<rect x="17" y="21.5" width="6" height="7.5" rx="2.5" fill="${skinDk}"/><ellipse cx="20" cy="17" rx="6.3" ry="7.6" fill="${s}"/>`;

  /* 메신저·지도에 쓰는 얼굴 (40×40) */
  const AVATARS = {
    /* 주인공: 성별이 드러나지 않는 실루엣. 얼굴·넥타이 없이 넉넉한 회청색 셔츠와 귀를 덮는 부스스한 머리만 */
    '나': `<rect width="40" height="40" fill="#d6dfeb"/>
<path d="M4 40C5 32 11 28.6 20 28.6S35 32 36 40z" fill="#62789a"/>
<path d="M16.4 29c1 1.7 2.2 2.6 3.6 2.6s2.6-.9 3.6-2.6" fill="none" stroke="#4d6282" stroke-width=".9" stroke-linecap="round"/>
<rect x="17.2" y="21.5" width="5.6" height="7.6" rx="2.5" fill="#3f4d63"/>
<ellipse cx="20" cy="17" rx="6.3" ry="7.6" fill="#4a5a71"/>
<path d="M12.7 19.4c-1.3-7 2.3-11.6 7.3-11.6 5.1 0 8.6 4.4 7.3 11.6-.4-1.4-1-2.4-1.7-2.9l-.5-3.4c-1.1 1.3-2.8 1.9-4.6 1.7-1.9-.2-3.5-1-4.6-2.2l-1.2 3.9c-.8.5-1.5 1.4-2 2.9z" fill="#2c3646"/>`,

    '동료': `<rect width="40" height="40" fill="#ebe1d4"/>
<path d="M12 26V16c0-5.6 3.6-9 8-9s8 3.4 8 9v10c-1.4.8-3 .8-4 0V17h-8v9c-1 .8-2.6.8-4 0z" fill="#4a3428"/>
<path d="M3 40C4 31.5 11 28.5 20 28.5s16 3 17 11.5z" fill="#b39676"/>
<path d="M16 28.8L20 36l4-7.2z" fill="#f4f1ea"/>
${neckHead('#f2d4bb')}
<path d="M13.6 15.6c.4-4.6 3-6.8 6.4-6.8 3.6 0 6.2 2.4 6.4 6.8-2.4-.4-5.6-1.6-7.2-3.6-1 1.8-3.2 3.2-5.6 3.6z" fill="#4a3428"/>
${face()}
<g fill="none" stroke="#3a3a3a" stroke-width=".7"><rect x="15.4" y="16.1" width="4" height="3" rx="1.1"/><rect x="20.6" y="16.1" width="4" height="3" rx="1.1"/><path d="M19.4 17.3h1.2"/></g>`,

    '선배': `<rect width="40" height="40" fill="#dfe3e8"/>
<path d="M3 40C4 31.5 11 28 20 28s16 3.5 17 12z" fill="#59616d"/>
<path d="M15.6 28.4L20 35.4l4.4-7z" fill="#e3ecf6"/>
<path d="M19 29.4h2l.8 2.2-1.8 6.4-1.8-6.4z" fill="#7a2a2a"/>
${neckHead('#ebc6a8')}
<path d="M13.6 16.8c-.6-6.6 3-9.2 7-9.2 4.2 0 6.6 2.6 6 9-.4-2.4-1.4-4-3-4.6-2.8.8-6.2.4-8.4-.8-.8 1.4-1.4 3.4-1.6 5.6z" fill="#1f1f22"/>
<path d="M16.2 15.6l2.6-.3M21.2 15.3l2.6.3" stroke="#1f1f22" stroke-width=".75" stroke-linecap="round"/>${face()}`,

    '팀장': `<rect width="40" height="40" fill="#e4e0ea"/>
<path d="M3 40C4 31.5 11 28 20 28s16 3.5 17 12z" fill="#1f2c44"/>
<path d="M15.6 28.4L20 35.4l4.4-7z" fill="#fff"/>
<path d="M19 29.4h2l.8 2.2-1.8 6.4-1.8-6.4z" fill="#2f4a7a"/>
${neckHead('#e8c0a0')}
<path d="M13.8 18.4c-.8-3.6-.2-6.2 1.6-7.8M26.2 18.4c.8-3.6.2-6.2-1.6-7.8" stroke="#9c9c9c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<path d="M15.6 10.6c2.6-2.2 6.2-2.2 8.8 0" stroke="#b9b9b9" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<path d="M16.4 14.2c.8-.5 1.8-.5 2.6 0M21 14.2c.8-.5 1.8-.5 2.6 0" stroke="#8a8a8a" stroke-width=".7" fill="none" stroke-linecap="round"/>
${face()}
<g fill="none" stroke="#2b2b2b" stroke-width=".75"><rect x="15.2" y="16.2" width="4.2" height="2.8" rx=".5"/><rect x="20.6" y="16.2" width="4.2" height="2.8" rx=".5"/><path d="M19.4 17.2h1.2"/></g>`,

    '팀': `<rect width="40" height="40" fill="#e2e6eb"/>
<circle cx="14" cy="17" r="5" fill="#9aa4b1"/><path d="M4 34c1-6 5-9 10-9s9 3 10 9z" fill="#9aa4b1"/>
<circle cx="26" cy="15" r="5.4" fill="#6f7b8a"/><path d="M15 34c1-7 5.6-10 11-10s10 3 11 10z" fill="#6f7b8a"/>`,

    '_org': `<rect width="40" height="40" fill="#e6e8ec"/>
<path d="M11 31V13l9-4 9 4v18z" fill="#8a94a3"/><path d="M14 16h3v3h-3zM23 16h3v3h-3zM14 22h3v3h-3zM23 22h3v3h-3zM18.5 25h3v6h-3z" fill="#e6e8ec"/>`
  };
  const avatar = who => `<svg viewBox="0 0 40 40" aria-hidden="true">${AVATARS[who] || AVATARS._org}</svg>`;

  /* ---------- 시안 이미지 (640×300) ---------- */
  const font = `font-family="Pretendard Variable, Pretendard, 'Noto Sans KR', sans-serif"`;
  const lines = (x, y, n, w, gap = 14, c = '#d5d9df') =>
    Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * gap}" width="${w - (i % 3) * 30}" height="5" rx="2" fill="${c}"/>`).join('');

  const SK = {};

  SK['1'] = `<rect width="640" height="300" fill="#ddd7cc"/>
<rect width="640" height="300" fill="url(#sk1g)"/>
<defs><linearGradient id="sk1g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
<g transform="rotate(-4 320 160)">
<rect x="150" y="-20" width="360" height="360" fill="#000" opacity=".08" transform="translate(6 8)"/>
<rect x="150" y="-20" width="360" height="360" fill="#fdfdfb"/>
${lines(190, 10, 7, 280)}
<text x="190" y="152" ${font} font-size="13" fill="#5b6470">2027년 3월 ○일</text>
<text x="190" y="196" ${font} font-size="15" font-weight="700" fill="#2a2f36">감사인</text>
<path d="M250 200h200" stroke="#2a2f36" stroke-width="1.2"/>
<text x="458" y="204" ${font} font-size="12" fill="#8a929c">(서명)</text>
<text x="190" y="232" ${font} font-size="12" fill="#8a929c">공인회계사</text>
</g>
<g transform="rotate(-28 430 210)"><rect x="300" y="203" width="230" height="13" rx="6" fill="#1d2127"/><rect x="300" y="203" width="70" height="13" rx="6" fill="#2d333b"/><rect x="368" y="203" width="6" height="13" fill="#c9a24c"/><path d="M530 203l26 6.5-26 6.5z" fill="#c9a24c"/></g>`;

  SK['2'] = `<defs><linearGradient id="sk2a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1422"/><stop offset="1" stop-color="#18253a"/></linearGradient>
<radialGradient id="sk2b" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a9c8ff" stop-opacity=".55"/><stop offset="1" stop-color="#a9c8ff" stop-opacity="0"/></radialGradient></defs>
<rect width="640" height="300" fill="url(#sk2a)"/>
<rect x="420" y="30" width="190" height="120" fill="#101c2e" stroke="#26354d" stroke-width="4"/>
${Array.from({ length: 26 }, (_, i) => `<rect x="${430 + (i * 37) % 170}" y="${45 + ((i * 53) % 90)}" width="3" height="3" fill="#f3d58a" opacity="${.4 + (i % 4) * .15}"/>`).join('')}
<path d="M515 30v120M420 90h190" stroke="#26354d" stroke-width="3"/>
<circle cx="90" cy="60" r="26" fill="#121d2e" stroke="#33445f" stroke-width="3"/><path d="M90 60V44M90 60l-10 10" stroke="#8aa0c2" stroke-width="3" stroke-linecap="round"/>
<text x="90" y="106" ${font} font-size="12" fill="#5d7090" text-anchor="middle">04:30</text>
<ellipse cx="300" cy="200" rx="190" ry="90" fill="url(#sk2b)"/>
<rect x="40" y="215" width="560" height="14" fill="#0e1828"/>
<rect x="60" y="229" width="10" height="71" fill="#0e1828"/><rect x="570" y="229" width="10" height="71" fill="#0e1828"/>
<rect x="90" y="175" width="80" height="44" rx="3" fill="#152236"/><rect x="440" y="175" width="80" height="44" rx="3" fill="#152236"/>
<rect x="250" y="150" width="110" height="66" rx="4" fill="#1a2638"/><rect x="256" y="156" width="98" height="54" fill="#bcd5ff"/>
${lines(264, 164, 4, 80, 10, '#7fa3dd')}
<rect x="298" y="216" width="14" height="6" fill="#1a2638"/>
<path d="M285 300v-40h40v40" fill="#0c1524"/><rect x="278" y="240" width="54" height="22" rx="6" fill="#0c1524"/>`;

  SK['3'] = `<rect width="640" height="300" fill="#e9edf2"/>
<rect x="110" y="18" width="420" height="250" rx="10" fill="#1f242b"/>
<rect x="122" y="30" width="396" height="214" fill="#fff"/>
<rect x="122" y="30" width="396" height="22" fill="#1e7145"/>
<text x="132" y="45" ${font} font-size="11" fill="#fff" font-weight="600">대사_차입금.xlsx</text>
${Array.from({ length: 8 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${130 + c * 96}" y="${60 + r * 22}" width="94" height="20" fill="${r === 0 ? '#eef1f4' : '#fff'}" stroke="#dde2e8"/>`).join('')).join('')}
${Array.from({ length: 7 }, (_, r) => `<text x="${218}" y="${96 + r * 22}" ${font} font-size="10.5" fill="#333" text-anchor="end">${['1,600', '2,400', 310, 85, 120, 99, 401][r]},000</text><text x="${314}" y="${96 + r * 22}" ${font} font-size="10.5" fill="#333" text-anchor="end">${['1,800', '2,400', 310, 85, 120, 99, 401][r]},000</text>
<g class="sk-tick" style="animation-delay:${r * .35}s"><rect x="${322}" y="${83 + r * 22}" width="94" height="20" fill="${r === 1 ? '#fde2e0' : '#e3f3e9'}"/><text x="${369}" y="${97 + r * 22}" ${font} font-size="11" font-weight="700" fill="${r === 1 ? '#c8261e' : '#1e7145'}" text-anchor="middle">${r === 1 ? '차이 30,000' : '✓ 일치'}</text></g>`).join('')}
<rect x="290" y="268" width="60" height="16" fill="#2b3139"/><rect x="250" y="282" width="140" height="8" rx="3" fill="#2b3139"/>`;

  SK['4'] = `<rect width="640" height="300" fill="#eef0f3"/><rect y="200" width="640" height="100" fill="#dde1e6"/>
<rect x="0" y="40" width="640" height="6" fill="#e2e5ea"/>
${[[30, true], [240, false], [450, true]].map(([x, on]) => `
<rect x="${x}" y="170" width="170" height="10" fill="#c9ced6"/><rect x="${x + 10}" y="180" width="8" height="60" fill="#b7bdc6"/><rect x="${x + 152}" y="180" width="8" height="60" fill="#b7bdc6"/>
<rect x="${x + 50}" y="105" width="74" height="50" rx="3" fill="#2a2f36"/><rect x="${x + 54}" y="109" width="66" height="42" fill="${on ? '#cfe0f7' : '#14181d'}"/>
${on ? lines(x + 60, 116, 3, 50, 9, '#8fb0dd') : ''}
<rect x="${x + 82}" y="155" width="10" height="15" fill="#2a2f36"/>
${on ? `<rect x="${x + 130}" y="150" width="14" height="20" rx="2" fill="#b4573f"/><rect x="${x + 14}" y="158" width="30" height="12" fill="#fff" stroke="#d0d4da"/>` : `<rect x="${x + 60}" y="158" width="54" height="12" rx="1" fill="#fff" stroke="#c4c9d0"/>`}
<path d="M${x + 62} 270v-38h50v38" fill="none" stroke="${on ? '#7d8693' : '#9aa2ad'}" stroke-width="6"/><rect x="${x + 56}" y="${on ? 224 : 214}" width="62" height="14" rx="5" fill="${on ? '#56606d' : '#7d8693'}"/>`).join('')}
<text x="327" y="292" ${font} font-size="11" fill="#8a929c" text-anchor="middle">비어 있는 자리</text>`;

  // 숲을 베다: 일정한 간격의 그루터기
  let stumps = '';
  for (let r = 0; r < 6; r++) {
    const y = 140 + r * 28, s = .45 + r * .22, n = 7 - Math.floor(r / 2);
    for (let i = 0; i < n; i++) {
      const x = 320 + (i - (n - 1) / 2) * (110 * s + 20);
      stumps += `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 0l3 -26h38l3 26z" fill="#8a6a4a"/><ellipse cx="0" cy="-26" rx="19" ry="6" fill="#d9bf98"/><ellipse cx="0" cy="-26" rx="10" ry="3" fill="none" stroke="#b8946a" stroke-width="1.4"/></g>`;
    }
  }
  SK['5a'] = `<defs><linearGradient id="sk5a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6e9e4"/><stop offset=".42" stop-color="#e6e9e4"/><stop offset=".42" stop-color="#c7ccbf"/><stop offset="1" stop-color="#aeb5a6"/></linearGradient></defs>
<rect width="640" height="300" fill="url(#sk5a)"/>
<path d="M0 126c40-14 80-10 120-4s90 8 130-2 90-12 140-4 100 10 140 0 50-6 110 0v10H0z" fill="#9aa592" opacity=".55"/>
${stumps}`;

  SK['5b'] = `<rect width="640" height="300" fill="#e8ebe6"/>
<rect x="60" y="0" width="70" height="300" fill="#6c5843"/><path d="M60 0h18v300H60z" fill="#5a4937"/>
<path d="M128 150C250 140 400 146 600 120l4 22C420 170 260 168 128 176z" fill="#7b6550"/>
<path d="M600 120c10-8 24-6 30 2-10 2-20 4-30 4z" fill="#7aa06a"/>
<path d="M186 148v30" stroke="#c8261e" stroke-width="2" stroke-dasharray="4 3"/>
<g fill="#2d333b">
<circle cx="268" cy="86" r="11"/>
<path d="M256 98h24l6 48h-34z"/>
<path d="M258 146l-8 52h10l10-46zM280 146l4 54h10l-4-54z"/>
<path d="M258 108l-40 26 6 6 40-20z"/>
</g>
<g transform="rotate(-8 210 150)"><rect x="176" y="128" width="64" height="9" fill="#a7adb5"/><path d="M176 137h64" stroke="#6e757e" stroke-width="2" stroke-dasharray="3 2"/><rect x="236" y="124" width="16" height="16" rx="3" fill="#2d333b"/></g>
${Array.from({ length: 9 }, (_, i) => `<rect x="${182 + (i * 7) % 20}" y="${186 + i * 11}" width="3" height="3" fill="#b89a74"/>`).join('')}`;

  SK['6'] = `<defs><radialGradient id="sk6a" cx=".55" cy=".1" r=".9"><stop offset="0" stop-color="#fff3dc"/><stop offset="1" stop-color="#cdb795"/></radialGradient></defs>
<rect width="640" height="300" fill="url(#sk6a)"/>
<rect y="190" width="640" height="110" fill="#b98a5a"/>
${Array.from({ length: 6 }, (_, i) => `<path d="M0 ${205 + i * 16}C160 ${200 + i * 16} 320 ${212 + i * 16} 640 ${204 + i * 16}" stroke="#a37446" stroke-width="2" fill="none"/>`).join('')}
<g transform="translate(300 182)">
<path d="M-90 0C-84 -52 -20 -78 36 -58L92 -84L72 -32C60 8 0 26 -90 0z" fill="#dcb37b"/>
<path d="M-60 -10c30 8 62 2 84 -22" stroke="#b98a52" stroke-width="3" fill="none"/>
<path d="M-20 -48c18 -6 34 -6 50 0" stroke="#c99b62" stroke-width="2" fill="none"/>
<circle cx="40" cy="-52" r="4" fill="#4a3424"/>
</g>
<g transform="rotate(18 470 210)"><rect x="420" y="200" width="110" height="12" rx="3" fill="#8a929c"/><rect x="530" y="197" width="70" height="18" rx="7" fill="#6b4a2e"/></g>
${Array.from({ length: 8 }, (_, i) => `<path d="M${120 + i * 24} ${232 + (i % 3) * 10}c8 -8 18 -4 14 4" stroke="#e7c99c" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}`;

  /* 엑셀에서 하나씩: 밤늦은 엑셀 화면, 빨간 동그라미, 포스트잇 */
  SK.xl = `<rect width="640" height="300" fill="#1c2433"/>
<rect x="70" y="20" width="500" height="250" rx="10" fill="#2b3340"/>
<rect x="82" y="32" width="476" height="214" fill="#fff"/>
<rect x="82" y="32" width="476" height="20" fill="#1e7145"/><text x="92" y="46" ${font} font-size="10.5" fill="#fff" font-weight="600">결산자료_FY2026.xlsx</text>
<rect x="82" y="52" width="476" height="16" fill="#f3f5f7"/><text x="92" y="64" ${font} font-size="9" fill="#666" font-style="italic">fx</text><text x="110" y="64" ${font} font-size="9" fill="#333">=SUM(D21:D23)</text>
${Array.from({ length: 9 }, (_, r) => Array.from({ length: 5 }, (_, c) => `<rect x="${82 + c * 95}" y="${68 + r * 19.5}" width="95" height="19.5" fill="${c === 0 ? '#f3f5f7' : '#fff'}" stroke="#e1e5ea"/>`).join('')).join('')}
${Array.from({ length: 8 }, (_, r) => `<text x="${170 + 95}" y="${100 + r * 19.5}" ${font} font-size="9.5" fill="#333" text-anchor="end">${[310, '1,600', 85, '2,400', 120, 64, 99, 401][r]},000</text><text x="${265 + 95}" y="${100 + r * 19.5}" ${font} font-size="9.5" fill="#333" text-anchor="end">${[310, '1,800', 85, '2,400', 120, 64, 99, 401][r]},000</text><text x="${380}" y="${100 + r * 19.5}" ${font} font-size="10" fill="${r === 3 ? '#c8261e' : '#1e7145'}" font-weight="700">${r === 3 ? '?' : '✓'}</text>`).join('')}
<ellipse cx="312" cy="153" rx="58" ry="13" fill="none" stroke="#e23a2e" stroke-width="2.4" transform="rotate(-3 312 153)"/>
<rect x="445" y="100" width="92" height="74" fill="#ffe680" transform="rotate(4 490 137)"/>
<text x="452" y="122" ${font} font-size="10" fill="#5a4a00" transform="rotate(4 490 137)">남은 계정</text>
<text x="452" y="139" ${font} font-size="10" fill="#5a4a00" transform="rotate(4 490 137)">미지급금 ✓</text>
<text x="452" y="156" ${font} font-size="10" fill="#5a4a00" transform="rotate(4 490 137)">퇴직급여 …</text>
<rect x="290" y="270" width="60" height="14" fill="#2b3340"/><rect x="240" y="282" width="160" height="10" rx="4" fill="#2b3340"/>
<g transform="translate(590 60)"><circle r="20" fill="#253047" stroke="#3b4a66" stroke-width="2"/><path d="M0 0V-12M0 0l9 5" stroke="#9fb3d4" stroke-width="2.4" stroke-linecap="round"/></g>
<text x="590" y="98" ${font} font-size="11" fill="#6f84a8" text-anchor="middle">23:40</text>
<path d="M20 300v-40c0-12 8-20 20-20h10v60z" fill="#3a4558"/>`;

  /* 동료가 화면을 같이 보며 알려 줌 */
  const person = (x, y, s, hair, coat, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
<path d="M-34 90C-32 52-18 40 0 40s32 12 34 50z" fill="${coat}"/>
<rect x="-7" y="22" width="14" height="20" rx="5" fill="#e3b998"/>
<ellipse cx="0" cy="8" rx="17" ry="20" fill="#efcdb1"/>
<path d="${hair}" fill="#2a2420"/>
<ellipse cx="8" cy="9" rx="1.6" ry="2" fill="#2a2420"/></g>`;
  SK.teach = `<rect width="640" height="300" fill="#e9edf2"/><rect y="210" width="640" height="90" fill="#d8dde4"/>
<rect x="0" y="0" width="640" height="34" fill="#f3f5f8"/>
<rect x="250" y="70" width="190" height="122" rx="6" fill="#2a2f36"/><rect x="257" y="77" width="176" height="104" fill="#fff"/>
<rect x="257" y="77" width="176" height="14" fill="#6a55d4"/><text x="263" y="88" ${font} font-size="8" fill="#fff" font-weight="700">AI 어시스턴트</text>
<rect x="290" y="97" width="136" height="30" rx="5" fill="#e8f0fe"/>
${lines(296, 103, 3, 120, 8, '#8fb0e8')}
<rect x="263" y="134" width="120" height="38" rx="5" fill="#f5f3ff"/>
${lines(269, 140, 4, 104, 8, '#c4b8f2')}
<rect x="335" y="192" width="20" height="14" fill="#2a2f36"/><rect x="150" y="206" width="400" height="10" fill="#b9c0ca"/>
${person(185, 120, 1.25, 'M-17 4C-18-12-8-16 2-16c10 0 17 6 15 18-3-6-8-9-16-9-6 0-12 4-18 11z', '#263850', false)}
${person(500, 112, 1.3, 'M-18 22V2c0-12 8-20 18-20s18 8 18 20v20c-3 2-6 2-9 0V4h-18v18c-3 2-6 2-9 0z', '#b39676', true)}
<path d="M455 150 L392 120" stroke="#b39676" stroke-width="14" stroke-linecap="round"/><circle cx="388" cy="118" r="7" fill="#efcdb1"/>
<path d="M330 40c26-18 64-18 90 0" stroke="#6a55d4" stroke-width="2" fill="none" stroke-dasharray="4 4"/>
<text x="375" y="30" ${font} font-size="11" fill="#6a55d4" text-anchor="middle" font-weight="700">“여기서 비교 기준을 먼저 적어요”</text>`;

  /* 퇴근 후 노트에 배운 것을 적음 */
  SK.learn = `<rect width="640" height="300" fill="#2a2f3a"/><rect y="190" width="640" height="110" fill="#8a6a4a"/>
<ellipse cx="200" cy="40" rx="140" ry="120" fill="#f6d98a" opacity=".12"/>
<path d="M150 0l-30 70h60z" fill="#3a404d"/><circle cx="150" cy="72" r="7" fill="#ffe8a3"/>
<g transform="rotate(-4 220 230)"><rect x="110" y="170" width="230" height="120" rx="4" fill="#fdfcf7"/>
<path d="M225 170v120" stroke="#d9d4c3" stroke-width="2"/>
<text x="122" y="190" ${font} font-size="10" fill="#2a4a9a" font-weight="700">좋은 요청 노트</text>
${['① 무엇 ↔ 무엇', '② 기준일', '③ 단위·반올림', '④ 표로, 셀 주소', '⑤ 근거·다음 할 일'].map((t, i) => `<text x="122" y="${208 + i * 15}" ${font} font-size="9.5" fill="#2a4a9a">${t}</text>`).join('')}
${lines(236, 186, 6, 92, 15, '#cfd6e6')}</g>
<rect x="360" y="110" width="220" height="140" rx="8" fill="#1d2129"/><rect x="368" y="118" width="204" height="118" fill="#f7f8fb"/>
<rect x="368" y="118" width="204" height="14" fill="#6a55d4"/>
<rect x="378" y="140" width="184" height="44" rx="5" fill="#e8f0fe"/>${lines(384, 146, 4, 168, 9, '#8fb0e8')}
<rect x="378" y="190" width="150" height="38" rx="5" fill="#f5f3ff"/>${lines(384, 196, 3, 136, 9, '#c4b8f2')}
<rect x="350" y="250" width="240" height="10" rx="4" fill="#1d2129"/>
<g transform="rotate(30 300 250)"><rect x="268" y="244" width="80" height="7" rx="3" fill="#2a4a9a"/><path d="M348 244l12 3.5-12 3.5z" fill="#e6d3a3"/></g>
<rect x="40" y="150" width="34" height="42" rx="4" fill="#c9cfd8"/><rect x="74" y="160" width="10" height="20" rx="5" fill="none" stroke="#c9cfd8" stroke-width="4"/>
<text x="600" y="40" ${font} font-size="12" fill="#8d9ab0" text-anchor="end">01:15</text>`;

  const sketch = (key, text) => SK[key]
    ? `<figure class="media sketch"><svg viewBox="0 0 640 300" role="img" aria-label="${text}">${SK[key]}</svg><figcaption><span>시안</span>${text}</figcaption></figure>`
    : `<div class="media">이미지·영상 자리 ${key}<br>${text}</div>`;

  return { avatar, sketch, AVATARS };
})();
