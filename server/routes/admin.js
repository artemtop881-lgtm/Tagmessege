'use strict';
const router = require('express').Router();
const crypto = require('crypto');
const db = require('../db');
const { admin } = require('../auth');
router.use(admin);

router.get('/backup', (req, res) => {
  const out = { exportedAt: new Date().toISOString() };
  db.names().forEach(n => { out[n] = db.read(n); });
  res.set('Content-Disposition', 'attachment; filename="tahengram-backup.json"').json(out);
});

router.post('/restore', async (req, res) => {
  const b = req.body || {}, done = [];
  for (const n of db.names()) {
    if (b[n] === undefined) continue;
    if (Array.isArray(b[n]) !== Array.isArray(db.defaults[n])) return res.status(400).json({ error: 'Неверный формат: ' + n });
    await db.write(n, b[n]); done.push(n);
  }
  res.json({ restored: done });
});

// Деплой нового подарка в каталог и/или выдача пользователю
router.post('/gifts/deploy', async (req, res) => {
  const b = req.body || {};
  const giftId = String(b.giftId || '').trim().slice(0, 40);
  const title = String(b.title || giftId).trim().slice(0, 80);
  const price = Math.max(0, Math.min(1e6, Number(b.price) || 100));
  const accent = String(b.accent || '#38bdf8').slice(0, 20);
  const targetUserId = b.targetUserId ? String(b.targetUserId).trim() : null;

  if (!/^[\w-]+$/.test(giftId)) return res.status(400).json({ error: 'Некорректный giftId' });

  await db.update('custom-gifts', list => {
    const idx = list.findIndex(g => g.giftId === giftId);
    const item = { giftId, title, price, accent, deployedAt: Date.now() };
    if (idx >= 0) list[idx] = item; else list.push(item);
  });

  let issued = null;
  if (targetUserId) {
    issued = {
      id: 'g-' + crypto.randomBytes(6).toString('hex'),
      giftId,
      title,
      price,
      accent,
      from: 'admin:8685882137',
      to: targetUserId,
      inProfile: true,
      deployedByAdmin: true,
      ts: Date.now(),
    };
    await db.update('gifts-history', list => { list.push(issued); });
  }

  res.json({ ok: true, giftId, issued });
});

module.exports = router;
