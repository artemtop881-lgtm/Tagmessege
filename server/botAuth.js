'use strict';
const crypto = require('crypto');

const ADMIN_TG_ID = String(process.env.ADMIN_TG_ID || '8685882137');
const ADMIN_USERNAME = String(process.env.ADMIN_USERNAME || 'twiliksist').replace(/^@/, '');
const BOT_TOKEN = process.env.BOT_TOKEN || '';

const pendingCodes = new Map(); // code -> { tgId, username, createdAt, expiresAt, status }
const sessions = new Map();     // token -> { tgId, username, isAdmin, expiresAt }

function cleanupExpired() {
  const now = Date.now();
  for (const [k, v] of pendingCodes.entries()) {
    if (v.expiresAt < now) pendingCodes.delete(k);
  }
  for (const [k, v] of sessions.entries()) {
    if (v.expiresAt < now) sessions.delete(k);
  }
}

function isAdminId(tgId) {
  return String(tgId || '') === ADMIN_TG_ID;
}

function createAuthChallenge(tgId, username) {
  cleanupExpired();
  const cleanId = String(tgId || '').trim();
  const cleanUser = String(username || '').replace(/^@/, '').trim() || (isAdminId(cleanId) ? ADMIN_USERNAME : 'user');
  const code = String(crypto.randomInt(100000, 999999));
  const entry = {
    tgId: cleanId,
    username: cleanUser,
    createdAt: Date.now(),
    expiresAt: Date.now() + 5 * 60 * 1000,
    status: 'pending', // pending | approved | rejected
    sessionToken: null,
  };
  pendingCodes.set(code, entry);
  return { code, entry };
}

