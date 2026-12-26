// あおりんご かこいナイト — 画面と操作
// 決まりとコンピューター＝engine.js、部屋と通信＝room.js、盤の絵＝ban.js、人の絵＝hai.js、文＝words.js
(() => {
'use strict';
const VER = 5, API_WEB = 'https://script.google.com/macros/s/AKfycbxyEZK94qgaRYNmC-yE2V4H6SVsZIW5AshIAG-s1clvBWzGXu5yfl2WziNFSReCWvOtMg/exec';                         // API_WEB＝公開した時の中継係の宛先（空の間は、公開ページでは「この1台で遊ぶ」だけ）
const DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), API = DEV ? '/api' : API_WEB;
const E = KAKOI, CAST = HAI.CAST, TAU = Math.PI * 2, $ = id => document.getElementById(id);
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, f) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { snd.tap(); f(b); }); return b; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, rnd = (a, b) => a + Math.random() * (b - a), outCubic = u => 1 - Math.pow(1 - u, 3), outBack = u => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
const now = () => performance.now(), pick = (l, n) => l[Math.abs(n) % l.length];

// ---------- 端末に残すもの ----------
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 保存できなくても遊べる */ } };
const newId = () => { const a = new Uint32Array(2); crypto.getRandomValues(a); return a[0].toString(36) + a[1].toString(36); };
const NARABI = [0, 1, 3, 4, 2, 5, 6];                // キャラを並べる順（番号そのものは保存と通信に使うので変えない）
const P = Object.assign({ id: newId(), name: '', char: 0, bgm: true, se: true, hint: true, fast: false, full: true, n: 2, level: 1, size: 7, pass: 1, seen: false }, load('aokakoi_me', {}));
if (DEV) { const q = new URLSearchParams(location.search); if (q.get('id')) { P.id = q.get('id'); P.name = q.get('id'); P.char = +(q.get('char') || 0); P.test = P.seen = true; } }   // 手元の確認：1台で何人分もまねる
if (!P.name) { try { P.name = (localStorage.getItem('aoringo_name_v1') || (load('aojan_me', {}).name) || '').trim().slice(0, 8); } catch (e) { /* なし */ } }
const save = () => { if (!P.test) store('aokakoi_me', P); }; save();

