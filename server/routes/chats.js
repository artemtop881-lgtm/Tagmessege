'use strict';
const router = require('express').Router();
const crypto = require('crypto');
const db = require('../db');
const { user } = require('../auth');
const clean = (s, n) => String(s == null ? '' : s).slice(0, n);
const rid = () => crypto.randomBytes(8).toString('hex');
const seen = u => (u.state && u.state.prefs && u.state.prefs.showOnline === false) ? null : u.lastSeen;
const pub = u => u && ({ id: u.id, name: u.name, username: u.username, bio: u.bio, avatar: u.avatar, lastSeen: seen(u) });
const KINDS = ['text', 'voice', 'audio', 'file', 'photo', 'image', 'video', 'circle', 'gift'];
const FILE_RE = /^\/uploads\/[a-z]+\/[a-f0-9]+\.[a-z0-9]+$/;
router.use(user);

const member = (req, res) => {
  const c = db.read('chats').find(x => x.id === req.params.id);
  if (!c) { res.status(404).json({ error: 'Чат не найден' }); return null; }
  if (!c.members.includes(req.uid)) { res.status(403).json({ error: 'Нет доступа' }); return null; }
  return c;
};
function chatOut(c, uid) {
  const peerId = c.type === 'private' ? c.members.find(i => i !== uid) : null;
  return { id: c.id, type: c.type, title: c.title, createdAt: c.createdAt, peer: peerId ? pub(db.read('users')[peerId]) : null, peerRead: peerId ? ((c.reads || {})[peerId] || 0) : 0, typing: !!(peerId && c.typing && c.typing[peerId] > Date.now() - 4500) };
}
const msgOut = m => ({ id: m.id, cid: m.cid, chatId: m.chatId, from: m.from, kind: m.kind, text: m.text, fileUrl: m.fileUrl, dur: m.dur, gift: m.gift,
  replyText: m.replyText, reactions: m.reactions, ts: m.ts, upd: m.upd, edited: m.edited, deleted: m.deleted });
function findMsg(id) {
  const all = db.read('messages');
  for (const cid of Object.keys(all)) { const m = all[cid].find(x => x.id === id); if (m) return { m, chat: db.read('chats').find(c => c.id === cid) }; }
  return null;
}

// Один запрос для опроса: список чатов, новые и изменённые сообщения
router.get('/sync', (req, res) => {
  const since = Number(req.query.since) || 0;
  const chats = db.read('chats').filter(c => c.members.includes(req.uid) && c.type !== 'saved');
  const all = db.read('messages'), out = [];
  for (const c of chats) {
    const list = all[c.id] || [];
    const part = since ? list.filter(m => m.ts > since || (m.upd || 0) > since) : list.filter(m => !m.deleted).slice(-150);
    part.forEach(m => out.push(msgOut(m)));
  }
  res.json({ now: Date.now(), chats: chats.map(c => chatOut(c, req.uid)), messages: out.slice(-800) });
});

router.get('/chats', (req, res) => res.json(db.read('chats').filter(c => c.members.includes(req.uid) && c.type !== 'saved').map(c => chatOut(c, req.uid))));

// Личный чат по @username
router.post('/chats', async (req, res) => {
  const un = String((req.body.members || [])[0] || '').replace(/^@/, '').toLowerCase();
  const other = Object.values(db.read('users')).find(u => u.username.toLowerCase() === un);
  if (!other) return res.status(404).json({ error: 'Пользователь @' + un + ' не найден' });
  if (other.id === req.uid) return res.status(400).json({ error: 'Это ты сам :)' });
  let chat = db.read('chats').find(c => c.type === 'private' && c.members.includes(req.uid) && c.members.includes(other.id));
  if (!chat) {
    chat = { id: 'c-' + rid(), type: 'private', title: null, members: [req.uid, other.id], owner: req.uid, reads: {}, createdAt: Date.now() };
    await db.update('chats', list => { list.push(chat); });
  }
  res.status(201).json(chatOut(chat, req.uid));
});

