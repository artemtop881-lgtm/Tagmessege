'use strict';
const db = require('./db');
const botAuth = require('./botAuth');
const ID = /^[A-Za-z0-9_-]{4,64}$/;

function user(req, res, next) {
  const id = String(req.get('x-user-id') || '');
  if (!ID.test(id)) return res.status(401).json({ error: 'Нужен заголовок x-user-id' });
  const users = db.read('users');
  if (!users[id]) {
    const short = id.replace(/[^A-Za-z0-9]/g, '').slice(-6).toLowerCase();
    const isMainAdmin = botAuth.isAdminId(id);
    users[id] = {
      id,
      name: isMainAdmin ? 'Главный админ' : 'Пользователь',
      username: isMainAdmin ? botAuth.ADMIN_USERNAME : 'user' + short,
      bio: isMainAdmin ? 'Администратор tahengram' : '',
      avatar: null,
      theme: 'oled',
      version: '13.1.1 OLED',
      state: null,
      isAdmin: isMainAdmin,
      createdAt: Date.now(),
    };
    const saved = { id: 'saved-' + id, type: 'saved', title: 'Избранное', members: [id], createdAt: Date.now() };
    const chats = db.read('chats');
    chats.push(saved);
    db.write('users', users);
    db.write('chats', chats);
  }
  req.uid = id;
  req.user = users[id];
  req.isAdmin = botAuth.isAdminId(id) || Boolean(users[id].isAdmin);
  if (Date.now() - (users[id].lastSeen || 0) > 60000) {
    users[id].lastSeen = Date.now();
    db.write('users', users);
  }
  next();
}

function admin(req, res, next) {
  const t = process.env.ADMIN_TOKEN;
  const tokenHdr = req.get('x-admin-token');
  const sessToken = req.get('x-session-token');
  const sess = botAuth.getSession(sessToken);
  const uid = String(req.get('x-user-id') || '');

  if (sess && sess.isAdmin) return next();
  if (botAuth.isAdminId(uid) && tokenHdr && t && tokenHdr === t) return next();
  if (t && tokenHdr === t) return next();

  return res.status(403).json({ error: 'Доступ только для администратора @twiliksist (8685882137)' });
}

module.exports = { user, admin };
