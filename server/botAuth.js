'use strict';
// Регистрация и вход через Telegram-бота. Токен берётся ТОЛЬКО из переменной окружения BOT_TOKEN.
const crypto = require('crypto');
const db = require('./db');

const BOT_TOKEN = process.env.BOT_TOKEN || '';
const ADMIN_TG_ID = String(process.env.ADMIN_TG_ID || '8685882137');
const PUBLIC_URL = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
const WEBHOOK_SECRET = BOT_TOKEN ? crypto.createHash('sha256').update('webhook:' + BOT_TOKEN).digest('hex') : '';
const SESSION_TTL = 90 * 24 * 3600 * 1000;
const PENDING_TTL = 5 * 60 * 1000;
const pending = new Map(); // code (из ссылки) -> { nonceHash, match, device, from, status, exp }
let botName = '';

const rnd = n => crypto.randomBytes(n).toString('hex');
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const isAdminId = id => !!ADMIN_TG_ID && String(id) === ADMIN_TG_ID;
const cleanup = () => { const now = Date.now(); for (const [k, v] of pending) if (v.exp < now) pending.delete(k); };

async function tg(method, payload) {
  const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload || {}) });
  return r.json();
}
async function botUsername() {
  if (botName) return botName;
  const r = await tg('getMe');
  if (!r.ok) throw new Error('Telegram не принял BOT_TOKEN');
  return (botName = r.result.username);
}

/** Создаёт пользователя по данным Telegram (это и есть регистрация). */
async function ensureUser(from) {
  const id = 'tg-' + from.id;
  const users = db.read('users');
  if (!users[id]) {
    const taken = un => Object.values(users).some(u => String(u.username).toLowerCase() === un.toLowerCase());
    let username = String(from.username || '').replace(/[^\w]/g, '');
    if (username.length < 3 || taken(username)) username = 'user' + from.id;
    const name = [from.first_name, from.last_name].filter(Boolean).join(' ').slice(0, 60) || username;
    users[id] = { id, tgId: String(from.id), name, username, bio: '', avatar: null, theme: 'ios27', version: '27.3 iOS', state: { bio: '', avatarImg: null, profile: { bio: '', avatarImg: null }, balance: 1000, myGifts: [] }, blocked: [], createdAt: Date.now() };
    await db.write('users', users);
  }
  return users[id];
}
async function createSession(uid, device) {
  const token = 'tg_' + rnd(32);
  await db.update('sessions', s => {
    const now = Date.now();
    for (const k of Object.keys(s)) if (now - s[k].last > SESSION_TTL) delete s[k];
    s[sha(token)] = { uid, device: String(device || 'Устройство').slice(0, 80), created: now, last: now };
  });
  return token;
}

async function startLogin(device) {
  cleanup();
  if (pending.size > 500) throw new Error('Слишком много попыток входа, подожди пару минут');
  const bot = await botUsername();
  const code = rnd(16), nonce = rnd(32), match = String(crypto.randomInt(10, 100));
  pending.set(code, { nonceHash: sha(nonce), match, device, from: null, status: 'pending', exp: Date.now() + PENDING_TTL });
  return { nonce, match, bot, link: `https://t.me/${bot}?start=${code}` };
}
async function checkLogin(nonce) {
  cleanup();
  const h = sha(nonce);
  for (const [code, e] of pending) {
    if (e.nonceHash !== h) continue;
    if (e.status === 'pending') return { status: 'pending' };
    pending.delete(code); // ответ выдаётся один раз
    if (e.status !== 'approved') return { status: 'rejected' };
    const u = await ensureUser(e.from);
    return { status: 'ok', token: await createSession(u.id, e.device), uid: u.id };
  }
  return { status: 'expired' };
}

