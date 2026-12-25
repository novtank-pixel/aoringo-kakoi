// かこいナイト：盤の絵。決まりには関わらない。BAN.draw(c, s, {x, y, z}, t, o) で、左上 (x,y)・一辺 z の盤を描く
window.BAN = (() => {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, outBack = u => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
// 席の色。色が見分けにくい人のために、庭には形の印も付ける
const COL = [
  { name: 'みどり', main: '#8fe04f', hi: '#d9ffa8', deep: '#2f7a2a', tile: ['#5fae3c', '#4a9434'], mark: 0 },
  { name: 'ピンク', main: '#ff78b4', hi: '#ffd0e6', deep: '#99306a', tile: ['#d2578f', '#b94680'], mark: 1 },
  { name: 'みずいろ', main: '#5cc4ff', hi: '#cdefff', deep: '#1d5f9a', tile: ['#3b93cf', '#2f7fba'], mark: 2 },
  { name: 'オレンジ', main: '#ffb03c', hi: '#ffe6b0', deep: '#96560a', tile: ['#d78a26', '#c0781c'], mark: 3 },
];
const LIKE = [[0, 2, 3, 1], [3, 1, 2, 0], [1, 3, 2, 0], [2, 0, 3, 1], [1, 3, 0, 2], [3, 0, 2, 1], [2, 1, 0, 3]];
function colors(s) { if (s.cols) return s.cols; const used = []; s.seats.forEach(p => used.push(LIKE[p.char].find(c => !used.includes(c)))); return (s.cols = used.map(i => COL[i])); }

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
function geom(N, g) { const p = g.z * 0.028, u = (g.z - p * 2) / N; return { N, u, ox: g.x + p, oy: g.y + p }; }
const cell = (G, c) => [G.ox + (c % G.N + 0.5) * G.u, G.oy + (((c / G.N) | 0) + 0.5) * G.u];
function seg(G, e) { const c = e >> 1, x = c % G.N, y = (c / G.N) | 0; return e & 1 ? [G.ox + x * G.u, G.oy + (y + 1) * G.u, G.ox + (x + 1) * G.u, G.oy + (y + 1) * G.u] : [G.ox + (x + 1) * G.u, G.oy + y * G.u, G.ox + (x + 1) * G.u, G.oy + (y + 1) * G.u]; }
function mark(c, k, x, y, r) { c.beginPath(); if (k === 0) c.arc(x, y, r, 0, TAU); else if (k === 1) { c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.9, y - r * 0.2, x - r * 0.8, y - r * 1.5, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 1.9, y - r * 0.2, x, y + r); } else if (k === 2) { c.moveTo(x, y - r * 1.2); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.2); c.lineTo(x - r, y); c.closePath(); } else for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r * 1.15; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }

