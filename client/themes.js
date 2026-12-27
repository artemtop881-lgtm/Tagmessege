/* Темы, живое превью как в iOS/Telegram, свои обои и версии клиента. Без эмодзи — только SVG-иконки. */
(function () {
  const ic = n => (window.TG_ICON ? window.TG_ICON(n) : '');
  const THEMES = [
    { id: 'ios27',   label: 'iOS 27',   icon: 'ios27',   title: 'iOS 27 Glass', bg: 'linear-gradient(145deg,#0d1322,#1a2744)', inB: '#1e293b', outB: '#007aff', acc: '#0a84ff' },
    { id: 'gold',    label: 'Золото',   icon: 'gold',    title: 'Gold OLED',    bg: 'linear-gradient(145deg,#0a0804,#221a09)', inB: '#1f190e', outB: '#d4af37', acc: '#f5d061' },
    { id: 'oled',    label: 'OLED',     icon: 'oled',    title: 'Pure OLED',    bg: '#000000',                                 inB: '#161618', outB: '#0a84ff', acc: '#0a84ff' },
    { id: 'emerald', label: 'Неон',     icon: 'emerald', title: 'OLED Emerald', bg: 'linear-gradient(145deg,#030b08,#072318)', inB: '#0d261d', outB: '#10b981', acc: '#34d399' },
    { id: 'dark',    label: 'Dark',     icon: 'dark',    title: 'Night Blue',   bg: 'linear-gradient(145deg,#0f172a,#1e293b)', inB: '#1e293b', outB: '#3b82f6', acc: '#60a5fa' },
    { id: 'glass',   label: 'Glass',    icon: 'glass',   title: 'Liquid Glass', bg: 'linear-gradient(145deg,#181c2b,#2b2548)', inB: 'rgba(255,255,255,0.12)', outB: 'rgba(10,132,255,0.72)', acc: '#7dd3fc' },
    { id: 'winter',  label: 'Зима',     icon: 'winter',  title: 'Winter Snow',  bg: 'linear-gradient(145deg,#0b192c,#1e3a5f)', inB: '#1b314d', outB: '#38bdf8', acc: '#7dd3fc' },
    { id: 'light',   label: 'Light',    icon: 'light',   title: 'Day Classic',  bg: 'linear-gradient(145deg,#f2f2f7,#e5e5ea)', inB: '#ffffff', outB: '#007aff', acc: '#007aff' }
  ];
  const WALLPAPERS = [
    { id: 'default', name: 'Стандарт', css: '' },
    { id: 'aurora',  name: 'Северное сияние', css: 'radial-gradient(circle at 20% 20%, rgba(16,185,129,0.28), transparent 45%), radial-gradient(circle at 80% 70%, rgba(59,130,246,0.28), transparent 45%), #060913' },
    { id: 'sunset',  name: 'Закат iOS', css: 'linear-gradient(160deg, #1b1124 0%, #3d1c3c 45%, #172038 100%)' },
    { id: 'obsidian',name: 'Обсидиан', css: 'radial-gradient(circle at 50% 0%, #1c1f2b 0%, #050608 75%)' },
    { id: 'ice',     name: 'Арктика', css: 'linear-gradient(155deg, #0b192c 0%, #11324d 50%, #0a1420 100%)' }
  ];
  const VERSIONS = [
    { id: '13.1.1 OLED', theme: 'oled', badge: 'tagengram 13.1.1 (72379)' },
    { id: 'iOS 27 Glass', theme: 'ios27', badge: 'tagengram iOS 27 (72390)' },
    { id: 'Winter Pack', theme: 'winter', badge: 'tagengram Winter Pack (72381)' }
  ];
  const label = id => (THEMES.find(t => t.id === id) || THEMES[0]).label;
  const version = id => VERSIONS.find(v => v.id === id);

  function applyWallpaper(st) {
    const cs = document.getElementById('chatScreen');
    if (!cs) return;
    if (st.customWallpaper) {
      cs.style.backgroundImage = `url("${st.customWallpaper}")`;
      cs.style.backgroundSize = 'cover';
      cs.style.backgroundPosition = 'center';
    } else {
      const wp = WALLPAPERS.find(w => w.id === st.wallpaper) || WALLPAPERS[0];
      cs.style.background = wp.css || '';
      cs.style.backgroundImage = wp.css ? wp.css : '';
    }
  }

  function apply(st) {
    const v = version(st.version) || VERSIONS[0];
    const n = document.getElementById('verNote');
    if (n) n.textContent = v.badge;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--bg-app').trim() || '#000000';
    document.querySelectorAll('#themeList [data-pick-theme]').forEach(b => b.classList.toggle('on', b.dataset.pickTheme === st.theme));
    document.querySelectorAll('#themeList [data-pick-version]').forEach(b => b.classList.toggle('on', b.dataset.pickVersion === st.version));
    applyWallpaper(st);
  }

  function render() {
    const box = document.getElementById('themeList'); if (!box) return;
    const st = (window.TG_STATE && window.TG_STATE()) || {};
    box.innerHTML =
      '<div class="th-sec">Оформление чата (iOS)</div>' +
      '<div class="th-cards">' +
      THEMES.map(t =>
        `<button class="th-card ${st.theme === t.id ? 'on' : ''}" data-pick-theme="${t.id}" type="button">` +
          `<div class="th-preview" style="background:${t.bg}">` +
            `<div class="th-bubble in" style="background:${t.inB}"></div>` +
            `<div class="th-bubble out" style="background:${t.outB}"></div>` +
          `</div>` +
          `<div class="th-card-meta"><span class="th-card-ic" style="color:${t.acc}">${ic(t.icon)}</span><span class="th-card-title">${t.title}</span></div>` +
        `</button>`
      ).join('') +
      '</div>' +
      '<div class="th-sec">Обои для чатов</div>' +
      '<div class="th-grid">' +
      WALLPAPERS.map(w => `<button class="btn-primary th-wp-btn ${st.wallpaper === w.id && !st.customWallpaper ? 'on' : ''}" data-pick-wp="${w.id}" type="button">${ic('wallpaper')}<span>${w.name}</span></button>`).join('') +
      `<label class="btn-primary th-wp-btn" style="cursor:pointer">${ic('download')}<span>Свои обои</span><input type="file" id="wpFileInput" accept="image/*" hidden></label>` +
      '</div>' +
      '<div class="th-sec">Версия клиента</div><div class="th-grid">' +
      VERSIONS.map(v => `<button class="btn-primary" data-pick-version="${v.id}" type="button">${v.id}</button>`).join('') + '</div>' +
      '<div class="th-sec">Снегопад (тема «Зима»)</div><label class="th-snow"><span>Реже</span><input type="range" id="snowRange" min="0" max="160" step="10"><span>Гуще</span></label>' +
      '<div class="th-sec">Вид чата</div><button class="btn-primary" id="styleBtn" type="button"></button>' +
      '<div class="th-sec">Анимации</div><button class="btn-primary" id="animBtn" type="button"></button>' +
      '<div class="th-sec">Данные</div><button class="btn-primary" id="exportBtn" type="button">' + ic('download') + '<span>Скачать резервную копию (JSON)</span></button>';

    box.querySelectorAll('[data-pick-wp]').forEach(btn => {
      btn.onclick = () => {
        const s = TG_STATE();
        s.wallpaper = btn.dataset.pickWp;
        s.customWallpaper = '';
        TG_SAVE();
        applyWallpaper(s);
        render();
      };
    });
    const wpInput = document.getElementById('wpFileInput');
    if (wpInput) {
      wpInput.onchange = e => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const s = TG_STATE();
          s.customWallpaper = reader.result;
          TG_SAVE();
          applyWallpaper(s);
          render();
        };
        reader.readAsDataURL(file);
      };
    }

    const r = document.getElementById('snowRange');
    if (r) {
      r.value = (window.TG_STATE && TG_STATE().snow) ?? 60;
      r.oninput = () => { const s = TG_STATE(); s.snow = Number(r.value); TG_SAVE(); window.dispatchEvent(new Event('resize')); };
    }
    const sb = document.getElementById('styleBtn');
    const setS = () => {
      const cl = TG_STATE().chatStyle === 'claude';
      sb.innerHTML = `${ic('chat')}<span>${cl ? 'Вид чата: Карточки' : 'Вид чата: Как в Telegram'}</span>`;
      const cs = document.getElementById('chatScreen');
      if (cs) cs.classList.toggle('chat-claude', cl);
    };
    if (sb) { sb.onclick = () => { const s = TG_STATE(); s.chatStyle = s.chatStyle === 'claude' ? 'tg' : 'claude'; TG_SAVE(); setS(); }; setS(); }

    const ab = document.getElementById('animBtn');
    const setA = () => {
      const on = TG_STATE().anim !== false;
      ab.innerHTML = `${ic(on ? 'spark' : 'pause')}<span>${on ? 'Анимации включены' : 'Анимации выключены'}</span>`;
      document.documentElement.classList.toggle('no-anim', !on);
    };
    if (ab) { ab.onclick = () => { const s = TG_STATE(); s.anim = s.anim === false; TG_SAVE(); setA(); }; setA(); }

    const exp = document.getElementById('exportBtn');
    if (exp) exp.onclick = () => window.TG_SYNC && TG_SYNC.exportMine();
    if (window.TG_STATE) apply(TG_STATE());
  }

  window.TG_THEMES = { list: THEMES, versions: VERSIONS, wallpapers: WALLPAPERS, label, version, apply, applyWallpaper };
  document.addEventListener('click', e => { if (e.target.closest('#openThemeBtn, [data-open-theme], #themeRow')) setTimeout(render, 0); }, true);
  new MutationObserver(recs => {
    if (!recs.some(r => r.target.id === 'themeModal')) return;
    const m = document.getElementById('themeModal');
    if (m && m.classList.contains('open')) render();
  }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
})();
