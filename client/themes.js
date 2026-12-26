/* Темы и «версии клиента». Токены оформления лежат в styles.css, здесь — список, подписи и экран выбора. */
(function () {
  const THEMES = [
    { id: 'gold', label: 'Золото', icon: '✨', title: 'Gold' },
    { id: 'oled', label: 'OLED', icon: '🌑', title: 'Pure OLED' },
    { id: 'emerald', label: 'Неон', icon: '💚', title: 'OLED Emerald' },
    { id: 'dark', label: 'Dark', icon: '🌆', title: 'Dark' },
    { id: 'glass', label: 'Glass', icon: '🫧', title: 'Liquid Glass' },
    { id: 'winter', label: 'Зима', icon: '❄️', title: 'Winter / Snow' },
    { id: 'light', label: 'Light', icon: '☀️', title: 'Light' }
  ];
  const VERSIONS = [
    { id: '13.1.1 OLED', theme: 'oled', badge: 'tagengram 13.1.1 (72379)' },
    { id: 'Glass Edition', theme: 'glass', badge: 'tagengram Glass Edition (72380)' },
    { id: 'Winter Pack', theme: 'winter', badge: 'tagengram Winter Pack (72381)' }
  ];
  const label = id => (THEMES.find(t => t.id === id) || THEMES[0]).label;
  const version = id => VERSIONS.find(v => v.id === id);

  function apply(st) {
    const v = version(st.version) || VERSIONS[0];
    const n = document.getElementById('verNote');
    if (n) n.textContent = v.badge;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--bg-app').trim() || '#000000';
    document.querySelectorAll('#themeList [data-pick-theme]').forEach(b => b.classList.toggle('on', b.dataset.pickTheme === st.theme));
    document.querySelectorAll('#themeList [data-pick-version]').forEach(b => b.classList.toggle('on', b.dataset.pickVersion === st.version));
  }

  function render() {
    const box = document.getElementById('themeList'); if (!box) return;
    box.innerHTML =
      '<div class="th-sec">Тема</div><div class="th-grid">' +
      THEMES.map(t => `<button class="btn-primary" data-pick-theme="${t.id}">${t.icon} ${t.title}</button>`).join('') + '</div>' +
      '<div class="th-sec">Версия клиента</div><div class="th-grid">' +
      VERSIONS.map(v => `<button class="btn-primary" data-pick-version="${v.id}">${v.id}</button>`).join('') + '</div>' +
      '<div class="th-sec">Снегопад (тема «Зима»)</div><label class="th-snow"><span>реже</span><input type="range" id="snowRange" min="0" max="160" step="10"><span>гуще</span></label>' +
      '<div class="th-sec">Вид чата</div><button class="btn-primary" id="styleBtn"></button><div class="th-sec">Анимации</div><button class="btn-primary" id="animBtn"></button><div class="th-sec">Данные</div><button class="btn-primary" id="exportBtn">⬇ Скачать резервную копию (JSON)</button>';
    const r = document.getElementById('snowRange');
    r.value = (window.TG_STATE && TG_STATE().snow) ?? 60;
    r.oninput = () => { const st = TG_STATE(); st.snow = Number(r.value); TG_SAVE(); window.dispatchEvent(new Event('resize')); };
    const sb = document.getElementById('styleBtn'), setS = () => { const cl = TG_STATE().chatStyle === 'claude'; sb.textContent = cl ? '💬 Вид чата: как в Claude' : '✈️ Вид чата: как в Telegram'; document.getElementById('chatScreen').classList.toggle('chat-claude', cl); };
    sb.onclick = () => { const st = TG_STATE(); st.chatStyle = st.chatStyle === 'claude' ? 'tg' : 'claude'; TG_SAVE(); setS(); }; setS();
    const ab = document.getElementById('animBtn'), setA = () => { const on = TG_STATE().anim !== false; ab.textContent = on ? '✨ Анимации включены' : '⏸ Анимации выключены'; document.documentElement.classList.toggle('no-anim', !on); };
    ab.onclick = () => { const st = TG_STATE(); st.anim = st.anim === false; TG_SAVE(); setA(); }; setA();
    document.getElementById('exportBtn').onclick = () => window.TG_SYNC && TG_SYNC.exportMine();
    if (window.TG_STATE) apply(TG_STATE());
  }

  window.TG_THEMES = { list: THEMES, versions: VERSIONS, label, version, apply };
  // app.js грузится позже, поэтому рисуем список при открытии окна тем
  document.addEventListener('click', e => { if (e.target.closest('#openThemeBtn, [data-open-theme], #themeRow')) setTimeout(render, 0); }, true);
  new MutationObserver(recs => { if (!recs.some(r => r.target.id === 'themeModal')) return; const m = document.getElementById('themeModal'); if (m.classList.contains('open')) render(); })
    .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
})();