/** Telegram Mini App: проверка подписи initData по официальной схеме. */
function verifyWebApp(initData) {
  if (!BOT_TOKEN || !initData) return null;
  const p = new URLSearchParams(String(initData));
  const hash = p.get('hash') || ''; p.delete('hash');
  if (!/^[a-f0-9]{64}$/.test(hash)) return null;
  const check = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const key = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calc = crypto.createHmac('sha256', key).update(check).digest();
  if (!crypto.timingSafeEqual(calc, Buffer.from(hash, 'hex'))) return null;
  if (Date.now() / 1000 - Number(p.get('auth_date') || 0) > 86400) return null;
  try { const u = JSON.parse(p.get('user')); return u && u.id ? u : null; } catch (e) { return null; }
}

async function handleUpdate(up) {
  cleanup();
  const msg = up && up.message;
  if (msg && msg.text && msg.chat.type === 'private') {
    const m = /^\/start(?:\s+([a-f0-9]{32}))?$/.exec(msg.text.trim());
    if (!m) return;
    if (!m[1]) {
      const kb = PUBLIC_URL.startsWith('https://') ? { inline_keyboard: [[{ text: '🚀 Открыть tagengram', web_app: { url: PUBLIC_URL } }]] } : undefined;
      return tg('sendMessage', { chat_id: msg.chat.id, text: 'Это бот tagengram. Открой мессенджер кнопкой ниже или нажми «Войти через Telegram» в приложении.', reply_markup: kb });
    }
    const e = pending.get(m[1]);
    if (!e || e.status !== 'pending') return tg('sendMessage', { chat_id: msg.chat.id, text: 'Ссылка устарела. Нажми «Войти через Telegram» в приложении ещё раз.' });
    if (e.from && e.from.id !== msg.from.id) return;
    e.from = msg.from;
    return tg('sendMessage', {
      chat_id: msg.chat.id,
      text: `Вход в tagengram\nУстройство: ${e.device}\nКод на экране: ${e.match}\n\nПодтверждай, только если ты сам сейчас нажал «Войти» и видишь этот же код.`,
      reply_markup: { inline_keyboard: [[{ text: '✅ Это я', callback_data: 'ok:' + m[1] }, { text: '❌ Нет', callback_data: 'no:' + m[1] }]] }
    });
  }
  const cb = up && up.callback_query;
  if (!cb) return;
  const [act, code] = String(cb.data || '').split(':');
  const e = pending.get(code);
  // подтвердить может только тот, кто открыл ссылку
  if (!e || !e.from || e.from.id !== cb.from.id) return tg('answerCallbackQuery', { callback_query_id: cb.id, text: 'Запрос не найден или устарел', show_alert: true });
  e.status = act === 'ok' ? 'approved' : 'rejected';
  await tg('answerCallbackQuery', { callback_query_id: cb.id, text: act === 'ok' ? 'Готово' : 'Отклонено' });
  return tg('editMessageText', { chat_id: cb.message.chat.id, message_id: cb.message.message_id, text: act === 'ok' ? '✅ Вход подтверждён. Вернись в приложение.' : '❌ Вход отклонён.' });
}

async function setup() {
  if (!BOT_TOKEN) return console.warn('BOT_TOKEN не задан: вход через Telegram выключен');
  try {
    if (PUBLIC_URL.startsWith('https://')) {
      const r = await tg('setWebhook', { url: PUBLIC_URL + '/api/bot/webhook', secret_token: WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
      console.log(r.ok ? 'Вебхук бота установлен' : 'setWebhook: ' + r.description);
    } else if (process.env.BOT_POLLING === '1') {
      let offset = 0;
      (async () => { for (;;) { try { const r = await tg('getUpdates', { offset, timeout: 25 }); if (!r.ok) throw new Error(r.description); for (const u of r.result) { offset = u.update_id + 1; await handleUpdate(u); } } catch (err) { console.error('polling:', err.message); await new Promise(s => setTimeout(s, 5000)); } } })();
    } else console.warn('Нет PUBLIC_URL/RENDER_EXTERNAL_URL: для локального запуска задай BOT_POLLING=1');
  } catch (err) { console.error('Бот:', err.message); }
}

module.exports = { BOT_TOKEN, WEBHOOK_SECRET, SESSION_TTL, sha, isAdminId, botUsername, startLogin, checkLogin, verifyWebApp, ensureUser, createSession, handleUpdate, setup };
