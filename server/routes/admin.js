'use strict';
const router = require('express').Router();
const db = require('../db');
const { admin } = require('../auth');
router.use(admin);

// Полный бэкап всех JSON (файлы из uploads/ копируются отдельно — см. README)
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
module.exports = router;
