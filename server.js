'use strict';
/**
 * Taggram server — без зависимостей, только Node.js >= 18.
 * Регистрация/вход, поиск людей, личные сообщения и подарки в реальном времени (SSE),
 * прочтение, «печатает…», онлайн-статус, редактирование/удаление/реакции, профиль,
 * + экономика: звёзды/TON, коллекционные подарки, маркет, крафт, Premium (всё в db.json).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const PORT = +process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
// клиент: папка public/ (если есть), иначе файлы лежат рядом с server.js
const PUBLIC = fs.existsSync(path.join(__dirname, 'public', 'index.html')) ? path.join(__dirname, 'public') : __dirname;
const HIDDEN = new Set(['server.js', 'package.json', 'render.yaml', 'catalog.json', 'readme.md', '.gitignore', 'package-lock.json']);
const ADMINS = (process.env.ADMINS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
const ORIGIN = process.env.CORS_ORIGIN || '*';
const MAX_MSGS = +process.env.MAX_MSGS || 200000;

/* ---------------- хранилище ---------------- */
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_FILE = path.join(DATA_DIR, 'db.json');
let db = { users: {}, tokens: {}, msgs: [] };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); } catch (e) { if (e.code !== 'ENOENT') console.error('db read error', e.message); }
const byName = new Map(Object.values(db.users).map(u => [u.user.toLowerCase(), u.id]));
const byId = new Map(); db.msgs.forEach(m => byId.set(m.id, m));
const contacts = new Map(); // userId -> Set(userId)
function addContact(a, b) { (contacts.get(a) || contacts.set(a, new Set()).get(a)).add(b); (contacts.get(b) || contacts.set(b, new Set()).get(b)).add(a); }
db.msgs.forEach(m => addContact(m.from, m.to));

let saveT = null, dirty = false;
function save() { dirty = true; if (saveT) return; saveT = setTimeout(flush, 400); }
function flush() {
  saveT = null; if (!dirty) return; dirty = false;
  const tmp = DB_FILE + '.tmp';
  try { fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, DB_FILE); } catch (e) { console.error('db write error', e.message); }
}
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { flush(); process.exit(0); });

/* ---------------- утилиты ---------------- */
const rid = (n = 9) => crypto.randomBytes(n).toString('base64url');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const now = () => Date.now();
const RESERVED = new Set(['taggram', 'admin', 'support', 'taggram_help', 'helper_bot', 'root', 'system', 'saved']);
function hashPass(p, salt) { return crypto.scryptSync(p, salt, 32).toString('hex'); }
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

const buckets = new Map();
function limit(key, max, ms) {
  const t = now(), b = buckets.get(key);
  if (!b || t - b.t > ms) { buckets.set(key, { t, n: 1 }); return true; }
  return ++b.n <= max;
}
setInterval(() => { const t = now(); for (const [k, b] of buckets) if (t - b.t > 3600e3) buckets.delete(k); }, 600e3).unref();

/* ---------------- онлайн (SSE) ---------------- */
const conns = new Map(); // userId -> Set(res)
const hidden = new Set(); // userId, скрывающие статус
const isOn = id => !hidden.has(id) && conns.has(id) && conns.get(id).size > 0;
function emit(userId, type, data) {
  const set = conns.get(userId); if (!set) return;
  const payload = 'event: ' + type + '\ndata: ' + JSON.stringify(data) + '\n\n';
  for (const res of set) { try { res.write(payload); } catch (e) {} }
}
function pub(u) { return u ? { id: u.id, name: u.name, user: u.user, bio: u.bio || '', photo: u.photo || '', on: isOn(u.id), seen: u.seen || 0, prem: (u.premUntil || 0) > now() ? 1 : 0, emo: (u.premUntil || 0) > now() ? (u.emo || '') : '', pbg: u.pbg || null } : null; }
function presence(id) {
  const u = db.users[id]; if (!u) return;
  const p = { id, on: isOn(id), seen: u.seen || 0 };
  for (const c of contacts.get(id) || []) emit(c, 'presence', p);
}
function pubMsg(m) {
  const o = { id: m.id, from: m.from, to: m.to, ts: m.ts, rd: !!m.rd };
  for (const k of ['t', 'g', 'gn', 'rep', 'fwd', 'ph', 'vo', 'ed']) if (m[k] !== undefined) o[k] = m[k];
  o.r = m.r || [];
  return o;
}

