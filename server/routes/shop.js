'use strict';
const router = require('express').Router();
const crypto = require('crypto');
const db = require('../db');
const { user } = require('../auth');

router.use(user);

const PLANS = {
  annual: { id: 'annual', label: 'Ежегодно', stars: 1800, demoStars: 250, days: 365 },
  monthly: { id: 'monthly', label: 'Ежемесячно', stars: 250, demoStars: 250, days: 30 },
};

const CATALOG = [
  { id: 'snake_box_100', title: 'Snake Box', price: 100, collection: 'Telegram Gifts', rarity: 'common' },
  { id: 'snake_box_150', title: 'Snake Box', price: 150, collection: 'Telegram Gifts', rarity: 'rare' },
  { id: 'neon_vault', title: 'Neon Vault', price: 400, collection: 'Vault', rarity: 'epic' },
  { id: 'winter_relics', title: 'Winter Relics', price: 150, collection: 'Winter', rarity: 'rare' },
  { id: 'heart_box', title: 'Heart Box', price: 90, collection: 'Love', rarity: 'common' },
  { id: 'plush_bear', title: 'Plush Bear', price: 95, collection: 'Classic', rarity: 'common' },
  { id: 'red_rose', title: 'Red Rose', price: 110, collection: 'Classic', rarity: 'common' },
  { id: 'cake', title: 'Cake', price: 140, collection: 'Party', rarity: 'rare' },
  { id: 'rocket', title: 'Rocket', price: 250, collection: 'Space', rarity: 'epic' },
];

function ensureWallet(u) {
  u.state = u.state && typeof u.state === 'object' ? u.state : {};
  if (typeof u.state.balance !== 'number' || !Number.isFinite(u.state.balance)) u.state.balance = 1000;
  if (!Array.isArray(u.state.myGifts)) u.state.myGifts = [];
  if (!Array.isArray(u.state.wear)) u.state.wear = [];
  return u.state;
}

router.get('/wallet', (req, res) => {
  const users = db.read('users');
  const u = users[req.uid] || req.user;
  const st = ensureWallet(u);
  res.json({ ok: true, balance: st.balance, premium: !!st.premium, premiumUntil: st.premiumUntil || 0, plan: st.premiumPlan || null });
});

router.post('/pay/stars', async (req, res) => {
  const amount = Math.max(1, Math.min(100000, Math.floor(Number((req.body || {}).stars) || 0)));
  if (!amount) return res.status(400).json({ error: 'Неверная сумма звёзд' });
  const result = await db.update('users', users => {
    const u = users[req.uid];
    if (!u) return { error: 'Пользователь не найден' };
    const st = ensureWallet(u);
    st.balance += amount;
    return { ok: true, balance: st.balance, added: amount, premium: !!st.premium };
  });
  if (result && result.error) return res.status(400).json(result);
  res.json(result);
});

router.get('/shop/catalog', (req, res) => {
  const custom = db.read('custom-gifts') || [];
  const merged = [...CATALOG];
  for (const g of custom) {
    if (!merged.some(x => x.id === g.giftId)) {
      merged.push({ id: g.giftId, title: g.title || g.giftId, price: Number(g.price) || 50, collection: 'Custom', rarity: 'rare' });
    }
  }
  res.json(merged);
});

router.post('/shop/premium', async (req, res) => {
  const planKey = String((req.body || {}).plan || 'annual');
  const plan = PLANS[planKey] || PLANS.annual;
  const useDemo = !!(req.body && req.body.demo);
  const price = useDemo ? plan.demoStars : plan.stars;

  const result = await db.update('users', users => {
    const u = users[req.uid];
    if (!u) return { error: 'Пользователь не найден' };
    const st = ensureWallet(u);
    if (st.balance < price) return { error: 'Недостаточно tagenStars', balance: st.balance, required: price };
    st.balance -= price;
    const now = Date.now();
    const baseTs = Math.max(now, Number(st.premiumUntil) || 0);
    st.premium = true;
    st.premiumPlan = plan.id;
    st.premiumUntil = baseTs + plan.days * 86400 * 1000;
    return { ok: true, balance: st.balance, premium: true, premiumPlan: plan.id, premiumUntil: st.premiumUntil };
  });
  if (result && result.error) return res.status(400).json(result);
  res.json(result);
});

router.post('/shop/buy', async (req, res) => {
  const b = req.body || {};
  const giftId = String(b.giftId || b.id || 'gift').slice(0, 60);
  const title = String(b.title || b.name || giftId).slice(0, 80);
  const item = CATALOG.find(x => x.id === giftId);
  const price = Math.max(0, Math.min(100000, Number(b.price != null ? b.price : (item ? item.price : 50)) || 0));

  const result = await db.update('users', users => {
    const u = users[req.uid];
    if (!u) return { error: 'Пользователь не найден' };
    const st = ensureWallet(u);
    if (st.balance < price) return { error: 'Недостаточно tagenStars', balance: st.balance, required: price };
    st.balance -= price;
    const gift = {
      uid: 'gf_' + crypto.randomBytes(6).toString('hex'),
      id: giftId,
      name: title,
      emoji: String(b.emoji || '🎁'),
      price,
      boughtAt: Date.now(),
      upgraded: false,
    };
    st.myGifts.unshift(gift);
    return { ok: true, balance: st.balance, gift };
  });
  if (result && result.error) return res.status(400).json(result);
  await db.update('gifts-history', list => {
    list.push({
      id: result.gift.uid,
      giftId,
      price,
      from: req.uid,
      to: req.uid,
      inProfile: true,
      ts: Date.now(),
    });
  });
  res.json(result);
});

router.post('/shop/upgrade', async (req, res) => {
  const uid = String((req.body || {}).uid || '');
  const cost = 50;
  const result = await db.update('users', users => {
    const u = users[req.uid];
    if (!u) return { error: 'Пользователь не найден' };
    const st = ensureWallet(u);
    const idx = st.myGifts.findIndex(g => g.uid === uid || g.id === uid);
    if (idx === -1) return { error: 'Подарок не найден' };
    if (st.balance < cost) return { error: 'Недостаточно tagenStars', balance: st.balance, required: cost };
    st.balance -= cost;
    const g = Object.assign({}, st.myGifts[idx], {
      upgraded: true,
      rarity: 'collectible',
      edition: '#' + (100 + Math.floor(Math.random() * 899)),
      upgradedAt: Date.now(),
    });
    st.myGifts[idx] = g;
    return { ok: true, balance: st.balance, gift: g };
  });
  if (result && result.error) return res.status(400).json(result);
  res.json(result);
});

module.exports = router;
