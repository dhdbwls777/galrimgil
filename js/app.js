/* 지도 · 이동 · 조서 화면을 움직이는 코드 (이야기 글은 scenes.js, 그림은 art.js) */
(() => {
  const G = window.GAME;
  const N = G.nodes;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const KEY = 'hapri-galrimgil-v3';
  const PG = '<hr class="pg">';
  const $ = s => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 길(간선) 목록 만들기 ---------- */
  const ENDS = Object.keys(N).filter(k => N[k].kind === 'end');
  const EDGES = [];
  for (const [id, n] of Object.entries(N)) {
    const tos = n.choices
      ? n.choices.flatMap(c => (c.to === 'END' ? ENDS : [c.to]))
      : n.next ? [n.next] : [];
    for (const to of [...new Set(tos)]) EDGES.push({ id: `${id}>${to}`, from: id, to });
  }
  const curve = (a, b) => {
    const m = (a.y + b.y) / 2;
    return `M${a.x} ${a.y} C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.y}`;
  };
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  /* 매번 같은 값이 나오는 난수 (도시 블록 배치용) */
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  /* ---------- 지도 기호 ---------- */
  const ICONS = {
    fork: '<path d="M0 6V0M0 0L-4.5 -4.5M0 0L4.5 -4.5M-4.5 -4.5h3M-4.5 -4.5v3M4.5 -4.5h-3M4.5 -4.5v3"/>',
    e0: '<path d="M-6 5h12M-4 5V0M4 5V0"/><ellipse cx="0" cy="0" rx="4" ry="1.6"/>',
    e1: '<path d="M-6 5C-2 2 1 -1 6 -4M-1 1.5L1 -4"/><path d="M-3 -3l2 6" stroke-dasharray="1.4 1.2"/>',
    e2: '<path d="M-6 3C-5 -2 0 -4 3 -2.4L6.5 -4L5 -.8C4 2.6 0 4 -6 3z"/>',
    epi: '<path d="M0 -4C-2.4 -5.4 -4.8 -5.4 -6.4 -4.8V4.8C-4.8 4 -2.4 4 0 5.6C2.4 4 4.8 4 6.4 4.8V-4.8C4.8 -5.4 2.4 -5.4 0 -4zM0 -4V5.6"/>'
  };
  const PIN = 'M0 0C-3.4 -6 -11 -10.5 -11 -19.5A11 11 0 1 1 11 -19.5C11 -10.5 3.4 -6 0 0z';

  function buildMap(svg, interactive) {
    svg.setAttribute('viewBox', `0 0 ${G.W} ${G.H}`);
    svg.innerHTML = '';
    const P = svg.id;
    const defs = el('defs', {}, svg);
    defs.innerHTML = `
<pattern id="${P}-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#eef0f3"/><rect width="2.2" height="7" fill="#e1e5ea"/></pattern>
<radialGradient id="${P}-cone" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(38)"><stop offset="0" stop-color="#1a73e8" stop-opacity=".55"/><stop offset="1" stop-color="#1a73e8" stop-opacity="0"/></radialGradient>
<filter id="${P}-sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.4" flood-color="#0b1b33" flood-opacity=".28"/></filter>
<clipPath id="${P}-av"><circle r="12.5"/></clipPath>`;

    /* 1) 바닥과 도시 블록 */
    const city = el('g', { class: 'city' }, svg);
    el('rect', { x: -1500, y: -400, width: G.W + 3000, height: G.H + 800, class: 'ground' }, city);
    const RIVER = 1392;
    const bw = 70, bh = 58;
    let blocks = '';
    for (let cx = -560; cx < G.W + 560; cx += bw) {
      for (let cy = -120; cy < G.H + 200; cy += bh) {
        const avenueX = Math.round(cx / bw) % 4 === 0 ? 5 : 0;
        const avenueY = Math.round(cy / bh) % 5 === 0 ? 5 : 0;
        const x = cx + 4 + avenueX, y = cy + 4 + avenueY, w = bw - 8 - avenueX, h = bh - 8 - avenueY;
        if (y + h > RIVER - 26 && y < RIVER + 26) continue;
        const r = hash(cx, cy);
        if (r < 0.07) { blocks += `<rect class="park" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>`; continue; }
        blocks += `<rect class="blk" x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>`;
        const split = 0.35 + r * 0.3;
        if (r > 0.5) blocks += `<rect class="bld" x="${x + 3}" y="${y + 3}" width="${w * split - 4}" height="${h - 6}" rx="1"/><rect class="bld" x="${x + w * split + 1}" y="${y + 3}" width="${w * (1 - split) - 4}" height="${h * .55}" rx="1"/>`;
        else blocks += `<rect class="bld" x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h * split}" rx="1"/>`;
      }
    }
    /* 거리 이름 (블록 사이 넓은 길) */
    const ROADS_H = ['대사로', '증빙길', '주석로', '결산대로', '검토길', '마감로', '서명길', '확신대로', '원장길'];
    const ROADS_V = ['차입금길', '중요성대로', '공정가치로'];
    let k = 0;
    for (let cy = -120; cy < G.H + 200; cy += bh) {
      if (Math.round(cy / bh) % 5 !== 0 || Math.abs(cy - RIVER) < 60) continue;
      const nm = ROADS_H[k++ % ROADS_H.length];
      blocks += `<text class="street" x="8" y="${cy + 5}">${nm}</text><text class="street" x="${G.W + 150}" y="${cy + 5}">${nm}</text>`;
    }
    [0, 280].forEach((ax, i) => {
      for (let y = 260 + i * 300; y < G.H; y += 620) {
        blocks += `<text class="street" transform="translate(${ax - 1.5} ${y}) rotate(90)">${ROADS_V[(i + Math.round(y / 620)) % ROADS_V.length]}</text>`;
      }
    });
    city.insertAdjacentHTML('beforeend', blocks);
    el('path', { class: 'river', d: `M-1500 ${RIVER - 14} C-200 ${RIVER - 30} 200 ${RIVER + 6} ${G.W + 1500} ${RIVER - 18} V${RIVER + 16} C200 ${RIVER + 34} -200 ${RIVER + 2} -1500 ${RIVER + 18} Z` }, city);
    el('text', { x: G.W - 14, y: RIVER + 4, class: 'river-lab', 'text-anchor': 'end' }, city).textContent = '결산천';

    /* 2) 길(도로) */
    const groad = el('g', { class: 'roads' }, svg);
    for (const e of EDGES) el('path', { d: curve(N[e.from], N[e.to]), class: 'road-c' }, groad);
    for (const e of EDGES) el('path', { d: curve(N[e.from], N[e.to]), class: 'road' }, groad);

    /* 3) 미확인 구역 */
    const fog = el('g', { class: 'fogzone' }, svg);
    const fogRect = el('rect', { x: -1500, y: 0, width: G.W + 3000, height: G.H + 800, fill: `url(#${P}-hatch)` }, fog);
    const fogLine = el('line', { x1: -1500, x2: G.W + 1500, y1: 0, y2: 0, class: 'fog-line' }, fog);
    const fogLab = el('text', { x: G.W - 12, y: 0, class: 'fog-lab', 'text-anchor': 'end' }, fog);
    fogLab.textContent = '미확인 구역';

    /* 4) 구역(막) 이름 */
    const gb = el('g', { class: 'bands' }, svg);
    G.bands.forEach((b, i) => {
      if (i) el('line', { x1: -1500, x2: G.W + 1500, y1: b.y0, y2: b.y0, class: 'band-line' }, gb);
      el('text', { x: 12, y: b.y0 + 24, class: 'band-lab' }, gb).textContent = b.label;
    });

    /* 5) 경로 */
    const ge = el('g', { class: 'edges' }, svg);
    const gw = el('g', { class: 'walks' }, svg);
    const gn = el('g', { class: 'nodes' }, svg);
    const m = { svg, P, edges: {}, walks: {}, nodes: {}, fogRect, fogLine, fogLab, me: null };
    for (const e of EDGES) {
      const d = curve(N[e.from], N[e.to]);
      m.edges[e.id] = el('path', { d, class: 'e' }, ge);
      m.walks[e.id] = el('path', { d, class: 'w' }, gw);
    }

    /* 6) 장소 표시 */
    for (const [id, n] of Object.entries(N)) {
      const g = el('g', { class: 'node k-' + n.kind, 'data-id': id, transform: `translate(${n.x} ${n.y})` }, gn);
      let mark;
      if (n.kind === 'fork') {
        mark = `<rect class="pin" x="-10" y="-10" width="20" height="20" rx="3" transform="rotate(45)"/><g class="ico">${ICONS.fork}</g>`;
      } else if (n.kind === 'end' || n.kind === 'epi') {
        mark = `<path class="pin" d="${PIN}" filter="url(#${P}-sh)"/><g class="ico" transform="translate(0 -19.5)">${ICONS[id] || ICONS.epi}</g><text class="qm" y="-15.5" text-anchor="middle">?</text>`;
      } else {
        mark = '<circle class="pin" r="8.5"/><circle class="core" r="3.4"/>';
      }
      g.innerHTML = `<circle class="ring" r="20"/>${mark}`;

      const below = n.kind === 'end' || n.kind === 'epi';
      const side = below ? 'below' : n.x > 200 ? 'left' : 'right';
      const lx = side === 'left' ? -18 : side === 'right' ? 18 : 0;
      const ly = below ? 24 : 4.5;
      const anchor = side === 'left' ? 'end' : side === 'right' ? 'start' : 'middle';
      if (!below) el('text', { x: lx, y: ly - 15, class: n.q ? 'code q' : 'code', 'text-anchor': anchor }, g).textContent = n.q || n.ref;
      const t = el('text', { x: lx, y: ly, class: 'lab', 'text-anchor': anchor }, g);

      m.nodes[id] = { g, t };
      if (interactive) {
        g.addEventListener('click', () => onNode(id));
        g.addEventListener('keydown', ev => {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onNode(id); }
        });
      }
    }

    /* 7) 나 (현재 위치) */
    const me = el('g', { class: 'me' }, svg);
    me.innerHTML = `<circle class="acc" r="24"/>
<path class="cone" d="M0 0L-15 -33A36 36 0 0 1 15 -33Z" fill="url(#${P}-cone)"/>
<circle class="dot-o" r="8"/><circle class="dot" r="5.6"/>
<g class="me-pin" filter="url(#${P}-sh)"><g class="bob">
  <path class="stem" d="M-5 -24L0 -15L5 -24Z"/>
  <circle class="ring-w" cy="-38" r="15"/>
  <g transform="translate(0 -38)" clip-path="url(#${P}-av)"><svg x="-12.5" y="-12.5" width="25" height="25" viewBox="0 0 40 40">${ART.AVATARS['나']}</svg></g>
</g></g>`;
    m.me = me;
    m.cone = me.querySelector('.cone');
    return m;
  }

  /* ---------- 상태 ---------- */
  const fresh = () => ({ cur: 'p0', score: 0, path: [], seen: ['p0'], walked: [], dead: [], times: {}, skipped: {}, minor: {}, snaps: {} });
  const load = () => {
    try { const s = JSON.parse(localStorage.getItem(KEY)); return s && N[s.cur] ? Object.assign(fresh(), s) : null; } catch { return null; }
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };

  /* 지금까지 본 결말 모음 (다시 시작해도 남음) */
  const EKEY = 'hapri-endings';
  const gotEnds = () => { try { return JSON.parse(localStorage.getItem(EKEY)) || []; } catch { return []; } };
  const addEnd = i => { const a = gotEnds(); if (!a.includes(i)) { a.push(i); try { localStorage.setItem(EKEY, JSON.stringify(a)); } catch {} } };
  const forkOf = q => Object.keys(N).find(k => N[k].q === q);
  const clone = o => JSON.parse(JSON.stringify(o));

  /* 갈림길로 되돌아가기: 그 갈림길에서 고르기 직전 상태로 돌린다 */
  function rewind(id) {
    const snap = st.snaps && st.snaps[id];
    if (!snap || busy) return;
    const snaps = st.snaps;
    stopTimers();
    st = clone(snap);
    st.snaps = {};
    for (const p of st.path) if (snaps[p.id]) st.snaps[p.id] = snaps[p.id];
    save();
    const layer = $('#layer');
    layer.classList.remove('open'); layer.hidden = true; $('#game').classList.remove('split');
    render(map, st, true);
    hud();
    requestAnimationFrame(() => follow(N[id].y, true));
    nav('fork', `되돌아왔다 · ${N[id].q}`, N[id].label, '다른 경로 고르기');
    requestAnimationFrame(() => $('#toast').classList.add('show'));
  }

  /* 다른 결말 보기 상자 (결말·에필로그 끝에) */
  function otherEndsHtml() {
    const got = gotEnds();
    const forks = st.path.filter(p => p.id && st.snaps && st.snaps[p.id]);
    return `<div class="redo"><div class="redo-hd"><b>다른 결말 보기</b><span>모은 결말 <b>${got.length}</b> / ${G.endings.length}</span></div>
<ul class="redo-ends">${G.endings.map((e, i) => `<li class="${got.includes(i) ? 'got' : ''}">${got.includes(i) ? e.name : '???'}</li>`).join('')}</ul>
<p>지나온 갈림길로 되돌아가 다른 경로를 골라 볼 수 있다. 앞부분은 다시 읽지 않아도 된다.</p>
<div class="redo-btns">${forks.map(p => `<button data-rewind="${p.id}"><small>${p.q} · ${N[p.id].label}</small>“${p.text}” 대신 다른 길로 ↺</button>`).join('')}</div></div>`;
  }

  let st = load() || fresh();
  let busy = false;
  let map = null;

  /* 갈림길에 서 있으면 갈 수 있는 길을 주황으로 표시 */
  function hintEdges(s) {
    const n = N[s.cur];
    if (n.kind !== 'fork') return [];
    return n.choices.map(c => `${s.cur}>${c.to === 'END' ? 'e' + (s.score + c.v) : c.to}`);
  }

  function render(m, s, interactive) {
    const hints = hintEdges(s);
    for (const e of EDGES) {
      m.walks[e.id].classList.toggle('done', s.walked.includes(e.id));
      m.edges[e.id].classList.toggle('dead', s.dead.includes(e.id));
      m.edges[e.id].classList.toggle('hint', hints.includes(e.id));
    }
    for (const [id, r] of Object.entries(m.nodes)) {
      const n = N[id];
      const seen = s.seen.includes(id);
      const cur = id === s.cur;
      r.g.classList.toggle('cur', cur);
      r.g.classList.toggle('seen', seen && !cur);
      r.g.classList.toggle('fog', !seen);
      const got = n.kind === 'end' && gotEnds().includes(n.ending);
      r.g.classList.toggle('got', got && !seen);
      r.t.textContent = seen || got || n.kind !== 'end' ? n.label : '도착지 미확인';
      if (interactive) {
        r.g.setAttribute('tabindex', seen ? '0' : '-1');
        r.g.setAttribute('role', seen ? 'button' : 'img');
        r.g.setAttribute('aria-label', seen
          ? `${n.ref} ${n.label}${cur ? ' — 현재 위치, 눌러서 조서 열기' : ' — 지나온 곳, 다시 읽기'}`
          : '아직 가 보지 않은 곳');
      }
    }
    // 지금 위치보다 아래는 미확인 구역
    const reach = N[s.cur].y + 60;
    m.fogRect.setAttribute('y', reach);
    m.fogLine.setAttribute('y1', reach); m.fogLine.setAttribute('y2', reach);
    m.fogLab.setAttribute('y', reach + 18);
    // 결말·에필로그 핀 위에서는 표지가 가려지지 않게 옆에 선다
    const side = /end|epi/.test(N[s.cur].kind) ? 24 : 0;
    setMe(m, N[s.cur].x + side, N[s.cur].y);
  }

  function setMe(m, x, y, heading) {
    m.me.setAttribute('transform', `translate(${x} ${y})`);
    if (heading != null) m.cone.setAttribute('transform', `rotate(${heading})`);
  }

  const ACT_DATE = { '프롤로그': '2027. 3. 15.', '1막 · 속도': '2027. 1. 6.', '2막 · 변화': '2027. 2. 14.', '3막 · 의문': '2027. 3. 10.', '결말': '2027. 3. 15.', '에필로그': '2027. 3. 15.' };
  function hud() {
    const n = N[st.cur];
    $('#hudAct').textContent = `${n.act} · ${n.ref}`;
    $('#sysDate').textContent = ACT_DATE[n.act] || '';
    document.querySelectorAll('.hud-forks i').forEach((i, k) => {
      const p = st.path[k];
      i.className = p ? (p.v ? 'on u' : 'on') : '';
      i.title = p ? `${p.q}: ${p.text} — 눌러서 다시 보기·되돌아가기` : '';
      i.tabIndex = p ? 0 : -1;
      i.setAttribute('role', p ? 'button' : 'presentation');
      i.onclick = p ? () => { if (!busy) openSheet(p.id || forkOf(p.q), true); } : null;
      i.onkeydown = p ? e => { if (e.key === 'Enter') i.onclick(); } : null;
    });
  }
  const tickClock = () => { const d = new Date(); $('#sysTime').textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  tickClock(); setInterval(tickClock, 15000);

  /* 화면을 내 위치 쪽으로 따라가기 */
  function follow(y, smooth) {
    const wrap = $('#mapwrap');
    const svg = map.svg;
    const sr = svg.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    const scale = sr.height / G.H;
    const top = wrap.scrollTop + (sr.top - wr.top) + y * scale - wrap.clientHeight * 0.5;
    wrap.scrollTo({ top: Math.max(0, top), behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }

  /* ---------- 길 안내 막대 (지도 위) ---------- */
  const NAV_ICO = {
    arrive: '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" fill="currentColor"/></svg>',
    fork: '<svg viewBox="0 0 24 24"><path d="M12 22v-8M12 14 6 8M12 14l6-6M6 8V4M6 4h4M18 8V4M18 4h-4" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    walk: '<svg viewBox="0 0 24 24"><path d="M12 3v15M6 9l6-6 6 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    end: '<svg viewBox="0 0 24 24"><path d="M6 21V3M6 4h11l-2.5 4L17 12H6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linejoin="round"/></svg>'
  };
  let toastTimer;
  function nav(kind, small, big, action) {
    const t = $('#toast');
    t.className = 'toast' + (kind === 'walk' ? ' moving' : '') + (kind === 'fork' ? ' is-fork' : '');
    t.innerHTML = `<span class="nav-ico">${NAV_ICO[kind]}</span><span class="nav-tx"><small>${small}</small><b>${big}</b></span>${action ? `<span class="nav-go">${action}</span>` : ''}`;
    t.disabled = kind === 'walk';
    t.hidden = false;
    clearTimeout(toastTimer);
    if (kind !== 'walk') requestAnimationFrame(() => t.classList.add('show'));
  }
  function hideToast() {
    const t = $('#toast');
    t.classList.remove('show', 'moving');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 250);
  }
  function arriveToast() {
    const n = N[st.cur];
    if (n.kind === 'fork') nav('fork', `${n.q} · ${n.ref}`, n.label, '경로 선택');
    else if (n.kind === 'end') nav('end', '도착지', n.label, '총평 열기');
    else if (st.seen.length === 1) nav('arrive', '출발 지점 · ' + n.ref, n.label, '조서 열기');
    else nav('arrive', '도착 · ' + n.ref, n.label, '조서 열기');
  }

  /* ---------- 이동 ---------- */
  function travel(from, to) {
    busy = true;
    const eid = `${from}>${to}`;
    const w = map.walks[eid];
    const L = w.getTotalLength();
    const meters = Math.round(L * 2.2 / 10) * 10;
    nav('walk', `도보 이동 중 · 약 ${meters}m`, `다음: ${N[to].ref} ${N[to].kind === 'end' ? '도착지' : N[to].label}`);
    const dur = reduce ? 0 : Math.min(2600, Math.max(1100, L * 8));
    map.edges[eid].classList.remove('hint');
    w.classList.add('done', 'drawing');
    w.style.strokeDasharray = L;
    w.style.strokeDashoffset = L;
    map.me.classList.add('walking');
    const t0 = performance.now();
    const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
    let prev = w.getPointAtLength(0);

    const step = now => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      const e = ease(k);
      const p = w.getPointAtLength(e * L);
      const ahead = w.getPointAtLength(Math.min(L, e * L + 6));
      const dx = ahead.x - (k < 1 ? p.x : prev.x), dy = ahead.y - (k < 1 ? p.y : prev.y);
      const heading = Math.hypot(dx, dy) > .01 ? Math.atan2(dx, -dy) * 180 / Math.PI : null;
      setMe(map, p.x, p.y, heading);
      prev = p;
      w.style.strokeDashoffset = L * (1 - e);
      follow(p.y, false);
      if (k < 1) requestAnimationFrame(step);
      else arrive();
    };
    requestAnimationFrame(step);

    function arrive() {
      w.style.strokeDasharray = '';
      w.style.strokeDashoffset = '';
      w.classList.remove('drawing');
      map.me.classList.remove('walking');
      st.walked.push(eid);
      st.cur = to;
      if (!st.seen.includes(to)) st.seen.push(to);
      if (N[to].kind === 'end') addEnd(N[to].ending);
      save();
      render(map, st, true);
      hud();
      busy = false;
      const g = map.nodes[to].g;
      g.classList.add('arrive');
      setTimeout(() => g.classList.remove('arrive'), 900);
      g.focus({ preventScroll: true });
      arriveToast();
      /* 도착하면 조서를 바로 연다 */
      setTimeout(() => { if (!busy && st.cur === to && $('#layer').hidden) { hideToast(); openSheet(to, false); } }, reduce ? 0 : 450);
    }
  }

  /* ---------- 조서(상세 페이지) ---------- */
  function onNode(id) {
    if (busy) return;
    if (id === st.cur) openSheet(id, false);
    else if (st.seen.includes(id)) openSheet(id, true);
  }

  const fmt = sec => {
    if (sec == null) return '';
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m ? `${m}분 ${String(s).padStart(2, '0')}초` : `${s}초`;
  };
  /* 장면 글이 함수일 때 넘겨주는 도우미 */
  const ctx = {
    went: k => st.seen.includes(k),
    time: k => fmt(st.times[k]),
    /* 갈림길에서 고른 값(v): 없으면 undefined */
    pick: id => (st.path.find(p => p.id === id) || {}).v
  };
  const sceneHtml = n => (typeof n.html === 'function' ? n.html(ctx) : n.html);

  /* 결말: 안개가 걷히며 그림이 먼저 보이고, 그다음 제목과 글이 떠오른다 */
  const endingView = i => {
    const e = G.endings[i];
    return `<div class="fogend"><div class="fe-img">${e.media}</div><div class="fe-fog" aria-hidden="true"><i></i><i></i><i></i></div></div>
<h1 class="fe-title">${e.name}</h1>
<div class="fe-text">${typeof e.html === 'function' ? e.html(ctx) : e.html}</div>`;
  };
  const endingHtml = n => endingView(n.ending);

  /* 에필로그: 안개 속 문장들 → 끝에서야 '다시 선택' · '다른 결말 보기' */
  function epiHtml() {
    const E = G.epilogue || { lead: [], close: '' };
    const got = gotEnds();
    const end = st.seen.find(k => N[k].kind === 'end');
    const mine = end ? N[end].ending : -1;
    const forks = st.path.filter(p => p.id && st.snaps && st.snaps[p.id]);
    /* 당신이 고른 길: 갈림길마다 한 줄 */
    const myPath = st.path.filter(p => p.q && p.text);
    let d = .3;
    const nx = (step = 1) => (d += step).toFixed(1);
    return `<div class="epi-stage"><div class="epi-fog" aria-hidden="true"><i></i><i></i><i></i></div>
${E.lead.map(l => `<p class="epi-l" style="--d:${nx()}s">${l}</p>`).join('')}
<ul class="epi-qs">${G.questions.map(q => `<li style="--d:${nx(1.3)}s">${q}</li>`).join('')}</ul>
${G.authorNote ? `<div class="epi-note" style="--d:${nx(1.3)}s"><span class="lab">작가의 말</span><p>${G.authorNote}</p></div>` : ''}
<p class="epi-close" style="--d:${nx(1.5)}s">${E.close}</p>
${E.closeSub ? `<p class="epi-close-sub" style="--d:${d.toFixed(1)}s">${E.closeSub}</p>` : ''}</div>
<div class="epi-after" style="--d:${nx(1)}s">
${myPath.length ? `<div class="redo mypath"><div class="redo-hd"><b>당신이 고른 길</b></div>
<ol>${myPath.map(p => `<li><span>${p.q}</span>${p.text}${p.q === '갈림길 1' ? ' <small>(결말과 무관)</small>' : ''}</li>`).join('')}</ol></div>` : ''}
<div class="redo"><div class="redo-hd"><b>다시 선택하시겠습니까?</b><span>모은 결말 <b>${got.length}</b> / ${G.endings.length}</span></div>
<p>지나온 갈림길로 돌아가 다른 길을 고를 수 있다. 앞부분은 다시 읽지 않아도 된다.</p>
<div class="redo-btns">${forks.map(p => `<button data-rewind="${p.id}"><small>${p.q} · ${N[p.id].label}</small>“${p.text}” 대신 다른 길로 ↺${N[p.id].converge ? `<em class="converge">${N[p.id].converge}</em>` : ''}</button>`).join('')}</div></div>
<div class="redo"><div class="redo-hd"><b>다른 결말 보기</b></div>
<p>갈림길을 다시 걷지 않고, 다른 결말을 바로 본다.</p>
<div class="redo-btns">${G.endings.map((e, i) => (i === mine ? '' : `<button data-peek="${i}"><small>결말</small>${e.name} →</button>`)).join('')}</div></div>
${xnoteHtml()}</div>`;
  }

  /* 실험 노트: 에필로그 맨 끝, 접어 둔 탭 */
  function xnoteHtml() {
    const X = G.experiment;
    if (!X) return '';
    return `<details class="xnote"><summary>실험 노트 <small>이 이야기의 숫자는 어디에서 왔나</small></summary><div class="xnote-in">
<p class="x-adapt">${X.adapt || ''}</p>
<h3>${X.title}</h3>
<p>${X.lead}</p>
<dl class="methods">${X.methods.map(m => `<dt>${m[0]}</dt><dd>${m[1]}</dd>`).join('')}</dl>
<div class="scroll"><table><tr><th>5번 중 몇 번</th>${X.cols.map(c => `<th class="n">${c}</th>`).join('')}</tr>
${X.rows.map(r => `<tr><td>${r[0]}</td>${r.slice(1).map(v => `<td class="n">${v}</td>`).join('')}</tr>`).join('')}</table></div>
${X.split ? `<h3>같은 질문, 다른 판단</h3>${X.split.map(s => `<p class="x-quote"><small>${s[0]}</small>${s[1]}</p>`).join('')}` : ''}
${X.map ? `<h3>장면과 실험</h3><div class="scroll"><table><tr><th>장면</th><th>실험에서 온 것</th><th>원문 / 각색</th></tr>${X.map.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div>` : ''}
<small class="x-src">${X.source}</small></div></details>`;
  }

  /* 다른 결말 바로 보기 (에필로그에서) */
  function peekEnding(i) {
    stopTimers();
    addEnd(i);
    const body = $('#body');
    $('#ref').textContent = $('#ref2').textContent = 'D-1';
    $('#where').textContent = `다른 결말 · ${G.endings[i].name}`;
    body.innerHTML = `<p class="act">다른 결말</p><section class="page">${endingView(i)}</section>
<div class="tail"><div class="choices"><button class="next" data-backepi>에필로그로 돌아가기<span aria-hidden="true">↩</span></button></div></div>`;
    body.scrollTop = 0;
    body.querySelector('[data-backepi]').onclick = () => openSheet('epi', false);
  }

  /* 갈림길 3: 고르면 조서 마지막 서명란에 이름이 써지고, 곧바로 결말로 */
  function signThen(body, c, done) {
    busy = true;
    const box = document.createElement('div');
    box.className = 'signed';
    box.innerHTML = `<span class="lab">조서 마지막 · 작성자 서명란</span><b class="sg-name"></b><span class="sg-st"><em>${c.sign.status}</em>${c.sign.note}</span>`;
    body.querySelector('.tail').appendChild(box);
    box.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    const name = st.name || '나', el = box.querySelector('.sg-name'), line = body.querySelector('.sign .line');
    let k = 0;
    const type = () => {
      el.textContent = name.slice(0, ++k);
      if (line) line.textContent = el.textContent;
      if (k < name.length) setTimeout(type, reduce ? 0 : 180);
      else { box.classList.add('done'); setTimeout(done, reduce ? 300 : 1700); }
    };
    setTimeout(type, reduce ? 0 : 600);
  }

  /* ---------- 엑셀 시트 (업무 파일) ---------- */
  const prevCol = L => String.fromCharCode(L.charCodeAt(0) - 1);
  function fileHtml(id) {
    const f = G.files[id];
    if (!f) return '';
    if (f.pending) {
      return `<div class="file-pending"><span class="status">${f.pending}</span><p><b>${f.title}</b> — 회사에서 아직 받지 못한 자료다.</p><span class="lab">${f.sub}</span><ul>${f.items.map(i => `<li>${i}</li>`).join('')}</ul></div>`;
    }
    const first = f.rows.find(r => r[0]);
    const C = first[0][0];
    const rows = f.rows.map((r, i) => {
      if (r[0]) return `<tr data-cell="${r[0]}"><th class="rh">${r[0].slice(1)}</th><td>${r[1]}</td><td class="n">${r[2] || ''}</td></tr>`;
      const nx = f.rows.slice(i + 1).find(x => x[0]);
      return `<tr class="sec"><th class="rh">${nx ? +nx[0].slice(1) - 1 : ''}</th><td colspan="2">${r[1]}</td></tr>`;
    }).join('');
    return `<div class="scroll"><table class="grid"><tr class="colh"><th class="rh"></th><th>${prevCol(C)}</th><th class="n">${C}</th></tr>${rows}</table></div>`;
  }

  function setupDesks(body) {
    body.querySelectorAll('.desk').forEach(d => {
      const ids = d.dataset.files.split(',');
      d.innerHTML = `<div class="xl-top"><span class="xl-logo" aria-hidden="true">X</span><b>결산자료_㈜대한_FY2026.xlsx</b></div>
<div class="xl-fx"><span class="xl-ref">—</span><span class="xl-f">fx</span><span class="xl-val"></span></div>
<div class="file"></div>
<div class="tabs" role="tablist">${ids.map(i =>
        `<button role="tab" aria-selected="false" data-tab="${i}">${G.files[i].title}${G.files[i].pending ? ' <i>대기</i>' : ''}</button>`).join('')}</div>`;
      d.querySelectorAll('[data-tab]').forEach(b => (b.onclick = () => showFile(d, b.dataset.tab)));
      showFile(d, ids[0]);
    });
    body.querySelectorAll('.cell').forEach(c => (c.onclick = () => {
      const [fid, ref] = c.dataset.cell.split(':');
      const has = x => x.dataset.files.split(',').includes(fid);
      const pg = c.closest('.page');
      const d = (pg && [...pg.querySelectorAll('.desk')].find(has)) || [...$('#body').querySelectorAll('.desk')].find(has);
      if (!d) return;
      showFile(d, fid, ref);
      if (task && task.kind === 'check') hitTask(fid, ref, d.querySelector(`tr[data-cell="${ref}"]`));
    }));
  }

  function fx(d, fid, ref) {
    const f = G.files[fid];
    const row = ref && f.rows && f.rows.find(r => r[0] === ref);
    d.querySelector('.xl-ref').textContent = row ? ref : '—';
    d.querySelector('.xl-val').textContent = row ? (row[2] ? `${row[2]}   ‹ ${row[1]} ›` : row[1]) : f.sub;
  }

  function showFile(d, fid, ref) {
    const panel = d.querySelector('.file');
    d.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === fid)));
    panel.innerHTML = fileHtml(fid);
    fx(d, fid);
    // AI가 짚은 셀 음영 (desk의 data-mark / data-bad)
    const mk = (d.dataset.mark || '').split(','), bad = (d.dataset.bad || '').split(',');
    panel.querySelectorAll('tr[data-cell]').forEach(r => {
      const k = `${fid}:${r.dataset.cell}`;
      if (mk.includes(k)) r.classList.add('mk');
      if (bad.includes(k)) r.classList.add('mk', 'mk-bad');
    });
    panel.querySelectorAll('tr[data-cell]').forEach(row => {
      const key = `${fid}:${row.dataset.cell}`;
      row.tabIndex = 0;
      const select = () => {
        panel.querySelectorAll('tr.sel').forEach(r => r.classList.remove('sel'));
        row.classList.add('sel');
        fx(d, fid, row.dataset.cell);
      };
      if (task) {
        row.classList.add('pickable');
        if (task.found.has(key)) row.classList.add('found');
      }
      const go = () => { select(); if (task) hitTask(fid, row.dataset.cell, row); };
      row.onclick = go;
      row.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
    if (ref) {
      const row = panel.querySelector(`tr[data-cell="${ref}"]`);
      if (row) {
        row.classList.add('hit', 'sel');
        fx(d, fid, ref);
        row.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      }
    }
  }

  /* ---------- 과제: 직접 대사하기 ---------- */
  let task = null;      // 지금 진행 중인 과제
  let timers = [];      // 조서를 닫을 때 멈출 타이머들
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const every = (fn, ms) => timers.push(setInterval(fn, ms));
  function stopTimers() { timers.forEach(x => { clearTimeout(x); clearInterval(x); }); timers = []; task = null; }

  function startTask(spec, box, key, onDone) {
    const targets = spec.kind === 'check' ? spec.items.map(i => i.ref) : spec.targets;
    task = { spec, box, key, onDone, targets, found: new Set(), t0: performance.now() };
    box.hidden = false;
    drawTask();
    every(() => { if (task) { const tm = box.querySelector('.task-time'); if (tm) tm.textContent = fmt((performance.now() - task.t0) / 1000); } }, 500);
    if (spec.hint) later(() => { const h = box.querySelector('.task-hint'); if (h) { h.textContent = spec.hint.text; h.hidden = false; } }, spec.hint.after * 1000);
    if (spec.skipAfter) later(() => { const s = box.querySelector('.task-skip'); if (s) s.hidden = false; }, spec.skipAfter * 1000);
    // 이미 열려 있는 시트의 행도 누를 수 있게
    box.closest('#body').querySelectorAll('.desk').forEach(d => {
      const sel = d.querySelector('[aria-selected="true"]');
      if (sel) showFile(d, sel.dataset.tab);
    });
  }

  function drawTask() {
    const { spec, box, found, targets } = task;
    const list = spec.kind === 'check'
      ? `<ul class="task-list">${spec.items.map(i => `<li class="${found.has(i.ref) ? 'ok' : ''}"><span class="tick">${found.has(i.ref) ? '✓' : '□'}</span>${cellBtn(i.ref)} ${i.label}</li>`).join('')}</ul>`
      : `<p class="task-count">찾은 행 <b>${found.size}</b> / ${targets.length}</p>`;
    box.innerHTML = `<div class="task-hd"><b>${spec.title}</b><span class="task-time">${fmt((performance.now() - task.t0) / 1000)}</span></div>
<p>${spec.prompt}</p>${list}
<p class="task-msg" aria-live="polite"></p>
<p class="task-hint" hidden></p>
<button class="task-skip" hidden>모르겠다, 넘어간다</button>`;
    box.querySelectorAll('.cell').forEach(c => (c.onclick = () => {
      const [fid, ref] = c.dataset.cell.split(':');
      const d = [...box.closest('#body').querySelectorAll('.desk')].find(x => x.dataset.files.split(',').includes(fid));
      if (!d) return;
      showFile(d, fid, ref);
      hitTask(fid, ref, d.querySelector(`tr[data-cell="${ref}"]`));
    }));
    box.querySelector('.task-skip').onclick = () => finishTask(true);
  }
  const cellBtn = ref => `<button class="cell" data-cell="${ref}"><span>${ref.split(':')[1]}</span></button>`;

  function hitTask(fid, ref, row) {
    if (!task) return;
    const key = `${fid}:${ref}`;
    const msgEl = task.box.querySelector('.task-msg');
    if (task.targets.includes(key)) {
      if (!task.found.has(key)) {
        task.found.add(key);
        if (row) row.classList.add('found');
        const hint = task.box.querySelector('.task-hint');
        const wasHint = hint && !hint.hidden;
        drawTask();
        if (wasHint) { const h = task.box.querySelector('.task-hint'); h.textContent = task.spec.hint.text; h.hidden = false; }
        if (task.found.size === task.targets.length) finishTask(false);
        else task.box.querySelector('.task-msg').textContent = task.spec.kind === 'check' ? '확인했다.' : '하나 찾았다. 짝이 되는 행도 찾자.';
      }
    } else if (task.spec.kind === 'find') {
      const nope = task.spec.nope || {};
      msgEl.textContent = nope[key] || nope.default || '이 행은 아니다.';
      if (row) { row.classList.remove('nope'); void row.offsetWidth; row.classList.add('nope'); }
    }
  }

  function finishTask(skipped) {
    const { spec, box, key, onDone } = task;
    const sec = (performance.now() - task.t0) / 1000;
    st.times[key] = Math.round(sec);
    if (skipped) st.skipped[key] = true;
    save();
    stopTimers();
    box.classList.add('done');
    box.innerHTML = `<div class="task-hd"><b>${spec.title}</b><span class="task-time">${fmt(sec)}</span></div>
<p>${skipped ? `넘어갔다. 걸린 시간 <b>${fmt(sec)}</b>. 비유동차입금에서 30,000천 원 차이가 난다.` : spec.done(fmt(sec))}</p>`;
    onDone();
  }

  /* ---------- 용어 풀이 ---------- */
  function setupTerms(body) {
    const sheet = $('.sheet');
    let tip = sheet.querySelector('.tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); sheet.appendChild(tip); }
    tip.hidden = true;
    body.querySelectorAll('.term').forEach(b => (b.onclick = e => {
      e.stopPropagation();
      if (!tip.hidden && tip.dataset.for === b.dataset.term && tip._anchor === b) { tip.hidden = true; return; }
      tip.innerHTML = `<b>${b.dataset.term}</b> ${G.glossary[b.dataset.term] || ''}`;
      tip.dataset.for = b.dataset.term;
      tip._anchor = b;
      tip.hidden = false;
      const sr = sheet.getBoundingClientRect(), br = b.getBoundingClientRect();
      const w = Math.min(300, sr.width - 24);
      tip.style.width = w + 'px';
      tip.style.left = Math.max(12, Math.min(br.left - sr.left, sr.width - w - 12)) + 'px';
      tip.style.top = (br.bottom - sr.top + 8) + 'px';
    }));
  }
  document.addEventListener('click', e => {
    const tip = document.querySelector('.sheet .tip');
    if (tip && !tip.hidden && !e.target.closest('.term') && !e.target.closest('.tip')) tip.hidden = true;
  });
  $('#body').addEventListener('scroll', () => { const tip = document.querySelector('.sheet .tip'); if (tip) tip.hidden = true; }, { passive: true });

  /* ---------- 흐르는 시계 (갈림길 2): 초 단위로 빠르게 흐르고, 화면 위에 늘 붙어 있다 ---------- */
  function startPressure(n, body) {
    const p = n.pressure;
    const clock = body.querySelector('[data-live]');
    const box = body.querySelector('.live-msgs');
    if (!clock) return;
    const toSec = s => { const [h, m, x] = s.split(':').map(Number); return h * 3600 + m * 60 + (x || 0); };
    const label = (v, sec) => { const h = Math.floor(v / 3600), m = Math.floor(v / 60) % 60, x = v % 60;
      return [h, m].concat(sec ? [x] : []).map(z => String(z).padStart(2, '0')).join(':'); };
    /* 화면에는 시:분만 보인다. 마감(18:00) 직전 17:59에서 시계가 멈춘다 */
    let now = toSec(p.start);
    const end = toSec(p.end), due = toSec('18:00:00');
    const leftTxt = v => { const m = Math.ceil((due - v) / 60); return m > 1 ? `${m}분` : '1분도 안 남았다'; };
    body.insertAdjacentHTML('afterbegin', `<div class="hurry" aria-live="polite"><span class="h-clock">${label(now)}</span><span class="h-left">마감 18:00까지 <b>${leftTxt(now)}</b></span><span class="h-msg"></span></div>`);
    const bar = body.querySelector('.hurry'), hc = bar.querySelector('.h-clock'), hl = bar.querySelector('.h-left b'), hm = bar.querySelector('.h-msg');
    clock.textContent = label(now);
    every(() => {
      if (now >= end) return;
      now += 1;
      if (now % 60 === 0) {
        clock.textContent = hc.textContent = label(now);
        clock.classList.add('tick'); later(() => clock.classList.remove('tick'), 400);
      }
      hl.textContent = leftTxt(now);
      bar.classList.toggle('hot', due - now <= 60);
      const m = p.msgs[label(now, true)];
      if (m) {
        if (box) box.insertAdjacentHTML('beforeend', msgHtml(m[0], m[1], false, true));
        hm.innerHTML = `<b>${m[0]}</b> ${m[1]}`;
        hm.classList.remove('ping'); void hm.offsetWidth; hm.classList.add('ping');
      }
    }, p.step);
  }
  const msgHtml = (who, s, me, isNew) => `<div class="msg${me ? ' me' : ''}${isNew ? ' new' : ''}"><span class="av">${ART.avatar(who)}</span><div class="msg-in"><b>${who}</b><p>${s}</p></div></div>`;

  /* ---------- 작은 선택 (결말과 상관없음) ---------- */
  function setupMinor(id, n, body, review) {
    const box = body.querySelector('[data-minorbox]');
    if (!box || !n.minor) return;
    const picked = st.minor[id];
    const show = i => {
      const o = n.minor.options[i];
      box.innerHTML = `<p class="ask">${n.minor.ask}</p>${msgHtml('나', o.text, true)}${msgHtml(o.reply[0], o.reply[1])}`;
      body.querySelectorAll('.after-minor').forEach(a => (a.hidden = false));
      body.querySelectorAll('[data-need]').forEach(b => { b.disabled = false; b.querySelector('.need').textContent = ''; });
    };
    if (picked != null) return show(picked);
    if (review) { box.innerHTML = ''; return; }
    box.innerHTML = `<p class="ask">${n.minor.ask}</p><div class="minor-opts">${n.minor.options.map((o, i) =>
      `<button data-m="${i}"><span class="compose">메시지 보내기</span>${o.text}</button>`).join('')}</div>`;
    box.querySelectorAll('[data-m]').forEach(b => (b.onclick = () => {
      st.minor[id] = +b.dataset.m;
      save();
      show(+b.dataset.m);
    }));
  }

  /* ---------- 페이지 넘기기 (긴 조서) ---------- */
  function setupPager(body) {
    const pages = [...body.querySelectorAll('.page')];
    if (pages.length < 2) return;
    const pager = body.querySelector('.pager');
    const tail = body.querySelector('.tail');
    let cur = 0;
    const go = i => {
      cur = Math.max(0, Math.min(pages.length - 1, i));
      pages.forEach((p, k) => (p.hidden = k !== cur));
      pager.querySelector('.pg-n').textContent = `${cur + 1} / ${pages.length}`;
      pager.querySelectorAll('.pg-dot').forEach((d, k) => d.classList.toggle('on', k === cur));
      pager.querySelector('[data-prev]').disabled = cur === 0;
      pager.querySelector('[data-pnext]').hidden = cur === pages.length - 1;
      tail.hidden = cur !== pages.length - 1;
      body.scrollTop = 0;
    };
    pager.querySelector('[data-prev]').onclick = () => go(cur - 1);
    pager.querySelector('[data-pnext]').onclick = () => go(cur + 1);
    go(0);
  }

  /* ---------- 조서 열기 ---------- */
  let lastFocus = null, closeTimer;
  /* ---------- 이름 등록 (프롤로그) ---------- */
  const NAME_KEY = 'hapri-name';
  const myName = () => st.name || '나';
  function putName(body) {
    $('#writer').textContent = st.name ? `${st.name} (주니어)` : '나 (주니어)';
    body.querySelectorAll('.msg.me:not(.thought) .msg-in > b, .chat-u b').forEach(b => (b.textContent = myName()));
  }
  function setupNameBox(body, onChange) {
    const box = body.querySelector('[data-namebox]');
    if (!box) return;
    const firm = typeof FIRM === 'string' ? FIRM : '';
    const draw = () => {
      if (st.name) {
        box.innerHTML = `<div class="nb-done"><span class="nb-ok">✓ 등록 완료</span>
<div class="nb-sign"><small>감사조서 작성자</small><b>${st.name}</b><span>${firm} · 주니어 회계사</span></div>
<button type="button" class="nb-edit">이름 고치기</button></div>`;
        box.querySelector('.nb-edit').onclick = () => { st.name = ''; save(); draw(); onChange(); putName(body); };
        return;
      }
      let saved = '';
      try { saved = localStorage.getItem(NAME_KEY) || ''; } catch {}
      box.innerHTML = `<label class="nb-lab" for="nbIn">작성자 이름 (닉네임)</label>
<div class="nb-row"><input id="nbIn" maxlength="12" autocomplete="off" placeholder="예: 김회계" value="${saved.replace(/"/g, '')}"><button type="button" class="nb-go" disabled>등록</button></div>
<div class="nb-sign ghost"><small>감사조서 작성자</small><b class="nb-prev">${saved || '　'}</b><span>${firm} · 주니어 회계사</span></div>`;
      const inp = box.querySelector('input'), go = box.querySelector('.nb-go'), prev = box.querySelector('.nb-prev');
      const upd = () => { const v = inp.value.trim(); go.disabled = !v; prev.textContent = v || '　'; };
      upd();
      inp.oninput = upd;
      inp.onkeydown = e => { if (e.key === 'Enter' && !go.disabled) go.click(); };
      go.onclick = () => {
        st.name = inp.value.trim().slice(0, 12);
        try { localStorage.setItem(NAME_KEY, st.name); } catch {}
        save(); draw(); onChange(); putName(body);
      };
    };
    draw();
  }

  /* ---------- AI 채팅 창 ---------- */
  function setupChats(body, review, id) {
    st.chats = st.chats || {};
    body.querySelectorAll('[data-chat]').forEach((c, i) => {
      const key = `${id}:${i}`;
      const txt = c.querySelector('.chat-text');
      const prompt = txt.dataset.text;
      const send = c.querySelector('.chat-send');
      const log = c.querySelector('.chat-log');
      const who = c.querySelector('.chat-who').innerHTML.trim();
      const reply = c.querySelector('.chat-reply').innerHTML;
      const files = c.querySelector('.chat-files');
      const after = c.querySelector('.chat-after');
      const userName = who === '나' ? myName() : who;
      const userBubble = () => `<div class="chat-u"><div class="chat-u-in"><b>${userName}</b>${files ? `<div class="chat-files">${files.innerHTML}</div>` : ''}<pre>${esc2(prompt)}</pre></div>${G && window.ART ? `<span class="av">${ART.avatar(who)}</span>` : ''}</div>`;
      const aiBubble = () => `<div class="chat-a"><span class="chat-logo">AI</span><div class="chat-a-in">${reply}</div></div>`;
      const finish = () => {
        c.querySelector('.chat-in').hidden = true;
        log.innerHTML = userBubble() + aiBubble();
        c.classList.add('sent'); setupDesks(log); setupTerms(log);
        after.hidden = false;
        setupDesks(after); setupTerms(after); putName(after);
      };
      if (review || st.chats[key]) { finish(); return; }
      // 요청을 한 글자씩 입력
      send.disabled = true;
      let k = 0;
      const step = Math.max(6, Math.min(28, 1800 / prompt.length));
      const type = () => {
        k = reduce ? prompt.length : k + 1;
        txt.textContent = prompt.slice(0, k);
        if (k < prompt.length) timers.push(setTimeout(type, step));
        else { send.disabled = false; send.classList.add('ready'); txt.classList.add('done'); }
      };
      type();
      send.onclick = () => {
        if (send.disabled) return;
        st.chats[key] = 1; save();
        c.querySelector('.chat-in').hidden = true;
        log.innerHTML = userBubble() + `<div class="chat-a typing"><span class="chat-logo">AI</span><div class="chat-a-in"><i></i><i></i><i></i></div></div>`;
        timers.push(setTimeout(() => {
          log.innerHTML = userBubble() + aiBubble();
          c.classList.add('sent');
          setupTerms(log); setupDesks(log);
          after.hidden = false;
          setupDesks(after); setupTerms(after); putName(after);
          if (!reduce) log.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }, reduce ? 0 : 1300));
      };
    });
  }
  const esc2 = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  /* ---------- 눌러야 이어지는 장면 ---------- */
  function setupMore(body, review) {
    body.querySelectorAll('[data-more]').forEach(w => {
      const btn = w.querySelector('.more-btn'), inner = w.querySelector('.more-in');
      const open = () => { btn.hidden = true; inner.hidden = false; putName(inner); };
      if (review) open();
      btn.onclick = () => { open(); inner.classList.add('in'); if (!reduce) inner.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    });
  }

  /* ---------- AI 문장을 조서 초안에 붙여 넣기 ---------- */
  function setupPaste(body, review) {
    body.querySelectorAll('[data-paste]').forEach(w => {
      const out = w.querySelector('.paste-out'), src = w.querySelector('.paste-src').innerHTML;
      const bp = w.querySelector('.paste-do'), bc = w.querySelector('.paste-clear');
      const set = on => {
        out.innerHTML = on ? src : '<i class="caret"></i>';
        w.classList.toggle('pasted', on);
        bp.hidden = on; bc.hidden = !on;
        const pick = body.querySelector('.choices [data-i="0"]');
        if (pick) pick.classList.toggle('hint-pick', on);
      };
      bp.onclick = () => set(true);
      bc.onclick = () => set(false);
      if (review) bp.disabled = true;
    });
  }

  /* ---------- 같은 대화에서 고쳐 묻기 ---------- */
  function setupRetry(body, review) {
    body.querySelectorAll('[data-retry]').forEach(w => {
      const steps = [...w.querySelectorAll('template.rt')].map(t => {
        const d = document.createElement('div');
        d.innerHTML = t.innerHTML;
        return { label: t.dataset.label, ok: t.dataset.ok, prompt: t.dataset.prompt, verdict: t.dataset.verdict,
          reply: d.querySelector('.rt-r').innerHTML, react: d.querySelector('.rt-m').innerHTML };
      });
      const log = w.querySelector('.chat-log'), inBox = w.querySelector('.chat-in');
      const txt = w.querySelector('.chat-text'), send = w.querySelector('.chat-send'), tag = w.querySelector('.rt-tag');
      const files = w.querySelector('.chat-in .chat-files');
      const filesHtml = files ? files.innerHTML : '';
      const mark = { no: '✕', half: '△', ok: '✓' };
      const userB = (s, i) => `<div class="rt-step"><span>입력 ${i + 1}</span>${s.label}</div>
<div class="chat-u"><div class="chat-u-in"><b>${myName()}</b>${i === 0 && filesHtml ? `<div class="chat-files">${filesHtml}</div>` : ''}<pre>${esc2(s.prompt)}</pre></div><span class="av">${ART.avatar('나')}</span></div>`;
      const aiB = s => `<div class="chat-a"><span class="chat-logo">AI</span><div class="chat-a-in">${s.reply}</div></div>`;
      const after = s => `<div class="rt-judge ${s.ok}"><span>${mark[s.ok]}</span>${s.verdict}</div>${msgHtml('나', s.react, true, true).replace('<b>나</b>', `<b>${myName()}</b>`).replace('class="msg me', 'class="msg me thought')}`;
      const near = () => { if (!reduce) log.lastElementChild && log.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
      const bind = () => { setupTerms(log); setupDesks(log); };
      if (review) {
        log.innerHTML = steps.map((s, i) => userB(s, i) + aiB(s) + after(s)).join('');
        inBox.hidden = true; w.classList.add('sent'); bind();
        return;
      }
      let i = 0;
      const load = () => {
        const s = steps[i];
        tag.textContent = i ? `고친 요청 ${i + 1}/${steps.length} · ${s.label}` : `요청 1/${steps.length} · ${s.label}`;
        send.innerHTML = `${i ? '다시 보내기' : '보내기'} <span aria-hidden="true">↑</span>`;
        send.disabled = true; send.classList.remove('ready'); txt.classList.remove('done');
        let k = 0;
        const step = Math.max(10, Math.min(30, 1400 / s.prompt.length));
        const type = () => {
          k = reduce ? s.prompt.length : k + 1;
          txt.textContent = s.prompt.slice(0, k);
          if (k < s.prompt.length) timers.push(setTimeout(type, step));
          else { send.disabled = false; send.classList.add('ready'); txt.classList.add('done'); }
        };
        type();
      };
      send.onclick = () => {
        if (send.disabled) return;
        const s = steps[i];
        send.disabled = true; send.classList.remove('ready');
        txt.textContent = ''; txt.classList.add('done');
        if (files) files.remove();
        w.classList.add('sent');
        log.insertAdjacentHTML('beforeend', userB(s, i) + `<div class="chat-a typing"><span class="chat-logo">AI</span><div class="chat-a-in"><i></i><i></i><i></i></div></div>`);
        near();
        timers.push(setTimeout(() => {
          log.querySelector('.chat-a.typing').outerHTML = aiB(s);
          bind(); near();
          timers.push(setTimeout(() => {
            log.insertAdjacentHTML('beforeend', after(s));
            near();
            i += 1;
            if (i < steps.length) timers.push(setTimeout(load, reduce ? 0 : 700));
            else inBox.hidden = true;
          }, reduce ? 0 : 600));
        }, reduce ? 0 : 1300));
      };
      load();
    });
  }

  /* ---------- 프롬프트 고쳐 보기 ---------- */
  function setupSteps(body, review) {
    body.querySelectorAll('[data-steps]').forEach(w => {
      const btn = w.querySelector('.step-next');
      const rest = () => [...w.querySelectorAll('.step[hidden]')];
      const sync = () => {
        const r = rest();
        if (!r.length) btn.hidden = true;
        else btn.textContent = `입력 고치기 (${w.querySelectorAll('.step:not([hidden])').length + 1}/${w.querySelectorAll('.step').length}) →`;
      };
      if (review) rest().forEach(s => (s.hidden = false));
      sync();
      btn.onclick = () => {
        const s = rest()[0];
        if (!s) return;
        s.hidden = false; s.classList.add('in');
        sync();
        s.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      };
    });
  }

  /* ---------- 갈림길: 앞으로의 경로 그림 (가로) ---------- */
  function routePic(id, n) {
    const chain = to => {
      if (to === 'END') return [{ label: '결말', kind: 'end' }];
      const out = [];
      let k = to;
      while (k && N[k] && out.length < 3) {
        out.push(N[k]);
        if (N[k].kind !== 'scene') break;
        k = N[k].next;
      }
      return out;
    };
    const W = 640, H = 230, x0 = 52, y0 = 115;
    const ys = [56, 174];
    const xs = [220, 380, 540];
    let g = '';
    // 바탕 블록
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
      g += `<rect x="${c * 72 - 10}" y="${r * 60 - 6}" width="62" height="48" rx="3" class="rp-blk"/>`;
    }
    g += `<path d="M-10 ${y0}H${x0}" class="rp-done"/>`;
    n.choices.forEach((c, i) => {
      const y = ys[i];
      const ch = chain(c.to);
      const last = xs[ch.length - 1];
      g += `<path d="M${x0} ${y0}C${x0 + 70} ${y0} ${x0 + 60} ${y} ${xs[0] - 40} ${y}H${last}" class="rp-road"/>`;
      g += `<path d="M${x0} ${y0}C${x0 + 70} ${y0} ${x0 + 60} ${y} ${xs[0] - 40} ${y}H${last}" class="rp-line rp-${i}"/>`;
      g += `<g class="rp-tag rp-${i}"><rect x="${x0 + 54}" y="${y - 11}" width="48" height="22" rx="11"/><text x="${x0 + 78}" y="${y + 4.5}">경로 ${'AB'[i]}</text></g>`;
      ch.forEach((m, j) => {
        const x = xs[j], ty = i ? y + 30 : y - 20;
        const pin = m.kind === 'fork'
          ? `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" transform="rotate(45 ${x} ${y})" class="rp-fork"/>`
          : m.kind === 'end' ? `<circle cx="${x}" cy="${y}" r="9" class="rp-end"/><text x="${x}" y="${y + 4}" class="rp-q">?</text>`
          : `<circle cx="${x}" cy="${y}" r="7" class="rp-pin rp-${i}"/>`;
        const seen = st.seen.includes(Object.keys(N).find(k => N[k] === m));
        g += `${pin}<text x="${x}" y="${ty}" class="rp-lab${seen ? '' : ' fog'}">${m.ref ? `<tspan class="rp-ref">${m.ref} </tspan>` : ''}${m.label}</text>`;
      });
    });
    g += `<rect x="${x0 - 11}" y="${y0 - 11}" width="22" height="22" transform="rotate(45 ${x0} ${y0})" class="rp-here"/>`;
    g += `<text x="${x0}" y="${y0 + 36}" class="rp-lab here">지금 · ${n.q}</text>`;
    return `<figure class="routepic"><figcaption><b>앞으로의 경로</b><span>고른 길을 따라 지도에서 걸어간다</span></figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${n.q}에서 갈라지는 두 경로">${g}</svg></figure>`;
  }

  function openSheet(id, review, backTo) {
    const n = N[id];
    stopTimers();
    if ($('#layer').hidden) lastFocus = document.activeElement;
    $('#ref').textContent = n.ref;
    $('#ref2').textContent = n.ref;
    $('#rev').textContent = n.rev || '—';
    $('#where').textContent = `${n.act} · ${n.label}`;

    const needTask = !review && n.task && st.times[id] == null;
    const needMinor = !review && n.minor && st.minor[id] == null;
    const needName = !review && n.needName && !st.name;
    const need = needName ? '먼저 이름을 등록해야 한다' : needTask ? '먼저 차이를 찾아야 한다' : needMinor ? '먼저 답을 골라야 한다' : '';

    const main = n.kind === 'end' ? endingHtml(n) : n.kind === 'epi' ? epiHtml() : sceneHtml(n);
    const parts = main.split(PG);
    let h = `<p class="act">${n.act}${n.q ? ' · ' + n.q : ''}${review ? ' · 다시 읽기' : ''}</p>`;
    h += parts.map((p, i) => `<section class="page">${p}</section>`).join('');
    if (parts.length > 1) {
      h += `<nav class="pager"><button data-prev>← 이전</button><span class="pg-mid">${parts.map(() => '<i class="pg-dot"></i>').join('')}<span class="pg-n"></span></span><button data-pnext class="pg-next">다음 페이지 →</button></nav>`;
    }

    let tail = '';
    if (review) {
      const taken = st.path.find(p => p.q === n.q);
      if (taken) tail += `<p class="taken"><span class="tick">✓</span> 이때 고른 경로: <b>${taken.text}</b></p>`;
      if (taken && st.snaps && st.snaps[id]) {
        tail += `<div class="redo-one"><p>이 갈림길로 되돌아가 다른 경로를 골라 볼 수 있다. 그 뒤로 걸어온 길은 지워지고, 이미 본 결말은 <b>결말 모음</b>에 남는다.</p><button data-rewind="${id}">여기서 다른 길로 가 보기 ↺</button></div>`;
      }
      tail += backTo
        ? `<div class="choices"><button class="next" data-back>${N[backTo].kind === 'end' ? '결말로 돌아가기' : '돌아가기'}<span aria-hidden="true">↩</span></button></div>`
        : `<div class="choices"><button class="next" data-close>지도로 돌아가기<span aria-hidden="true">↩</span></button></div>`;
    } else if (n.choices) {
      if (n.pasteFork) {
        const pf = n.pasteFork;
        tail += `<div class="pfork" data-pfork><p class="ask">${pf.ask}</p>
<div class="draft"><span class="lab">${pf.lab}</span><p class="paste-out"><i class="caret"></i></p></div>
<div class="pf-bar"><button type="button" class="pf-paste">📋 AI 문장 복사해서 붙여 넣기</button><button type="button" class="pf-send" hidden>조서 올리기 <span aria-hidden="true">↑</span></button><button type="button" class="pf-clear" hidden>지우기</button></div>
<button type="button" class="pf-stop">붙여 넣지 않고, 이해될 때까지 멈춘다</button>
<small class="pf-note">${pf.note}</small></div>`;
      }
      tail += `<div class="choices"${n.pasteFork ? " hidden" : ""}><p class="ask">경로를 선택한다</p>` +
        n.choices.map((c, i) => `<button data-i="${i}"${c.pros ? ' class="pc"' : ''}><span class="route">${c.pros ? 'AB'[i] : '경로 ' + 'AB'[i]}</span><span class="ct">${c.text}${c.sub ? `<small>${c.sub}</small>` : ''}${c.pros ? `<span class="pc-list">${c.pros.map(x => `<span class="pro">+ ${x}</span>`).join('')}${(c.cons || []).map(x => `<span class="con">− ${x}</span>`).join('')}</span>` : ''}</span><span class="box" aria-hidden="true"></span></button>`).join('') +
        `<div class="task" data-choicetask hidden></div>${n.choiceNote ? `<p class="choice-note">${n.choiceNote}</p>` : ''}</div>`;
    } else if (n.kind === 'epi') {
      tail += `<div class="choices"><button class="next" data-restart>처음부터 다시 감사하기<span aria-hidden="true">↺</span></button></div>`;
    } else {
      tail += `<div class="choices"><button class="next" data-next${need ? ' data-need disabled' : ''}><span>${n.btn || '다음 장소로 이동'}<small class="need">${need}</small></span><span aria-hidden="true">→</span></button></div>`;
    }
    h += `<div class="tail">${tail}</div>`;

    const body = $('#body');
    body.innerHTML = h;
    setupDesks(body);
    setupTerms(body);
    setupMinor(id, n, body, review);
    setupPager(body);
    setupChats(body, review, id);
    setupMore(body, review);
    setupPaste(body, review);
    setupSteps(body, review);
    setupRetry(body, review);
    setupNameBox(body, () => {
      body.querySelectorAll('[data-need]').forEach(b => {
        const ok = !!st.name;
        b.disabled = !ok;
        b.querySelector('.need').textContent = ok ? '' : '먼저 이름을 등록해야 한다';
      });
    });
    putName(body);
    setupPops(body, review);

    // 장면 과제
    const tbox = body.querySelector('[data-taskbox]');
    if (tbox) {
      if (review || st.times[id] != null) {
        tbox.classList.add('done');
        tbox.innerHTML = st.times[id] != null
          ? `<div class="task-hd"><b>${n.task.title}</b><span class="task-time">${fmt(st.times[id])}</span></div><p>${n.task.done(fmt(st.times[id]))}</p>`
          : '';
        if (!tbox.innerHTML) tbox.hidden = true;
      } else {
        startTask(n.task, tbox, id, () => {
          body.querySelectorAll('[data-need]').forEach(b => { b.disabled = false; b.querySelector('.need').textContent = ''; });
        });
      }
    }
    if (!review && n.pressure) startPressure(n, body);
    const pfk = body.querySelector('[data-pfork]');
    if (pfk) {
      const out = pfk.querySelector('.paste-out');
      const [bp, bs, bc, bx] = ['.pf-paste', '.pf-send', '.pf-clear', '.pf-stop'].map(q => pfk.querySelector(q));
      const set = on => {
        out.innerHTML = on ? esc(n.pasteFork.text) : '<i class="caret"></i>';
        pfk.classList.toggle('pasted', on);
        bp.hidden = on; bs.hidden = !on; bc.hidden = !on;
      };
      const go = i => { const b = body.querySelector(`.choices [data-i="${i}"]`); if (b) b.click(); };
      bp.onclick = () => set(true);
      bc.onclick = () => set(false);
      bs.onclick = () => go(0);
      bx.onclick = () => go(1);
    }

    body.querySelectorAll('[data-close]').forEach(b => (b.onclick = closeSheet));
    body.querySelectorAll('[data-back]').forEach(b => (b.onclick = () => openSheet(backTo, backTo !== st.cur)));
    body.querySelectorAll('[data-goto]').forEach(b => (b.onclick = () => openSheet(b.dataset.goto, true, id)));
    body.querySelectorAll('[data-next]').forEach(b => (b.onclick = () => {
      if (busy || b.disabled) return;
      busy = true; closeSheet(); travel(id, n.next);
    }));
    body.querySelectorAll('[data-rewind]').forEach(b => (b.onclick = () => rewind(b.dataset.rewind)));
    body.querySelectorAll('[data-peek]').forEach(b => (b.onclick = () => peekEnding(+b.dataset.peek)));
    body.querySelectorAll('[data-restart]').forEach(b => (b.onclick = () => {
      st = fresh(); save(); closeSheet(); showHome();
    }));
    body.querySelectorAll('[data-i]').forEach(b => (b.onclick = () => {
      if (busy || task) return;
      const c = n.choices[+b.dataset.i];
      const to = c.to === 'END' ? 'e' + (st.score + c.v) : c.to;
      b.querySelector('.box').textContent = '✓';
      b.classList.add('picked');
      if (c.task) {
        // 고른 길에 과제가 있으면: 다른 선택지를 접고, 직접 대사를 끝내야 넘어간다
        body.querySelectorAll('[data-i]').forEach(o => { if (o !== b) o.hidden = true; });
        body.querySelector('.choices .ask').textContent = '선택한 경로';
        const box = body.querySelector('[data-choicetask]');
        startTask(c.task, box, id, () => {
          box.insertAdjacentHTML('beforeend', `<button class="next go">${c.task.btn || '다음'}<span aria-hidden="true">→</span></button>`);
          box.querySelector('.go').onclick = e => {
            if (!c.sign) return commit(id, c, to);
            e.currentTarget.disabled = true;
            signThen(body, c, () => commit(id, c, to));
          };
        });
        box.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
        return;
      }
      if (c.sign) {
        body.querySelectorAll('[data-i]').forEach(o => { if (o !== b) o.hidden = true; });
        body.querySelector('.choices .ask').textContent = '선택한 경로';
        return signThen(body, c, () => commit(id, c, to));
      }
      busy = true;
      setTimeout(() => commit(id, c, to), 420);
    }));

    const layer = $('#layer');
    clearTimeout(closeTimer);
    layer.hidden = false;
    $('#game').classList.add('split');
    body.scrollTop = 0;
    requestAnimationFrame(() => {
      layer.classList.add('open');
      follow(N[id].y, true);
    });
    hideToast();
    $('.sheet').focus({ preventScroll: true });
  }

  function commit(id, c, to) {
    busy = true;
    // 고르기 직전 상태를 저장해 두면 나중에 여기로 되돌아올 수 있다
    const snap = clone(st);
    delete snap.snaps;
    delete snap.times[id]; delete snap.skipped[id];
    st.snaps = Object.assign({}, st.snaps, { [id]: snap });
    st.path.push({ id, q: N[id].q, text: c.text, v: c.v, to });
    st.score += c.v;
    st.dead.push(...EDGES.filter(e => e.from === id && e.to !== to).map(e => e.id));
    closeSheet();
    render(map, st, true);
    travel(id, to);
  }

  /* ---------- 대화 말풍선: 화면에 들어오면 하나씩 뿅뿅 ---------- */
  let msgObs = null, msgQ = [], msgT = null, lastPop = 0;
  function stopPops() {
    if (msgObs) msgObs.disconnect();
    msgObs = null; msgQ = [];
    clearTimeout(msgT); msgT = null;
  }
  function setupPops(body, review) {
    stopPops();
    if (review || reduce || !('IntersectionObserver' in window)) return;
    const list = [...body.querySelectorAll('.msg')];
    list.forEach(m => m.classList.add('wait'));
    msgObs = new IntersectionObserver(es => {
      es.filter(e => e.isIntersecting).map(e => e.target)
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        .forEach(m => { msgObs.unobserve(m); msgQ.push(m); });
      pumpPops();
    }, { root: body, threshold: 0, rootMargin: "0px 0px -18% 0px" }); // 화면 아래쪽 18%선을 넘어 올라올 때 뜬다
    list.forEach(m => msgObs.observe(m));
  }
  function pumpPops() {
    if (msgT || !msgQ.length) return;
    // 보이기 시작하면 잠깐 뒤에 첫 말풍선, 그다음은 여유 있게 하나씩
    const gap = performance.now() - lastPop > 900 ? 400 : 700;
    msgT = setTimeout(() => {
      msgT = null;
      const m = msgQ.shift();
      if (m) { m.classList.remove('wait'); m.classList.add('pop'); lastPop = performance.now(); }
      pumpPops();
    }, gap);
  }

  function closeSheet() {
    stopPops();
    stopTimers();
    const layer = $('#layer');
    layer.classList.remove('open');
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => { layer.hidden = true; $('#game').classList.remove('split'); }, reduce ? 0 : 200);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    if (!busy) arriveToast();
  }

  $('#layer').addEventListener('click', e => { if (e.target.id === 'layer') closeSheet(); });
  $('#layer').querySelector('.x').addEventListener('click', closeSheet);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#layer').hidden) closeSheet(); });
  $('#toast').addEventListener('click', () => { if (!busy) onNode(st.cur); });

  /* ---------- 화면 전환 ---------- */
  function showHome() {
    $('#game').hidden = true;
    $('#home').hidden = false;
    const s = load();
    $('#btnContinue').hidden = !(s && s.seen.length > 1);
    const got = gotEnds();
    $('#collected').hidden = !got.length;
    $('#collected').innerHTML = `모은 결말 <b>${got.length} / ${G.endings.length}</b> · ${G.endings.map((e, i) => got.includes(i) ? e.name : '???').join(' · ')}${got.length < G.endings.length && s && s.path.length ? ' — 이어서 하기 후 지도 위 결정 표시(◆)를 누르면 갈림길로 되돌아갈 수 있다' : ''}`;
    $('#sysDate').textContent = '2027. 1. 6.';
    window.scrollTo(0, 0);
  }

  function startGame(restart) {
    if (restart) {
      st = fresh();
      st.name = homeName.value.trim().slice(0, 12);
      try { localStorage.setItem(NAME_KEY, st.name); } catch {}
      save();
    } else st = load() || fresh();
    $('#home').hidden = true;
    $('#game').hidden = false;
    if (!map) map = buildMap($('#map'), true);
    render(map, st, true);
    hud();
    requestAnimationFrame(() => {
      follow(N[st.cur].y, false);
      arriveToast();
    });
  }

  /* 홈: 시작 전에 이름 정하기 */
  const homeName = $('#homeName');
  try { homeName.value = localStorage.getItem(NAME_KEY) || ''; } catch {}
  const syncStart = () => {
    const v = homeName.value.trim();
    $('#btnStart').disabled = !v;
    $('#homeSign').textContent = v || '　';
    $('#homeSign').classList.toggle('ghost', !v);
  };
  homeName.oninput = syncStart;
  homeName.onkeydown = e => { if (e.key === 'Enter' && homeName.value.trim()) startGame(true); };
  syncStart();
  $('#btnStart').addEventListener('click', () => { if (homeName.value.trim()) startGame(true); else homeName.focus(); });
  $('#btnContinue').addEventListener('click', () => startGame(false));
  $('#btnHome').addEventListener('click', () => { if (!busy) { hideToast(); if (!$('#layer').hidden) closeSheet(); showHome(); } });

  /* 홈 화면: 경로 미리보기와 등장인물 */
  const pv = buildMap($('#preview'), false);
  render(pv, fresh(), false);
  $('#preview').setAttribute('viewBox', `-20 -40 440 640`);
  $('#preview').setAttribute('preserveAspectRatio', 'xMidYMin slice');
  const PEOPLE = [['나', '이제 막 업무를 시작한 주니어 회계사'], ['동료', 'AI 활용 능력이 뛰어난 동료'], ['선배', '인차지 회계사'], ['팀장', '감사팀장']];
  $('#people').innerHTML = PEOPLE.map(([w, r]) => `<li><span class="av">${ART.avatar(w)}</span><b>${w}</b><small>${r}</small></li>`).join('');

  showHome();
})();