// ---------- 音 ----------
let ac = null;
function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); AOBGM.start(ac); AOBGM.set('lantern'); AOBGM.on(P.bgm); } catch (e) { return; } } if (ac.state === 'suspended') ac.resume(); }
addEventListener('pointerdown', audio, true); addEventListener('pointerdown', e => { if (e.target.closest('button,.pop.on')) return; if (HANABI.showing) HANABI.skip(); });
let mixer = null; function bus() { if (!mixer) { mixer = ac.createDynamicsCompressor(); mixer.threshold.value = -14; mixer.ratio.value = 6; mixer.connect(ac.destination); } return mixer; }
function tone(f, d, v, delay = 0, type = 'sine', to = f) { if (!ac || !P.se || document.hidden) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(bus()); o.start(t); o.stop(t + d + 0.03); }
let nb = null; function tick(f, d, v, delay = 0) { if (!ac || !P.se || document.hidden) return; if (!nb) { nb = ac.createBuffer(1, 4410, 44100); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t = ac.currentTime + delay, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 2.4; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(bus()); s.start(t); s.stop(t + d); }
const hz = n => 440 * Math.pow(2, (n - 69) / 12), seq = (l, d, v, type) => l.forEach((n, i) => tone(hz(n), 0.32, v, i * d, type || 'triangle'));
const snd = {
  tap: () => tick(2600, 0.035, 0.22), pick: () => { tick(3200, 0.03, 0.18); tone(700, 0.08, 0.05, 0, 'sine', 930); }, hop: n => { tone(420 + n * 90, 0.12, 0.08, 0, 'sine', 760 + n * 90); }, put: () => { tone(520, 0.1, 0.1, 0, 'triangle', 300); tick(1500, 0.05, 0.4); },
  fence: () => { tick(1100, 0.07, 0.7); tone(210, 0.12, 0.12, 0, 'triangle', 120); [84, 88, 91].forEach((n, i) => tone(hz(n), 0.22, 0.03, 0.08 + i * 0.05)); }, slot: () => tone(1046, 0.07, 0.05, 0, 'triangle'),
  turn: () => { tone(880, 0.12, 0.05); tone(1318, 0.18, 0.05, 0.09); }, close: n => seq(n > 7 ? [60, 64, 67, 72, 76, 79, 84] : [67, 71, 74, 79], 0.08, 0.1), ham: () => { tick(500, 0.12, 1.3); tone(130, 0.3, 0.25, 0, 'triangle', 40); for (let i = 0; i < 6; i++) tick(rnd(1800, 4800), 0.05, 0.4, 0.04 + i * 0.04); },
  big: () => { seq([60, 67, 72, 76, 79, 84, 88, 91], 0.1, 0.12); tone(hz(36), 1.4, 0.16, 0, 'triangle'); }, stamp: () => { tone(1174, 0.09, 0.06); tone(1568, 0.12, 0.05, 0.07); }, bang: () => { tone(150, 0.35, 0.06, 0, 'triangle', 45); }, no: () => tone(220, 0.14, 0.07, 0, 'triangle', 170),
  up: () => tone(rnd(620, 760), 0.62, 0.016, 0, 'sine', rnd(1700, 2100)), boom: r => { const v = clamp(r * 0.55, 0.08, 0.24); tone(135, 0.55, v, 0, 'triangle', 38); tick(420, 0.22, v * 2.2, 0.01); },
  talk: (c, text) => { const m = CAST[c], n = Math.min(12, Math.ceil(text.length / 1.7)); for (let i = 0; i < n; i++) { const f = m.voice * (c === 0 ? 1.5 : 1) * Math.pow(2, [0, 3, -2, 5, 1, 4][(i * 5 + text.charCodeAt(i % text.length)) % 6] / 12); tone(f, 0.075, m.wave === 'square' ? 0.03 : 0.05, i * 0.068, m.wave, f * 1.1); } },
};

// ---------- 部屋と対局 ----------
let room = ROOM.fresh(), pos = 0, pred = [], screen = 'title', me = -1, sentQ = -1, holdUntil = 0, thinkQ = '', thinkAt = 0, waitKey = '', waitAt = 0, ended = false, key = '', chime = '', mineNow = false;
const free = () => ({ sel: null, dest: null, slot: null, ham: false, brk: -1, put: null }); let ui = free();
const link = new ROOM.Link(API, { log: () => { if (link.local && link.log.length > 1) store('aokakoi_solo', { at: Date.now(), id: P.id, log: link.log }); }, net: (ok, why) => { $('net').classList.toggle('on', !ok); if (why === 'room') { toast('この部屋は、もう片付けられました'); leave(); } } });
const S = () => room.S, mine = x => !x.cpu && (x.id === P.id || (link.local && x.id.startsWith(P.id + '/')));
function mySeat() { const s = S(); if (!s) return -1; if (link.local) { if (mine(s.seats[s.turn])) return s.turn; if (me >= 0 && s.seats[me] && mine(s.seats[me])) return me; } return s.seats.findIndex(mine); }
const label = i => { const x = S().seats[i]; return x.cpu ? CAST[x.char].name : x.name; }, isAuto = i => S().seats[i].cpu || S().seats[i].away, passing = () => link.local && S() && S().seats.filter(mine).length > 1;

function reset() { room = ROOM.fresh(); pos = 0; pred = []; sentQ = -1; ui = free(); ended = false; me = -1; clearFx(); thinkQ = ''; holdUntil = 0; HANABI.stop(); }
function clearFx() { fx.fly = null; fx.grow = null; fx.close = null; fx.cut = null; fx.bub = []; }
function rebuild() { room = ROOM.fresh(); pos = 0; pred = []; catchUp(); sentQ = -1; ui = free(); clearFx(); }   // はじめから流し直して、今のところまで一気に進める
function catchUp() { while (pos < link.log.length) { if (S()) { let a; while ((a = E.auto(S()))) E.apply(S(), a); S().out = []; } ROOM.feed(room, link.log[pos++]); } if (S()) S().out = []; thinkQ = ''; key = ''; me = mySeat(); }
const reading = () => $('help').classList.contains('on') || $('menu').classList.contains('on');
function pump() {                                    // 1こまごとに呼ばれる。演出の合間に、出来事を1つずつ進める
  if (screen !== 'lobby' && screen !== 'game') return; const t = now();
  while (pred.length && pos < link.log.length) { const ev = link.log[pos]; if (ev[0] === 'M') { stamp(ev); pos++; continue; } if (ROOM.same(ev, pred[0])) { pred.shift(); pos++; } else { rebuild(); break; } }
  if (link.log.length - pos > 7 && !link.local) catchUp();
  if (t >= holdUntil && !(link.local && (document.hidden || reading()))) {
    const s = S(), a = s && !pred.length ? E.auto(s) : null; if (s && s.phase === 'over' && screen === 'game' && !ended) { ended = true; finale(); }
    if (a) {
      const k = s.seed + '/' + s.q; if (thinkQ !== k) { thinkQ = k; thinkAt = t + (P.fast ? 180 : s.phase === 'put' ? 420 : rnd(450, 850)); }
      if (t >= thinkAt) { E.apply(s, a); show(); }
    } else if (!pred.length && pos < link.log.length) { const ev = link.log[pos++]; if (ev[0] === 'M') stamp(ev); else { const had = !!S(); ROOM.feed(room, ev); if (!had && S()) begin(); show(); } }
  }
  sync();
}
function act(ev, predict) {                          // 自分の操作。返事を待たずに先に進めて見せる
  if (link.local) { link.send(ev); return; }
  if (predict && S() && !pred.length && pos >= link.log.length && E.apply(S(), ev)) { pred.push(ev); show(); } link.send(ev);
}
function play(...a) { const s = S(); if (!s || sentQ === s.q || s.turn !== me) return; const ev = [s.q, me, ...a]; if (!E.apply(JSON.parse(JSON.stringify(s)), ev)) { snd.no(); return; } sentQ = s.q; mineNow = true; if (link.local) holdUntil = 0; ui = free(); act(ev, true); key = ''; }

// ---------- 起きたことを、絵と音にする ----------
function hold(ms) { holdUntil = Math.max(holdUntil, now() + (P.fast ? ms * 0.55 : ms)); }
const say = (k, i) => pick(WORDS[k][S().seats[i].char], S().q + i * 3), later = (ms, fn) => { const s = S(); setTimeout(() => { if (S() === s && screen === 'game') fn(); }, P.fast ? ms * 0.55 : ms); };
function show() {
  const s = S(); if (!s) return; const t = now(), own = mineNow; mineNow = false; const was = me; me = mySeat(); let wait = 0;
  for (const o of s.out) {
    if (o.e === 'start') { clearFx(); ended = false; ui = free(); $('fin').classList.remove('on'); fx.cut = { text: `${label(s.turn)}さんから`, t0: t, dur: 1300 }; AOBGM.set('walk'); AOBGM.drums(0); hold(1250); }
    else if (o.e === 'put') { fx.fly = { k: o.k, pts: [o.c, o.c], t0: t, dur: 300, drop: true }; snd.put(); hold(own ? 120 : 420); }
    else if (o.e === 'play') { later(260, () => { fx.cut = { text: 'かこいスタート！', t0: now(), dur: 1100 }; seqStart(); }); hold(1400); }
    else if (o.e === 'move') {
      const go = own ? 0 : o.from === o.c ? 180 : 420; if (!own && o.from !== o.c) { fx.fly = { k: o.k, pts: path(s, o), t0: t, dur: go }; snd.hop(0); if (fx.fly.pts.length > 2) later(200, () => snd.hop(1)); } else fx.fly = null;
      if (o.b >= 0) { snd.ham(); crumble(s, o.b); bubble(o.s, say('ham', o.s), 2600); }
      fx.grow = { e: o.w, t0: t + (P.fast ? go * 0.55 : go), dur: 300 }; later(go + 20, () => { snd.fence(); sparkle(s, o.w); }); wait = go + 330; hold(wait + (own ? 40 : 160));
    } else if (o.e === 'close') {
      const from = s.last.c, T0 = t + (P.fast ? wait * 0.55 : wait), N = s.N; if (!fx.close || fx.close.end < t) fx.close = { at: {}, end: 0 }; let mx = 0; for (const c of o.cells) { const d = Math.abs(c % N - from % N) + Math.abs(((c / N) | 0) - ((from / N) | 0)); mx = Math.max(mx, d); fx.close.at[c] = T0 + d * 65; } fx.close.end = Math.max(fx.close.end, T0 + mx * 65 + 700);
      const n = o.cells.length, i = o.s; later(wait + 60, () => { snd.close(n); if (n >= 3) { const l = say('close', i); bubble(i, l, 2900); snd.talk(s.seats[i].char, l); } if (n >= 8) fx.cut = { text: `${label(i)}さんの庭 ${n}マス！`, t0: now(), dur: 1500, i }; if (n >= 10 && s.n === 2) later(900, () => bubble(1 - i, say('hit', 1 - i), 2400)); if (n >= 6) burst(n >= 12 ? 3 : 1); }); hold(wait + (n >= 8 ? 1500 : n >= 3 ? 1000 : 600));
    } else if (o.e === 'away') toast(label(o.s) + 'さんは「おまかせ」中です'); else if (o.e === 'back') toast(label(o.s) + 'さんがもどりました');
    else if (o.e === 'over') { ended = false; hold(wait + 1500); }
  }
  s.out = []; key = ''; if (me !== was) ui = free(); const un = undecided(s); if (s.phase === 'play' && un <= s.N * s.N * 0.45) { AOBGM.set('castle'); AOBGM.drums(1); }
}
const undecided = s => s.own.own.filter(v => v === -2).length;
function seqStart() { seq([72, 76, 79, 84], 0.07, 0.09); }
function between(s, a, b) { const G = E.geo(s.N); for (let d = 0; d < 4; d++) if (G.nb[a * 4 + d] === b) return G.ed[a * 4 + d]; return -1; }
function path(s, o) { const N = s.N, dx = o.c % N - o.from % N, dy = ((o.c / N) | 0) - ((o.from / N) | 0); if (Math.abs(dx) + Math.abs(dy) < 2) return [o.from, o.c]; const mids = dx && dy ? [o.from + dx, o.from + dy * N] : [o.from + dx / 2 + dy / 2 * N]; const ok = m => [between(s, o.from, m), between(s, m, o.c)].every(e => e === o.w || !s.wall[e]) && E.at(s, m) < 0; return [o.from, mids.find(ok) || mids[0], o.c]; }
function bubble(i, text, dur) { fx.bub = fx.bub.filter(b => b.i !== i); fx.bub.push({ i, text, t0: now(), dur }); }
function stamp(ev) { const s = S(); if (screen !== 'game' || !s) return; const i = s.seats.findIndex(x => x.id === ev[1]); if (i >= 0 && WORDS.stamps[ev[2]]) { bubble(i, WORDS.stamps[ev[2]], 3600); snd.stamp(); } }
let toastT = 0; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
function finale() {                                  // 決着：花火のあとに結果
  const s = S(), r = E.rank(s), w = r.filter(x => x.place === 1), col = CAST[s.seats[w[0].s].char].col; AOBGM.set('star'); AOBGM.drums(2); snd.big(); const mg = r.length > w.length ? w[0].sum - r[w.length].sum : 0;
  HANABI.start({ wait: 0.05, level: w[0].sum >= s.N * s.N * 0.55 || mg >= 15 ? 2 : 1, fast: P.fast, calm, col, cast: s.seats.map((x, i) => ({ char: x.char, win: w.some(q => q.s === i) })), title: w.length > 1 ? w.map(x => label(x.s)).join('と') + 'の引き分け！' : label(w[0].s) + 'さんの勝ち！', up: snd.up, bang: snd.boom, end: () => { if (screen === 'game' && S() === s) fin(); } });
}

// ---------- 画面の大きさ ----------
const cv = $('cv'), g = cv.getContext('2d'), fv = $('fx'), f = fv.getContext('2d'); let W = 0, H = 0, D = 1, L = null, PAD = false; const fx = { fly: null, grow: null, close: null, cut: null, bub: [] };
function size() {
  W = innerWidth; H = innerHeight; PAD = HAI.pad(); D = Math.min(devicePixelRatio || 1, 3); if (W * H * D * D > 3.6e6) D = Math.sqrt(3.6e6 / (W * H)); for (const c of [cv, fv]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
  const p = getComputedStyle($('safe')), T = parseFloat(p.paddingTop) || 0, Rr = parseFloat(p.paddingRight) || 0, B = parseFloat(p.paddingBottom) || 0, Lf = parseFloat(p.paddingLeft) || 0, tall = H > W * 1.05, bar = PAD ? 62 : 42, stat = PAD ? 44 : 40, ab = PAD ? 88 : 58;
  if (tall) {
    const w = Math.min(W, PAD ? 900 : 620), x = (W - w) / 2, all = H - T - B - bar - stat - ab - 8, z = Math.min(w - 12, all - (PAD ? 130 : 92)), rest = all - z, st = Math.min(rest, PAD ? 250 : 176), gap = (rest - st) / 2, y0 = T + bar + gap * 0.7;
    L = { tall, strip: [x + 4, y0, w - 8, st - 6], b: { x: W / 2 - z / 2, y: y0 + st, z }, bar: [x, T, w, bar], stat: [x, y0 + st + z + 6 + gap * 0.2, w, stat], act: [x, y0 + st + z + 6 + stat + gap * 0.35, w, ab] };
  } else {
    const z = Math.min(H - T - B - 14, (W - Lf - Rr) * 0.56), x0 = Lf + z + 18, w = W - Rr - x0 - 6, h = H - T - B - bar - stat - ab - 10, st = Math.min(h, PAD ? 420 : 250); L = { tall, strip: [x0, T + bar + (h - st) / 2 + 2, w, st], b: { x: Lf + 8, y: T + (H - T - B - z) / 2 - 2, z }, bar: [x0, T + 2, w, bar], stat: [x0, H - B - ab - stat - 4, w, stat], act: [x0, H - B - ab - 2, w, ab] };
  }
  for (const [id, r] of [['bar', L.bar], ['stat', L.stat], ['act', L.act]]) { const e = $(id).style; e.left = r[0] + 'px'; e.top = r[1] + 'px'; e.width = r[2] + 'px'; e.height = r[3] + 'px'; } key = '';
}
addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250));

