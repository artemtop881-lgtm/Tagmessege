'use strict';
const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const ORIGIN = process.env.CORS_ORIGIN || '*';
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({ 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type, x-user-id, x-admin-token, x-session-token',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS', 'X-Content-Type-Options': 'nosniff' });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '35mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, time: Date.now() }));
// вход и админка идут первыми: у остальных роутеров проверка сессии на все запросы
app.use('/api', require('./routes/botAuth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api', require('./routes/users'));
app.use('/api', require('./routes/chats'));
app.use('/api', require('./routes/gifts'));
app.use('/api', require('./routes/shop'));
app.use('/api', require('./routes/uploads'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Нет такого метода' }));

// Загруженные файлы: только из data/uploads, без списка папок, без исполнения
app.use('/uploads', express.static(path.join(db.DATA_DIR, 'uploads'), {
  dotfiles: 'deny', index: false, fallthrough: false,
  setHeaders: r => r.set({ 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': 'public, max-age=31536000, immutable' })
}));
app.use(express.static(path.join(__dirname, '..', 'client')));
app.use((err, req, res, next) => {
  if (err && err.status === 404) return res.status(404).end();
  console.error(err);
  res.status(err.status || 500).json({ error: err.status === 413 ? 'Слишком большой запрос' : 'Ошибка сервера' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => { console.log(`tagengram на порту ${PORT}, данные: ${db.DATA_DIR}`); require('./botAuth').setup(); });
