'use strict';
const router = require('express').Router();
const db = require('../db');
const bot = require('../botAuth');
const { user } = require('../auth');

const hits = new Map(); // защита от спама запросами входа
function limit(req, res, next) {
  const ip = String(req.get('x-forwarded-for') || req.ip || '').split(',')[0].trim();
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 600000);
  if (list.length >= 20) return res.status(429).json({ error: 'Слишком много попыток. Подожди 10 минут.' });
  list.push(now); hits.set(ip, list); next();
}
const wrap = fn => (req, res) => fn(req, res).catch(e => res.status(500).json({ error: e.message || 'Ошибка' }));
const needBot = (req, res, next) => bot.BOT_TOKEN ? next() : res.status(503).json({ error: 'Бот не настроен: добавь BOT_TOKEN в Render → Environment' });

router.get('/auth/info', wrap(async (req, res) => res.json({ bot: bot.BOT_TOKEN ? await bot.botUsername() : null })));
router.post('/auth/start', needBot, limit, wrap(async (req, res) => res.json(await bot.startLogin(String((req.body || {}).device || 'Браузер').slice(0, 60)))));
router.post('/auth/check', needBot, wrap(async (req, res) => res.json(await bot.checkLogin(String((req.body || {}).nonce || '')))));
router.post('/auth/webapp', needBot, limit, wrap(async (req, res) => {
  const from = bot.verifyWebApp((req.body || {}).initData);
  if (!from) return res.status(401).json({ error: 'Подпись Telegram не прошла проверку' });
  const u = await bot.ensureUser(from);
  res.json({ status: 'ok', token: await bot.createSession(u.id, 'Telegram Mini App'), uid: u.id });
}));
// Telegram присылает секрет в заголовке: без него обновление не принимается
router.post('/bot/webhook', (req, res) => {
  if (!bot.BOT_TOKEN || req.get('x-telegram-bot-api-secret-token') !== bot.WEBHOOK_SECRET) return res.status(401).json({ ok: false });
  res.json({ ok: true });
  bot.handleUpdate(req.body || {}).catch(e => console.error('webhook:', e.message));
});

router.get('/auth/me', user, (req, res) => res.json({ id: req.uid, tgId: req.user.tgId, name: req.user.name, username: req.user.username, bio: req.user.bio, avatar: req.user.avatar, blocked: req.user.blocked || [], isAdmin: req.isAdmin }));
router.get('/auth/sessions', user, (req, res) => {
  const all = db.read('sessions');
  res.json(Object.keys(all).filter(k => all[k].uid === req.uid).map(k => ({ id: k.slice(0, 16), device: all[k].device, created: all[k].created, last: all[k].last, current: k === req.sid })));
});
router.delete('/auth/sessions/:id', user, wrap(async (req, res) => {
  await db.update('sessions', s => { for (const k of Object.keys(s)) if (s[k].uid === req.uid && k.slice(0, 16) === req.params.id) delete s[k]; });
  res.json({ ok: true });
}));
router.post('/auth/logout', user, wrap(async (req, res) => { await db.update('sessions', s => { delete s[req.sid]; }); res.json({ ok: true }); }));
module.exports = router;
