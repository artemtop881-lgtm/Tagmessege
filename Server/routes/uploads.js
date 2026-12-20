'use strict';
const router = require('express').Router();
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('../db');
const { user } = require('../auth');
router.use(user);

// SVG и HTML намеренно запрещены: через них можно внедрить скрипт
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/x-aac': 'aac', 'audio/ogg': 'ogg', 'audio/opus': 'opus',
  'audio/webm': 'webm', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/flac': 'flac', 'audio/x-flac': 'flac',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
// вид файла -> [макс. размер, обязательный тип]
const KIND = { avatar: [3e6, 'image'], gift: [2e6, 'image'], photo: [8e6, 'image'], voice: [8e6, 'audio'], audio: [15e6, 'audio'], video: [22e6, 'video'], circle: [12e6, 'video'], media: [15e6, null] };
const MAGIC = { jpg: b => b[0] === 0xff && b[1] === 0xd8, png: b => b.slice(1, 4).toString() === 'PNG', gif: b => b.slice(0, 3).toString() === 'GIF', webp: b => b.slice(8, 12).toString() === 'WEBP' };

router.post('/upload', async (req, res) => {
  const b = req.body || {}, kind = KIND[b.kind] ? b.kind : null;
  if (!kind) return res.status(400).json({ error: 'kind: avatar | photo | voice | audio | video | circle | media' });
  const m = /^data:([\w.+\/-]+)(?:;[^;,]*)*;base64,([A-Za-z0-9+\/=]+)$/.exec(String(b.data || ''));
  if (!m) return res.status(400).json({ error: 'Ожидается data URL в base64' });
  const mime = m[1].toLowerCase(), ext = EXT[mime];
  if (!ext) return res.status(415).json({ error: 'Тип файла не разрешён: ' + mime });
  const need = KIND[kind][1];
  if (need && !mime.startsWith(need + '/')) return res.status(415).json({ error: 'Для этого вида нужен тип: ' + need });
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > KIND[kind][0]) return res.status(413).json({ error: 'Файл больше ' + Math.round(KIND[kind][0] / 1e6) + ' МБ' });
  if (MAGIC[ext] && !MAGIC[ext](buf)) return res.status(415).json({ error: 'Содержимое не похоже на ' + ext });
  const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32);
  const rel = `/uploads/${kind}/${hash}.${ext}`;
  const file = path.join(db.DATA_DIR, rel);
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) {
    const tmp = file + '.tmp';
    await fs.promises.writeFile(tmp, buf); await fs.promises.rename(tmp, file);
  }
  await db.update('uploads-index', l => {
    if (!l.some(x => x.url === rel && x.owner === req.uid))
      l.push({ url: rel, kind, mime, size: buf.length, owner: req.uid, name: String(b.name || '').slice(0, 120), ts: Date.now() });
  });
  res.status(201).json({ url: rel, mime, size: buf.length });
});
router.get('/uploads', (req, res) => res.json(db.read('uploads-index').filter(x => x.owner === req.uid).slice(-200).reverse()));
module.exports = router;
