'use strict';
const db = require('./db');
const ID = /^[A-Za-z0-9_-]{4,64}$/;

/** Лёгкая идентификация по заголовку x-user-id (клиент хранит id у себя). Это НЕ защита от подделки — см. README. */
function user(req, res, next) {
  const id = String(req.get('x-user-id') || '');
  if (!ID.test(id)) return res.status(401).json({ error: 'Нужен заголовок x-user-id' });
  const users = db.read('users');
  if (!users[id]) {
    const short = id.replace(/[^A-Za-z0-9]/g, '').slice(-6).toLowerCase();
    users[id] = { id, name: 'Пользователь', username: 'user' + short, bio: '', avatar: null, theme: 'oled', version: '13.1.1 OLED', state: null, createdAt: Date.now() };
    const saved = { id: 'saved-' + id, type: 'saved', title: 'Избранное', members: [id], createdAt: Date.now() };
    db.read('chats').push(saved);
    db.write('users', users); db.write('chats', db.read('chats'));
  }
  req.uid = id; req.user = users[id];
  next();
}
function admin(req, res, next) {
  const t = process.env.ADMIN_TOKEN;
  if (!t) return res.status(403).json({ error: 'ADMIN_TOKEN не задан на сервере' });
  if (req.get('x-admin-token') !== t) return res.status(403).json({ error: 'Неверный токен' });
  next();
}
module.exports = { user, admin };