/* ---------------- HTTP ---------------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const gzCache = new Map();
function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', ORIGIN);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
}
function json(res, code, obj) {
  const b = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(b);
}
const fail = (res, code, error) => json(res, code, { error });
function body(req, max = 700e3) {
  return new Promise((resolve, reject) => {
    let n = 0; const ch = [];
    req.on('data', c => { n += c.length; if (n > max) { reject({ code: 413, msg: 'too_large' }); req.destroy(); } else ch.push(c); });
    req.on('end', () => { try { resolve(ch.length ? JSON.parse(Buffer.concat(ch).toString('utf8')) : {}); } catch (e) { reject({ code: 400, msg: 'bad_json' }); } });
    req.on('error', () => reject({ code: 400, msg: 'bad_request' }));
  });
}
function auth(req, urlObj) {
  let t = (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || urlObj.searchParams.get('token') || '';
  if (!t) return null;
  const id = db.tokens[sha(t)];
  return id && db.users[id] ? db.users[id] : null;
}
function ip(req) { return (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString().split(',')[0].trim(); }

function serveStatic(req, res, p) {
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  const rel = path.relative(PUBLIC, file);
  if (rel.startsWith('..') || HIDDEN.has(path.basename(file).toLowerCase()) || rel.split(path.sep).some(x => x.startsWith('.') || x === 'data')) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      if (path.extname(p)) { res.writeHead(404); return res.end('Not found'); }
      return serveStatic(req, res, '/index.html');
    }
    const ext = path.extname(file).toLowerCase(), type = MIME[ext] || 'application/octet-stream';
    const h = { 'Content-Type': type, 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
    if (ext === '.html' && path.basename(file) === 'index.html') { // вставляем модуль экономики ВНУТРЬ скрипта приложения (index.html править не нужно)
      const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      let ecoM = 0; try { ecoM = fs.statSync(path.join(PUBLIC, 'eco.js')).mtimeMs; } catch (e) {}
      const key = 'index' + st.mtimeMs + ':' + ecoM, hit = gzCache.get(key);
      const out = z => { if (gz) h['Content-Encoding'] = 'gzip'; h['Content-Length'] = z.length; res.writeHead(200, h); res.end(z); };
      if (hit) return out(gz ? hit.gz : hit.raw);
      return fs.readFile(file, 'utf8', (e, html) => {
        if (e) { res.writeHead(500); return res.end(); }
        let eco = ''; try { eco = fs.readFileSync(path.join(PUBLIC, 'eco.js'), 'utf8'); } catch (x) { console.error('eco.js не найден'); }
        if (eco && !html.includes('__eco')) {
          const end = html.lastIndexOf('</script>'), close = html.lastIndexOf('})();', end);
          html = close > 0 ? html.slice(0, close) + '\n/* ===== eco.js ===== */\n' + eco + '\n' + html.slice(close) : html.replace('</body>', '<script>' + eco + '</script></body>');
          html = html.replace('</head>', '<link rel="stylesheet" href="/eco.css?v=' + (ecoM | 0) + '"></head>');
        }
        const raw = Buffer.from(html, 'utf8'), z = zlib.gzipSync(raw, { level: 6 });
        gzCache.clear(); gzCache.set(key, { raw, gz: z }); out(gz ? z : raw);
      });
    }
    const textual = /html|javascript|css|json|svg/.test(type);
    if (textual && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      const key = file + st.mtimeMs, hit = gzCache.get(key);
      const send = buf => { h['Content-Encoding'] = 'gzip'; h['Content-Length'] = buf.length; res.writeHead(200, h); res.end(buf); };
      if (hit) return send(hit);
      return fs.readFile(file, (e, data) => { if (e) { res.writeHead(500); return res.end(); } const z = zlib.gzipSync(data, { level: 6 }); gzCache.set(key, z); send(z); });
    }
    h['Content-Length'] = st.size; res.writeHead(200, h);
    fs.createReadStream(file).pipe(res);
  });
}

/* ---------------- API ---------------- */
const USER_RE = /^[A-Za-z][A-Za-z0-9_]{4,31}$/;
function newSession(u) {
  const token = rid(32);
  db.tokens[sha(token)] = u.id; save();
  return token;
}
function meOf(u) { return Object.assign(pub(u), { on: true, admin: ADMINS.includes(u.user.toLowerCase()), created: u.created }); }

