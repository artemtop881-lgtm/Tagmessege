'use strict';
const router = require('express').Router();
const botAuth = require('../botAuth');

// Запросить код входа в оригинальном Telegram через бота
router.post('/auth/request-code', async (req, res) => {
  const b = req.body || {};
  const tgId = String(b.tgId || '').trim();
  const username = String(b.username || '').replace(/^@/, '').trim();
  if (!/^\d{5,15}$/.test(tgId)) {
    return res.status(400).json({ error: 'Укажите корректный числовой Telegram ID' });
  }
  try {
    const { code } = botAuth.createAuthChallenge(tgId, username);
    const tgRes = await botAuth.sendLoginCode(tgId, username, code);
    res.json({
      ok: true,
      codeSent: Boolean(tgRes && tgRes.ok),
      tgError: tgRes && !tgRes.ok ? tgRes.description : null,
      expiresInSec: 300,
      isAdminTarget: botAuth.isAdminId(tgId),
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Ошибка отправки кода' });
  }
});

// Проверить статус кода и получить сессию
router.post('/auth/verify-code', (req, res) => {
  const code = String((req.body && req.body.code) || '').trim();
  const result = botAuth.verifyCodeAndLogin(code);
  if (!result.ok) return res.status(400).json({ error: result.error });
  res.json(result);
});

// Webhook для Telegram Bot API
router.post('/bot/webhook', async (req, res) => {
  try {
    await botAuth.handleWebhookUpdate(req.body || {});
    res.json({ ok: true });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(500).json({ ok: false });
  }
});

// Текущая сессия и права админа
router.get('/auth/me', (req, res) => {
  const token = req.get('x-session-token') || '';
  const sess = botAuth.getSession(token);
  const hdrId = String(req.get('x-user-id') || '');
  const isAdmin = (sess && sess.isAdmin) || botAuth.isAdminId(hdrId);
  res.json({
    authenticated: Boolean(sess),
    tgId: sess ? sess.tgId : hdrId || null,
    username: sess ? sess.username : null,
    isAdmin,
    adminTgId: botAuth.ADMIN_TG_ID,
    adminUsername: botAuth.ADMIN_USERNAME,
  });
});

module.exports = router;
