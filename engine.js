// かこいナイト：盤の決まりとコンピューター。画面は持たない。全部のスマホが同じ計算をするので、ここを変えたら必ず版を上げる。
// 盤は N×N。マス c = y*N+x。柵の番号 = c*2（右どなりとの間）／ c*2+1（下どなりとの間）
// 出来事： [番, 席, 'P', マス]（駒を置く） [番, 席, 'W', 駒, 行き先, 柵, こわす柵か-1]（動かして柵を立てる） [0, 席, 'a'|'b']（おまかせ・もどる）
(function (root) {
'use strict';
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const GEO = {};                                      // 大きさごとの、となりのマスと、間の柵の番号
function geo(N) {
  if (GEO[N]) return GEO[N]; const C = N * N, nb = [], ed = [];
  for (let c = 0; c < C; c++) { const x = c % N, y = (c / N) | 0; for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy, ok = X >= 0 && Y >= 0 && X < N && Y < N; nb.push(ok ? Y * N + X : -1); ed.push(!ok ? -1 : dx === 1 ? c * 2 : dy === 1 ? c * 2 + 1 : dx === -1 ? (c - 1) * 2 : (c - N) * 2 + 1); } }
  return (GEO[N] = { N, C, nb, ed });
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; }
const rand = (s, k) => hash(s.seed + '/' + s.q + '/' + k) / 4294967296;

// ---------- はじめ ----------
// people：[{id,name,char}]　opt：{n 人数, level 0〜2, size 5|7}　game：何試合目か（先に置く人を順番に回す）
function start(seed, people, opt, game = 1) {
  const n = Math.max(2, Math.min(4, Math.max(opt.n || 2, people.length))), N = opt.size === 5 ? 5 : 7, used = people.map(p => p.char), rest = [0, 1, 3, 4, 2, 5, 6].filter(c => !used.includes(c));
  const list = people.map(p => ({ id: p.id, name: p.name, char: p.char, cpu: false, away: false })); let h = hash(seed + 'cpu'); while (list.length < n) { const c = rest.splice(h % rest.length, 1)[0]; h = hash(String(h)); list.push({ id: '', name: '', char: c, cpu: true, away: false }); }
  const k = (game - 1) % n, seats = list.slice(k).concat(list.slice(0, k));
  const s = { seed, n, N, seats, level: opt.level | 0, q: 1, phase: 'put', turn: 0, wall: new Array(N * N * 2).fill(0), ps: [], brk: seats.map(() => n > 2 ? 1 : 0), order: [], out: [], last: null, own: null, moves: 0 };
  if (n === 2 && N === 7) { [[0, 8], [1, 12], [1, 36], [0, 40]].forEach(([a, c]) => s.ps.push({ s: a, c })); s.order = [0, 1, 1, 0]; }
  else { const a = seats.map((_, i) => i); s.order = a.concat(a.slice().reverse()); }
  s.turn = s.order[0]; s.own = regions(s); s.out.push({ e: 'start' }); return s;
}
const at = (s, c) => s.ps.findIndex(p => p.c === c);

// ---------- 陣地 ----------
// マスごとの持ち主： 席 / -1＝だれの駒もいない / -2＝2人以上がいて、まだ決まっていない
function regions(s) {
  const G = geo(s.N), own = new Array(G.C).fill(-3), id = new Array(G.C).fill(-1), list = [], who = new Array(G.C).fill(-1); for (const p of s.ps) who[p.c] = p.s;
  if (s.phase === 'put') return { own: own.fill(-2), list: [], id };        // 駒を置いている間は、まだだれの庭でもない
  for (let a = 0; a < G.C; a++) {
    if (id[a] >= 0) continue; const q = [a]; id[a] = list.length; let o = -1;
    for (let i = 0; i < q.length; i++) { const c = q[i]; if (who[c] >= 0) o = o === -1 || o === who[c] ? who[c] : -2; for (let d = 0; d < 4; d++) { const e = G.ed[c * 4 + d]; if (e < 0 || s.wall[e]) continue; const v = G.nb[c * 4 + d]; if (id[v] < 0) { id[v] = list.length; q.push(v); } } }
    for (const c of q) own[c] = o; list.push({ o, cells: q });
  }
  return { own, list, id };
}
const live = (s, i) => s.ps.some(p => p.s === i && s.own.own[p.c] === -2);        // まだ、だれかと同じ場所にいる駒があるか
function score(s) { const a = s.seats.map(() => 0), big = s.seats.map(() => 0); for (const r of s.own.list) if (r.o >= 0) { a[r.o] += r.cells.length; big[r.o] = Math.max(big[r.o], r.cells.length); } return { sum: a, big }; }
function rank(s) {                                   // 順位（同点なら一番広い陣地で比べる。それも同じなら同じ順位）
  const { sum, big } = score(s), l = s.seats.map((_, i) => i).sort((a, b) => sum[b] - sum[a] || big[b] - big[a] || a - b); return l.map(i => ({ s: i, sum: sum[i], big: big[i], place: 1 + l.filter(j => sum[j] > sum[i] || (sum[j] === sum[i] && big[j] > big[i])).length }));
}

// ---------- できること ----------
// 駒 k が行けるマス。こわす時は、通り道で柵 brk を通り抜けた所だけ
function reach(s, k, brk = -1) {
  const G = geo(s.N), from = s.ps[k].c, res = [], busy = new Set(s.ps.map(p => p.c)); let cur = [[from, false]]; const seen = new Set([from * 2]);
  if (brk < 0) res.push(from);
  for (let i = 0; i < 2; i++) { const nx = []; for (const [c, u] of cur) for (let d = 0; d < 4; d++) { const e = G.ed[c * 4 + d]; if (e < 0) continue; const v = G.nb[c * 4 + d]; if (busy.has(v)) continue; let w = u; if (s.wall[e]) { if (e !== brk) continue; w = true; } const key = v * 2 + (w ? 1 : 0); if (seen.has(key)) continue; seen.add(key); nx.push([v, w]); if ((brk < 0 || w) && !res.includes(v)) res.push(v); } cur = nx; }
  return res;
}
function breakable(s, k) { const G = geo(s.N), l = []; if (!s.brk[s.ps[k].s]) return l; for (const c of reach(s, k)) for (let d = 0; d < 4; d++) { const e = G.ed[c * 4 + d]; if (e >= 0 && s.wall[e] && !l.includes(e) && reach(s, k, e).length) l.push(e); } return l; }
function slots(s, c, brk = -1) { const G = geo(s.N), l = []; for (let d = 0; d < 4; d++) { const e = G.ed[c * 4 + d]; if (e >= 0 && !s.wall[e] && e !== brk) l.push(e); } return l; }

// ---------- 進める ----------
function apply(s, ev) {                              // 通ったら true
  const [q, i, k] = ev, p = s.seats[i]; if (!p) return false;
  if (k === 'a') { if (p.cpu || p.away || s.phase === 'over') return false; p.away = true; s.out.push({ e: 'away', s: i }); return true; }
  if (k === 'b') { if (p.cpu || !p.away) return false; p.away = false; s.out.push({ e: 'back', s: i }); return true; }
  if (s.phase === 'over' || q !== s.q || i !== s.turn) return false; const G = geo(s.N);
  if (k === 'P') {
    const c = ev[3]; if (s.phase !== 'put' || !Number.isInteger(c) || c < 0 || c >= G.C || at(s, c) >= 0) return false; s.ps.push({ s: i, c }); s.out.push({ e: 'put', s: i, k: s.ps.length - 1, c }); s.last = { s: i, c, from: c, e: -1, k: s.ps.length - 1 }; s.q++; s.moves++; s.order.shift(); s.own = regions(s);
    if (s.order.length) s.turn = s.order[0]; else { s.phase = 'play'; s.turn = 0; s.out.push({ e: 'play' }); } return true;
  }
  if (k === 'W') {
    const a = ev[3], c = ev[4], e = ev[5], b = ev[6], o = s.ps[a]; if (s.phase !== 'play' || !o || o.s !== i || !Number.isInteger(b)) return false;
    if (b >= 0 && (!s.brk[i] || !s.wall[b])) return false; if (!reach(s, a, b).includes(c) || !slots(s, c, b).includes(e)) return false;
    const from = o.c, was = s.own; if (b >= 0) { s.brk[i]--; s.wall[b] = 0; } o.c = c; s.wall[e] = i + 1; s.own = regions(s); s.last = { s: i, c, from, e, k: a }; s.q++; s.moves++; s.out.push({ e: 'move', s: i, k: a, from, c, w: e, b });
    for (const r of s.own.list) if (r.o >= 0 && r.cells.some(x => was.own[x] !== r.o)) s.out.push({ e: 'close', s: r.o, cells: r.cells.slice(), by: i });
    let t = -1; for (let j = 1; j <= s.n && t < 0; j++) if (live(s, (s.turn + j) % s.n)) t = (s.turn + j) % s.n; if (t < 0) { s.phase = 'over'; s.out.push({ e: 'over' }); } else s.turn = t; return true;
  }
  return false;
}

// ---------- コンピューター ----------
// 盤の良し悪し：決まった陣地＋「自分が先に着けるマス」。席ごとの点を返す
const INF = 99, D = [0, 1, 2, 3].map(() => new Int8Array(49)), Q = new Int8Array(49), mark = new Int8Array(49);
function board(s) { const G = geo(s.N); return { G, n: s.n, wall: Uint8Array.from(s.wall), pos: s.ps.map(p => p.c), own: s.ps.map(p => p.s), brk: s.brk.slice(), who: new Int8Array(G.C), val: new Float64Array(4) }; }
function fillWho(b) { b.who.fill(-1); for (let k = 0; k < b.pos.length; k++) b.who[b.pos[k]] = b.own[k]; return b.who; }
function values(b, mover) {
  const { G, wall, pos, own, n } = b, C = G.C, who = fillWho(b);
  for (let i = 0; i < n; i++) {
    const d = D[i]; d.fill(INF); let h = 0, t = 0; for (let k = 0; k < pos.length; k++) if (own[k] === i) { d[pos[k]] = 0; Q[t++] = pos[k]; }
    while (h < t) { const c = Q[h++], v = d[c] + 1; for (let x = c * 4, z = x + 4; x < z; x++) { const e = G.ed[x]; if (e < 0 || wall[e]) continue; const w = G.nb[x]; if (d[w] !== INF || (who[w] >= 0 && who[w] !== i)) continue; d[w] = v; Q[t++] = w; } }
  }
  const v = b.val; for (let i = 0; i < n; i++) v[i] = 0;
  for (let c = 0; c < C; c++) {
    let m = INF, m2 = INF, o = -1; for (let i = 0; i < n; i++) { const r = D[i][c]; if (r === INF) continue; const z = ((r + 1) >> 1) * 2 + (i === mover ? 0 : 1); if (z < m) { m2 = m; m = z; o = i; } else if (z < m2) m2 = z; }
    if (o < 0) continue; if (m2 === INF) v[o] += 1; else { const g = m2 - m; v[o] += g >= 3 ? 0.82 : g === 2 ? 0.66 : 0.52; }
  }
  return v;
}
function rel(v, i, n) { if (n === 2) return v[i] - v[1 - i]; let mx = -99, sm = 0; for (let j = 0; j < n; j++) if (j !== i) { mx = Math.max(mx, v[j]); sm += v[j]; } return v[i] - 0.6 * mx - 0.4 * sm / (n - 1); }
// 席 i の手を全部ならべる（[駒, 行き先, 柵, こわす柵]）
function gen(b, i) {
  const { G, wall, pos, own } = b, out = [], who = fillWho(b);
  for (let k = 0; k < pos.length; k++) {
    if (own[k] !== i) continue; const f = pos[k], go = [f]; mark.fill(0); mark[f] = 1; let a = 0;
    for (let r = 0; r < 2; r++) { const z = go.length; for (; a < z; a++) for (let x = go[a] * 4, y = x + 4; x < y; x++) { const e = G.ed[x]; if (e < 0 || wall[e]) continue; const v = G.nb[x]; if (mark[v] || who[v] >= 0) continue; mark[v] = 1; go.push(v); } }
    for (const c of go) for (let x = c * 4, y = x + 4; x < y; x++) { const e = G.ed[x]; if (e >= 0 && !wall[e]) out.push([k, c, e, -1]); }
    if (b.brk[i]) for (let x = f * 4, y = x + 4; x < y; x++) { const e = G.ed[x]; if (e < 0 || !wall[e]) continue; const v = G.nb[x]; if (who[v] >= 0) continue; const l = [v]; for (let z = v * 4; z < v * 4 + 4; z++) { const e2 = G.ed[z]; if (e2 < 0 || wall[e2]) continue; const w = G.nb[z]; if (who[w] < 0 && w !== f) l.push(w); } for (const c of l) for (let z = c * 4; z < c * 4 + 4; z++) { const e2 = G.ed[z]; if (e2 >= 0 && !wall[e2]) out.push([k, c, e2, e]); } }
  }
  return out;
}
function doit(b, i, m) { const f = b.pos[m[0]]; b.pos[m[0]] = m[1]; if (m[3] >= 0) { b.wall[m[3]] = 0; b.brk[i]--; } b.wall[m[2]] = i + 1; return f; }
function undo(b, i, m, f, w) { b.wall[m[2]] = 0; if (m[3] >= 0) { b.wall[m[3]] = w; b.brk[i]++; } b.pos[m[0]] = f; }
function next(b, i) {                                // つぎの番の席（もう決まった人は飛ばす）。終わりなら -1
  const { G, wall, pos, own, n } = b, r = new Array(n).fill(false), id = new Int8Array(G.C).fill(-1), q = [];
  for (let k = 0; k < pos.length; k++) { if (id[pos[k]] >= 0) continue; q.length = 0; q.push(pos[k]); id[pos[k]] = k; for (let h = 0; h < q.length; h++) for (let x = q[h] * 4, y = x + 4; x < y; x++) { const e = G.ed[x]; if (e < 0 || wall[e]) continue; const v = G.nb[x]; if (id[v] < 0) { id[v] = k; q.push(v); } } let mix = false; for (let j = 0; j < pos.length; j++) if (id[pos[j]] === k && own[j] !== own[k]) mix = true; if (mix) for (let j = 0; j < pos.length; j++) if (id[pos[j]] === k) r[own[j]] = true; }
  for (let j = 1; j <= n; j++) if (r[(i + j) % n]) return (i + j) % n; return -1;
}
const byV = (x, y) => y.v - x.v || x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || x[3] - y[3];
function after(b, i, m, fn) { const w = m[3] >= 0 ? b.wall[m[3]] : 0, f = doit(b, i, m), r = fn(); undo(b, i, m, f, w); return r; }
// 1手ごとの見こみで並べ、上から wide[0] 個だけ、相手の返しまで読む。m.r＝その先の、席ごとの点
function search(b, i, wide, cost) {
  const n = b.n, list = gen(b, i), pay = m => m[3] >= 0 ? cost : 0; for (const m of list) m.v = after(b, i, m, () => rel(values(b, (i + 1) % n), i, n)) - pay(m);
  list.sort(byV); if (!wide.length) return list;
  const top = list.slice(0, wide[0]); for (const m of top) { m.r = after(b, i, m, () => { const t = next(b, i); if (t < 0) return Array.from(values(b, 0)); const x = search(b, t, wide.slice(1), cost)[0]; return x.r || after(b, t, x, () => Array.from(values(b, (t + 1) % n))); }); m.v = rel(m.r, i, n) - pay(m); }
  return top.sort(byV);
}
function think(s, i, level) {
  const b = board(s);
  if (s.phase === 'put') { const G = b.G, l = [], m = (s.N - 1) / 2; for (let c = 0; c < G.C; c++) { if (b.pos.includes(c)) continue; b.pos.push(c); b.own.push(i); const x = c % s.N, y = (c / s.N) | 0, v = rel(values(b, (i + 1) % s.n), i, s.n) - 0.12 * (Math.abs(x - m) + Math.abs(y - m)) + rand(s, c) * (level ? 1.2 : 5); b.pos.pop(); b.own.pop(); l.push([c, v]); } l.sort((x, y) => y[1] - x[1] || x[0] - y[0]); return [s.q, i, 'P', l[0][0]]; }
  const l = search(b, i, level === 2 ? [10, 7] : level === 1 ? [4] : [], level ? 2.2 : 4); let m = l[0];
  if (level === 0) { const c = l.filter(x => x.v > l[0].v - 5).slice(0, 26); m = c[Math.floor(Math.pow(rand(s, 'e'), 1.5) * c.length)]; } else if (level === 1) { const c = l.filter(x => x.v > l[0].v - 0.35); m = c[Math.floor(rand(s, 'm') * c.length)]; }
  return [s.q, i, 'W', m[0], m[1], m[2], m[3]];
}
const memo = new Map();
// コンピューターか「おまかせ」の番なら、その手。人がだれもいない時は進めない（もどって来るのを待つ）
function auto(s) {
  if (s.phase === 'over') return null; const p = s.seats[s.turn]; if (!(p.cpu || p.away) || !s.seats.some(x => !x.cpu && !x.away)) return null;
  const k = [s.seed, s.q, s.ps.map(x => x.c).join(), s.wall.join(''), s.brk.join(''), p.cpu].join('|'); let r = memo.get(k); if (!r) { r = think(s, s.turn, p.cpu ? s.level : 1); if (memo.size > 400) memo.clear(); memo.set(k, r); } return r;
}
root.KAKOI = { start, apply, auto, think, regions, score, rank, reach, breakable, slots, live, geo, hash, at };
})(typeof window !== 'undefined' ? window : globalThis);