// ---------- 描く ----------
const FONT = HAI.FONT, txt = (c, s, x, y, z, col, al = 'center', max) => { c.font = `800 ${z}px ${FONT}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; if (max) c.fillText(s, x, y, max); else c.fillText(s, x, y); }, rr = BAN.rr;
const LAMPS = ['#ff8fb1', '#ffe27a', '#9be15d', '#8fd3ff', '#d6a8ff'], noise = (i, k) => Math.abs(Math.sin(i * k) * 43758.5) % 1, STARS = Array.from({ length: 70 }, (_, i) => [noise(i + 1, 127.1), noise(i + 1, 311.7), i]);
function sky(t) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0b1030'); q.addColorStop(0.6, '#2a2670'); q.addColorStop(1, '#4a2f86'); g.fillStyle = q; g.fillRect(0, 0, W, H); for (const [x, y, i] of STARS) { g.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin((calm ? 0 : t * 1.3) + i)); g.fillStyle = i % 4 ? '#fff' : '#ffe27a'; g.fillRect(x * W, y * H * 0.85, 1.8, 1.8); } g.globalAlpha = 1; }
function bulbs(y, sag, t, a = 1) { g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(190,180,240,.5)'; g.lineWidth = 1.2; const n = Math.max(2, Math.round(W / 190)), w = W / n; g.beginPath(); for (let i = 0; i < n; i++) { g.moveTo(i * w, y); g.quadraticCurveTo((i + 0.5) * w, y + sag * 2, (i + 1) * w, y); } g.stroke(); for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const v = (j + 0.5) / 5, X = (i + v) * w, Y = y + sag * 4 * v * (1 - v) + 4, on = calm || (Math.floor(t * 1.6) + i + j) % 5 !== 0; if (on) { g.globalAlpha = a * 0.25; BAN.disc(g, X, Y, 8, LAMPS[(i * 5 + j) % 5]); g.globalAlpha = a; } BAN.disc(g, X, Y, 3, on ? LAMPS[(i * 5 + j) % 5] : '#4a4386'); } g.restore(); }
const demo = (() => { const s = { N: 7, seats: [{ char: 0 }, { char: 4 }, { char: 2 }, { char: 3 }], phase: 'play', moves: 9, wall: new Array(98).fill(0), ps: [] }; return s; })();
function park(t) {                                   // はじめの画面のうしろ：観覧車と、生け垣と、光る柵
  const tall = H > W, r = Math.min(W * (tall ? 0.4 : 0.2), H * 0.34), x = tall ? W / 2 : W * 0.86, y = tall ? H * 0.19 + r * 0.3 : H * 0.42, soft = tall || screen !== 'title' ? 0.34 : 0.7; g.save(); g.globalAlpha = soft; g.strokeStyle = '#7f6fe0'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - r * 0.5, y + r * 1.4); g.lineTo(x, y); g.lineTo(x + r * 0.5, y + r * 1.4); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + (calm ? 0 : t * 0.07); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + (calm ? 0 : t * 0.07); BAN.disc(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.09, LAMPS[i % 5]); } g.restore();
  bulbs(tall ? 58 : 6, 16, t, 0.7); const by = H - Math.min(70, H * 0.1); g.fillStyle = '#1d3f4a'; for (let i = 0; i < W / 34 + 1; i++) { g.beginPath(); g.arc(i * 34, by + 14 + noise(i + 3, 91.7) * 10, 24, 0, TAU); g.fill(); } g.fillRect(0, by + 18, W, H); const u = 62, n = Math.ceil(W / u); for (let i = 0; i < n; i++) BAN.fence(g, { N: 99, u, ox: (W - n * u) / 2, oy: by + 26 - u }, i * 2 + 1, BAN.COL[i % 4], t, { alpha: 0.85 });
}
function strip(t) {                                  // 上の段：遊んでいる人
  const s = S(), [x, y, w, h] = L.strip, n = s.n, two = !L.tall && n > 2, cols = two ? 2 : n, rows = two ? Math.ceil(n / 2) : 1, sw = w / cols, sh = h / rows, wide = sw >= 128 && (sh < 150 || n === 2), sc = E.score(s).sum, q = BAN.colors(s), k = PAD ? 1.55 : 1; L.face = [];
  for (let i = 0; i < n; i++) {
    const X = x + (i % cols) * sw + 3, Y = y + Math.floor(i / cols) * sh + 2, w1 = sw - 6, h1 = sh - 5, on = s.phase !== 'over' && s.turn === i, p = s.seats[i], c = q[i], done = s.phase === 'play' && !E.live(s, i);
    g.fillStyle = on ? 'rgba(40,48,130,.95)' : 'rgba(16,20,66,.78)'; rr(g, X, Y, w1, h1, 13 * k); g.fill(); g.strokeStyle = c.main; g.lineWidth = on ? 3 * k : 1.4 * k; g.globalAlpha = on ? (calm ? 1 : 0.72 + 0.28 * Math.sin(t * 5)) : 0.55; g.stroke(); g.globalAlpha = 1;
    const foot = wide ? Y + h1 - 9 * k : Y + h1 - 35 * k, z = Math.min((foot - Y - 5) / 118, wide ? w1 * 0.46 / 84 : (w1 - 4) / 88), cx = wide ? X + 8 * k + 42 * z : X + w1 / 2; g.save(); rr(g, X, Y, w1, h1, 13 * k); g.clip(); g.fillStyle = c.deep; g.beginPath(); g.ellipse(cx, foot, 34 * z, 9 * z, 0, 0, TAU); g.fill();
    const b = fx.bub.find(b => b.i === i), talk = b && now() - b.t0 < 1500 ? 0.3 + 0.7 * Math.abs(Math.sin(t * 15)) : 0; HAI.who(g, p.char, cx, foot, z, b ? 'cheer' : on ? 'wave' : 'idle', b ? 1 : t % 4, calm ? 1 : t + i, p.away ? 'sleep' : b || done ? 'joy' : 'n', talk); g.restore(); L.face[i] = [cx, foot - 58 * z, z, wide ? Y + 3 : null];
    const tag = p.away ? 'おまかせ' : p.cpu ? 'コンピューター' : done ? 'ぜんぶ決まり' : i === me && !passing() ? 'あなた' : '', nm = label(i);
    if (wide) { const tx = X + 16 * k + 84 * z, tw = X + w1 - 6 * k - tx, m = Y + h1 / 2; txt(g, nm, tx, m - 23 * k, 14 * k, i === me ? '#ffe27a' : '#fff', 'left', tw); g.fillStyle = c.main; BAN.mark(g, c.mark, tx + 8 * k, m + 2 * k, 6.5 * k); txt(g, String(sc[i]), tx + 21 * k, m + 2 * k, 27 * k, '#fff', 'left'); g.font = `800 ${27 * k}px ${FONT}`; const nx = tx + 25 * k + g.measureText(String(sc[i])).width; txt(g, 'マス', nx, m + 6 * k, 11.5 * k, '#cfd2ff', 'left'); if (s.brk[i]) BAN.hammer(g, X + w1 - 14 * k, m + 4 * k, 17 * k, '#ffb0c8'); if (tag) txt(g, tag, tx, m + 25 * k, 10.5 * k, '#b9c4ff', 'left', tw); }
    else { txt(g, nm, X + w1 / 2, Y + h1 - 25 * k, 12.5 * k, i === me ? '#ffe27a' : '#fff', 'center', w1 - 8); g.fillStyle = c.main; BAN.mark(g, c.mark, X + w1 / 2 - 17 * k, Y + h1 - 9.5 * k, 4.6 * k); txt(g, sc[i] + 'マス', X + w1 / 2 - 9 * k, Y + h1 - 9 * k, 13 * k, '#fff', 'left'); if (s.brk[i]) BAN.hammer(g, X + w1 - 13 * k, Y + 14 * k, 17 * k, '#ffb0c8'); if (p.away) txt(g, 'おまかせ', X + w1 / 2, Y + 10 * k, 10 * k, '#b9c4ff'); }
  }
}
const myTurn = () => { const s = S(); return !!s && (s.phase === 'put' || s.phase === 'play') && s.turn === me && !s.seats[me].away && sentQ !== s.q && now() >= holdUntil; };
function table(t) {
  const s = S(), n = now(), mt = myTurn(), o = { now: n, seat: me, last: s.last, close: fx.close }; if (fx.close && n > fx.close.end) o.close = fx.close = null;
  if (fx.grow) { const v = (n - fx.grow.t0) / fx.grow.dur; if (v >= 1) fx.grow = null; else o.grow = { e: fx.grow.e, v: Math.max(0, v) }; }
  if (fx.fly) { const v = (n - fx.fly.t0) / fx.fly.dur, N = s.N, c = a => [a % N + 0.5, ((a / N) | 0) + 0.5]; if (v >= 1 || !s.ps[fx.fly.k]) fx.fly = null; else if (fx.fly.drop) o.pos = { [fx.fly.k]: [...c(fx.fly.pts[0]), Math.pow(1 - v, 2) * 0.9] }; else { const m = fx.fly.pts.length - 1, a = clamp(v, 0, 0.999) * m, i = Math.floor(a), u = a - i, A = c(fx.fly.pts[i]), B = c(fx.fly.pts[i + 1]); o.pos = { [fx.fly.k]: [mix(A[0], B[0], u), mix(A[1], B[1], u), Math.sin(u * Math.PI) * 0.34] }; } }
  if (mt && s.phase === 'put') { if (ui.put != null) o.ghost = ui.put; }
  else if (mt) { o.can = s.ps.map((p, i) => i).filter(i => s.ps[i].s === me); if (ui.sel != null) { o.sel = ui.sel; if (ui.ham && ui.brk < 0) { o.dest = ui.dest; o.brks = opts().brks; } else { o.dest = ui.dest; o.reach = opts().reach; o.slots = opts().slots; o.slot = ui.slot; if (ui.brk >= 0) { o.brks = [ui.brk]; o.brk = ui.brk; } } } }
  L.G = BAN.draw(g, s, L.b, t, o);
  if (s.phase === 'put' && mt && ui.put == null && !calm) { g.save(); g.globalAlpha = 0.18 + 0.12 * Math.sin(t * 4); g.fillStyle = BAN.colors(s)[me].main; for (let c = 0; c < s.N * s.N; c++) if (E.at(s, c) < 0) { const [x, y] = BAN.cell(L.G, c); g.beginPath(); g.arc(x, y, L.G.u * 0.13, 0, TAU); g.fill(); } g.restore(); }
}
let optK = '', optV = null; function opts() { const s = S(), k = [s.seed, s.q, ui.sel, ui.dest, ui.brk, ui.ham].join('/'); if (k !== optK) { optK = k; optV = { reach: E.reach(s, ui.sel, ui.brk), slots: E.slots(s, ui.dest, ui.brk), brks: ui.ham ? E.breakable(s, ui.sel) : [] }; } return optV; }
function overlay() {
  const s = S(), n = now(); if (!s) return; const k = PAD ? 1.55 : 1; fx.bub = fx.bub.filter(b => n - b.t0 < b.dur); const used = [];
  for (const b of fx.bub) { const a = L.face && L.face[b.i]; if (!a) continue; const v = clamp((n - b.t0) / 240, 0, 1), z = 14 * k, [sx, , sw] = L.strip, right = a[0] < sx + sw / 2, room2 = right ? sx + sw - a[0] - 34 * a[2] : a[0] - 34 * a[2] - sx; f.font = `800 ${z}px ${FONT}`; const max = Math.max(110 * k, Math.min(room2 - 22, 210 * k)), ls = wrap(b.text, max), w = Math.max(...ls.map(l => f.measureText(l).width)) + 20 * k, h = ls.length * z * 1.35 + 11 * k, x = right ? a[0] + 34 * a[2] : a[0] - 34 * a[2] - w, top = a[3] != null ? a[3] : clamp(a[1] - h / 2, L.strip[1] + 2, L.strip[1] + L.strip[3] - h); let y = top; for (const q of used) if (x < q[0] + q[2] && q[0] < x + w && y < q[1] + q[3] && q[1] < y + h) y = q[1] - h - 4 > L.strip[1] - 30 * k ? q[1] - h - 4 : q[1] + q[3] + 4; used.push([x, y, w, h]);
    f.save(); f.translate(x + (right ? 0 : w), y + h / 2); f.scale(outBack(v), outBack(v)); f.translate(right ? 0 : -w, -h / 2); f.fillStyle = '#fffdf5'; f.strokeStyle = BAN.colors(s)[b.i].main; f.lineWidth = 2.5; rr(f, 0, 0, w, h, 11 * k); f.fill(); f.stroke(); ls.forEach((l, i) => txt(f, l, w / 2, h / 2 + (i - (ls.length - 1) / 2) * z * 1.35 + 1, z, '#2a1f4a')); f.restore(); }
  if (fx.cut) { const q = fx.cut, v = (n - q.t0) / q.dur; if (v > 1) { fx.cut = null; return; } const inn = outCubic(clamp(v * 5, 0, 1)), al = v > 0.86 ? (1 - v) / 0.14 : 1, x = L.b.x + L.b.z / 2, y = L.b.y + L.b.z / 2, bh = (PAD ? 118 : 70), x0 = L.tall ? 0 : L.b.x - 8, x1 = L.tall ? W : L.b.x + L.b.z + 8; f.save(); f.globalAlpha = al; f.beginPath(); f.rect(x0, 0, x1 - x0, H); f.clip(); f.fillStyle = 'rgba(8,10,40,.82)'; f.fillRect(x0, y - bh / 2 * inn, x1 - x0, bh * inn); if (q.i != null) { f.fillStyle = BAN.colors(s)[q.i].main; f.fillRect(x0, y - bh / 2 * inn, x1 - x0, 4); f.fillRect(x0, y + bh / 2 * inn - 4, x1 - x0, 4); } const z = Math.min(PAD ? 56 : 34, (x1 - x0 - 24) / q.text.length * 1.05); txt(f, q.text, mix(x + W * 0.2, x, inn), y + 1, z, '#ffe27a', 'center', x1 - x0 - 16); f.restore(); }
}
function wrap(s, max) { if (f.measureText(s).width <= max) return [s]; const a = s.split(' '); if (a.length > 1) return a.flatMap(x => wrap(x, max)); let i = s.length; while (i > 1 && f.measureText(s.slice(0, i)).width > max) i--; if (s.length - i < 3) i = Math.max(2, i - 2); if ('、。！？…〜ーゃゅょっ」'.includes(s[i])) i++; return [s.slice(0, i), ...(i < s.length ? wrap(s.slice(i), max) : [])]; }

// ---------- 紙ふぶきと火花 ----------
let bits = []; const cues = [];
function burst(n) { for (let i = 0; i < n * (calm ? 1 : 2); i++) cues.push(now() + i * 300); }
function sparkle(s, e) { if (calm || !L.G) return; const [a, b, x, y] = BAN.seg(L.G, e), c = BAN.colors(s)[s.wall[e] - 1]; if (!c) return; for (let i = 0; i < 16; i++) { const v = Math.random(); bits.push({ x: mix(a, x, v), y: mix(b, y, v), vx: rnd(-70, 70), vy: rnd(-130, -10), c: i % 2 ? c.hi : '#fff4c4', l: 0.55, m: 0.55, k: 0 }); } }
function crumble(s, e) { if (!L.G) return; const [a, b, x, y] = BAN.seg(L.G, e); for (let i = 0; i < 26; i++) { const v = Math.random(); bits.push({ x: mix(a, x, v), y: mix(b, y, v), vx: rnd(-150, 150), vy: rnd(-220, 20), c: LAMPS[i % 5], l: 0.9, m: 0.9, k: 1, a: rnd(0, 6), g: 520 }); } }
function sparks(dt) {
  while (cues.length && cues[0] < now()) { cues.shift(); const x = rnd(0.15, 0.85) * W, y = rnd(0.1, 0.32) * H, c = LAMPS[Math.floor(rnd(0, 5))], n = calm ? 12 : 44; snd.bang(); for (let i = 0; i < n; i++) { const a = i / n * TAU, v = rnd(0.75, 1.1) * Math.min(W, H) * 0.42; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, l: 1.15, m: 1.15, k: 0 }); } for (let i = 0; i < n / 3; i++) bits.push({ x: rnd(0, W), y: -10, vx: rnd(-30, 30), vy: rnd(70, 170), c: LAMPS[i % 5], l: 3, m: 3, k: 1, a: rnd(0, 6) }); }
  for (const b of bits) { b.l -= dt; if (b.k) { b.a += dt * 5; if (b.g) b.vy += b.g * dt; b.x += b.vx * dt + Math.sin(b.a) * 0.7; b.y += b.vy * dt; } else { b.vx *= 1 - dt * 2.3; b.vy = b.vy * (1 - dt * 2.3) + 90 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } } bits = bits.filter(b => b.l > 0).slice(-600);
  for (const b of bits) { f.globalAlpha = clamp(b.l / b.m * 1.4, 0, 1); f.fillStyle = b.c; if (b.k) { f.save(); f.translate(b.x, b.y); f.rotate(b.a); f.scale(1, Math.cos(b.a * 1.7)); f.fillRect(-4, -3, 8, 6); f.restore(); } else { f.beginPath(); f.arc(b.x, b.y, 2.1, 0, TAU); f.fill(); } } f.globalAlpha = 1;
}
let lt = now(); function frame() {
  requestAnimationFrame(frame); const n = now(), dt = Math.min(0.05, (n - lt) / 1000); if (dt < 0.012) return; lt = n; const t = n / 1000; try { pump(); } catch (e) { if (DEV) throw e; }
  g.setTransform(D, 0, 0, D, 0, 0); f.setTransform(D, 0, 0, D, 0, 0); f.clearRect(0, 0, W, H); if (HANABI.on && screen !== 'game') HANABI.stop(); const cover = HANABI.showing && HANABI.left > 0.6 && !cover0(n); if (!cover) { sky(t); if (screen === 'game' && S()) { bulbs(L.tall ? L.bar[1] + L.bar[3] - 4 : 2, 9, t, 0.45); strip(t); table(t); if (!reading()) overlay(); } else park(t); }
  HANABI.step(dt, f, W, H, t, HAI.who, txt); sparks(dt); for (const a of avs) if (a.cv.isConnected) a.draw(t); else a.dead = true; avs = avs.filter(a => !a.dead);
}
let shownAt = 0; function cover0(n) { if (!HANABI.showing) { shownAt = 0; return true; } if (!shownAt) shownAt = n; return n - shownAt < 700; }   // 花火が画面をおおっている間は、下の盤を描かない
let avs = []; function avatar(char, w, h, z, mv, eye) { const c = el('canvas'), d = PAD ? 3 : 2, t0 = now(); c.width = w * d; c.height = h * d; const q = c.getContext('2d'), one = t => { q.setTransform(d, 0, 0, d, 0, 0); q.clearRect(0, 0, w, h); HAI.who(q, char, w / 2, h - 5, z, mv, (now() - t0) / 1000, t + char, eye, 0); }; setTimeout(() => avs.push({ cv: c, draw: one }), 0); one(1); return c; }

// ---------- さわる ----------
function near(l, x, y) { let best = null, bd = 9; for (const e of l) { const [a, b, c, d] = BAN.seg(L.G, e), m = clamp(((x - a) * (c - a) + (y - b) * (d - b)) / (L.G.u * L.G.u), 0.12, 0.88), z = Math.hypot(x - mix(a, c, m), y - mix(b, d, m)) / L.G.u; if (z < bd) { bd = z; best = e; } } return [best, bd]; }
cv.addEventListener('pointerdown', ev => {
  if (screen !== 'game' || !L.G || !myTurn()) return; const s = S(), G = L.G, x = ev.clientX, y = ev.clientY, a = Math.floor((x - G.ox) / G.u), b = Math.floor((y - G.oy) / G.u), c = a >= 0 && b >= 0 && a < s.N && b < s.N ? b * s.N + a : -1; key = '';
  if (s.phase === 'put') { if (c < 0) return; if (E.at(s, c) >= 0) { snd.no(); return; } if (ui.put === c) play('P', c); else { ui.put = c; snd.pick(); } return; }
  const k = c < 0 ? -1 : E.at(s, c), own = k >= 0 && s.ps[k].s === me;
  if (ui.sel != null && ui.ham && ui.brk < 0) { const [e, d] = near(opts().brks, x, y); if (d < 0.36) { ui.brk = e; ui.slot = null; ui.dest = E.reach(s, ui.sel, e)[0]; snd.pick(); return; } }
  else if (ui.sel != null) { const [e, d] = near(opts().slots, x, y); if (d < 0.27) { if (ui.slot === e) commit(); else { ui.slot = e; snd.slot(); } return; } if (c >= 0 && opts().reach.includes(c) && !(own && k !== ui.sel)) { if (c !== ui.dest) { ui.dest = c; ui.slot = null; snd.hop(0); } return; } }
  if (own) { choose(k); return; } if (c >= 0) { snd.no(); if (ui.sel == null) toast(k >= 0 ? 'それは、ほかの人の駒です' : 'さきに、自分の駒を押してください'); else toast('そこへは、とどきません'); }
});
function choose(k) { ui = free(); ui.sel = k; ui.dest = S().ps[k].c; snd.pick(); key = ''; }
function commit() { if (ui.sel == null || ui.slot == null) return; if (ui.brk >= 0) snd.tap(); play('W', ui.sel, ui.dest, ui.slot, ui.brk); }
function advise() { const s = S(), m = E.think(s, me, 2); if (m[2] === 'P') { ui.put = m[3]; } else { ui = free(); ui.sel = m[3]; ui.dest = m[4]; ui.slot = m[5]; ui.brk = m[6]; ui.ham = m[6] >= 0; } snd.pick(); key = ''; }

// ---------- ボタンと文 ----------
function arrow(d) { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); for (const [k, v] of [['viewBox', '0 0 24 24'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '4'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) s.setAttribute(k, v); p.setAttribute('d', d); s.append(p); return s; }
const waiting = () => { const s = S(); return !s || s.phase === 'over' || isAuto(s.turn) ? -1 : s.turn; };
const ARROW = [['左', 'M15 5 L7 12 L15 19'], ['上', 'M5 15 L12 7 L19 15'], ['下', 'M5 9 L12 17 L19 9'], ['右', 'M9 5 L17 12 L9 19']], DIR = [2, 3, 1, 0];
function sync() {
  if (screen === 'lobby') { lobby(); return; } const s = S(); if (!s) { if (screen === 'game') go('lobby'); return; } const w = waiting(), wk = s.seed + s.q + '/' + w; if (wk !== waitKey) { waitKey = wk; waitAt = now(); } const late = now() - waitAt > 60000, mt = myTurn();
  if (mt && chime !== wk) { chime = wk; if (s.phase !== 'put' || s.ps.length) snd.turn(); if (passing()) toast(label(me) + 'さんの番です'); }
  const k = [s.seed, s.q, s.phase, s.turn, JSON.stringify(ui), sentQ, late, mt, me, me >= 0 && s.seats[me].away, now() < holdUntil].join('|'); if (k === key) return; key = k;
  const A = $('act'), T = $('stat'); A.replaceChildren(); T.replaceChildren(); $('where').textContent = s.phase === 'put' ? '駒を置く' : s.phase === 'play' ? `のこり ${undecided(s)}マス` : ''; $('back').classList.toggle('on', me >= 0 && s.seats[me].away && s.phase !== 'over'); $('bSay').style.display = passing() ? 'none' : ''; if (me < 0 || s.phase === 'over') return;
  const add = (cls, text, fn) => { const b = btn(cls, text, fn); A.append(b); return b; }, say2 = (...a) => T.append(...a);
  if (mt && s.phase === 'put') { const left = s.order.filter(i => i === me).length; say2(ui.put == null ? `駒を置くマスを押してください（あと${left}つ）` : 'よければ「ここに置く」'); if (P.hint) add('hint', 'おすすめ', advise); const b = add('go', 'ここに置く', () => play('P', ui.put)); b.disabled = ui.put == null; return; }
  if (mt) {
    if (ui.sel == null) { say2('動かす駒を押してください'); if (P.hint) add('hint', 'おすすめ', advise); return; }
    const o = opts(), G = E.geo(s.N), ham = s.brk[me] > 0; if (ui.ham && ui.brk < 0) say2('こわす柵を押してください'); else if (o.reach.length < 2 && !o.slots.length) say2('この駒は動かせません。ほかの駒を押してください'); else if (ui.slot == null) say2('光るマスへ動かし（そのままでもよい）、柵の場所をえらぶ'); else say2('よければ「きめる」');
    if (!(ui.ham && ui.brk < 0)) { ARROW.forEach(([n, d], i) => { const e = G.ed[ui.dest * 4 + DIR[i]], b = add('ar' + (e >= 0 && e === ui.slot ? ' on' : ''), '', () => { ui.slot = e; key = ''; }); b.append(arrow(d)); b.setAttribute('aria-label', n + 'に柵'); b.disabled = !o.slots.includes(e); }); const b = add('go', 'きめる', commit); b.disabled = ui.slot == null; }
    if (ham) add('hm' + (ui.ham ? ' on' : ''), ui.ham ? 'やめる' : 'こわす', () => { if (ui.ham) { choose(ui.sel); return; } if (!E.breakable(s, ui.sel).length) { snd.no(); toast('この駒の近くに、こわせる柵がありません'); return; } const k2 = ui.sel; choose(k2); ui.ham = true; key = ''; }); return;
  }
  if (s.seats[me].away) return; if (s.phase === 'play' && !E.live(s, me) && !passing()) say2('あなたの駒は、ぜんぶ決まりました');
  if (s.turn !== me || sentQ === s.q) { if (late && w >= 0 && w !== me && !link.local) add('hint', label(w) + 'さんを おまかせに', () => act([0, w, 'a'], false)); else if (s.turn !== me) A.append(el('span', 'wait', label(s.turn) + 'さんの番です…')); }
}

// ---------- 結果 ----------
function fin() {
  const s = S(), B = $('finBox'), rk = E.rank(s), q = BAN.colors(s), top = rk[0], draw = rk[1].place === 1, tl = ROOM.tally(room); B.replaceChildren(); burst(4); AOBGM.set('trio'); AOBGM.drums(1); B.append(el('h2', '', draw ? '引き分け！' : label(top.s) + 'さんの勝ち！')); const m = el('canvas', 'map'), z = 190, d = 3; m.width = m.height = z * d; const c = m.getContext('2d'); c.scale(d, d); BAN.draw(c, s, { x: 3, y: 2, z: z - 7 }, 1, { now: now() }); B.append(m);
  rk.forEach((x, n) => { const p = s.seats[x.s], r = el('div', 'r' + (x.place === 1 ? ' first' : '')), last = n === rk.length - 1 && !draw; r.style.setProperty('--c', q[x.s].main); const sp = el('span', '', label(x.s)), w = tl[ROOM.winKey(p)] || 0; sp.append(el('i', '', `一番広い庭 ${x.big}マス` + (room.game > 1 ? `・通算${w}勝` : ''))); const b = el('b', '', String(x.sum)); b.append(el('small', '', 'マス')); r.append(el('div', 'n', String(x.place)), avatar(p.char, 58, 62, 0.48, x.place === 1 ? 'cheer' : last ? 'idle' : 'wave', x.place === 1 ? 'joy' : last ? 'worry' : 'n'), sp, b); B.append(r); });
  const line = (i, w, col) => { const p = el('p', '', `${CAST[s.seats[i].char].name}「${WORDS[w][s.seats[i].char]}」`); p.style.cssText = `text-align:center;margin:7px 0 0;color:${col}`; B.append(p); }; line(top.s, 'win', '#ffe27a'); if (!draw) line(rk[rk.length - 1].s, 'last', '#b9c4ff');
  const r = el('div', 'row'); r.style.clear = 'both'; r.append(btn('sub', 'おわる', () => leave()), btn('main', 'もう一回', () => { $('fin').classList.remove('on'); if (link.local) { link.send(['N', room.game]); link.send(['S', room.game + 1]); } else act(['N', room.game], false); })); B.append(r); $('fin').classList.add('on'); B.scrollTop = 0; if (link.local && !P.test) store('aokakoi_solo', null);
}

// ---------- 画面の移り変わり ----------
function go(n) { screen = n; for (const x of ['title', 'join', 'lobby']) $(x).classList.toggle('on', x === n); $('game').classList.toggle('on', n === 'game'); if (n !== 'game') for (const x of ['fin', 'menu', 'help']) $(x).classList.remove('on'); key = ''; lobbyKey = ''; if (n === 'game') { awake(); $('fin').classList.remove('on'); } else { AOBGM.set('lantern'); AOBGM.drums(0); } if (n === 'title') title(); }
function begin() { me = mySeat(); if (me < 0) return; go('game'); if (!P.seen) { P.seen = true; save(); help(); } }
let lock = null; async function awake() { try { if (navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) { lock = null; } }
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (screen === 'game') awake(); link.poke(); if (ac && ac.state !== 'running') ac.resume().catch(() => {}); });
const INAPP = matchMedia('(display-mode:standalone)').matches || matchMedia('(display-mode:fullscreen)').matches;        // アプリとして開いている時は、全画面を頼まない（頼むと Chrome が下に白い案内を出す）
function full() { const d = document.documentElement; if (!INAPP && P.full && !document.fullscreenElement && d.requestFullscreen && matchMedia('(pointer:coarse)').matches) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }
function ready() { const n = $('name').value.trim().slice(0, 8); if (!n) { $('name').classList.add('need'); $('msg').textContent = 'なまえを入れてください'; $('name').focus(); return false; } P.name = n; save(); $('name').classList.remove('need'); $('msg').textContent = ''; return true; }
async function wait(b, fn) { const t = b.textContent; b.disabled = true; b.textContent = 'おまちください…'; try { await fn(); } catch (e) { const no = e && e.message === 'room'; ($('join').classList.contains('on') ? $('jmsg') : $('msg')).textContent = no ? 'その番号の部屋は見つかりません' : e && e.message === 'full' ? '部屋がいっぱいです。しばらくしてからどうぞ' : 'つながりませんでした。電波を確かめて、もう一度どうぞ'; } b.disabled = false; b.textContent = t; }
function online() { if (API) return true; $('msg').textContent = 'いっしょに遊ぶ機能は、まだ準備中です（1台で遊べます）'; return false; }
$('bNew').addEventListener('click', e => { snd.tap(); if (!ready() || !online()) return; full(); wait(e.currentTarget, async () => { reset(); const r = await link.create([['O', P.n, P.level, P.size], ['J', P.id, P.name, P.char]]); store2(r); go('lobby'); }); });
$('bJoin').addEventListener('click', () => { snd.tap(); if (!ready() || !online()) return; $('jmsg').textContent = ''; $('code').value = invited; go('join'); $('code').focus(); });
$('jBack').addEventListener('click', () => { snd.tap(); go('title'); }); $('jGo').addEventListener('click', e => { snd.tap(); enter(e.currentTarget, $('code').value); }); $('code').addEventListener('keydown', e => { if (e.key === 'Enter') $('jGo').click(); });
const digitsOf = v => String(v).replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, ''), store2 = r => { if (!P.test) store('aokakoi_room', { r, at: Date.now() }); }; let invited = '';
function enter(b, v) {
  const r = digitsOf(v); if (!/^[1-9]\d{3}$/.test(r)) { $('jmsg').textContent = '4けたの番号を入れてください'; return; } full();
  wait(b, async () => { reset(); await link.join(r); store2(r); rebuild(); if (S() && mySeat() >= 0) { begin(); if (S().seats[me].away) act([0, me, 'b'], false); } else { go('lobby'); if (!S() && !room.people.some(p => p.id === P.id) && room.people.length < 4) link.send(['J', P.id, P.name, P.char]); } });
}
function leave() { const post = ev => { fetch(API, { method: 'POST', keepalive: true, body: JSON.stringify({ op: 'add', r: link.r, n: 0, ev }) }).catch(() => {}); }, i = mySeat(); if (!link.local) { if (S() && i >= 0 && S().phase !== 'over' && !S().seats[i].away) post([0, i, 'a']); else if (!S()) post(['L', P.id]); } link.stop(); link.r = ''; reset(); if (lock) lock.release().catch(() => {}); $('net').classList.remove('on'); go('title'); }
function solo() {                                    // この1台で：設定のとおりに始める
  const n = P.n, h = Math.min(P.pass, n), used = [P.char]; reset(); link.practice(newId() + newId()); link.send(['O', n, P.level, P.size]); link.send(['J', P.id, P.name, P.char]); for (let i = 1; i < h; i++) { const c = NARABI.find(x => !used.includes(x)); used.push(c); link.send(['J', P.id + '/' + (i + 1), CAST[c].name, c]); } link.send(['S', 1]);
}
function resume(q) { reset(); if (q.id !== P.id) return go('title'); link.practice('', q.log); rebuild(); if (S()) begin(); else go('title'); }
function back1() {                                   // 1手もどす（1台で遊ぶ時だけ）
  for (let i = link.log.length - 1; i > 0; i--) { const e = link.log[i]; if (e[0] === 'S') break; if (typeof e[0] === 'number' && e[0] > 0) { link.log.length = i; HANABI.stop(); ended = false; holdUntil = 0; rebuild(); link.on.log(); AOBGM.set('walk'); AOBGM.drums(0); return true; } } return false;
}
$('bSolo').addEventListener('click', () => { snd.tap(); if (!ready()) return; full(); reset(); link.practice('x'); go('lobby'); }); $('bHow').addEventListener('click', () => { snd.tap(); help(); });
const mark = () => { $('bBgm').textContent = '音楽 ' + (P.bgm ? 'オン' : 'オフ'); $('bBgm').classList.toggle('on', P.bgm); $('bFull').textContent = '全画面 ' + (P.full ? 'オン' : 'オフ'); $('bFull').classList.toggle('on', P.full); $('bFull').style.display = !INAPP && document.documentElement.requestFullscreen && matchMedia('(pointer:coarse)').matches ? '' : 'none'; };
$('bBgm').addEventListener('click', () => { P.bgm = !P.bgm; save(); AOBGM.on(P.bgm); mark(); }); $('bFull').addEventListener('click', () => { snd.tap(); P.full = !P.full; save(); mark(); if (!P.full && document.fullscreenElement) document.exitFullscreen(); });
$('back').addEventListener('click', () => { snd.tap(); act([0, me, 'b'], false); });
$('name').addEventListener('change', () => { P.name = $('name').value.trim().slice(0, 8); save(); $('name').classList.remove('need'); }); $('name').addEventListener('keydown', e => { if (e.key === 'Enter') $('name').blur(); });
function title() {
  $('name').value = P.name; const C = $('chars'); if (!C.children.length) NARABI.forEach(i => { const m = CAST[i], b = btn('ch', '', () => { P.char = i; save(); title(); }); b.setAttribute('aria-label', m.name); b.append(avatar(i, 56, 62, 0.48, 'idle', 'n'), el('span', m.name.length > 6 ? 'long' : '', m.name)); C.append(b); }); [...C.children].forEach((b, k) => { const on = NARABI[k] === P.char; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); mark();
  const A = $('again'); A.replaceChildren(); const o = P.test ? null : load('aokakoi_room', null), q = load('aokakoi_solo', null); if (o && API && Date.now() - o.at < 86400000) A.append(btn('sub on', `つづき（部屋 ${o.r}）`, b => { if (ready()) enter(b, o.r); })); if (q && q.id === P.id && Date.now() - q.at < 86400000 * 3 && q.log.some(e => e[0] === 'S')) A.append(btn('sub on', '1台のつづき', () => { if (ready()) { full(); resume(q); } }));
}
{ const l = $('links'), base = DEV ? 'https://novtank-pixel.github.io/' : '../'; for (const [n, u] of [['ひとふでナイト', 'aoringo-hitofude/'], ['てわけナイト', 'aoringo-tewake/'], ['ナイトラン', 'aoringo-night-run/'], ['まーじゃんナイト', 'aoringo-jan/'], ['ダウンヒルナイト', 'aoringo-bike/'], ['てつたびナイト', 'aoringo-sugoroku/']]) { const a = el('a', '', n); a.href = base + u; l.append(a); } l.append(el('span', 'ver', 'ver.' + VER)); }

// ---------- 待ち合わせ・設定 ----------
let lobbyKey = '';
const seatRow = (char, name, sub, cpu, mv, eye) => { const d = el('div', 'seat' + (cpu ? ' cpu' : '')); if (char != null) d.append(avatar(char, 50, 54, 0.42, mv || 'idle', eye || 'n')); else { const c = el('canvas'); c.style.opacity = 0; d.append(c); } const sp = el('span', '', name); sp.append(el('i', '', sub)); d.append(sp); return d; };
function choices(O, o, can, set) { for (const [t, n, l] of [['人数', 'n', [['2人', 2], ['3人', 3], ['4人', 4]]], ['盤', 'size', [['小さい庭', 5], ['ふつうの庭', 7]]], ['強さ', 'level', [['やさしい', 0], ['ふつう', 1], ['つよい', 2]]]]) { const r = el('div', 'opt'); r.append(el('b', '', t)); for (const [x, v] of l) { const b = btn('sub' + (o[n] === v ? ' on' : ''), x, () => set(n, v)); b.disabled = !can && o[n] !== v; r.append(b); } O.append(r); } }
function lobby() {
  const s = S(), loc = link.local; if (s && loc) return; const k = JSON.stringify([loc, room.people, room.opt, room.game, link.r, P.n, P.pass, P.level, P.size, s && s.seats.map(x => [x.id, x.cpu, x.away])]); if (k === lobbyKey) return; lobbyKey = k; const L2 = $('lSeats'), O = $('lOpt'); L2.replaceChildren(); O.replaceChildren(); $('lTell').style.display = loc ? 'none' : ''; $('lCode').style.display = loc ? 'none' : ''; $('lCode').textContent = link.r; $('lOut').textContent = loc ? 'もどる' : '部屋を出る'; $('lStart').style.display = '';
  if (loc) {
    const set = (n, v) => { P[n] = v; save(); }; $('lTitle').textContent = 'この1台で遊ぶ'; const h = Math.min(P.pass, P.n), used = [P.char]; for (let i = 0; i < P.n; i++) { let c = P.char; if (i) { c = NARABI.find(x => !used.includes(x)); used.push(c); } L2.append(i < h ? seatRow(c, i ? CAST[c].name : P.name, i ? `${i + 1}人目（スマホを回して遊ぶ）` : 'あなた', false, 'wave', 'joy') : seatRow(null, 'コンピューター', 'だれが来るかは、おたのしみ', true)); }
    const r = el('div', 'opt'); r.append(el('b', '', '遊ぶ人')); for (let i = 1; i <= P.n; i++) r.append(btn('sub' + (h === i ? ' on' : ''), i === 1 ? '1人' : i + '人で交代', () => set('pass', i))); choices(O, P, true, set); O.insertBefore(r, O.children[1]); if (P.n === 4) [...r.querySelectorAll('.sub')].forEach((b, i) => { b.textContent = i ? i + 1 + '人' : '1人'; }); $('lNote').textContent = P.n > 2 ? '3人・4人の時は、1人1回だけ柵をこわせます。' : '小さい庭は5分くらい、ふつうの庭は10分くらいです。'; $('lStart').disabled = false; return;
  }
  const mi = room.people.findIndex(p => p.id === P.id);
  if (s) {                                           // もう始まっている部屋：空いている席に、途中から入れる
    if (mySeat() >= 0) { begin(); return; } $('lTitle').textContent = 'もう始まっています'; const sc = E.score(s).sum, fr = s.seats.some(x => x.cpu || x.away); s.seats.forEach((x, i) => { const d = seatRow(x.char, label(i), sc[i] + 'マス' + (x.cpu ? '・コンピューター' : x.away ? '・おまかせ中' : ''), x.cpu); if (s.phase !== 'over' && (x.cpu || x.away)) d.append(btn('sub on', 'この席に入る', () => act(['T', P.id, i, P.name], false))); L2.append(d); }); $('lNote').textContent = fr ? 'コンピューターの席に、途中から入れます。' : 'いまは満席です。だれかが席を外すと入れます。'; $('lStart').style.display = 'none'; return;
  }
  $('lTitle').textContent = '部屋の番号'; const n = Math.max(room.opt.n, room.people.length); for (let i = 0; i < n; i++) { const p = room.people[i]; L2.append(p ? seatRow(p.char, p.name + (p.id === P.id ? '（あなた）' : ''), CAST[p.char].name + (i ? '' : '・部屋をつくった人') + (room.wins[p.id] ? `・${room.wins[p.id]}勝` : ''), false, 'wave', 'joy') : seatRow(null, 'あき', 'コンピューターが入ります', true)); }
  const host = mi === 0; choices(O, Object.assign({}, room.opt, { n }), host, (x, v) => { P[x] = v; const o = Object.assign({}, room.opt, { [x]: v }); save(); act(['O', o.n, o.level, o.size], false); room.opt = o; lobbyKey = ''; }); $('lNote').textContent = mi < 0 ? (room.people.length < 4 ? '部屋に入っています…' : 'この部屋は満席です。') : host ? 'そろったら「はじめる」を押してください。' : `${room.people[0].name}さんが始めるのを待っています。`; $('lStart').disabled = !host; $('lStart').style.display = host ? '' : 'none';
}
$('lStart').addEventListener('click', () => { snd.tap(); full(); if (link.local) { solo(); return; } act(['S', room.game + 1], false); $('lStart').disabled = true; setTimeout(() => { $('lStart').disabled = false; }, 4000); }); $('lOut').addEventListener('click', () => { snd.tap(); leave(); });
$('lShare').addEventListener('click', async () => { snd.tap(); const url = location.origin + location.pathname + '#r=' + link.r, text = `かこいナイトで遊ぼう！ 部屋の番号は ${link.r}`; try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text + '\n' + url); toast('コピーしました。LINEなどに貼ってください'); } catch (e) { toast('番号 ' + link.r + ' を伝えてください'); } });

// ---------- メニュー・ひとこと・説明 ----------
for (const id of ['menu', 'help']) $(id).addEventListener('click', e => { if (e.target === $(id)) $(id).classList.remove('on'); });
const closeRow = id => { const r = el('div', 'row'); r.style.marginTop = '12px'; r.append(btn('main', 'とじる', () => $(id).classList.remove('on'))); return r; };
function menu() {
  const B = $('menuBox'), s = S(), m = el('div', 'menu'), x = me >= 0 ? s.seats[me] : null, off = () => $('menu').classList.remove('on'), redo = () => { save(); menu(); key = ''; }; B.replaceChildren(el('h2', '', link.local ? 'メニュー' : 'メニュー（部屋 ' + link.r + '）')); const t = (on, a, b, fn) => m.append(btn('sub' + (on ? ' on' : ''), on ? a : b, fn));
  if (link.local) t(false, '', '1手もどす', () => { off(); if (!back1()) toast('もどせる手がありません'); }); else if (x && s.phase !== 'over') t(x.away, 'おまかせ中（もどる）', 'おまかせにする', () => { act([0, me, x.away ? 'b' : 'a'], false); off(); });
  t(P.hint, 'おすすめ 出す', 'おすすめ 出さない', () => { P.hint = !P.hint; redo(); }); t(P.fast, 'はやさ 2倍', 'はやさ ふつう', () => { P.fast = !P.fast; redo(); }); t(P.bgm, '音楽 オン', '音楽 オフ', () => { P.bgm = !P.bgm; AOBGM.on(P.bgm); redo(); }); t(P.se, '効果音 オン', '効果音 オフ', () => { P.se = !P.se; redo(); });
  m.append(btn('sub', 'あそびかた', () => { off(); help(); }), btn('sub', 'やめて もどる', () => { off(); leave(); })); B.append(m, closeRow('menu')); $('menu').classList.add('on');
}
$('bMenu').addEventListener('click', () => { snd.tap(); menu(); });
$('bSay').addEventListener('click', () => { snd.tap(); const B = $('menuBox'), m = el('div', 'stamps'); B.replaceChildren(el('h2', '', 'ひとこと')); WORDS.stamps.forEach((t, i) => m.append(btn('sub', t, () => { $('menu').classList.remove('on'); if (link.local) stamp(['M', P.id, i]); else act(['M', P.id, i], false); }))); B.append(m, closeRow('menu')); $('menu').classList.add('on'); });
function figure(k) {                                 // 説明の小さな盤
  const c = el('canvas'), q = c.getContext('2d'), s = { N: 3, seats: [{ char: P.char }, { char: P.char === 4 ? 1 : 4 }], phase: 'play', moves: 9, wall: new Array(18).fill(0), ps: [{ s: 0, c: 3 }, { s: 1, c: 2 }] }, o = { now: 0, seat: 0 }; c.width = c.height = 354; q.scale(3, 3);
  if (k === 'own') { s.ps[0].c = 6; [[0, 1], [7, 1], [13, 2], [6, 1]].forEach(([e, w]) => { s.wall[e] = w; }); s.wall[0] = 1; s.wall[6] = 1; s.wall[7] = 0; s.wall[12] = 2; s.wall[13] = 0; } s.own = E.regions(s); if (k !== 'own') { o.sel = 0; o.dest = k === 'move' ? 3 : 4; if (k === 'move') o.reach = E.reach(s, 0); else { o.slots = E.slots(s, 4); o.slot = 8; } } BAN.draw(q, s, { x: 2, y: 1, z: 112 }, 0.4, o); return c;
}
function help() { const B = $('helpBox'); B.replaceChildren(el('h2', '', 'あそびかた')); WORDS.howto.forEach(([h, p, k]) => { B.append(el('h3', '', h)); if (k) { const d = el('div', 'how'); d.append(figure(k), el('p', '', p)); B.append(d); } else B.append(el('p', '', p)); }); B.append(closeRow('help')); $('help').classList.add('on'); B.scrollTop = 0; }

size(); go('title'); requestAnimationFrame(frame);
if (document.fonts && document.fonts.load) document.fonts.load('800 20px "Kaisei Decol"', '庭柵駒').then(() => { key = ''; lobbyKey = ''; }).catch(() => {});
{ const m = location.hash.match(/[#&]r=(\d{4})/); if (m) { invited = m[1]; history.replaceState(null, '', location.pathname + location.search); if (P.name && API) enter($('jGo'), m[1]); else $('msg').textContent = `なまえとキャラを決めて「部屋にはいる」を押してください（番号 ${m[1]}）`; } }
// 画面が大きくなったまま戻らない時の守り。iPhone の Safari は「拡大しない」の指定を無視でき、いちど拡大すると読み直しても倍率が残る（別の宛先として開き直すと戻る）
// 大きさは「枠の幅 ÷ 見えている幅」で見る（Safari の「文字を大きく」は枠ごと変わるので、ここには出ない）
{
  const vv = window.visualViewport, root = document.documentElement, zoomOf = () => vv && vv.width ? root.clientWidth / vv.width : 1, isBig = () => zoomOf() > 1.04;
  const loose = DEV && /[?&]zoomok\b/.test(location.search);   // 手元の確認：わざと拡大できるようにして、戻り方を見る
  if (loose) document.head.insertAdjacentHTML('beforeend', '<style>*{touch-action:auto!important}</style>');
  // 1. つまんで拡大する動きを止める（大きくなってしまった後は、つまんで戻せるように通す）
  for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => { if (!loose && !isBig()) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', e => { if (!loose && e.cancelable && e.touches.length > 1 && !isBig()) e.preventDefault(); }, { passive: false });
  // 2. 大きくなっていたら、開き直して戻す。勝負の途中なら、戻った後で同じ勝負（この1台・部屋）を開く
  const mem = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* 覚えられない端末でも進む */ } return null; };
  const fix = () => { mem('aokakoi_back', screen === 'title' || screen === 'join' ? null : link.local ? (link.log.some(e => e[0] === 'S') ? 'solo' : null) : link.r || null); const q = new URLSearchParams(location.search); q.set('z', Date.now() % 100000); location.replace(location.pathname + '?' + q + location.hash); };
  // 自動で戻すのは1分に2回まで（うまく戻らない端末で、開き直しを繰り返さないため。覚えられない端末では自動にしない）
  const tried = () => { try { const a = (sessionStorage.getItem('aokakoi_zoom') || '').split(',').filter(t => t && Date.now() - t < 60000); if (a.length >= 2) return true; a.push(Date.now()); sessionStorage.setItem('aokakoi_zoom', a.join(',')); return false; } catch (e) { return true; } };
  // 題名の画面は、失う物がないので自動で戻す（なまえを打っている間・部屋へつないでいる間・あそびかたを開いている間は待つ）
  const canAuto = () => screen === 'title' && document.activeElement !== $('name') && !$('jGo').disabled && !document.querySelector('.pop.on');
  $('bigFix').addEventListener('click', fix);
  let timer = 0;
  const check = () => {
    const big = isBig(), bar = $('bigbar'); root.classList.toggle('bigview', big); bar.classList.toggle('on', big); clearTimeout(timer); if (!big) return;
    bar.style.transform = `translate(${vv.offsetLeft}px,${vv.offsetTop}px) scale(${1 / zoomOf()})`;
    timer = setTimeout(() => { if (isBig() && canAuto() && !tried()) fix(); }, 700);
  };
  if (vv) { vv.addEventListener('resize', check); vv.addEventListener('scroll', check); $('name').addEventListener('blur', check); check(); }
  // 開き直した後：宛先の印を消し、勝負の途中だったら同じ勝負を開く
  if (/[?&]z=\d/.test(location.search)) { const q = new URLSearchParams(location.search); q.delete('z'); const s = q.toString(); history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); }
  const back = mem('aokakoi_back'); mem('aokakoi_back', null);
  if (back === 'solo') { const q = load('aokakoi_solo', null); if (q && q.id === P.id && q.log.some(e => e[0] === 'S')) resume(q); } else if (back && P.name && API) enter($('jGo'), back);
}
if (DEV) window.__game = { P, link, fx, E, play, act, solo, leave, enter, fin, finale, begin, back1, advise, commit, choose, get ui() { return ui; }, get S() { return S(); }, get me() { return me; }, get room() { return room; }, get screen() { return screen; }, get L() { return L; }, get pos() { return pos; }, get pred() { return pred; }, get holdUntil() { return holdUntil; }, myTurn, get D() { return D; } };
})();