const routes = {
  'POST /api/register': async (req, res, u, q, b) => {
    if (!limit('reg:' + ip(req), 12, 3600e3)) return fail(res, 429, 'too_many');
    const user = clip(b.username, 40).replace(/^@/, ''), name = clip(b.name, 32).trim(), pass = String(b.password || '');
    if (!name) return fail(res, 400, 'name_required');
    if (!USER_RE.test(user)) return fail(res, 400, 'username_invalid');
    if (RESERVED.has(user.toLowerCase())) return fail(res, 409, 'username_taken');
    if (pass.length < 6 || pass.length > 128) return fail(res, 400, 'password_short');
    if (byName.has(user.toLowerCase())) return fail(res, 409, 'username_taken');
    const id = rid(6), salt = rid(12);
    const nu = { id, user, name, bio: '', photo: '', salt, hash: hashPass(pass, salt), created: now(), seen: now() };
    db.users[id] = nu; byName.set(user.toLowerCase(), id);
    const token = newSession(nu); save();
    json(res, 200, { token, me: meOf(nu) });
  },
  'POST /api/login': async (req, res, u, q, b) => {
    if (!limit('login:' + ip(req), 30, 600e3)) return fail(res, 429, 'too_many');
    const id = byName.get(clip(b.username, 40).replace(/^@/, '').toLowerCase()), nu = id && db.users[id];
    if (!nu) return fail(res, 401, 'bad_credentials');
    const h = hashPass(String(b.password || ''), nu.salt);
    if (!crypto.timingSafeEqual(Buffer.from(h), Buffer.from(nu.hash))) return fail(res, 401, 'bad_credentials');
    json(res, 200, { token: newSession(nu), me: meOf(nu) });
  },
  'POST /api/logout': async (req, res, u) => {
    const t = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    delete db.tokens[sha(t)]; save(); json(res, 200, { ok: 1 });
  },
  'GET /api/me': async (req, res, u) => json(res, 200, { me: meOf(u) }),
  'GET /api/sync': async (req, res, u) => {
    const mine = []; const peers = new Set();
    for (let i = db.msgs.length - 1; i >= 0 && mine.length < 4000; i--) {
      const m = db.msgs[i];
      if (m.from === u.id || m.to === u.id) { mine.push(pubMsg(m)); peers.add(m.from === u.id ? m.to : m.from); }
    }
    mine.reverse();
    json(res, 200, { me: meOf(u), peers: [...peers].map(id => pub(db.users[id])).filter(Boolean), msgs: mine });
  },
  'GET /api/search': async (req, res, u, q) => {
    if (!limit('s:' + u.id, 40, 10e3)) return fail(res, 429, 'too_many');
    const s = clip(q.get('q'), 40).replace(/^@/, '').toLowerCase().trim();
    if (s.length < 2) return json(res, 200, { users: [] });
    const out = [];
    for (const x of Object.values(db.users)) {
      if (x.id === u.id) continue;
      const un = x.user.toLowerCase(), nm = x.name.toLowerCase();
      const score = un === s ? 0 : un.startsWith(s) ? 1 : nm.startsWith(s) ? 2 : (un.includes(s) || nm.includes(s)) ? 3 : 9;
      if (score < 9) out.push([score, x]);
    }
    out.sort((a, b) => a[0] - b[0] || a[1].user.localeCompare(b[1].user));
    json(res, 200, { users: out.slice(0, 20).map(a => pub(a[1])) });
  },
  'POST /api/send': async (req, res, u, q, b) => {
    if (!limit('m:' + u.id, 40, 10e3)) return fail(res, 429, 'too_many');
    const to = db.users[b.to]; if (!to || to.id === u.id) return fail(res, 404, 'no_user');
    let id = typeof b.id === 'string' && /^[\w-]{4,40}$/.test(b.id) ? b.id : rid(9);
    const ex = byId.get(id);
    if (ex) return json(res, 200, { ok: 1, msg: pubMsg(ex) });
    const m = { id, from: u.id, to: to.id, ts: now(), rd: false, r: [] };
    if (b.t != null) m.t = clip(b.t, 4096);
    if (b.g || b.gn) return fail(res, 400, 'gift_forbidden'); // подарки отправляются только через /api/eco/*
    for (const k of ['rep', 'fwd', 'vo']) if (b[k] != null) { const j = JSON.stringify(b[k]); if (j.length <= 2500) m[k] = b[k]; }
    if (typeof b.ph === 'string' && b.ph.startsWith('data:image/') && b.ph.length <= 450e3) m.ph = b.ph;
    if (m.t === undefined && !m.g && !m.ph && m.vo === undefined) return fail(res, 400, 'empty');
    db.msgs.push(m); byId.set(id, m); addContact(u.id, to.id);
    if (db.msgs.length > MAX_MSGS) { const cut = db.msgs.splice(0, db.msgs.length - MAX_MSGS); cut.forEach(x => byId.delete(x.id)); }
    save();
    const pm = pubMsg(m);
    emit(to.id, 'msg', { msg: pm, peer: pub(u) });
    emit(u.id, 'msg', { msg: pm, peer: pub(to) }); // остальные устройства отправителя
    json(res, 200, { ok: 1, msg: pm });
  },
  'POST /api/read': async (req, res, u, q, b) => {
    const peer = db.users[b.peer]; if (!peer) return fail(res, 404, 'no_user');
    let ch = 0; const upTo = now();
    for (let i = db.msgs.length - 1; i >= 0 && i > db.msgs.length - 3000; i--) {
      const m = db.msgs[i]; if (m.from === peer.id && m.to === u.id && !m.rd) { m.rd = true; ch++; }
    }
    if (ch) { save(); emit(peer.id, 'read', { by: u.id, upTo }); emit(u.id, 'readme', { peer: peer.id }); }
    json(res, 200, { ok: 1 });
  },
  'POST /api/typing': async (req, res, u, q, b) => {
    if (limit('t:' + u.id, 1, 1500) && db.users[b.to]) emit(b.to, 'typing', { from: u.id });
    json(res, 200, { ok: 1 });
  },
  'POST /api/edit': async (req, res, u, q, b) => {
    const m = byId.get(b.id); if (!m || m.from !== u.id || m.t === undefined) return fail(res, 404, 'no_msg');
    m.t = clip(b.t, 4096); m.ed = 1; save();
    const d = { id: m.id, t: m.t }; emit(m.to, 'edit', d); emit(u.id, 'edit', d); json(res, 200, { ok: 1 });
  },
  'POST /api/delete': async (req, res, u, q, b) => {
    const m = byId.get(b.id); if (!m || m.from !== u.id) return fail(res, 404, 'no_msg');
    byId.delete(m.id); const i = db.msgs.indexOf(m); if (i >= 0) db.msgs.splice(i, 1); save();
    const d = { id: m.id }; emit(m.to, 'delete', d); emit(u.id, 'delete', d); json(res, 200, { ok: 1 });
  },
  'POST /api/react': async (req, res, u, q, b) => {
    const m = byId.get(b.id); if (!m || (m.from !== u.id && m.to !== u.id)) return fail(res, 404, 'no_msg');
    m.r = (m.r || []).filter(x => x.u !== u.id);
    const e = clip(b.e, 8); if (e) m.r.push({ e, u: u.id });
    save();
    const d = { id: m.id, r: m.r }; emit(m.from, 'react', d); emit(m.to, 'react', d); json(res, 200, { ok: 1 });
  },
  'POST /api/profile': async (req, res, u, q, b) => {
    if (b.name !== undefined) { const n = clip(b.name, 32).trim(); if (!n) return fail(res, 400, 'name_required'); u.name = n; }
    if (b.bio !== undefined) u.bio = clip(b.bio, 140);
    if (b.user !== undefined && String(b.user).replace(/^@/, '') !== u.user) {
      const nn = clip(b.user, 40).replace(/^@/, '');
      if (!USER_RE.test(nn)) return fail(res, 400, 'username_invalid');
      const ex = byName.get(nn.toLowerCase());
      if ((ex && ex !== u.id) || RESERVED.has(nn.toLowerCase())) return fail(res, 409, 'username_taken');
      byName.delete(u.user.toLowerCase()); u.user = nn; byName.set(nn.toLowerCase(), u.id);
    }
    if (b.photo !== undefined) {
      if (b.photo === '') u.photo = '';
      else if (typeof b.photo === 'string' && b.photo.startsWith('data:image/') && b.photo.length <= 90e3) u.photo = b.photo;
      else return fail(res, 413, 'photo_too_large');
    }
    save();
    const p = pub(u); for (const c of contacts.get(u.id) || []) emit(c, 'profile', p);
    json(res, 200, { me: meOf(u) });
  },
  'GET /api/health': async (req, res) => json(res, 200, { ok: 1, users: Object.keys(db.users).length, online: conns.size, t: now() }),
  'GET /api/events': null // обрабатывается отдельно
};
const PUBLIC_ROUTES = new Set(['POST /api/register', 'POST /api/login', 'GET /api/health']);

