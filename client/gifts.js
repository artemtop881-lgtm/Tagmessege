/* Подарки: каталог (иконки из gift-icons.js), редкость модели/фона/узора и «рулетка».
   window.GIFT_CATALOG — для магазина, window.TG_GIFTS — помощники для карточек и рулетки. */
(function () {
  const ICONS = () => window.GIFT_ICONS || {};
  // иконка, id, название, цена, акцент
  const T = [
    ['m_29','snake1','Snake Box',100,'#7be098'],['m_2','snake2','Red Box',150,'#ef4444'],['c_crown','crown','Spartan Helm',400,'#fbbf24'],['c_snowglobe','orb','Snow Globe',150,'#38bdf8'],
    ['g_heart','heart','Heart Box',90,'#fb7185'],['g_bear','bear','Plush Bear',95,'#d6a46c'],['g_rose','rose','Red Rose',110,'#e11d48'],['g_cake','cake','Cake',140,'#f9a8d4'],
    ['g_rocket','rocket','Rocket',250,'#5eead4'],['g_cup','cup','Gold Cup',500,'#facc15'],['g_ring','ring','Ring',600,'#cbd5e1'],['g_diamond','diamond','Diamond',700,'#7dd3fc'],
    ['m_5','bouquet','Bouquet',120,'#f472b6'],['m_10','champ','Champagne',130,'#fde68a'],['m_14','dog','Cool Dog',160,'#f59e0b'],['m_20','flamingo','Flamingo',90,'#f472b6'],
    ['m_27','chick','Chick Box',100,'#60a5fa'],['m_33','crescent','Crescent',140,'#fcd34d'],['m_35','ginger','Gingerbread',80,'#d97706'],['m_41','jar','Candy Jar',70,'#fb7185'],
    ['m_42','book','Spell Book',150,'#b45309'],['m_52','belle','Glass Rose',300,'#ef4444'],['m_59','pumpkin','Pumpkin',100,'#f97316'],['m_62','witch','Witch Hat',110,'#a78bfa'],
    ['c_santa','santa','Santa Hat',120,'#ef4444'],['m_65','feather','Feather',60,'#38bdf8'],['m_70','bells','Bells',80,'#f59e0b'],['m_77','y2025','2025',200,'#a78bfa'],
    ['m_80','wreath','Wreath',90,'#22c55e'],['m_83','jack','Jack Box',170,'#c084fc'],['m_86','signet','Signet',350,'#fbbf24'],['m_91','watch','Gold Watch',450,'#22c55e'],
    ['m_92','skull','Skull',180,'#cbd5e1'],['m_93','crystal','Crystal',260,'#7dd3fc'],['m_94','car','Muscle Car',480,'#38bdf8'],['m_98','cat','Black Cat',120,'#e2e8f0'],
    ['m_99','perfume','Perfume',220,'#e5e7eb'],['m_100','lamp','Genie Lamp',320,'#fbbf24'],['m_103','statue','Gold Statue',550,'#facc15'],['c_lantern','lantern','Lantern',70,'#f59e0b']
  ];
  const EM = {snake1:'🐍',snake2:'🎁',crown:'⚔️',orb:'🔮',heart:'💝',bear:'🧸',rose:'🌹',cake:'🎂',rocket:'🚀',cup:'🏆',ring:'💍',diamond:'💎',bouquet:'💐',champ:'🍾',dog:'🐶',flamingo:'🦩',chick:'🐥',crescent:'🌙',ginger:'🍪',jar:'🍬',book:'📕',belle:'🥀',pumpkin:'🎃',witch:'🧙',santa:'🎅',feather:'🪶',bells:'🔔',y2025:'🎉',wreath:'🎄',jack:'🤡',signet:'👑',watch:'⌚',skull:'💀',crystal:'🔷',car:'🚗',cat:'🐈‍⬛',perfume:'🧴',lamp:'🪔',statue:'🥇',lantern:'🏮'};
  const catalog = T.map(([icon, id, collection, price, accent]) => ({ id, icon, collection, price, accent, emoji: EM[id] || '🎁' }));
  // название, шанс % (чем меньше — тем реже)
  const MODELS = [['Polka Dot',1.5],['Red Dash',3],['Neon Pulse',2],['Frost Glass',4],['Gold Leaf',0.8],['Classic',12],['Candy Stripe',5],['Holo',1.2]];
  const BACKDROPS = [['Onyx Black',1.5,'#3a3a40','#0d0d10'],['Emerald Night',2,'#1f7a5a','#04261d'],['Crimson Velvet',2.5,'#a31d3a','#2b0610'],['Polar Ice',3,'#7cc7ee','#1f5f8f'],['Amethyst',2,'#8b5cf6','#2a1262'],['Sunset',1.8,'#fb923c','#7c1d6f'],['Pine',4,'#3f8f5c','#10351f'],['Graphite',6,'#6b7280','#1f2937'],['Cobalt',3,'#3b82f6','#10286b'],['Rose Dust',2.2,'#f9a8d4','#9d174d']];
  const PATTERNS = [['Lion of Babylon',1.2,'🦁'],['Hazelnut',0.8,'🌰'],['Starlight',3,'✨'],['Snowflake',4,'❄️'],['Hearts',2.5,'💗'],['Moons',2,'🌙'],['Leaves',5,'🍃'],['Bolts',1.5,'⚡']];
  const pick = L => { const t = L.reduce((s, x) => s + x[1], 0); let r = Math.random() * t; for (const x of L) { if ((r -= x[1]) <= 0) return x; } return L[0]; };
  const fmt = n => '#' + Number(n).toLocaleString('en-US');
  const roll = () => { const supply = [1000, 2000, 4000, 5000][Math.random() * 4 | 0]; return { model: pick(MODELS), backdrop: pick(BACKDROPS), pattern: pick(PATTERNS), supply, num: 1 + (Math.random() * supply | 0) }; };
  const art = (g, px) => { const s = g && g.icon && ICONS()[g.icon]; return s ? `<img class="g-art" src="${s}" width="${px}" height="${px}" alt="" draggable="false">` : `<span style="font-size:${Math.round(px * .78)}px;line-height:1">${(g && g.emoji) || '🎁'}</span>`; };
  const isUp = x => !!(x && (x.upgraded || x.backdrop));
  const upgradeCost = x => Math.round(((x && x.price) || 100) * 0.6) + 50;
  const applyRoll = (gf, R) => Object.assign({}, gf, { upgraded: true, edition: fmt(R.num), model: R.model[0], backdrop: R.backdrop[0], pattern: R.pattern[0], roll: { m: R.model[1], b: R.backdrop[1], p: R.pattern[1], supply: R.supply } });
  const look = gf => {
    if (!isUp(gf)) { const a = (gf && gf.accent) || '#7a5cff'; return { plain: true, c1: a, c2: '#16161c', bg: `radial-gradient(circle at 50% 28%, ${a}66, #16161c 86%)`, pat: '', pe: '', mp: 0, bp: 0, pp: 0 }; }
    const b = BACKDROPS.find(x => x[0] === gf.backdrop) || BACKDROPS[0], p = PATTERNS.find(x => x[0] === gf.pattern) || PATTERNS[2], m = MODELS.find(x => x[0] === gf.model);
    return { c1: b[2], c2: b[3], bg: `radial-gradient(circle at 50% 30%, ${b[2]}, ${b[3]} 88%)`, pat: (p[2] + ' ').repeat(48), pe: p[2], mp: m ? m[1] : 5, bp: b[1], pp: p[1] };
  };
  window.GIFT_CATALOG = catalog;
  window.giftArt = art;
  window.TG_GIFTS = { MODELS, BACKDROPS, PATTERNS, roll, fmt, art, look, isUp, upgradeCost, applyRoll };
})();
