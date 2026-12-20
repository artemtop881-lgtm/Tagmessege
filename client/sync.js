/* Связь клиента с сервером: идентификатор, состояние, загрузка файлов. Без сервера приложение работает на localStorage. */
(function () {
  const tgUser = window.Telegram && Telegram.WebApp && Telegram.WebApp.initDataUnsafe && Telegram.WebApp.initDataUnsafe.user;
  try {
    const W = window.Telegram && Telegram.WebApp;
    if (W) {
      W.ready(); W.expand();
      try { W.requestFullscreen && W.requestFullscreen(); W.disableVerticalSwipes && W.disableVerticalSwipes(); W.setHeaderColor && W.setHeaderColor('#000000'); } catch (e) {}
      const inset = () => { const a = W.safeAreaInset || {}, c = W.contentSafeAreaInset || {}; document.documentElement.style.setProperty('--tg-top', ((a.top || 0) + (c.top || 0)) + 'px'); };
      inset(); ['safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged'].forEach(ev => W.onEvent && W.onEvent(ev, inset));
    }
  } catch (e) {}
  const rnd = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2, 10));
  let uid = tgUser ? 'tg-' + tgUser.id : localStorage.getItem('tg_uid');
  if (!uid) { uid = 'u-' + rnd(); try { localStorage.setItem('tg_uid', uid); } catch (e) {} }
  const base = (localStorage.getItem('tg_api_base') || '').replace(/\/$/, '');
  const H = { 'Content-Type': 'application/json', 'x-user-id': uid };
  const api = (path, opt = {}) => fetch(base + path, Object.assign({ headers: H }, opt)).then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)));
  let timer;
  window.TG_SYNC = {
    uid, api,
    boot: () => api('/api/state').then(j => (j && j.state) || null).catch(() => null),
    push(st) {
      clearTimeout(timer);
      timer = setTimeout(() => api('/api/state', { method: 'PUT', body: JSON.stringify({ state: Object.assign({}, st, { chats: [] }) }) }).catch(() => {}), 700);
    },
    upload(file, kind) {
      return new Promise((ok, no) => {
        const r = new FileReader();
        r.onerror = no;
        r.onload = () => api('/api/upload', { method: 'POST', body: JSON.stringify({ kind, name: file.name, mime: file.type, data: r.result }) })
          .then(j => ok(base + j.url), no);
        r.readAsDataURL(file);
      });
    },
    exportMine() {
      api('/api/export').then(d => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
        a.download = 'tahengram-backup.json'; a.click();
      });
    }
  };
})();
