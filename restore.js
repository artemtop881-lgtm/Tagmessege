// Запускается server.js ПЕРЕД чтением базы: если db.json нет (свежий деплой на Render), скачивает последний бэкап из Telegram.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const TOKEN = process.env.BOT_TOKEN, CHAT = process.env.BACKUP_CHAT_ID, DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
(async () => {
  if (!TOKEN || !CHAT) return;
  const api = async (m, b) => (await fetch('https://api.telegram.org/bot' + TOKEN + '/' + m, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}), signal: AbortSignal.timeout(20000) })).json();
  const c = await api('getChat', { chat_id: CHAT });
  const doc = c.ok && c.result.pinned_message && c.result.pinned_message.document;
  if (!doc) return console.log('[restore] бэкап не найден (закреплённого файла нет)');
  const f = await api('getFile', { file_id: doc.file_id });
  if (!f.ok) return console.log('[restore] getFile:', f.description);
  const r = await fetch('https://api.telegram.org/file/bot' + TOKEN + '/' + f.result.file_path, { signal: AbortSignal.timeout(60000) });
  let buf = Buffer.from(await r.arrayBuffer()); try { buf = zlib.gunzipSync(buf); } catch (e) {}
  const j = JSON.parse(buf.toString('utf8')); if (!j.users) return console.log('[restore] файл бэкапа повреждён');
  fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, 'db.json'), buf);
  console.log('[restore] база восстановлена из Telegram: пользователей', Object.keys(j.users).length, ', сообщений', (j.msgs || []).length);
})().catch(e => console.log('[restore] ошибка:', e.message));