async function tgApi(method, payload) {
  if (!BOT_TOKEN) return { ok: false, error: 'BOT_TOKEN не задан в окружении' };
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

async function sendLoginCode(tgId, username, code) {
  const adminBadge = isAdminId(tgId) ? '👑 *ADMIN* (@' + ADMIN_USERNAME + ')' : '👤 Пользователь';
  const text =
    `🔐 *Вход в tahengram*\n` +
    `${adminBadge}\n` +
    `ID: \`${tgId}\`\n` +
    `Код: \`${code}\` (5 минут)`;

  const reply_markup = {
    inline_keyboard: [
      [
        { text: '✅ Подтвердить вход', callback_data: `auth_ok:${code}` },
        { text: '❌ Отклонить', callback_data: `auth_no:${code}` },
      ],
      [
        { text: '🎁 Деплой подарка', callback_data: `gift_menu:${code}` },
        { text: '👑 Админка', callback_data: `admin_info:${code}` },
      ],
    ],
  };

  // Отправляем пользователю и дублируем уведомление админу (если вход не от самого админа)
  const userRes = await tgApi('sendMessage', {
    chat_id: tgId,
    text,
    parse_mode: 'Markdown',
    reply_markup,
  });

  if (!isAdminId(tgId) && ADMIN_TG_ID) {
    await tgApi('sendMessage', {
      chat_id: ADMIN_TG_ID,
      text: `📣 Запрос входа в tahengram от @${username || 'user'} (ID: \`${tgId}\`), код: \`${code}\``,
      parse_mode: 'Markdown',
    });
  }
  return userRes;
}

function issueSession(entry) {
  const token = 'th_' + crypto.randomBytes(24).toString('hex');
  const session = {
    tgId: entry.tgId,
    username: entry.username,
    isAdmin: isAdminId(entry.tgId),
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  sessions.set(token, session);
  entry.sessionToken = token;
  return token;
}

async function handleWebhookUpdate(update) {
  cleanupExpired();

  if (update && update.message && update.message.text) {
    const msg = update.message;
    const fromId = String(msg.from && msg.from.id || '');
    const text = String(msg.text || '').trim();
    if (text === '/start' || text === '/admin') {
      const isAdm = isAdminId(fromId);
      await tgApi('sendMessage', {
        chat_id: msg.chat.id,
        text: isAdm
          ? `👑 *tahengram Bot*\nВы авторизованы как главный администратор @${ADMIN_USERNAME} (ID: \`${ADMIN_TG_ID}\`).`
          : `👋 *tahengram Bot*\nВаш ID: \`${fromId}\`. Запросите код входа в приложении tahengram.`,
        parse_mode: 'Markdown',
        reply_markup: {
          inline_keyboard: [
            [{ text: '👑 Статус админки', callback_data: 'status:admin' }],
          ],
        },
      });
    }
    return;
  }

  const cb = update && update.callback_query;
  if (!cb) return;

  const fromId = String(cb.from && cb.from.id || '');
  const data = String(cb.data || '');
  const [action, code] = data.split(':');

  const answer = (text, showAlert = false) =>
    tgApi('answerCallbackQuery', { callback_query_id: cb.id, text, show_alert: showAlert });

  if (action === 'status' && code === 'admin') {
    if (!isAdminId(fromId)) return answer('Доступ запрещён: вы не админ', true);
    return answer(`Админ @${ADMIN_USERNAME} активен`, false);
  }

  const entry = pendingCodes.get(code);
  if (!entry) {
    return answer('Код истёк или не найден', true);
  }

  if (action === 'auth_ok') {
    if (fromId !== entry.tgId && !isAdminId(fromId)) {
      return answer('Подтвердить может только владелец ID или админ', true);
    }
    entry.status = 'approved';
    if (!entry.sessionToken) issueSession(entry);
    await answer('Вход подтверждён!');
    await tgApi('editMessageText', {
      chat_id: cb.message.chat.id,
      message_id: cb.message.message_id,
      text: `✅ *Вход подтверждён* для ID \`${entry.tgId}\` (код \`${code}\`).`,
      parse_mode: 'Markdown',
    });
    return;
  }

  if (action === 'auth_no') {
    if (fromId !== entry.tgId && !isAdminId(fromId)) {
      return answer('Отклонить может только владелец ID или админ', true);
    }
    entry.status = 'rejected';
    await answer('Вход отклонён');
    await tgApi('editMessageText', {
      chat_id: cb.message.chat.id,
      message_id: cb.message.message_id,
      text: `❌ *Вход отклонён* для ID \`${entry.tgId}\` (код \`${code}\`).`,
      parse_mode: 'Markdown',
    });
    return;
  }

  if (action === 'gift_menu') {
    if (!isAdminId(fromId)) return answer('Только админ @twiliksist может деплоить подарки', true);
    return answer('Откройте раздел «Админка → Деплой подарков» в tahengram', true);
  }

  if (action === 'admin_info') {
    if (!isAdminId(fromId)) return answer('Нет прав администратора', true);
    return answer(`Главный админ: @${ADMIN_USERNAME} (${ADMIN_TG_ID})`, true);
  }
}

function verifyCodeAndLogin(code) {
  cleanupExpired();
  const entry = pendingCodes.get(String(code || '').trim());
  if (!entry) return { ok: false, error: 'Код не найден или истёк' };
  if (entry.status !== 'approved') return { ok: false, error: 'Код ещё не подтверждён в боте' };
  const token = entry.sessionToken || issueSession(entry);
  pendingCodes.delete(String(code).trim());
  return {
    ok: true,
    token,
    tgId: entry.tgId,
    username: entry.username,
    isAdmin: isAdminId(entry.tgId),
  };
}

function getSession(token) {
  cleanupExpired();
  if (!token) return null;
  return sessions.get(String(token)) || null;
}

module.exports = {
  ADMIN_TG_ID,
  ADMIN_USERNAME,
  isAdminId,
  createAuthChallenge,
  sendLoginCode,
  handleWebhookUpdate,
  verifyCodeAndLogin,
  getSession,
};
