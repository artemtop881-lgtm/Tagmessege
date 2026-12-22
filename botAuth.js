'use strict';

const ADMIN_ID = String(process.env.ADMIN_ID || '8685882137');
const ADMIN_USERNAME = String(process.env.ADMIN_USERNAME || 'twiliksist');

function isAdminId(id) {
  if (!id) return false;
  const normalized = String(id).trim();
  const extraIds = String(process.env.ADMIN_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return normalized === ADMIN_ID || extraIds.includes(normalized);
}

function getSession(token) {
  if (!token) return null;
  // Заглушка для сессий бота: при необходимости замените на реальную проверку токена/БД.
  const sessionToken = String(token).trim();
  if (!sessionToken) return null;
  if (process.env.BOT_SESSION_TOKEN && sessionToken === process.env.BOT_SESSION_TOKEN) {
    return { userId: ADMIN_ID, isAdmin: true };
  }
  return null;
}

module.exports = {
  ADMIN_ID,
  ADMIN_USERNAME,
  isAdminId,
  getSession,
};
