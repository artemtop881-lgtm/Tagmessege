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
  const code = crypto.randomInt(100000, 999999).toString();
  const now = Date.now();
  const record = {
    code,
    tgId: tgId ? String(tgId) : null,
    username: username ? String(username).replace(/^@/, '') : null,
    createdAt: now,
    expiresAt: now + 5 * 60 * 1000,
    status: 'pending',
  };
  pendingCodes.set(code, record);
  return record;
}

function verifyCode(code, tgId, username) {
  cleanupExpired();
  const rec = pendingCodes.get(String(code || '').trim());
  if (!rec) return { ok: false, error: 'Код не найден или просрочен' };
  if (rec.expiresAt < Date.now()) {
    pendingCodes.delete(rec.code);
    return { ok: false, error: 'Срок действия кода истёк' };
  }
  const cleanTgId = String(tgId || '').trim();
  const cleanUser = String(username || '').replace(/^@/, '').trim();
  rec.tgId = cleanTgId || rec.tgId;
  rec.username = cleanUser || rec.username;
  rec.status = 'verified';

  const token = crypto.randomBytes(32).toString('hex');
  const isAdmin = isAdminId(rec.tgId);
  const session = {
    token,
    tgId: rec.tgId,
    username: rec.username || (isAdmin ? ADMIN_USERNAME : ''),
    isAdmin,
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  sessions.set(token, session);
  return { ok: true, session };
}

function getChallengeStatus(code) {
  cleanupExpired();
  const rec = pendingCodes.get(String(code || '').trim());
  if (!rec) return null;
  return {
    code: rec.code,
    status: rec.status,
    expiresAt: rec.expiresAt,
    tgId: rec.tgId,
    username: rec.username,
  };
}

function getSession(token) {
  cleanupExpired();
  if (!token) return null;
  const sess = sessions.get(String(token).trim());
  if (!sess) return null;
  if (sess.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return sess;
}

module.exports = {
  ADMIN_TG_ID,
  ADMIN_USERNAME,
  BOT_TOKEN,
  isAdminId,
  createAuthChallenge,
  verifyCode,
  getChallengeStatus,
  getSession,
};