/* ================= ЭКОНОМИКА: звёзды, TON, коллекционные подарки, маркет, крафт, премиум ================= */
const START_STARS = +process.env.START_STARS || 100;
const STARS_PER_TON = +process.env.STARS_PER_TON || 150;   // курс обмена TON -> звёзды
const PREMIUM_TON = +process.env.PREMIUM_TON || 20;        // цена Premium (30 дней)
const FEE = Math.min(0.3, Math.max(0, +(process.env.MARKET_FEE || 0.05))); // комиссия маркета
const TON_ADDRESS = process.env.TON_ADDRESS || '';         // ваш TON-кошелёк для приёма пополнений
const TONCENTER_KEY = process.env.TONCENTER_KEY || '';
let CATALOG = [];
try { CATALOG = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog.json'), 'utf8')); } catch (e) { console.error('catalog.json не найден — подарков не будет', e.message); }
const CAT = new Map(CATALOG.map(g => [g.id, g]));
for (const k of ['items', 'counters', 'tonSeen']) if (!db[k]) db[k] = {};
if (!db.withdraws) db.withdraws = [];

// [название, поворот оттенка, вес (чем больше — тем чаще)]
const MODELS = [['Classic',0,260],['Candy Bubble',40,120],['Frost',190,120],['Golden Hour',25,100],['Crimson',340,100],['Emerald',110,90],['Violet Haze',270,90],['Ocean',200,80],['Sunset',15,80],['Mint',150,70],['Rose Quartz',320,70],['Amber',35,60],['Aurora',160,50],['Lava',5,45],['Cyber',230,40],['Toxic',85,35],['Royal',255,30],['Pearl',300,25],['Cosmic',280,18],['Prism',60,12],['Phantom',210,8],['Genesis',130,4]];
const BGS = [['Sky Blue','#6fb4e8','#3f78b5',120],['Lavender','#b78be0','#7a4fb0',110],['Mint Cream','#7fd6b4','#3d9c82',100],['Peach','#f2a98b','#c46a4f',100],['Graphite','#7b8794','#3e4650',100],['Cherry','#e0607a','#9b2a47',80],['Pine','#4f9a6b','#1f5a3d',80],['Midnight','#4a5bb0','#1d2766',70],['Sunflower','#f1cf5b','#c4922a',60],['Coral','#f08a7a','#c04a4a',60],['Ice','#bfe6f5','#6fa9c9',50],['Violet Night','#7a55d6','#3a2a82',40],['Neon Pink','#ff6fcb','#b02f94',25],['Aurora','#5de0c0','#3a6fd0',18],['Black Hole','#3a3340','#0c0a10',8],['Gold Rush','#ffd76a','#b8741a',4]];
const PATS = [['Snowflake','❄',120],['Star','✦',110],['Heart','♥',100],['Horn','📯',90],['Leaf','🍃',90],['Bolt','⚡',80],['Moon','🌙',80],['Flower','✿',70],['Diamond','◆',60],['Paw','🐾',60],['Note','♪',50],['Cloud','☁',50],['Fire','🔥',40],['Clover','☘',30],['Skull','💀',20],['Crown','♛',8]];
const sumW = a => a.reduce((s, x) => s + x[x.length - 1], 0);
function pick(arr) { let r = Math.random() * sumW(arr); for (const x of arr) { r -= x[x.length - 1]; if (r <= 0) return x; } return arr[0]; }
function roll(arr, luck) { let best = pick(arr); for (let i = 1; i < (luck || 1); i++) { const c = pick(arr); if (c[c.length - 1] < best[best.length - 1]) best = c; } return best; }
const pct = (arr, x) => Math.round(x[x.length - 1] / sumW(arr) * 1000) / 10;
function mint(slug, owner, luck, from) {
  const g = CAT.get(slug); if (!g) return null;
  const m = roll(MODELS, luck), b = roll(BGS, luck), p = roll(PATS, luck);
  const num = db.counters[slug] = (db.counters[slug] || 0) + 1;
  const it = { id: rid(7), slug, num, model: m[0], bg: b[0], pat: p[0], owner, from: from || '', ts: now(), list: null };
  db.items[it.id] = it; return it;
}
const MOD = new Map(MODELS.map(x => [x[0], x])), BG = new Map(BGS.map(x => [x[0], x])), PT = new Map(PATS.map(x => [x[0], x]));
function snap(it) {
  const m = MOD.get(it.model) || MODELS[0], b = BG.get(it.bg) || BGS[0], p = PT.get(it.pat) || PATS[0];
  return { uid: it.id, g: it.slug, num: it.num, md: { n: m[0], hr: m[1], r: pct(MODELS, m) }, bd: { n: b[0], c1: b[1], c2: b[2], r: pct(BGS, b) }, sy: { n: p[0], e: p[1], r: pct(PATS, p) } };
}
const itemOut = it => Object.assign(snap(it), { ts: it.ts, from: it.from || '', list: it.list || null, owner: it.owner });
const rt = x => Math.round(x * 1000) / 1000;
function ensureEco(u) {
  if (u.stars === undefined) u.stars = START_STARS;
  if (u.ton === undefined) u.ton = 0;
  if (!u.tx) u.tx = [];
  if (!u.depCode) u.depCode = 'tg' + rid(5).replace(/[-_]/g, 'x');
  return u;
}
function tx(u, t, stars, ton) { ensureEco(u); u.tx.unshift({ t, s: stars || 0, ton: ton || 0, ts: now() }); if (u.tx.length > 60) u.tx.length = 60; }
const isPrem = u => (u.premUntil || 0) > now();
function ecoPoke(id) { emit(id, 'eco', { t: now() }); }
const ecoErr = (res, e, code) => fail(res, code || 400, e);
const myItems = uid => Object.values(db.items).filter(i => i.owner === uid);
function ecoMe(u) {
  ensureEco(u);
  return {
    stars: u.stars, ton: rt(u.ton), prem: isPrem(u) ? u.premUntil : 0, emo: u.emo || '', pbg: u.pbg || null,
    items: myItems(u.id).sort((a, b) => b.ts - a.ts).map(itemOut), tx: u.tx.slice(0, 40),
    dailyAt: u.dailyAt || 0, deposit: { address: TON_ADDRESS, comment: u.depCode },
    cfg: { starsPerTon: STARS_PER_TON, premiumTon: PREMIUM_TON, fee: FEE },
    models: MODELS.map(x => [x[0], x[1], pct(MODELS, x)]), bgs: BGS.map(x => [x[0], x[1], x[2], pct(BGS, x)]), pats: PATS.map(x => [x[0], x[1], pct(PATS, x)])
  };
}
function giftMessage(from, to, it, text) {
  const m = { id: rid(9), from: from.id, to: to.id, ts: now(), rd: false, r: [], t: clip(text, 300), g: it.slug, gn: snap(it) };
  db.msgs.push(m); byId.set(m.id, m); addContact(from.id, to.id);
  const pm = pubMsg(m);
  emit(to.id, 'msg', { msg: pm, peer: pub(from) }); emit(from.id, 'msg', { msg: pm, peer: pub(to) });
  return pm;
}
const num = (v, min, max) => { v = +v; return Number.isFinite(v) && v >= min && v <= max ? v : null; };

Object.assign(routes, {
  'GET /api/eco/me': async (req, res, u) => { const r = ecoMe(u); save(); json(res, 200, r); },
  'GET /api/eco/catalog': async (req, res, u) => {
    const st = {};
    for (const it of Object.values(db.items)) if (it.list) {
      const s = st[it.slug] || (st[it.slug] = { n: 0, stars: 0, ton: 0 });
      s.n++; const k = it.list.cur === 'ton' ? 'ton' : 'stars';
      if (!s[k] || it.list.price < s[k]) s[k] = it.list.price;
    }
    json(res, 200, { gifts: CATALOG.map(g => Object.assign({}, g, { m: st[g.id] || null })) });
  },
  'GET /api/eco/market': async (req, res, u, q) => {
    const slug = q.get('slug') || '', cur = q.get('cur') || '', sort = q.get('sort') || 'price', off = Math.max(0, +q.get('off') || 0);
    const f = { model: q.get('model') || '', bg: q.get('bg') || '', pat: q.get('pat') || '' };
    let all = Object.values(db.items).filter(i => i.list && (!slug || i.slug === slug));
    const facets = { model: {}, bg: {}, pat: {} };
    for (const i of all) { facets.model[i.model] = (facets.model[i.model] || 0) + 1; facets.bg[i.bg] = (facets.bg[i.bg] || 0) + 1; facets.pat[i.pat] = (facets.pat[i.pat] || 0) + 1; }
    all = all.filter(i => (!cur || i.list.cur === cur) && (!f.model || i.model === f.model) && (!f.bg || i.bg === f.bg) && (!f.pat || i.pat === f.pat));
    const val = i => i.list.cur === 'ton' ? i.list.price * STARS_PER_TON : i.list.price;
    all.sort(sort === 'new' ? (a, b) => b.list.ts - a.list.ts : sort === 'num' ? (a, b) => a.num - b.num : (a, b) => val(a) - val(b));
    json(res, 200, { total: all.length, facets, items: all.slice(off, off + 60).map(itemOut) });
  },
  'POST /api/eco/gift': async (req, res, u, q, b) => {
    if (!limit('g:' + u.id, 20, 10e3)) return fail(res, 429, 'too_many');
    ensureEco(u); const to = db.users[b.to], g = CAT.get(b.gift);
    if (!to || to.id === u.id) return ecoErr(res, 'no_user', 404); if (!g) return ecoErr(res, 'no_gift', 404);
    if (u.stars < g.p) return ecoErr(res, 'no_stars', 402);
    u.stars -= g.p; ensureEco(to);
    const it = mint(g.id, to.id, 1, u.name); tx(u, 'Подарок: ' + g.n + ' #' + it.num + ' → @' + to.user, -g.p); tx(to, 'Получен подарок ' + g.n + ' #' + it.num, 0);
    const pm = giftMessage(u, to, it, b.text); save(); ecoPoke(u.id); ecoPoke(to.id);
    json(res, 200, { ok: 1, msg: pm, stars: u.stars });
  },
  'POST /api/eco/send': async (req, res, u, q, b) => {
    const it = db.items[b.item], to = db.users[b.to];
    if (!it || it.owner !== u.id) return ecoErr(res, 'no_item', 404); if (!to || to.id === u.id) return ecoErr(res, 'no_user', 404);
    if (it.list) return ecoErr(res, 'listed'); const g = CAT.get(it.slug);
    it.owner = to.id; it.from = u.name; if (u.pbg && u.pbg.uid === it.id) u.pbg = null;
    tx(u, 'Передан подарок ' + g.n + ' #' + it.num + ' → @' + to.user, 0); tx(to, 'Получен подарок ' + g.n + ' #' + it.num, 0);
    const pm = giftMessage(u, to, it, b.text); save(); ecoPoke(u.id); ecoPoke(to.id); json(res, 200, { ok: 1, msg: pm });
  },
  'POST /api/eco/list': async (req, res, u, q, b) => {
    const it = db.items[b.item]; if (!it || it.owner !== u.id) return ecoErr(res, 'no_item', 404);
    const cur = b.cur === 'ton' ? 'ton' : 'stars';
    const price = cur === 'ton' ? num(b.price, 0.1, 1e6) : num(b.price, 1, 1e8);
    if (price === null) return ecoErr(res, 'bad_price');
    it.list = { cur, price: cur === 'ton' ? Math.round(price * 100) / 100 : Math.floor(price), ts: now() };
    if (u.pbg && u.pbg.uid === it.id) u.pbg = null;
    save(); json(res, 200, { ok: 1, item: itemOut(it) });
  },
  'POST /api/eco/unlist': async (req, res, u, q, b) => {
    const it = db.items[b.item]; if (!it || it.owner !== u.id) return ecoErr(res, 'no_item', 404);
    it.list = null; save(); json(res, 200, { ok: 1 });
  },
  'POST /api/eco/buy': async (req, res, u, q, b) => {
    if (!limit('buy:' + u.id, 15, 10e3)) return fail(res, 429, 'too_many');
    ensureEco(u); const it = db.items[b.item];
    if (!it || !it.list) return ecoErr(res, 'sold', 404); if (it.owner === u.id) return ecoErr(res, 'own');
    const seller = db.users[it.owner], { cur, price } = it.list; const g = CAT.get(it.slug);
    if (cur === 'ton' ? u.ton < price : u.stars < price) return ecoErr(res, cur === 'ton' ? 'no_ton' : 'no_stars', 402);
    const get = cur === 'ton' ? rt(price * (1 - FEE)) : Math.floor(price * (1 - FEE));
    if (cur === 'ton') u.ton = rt(u.ton - price); else u.stars -= price;
    if (seller) { ensureEco(seller); if (cur === 'ton') seller.ton = rt(seller.ton + get); else seller.stars += get; tx(seller, 'Продано на маркете: ' + g.n + ' #' + it.num, cur === 'ton' ? 0 : get, cur === 'ton' ? get : 0); ecoPoke(seller.id); }
    tx(u, 'Куплено на маркете: ' + g.n + ' #' + it.num, cur === 'ton' ? 0 : -price, cur === 'ton' ? -price : 0);
    it.from = seller ? seller.name : ''; it.owner = u.id; it.list = null; it.ts = now();
    if (seller && seller.pbg && seller.pbg.uid === it.id) seller.pbg = null;
    save(); json(res, 200, { ok: 1, item: itemOut(it) });
  },
  'POST /api/eco/craft': async (req, res, u, q, b) => {
    const ids = [...new Set(Array.isArray(b.items) ? b.items : [])].slice(0, 5);
    if (ids.length < 2) return ecoErr(res, 'need_items');
    const its = ids.map(i => db.items[i]); if (its.some(i => !i || i.owner !== u.id || i.list)) return ecoErr(res, 'no_item', 404);
    const n = its.length, chance = [0, 0, .4, .6, .75, .85][n];
    if (Math.random() < chance) {
      const src = its[Math.floor(Math.random() * n)];
      its.forEach(i => { delete db.items[i.id]; if (u.pbg && u.pbg.uid === i.id) u.pbg = null; });
      const out = mint(src.slug, u.id, n, 'Крафт'); tx(u, 'Крафт: ' + n + ' → ' + CAT.get(out.slug).n + ' #' + out.num, 0);
      save(); ecoPoke(u.id); return json(res, 200, { ok: 1, win: 1, chance, item: itemOut(out) });
    }
    const lost = its[Math.floor(Math.random() * n)]; delete db.items[lost.id]; if (u.pbg && u.pbg.uid === lost.id) u.pbg = null;
    tx(u, 'Крафт не удался: потерян ' + CAT.get(lost.slug).n + ' #' + lost.num, 0); save(); ecoPoke(u.id);
    json(res, 200, { ok: 1, win: 0, chance, lost: lost.id });
  },
  'POST /api/eco/convert': async (req, res, u, q, b) => {
    ensureEco(u); const t = num(b.ton, 0.01, 1e6); if (t === null) return ecoErr(res, 'bad_amount');
    if (u.ton < t) return ecoErr(res, 'no_ton', 402);
    const st = Math.floor(t * STARS_PER_TON); u.ton = rt(u.ton - t); u.stars += st; tx(u, 'Обмен TON → ★', st, -t); save(); json(res, 200, { ok: 1 });
  },
  'POST /api/eco/premium': async (req, res, u) => {
    ensureEco(u); if (u.ton < PREMIUM_TON) return ecoErr(res, 'no_ton', 402);
    u.ton = rt(u.ton - PREMIUM_TON); u.premUntil = Math.max(now(), u.premUntil || 0) + 30 * 864e5; tx(u, 'Taggram Premium · 30 дней', 0, -PREMIUM_TON);
    save(); const p = pub(u); for (const c of contacts.get(u.id) || []) emit(c, 'profile', p); json(res, 200, { ok: 1, until: u.premUntil });
  },
  'POST /api/eco/emoji': async (req, res, u, q, b) => {
    if (!isPrem(u)) return ecoErr(res, 'need_premium', 403);
    const e = [...String(b.emoji || '')].slice(0, 2).join('');
    if (e && !/\p{Extended_Pictographic}/u.test(e)) return ecoErr(res, 'bad_emoji');
    u.emo = e; save(); const p = pub(u); for (const c of contacts.get(u.id) || []) emit(c, 'profile', p); json(res, 200, { ok: 1 });
  },
  'POST /api/eco/profile-bg': async (req, res, u, q, b) => {
    if (!b.item) u.pbg = null;
    else { const it = db.items[b.item]; if (!it || it.owner !== u.id) return ecoErr(res, 'no_item', 404); if (it.list) return ecoErr(res, 'listed'); u.pbg = snap(it); }
    save(); const p = pub(u); for (const c of contacts.get(u.id) || []) emit(c, 'profile', p); json(res, 200, { ok: 1 });
  },
  'POST /api/eco/daily': async (req, res, u) => {
    ensureEco(u); if (now() - (u.dailyAt || 0) < 20 * 36e5) return ecoErr(res, 'too_early');
    u.dailyAt = now(); u.stars += 15; tx(u, 'Ежедневный бонус', 15); save(); json(res, 200, { ok: 1 });
  },
  'POST /api/eco/withdraw': async (req, res, u, q, b) => {
    ensureEco(u); const a = num(b.ton, 1, 1e6), addr = clip(b.address, 80).trim();
    if (a === null || !/^[A-Za-z0-9_\-]{40,70}$/.test(addr)) return ecoErr(res, 'bad_amount');
    if (u.ton < a) return ecoErr(res, 'no_ton', 402);
    u.ton = rt(u.ton - a); db.withdraws.push({ id: rid(5), user: u.user, uid: u.id, ton: a, address: addr, ts: now(), done: false }); tx(u, 'Заявка на вывод TON', 0, -a); save(); json(res, 200, { ok: 1 });
  },
  /* ---- админ ---- */
  'POST /api/admin/grant': async (req, res, u, q, b) => {
    if (!ADMINS.includes(u.user.toLowerCase())) return fail(res, 403, 'forbidden');
    const id = byName.get(clip(b.user, 40).replace(/^@/, '').toLowerCase()), t = id && db.users[id]; if (!t) return fail(res, 404, 'no_user');
    ensureEco(t); const s = Math.trunc(+b.stars || 0), n = rt(+b.ton || 0);
    t.stars = Math.max(0, t.stars + s); t.ton = Math.max(0, rt(t.ton + n)); tx(t, 'Начисление от администрации', s, n);
    if (b.gift && CAT.has(b.gift)) { const it = mint(b.gift, t.id, 1, 'Taggram'); tx(t, 'Подарок от администрации: ' + CAT.get(b.gift).n + ' #' + it.num, 0); }
    save(); ecoPoke(t.id); json(res, 200, { ok: 1, stars: t.stars, ton: t.ton });
  },
  'GET /api/admin/withdraws': async (req, res, u) => { if (!ADMINS.includes(u.user.toLowerCase())) return fail(res, 403, 'forbidden'); json(res, 200, { list: db.withdraws.filter(w => !w.done) }); },
  'POST /api/admin/withdraw-done': async (req, res, u, q, b) => { if (!ADMINS.includes(u.user.toLowerCase())) return fail(res, 403, 'forbidden'); const w = db.withdraws.find(x => x.id === b.id); if (w) w.done = true; save(); json(res, 200, { ok: 1 }); },
  'GET /api/admin/export': async (req, res, u) => {
    if (!ADMINS.includes(u.user.toLowerCase())) return fail(res, 403, 'forbidden');
    flush(); res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="db.json"' }); res.end(JSON.stringify(db));
  },
  'POST /api/admin/import': async (req, res, u, q, b) => {
    if (!ADMINS.includes(u.user.toLowerCase())) return fail(res, 403, 'forbidden');
    if (!b.db || typeof b.db !== 'object' || !b.db.users) return fail(res, 400, 'bad_db');
    fs.writeFileSync(DB_FILE + '.bak', JSON.stringify(db)); fs.writeFileSync(DB_FILE, JSON.stringify(b.db)); json(res, 200, { ok: 1 });
    setTimeout(() => process.exit(0), 300); // Render перезапустит сервис и подхватит базу
  }
});

/* приём TON: ищем входящие переводы на TON_ADDRESS с комментарием-кодом пользователя */
async function pollTon() {
  if (!TON_ADDRESS) return;
  try {
    const url = 'https://toncenter.com/api/v2/getTransactions?limit=40&archival=false&address=' + encodeURIComponent(TON_ADDRESS) + (TONCENTER_KEY ? '&api_key=' + TONCENTER_KEY : '');
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) }); const j = await r.json();
    if (!j.ok) return;
    for (const t of j.result || []) {
      const h = t.transaction_id && t.transaction_id.hash, m = t.in_msg; if (!h || !m || !m.source || db.tonSeen[h]) continue;
      const val = (+m.value || 0) / 1e9, code = String(m.message || '').trim();
      db.tonSeen[h] = now(); if (val <= 0) continue;
      const u = Object.values(db.users).find(x => x.depCode === code); if (!u) continue;
      u.ton = rt((u.ton || 0) + val); tx(u, 'Пополнение TON', 0, val); ecoPoke(u.id);
    }
    save();
  } catch (e) { console.error('ton poll', e.message); }
}
if (TON_ADDRESS) { setInterval(pollTon, 30e3).unref(); setTimeout(pollTon, 3e3); }

