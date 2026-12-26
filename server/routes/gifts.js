'use strict';
const router = require('express').Router();
const crypto = require('crypto');
const db = require('../db');
const { user } = require('../auth');
router.use(user);

// Каталог кастомных подарков, задеплоенных админом
router.get('/gifts/catalog', (req, res) => {
  res.json(db.read('custom-gifts') || []);
});

// Отправка подарка строго получателю (to), а не отправителю
router.post('/gifts/send', async (req, res) => {
  const b = req.body || {};
  const chat = db.read('chats').find(c => c.id === b.chatId);
  if (!chat || !chat.members.includes(req.uid)) return res.status(403).json({ error: 'Нет доступа к чату' });
  const giftId = String(b.giftId || '').slice(0, 40);
  const price = Math.max(0, Math.min(1e6, Number(b.price) || 0));
  if (!/^[\w-]+$/.test(giftId)) return res.status(400).json({ error: 'Неверный giftId' });

  const recipientId = b.toUserId && chat.members.includes(b.toUserId)
    ? b.toUserId
    : (chat.members.find(i => i !== req.uid) || req.uid);

  const rec = {
    id: 'g-' + crypto.randomBytes(6).toString('hex'),
    giftId,
    price,
    from: req.uid,
    to: recipientId,
    chatId: chat.id,
    inProfile: false,
    note: String(b.note || '').slice(0, 200),
    ts: Date.now(),
  };
  const msg = {
    id: 'm-' + crypto.randomBytes(8).toString('hex'),
    chatId: chat.id,
    from: req.uid,
    to: recipientId,
    kind: 'gift',
    text: rec.note,
    gift: { id: rec.id, giftId, price, ownerId: recipientId, inProfile: false },
    reactions: {},
    readBy: [req.uid],
    ts: rec.ts,
  };

  await db.update('gifts-history', l => { l.push(rec); });
  await db.update('messages', all => { (all[chat.id] = all[chat.id] || []).push(msg); });
  res.status(201).json({ gift: rec, message: msg });
});

// Добавить подарок в профиль — только получатель (владелец)
router.post('/gifts/:id/add-to-profile', async (req, res) => {
  const giftIdRec = String(req.params.id || '');
  let updated = null;
  await db.update('gifts-history', list => {
    const item = list.find(g => g.id === giftIdRec);
    if (!item) return;
    if (item.to !== req.uid) return;
    item.inProfile = true;
    item.addedToProfileAt = Date.now();
    updated = item;
  });
  if (!updated) return res.status(403).json({ error: 'Добавить в профиль может только получатель подарка' });
  res.json({ ok: true, gift: updated });
});

router.post('/messages/:id/upgrade', async (req, res) => {
  const all = db.read('messages'); let m = null, chat = null;
  for (const cid of Object.keys(all)) {
    const f = all[cid].find(x => x.id === req.params.id);
    if (f) { m = f; chat = db.read('chats').find(c => c.id === cid); break; }
  }
  if (!m || m.kind !== 'gift' || !chat || !chat.members.includes(req.uid)) return res.status(403).json({ error: 'Нельзя улучшить' });
  const g = req.body && req.body.gift;
  if (!g || typeof g !== 'object' || JSON.stringify(g).length > 3000 || !m.gift || g.uid !== m.gift.uid) return res.status(400).json({ error: 'Неверный подарок' });
  await db.update('messages', () => { m.gift = g; m.upd = Date.now(); });
  res.json({ ok: true });
});

router.get('/gifts/history', (req, res) => {
  const all = db.read('gifts-history');
  res.json({
    received: all.filter(g => g.to === req.uid).slice(-200).reverse(),
    profileGifts: all.filter(g => g.to === req.uid && g.inProfile).slice(-200).reverse(),
    sent: all.filter(g => g.from === req.uid).slice(-200).reverse(),
  });
});

module.exports = router;
