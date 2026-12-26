'use strict';
const router = require('express').Router();
const db = require('../db');
const { user } = require('../auth');
const seen = u => (u.state && u.state.prefs && u.state.prefs.showOnline === false) ? null : u.lastSeen;
const pub = u => ({ id: u.id, name: u.name, username: u.username, bio: u.bio, avatar: u.avatar, lastSeen: seen(u) });
const THEMES = () => db.read('versions').themes;
const clean = (s, n) => String(s == null ? '' : s).slice(0, n);

router.use(user);

// Всё состояние клиента (темы, профиль, подарки, баланс) одним объектом
router.get('/state', (req, res) => res.json({ state: req.user.state, user: pub(req.user) }));
router.put('/state', async (req, res) => {
  const st = req.body && req.body.state;
  if (!st || typeof st !== 'object') return res.status(400).json({ error: 'state обязателен' });
  if (JSON.stringify(st).length > 4e6) return res.status(413).json({ error: 'Слишком большое состояние' });
  await db.update('users', users => {
    const u = users[req.uid]; u.state = st;
    if (THEMES().includes(st.theme)) u.theme = st.theme;
    if (st.version) u.version = clean(st.version, 40);
    if (st.profile) {
      u.bio = clean(st.profile.bio, 200);
      if (typeof st.profile.avatarImg === 'string' && st.profile.avatarImg.startsWith('/uploads/')) u.avatar = st.profile.avatarImg;
    }
  });
  res.json({ ok: true });
});

router.post('/users/block', async (req, res) => {
  const id = String((req.body || {}).userId || ''), on = !!(req.body || {}).on;
  await db.update('users', users => { const me = users[req.uid]; me.blocked = (me.blocked || []).filter(x => x !== id); if (on && users[id]) me.blocked.push(id); });
  res.json({ blocked: req.user.blocked });
});
router.get('/users/me', (req, res) => res.json(req.user));
router.patch('/users/me', async (req, res) => {
  const b = req.body || {};
  if (b.theme && !THEMES().includes(b.theme)) return res.status(400).json({ error: 'Неизвестная тема' });
  const u = await db.update('users', users => {
    const x = users[req.uid];
    if (b.theme) x.theme = b.theme;
    if (b.version) x.version = clean(b.version, 40);
    if (b.name != null) x.name = clean(b.name, 60);
    if (b.bio != null) x.bio = clean(b.bio, 200);
    if (b.username != null) {
      const un = clean(b.username, 32).replace(/[^\w]/g, '');
      if (un.length < 3) throw new Error('username от 3 символов');
      if (Object.values(users).some(o => o.id !== x.id && o.username.toLowerCase() === un.toLowerCase())) throw new Error('username занят');
      x.username = un;
    }
    return x;
  }).catch(e => ({ error: e.message }));
  if (u.error) return res.status(400).json(u);
  res.json(u);
});
// Поиск по @username или имени
router.get('/users', (req, res) => {
  const q = String(req.query.q || '').replace(/^@/, '').toLowerCase().trim();
  const all = Object.values(db.read('users'));
  const list = q ? all.filter(u => u.username.toLowerCase().includes(q) || u.name.toLowerCase().includes(q)) : all.sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0));
  res.json(list.slice(0, 40).map(pub));
});
router.get('/users/:id', (req, res) => {
  const u = db.read('users')[req.params.id];
  u ? res.json(pub(u)) : res.status(404).json({ error: 'Не найден' });
});
// Публичный профиль для просмотра другими людьми
router.get('/users/:id/profile', (req, res) => {
  const u = db.read('users')[req.params.id];
  if (!u) return res.status(404).json({ error: 'Не найден' });
  const st = u.state || {};
  res.json({ id: u.id, name: u.name, username: u.username, bio: u.bio, avatar: u.avatar, lastSeen: seen(u), premium: !!st.premium, color: st.profileColor || null,
    bg: st.profBg && st.profBg.type === 'grad' ? st.profBg : null, wear: (st.wear || []).slice(-8),
    gifts: (st.myGifts || []).slice(0, 24).map(g => ({ name: g.name, emoji: g.emoji, icon: g.icon, from: g.from, gift: g.gift || null })) });
});
router.get('/versions', (req, res) => res.json(db.read('versions')));

// Экспорт только своих данных
router.get('/export', (req, res) => {
  const chats = db.read('chats').filter(c => c.members.includes(req.uid));
  const messages = {}; chats.forEach(c => { messages[c.id] = db.read('messages')[c.id] || []; });
  res.json({ exportedAt: new Date().toISOString(), user: req.user, chats, messages,
    giftsHistory: db.read('gifts-history').filter(g => g.from === req.uid || g.to === req.uid) });
});
module.exports = router;