function events(req, res, u, q) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no', 'Access-Control-Allow-Origin': ORIGIN });
  res.write('retry: 2500\n\n');
  if (q.get('hide') === '1') hidden.add(u.id); else hidden.delete(u.id);
  const set = conns.get(u.id) || conns.set(u.id, new Set()).get(u.id);
  set.add(res);
  u.seen = now();
  presence(u.id);
  emit(u.id, 'hello', { id: u.id });
  const hb = setInterval(() => { try { res.write(': hb\n\n'); } catch (e) {} }, 20e3);
  req.on('close', () => {
    clearInterval(hb); set.delete(res);
    if (!set.size) { conns.delete(u.id); u.seen = now(); save(); presence(u.id); }
  });
}

const server = http.createServer(async (req, res) => {
  let urlObj; try { urlObj = new URL(req.url, 'http://x'); } catch (e) { res.writeHead(400); return res.end(); }
  const p = urlObj.pathname;
  if (!p.startsWith('/api/')) return serveStatic(req, res, decodeURIComponent(p));
  cors(res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const key = req.method + ' ' + p;
  try {
    if (key === 'GET /api/events') {
      const u = auth(req, urlObj); if (!u) return fail(res, 401, 'auth');
      return events(req, res, u, urlObj.searchParams);
    }
    const h = routes[key];
    if (!h) return fail(res, 404, 'not_found');
    const u = PUBLIC_ROUTES.has(key) ? null : auth(req, urlObj);
    if (!PUBLIC_ROUTES.has(key) && !u) return fail(res, 401, 'auth');
    const b = req.method === 'POST' ? await body(req, key === 'POST /api/admin/import' ? 60e6 : undefined) : {};
    await h(req, res, u, urlObj.searchParams, b);
  } catch (e) {
    if (e && e.code && e.msg) return fail(res, e.code, e.msg);
    console.error('api error', key, e);
    if (!res.headersSent) fail(res, 500, 'server');
  }
});
server.keepAliveTimeout = 65e3;
server.listen(PORT, () => console.log('Taggram server v6: http://localhost:' + PORT + '  data: ' + DATA_DIR));
