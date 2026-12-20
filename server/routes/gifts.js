'use strict';
const router = require('express').Router();
const crypto = require('crypto');
const db = require('../db');
const { user } = require('../auth');
router.use(user);

// Подарок = сообщение kind:"gift" в чате + запись в gifts-history.json. Каталог и цены лежат в клиенте (gifts.js).
router.post('/gifts/send', async (req, res) => {
  const b = req.body || {};
  const chat = db.read('chats').find(c => c.id === b.chatId);
  if (!chat || !chat.members.includes(req.uid)) return res.status(403).json({ error: 'Нет доступа к чату' });
  const giftId = String(b.giftId || '').slice(0, 40), price = Math.max(0, Math.min(1e6, Number(b.price) || 0));
  if (!/^[\w-]+$/.test(giftId)) return res.status(400).json({ error: 'Неверный giftId' });
  const to = chat.members.find(i => i !== req.uid) || req.uid;
  const rec = { id: 'g-' + crypto.randomBytes(6).toString('hex'), giftId, price, from: req.uid, to, chatId: chat.id, note: String(b.note || '').slice(0, 200), ts: Date.now() };
  const msg = { id: 'm-' + crypto.randomBytes(8).toString('hex'), chatId: chat.id, from: req.uid, kind: 'gift', text: rec.note, gift: { giftId, price }, reactions: {}, readBy: [req.uid], ts: rec.ts };
  await db.update('gifts-history', l => { l.push(rec); });
  await db.update('messages', all => { (all[chat.id] = all[chat.id] || []).push(msg); });
  res.status(201).json({ gift: rec, message: msg });
});
router.get('/gifts/history', (req, res) => {
  res.json(db.read('gifts-history').filter(g => g.from === req.uid || g.to === req.uid).slice(-200).reverse());
});
module.exports = router;
