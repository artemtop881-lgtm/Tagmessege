use strict\';
const router = require('express').Router();
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('../db');
const { user } = require('../auth');
router.use(user);

// SVG и HTML намеренно запрещены: через них можно внедрить скрипт
const EXT = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/heic': 'jpg', 'image/heif': 'jpg',
  'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/x-aac': 'aac',
  'audio/ogg': 'ogg', 'audio/opus': 'opus', 'audio/webm': 'webm', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/flac': 'flac', 'audio/x-flac': 'flac',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/x-matroska': 'mkv', 'video/3gpp': '3gp', 'application/octet-stream': 'bin'
};
// вид файла -> [макс. размер, обязательный тип]
const KIND = {
  avatar: [8e6, 'image'],
  gift: [4e6, 'image'],
  photo: [15e6, 'image'],
  wallpaper: [15e6, 'image'],
  story: [50e6, null],
  sticker: [5e6, null],
  voice: [16e6, null],
  audio: [25e6, 'audio'],
  video: [50e6, null],
  circle: [32e6, null],
  media: [35e6, null]
};
const MAGIC = {
  jpg: b => b[0] === 0xff && b[1] === 0xd8,
  png: b => b.slice(1, 4).toString() === 'PNG',
  gif: b => b.slice(0, 3).toString() === 'GIF',
  webp: b => b.slice(8, 12).toString() === 'WEBP'
};

router.post('/upload', async (req, res) => {
  const b = req.body || {};
  const kind = KIND[b.kind] ? b.kind : 'media';
  const raw = String(b.data || '');
  // Поддержка data URL с параметрами вроде codecs=vp8,opus или пустого mime
  const m = /^data:([^;,]*)(?:;[^;,]*)*;base64,([\s\S]+)$/.exec(raw);
  if (!m) return res.status(400).json({ error: 'Ожидается data URL в base64' });

  let mime = (m[1] || b.mime || '').split(';')[0].trim().toLowerCase();
  if (!mime || mime === 'application/octet-stream') {
    if (kind === 'circle' || kind === 'video' || kind === 'story') mime = 'video/webm';
    else if (kind === 'voice' || kind === 'audio') mime = 'audio/webm';
    else mime = 'image/jpeg';
  }

  let ext = EXT[mime];
  if (!ext) {
    if (mime.startsWith('video/')) ext = 'webm';
    else if (mime.startsWith('audio/')) ext = 'webm';
    else if (mime.startsWith('image/')) ext = 'jpg';
    else return res.status(415).json({ error: 'Тип файла не разрешён: ' + mime });
  }

  const need = KIND[kind][1];
  if (need && !mime.startsWith(need + '/')) {
    return res.status(415).json({ error: 'Для этого вида нужен тип: ' + need });
  }

  const b64Clean = m[2].replace(/\s+/g, '');
  const buf = Buffer.from(b64Clean, 'base64');
  if (!buf.length) return res.status(400).json({ error: 'Пустой файл' });
  if (buf.length > KIND[kind][0]) return res.status(413).json({ error: 'Файл больше ' + Math.round(KIND[kind][0] / 1e6) + ' МБ' });
  if (MAGIC[ext] && !MAGIC[ext](buf)) {
    // для jpeg/heic fallback не валим запрос 415 если браузер прислал перекодированный поток
    if (ext !== 'jpg') return res.status(415).json({ error: 'Содержимое не похоже на ' + ext });
  }

  const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32);
  const rel = `/uploads/${kind}/${hash}.${ext}`;
  const file = path.join(db.DATA_DIR, rel);
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) {
    const tmp = file + '.tmp';
    await fs.promises.writeFile(tmp, buf);
    await fs.promises.rename(tmp, file);
  }
  await db.update('uploads-index', l => {
    if (!l.some(x => x.url === rel && x.owner === req.uid)) {
      l.push({ url: rel, kind, mime, size: buf.length, owner: req.uid, name: String(b.name || '').slice(0, 120), ts: Date.now() });
    }
  });
  res.status(201).json({ url: rel, mime, size: buf.length });
});

router.get('/uploads', (req, res) => res.json(db.read('uploads-index').filter(x => x.owner === req.uid).slice(-200).reverse()));
module.exports = router;
