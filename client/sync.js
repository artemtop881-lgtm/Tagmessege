/* Связь с сервером: сессия после входа через бота, состояние, загрузка файлов. */
(function () {
  const W = window.Telegram && window.Telegram.WebApp;
  try {
    if (W && W.initData) {
      W.ready(); W.expand();
      try { W.requestFullscreen && W.requestFullscreen(); W.disableVerticalSwipes && W.disableVerticalSwipes(); W.setHeaderColor && W.setHeaderColor('#000000'); } catch (e) {}
      const inset = () => { const a = W.safeAreaInset || {}, c = W.contentSafeAreaInset || {}; document.documentElement.style.setProperty('--tg-top', ((a.top || 0) + (c.top || 0)) + 'px'); };
      inset(); ['safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged'].forEach(ev => W.onEvent && W.onEvent(ev, inset));
    }
  } catch (e) {}
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
  const base = (LS('tg_api_base') || '').replace(/\/$/, '');
  const headers = () => { const h = { 'Content-Type': 'application/json' }, t = LS('tg_session'); if (t) h['x-session-token'] = t; return h; };
  const api = (path, opt = {}) => fetch(base + path, Object.assign({ headers: headers() }, opt)).then(r => r.json().catch(() => ({})).then(j => {
    if (!r.ok) { const e = new Error(j.error || 'HTTP ' + r.status); e.status = r.status; throw e; }
    return j;
  }));
  let timer;
  window.TG_SYNC = {
    base, api, LS,
    get uid() { return LS('tg_uid') || ''; },
    token: () => LS('tg_session'),
    initData: () => (W && W.initData) || '',
    setSession(token, uid) {
      // другой аккаунт на этом устройстве начинает с чистого состояния
      if (LS('tg_last_uid') && LS('tg_last_uid') !== uid) LS('tahengram_v4_clean', null);
      LS('tg_last_uid', uid); LS('tg_session', token); LS('tg_uid', uid);
    },
    clearSession() { LS('tg_session', null); LS('tg_uid', null); },
    boot: () => (LS('tg_session') ? api('/api/state').then(j => (j && j.state) || null).catch(() => null) : Promise.resolve(null)),
    push(st) {
      if (!LS('tg_session')) return;
      clearTimeout(timer);
      timer = setTimeout(() => api('/api/state', { method: 'PUT', body: JSON.stringify({ state: Object.assign({}, st, { chats: [] }) }) }).catch(() => {}), 700);
    },
    upload(file, kind) {
      return new Promise((ok, no) => {
        const r = new FileReader(); r.onerror = no;
        r.onload = () => api('/api/upload', { method: 'POST', body: JSON.stringify({ kind, name: file.name, mime: file.type, data: r.result }) }).then(j => ok(base + j.url), no);
        r.readAsDataURL(file);
      });
    },
    exportMine() {
      api('/api/export').then(d => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = 'tagengram-backup.json'; a.click(); }).catch(() => {});
    }
  };

  window.TG_SYNC_PROFILE = async function syncTelegramProfile() {
    try {
      const W = window.Telegram && window.Telegram.WebApp;
      const u = W && W.initDataUnsafe && W.initDataUnsafe.user;
      if (!u || !window.TG_SYNC || !window.TG_SYNC.token()) return;
      const name = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
      const payload = {};
      if (name) payload.name = name;
      if (u.username) payload.username = u.username;
      if (Object.keys(payload).length) {
        await window.TG_SYNC.api('/api/users/me', { method: 'PATCH', body: JSON.stringify(payload) }).catch(() => {});
      }
    } catch (_) {}
  };
})();