// 庭に建つ、小さな乗り物とかざり
function deco(c, k, x, y, u, q, t) {
  c.save(); c.translate(x, y + u * 0.3); c.scale(u / 50, u / 50); c.fillStyle = 'rgba(6,8,34,.28)'; c.beginPath(); c.ellipse(0, 1, 15, 4, 0, 0, TAU); c.fill();
  if (k === 0) { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff8e6' : q.main; c.beginPath(); c.moveTo(0, -31); c.lineTo(-15 + i * 7.5, -14); c.lineTo(-7.5 + i * 7.5, -14); c.fill(); c.fillRect(-13 + i * 6.5, -14, 6.5, 14); } c.fillStyle = q.deep; c.beginPath(); c.moveTo(-3.5, 0); c.lineTo(0, -11); c.lineTo(3.5, 0); c.fill(); c.fillStyle = '#ffe27a'; c.beginPath(); c.moveTo(0, -37); c.lineTo(8, -34); c.lineTo(0, -31); c.fill(); c.fillRect(-0.6, -37, 1.2, 7); }
  else if (k === 1) { c.fillStyle = '#7a4a2a'; rr(c, -15, -7, 30, 8, 3); c.fill(); ['#ff8fb1', '#ffe27a', '#ffffff', '#ffb36b', '#d6a8ff'].forEach((f, i) => { const X = -11 + i * 5.5, Y = -13 - (i % 2) * 5 - (calm ? 0 : Math.sin(t * 2 + i) * 0.8); c.strokeStyle = '#2f7a2a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X, -6); c.lineTo(X, Y); c.stroke(); for (let j = 0; j < 5; j++) disc(c, X + Math.cos(j * 1.257) * 2.6, Y + Math.sin(j * 1.257) * 2.6, 2, f); disc(c, X, Y, 1.7, '#b8742a'); }); }
  else if (k === 2) { c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, -18); c.lineTo(-8, 0); c.moveTo(0, -18); c.lineTo(8, 0); c.stroke(); c.lineWidth = 2; c.strokeStyle = q.hi; c.beginPath(); c.arc(0, -19, 14, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + (calm ? 0 : t * 0.5), X = Math.cos(a) * 14, Y = -19 + Math.sin(a) * 14; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, -19); c.lineTo(X, Y); c.stroke(); disc(c, X, Y, 3.3, ['#ff8fb1', '#ffe27a', '#9be15d', '#8fd3ff', '#d6a8ff', '#ffb36b'][i]); } }
  else if (k === 3) { [[-7, -25, '#ff8fb1'], [6, -29, '#ffe27a'], [1, -19, '#8fd3ff']].forEach(([X, Y, f], i) => { const w = calm ? 0 : Math.sin(t * 1.6 + i * 2) * 1.6; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 0); c.lineTo(X + w, Y + 7); c.stroke(); c.fillStyle = f; c.beginPath(); c.ellipse(X + w, Y, 6, 7.2, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(X + w - 2, Y - 2.4, 1.3, 2, 0.4, 0, TAU); c.fill(); }); }
  else if (k === 4) { c.fillStyle = '#dfe6ff'; c.beginPath(); c.ellipse(0, -3, 15, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#4fb4ea'; c.beginPath(); c.ellipse(0, -4, 12.5, 3.6, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(214,244,255,.95)'; c.lineWidth = 1.8; for (const s of [-1, -0.45, 0.45, 1]) { c.beginPath(); c.moveTo(0, -5); c.quadraticCurveTo(s * 5, -31 - (calm ? 0 : Math.sin(t * 5 + s * 4) * 1.6), s * 10.5, -5); c.stroke(); } }
  else { c.fillStyle = '#3a2f6b'; c.fillRect(-1.3, -25, 2.6, 25); c.fillRect(-4, -2, 8, 2.5); c.globalAlpha *= 0.4; disc(c, 0, -28, 10 + (calm ? 0 : Math.sin(t * 3) * 1), '#ffe9a0'); c.globalAlpha /= 0.4; disc(c, 0, -28, 5, '#fff4c4'); }
  c.restore();
}
function fence(c, G, e, q, t, o = {}) {              // 光る柵。grow 0〜1 で立ち上がる
  const [x0, y0, x1, y1] = seg(G, e), u = G.u, gr = o.grow == null ? 1 : o.grow, k = outBack(clamp(gr, 0, 1)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, ax = mix(mx, x0, k), ay = mix(my, y0, k), bx = mix(mx, x1, k), by = mix(my, y1, k), w = u * 0.15;
  c.save(); c.lineCap = 'round'; if (o.alpha != null) c.globalAlpha = o.alpha; const line = (dy, lw, f) => { c.strokeStyle = f; c.lineWidth = lw; c.beginPath(); c.moveTo(ax, ay + dy); c.lineTo(bx, by + dy); c.stroke(); };
  if (o.glow) { c.globalAlpha *= 0.55; line(0, w * 2.7, q.hi); c.globalAlpha /= 0.55; }
  line(w * 0.42, w * 1.25, 'rgba(6,7,32,.6)'); line(0, w * 1.22, q.deep); line(-w * 0.12, w * 0.84, q.main); line(-w * 0.3, w * 0.22, q.hi);
  for (let i = 0; i < 3; i++) { const v = (i + 0.5) / 3, on = calm || Math.sin(t * 3.4 + e * 1.7 + i * 2.1) > -0.35; disc(c, mix(ax, bx, v), mix(ay, by, v) - w * 0.12, w * 0.27, on ? '#fffbe2' : q.hi); }
  for (const [x, y] of [[ax, ay], [bx, by]]) { disc(c, x, y + w * 0.25, w * 0.72, 'rgba(6,7,32,.5)'); disc(c, x, y - w * 0.06, w * 0.66, q.deep); disc(c, x, y - w * 0.16, w * 0.44, '#fff4c4'); } c.restore();
}
// o = { pos:{駒:[マスx,マスy,高さ]}, sel, dest, reach:[], slots:[], slot, brks:[], brk, close:{own,t0}, grow:{e:0〜1}, crumble, eyes, now, nums }
function draw(c, s, g, t, o = {}) {
  const N = s.N, G = geom(N, g), { u, ox, oy } = G, q = colors(s), pulse = calm ? 0.75 : 0.62 + 0.38 * Math.sin(t * 5), own = s.own.own, rad = u * 0.1;
  c.save(); c.fillStyle = 'rgba(5,6,30,.5)'; rr(c, g.x + 1, g.y + 5, g.z - 2, g.z, u * 0.24); c.fill(); let f = c.createLinearGradient(0, g.y, 0, g.y + g.z); f.addColorStop(0, '#8a6ad6'); f.addColorStop(1, '#4b3692'); c.fillStyle = f; rr(c, g.x, g.y, g.z, g.z, u * 0.24); c.fill(); c.fillStyle = '#141a4e'; rr(c, ox - 1, oy - 1, u * N + 2, u * N + 2, u * 0.13); c.fill();
  for (let i = 0; i < N * N; i++) {
    const x = ox + (i % N) * u, y = oy + ((i / N) | 0) * u, odd = (i % N + ((i / N) | 0)) % 2, k = own[i]; c.fillStyle = k === -1 ? (odd ? '#22264f' : '#262b58') : odd ? '#34489f' : '#3b51ad'; rr(c, x + 1, y + 1, u - 2, u - 2, rad); c.fill();
    if (k >= 0) { const d = o.close && o.close.at[i] != null ? clamp((o.now - o.close.at[i]) / 260, 0, 1) : 1, v = d <= 0 ? 0 : outBack(d), h = (u - 2) * v; if (v > 0) { c.fillStyle = q[k].tile[odd]; rr(c, x + u / 2 - h / 2, y + u / 2 - h / 2, h, h, rad * Math.min(1, v)); c.fill(); c.fillStyle = 'rgba(255,255,255,.17)'; mark(c, q[k].mark, x + u * 0.5, y + u * 0.55, u * 0.23 * Math.min(1, v)); } }
    else if (k === -1 && s.phase !== 'put' && s.moves > 4) { c.fillStyle = 'rgba(255,255,255,.1)'; for (const [a, b] of [[0.3, 0.35], [0.64, 0.3], [0.45, 0.62], [0.72, 0.7]]) { c.beginPath(); c.arc(x + u * a, y + u * b, u * 0.04, 0, TAU); c.fill(); } }
  }
  if (o.last && o.last.from != null && o.last.from !== o.last.c && o.last.s != null) { const [a, b] = cell(G, o.last.from); c.globalAlpha = 0.5; c.strokeStyle = q[o.last.s].main; c.lineWidth = u * 0.05; c.setLineDash([u * 0.09, u * 0.09]); c.beginPath(); c.arc(a, b + u * 0.12, u * 0.22, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  const busy = {}; s.ps.forEach((p, i) => { busy[i === o.sel && o.dest != null ? o.dest : p.c] = 1; });
  for (let i = 0; i < N * N; i++) { const k = own[i]; if (k < 0 || busy[i]) continue; const d = o.close && o.close.at[i] != null ? clamp((o.now - o.close.at[i] - 160) / 340, 0, 1) : 1; if (d <= 0) continue; const [x, y] = cell(G, i); c.save(); c.translate(x, y + u * 0.3); c.scale(outBack(d), outBack(d)); c.translate(-x, -y - u * 0.3); deco(c, (i * 7 + ((i / N) | 0) * 3) % 6, x, y, u * 0.92, q[k], t + i); c.restore(); }
  for (let y = 1; y < N; y++) for (let x = 1; x < N; x++) disc(c, ox + x * u, oy + y * u, u * 0.035, 'rgba(255,240,180,.5)');
  // 行けるマス
  if (o.reach) for (const v of o.reach) { const [x, y] = cell(G, v), me = q[o.seat]; if (v === o.dest) continue; c.globalAlpha = 0.24 + 0.16 * pulse; c.fillStyle = me.main; rr(c, x - u * 0.44, y - u * 0.44, u * 0.88, u * 0.88, rad); c.fill(); c.globalAlpha = 1; disc(c, x, y, u * (0.13 + 0.025 * pulse), me.hi); }
  if (o.sel != null && o.dest != null) { const [x, y] = cell(G, o.dest); c.strokeStyle = q[o.seat].hi; c.lineWidth = u * 0.055; rr(c, x - u * 0.44, y - u * 0.44, u * 0.88, u * 0.88, rad); c.stroke(); }
  // 柵を立てられる所
  if (o.slots) for (const e of o.slots) { if (e === o.slot) continue; const [a, b, x, y] = seg(G, e), w = u * 0.15; c.lineCap = 'round'; c.strokeStyle = 'rgba(8,9,40,.6)'; c.lineWidth = w * 1.5; c.beginPath(); c.moveTo(mix(a, x, 0.14), mix(b, y, 0.14)); c.lineTo(mix(a, x, 0.86), mix(b, y, 0.86)); c.stroke(); c.globalAlpha = 0.55 + 0.45 * pulse; c.strokeStyle = q[o.seat].hi; c.lineWidth = w * 0.8; c.setLineDash([w * 0.5, w * 1.35]); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  for (let e = 0; e < s.wall.length; e++) if (s.wall[e]) { const k = s.wall[e] - 1, bk = e === o.brk; fence(c, G, e, q[k], t, { grow: o.grow && o.grow.e === e ? o.grow.v : 1, glow: o.last && o.last.e === e, alpha: bk ? 0.3 : null }); }
  if (o.brks) for (const e of o.brks) { const [a, b, x, y] = seg(G, e), X = (a + x) / 2, Y = (b + y) / 2; disc(c, X, Y, u * (0.19 + 0.03 * pulse), e === o.brk ? '#ff4f79' : '#fff'); hammer(c, X, Y, u * 0.3, e === o.brk ? '#fff' : '#b0244c'); }
  if (o.slot != null && o.slot >= 0) fence(c, G, o.slot, q[o.seat], t, { glow: true, alpha: 0.95 });
  // 駒（奥から順に）
  s.ps.map((p, i) => { const v = o.pos && o.pos[i]; let [x, y] = v ? [ox + v[0] * u, oy + v[1] * u] : cell(G, i === o.sel && o.dest != null ? o.dest : p.c); return { p, i, x, y, h: v ? v[2] * u : 0 }; }).sort((a, b) => a.y - b.y).forEach(({ p, i, x, y, h }) => {
    const m = q[p.s], on = o.can && o.can.includes(i), safe = own[p.c] === p.s, z = u * 0.0083, by = y + u * 0.36; c.fillStyle = 'rgba(5,6,30,.4)'; c.beginPath(); c.ellipse(x, by + u * 0.035, u * 0.33, u * 0.115, 0, 0, TAU); c.fill(); c.fillStyle = m.deep; c.beginPath(); c.ellipse(x, by, u * 0.32, u * 0.11, 0, 0, TAU); c.fill(); c.fillStyle = m.main; c.beginPath(); c.ellipse(x, by - u * 0.03, u * 0.32, u * 0.11, 0, 0, TAU); c.fill();
    if (on && i !== o.sel) { c.globalAlpha = pulse; c.strokeStyle = '#fff'; c.lineWidth = u * 0.04; c.beginPath(); c.ellipse(x, by - u * 0.03, u * 0.37, u * 0.145, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    HAI.who(c, s.seats[p.s].char, x, by - u * 0.03 - h - (i === o.sel && !calm ? Math.abs(Math.sin(t * 5)) * u * 0.05 : 0), z, 'idle', 1, calm ? 1 : t + i * 0.7, o.eyes ? o.eyes(p, i) : safe ? 'joy' : 'n'); });
  if (o.ghost != null) { const [x, y] = cell(G, o.ghost); c.globalAlpha = 0.8; c.strokeStyle = q[o.seat].hi; c.lineWidth = u * 0.06; rr(c, x - u * 0.44, y - u * 0.44, u * 0.88, u * 0.88, rad); c.stroke(); HAI.who(c, s.seats[o.seat].char, x, y + u * 0.33, u * 0.0083, 'idle', 1, calm ? 1 : t, 'joy'); c.globalAlpha = 1; }
  c.restore(); return G;
}
function hammer(c, x, y, z, col) { c.save(); c.translate(x, y); c.rotate(-0.7); c.fillStyle = col; rr(c, -z * 0.09, -z * 0.18, z * 0.18, z * 0.7, z * 0.08); c.fill(); rr(c, -z * 0.36, -z * 0.5, z * 0.72, z * 0.36, z * 0.08); c.fill(); c.restore(); }
return { COL, colors, draw, geom, cell, seg, rr, disc, mark, hammer, fence, deco };
})();
