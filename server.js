'use strict';
/**
 * Taggram server — без зависимостей, только Node.js >= 18.
 * Регистрация/вход, поиск людей, личные сообщения и подарки в реальном времени (SSE),
 * прочтение, «печатает…», онлайн-статус, редактирование/удаление/реакции, профиль,
 * + экономика: звёзды/TON, коллекционные подарки, маркет, крафт, Premium (всё в db.json).
 */
process.env.BOT_TOKEN = process.env.BOT_TOKEN || '9115409920:AAE_wYhg-r3Qjxi3DQRXQZUd2flEJXibvOg'; // токен вшит по просьбе владельца; переменная BOT_TOKEN в Render имеет приоритет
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
try { // свежий деплой без базы -> забираем последний бэкап из Telegram (BOT_TOKEN + BACKUP_CHAT_ID)
  const f = path.join(DATA_DIR, 'db.json'); let empty = !fs.existsSync(f); if (!empty) { try { empty = !Object.keys(JSON.parse(fs.readFileSync(f, 'utf8')).users || {}).length; } catch (e) { empty = true; } }
  if (empty && process.env.BOT_TOKEN && process.env.BACKUP_CHAT_ID && fs.existsSync(path.join(__dirname, 'restore.js'))) require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'restore.js')], { stdio: 'inherit', timeout: 90000, env: process.env });
} catch (e) { console.error('restore:', e.message); }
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
function pub(u) { return u ? { id: u.id, name: u.name, user: u.user, bio: u.bio || '', photo: u.photo || '', on: isOn(u.id), seen: u.seen || 0, prem: (u.premUntil || 0) > now() ? 1 : 0, emo: (u.premUntil || 0) > now() ? (u.emo || '') : '', pbg: u.pbg || null, mus: u.mfeat && db.music && db.music[u.mfeat] ? { id: u.mfeat, title: db.music[u.mfeat].title } : null } : null; }
function presence(id) {
  const u = db.users[id]; if (!u) return;
  const p = { id, on: isOn(id), seen: u.seen || 0 };
  for (const c of contacts.get(id) || []) emit(c, 'presence', p);
}
function pubMsg(m) {
  const o = { id: m.id, from: m.from, to: m.to, ts: m.ts, rd: !!m.rd };
  for (const k of ['t', 'g', 'gn', 'rep', 'fwd', 'ph', 'vo', 'va', 'w', 'ed']) if (m[k] !== undefined) o[k] = m[k];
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
        let eco = ''; if (!html.includes('__eco')) try { eco = fs.readFileSync(path.join(PUBLIC, 'eco.js'), 'utf8'); } catch (x) { console.error('eco.js не найден'); }
        if (eco) {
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
const isAdmin = u => !!u && (ADMINS.includes(u.user.toLowerCase()) || (db.admins || []).includes(u.user.toLowerCase()) || !!(u.tg && db.tg && db.tg[u.tg] && BOT_ADMINS.includes(String(db.tg[u.tg].tgUser || '').toLowerCase())));
const isRoot = u => !!u && (ADMINS.includes(u.user.toLowerCase()) || !!(u.tg && db.tg && db.tg[u.tg] && BOT_ADMINS.includes(String(db.tg[u.tg].tgUser || '').toLowerCase())));
function meOf(u) { return Object.assign(pub(u), { on: true, admin: isAdmin(u), created: u.created }); }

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
    if (typeof b.va === 'string' && /^[A-Za-z0-9_-]{6,20}$/.test(b.va) && db.voice && db.voice[b.va]) m.va = b.va;
    if (Array.isArray(b.w) && b.w.length <= 48) m.w = b.w.map(x => Math.max(8, Math.min(100, Math.round(+x) || 20)));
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
  'GET /api/health': async (req, res) => json(res, 200, { ok: 1, users: Object.keys(db.users).length, online: conns.size, t: now(), bot: typeof botState !== 'undefined' ? botState : null, backup: !!process.env.BACKUP_CHAT_ID }),
  'GET /api/events': null // обрабатывается отдельно
};
const PUBLIC_ROUTES = new Set(['POST /api/register', 'POST /api/login', 'GET /api/health']);

/* ================= ЭКОНОМИКА: звёзды, TON, коллекционные подарки, маркет, крафт, премиум ================= */
const START_STARS = +process.env.START_STARS || 0;        // у всех новых аккаунтов 0 ★ и 0 грамм
const STARS_PER_TON = +process.env.STARS_PER_GRAM || 2500;   // курс обмена: 1 грамм = 2500 ★ (25 звёзд Telegram)
const GRAM_PER_TON = +process.env.GRAM_PER_TON || 10;       // автопополнение TON -> грамм
const PREMIUM_TON = +process.env.PREMIUM_GRAM || 20;        // цена Premium (30 дней) в граммах
const FEE = Math.min(0.3, Math.max(0, +(process.env.MARKET_FEE || 0.05))); // комиссия маркета
const TON_ADDRESS = process.env.TON_ADDRESS || 'UQAx0T-_BVASaSO38D9p067eFHm4Qlo_Mg2d7s3eDdabVgPU'; // кошелёк приёма TON и USDT (можно переопределить в Render)
const STARS_PER_USDT = +process.env.STARS_PER_USDT || 5000;   // курс: 1 USDT = 5000 ★
const USDT_MASTER = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs', USDT_RAW = 'b113a994b5024a16719f69139328eb759596c38a25f59028b146fecdc3621dfe';         // ваш TON-кошелёк для приёма пополнений
const TONCENTER_KEY = process.env.TONCENTER_KEY || '';
let CATALOG = [];
try { CATALOG = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog.json'), 'utf8')); } catch (e) { console.error('catalog.json не найден — подарков не будет', e.message); }
const PRICE_MULT = +process.env.GIFT_PRICE_MULT || 1;
const TG_STAR = +process.env.STARS_PER_TG || 100, MIN_LIST_STARS = +process.env.MIN_LIST_STARS || 5000, MIN_LIST_GRAM = +process.env.MIN_LIST_GRAM || 2, UPGRADE_STARS = +process.env.UPGRADE_STARS || 5000, SELL_REG = Math.min(1, +process.env.SELL_REG || 0.8);
CATALOG.forEach(g => { g.p = g.reg ? g.tg * TG_STAR : Math.round(g.p * PRICE_MULT); }); // обычные подарки стоят как в Telegram (×100), коллекционные в магазине не продаются
const CAT = new Map(CATALOG.map(g => [g.id, g]));
for (const k of ['items', 'counters', 'tonSeen']) if (!db[k]) db[k] = {};
if (!db.withdraws) db.withdraws = [];

// [название, поворот оттенка, вес (чем больше — тем чаще)]
const MODELS = [['Classic',0,'float',260],['Candy Bubble',40,'bounce',120],['Frost',190,'pulse',120],['Golden Hour',25,'glow',100],['Crimson',340,'wobble',100],['Emerald',110,'float',90],['Violet Haze',270,'pulse',90],['Ocean',200,'sway',80],['Sunset',15,'glow',80],['Mint',150,'bounce',70],['Rose Quartz',320,'pulse',70],['Amber',35,'glow',60],['Aurora',160,'rainbow',50],['Lava',5,'shake',45],['Cyber',230,'glitch',40],['Toxic',85,'pulse',35],['Royal',255,'flip',30],['Pearl',300,'glow',25],['Cosmic',280,'rainbow',18],['Prism',60,'rainbow',12],['Phantom',210,'ghost',8],['Genesis',130,'flipglow',4]];
const BGS = [['Sky Blue','#6fb4e8','#3f78b5',120],['Lavender','#b78be0','#7a4fb0',110],['Mint Cream','#7fd6b4','#3d9c82',100],['Peach','#f2a98b','#c46a4f',100],['Graphite','#7b8794','#3e4650',100],['Cherry','#e0607a','#9b2a47',80],['Pine','#4f9a6b','#1f5a3d',80],['Midnight','#4a5bb0','#1d2766',70],['Sunflower','#f1cf5b','#c4922a',60],['Coral','#f08a7a','#c04a4a',60],['Ice','#bfe6f5','#6fa9c9',50],['Violet Night','#7a55d6','#3a2a82',40],['Neon Pink','#ff6fcb','#b02f94',25],['Aurora','#5de0c0','#3a6fd0',18],['Black Hole','#3a3340','#0c0a10',8],['Gold Rush','#ffd76a','#b8741a',4]];
const PATS = [['Snowflake','❄',120],['Star','✦',110],['Heart','♥',100],['Horn','📯',90],['Leaf','🍃',90],['Bolt','⚡',80],['Moon','🌙',80],['Flower','✿',70],['Diamond','◆',60],['Paw','🐾',60],['Note','♪',50],['Cloud','☁',50],['Fire','🔥',40],['Clover','☘',30],['Skull','💀',20],['Crown','♛',8]];
const sumW = a => a.reduce((s, x) => s + x[x.length - 1], 0);
function pick(arr) { let r = Math.random() * sumW(arr); for (const x of arr) { r -= x[x.length - 1]; if (r <= 0) return x; } return arr[0]; }
function roll(arr, luck) { let best = pick(arr); for (let i = 1; i < (luck || 1); i++) { const c = pick(arr); if (c[c.length - 1] < best[best.length - 1]) best = c; } return best; }
const pct = (arr, x) => Math.round(x[x.length - 1] / sumW(arr) * 1000) / 10;
const h2rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
function shiftHex(hex, dh, ds, dl) { // сдвиг оттенка/насыщенности/яркости -> уникальный цвет
  const [r, g, b] = h2rgb(hex), mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  h = (h + dh + 360) % 360; s = Math.min(1, Math.max(0, s + ds)); l = Math.min(.9, Math.max(.1, l + dl));
  const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return '#' + [f(0), f(8), f(4)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function mint(slug, owner, luck, from) {
  const g = CAT.get(slug); if (!g) return null;
  const m = roll(MODELS, luck), b = roll(BGS, luck), p = roll(PATS, luck);
  const num = db.counters[slug] = (db.counters[slug] || 0) + 1, sn = db.counters.__all = (db.counters.__all || 0) + 1;
  const dh = Math.round(Math.random() * 40 - 20), ds = Math.random() * .12 - .06, dl = Math.random() * .1 - .05;
  const it = { id: rid(7), slug, num, sn, model: m[0], bg: b[0], bc: [shiftHex(b[1], dh, ds, dl), shiftHex(b[2], dh, ds, dl)], pat: p[0], owner, from: from || '', ts: now(), list: null };
  db.items[it.id] = it; return it;
}
function mintReg(slug, owner, from) {
  const sn = db.counters.__all = (db.counters.__all || 0) + 1;
  const it = { id: rid(7), slug, num: 0, sn, reg: 1, owner, from: from || '', ts: now(), list: null };
  db.items[it.id] = it; return it;
}
const MOD = new Map(MODELS.map(x => [x[0], x])), BG = new Map(BGS.map(x => [x[0], x])), PT = new Map(PATS.map(x => [x[0], x]));
function snap(it) {
  if (it.reg) return { uid: it.id, g: it.slug, reg: 1, sn: it.sn || 0 };
  const m = MOD.get(it.model) || MODELS[0], b = BG.get(it.bg) || BGS[0], p = PT.get(it.pat) || PATS[0];
  return { uid: it.id, g: it.slug, num: it.num, sn: it.sn || 0, md: { n: m[0], hr: m[1], fx: m[2], r: pct(MODELS, m) }, bd: { n: b[0], c1: it.bc ? it.bc[0] : b[1], c2: it.bc ? it.bc[1] : b[2], r: pct(BGS, b) }, sy: { n: p[0], e: p[1], r: pct(PATS, p) } };
}
const itemOut = it => Object.assign(snap(it), { ts: it.ts, from: it.from || '', list: it.list || null, owner: it.owner }, it.reg && CAT.get(it.slug) ? { p: CAT.get(it.slug).p } : {});
const rt = x => Math.round(x * 1000) / 1000;
function craftChance(its) { // как в клиенте: за каждый подарок 10–30% (чем реже, тем больше), +10% если одна коллекция, максимум 95%
  const per = i => { const s = snap(i), r = [s.md.r, s.bd.r, s.sy.r], avg = r.reduce((a, x) => a + x, 0) / 3; return Math.round(Math.max(10, Math.min(30, 30 - avg * 5))); };
  return Math.min(95, its.reduce((a, i) => a + per(i), 0) + (its.length > 1 && its.every(i => i.slug === its[0].slug) ? 10 : 0));
}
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
    admin: isAdmin(u), stars: u.stars, ton: rt(u.ton), prem: isPrem(u) ? u.premUntil : 0, emo: u.emo || '', pbg: u.pbg || null,
    items: myItems(u.id).sort((a, b) => b.ts - a.ts).map(itemOut), tx: u.tx.slice(0, 40),
    dailyAt: u.dailyAt || 0, deposit: { address: TON_ADDRESS, comment: u.depCode, usdtMaster: USDT_MASTER, starsPerUsdt: STARS_PER_USDT },
    cards: u.cards || {}, cfg: { upgradeStars: UPGRADE_STARS, sellReg: SELL_REG, minStars: MIN_LIST_STARS, minGram: MIN_LIST_GRAM, gramPerTon: GRAM_PER_TON, starsPerTon: STARS_PER_TON, premiumTon: PREMIUM_TON, premiumStars: Math.round(PREMIUM_TON * STARS_PER_TON), fee: FEE, starsPerUsdt: STARS_PER_USDT },
    models: MODELS.map(x => [x[0], x[1], pct(MODELS, x), x[2]]), bgs: BGS.map(x => [x[0], x[1], x[2], pct(BGS, x)]), pats: PATS.map(x => [x[0], x[1], pct(PATS, x)])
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
    if (!g.reg) return ecoErr(res, 'collectible_only');
    if (u.stars < g.p) return ecoErr(res, 'no_stars', 402);
    u.stars -= g.p; ensureEco(to);
    const it = mintReg(g.id, to.id, u.name); tx(u, 'Подарок: ' + g.n + ' → @' + to.user, -g.p); tx(to, 'Получен подарок ' + g.n, 0);
    const pm = giftMessage(u, to, it, b.text); save(); ecoPoke(u.id); ecoPoke(to.id);
    json(res, 200, { ok: 1, msg: pm, stars: u.stars });
  },
  'POST /api/eco/upgrade': async (req, res, u, q, b) => { // как в Telegram: обычный подарок -> уникальный NFT (случайные модель, фон, узор, номер)
    if (!limit('up:' + u.id, 12, 10e3)) return fail(res, 429, 'too_many');
    ensureEco(u); const it = db.items[b.item]; if (!it || it.owner !== u.id || !it.reg) return ecoErr(res, 'no_item', 404);
    const g = CAT.get(it.slug); if (!g) return ecoErr(res, 'no_item', 404);
    if ((db.counters[it.slug] || 0) >= (g.lim || 1e9)) return ecoErr(res, 'sold_out');
    if (u.stars < UPGRADE_STARS) return ecoErr(res, 'no_stars', 402);
    u.stars -= UPGRADE_STARS;
    const m = roll(MODELS, 1), bg = roll(BGS, 1), p = roll(PATS, 1), dh = Math.round(Math.random() * 40 - 20), ds = Math.random() * .12 - .06, dl = Math.random() * .1 - .05;
    it.num = db.counters[it.slug] = (db.counters[it.slug] || 0) + 1; delete it.reg; it.model = m[0]; it.bg = bg[0]; it.bc = [shiftHex(bg[1], dh, ds, dl), shiftHex(bg[2], dh, ds, dl)]; it.pat = p[0]; it.list = null; it.upgraded = 1;
    tx(u, 'Улучшение до NFT: ' + g.n + ' #' + it.num, -UPGRADE_STARS, 0); save(); ecoPoke(u.id); json(res, 200, { ok: 1, item: itemOut(it) });
  },
  'POST /api/eco/sell-reg': async (req, res, u, q, b) => { // обычный подарок -> звёзды (80% цены)
    ensureEco(u); const it = db.items[b.item]; if (!it || it.owner !== u.id || !it.reg) return ecoErr(res, 'no_item', 404);
    const g = CAT.get(it.slug), st = Math.floor((g ? g.p : 0) * SELL_REG);
    delete db.items[it.id]; u.pins = (u.pins || []).filter(x => x !== it.id); u.stars += st; tx(u, 'Продан подарок: ' + (g ? g.n : ''), st, 0); save(); ecoPoke(u.id); json(res, 200, { ok: 1, stars: st });
  },
  'POST /api/eco/send': async (req, res, u, q, b) => {
    const it = db.items[b.item], to = db.users[b.to];
    if (!it || it.owner !== u.id) return ecoErr(res, 'no_item', 404); if (!to || to.id === u.id) return ecoErr(res, 'no_user', 404);
    if (it.list) return ecoErr(res, 'listed'); const g = CAT.get(it.slug);
    it.owner = to.id; it.from = u.name; if (u.pbg && u.pbg.uid === it.id) u.pbg = null;
    const lb = g.n + (it.num ? ' #' + it.num : ''); tx(u, 'Передан подарок ' + lb + ' → @' + to.user, 0); tx(to, 'Получен подарок ' + lb, 0);
    const pm = giftMessage(u, to, it, b.text); save(); ecoPoke(u.id); ecoPoke(to.id); json(res, 200, { ok: 1, msg: pm });
  },
  'POST /api/eco/list': async (req, res, u, q, b) => {
    const it = db.items[b.item]; if (!it || it.owner !== u.id) return ecoErr(res, 'no_item', 404);
    if (it.reg) return ecoErr(res, 'reg_no_market');
    const cur = b.cur === 'ton' ? 'ton' : 'stars';
    const price = cur === 'ton' ? num(b.price, MIN_LIST_GRAM, 1e6) : num(b.price, MIN_LIST_STARS, 1e8);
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
  'POST /api/eco/craft': async (req, res, u, q, b) => { // крафт как в Telegram: 2–4 коллекционных подарка, шанс по редкости, при неудаче всё сгорает
    const ids = [...new Set(Array.isArray(b.items) ? b.items : [])].slice(0, 4);
    if (ids.length < 2) return ecoErr(res, 'need_items');
    const its = ids.map(i => db.items[i]); if (its.some(i => !i || i.owner !== u.id || i.list || i.reg)) return ecoErr(res, 'no_item', 404);
    const chance = craftChance(its), n = its.length;
    its.forEach(i => { delete db.items[i.id]; if (u.pbg && u.pbg.uid === i.id) u.pbg = null; });
    u.pins = (u.pins || []).filter(x => db.items[x]);
    if (Math.random() * 100 < chance) {
      const src = its[Math.floor(Math.random() * n)], out = mint(src.slug, u.id, n, 'Крафт'), pk = () => its[Math.floor(Math.random() * n)];
      if (Math.random() < .6) out.model = pk().model; if (Math.random() < .6) { const o = pk(); out.bg = o.bg; out.bc = o.bc ? o.bc.map(x => shiftHex(x, Math.round(Math.random() * 16 - 8), 0, 0)) : out.bc; } if (Math.random() < .6) out.pat = pk().pat;
      out.crafted = 1; tx(u, 'Крафт ' + n + ' → ' + CAT.get(out.slug).n + ' #' + out.num, 0);
      save(); ecoPoke(u.id); return json(res, 200, { ok: 1, win: 1, chance, item: itemOut(out) });
    }
    tx(u, 'Крафт не удался: сгорело ' + n + ' подарк.', 0); save(); ecoPoke(u.id);
    json(res, 200, { ok: 1, win: 0, chance, lost: ids });
  },
  'POST /api/eco/transfer': async (req, res, u, q, b) => {
    if (!limit('tr:' + u.id, 20, 60e3)) return fail(res, 429, 'too_many');
    ensureEco(u); const id = byName.get(clip(b.to, 40).replace(/^@/, '').toLowerCase()), t = id && db.users[id];
    if (!t || t.id === u.id) return ecoErr(res, 'no_user', 404); ensureEco(t);
    if (b.cur === 'ton') { const a = num(b.amount, 0.01, 1e6); if (a === null) return ecoErr(res, 'bad_amount'); if (u.ton < a) return ecoErr(res, 'no_ton', 402); u.ton = rt(u.ton - a); t.ton = rt(t.ton + a); tx(u, 'Перевод @' + t.user, 0, -a); tx(t, 'Перевод от @' + u.user, 0, a); }
    else { const a = num(b.amount, 1, 1e9); if (a === null) return ecoErr(res, 'bad_amount'); const st = Math.floor(a); if (u.stars < st) return ecoErr(res, 'no_stars', 402); u.stars -= st; t.stars += st; tx(u, 'Перевод @' + t.user, -st, 0); tx(t, 'Перевод от @' + u.user, st, 0); }
    save(); ecoPoke(u.id); ecoPoke(t.id); json(res, 200, { ok: 1 });
  },
  'POST /api/eco/buygram': async (req, res, u, q, b) => {
    ensureEco(u); const g = num(b.gram, 0.01, 1e5); if (g === null) return ecoErr(res, 'bad_amount');
    const cost = Math.ceil(g * STARS_PER_TON); if (u.stars < cost) return ecoErr(res, 'no_stars', 402);
    u.stars -= cost; u.ton = rt(u.ton + g); tx(u, 'Покупка грамм за звёзды', -cost, g); save(); json(res, 200, { ok: 1, cost });
  },
  'POST /api/eco/card': async (req, res, u, q, b) => {
    if (!['stars', 'ton'].includes(b.cur) || !['ceramic', 'graphite', 'metal', 'ocean', 'gold'].includes(b.design)) return ecoErr(res, 'bad_amount');
    u.cards = Object.assign({}, u.cards, { [b.cur]: b.design }); save(); json(res, 200, { ok: 1 });
  },
  'POST /api/eco/convert': async (req, res, u, q, b) => {
    ensureEco(u); const t = num(b.ton, 0.01, 1e6); if (t === null) return ecoErr(res, 'bad_amount');
    if (u.ton < t) return ecoErr(res, 'no_ton', 402);
    const st = Math.floor(t * STARS_PER_TON); u.ton = rt(u.ton - t); u.stars += st; tx(u, 'Обмен TON → ★', st, -t); save(); json(res, 200, { ok: 1 });
  },
  'POST /api/eco/premium': async (req, res, u, q, b) => {
    ensureEco(u);
    if (b.pay === 'stars') { const c = Math.round(PREMIUM_TON * STARS_PER_TON); if (u.stars < c) return ecoErr(res, 'no_stars', 402); u.stars -= c; tx(u, 'Taggram Premium · 30 дней', -c, 0); }
    else { if (u.ton < PREMIUM_TON) return ecoErr(res, 'no_ton', 402); u.ton = rt(u.ton - PREMIUM_TON); tx(u, 'Taggram Premium · 30 дней', 0, -PREMIUM_TON); }
    u.premUntil = Math.max(now(), u.premUntil || 0) + 30 * 864e5;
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
    else { const it = db.items[b.item]; if (!it || it.owner !== u.id || it.reg) return ecoErr(res, 'no_item', 404); if (it.list) return ecoErr(res, 'listed'); u.pbg = snap(it); }
    save(); const p = pub(u); for (const c of contacts.get(u.id) || []) emit(c, 'profile', p); json(res, 200, { ok: 1 });
  },
  'POST /api/eco/daily': async (req, res, u) => {
    return ecoErr(res, 'too_early'); // бесплатные бонусы отключены: у всех старт с 0 ★ и 0 грамм
  },
  'POST /api/eco/withdraw': async (req, res, u, q, b) => {
    ensureEco(u); const a = num(b.ton, 1, 1e6), addr = clip(b.address, 80).trim();
    if (a === null || !/^[A-Za-z0-9_\-]{40,70}$/.test(addr)) return ecoErr(res, 'bad_amount');
    if (u.ton < a) return ecoErr(res, 'no_ton', 402);
    u.ton = rt(u.ton - a); db.withdraws.push({ id: rid(5), user: u.user, uid: u.id, ton: a, address: addr, ts: now(), done: false }); tx(u, 'Заявка на вывод TON', 0, -a); save(); json(res, 200, { ok: 1 });
  },
  /* ---- админ ---- */
  'POST /api/admin/grant': async (req, res, u, q, b) => {
    if (!isAdmin(u)) return fail(res, 403, 'forbidden');
    const id = byName.get(clip(b.user, 40).replace(/^@/, '').toLowerCase()), t = id && db.users[id]; if (!t) return fail(res, 404, 'no_user');
    ensureEco(t); const s = Math.trunc(+b.stars || 0), n = rt(+b.ton || 0);
    t.stars = Math.max(0, t.stars + s); t.ton = Math.max(0, rt(t.ton + n)); tx(t, 'Начисление от администрации', s, n);
    if (b.gift && CAT.has(b.gift)) for (let k = 0; k < Math.max(1, Math.min(20, Math.trunc(+b.count) || 1)); k++) { const g = CAT.get(b.gift), it = g.reg ? mintReg(g.id, t.id, 'Taggram') : mint(g.id, t.id, 1, 'Taggram'); tx(t, 'Подарок от администрации: ' + g.n + (it.num ? ' #' + it.num : ''), 0); }
    save(); ecoPoke(t.id); json(res, 200, { ok: 1, stars: t.stars, ton: t.ton });
  },
  'GET /api/admin/withdraws': async (req, res, u) => { if (!isAdmin(u)) return fail(res, 403, 'forbidden'); json(res, 200, { list: db.withdraws.filter(w => !w.done) }); },
  'POST /api/admin/withdraw-done': async (req, res, u, q, b) => { if (!isAdmin(u)) return fail(res, 403, 'forbidden'); const w = db.withdraws.find(x => x.id === b.id); if (w) w.done = true; save(); json(res, 200, { ok: 1 }); },
  'GET /api/admin/export': async (req, res, u) => {
    if (!isAdmin(u)) return fail(res, 403, 'forbidden');
    flush(); res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="db.json"' }); res.end(JSON.stringify(db));
  },
  'POST /api/admin/import': async (req, res, u, q, b) => {
    if (!isAdmin(u)) return fail(res, 403, 'forbidden');
    if (!b.db || typeof b.db !== 'object' || !b.db.users) return fail(res, 400, 'bad_db');
    fs.writeFileSync(DB_FILE + '.bak', JSON.stringify(db)); fs.writeFileSync(DB_FILE, JSON.stringify(b.db)); json(res, 200, { ok: 1 });
    setTimeout(() => process.exit(0), 300); // Render перезапустит сервис и подхватит базу
  }
});

/* автоприём TON и USDT (jetton) на TON_ADDRESS: ищем код пользователя в комментарии перевода */
const byCode = code => Object.values(db.users).find(x => x.depCode && x.depCode === code);
const findCode = txt => { const m = String(txt || '').match(/tg[A-Za-z0-9]{5,12}/g) || []; for (const c of m) { const u = byCode(c); if (u) return u; } return null; };
const tcKey = () => (TONCENTER_KEY ? '&api_key=' + TONCENTER_KEY : '');
const getJ = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: TONCENTER_KEY ? { 'X-API-Key': TONCENTER_KEY } : {} }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
async function pollTon() {
  if (!TON_ADDRESS) return;
  try { // входящие TON
    const j = await getJ('https://toncenter.com/api/v2/getTransactions?limit=40&archival=false&address=' + encodeURIComponent(TON_ADDRESS) + tcKey());
    for (const t of (j.ok && j.result) || []) {
      const h = t.transaction_id && t.transaction_id.hash, m = t.in_msg; if (!h || !m || !m.source || db.tonSeen[h]) continue;
      const val = (+m.value || 0) / 1e9; db.tonSeen[h] = now(); if (val <= 0) continue;
      const u = findCode(m.message); if (!u) continue;
      ensureEco(u); const gm = rt(val * GRAM_PER_TON); u.ton = rt(u.ton + gm); tx(u, 'Пополнение TON → ' + gm + ' грамм', 0, gm); ecoPoke(u.id);
    }
    save();
  } catch (e) { console.error('ton poll', e.message); }
  await new Promise(r => setTimeout(r, 1500));
  try { // входящие USDT (jetton)
    const j = await getJ('https://toncenter.com/api/v3/jetton/transfers?owner_address=' + encodeURIComponent(TON_ADDRESS) + '&direction=in&limit=40&sort=desc' + tcKey());
    for (const t of j.jetton_transfers || []) {
      const h = t.transaction_hash; if (!h || db.tonSeen[h]) continue;
      const jm = String(t.jetton_master || ''); if (jm !== USDT_MASTER && !jm.toLowerCase().includes(USDT_RAW)) continue;
      db.tonSeen[h] = now(); const usdt = (+t.amount || 0) / 1e6; if (usdt <= 0) continue;
      let txt = ''; try { txt = Buffer.from(String(t.forward_payload || ''), 'base64').toString('latin1'); } catch (e) {}
      const u = findCode(txt) || findCode(JSON.stringify(t.decoded_forward_payload || t.comment || '')); if (!u) continue;
      const st = Math.floor(usdt * STARS_PER_USDT); ensureEco(u); u.stars += st; tx(u, 'Пополнение USDT: ' + usdt + ' → ' + st + ' ★', st, 0); ecoPoke(u.id);
    }
    save();
  } catch (e) { console.error('usdt poll', e.message); }
  const ks = Object.keys(db.tonSeen); if (ks.length > 4000) for (const k of ks.slice(0, ks.length - 2000)) delete db.tonSeen[k];
}
if (TON_ADDRESS) { setInterval(pollTon, 25e3).unref(); setTimeout(pollTon, 3e3); }

/* ================= TELEGRAM-БОТ: вход по номеру и коду, оплата звёздами Telegram, бэкап базы ================= */
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const BOT_USER = (process.env.BOT_USERNAME || 'Tagkod_bot').replace(/^@/, '');
const SUPPORT = (process.env.SUPPORT_USER || 'Twilikst').replace(/^@/, '');
const BOT_ADMINS = (process.env.BOT_ADMINS || SUPPORT).toLowerCase().split(',').map(s => s.trim().replace(/^@/, '')).filter(Boolean);
const BACKUP_CHAT_ID = process.env.BACKUP_CHAT_ID || '';
const STARS_PER_TG = +process.env.STARS_PER_TG || 100;      // 1 звезда Telegram = 100 звёзд Taggram
const GRAM_TG_PRICE = +process.env.GRAM_TG_PRICE || 25;     // 1 грамм = 25 звёзд Telegram
const STAR_PACKS = [10, 50, 100, 500], GRAM_PACKS = [1, 5, 20, 100];
if (!db.tg) db.tg = {}; if (!db.bot) db.bot = {}; if (!db.pay) db.pay = {};
const tgApi = async (m, b) => { try { const r = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/' + m, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}), signal: AbortSignal.timeout(35000) }); return await r.json(); } catch (e) { return { ok: false, description: e.message }; } };
const PHOTO_FILE = ['bot.jpg', 'public/bot.jpg'].map(f => path.join(__dirname, f)).find(f => fs.existsSync(f));
const html = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
/* КАЖДОЕ сообщение бота уходит с фотографией (file_id кэшируется) */
async function card(chat, text, markup) {
  const cap = String(text).slice(0, 1020), base = { chat_id: chat, caption: cap, parse_mode: 'HTML' }; if (markup) base.reply_markup = markup;
  if (db.bot.photoId) { const r = await tgApi('sendPhoto', Object.assign({ photo: db.bot.photoId }, base)); if (r.ok) return r; if (!/file|wrong|identifier/i.test(r.description || '')) return r; db.bot.photoId = ''; }
  if (PHOTO_FILE) {
    try {
      const fd = new FormData(); for (const k in base) fd.append(k, typeof base[k] === 'object' ? JSON.stringify(base[k]) : String(base[k]));
      fd.append('photo', new Blob([fs.readFileSync(PHOTO_FILE)], { type: 'image/jpeg' }), 'taggram.jpg');
      const r = await (await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendPhoto', { method: 'POST', body: fd, signal: AbortSignal.timeout(30000) })).json();
      if (r.ok) { db.bot.photoId = r.result.photo[r.result.photo.length - 1].file_id; save(); return r; }
    } catch (e) { console.error('bot photo', e.message); }
  }
  return tgApi('sendMessage', { chat_id: chat, text: cap, parse_mode: 'HTML', reply_markup: markup });
}
const normPhone = p => String(p || '').replace(/\D/g, '').replace(/^8(\d{10})$/, '7$1');
const mainKb = { keyboard: [[{ text: '📱 Поделиться номером', request_contact: true }, { text: '🔑 Мой код' }], [{ text: '⭐ Купить звёзды' }, { text: '💎 Купить грамм' }], [{ text: '👤 Баланс' }, { text: '💬 Поддержка' }]], resize_keyboard: true };
const supportKb = { inline_keyboard: [[{ text: '💬 Написать @' + SUPPORT, url: 'https://t.me/' + SUPPORT }]] };
function newCode(t) { t.code = String(Math.floor(10000 + Math.random() * 90000)); t.codeAt = now(); t.tries = 0; save(); return t.code; }
const acct = t => t && t.uid && db.users[t.uid];
async function sendCode(chat, t) {
  const code = newCode(t);
  await card(chat, '🎄 <b>Вход в Taggram</b>\n\n📱 Ваш номер: <b>+' + t.phone + '</b>\n🔑 Ваш код: <code>' + code + '</code>\n\nВведите номер и код на сайте. Код действует 10 минут.\nНикому не сообщайте код!', mainKb);
}
function buyMenu(kind) {
  const rows = kind === 's' ? STAR_PACKS.map(n => [{ text: '⭐ ' + n + ' → ' + (n * STARS_PER_TG).toLocaleString('ru-RU') + ' ★ Taggram', callback_data: 's:' + n }])
    : GRAM_PACKS.map(n => [{ text: '💎 ' + n + ' грамм — ' + n * GRAM_TG_PRICE + ' ⭐ Telegram', callback_data: 'g:' + n }]);
  rows.push([{ text: '💬 Оплата рублями — @' + SUPPORT, url: 'https://t.me/' + SUPPORT }]); return { inline_keyboard: rows };
}
async function onBotMsg(m) {
  const chat = m.chat.id, from = m.from; if (m.chat.type !== 'private') return;
  const t = db.tg[from.id] || (db.tg[from.id] = { id: from.id, tgUser: from.username || '', phone: '', uid: '' }); t.tgUser = from.username || t.tgUser;
  if (m.successful_payment) return onPaid(chat, t, m.successful_payment);
  if (m.contact) {
    if (m.contact.user_id !== from.id) return card(chat, '⚠️ Отправьте <b>свой</b> номер кнопкой «📱 Поделиться номером».', mainKb);
    t.phone = normPhone(m.contact.phone_number); return sendCode(chat, t);
  }
  const x = String(m.text || '').trim(), cmd = x.split(/[\s@]/)[0].toLowerCase();
  if (cmd === '/start') {
    if (/buy/.test(x)) return card(chat, '⭐ <b>Пополнение</b>\n1 звезда Telegram = ' + STARS_PER_TG + ' ★ Taggram.\nВыберите пакет:', buyMenu('s'));
    if (!BACKUP_CHAT_ID && BOT_ADMINS.includes((from.username || '').toLowerCase())) await card(chat, '🛠 <b>Для админа:</b> чтобы база переживала деплой, добавьте в Render переменную <code>BACKUP_CHAT_ID</code> = <code>' + chat + '</code> (или впишите в server.js).', null);
    return card(chat, '🎅 <b>Добро пожаловать в Taggram!</b>\n\nЗдесь вы получаете <b>номер и код</b> для входа и регистрации на сайте, а также пополняете баланс звёздами Telegram.\n\n1️⃣ Нажмите «📱 Поделиться номером»\n2️⃣ Получите код\n3️⃣ Введите его на сайте\n\n❄️ Вопросы и оплата рублями — @' + SUPPORT, mainKb);
  }
  if (x === '🔑 Мой код' || cmd === '/code' || cmd === '/login') return t.phone ? sendCode(chat, t) : card(chat, 'Сначала нажмите «📱 Поделиться номером» — так мы узнаем ваш номер.', mainKb);
  if (x === '⭐ Купить звёзды' || cmd === '/buy') return card(chat, '⭐ <b>Купить звёзды Taggram</b>\n1 звезда Telegram = ' + STARS_PER_TG + ' ★. Выберите пакет:', buyMenu('s'));
  if (x === '💎 Купить грамм' || cmd === '/gram') return card(chat, '💎 <b>Купить грамм</b>\n1 грамм = ' + GRAM_TG_PRICE + ' ⭐ Telegram. Грамм нужен для Premium и маркета.', buyMenu('g'));
  if (x === '💬 Поддержка' || cmd === '/support' || cmd === '/help') return card(chat, '💬 <b>Поддержка</b>\nВопросы, проблемы и покупка за рубли — пишите @' + SUPPORT + '.', supportKb);
  if (x === '👤 Баланс' || cmd === '/balance') { const u = acct(t); if (!u) return card(chat, 'Аккаунт ещё не создан: введите номер и код на сайте.', mainKb); ensureEco(u); return card(chat, '👤 <b>' + html(u.name) + '</b> (@' + html(u.user) + ')\n⭐ ' + u.stars.toLocaleString('ru-RU') + ' ★\n💎 ' + rt(u.ton) + ' грамм', mainKb); }
  if (cmd === '/backupid') return card(chat, 'ID этого чата: <code>' + chat + '</code>\nУкажите его в Render как BACKUP_CHAT_ID — база будет сохраняться сюда.', mainKb);
  if (cmd === '/backup' && BOT_ADMINS.includes((from.username || '').toLowerCase())) { const ok = await doBackup(true); return card(chat, ok ? '✅ Бэкап отправлен' : '⚠️ Бэкап не удался (проверьте BACKUP_CHAT_ID)', mainKb); }
  return card(chat, 'Выберите действие на клавиатуре ниже 👇', mainKb);
}
async function onBotCb(q) {
  const chat = q.message.chat.id, t = db.tg[q.from.id]; tgApi('answerCallbackQuery', { callback_query_id: q.id });
  const [k, n] = String(q.data).split(':'), u = acct(t);
  if (!u) return card(chat, '⚠️ Сначала войдите на сайте по номеру и коду — тогда мы поймём, кому зачислить покупку.', mainKb);
  const stars = k === 's', amt = Math.max(1, Math.floor(+n)); if (!(stars ? STAR_PACKS : GRAM_PACKS).includes(amt)) return;
  const price = stars ? amt : amt * GRAM_TG_PRICE;
  await card(chat, stars ? '⭐ Счёт на ' + amt + ' ⭐ Telegram → <b>' + (amt * STARS_PER_TG).toLocaleString('ru-RU') + ' ★</b> Taggram.\nОплатите счёт ниже 👇' : '💎 Счёт на <b>' + amt + ' грамм</b> (' + price + ' ⭐ Telegram).\nОплатите счёт ниже 👇', null);
  const r = await tgApi('sendInvoice', { chat_id: chat, title: stars ? (amt * STARS_PER_TG).toLocaleString('ru-RU') + ' звёзд Taggram' : amt + ' грамм Taggram', description: stars ? 'Пополнение баланса звёзд в Taggram' : 'Пополнение баланса грамм в Taggram', payload: k + ':' + amt + ':' + q.from.id, currency: 'XTR', prices: [{ label: stars ? 'Звёзды' : 'Грамм', amount: price }] });
  if (!r.ok) console.error('invoice', r.description);
}
async function onPaid(chat, t, p) {
  const id = p.telegram_payment_charge_id; if (db.pay[id]) return; const [k, n] = String(p.invoice_payload).split(':'), u = acct(t), amt = Math.floor(+n);
  if (!u || !(amt > 0)) return card(chat, '⚠️ Платёж получен, но аккаунт не найден. Напишите @' + SUPPORT + ' и укажите номер платежа: <code>' + html(id) + '</code>', supportKb);
  db.pay[id] = { uid: u.id, k, n: amt, ts: now() }; ensureEco(u);
  if (k === 's') { const st = amt * STARS_PER_TG; u.stars += st; tx(u, 'Пополнение через бота: ' + amt + ' ⭐ → ' + st + ' ★', st, 0); }
  else { u.ton = rt(u.ton + amt); tx(u, 'Покупка грамм через бота: ' + amt, 0, amt); }
  save(); ecoPoke(u.id);
  card(chat, '✅ <b>Оплата прошла!</b>\n' + (k === 's' ? '⭐ Зачислено ' + (amt * STARS_PER_TG).toLocaleString('ru-RU') + ' ★' : '💎 Зачислено ' + amt + ' грамм') + '\nСпасибо! 🎄', mainKb);
}
let botOff = 0;
const botState = { token: !!BOT_TOKEN, user: '', error: BOT_TOKEN ? 'запускается…' : 'BOT_TOKEN не задан в Render → Environment' };
async function botLoop() {
  if (!BOT_TOKEN) return console.log('BOT_TOKEN не задан — бот выключен (вход по номеру недоступен)');
  const me = await tgApi('getMe');
  if (!me.ok) { botState.error = 'getMe: ' + me.description + ' (токен неверный или отозван?)'; console.error('bot getMe:', me.description); for (;;) { await new Promise(x => setTimeout(x, 60000)); const m2 = await tgApi('getMe'); if (m2.ok) { botState.user = m2.result.username; botState.error = ''; break; } } }
  else { botState.user = me.result.username; botState.error = ''; console.log('Telegram-бот: @' + me.result.username); }
  await tgApi('deleteWebhook'); await tgApi('setMyCommands', { commands: [{ command: 'start', description: 'Начало' }, { command: 'code', description: 'Получить код входа' }, { command: 'buy', description: 'Купить звёзды' }, { command: 'gram', description: 'Купить грамм' }, { command: 'balance', description: 'Баланс' }, { command: 'support', description: 'Поддержка' }] });
  for (;;) {
    const r = await tgApi('getUpdates', { offset: botOff, timeout: 25, allowed_updates: ['message', 'callback_query', 'pre_checkout_query'] });
    if (!r.ok) { botState.error = /Conflict/i.test(r.description || '') ? 'Conflict: этого бота уже слушает другой сервер (старый деплой или другой проект с тем же токеном)' : String(r.description); await new Promise(x => setTimeout(x, /Conflict/i.test(r.description || '') ? 6000 : 3000)); continue; }
    botState.error = '';
    for (const up of r.result) {
      botOff = up.update_id + 1;
      try {
        if (up.pre_checkout_query) tgApi('answerPreCheckoutQuery', { pre_checkout_query_id: up.pre_checkout_query.id, ok: true });
        else if (up.callback_query) await onBotCb(up.callback_query);
        else if (up.message) await onBotMsg(up.message);
      } catch (e) { console.error('bot update', e.message); }
    }
  }
}
/* ---- бэкап базы в Telegram (чтобы данные переживали деплой на Render) ---- */
let bkBusy = false, bkAt = 0;
async function doBackup(force) {
  if (!BOT_TOKEN || !BACKUP_CHAT_ID || bkBusy) return false;
  if (!force && !dirty && bkAt) return true;
  bkBusy = true;
  try {
    flush(); const gz = zlib.gzipSync(JSON.stringify(db), { level: 9 });
    const fd = new FormData(); fd.append('chat_id', BACKUP_CHAT_ID); fd.append('disable_notification', 'true');
    fd.append('caption', 'Бэкап Taggram · ' + new Date().toISOString() + ' · пользователей ' + Object.keys(db.users).length + ' · сообщений ' + db.msgs.length);
    fd.append('document', new Blob([gz], { type: 'application/gzip' }), 'taggram-db.json.gz');
    const r = await (await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendDocument', { method: 'POST', body: fd, signal: AbortSignal.timeout(60000) })).json();
    if (!r.ok) { console.error('backup:', r.description); return false; }
    await tgApi('pinChatMessage', { chat_id: BACKUP_CHAT_ID, message_id: r.result.message_id, disable_notification: true });
    if (db.bot.lastBk) tgApi('deleteMessage', { chat_id: BACKUP_CHAT_ID, message_id: db.bot.lastBk });
    db.bot.lastBk = r.result.message_id; bkAt = now(); dirty = false; return true;
  } catch (e) { console.error('backup', e.message); return false; } finally { bkBusy = false; }
}
if (BOT_TOKEN) { setTimeout(botLoop, 1500); if (BACKUP_CHAT_ID) setInterval(() => doBackup(false), 5 * 60e3).unref(); }
else console.log('⚠️ Задайте BOT_TOKEN в Render → Environment');
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, async () => { flush(); try { await Promise.race([doBackup(true), new Promise(r => setTimeout(r, 12000))]); } catch (e) {} process.exit(0); });

/* ---- вход по номеру и коду из бота ---- */
const tickets = new Map();
Object.assign(routes, {
  'GET /api/config': async (req, res) => json(res, 200, { bot: BOT_USER, support: SUPPORT, starsPerTg: STARS_PER_TG, gramTgPrice: GRAM_TG_PRICE, botOn: !!BOT_TOKEN }),
  'POST /api/auth/verify': async (req, res, u, q, b) => {
    if (!limit('av:' + ip(req), 30, 600e3)) return fail(res, 429, 'too_many');
    const phone = normPhone(b.phone), code = String(b.code || '').replace(/\D/g, '');
    const t = Object.values(db.tg).find(x => x.phone && x.phone === phone);
    if (!t) return fail(res, 404, 'no_phone');
    if (!t.code || now() - t.codeAt > 10 * 60e3) return fail(res, 401, 'code_expired');
    if (++t.tries > 5) { t.code = ''; return fail(res, 429, 'too_many'); }
    if (code !== t.code) return fail(res, 401, 'bad_code');
    t.code = ''; save();
    const nu = acct(t); if (nu) return json(res, 200, { token: newSession(nu), me: meOf(nu) });
    const ticket = rid(14); tickets.set(ticket, { tg: t.id, ts: now() }); setTimeout(() => tickets.delete(ticket), 15 * 60e3).unref();
    json(res, 200, { isNew: 1, ticket, tgName: t.tgUser || '' });
  },
  'POST /api/auth/signup': async (req, res, u, q, b) => {
    if (!limit('su:' + ip(req), 12, 3600e3)) return fail(res, 429, 'too_many');
    const tk = tickets.get(String(b.ticket || '')); if (!tk) return fail(res, 401, 'code_expired');
    const t = db.tg[tk.tg], user = clip(b.username, 40).replace(/^@/, ''), name = clip(b.name, 32).trim();
    if (!t || acct(t)) return fail(res, 400, 'bad_code');
    if (!name) return fail(res, 400, 'name_required');
    if (!USER_RE.test(user)) return fail(res, 400, 'username_invalid');
    if (RESERVED.has(user.toLowerCase()) || byName.has(user.toLowerCase())) return fail(res, 409, 'username_taken');
    const id = rid(6), salt = rid(12);
    const nu = { id, user, name, bio: '', photo: '', salt, hash: hashPass(rid(18), salt), tg: t.id, phone: t.phone, created: now(), seen: now() };
    db.users[id] = nu; byName.set(user.toLowerCase(), id); t.uid = id; ensureEco(nu); tickets.delete(b.ticket); save();
    json(res, 200, { token: newSession(nu), me: meOf(nu) });
  }
});
PUBLIC_ROUTES.add('GET /api/config'); PUBLIC_ROUTES.add('POST /api/auth/verify'); PUBLIC_ROUTES.add('POST /api/auth/signup');

/* ================= АДМИНЫ И МУЗЫКА ================= */
if (!db.admins) db.admins = []; if (!db.music) db.music = {};
const MUSIC_DIR = path.join(DATA_DIR, 'music'); fs.mkdirSync(MUSIC_DIR, { recursive: true });
const musicOut = m => ({ id: m.id, uid: m.uid, title: m.title, size: m.size, ts: m.ts });
async function musicTelegram(m, buf) {
  if (!BOT_TOKEN || !BACKUP_CHAT_ID) return;
  try {
    const fd = new FormData(); fd.append('chat_id', BACKUP_CHAT_ID); fd.append('disable_notification', 'true'); fd.append('caption', 'Мелодия: ' + m.title);
    fd.append('audio', new Blob([buf], { type: m.mime }), 'track.' + (m.mime.split('/')[1] || 'mp3').replace(/[^a-z0-9]/g, ''));
    const r = await (await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendAudio', { method: 'POST', body: fd, signal: AbortSignal.timeout(60000) })).json();
    const a = r.ok && (r.result.audio || r.result.document); if (a) { m.fid = a.file_id; save(); }
  } catch (e) { console.error('music tg', e.message); }
}
Object.assign(routes, {
  'GET /api/admin/admins': async (req, res, u) => {
    if (!isAdmin(u)) return fail(res, 403, 'forbidden');
    json(res, 200, { root: [...new Set([...ADMINS, ...BOT_ADMINS.map(x => '@' + x + ' (Telegram)')])], list: db.admins, me: isRoot(u) });
  },
  'POST /api/admin/admins': async (req, res, u, q, b) => {
    if (!isAdmin(u)) return fail(res, 403, 'forbidden');
    const name = clip(b.user, 40).replace(/^@/, '').toLowerCase(), id = byName.get(name);
    if (!id) return fail(res, 404, 'no_user');
    if (b.on === false || b.on === 'false') { if (!isRoot(u)) return fail(res, 403, 'forbidden'); db.admins = db.admins.filter(x => x !== name); }
    else if (!db.admins.includes(name)) db.admins.push(name);
    save(); emit(id, 'eco', { t: now() }); json(res, 200, { ok: 1, list: db.admins });
  },
  'POST /api/music': async (req, res, u, q, b) => {
    if (!limit('mus:' + u.id, 12, 600e3)) return fail(res, 429, 'too_many');
    const mime = String(b.mime || '').toLowerCase(); if (!/^audio\/(mpeg|mp3|mp4|m4a|x-m4a|aac|ogg|opus|wav|x-wav|webm|flac)$/.test(mime)) return fail(res, 400, 'bad_audio');
    let buf; try { buf = Buffer.from(String(b.data || ''), 'base64'); } catch (e) { return fail(res, 400, 'bad_audio'); }
    if (buf.length < 1000 || buf.length > 6.5e6) return fail(res, 413, 'audio_big');
    if (Object.values(db.music).filter(m => m.uid === u.id).length >= 20) return fail(res, 400, 'music_limit');
    const m = { id: rid(8), uid: u.id, title: clip(b.title, 60).trim() || 'Мелодия', mime, size: buf.length, ts: now(), fid: '' };
    fs.writeFileSync(path.join(MUSIC_DIR, m.id), buf); db.music[m.id] = m; if (!u.mfeat) u.mfeat = m.id; save();
    musicTelegram(m, buf); json(res, 200, { ok: 1, track: musicOut(m), feat: u.mfeat });
  },
  'GET /api/music': async (req, res, u, q) => {
    const uid = q.get('uid') || u.id, t = db.users[uid]; if (!t) return fail(res, 404, 'no_user');
    json(res, 200, { feat: t.mfeat || '', tracks: Object.values(db.music).filter(m => m.uid === uid).sort((a, b) => a.ts - b.ts).map(musicOut) });
  },
  'POST /api/music/del': async (req, res, u, q, b) => {
    const m = db.music[b.id]; if (!m || (m.uid !== u.id && !isAdmin(u))) return fail(res, 404, 'no_item');
    delete db.music[m.id]; try { fs.unlinkSync(path.join(MUSIC_DIR, m.id)); } catch (e) {}
    const o = db.users[m.uid]; if (o && o.mfeat === m.id) o.mfeat = (Object.values(db.music).find(x => x.uid === o.id) || {}).id || '';
    save(); json(res, 200, { ok: 1 });
  },
  'POST /api/music/feature': async (req, res, u, q, b) => {
    if (b.id && (!db.music[b.id] || db.music[b.id].uid !== u.id)) return fail(res, 404, 'no_item');
    u.mfeat = b.id || ''; save(); const p = pub(u); for (const c of contacts.get(u.id) || []) emit(c, 'profile', p); json(res, 200, { ok: 1 });
  },
  'GET /api/music/file': async (req, res, u, q) => {
    const m = db.music[q.get('id')]; if (!m) return fail(res, 404, 'no_item');
    const f = path.join(MUSIC_DIR, m.id); let buf = null;
    if (fs.existsSync(f)) buf = fs.readFileSync(f);
    else if (m.fid && BOT_TOKEN) { // файл пропал после деплоя — достаём из Telegram
      try { const g = await tgApi('getFile', { file_id: m.fid }); if (g.ok) { const r = await fetch('https://api.telegram.org/file/bot' + BOT_TOKEN + '/' + g.result.file_path); buf = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(f, buf); } } catch (e) {}
    }
    if (!buf) return fail(res, 404, 'no_file');
    const h = { 'Content-Type': m.mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600' }, rg = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (rg) { const st = rg[1] ? +rg[1] : 0, en = rg[2] ? Math.min(+rg[2], buf.length - 1) : buf.length - 1; if (st > en) { res.writeHead(416); return res.end(); }
      res.writeHead(206, Object.assign(h, { 'Content-Range': 'bytes ' + st + '-' + en + '/' + buf.length, 'Content-Length': en - st + 1 })); return res.end(buf.subarray(st, en + 1)); }
    h['Content-Length'] = buf.length; res.writeHead(200, h); res.end(buf);
  }
});

/* ================= ГОЛОСОВЫЕ, ВСЯ МУЗЫКА, ЗАКРЕПЛЁННЫЕ ПОДАРКИ, ИСТОРИИ ================= */
if (!db.voice) db.voice = {}; if (!db.stories) db.stories = [];
const VOICE_DIR = path.join(DATA_DIR, 'voice'), STORY_DIR = path.join(DATA_DIR, 'stories'); fs.mkdirSync(VOICE_DIR, { recursive: true }); fs.mkdirSync(STORY_DIR, { recursive: true });
async function tgKeep(buf, mime, cap, rec, name) { // копия файла в Telegram, чтобы пережить деплой
  if (!BOT_TOKEN || !BACKUP_CHAT_ID) return;
  try { const fd = new FormData(); fd.append('chat_id', BACKUP_CHAT_ID); fd.append('disable_notification', 'true'); fd.append('caption', cap); fd.append('document', new Blob([buf], { type: mime }), name);
    const r = await (await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendDocument', { method: 'POST', body: fd, signal: AbortSignal.timeout(60000) })).json();
    if (r.ok) { rec.fid = r.result.document.file_id; save(); } } catch (e) { console.error('tgKeep', e.message); }
}
async function loadFile(dir, rec) {
  const f = path.join(dir, rec.id); if (fs.existsSync(f)) return fs.readFileSync(f);
  if (rec.fid && BOT_TOKEN) { try { const g = await tgApi('getFile', { file_id: rec.fid }); if (g.ok) { const buf = Buffer.from(await (await fetch('https://api.telegram.org/file/bot' + BOT_TOKEN + '/' + g.result.file_path)).arrayBuffer()); fs.writeFileSync(f, buf); return buf; } } catch (e) {} }
  return null;
}
function sendBuf(req, res, buf, mime) {
  const h = { 'Content-Type': mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600' }, rg = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (rg) { const st = rg[1] ? +rg[1] : 0, en = rg[2] ? Math.min(+rg[2], buf.length - 1) : buf.length - 1; if (st > en) { res.writeHead(416); return res.end(); }
    res.writeHead(206, Object.assign(h, { 'Content-Range': 'bytes ' + st + '-' + en + '/' + buf.length, 'Content-Length': en - st + 1 })); return res.end(buf.subarray(st, en + 1)); }
  h['Content-Length'] = buf.length; res.writeHead(200, h); res.end(buf);
}
const AUDIO_RE = /^audio\/(mpeg|mp3|mp4|m4a|x-m4a|aac|ogg|opus|wav|x-wav|webm|flac)$/;
setInterval(() => { const t = now(); db.stories = db.stories.filter(s => { if (s.exp > t) return true; try { fs.unlinkSync(path.join(STORY_DIR, s.id)); } catch (e) {} return false; }); }, 3600e3).unref();
Object.assign(routes, {
  'POST /api/voice': async (req, res, u, q, b) => {
    if (!limit('vc:' + u.id, 40, 600e3)) return fail(res, 429, 'too_many');
    const mime = String(b.mime || '').toLowerCase().split(';')[0]; if (!AUDIO_RE.test(mime)) return fail(res, 400, 'bad_audio');
    const buf = Buffer.from(String(b.data || ''), 'base64'); if (buf.length < 300 || buf.length > 4.5e6) return fail(res, 413, 'audio_big');
    const v = { id: rid(9), uid: u.id, mime, size: buf.length, ts: now(), fid: '' }; fs.writeFileSync(path.join(VOICE_DIR, v.id), buf); db.voice[v.id] = v; save();
    tgKeep(buf, mime, 'Голосовое от @' + u.user, v, 'voice.' + (mime.split('/')[1] || 'webm').replace(/[^a-z0-9]/g, '')); json(res, 200, { ok: 1, id: v.id });
  },
  'GET /api/voice/file': async (req, res, u, q) => {
    const v = db.voice[q.get('id')]; if (!v) return fail(res, 404, 'no_file');
    const buf = await loadFile(VOICE_DIR, v); if (!buf) return fail(res, 404, 'no_file'); sendBuf(req, res, buf, v.mime);
  },
  'GET /api/music/all': async (req, res, u, q) => {
    const k = String(q.get('q') || '').toLowerCase().slice(0, 40);
    let l = Object.values(db.music).map(m => { const o = db.users[m.uid]; return Object.assign(musicOut(m), { name: o ? o.name : '', user: o ? o.user : '' }); });
    if (k) l = l.filter(m => (m.title + ' ' + m.name + ' ' + m.user).toLowerCase().includes(k));
    l.sort((a, b) => b.ts - a.ts); json(res, 200, { tracks: l.slice(0, 300) });
  },
  'POST /api/eco/pin': async (req, res, u, q, b) => {
    const it = db.items[b.item]; if (!it || it.owner !== u.id || it.reg) return ecoErr(res, 'no_item', 404);
    u.pins = (u.pins || []).filter(x => db.items[x] && db.items[x].owner === u.id && x !== it.id);
    if (b.on !== false) { if (u.pins.length >= 6) return ecoErr(res, 'pin_limit'); u.pins.push(it.id); }
    save(); json(res, 200, { ok: 1, pins: u.pins });
  },
  'GET /api/eco/user-gifts': async (req, res, u, q) => {
    const t = db.users[q.get('uid') || u.id]; if (!t) return fail(res, 404, 'no_user');
    const pins = (t.pins || []).filter(x => db.items[x] && db.items[x].owner === t.id);
    json(res, 200, { pins, items: pins.map(x => itemOut(db.items[x])) });
  },
  'POST /api/story': async (req, res, u, q, b) => {
    if (!isPrem(u)) return fail(res, 403, 'need_premium');
    if (!limit('st:' + u.id, 15, 3600e3)) return fail(res, 429, 'too_many');
    if (db.stories.filter(s => s.uid === u.id).length >= 12) return fail(res, 400, 'story_limit');
    const hex = x => /^#[0-9a-f]{6}$/i.test(x) ? x : '';
    const st = { id: rid(8), uid: u.id, ts: now(), exp: now() + 24 * 36e5, t: clip(b.t, 400), emo: [...String(b.emo || '')].slice(0, 2).join(''), c1: hex(b.c1) || '#e5484d', c2: hex(b.c2) || '#7a1f3d', col: hex(b.col) || '#ffffff', fs: Math.max(16, Math.min(48, +b.fs || 28)), img: 0, views: [] };
    if (typeof b.img === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(b.img) && b.img.length <= 420e3) { fs.writeFileSync(path.join(STORY_DIR, st.id), Buffer.from(b.img.split(',')[1], 'base64')); st.img = 1; st.imt = b.img.slice(5, b.img.indexOf(';')); }
    if (!st.t && !st.img && !st.emo) return fail(res, 400, 'empty');
    db.stories.push(st); save(); for (const c of contacts.get(u.id) || []) emit(c, 'eco', { t: now() }); json(res, 200, { ok: 1, id: st.id });
  },
  'GET /api/stories': async (req, res, u) => {
    const t = now(), vis = new Set([u.id, ...(contacts.get(u.id) || [])]), by = {};
    for (const s of db.stories) if (s.exp > t && vis.has(s.uid)) (by[s.uid] = by[s.uid] || []).push(s);
    const list = Object.keys(by).map(id => { const o = db.users[id]; return { uid: id, name: o.name, user: o.user, photo: o.photo || '', items: by[id].sort((a, b) => a.ts - b.ts).map(s => ({ id: s.id, ts: s.ts, t: s.t, emo: s.emo, c1: s.c1, c2: s.c2, col: s.col, fs: s.fs, img: s.img, seen: s.views.includes(u.id), n: s.uid === u.id ? s.views.length : 0 })) }; });
    list.sort((a, b) => (a.uid === u.id ? -1 : b.uid === u.id ? 1 : 0)); json(res, 200, { list });
  },
  'GET /api/story/img': async (req, res, u, q) => {
    const s = db.stories.find(x => x.id === q.get('id')); if (!s || !s.img) return fail(res, 404, 'no_file');
    try { sendBuf(req, res, fs.readFileSync(path.join(STORY_DIR, s.id)), s.imt || 'image/jpeg'); } catch (e) { fail(res, 404, 'no_file'); }
  },
  'POST /api/story/view': async (req, res, u, q, b) => { const s = db.stories.find(x => x.id === b.id); if (s && s.uid !== u.id && !s.views.includes(u.id)) { s.views.push(u.id); save(); } json(res, 200, { ok: 1 }); },
  'POST /api/story/del': async (req, res, u, q, b) => { const s = db.stories.find(x => x.id === b.id); if (!s || (s.uid !== u.id && !isAdmin(u))) return fail(res, 404, 'no_item'); s.exp = 0; try { fs.unlinkSync(path.join(STORY_DIR, s.id)); } catch (e) {} db.stories = db.stories.filter(x => x !== s); save(); json(res, 200, { ok: 1 }); }
});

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
    const b = req.method === 'POST' ? await body(req, key === 'POST /api/admin/import' ? 60e6 : key === 'POST /api/music' ? 9e6 : key === 'POST /api/voice' ? 6e6 : undefined) : {};
    await h(req, res, u, urlObj.searchParams, b);
  } catch (e) {
    if (e && e.code && e.msg) return fail(res, e.code, e.msg);
    console.error('api error', key, e);
    if (!res.headersSent) fail(res, 500, 'server');
  }
});
server.keepAliveTimeout = 65e3;
server.listen(PORT, () => console.log('Taggram server v6: http://localhost:' + PORT + '  data: ' + DATA_DIR));
