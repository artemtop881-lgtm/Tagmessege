'use strict';
// Пользователь определяется только по токену сессии, который сервер выдал после входа через бота.
const db = require('./db');
const bot = require('./botAuth');

function session(req) {
  const t = String(req.get('x-session-token') || '');
  if (!t.startsWith('tg_')) return null;
  const key = bot.sha(t), s = db.read('sessions')[key];
  if (!s || Date.now() - s.last > bot.SESSION_TTL) return null;
  return { key, s };
}
function user(req, res, next) {
  const x = session(req);
  const u = x && db.read('users')[x.s.uid];
  if (!u) return res.status(401).json({ error: 'Нужен вход через Telegram', auth: true });
  req.uid = u.id; req.user = u; req.sid = x.key; req.isAdmin = bot.isAdminId(u.tgId);
  const now = Date.now();
  if (now - (u.lastSeen || 0) > 45000) {
    u.lastSeen = now; x.s.last = now;
    db.write('users', db.read('users')); db.write('sessions', db.read('sessions'));
    if (!db.read('chats').some(c => c.id === 'saved-' + u.id)) { db.read('chats').push({ id: 'saved-' + u.id, type: 'saved', title: 'Избранное', members: [u.id], createdAt: now }); db.write('chats', db.read('chats')); }
  }
  next();
}
function admin(req, res, next) {
  const t = process.env.ADMIN_TOKEN;
  if (t && req.get('x-admin-token') === t) return next();
  const x = session(req), u = x && db.read('users')[x.s.uid];
  if (u && bot.isAdminId(u.tgId)) { req.uid = u.id; return next(); }
  res.status(403).json({ error: 'Только для администратора' });
}
module.exports = { user, admin };