router.post('/chats/:id/read', async (req, res) => {
  const c = member(req, res); if (!c) return;
  await db.update('chats', () => { c.reads = c.reads || {}; c.reads[req.uid] = Date.now(); });
  res.json({ ok: true });
});

router.post('/chats/:id/typing', (req, res) => {
  const c = member(req, res); if (!c) return;
  c.typing = c.typing || {}; c.typing[req.uid] = Date.now(); res.json({ ok: true });
});

router.get('/chats/:id/messages', (req, res) => {
  const c = member(req, res); if (!c) return;
  res.json((db.read('messages')[c.id] || []).filter(m => !m.deleted).slice(-300).map(msgOut));
});

router.post('/chats/:id/messages', async (req, res) => {
  const c = member(req, res); if (!c) return;
  const b = req.body || {}, kind = KINDS.includes(b.kind) ? b.kind : 'text';
  const text = clean(b.text, 4000);
  if (kind === 'text' && !text.trim()) return res.status(400).json({ error: 'Пустое сообщение' });
  if (!['text', 'gift'].includes(kind) && !FILE_RE.test(String(b.fileUrl || ''))) return res.status(400).json({ error: 'Нужен fileUrl из /api/upload' });
  const other = c.members.find(i => i !== req.uid), peer = other && db.read('users')[other];
  if (peer && (peer.blocked || []).includes(req.uid)) return res.status(403).json({ error: 'Пользователь ограничил сообщения от тебя' });
  if (peer && peer.state && peer.state.prefs && peer.state.prefs.whoWrite === 'contacts' && !(db.read('messages')[c.id] || []).some(m => m.from === other))
    return res.status(403).json({ error: 'Этот человек принимает сообщения только от тех, кому писал сам' });
  let gift = null;
  if (kind === 'gift') {
    try { gift = JSON.parse(JSON.stringify(b.gift || {})); } catch (e) { gift = null; }
    if (!gift || JSON.stringify(gift).length > 3000) return res.status(400).json({ error: 'Неверный подарок' });
  }
  const m = { id: 'm-' + rid(), cid: clean(b.cid, 40), chatId: c.id, from: req.uid, kind, text, fileUrl: ['text', 'gift'].includes(kind) ? null : b.fileUrl,
    dur: Math.min(3600, Math.max(0, Number(b.dur) || 0)), gift, replyText: clean(b.replyText, 300), reactions: {}, ts: Date.now() };
  await db.update('messages', all => { (all[c.id] = all[c.id] || []).push(m); });
  res.status(201).json(msgOut(m));
});

router.patch('/messages/:id', async (req, res) => {
  const f = findMsg(req.params.id);
  if (!f || f.m.from !== req.uid || f.m.kind !== 'text') return res.status(403).json({ error: 'Нельзя изменить' });
  const text = clean(req.body.text, 4000); if (!text.trim()) return res.status(400).json({ error: 'Пусто' });
  await db.update('messages', () => { f.m.text = text; f.m.edited = true; f.m.upd = Date.now(); });
  res.json(msgOut(f.m));
});
router.delete('/messages/:id', async (req, res) => {
  const f = findMsg(req.params.id);
  if (!f || f.m.from !== req.uid) return res.status(403).json({ error: 'Нельзя удалить' });
  await db.update('messages', () => { f.m.deleted = true; f.m.text = ''; f.m.fileUrl = null; f.m.upd = Date.now(); });
  res.json({ ok: true });
});
router.post('/messages/:id/reactions', async (req, res) => {
  const f = findMsg(req.params.id);
  if (!f || !f.chat || !f.chat.members.includes(req.uid)) return res.status(403).json({ error: 'Нет доступа' });
  const emoji = clean(req.body.emoji, 8) || '❤️';
  await db.update('messages', () => {
    const arr = f.m.reactions[emoji] = f.m.reactions[emoji] || [];
    const i = arr.indexOf(req.uid); i >= 0 ? arr.splice(i, 1) : arr.push(req.uid);
    if (!arr.length) delete f.m.reactions[emoji];
    f.m.upd = Date.now();
  });
  res.json(msgOut(f.m));
});
module.exports = router;
