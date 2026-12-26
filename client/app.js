    (function () {
      const KEY = 'tahengram_v4_clean';
      const SVG_ICONS = [
        { id: 'crown', svg: '<svg viewBox="0 0 24 24" width="17" height="17"><path fill="#fbbf24" d="M3 18h18l-2-10-4.5 4L12 5l-2.5 7L5 8l-2 10z"/></svg>' },
        { id: 'gem', svg: '<svg viewBox="0 0 24 24" width="17" height="17"><path fill="#7dd3fc" d="M12 2L4 9l8 13 8-13-8-7z"/></svg>' },
        { id: 'bolt', svg: '<svg viewBox="0 0 24 24" width="17" height="17"><path fill="#a78bfa" d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>' },
        { id: 'rose', svg: '<svg viewBox="0 0 24 24" width="17" height="17"><path fill="#fb7185" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>' },
        { id: 'snow', svg: '<svg viewBox="0 0 24 24" width="17" height="17"><path stroke="#38d996" stroke-width="2.2" stroke-linecap="round" d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/></svg>' },
        { id: 'star', svg: '<svg viewBox="0 0 24 24" width="17" height="17"><path fill="#f59e0b" d="M12 2l2.9 6.3L22 9.2l-5 4.8 1.2 6.8L12 17.5 5.8 20.8 7 14 2 9.2l7.1-.9L12 2z"/></svg>' }
      ];
      const PROFILE_COLORS = ['#7be098', '#38d996', '#7dd3fc', '#a78bfa', '#fb7185', '#fbbf24'];
      const BANNER_GRADS = [
        'linear-gradient(125deg,#5e2724,#261010)',
        'linear-gradient(125deg,#1e3a8a,#0f172a)',
        'linear-gradient(125deg,#065f46,#022c22)',
        'linear-gradient(125deg,#6b21a8,#2e1065)',
        'linear-gradient(125deg,#9d174d,#3b0724)'
      ];
      const GIFTS = [
        { id: 'snake1', collection: 'Snake Box', edition: '#1,478', model: 'Polka Dot', backdrop: 'Onyx Black', pattern: 'Lion of Babylon', emoji: '🐍', price: 100, accent: '#d97706' },
        { id: 'snake2', collection: 'Snake Box', edition: '#3,813', model: 'Red Dash', backdrop: 'Onyx Black', pattern: 'Hazelnut', emoji: '🎁', price: 150, accent: '#ef4444' },
        { id: 'crown', collection: 'Neon Vault', edition: '#0,777', model: 'Cyber Gold', backdrop: 'Emerald Night', pattern: 'Starlight', emoji: '👑', price: 400, accent: '#38d996' },
        { id: 'orb', collection: 'Winter Relics', edition: '#2,026', model: 'Frost Glass', backdrop: 'Polar Ice', pattern: 'Snowflake', emoji: '🔮', price: 150, accent: '#38bdf8' }
      ];

      if (window.GIFT_CATALOG) window.GIFT_CATALOG.forEach(g => { const x = GIFTS.find(y => y.id === g.id); if (x) { x.icon = g.icon; x.emoji = x.emoji || g.emoji; } else GIFTS.push(g); });

      function makeDefault() {
        return {
          theme: 'gold',
          version: '13.1.1 OLED',
          snow: 60,
          balance: 500,
          premium: false,
          premIcon: 'crown',
          profileColor: '#e6c36d',
          bannerGrad: BANNER_GRADS[0],
          planPrice: 250,
          sound: true,
          pubTab: 'posts',
          txFilter: 'all',
          profile: {
            first: 'Гость',
            last: '',
            username: '',
            phone: '+1 (314) 986-2890',
            bio: '',
            avatarImg: null,
            avatarBg: 'linear-gradient(135deg,#7be098,#38bdf8)'
          },
          tracks: [
            { id: 't1', title: 'let me bleed', artist: 'Lil Peep & Nedarb', album: "Come Over When You're Sober, Pt. 1", src: null, cover: '🌹' },
            { id: 't2', title: 'ZakLilSteppr - My girl.m4a', artist: 'Неизвестен', album: 'tagengram Audio', src: null, cover: '♪' },
            { id: 't3', title: 'Already', artist: 'Kodak Black', album: 'Dying to Live', src: null, cover: '💿' },
            { id: 't4', title: 'Любимый цвет', artist: 'Noize MC', album: 'Выход в город', src: null, cover: '🎧' }
          ],
          trackIdx: 0,
          myGifts: [{ name: 'Неон-ёлка', emoji: '🎄', from: 'Tagup' }],
          archivedGifts: [],
          txs: [{ title: 'Tagup • Стартовый бонус', delta: '+500', time: 'сегодня' }],
          chats: []
        };
      }

      let st = (() => {
        try { return Object.assign(makeDefault(), window.TG_BOOT || JSON.parse(localStorage.getItem(KEY) || '{}')); }
        catch { return makeDefault(); }
      })();
      if (st.theme === 'snow') st.theme = 'winter';
      if (!st.v || st.v < 2) { st.chats = []; st.v = 2; }
      if (st.v < 3) { // убираем из профиля подарки, которые были отправлены другим
        const key = g => g.uid || (g.collection + '|' + g.edition), ids = new Set();
        (st.chats || []).forEach(c => (c.msgs || []).forEach(m => { if (m.out && m.type === 'gift' && m.gift) ids.add(key(m.gift)); }));
        st.myGifts = (st.myGifts || []).filter(e => !(e.gift && ids.has(key(e.gift)))); st.wear = (st.wear || []).filter(g => !ids.has(key(g))); st.v = 3;
      }
      if (st.v < 4) { // убираем подставленные всем описание и username, включаем золотую тему
        if (st.profile) { if (String(st.profile.bio || '').includes('@Twilicasebot')) st.profile.bio = ''; if (st.profile.username === 'Twilikst') st.profile.username = ''; }
        st.theme = 'gold'; st.profileColor = '#e6c36d'; st.v = 4;
      }
      const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} if (window.TG_SYNC) TG_SYNC.push(st); };
      window.TG_STATE = () => st; window.TG_SAVE = save;
      var NET = { on: false, since: 0, busy: false }; var seenN = {};
      const SUB_IDLE = 'в сети · двойной тап ❤️';
      const PE = [['🔥','pe-pulse'],['💖','pe-beat'],['🌟','pe-spin'],['💎','pe-shine'],['👑','pe-bob'],['👻','pe-float'],['🚀','pe-bob'],['🍀','pe-spin'],['😺','pe-bob'],['🌙','pe-float'],['⚡','pe-pulse'],['❄️','pe-spin'],['🥳','pe-bob'],['🤩','pe-pulse'],['🥹','pe-float'],['🌞','pe-spin'],['🎄','pe-beat'],['🎁','pe-bob']];
      const EMO = Array.from('😀😁😂🤣😊😍😘😎🤔😴😭😡👍👎👏🙏💪🔥💔🎉⭐✨💯✅❌👀🙈🤝🍕☕⛄🎅🐍🔮');
      const peOf = ch => PE.find(p => p[0] === ch);
      const rich = t => esc(t).replace(/(^|[\s(])@([A-Za-z0-9_]{3,24})/g, '$1<a class="mention" data-mu="$2">@$2</a>').replace(/⟦(\S+?):(\d+)⟧/g, (_, ch, hue) => { const p = peOf(ch); return p ? `<span class="pemoji ${p[1]}" style="filter:hue-rotate(${hue}deg) saturate(1.5)">${ch}</span>` : ''; });
      const plain = t => String(t || '').replace(/⟦(\S+?):\d+⟧/g, '$1');
      const curChat = () => st.chats.find(x => x.id === curChatId);
      let xEdit = null, xCtxIdx = null, xRec = null, xHue = 0, xPress;

      const $ = id => document.getElementById(id);
      const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
      const nowHm = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

      let folder = 'all', curChatId = null, chosenGift = GIFTS[0].id, replyTo = null, inspectRef = null;
      let isPlaying = false, repeatMode = false, likedTracks = {}, synthTimer = null, audioCtx = null, simPos = 0;
      const audioEl = $('audioEngine');

      function toast(msg) {
        const t = $('toast'); t.textContent = msg; t.classList.add('show');
        clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2100);
      }

      function confetti() {
        const cv = $('confettiCanvas'), ctx = cv.getContext('2d');
        cv.width = cv.offsetWidth; cv.height = cv.offsetHeight;
        const colors = ['#7be098', '#38d996', '#7dd3fc', '#fbbf24', '#fb7185', '#a78bfa'];
        const parts = Array.from({ length: 70 }, () => ({
          x: cv.width * (0.2 + Math.random() * 0.6),
          y: cv.height * 0.35,
          vx: (Math.random() - 0.5) * 9,
          vy: -4 - Math.random() * 8,
          r: 3 + Math.random() * 4,
          col: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI
        }));
        let frame = 0;
        (function step() {
          ctx.clearRect(0, 0, cv.width, cv.height);
          parts.forEach(p => {
            p.x += p.vx; p.y += p.vy; p.vy += 0.28; p.rot += 0.12;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            ctx.fillStyle = p.col; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
            ctx.restore();
          });
          if (++frame < 75) requestAnimationFrame(step);
          else ctx.clearRect(0, 0, cv.width, cv.height);
        })();
      }

      function applyAppearance() {
        document.documentElement.setAttribute('data-theme', st.theme);
        document.documentElement.classList.toggle('no-anim', st.anim === false);
        $('chatScreen').classList.toggle('chat-claude', st.chatStyle === 'claude');
        document.documentElement.style.setProperty('--msg-fs', ({ s: '15px', m: '16.5px', l: '18.5px' })[(st.prefs && st.prefs.fs) || 'm']);
        if (st.accentCustom) document.documentElement.style.setProperty('--accent', st.profileColor); else document.documentElement.style.removeProperty('--accent');
        const hex = (st.profileColor || '#7be098').replace('#', '');
        const r = parseInt(hex.slice(0, 2), 16) || 123, g = parseInt(hex.slice(2, 4), 16) || 224, b = parseInt(hex.slice(4, 6), 16) || 152;
        document.documentElement.style.setProperty('--profile-tint', `rgba(${r},${g},${b},0.24)`);
        document.documentElement.style.setProperty('--banner-grad', st.bannerGrad);

        $('curThemeLbl').textContent = (window.TG_THEMES && TG_THEMES.label(st.theme)) || 'OLED';
        if (window.TG_THEMES) TG_THEMES.apply(st);
        Promise.resolve().then(applyCustomTheme);
        $('soundStateLbl').textContent = st.sound ? 'Вкл' : 'Выкл';
        $('profBalNum').textContent = st.balance;
        $('setStarsLbl').textContent = `${st.balance} ⭐`;
        $('setMoneyLbl').textContent = `${st.balance} tagenStars`;
        $('starsBigNum').textContent = st.balance;
        $('gramCardNum').textContent = st.balance;
        $('gramUsd').textContent = `$${(st.balance * 0.02).toFixed(2)}`;
      }

      function premSvg() {
        if (!st.premium) return '';
        const ic = SVG_ICONS.find(x => x.id === st.premIcon) || SVG_ICONS[0];
        return `<span style="display:inline-flex;align-items:center;">${ic.svg}</span>`;
      }

      function renderAll() {
        renderBubbles();
        const p = st.profile;
        const fullName = [p.first, p.last].filter(Boolean).join(' ') || 'Эйфория';
        const avHtml = p.avatarImg ? `<img src="${p.avatarImg}" alt="">` : esc(fullName[0].toUpperCase());

        $('profAvLg').style.background = p.avatarBg; $('profAvLg').innerHTML = avHtml;
        $('setAvatarBadge').style.background = p.avatarBg; $('setAvatarBadge').innerHTML = avHtml + '<span class="cam-dot">📷</span>';
        $('navAvatar').style.background = p.avatarBg; $('navAvatar').innerHTML = avHtml;

        $('profNameLg').innerHTML = `${esc(fullName)} ${premSvg()}`;
        $('setNameTxt').innerHTML = `${esc(fullName)} ${premSvg()}`;
        $('setHandleTxt').textContent = '@' + p.username;
        $('profUser').textContent = '@' + p.username;
        $('profPhone').textContent = p.phone;
        $('gramOwner').textContent = fullName.toUpperCase();
        $('profBio').innerHTML = esc(p.bio).replace(/@([a-zA-Z0-9_]+)/g, '<a href="#" data-mention="$1">@$1</a>');

        const gifts = st.pubTab === 'posts' ? st.myGifts : st.archivedGifts;
        $('profGiftsGrid').innerHTML = gifts.length
          ? gifts.map((g, gi) => giftTile(g, `data-pg="${gi}"`)).join('')
          : '<div style="grid-column:1/-1;text-align:center;color:var(--text-sec);padding:20px;">Публикаций пока нет...</div>';

        const txs = st.txs.filter(x => st.txFilter === 'all' || (st.txFilter === 'in' && x.delta.startsWith('+')) || (st.txFilter === 'out' && x.delta.startsWith('-')));
        $('txHistoryList').innerHTML = txs.map(x => `<div class="set-row"><div><div style="font-weight:700;">${esc(x.title)}</div><div style="font-size:11.5px;color:var(--text-sec);">${esc(x.time)}</div></div><strong style="color:${x.delta.startsWith('+') ? 'var(--accent)' : 'var(--danger)'};">${esc(x.delta)} ⭐</strong></div>`).join('');

        $('musicCountBadge').textContent = st.tracks.length;
        renderChats();
        renderMusicUI();
        applyProfBg(); syncProfMeta();
      }

      function renderChats() {
        const q = ($('chatSearch').value || '').toLowerCase().trim();
        const rows = st.chats.filter(c => (folder !== 'unread' || c.unread > 0) && (!String(folder).startsWith('f_') || ((st.folders || []).find(f => f.id === folder) || { ids: [] }).ids.includes(c.id)) && (!q || c.name.toLowerCase().includes(q) || (c.prev || '').toLowerCase().includes(q)));
        rows.sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0));
        $('chatList').innerHTML = rows.map(c => `
          <div class="chat-item${c.pinned ? ' pinned' : ''}" data-cid="${c.id}">
            <div class="ci-slide">
              <div class="av" style="width:54px;height:54px;font-size:21px;background:${c.bg};color:${c.color};">${c.avatar ? `<img src="${c.avatar}" alt="">` : esc(c.letter)}</div>
              <div class="chat-mid">
                <div class="chat-top">
                  <div class="chat-name">${esc(c.name)} ${c.muted ? '<span class="mute-ic">🔇</span>' : ''}</div>
                  <div class="chat-meta">${c.pinned ? '📌 ' : ''}${esc(c.time)}</div>
                </div>
                <div class="chat-bot">
                  <div class="chat-prev ${c.typing || c.accentPrev ? 'accent' : ''}">${c.typing ? 'печатает…' : esc(plain(c.prev))}</div>
                  ${c.unread ? `<span class="unread-b ${c.muted ? 'mut' : ''}">${c.unread}</span>` : ''}
                </div>
              </div>
            </div>
            <div class="ci-acts"><button data-ca="mute" class="ca-mute"><i>${c.muted ? '🔔' : '🔇'}</i>${c.muted ? 'Звук' : 'Тихо'}</button><button data-ca="pin" class="ca-pin"><i>📌</i>${c.pinned ? 'Открепить' : 'Закрепить'}</button><button data-ca="del" class="ca-del"><i>🗑</i>Удалить</button></div>
          </div>
        `).join('');
        if (!rows.length) $('chatList').innerHTML = emptyHtml(q); else decorateSections();
      }

      function openChat(id) {
        curChatId = id;
        const c = st.chats.find(x => x.id === id);
        if (!c) return;
        c.unread = 0; replyTo = null; $('replyBar').classList.remove('open');
        $('chatAv').style.background = c.bg; $('chatAv').style.color = c.color; $('chatAv').textContent = c.letter;
        $('chatTitle').textContent = c.name; $('chatSub').textContent = statusOf(c);
        renderFeed(); applyWall(c); updatePin(); markRead(c);
        $('chatScreen').classList.add('open'); $('phone').classList.add('chat-open');
        save(); renderChats();
      }

      function renderFeed() {
        const c = st.chats.find(x => x.id === curChatId);
        if (!c) return;
        const miniG = `<div class="bubble-garland">${['#ff4d6d','#ffd166','#06d6a0','#4cc9f0'].map(col => `<span class="mini-bulb" style="background:${col};box-shadow:0 0 6px ${col};"></span>`).join('')}</div>`;
        $('msgFeed').innerHTML = c.msgs.map((m, idx) => {
          if (m.type === 'transfer') {
            return `<div class="msg-wrap center"><div class="gift-sys-pill">Вы передали подарок новому владельцу — <b>${esc(m.to)}</b></div></div>`;
          }
          if (m.type === 'gift') {
            const gf = m.gift, up = TG_GIFTS.isUp(gf), k = TG_GIFTS.look(gf);
            return `<div class="msg-wrap center"><div class="gift-card ${up ? 'up' : 'plain'}" style="background:${k.bg}">
              ${up ? `<div class="gc-pat">${k.pat}</div>` : ''}<div class="gift-ribbon">${up ? 'уникальный' : 'подарок'}</div>
              <div class="gc-art">${giftArt(gf, 124)}</div>
              <div class="gc-t">Подарок от ${esc(gf.from || st.profile.first)}</div>
              <div class="gc-s">${esc(gf.collection)}${up ? ' ' + esc(gf.edition) : ' · ' + gf.price + ' ★'}</div>
              ${up ? `<div class="gc-tab"><span>Модель</span><b>${esc(gf.model)}</b><span>Фон</span><b>${esc(gf.backdrop)}</b><span>Узор</span><b>${esc(gf.pattern)}</b></div>` : '<div class="gc-hint">Фон, узор и модель откроются после улучшения</div>'}
              ${m.text ? `<div class="gc-cap">«${esc(m.text)}»</div>` : ''}
              <button class="gift-view-btn" data-inspect-idx="${idx}">${up ? 'Посмотреть' : 'Улучшить ⬆️'}</button>
            </div></div>`;
          }
          return `${idx === 0 ? '<div class="date-sep">Сегодня</div>' : ''}<div class="msg-wrap ${m.out ? 'out' : 'in'}${grp(c, idx)}" id="m${idx}">
            <div class="bubble${m.kind === 'circle' ? ' bare' : ''}${m.kind === 'photo' || m.kind === 'video' ? ' media' : ''}" data-midx="${idx}">
              ${miniG}
              ${m.fwd ? `<div class="fwd">↪ Переслано от ${esc(m.fwd)}</div>` : ''}
              ${m.reply ? `<div class="reply-quote">${esc(m.reply)}</div>` : ''}
              ${mediaHtml(m, idx)}<span class="msg-meta">${m.pinned ? '📌 ' : ''}${m.edited ? 'изм. ' : ''}${esc(m.time)} ${m.out ? tick(m) : ''}</span>
            </div>
            ${rxHtml(m, idx)}
          </div>`;
        }).join('');
        updatePin(); markNew();
        $('msgFeed').scrollTop = $('msgFeed').scrollHeight;
      }

      const curTrack = () => st.tracks[st.trackIdx % st.tracks.length] || st.tracks[0];
      function startSynth() {
        clearInterval(synthTimer);
        const notes = [220, 261.6, 293.7, 329.6, 392, 329.6];
        let step = 0;
        synthTimer = setInterval(() => {
          if (!isPlaying) return;
          simPos = (simPos + 1) % 218;
          $('miniProg').style.width = `${(simPos / 218) * 100}%`;
          $('seekBar').value = (simPos / 218) * 100;
          $('dockTime').textContent = `${Math.floor(simPos / 60)}:${String(simPos % 60).padStart(2, '0')} / 3:38`;
          if (st.sound && step % 2 === 0) {
            try {
              audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
              const o = audioCtx.createOscillator(), g = audioCtx.createGain();
              o.type = 'triangle'; o.frequency.value = notes[(step / 2) % notes.length];
              g.gain.value = 0.015; o.connect(g); g.connect(audioCtx.destination);
              o.start(); o.stop(audioCtx.currentTime + 0.16);
            } catch {}
          }
          step++;
        }, 1000);
      }

      function playTrack(forcePlay) {
        const t = curTrack();
        if (!forcePlay && isPlaying) {
          isPlaying = false; audioEl.pause(); clearInterval(synthTimer); renderMusicUI(); return;
        }
        isPlaying = true; $('miniPlayer').classList.add('visible');
        if (t.src) {
          if (audioEl.src !== t.src) { audioEl.src = t.src; simPos = 0; }
          clearInterval(synthTimer);
          audioEl.play().catch(() => startSynth());
        } else {
          audioEl.pause(); startSynth();
        }
        renderMusicUI();
      }

      function renderMusicUI() {
        const t = curTrack();
        const q = (($('playlistSearch') && $('playlistSearch').value) || '').toLowerCase().trim();
        $('bannerTitle').textContent = t.title; $('bannerArtist').textContent = t.artist; $('bannerAlbum').textContent = t.album;
        $('dockTitle').textContent = t.title; $('dockArtist').textContent = t.artist;
        $('miniTitle').innerHTML = `<span>${esc(t.artist)}</span> - ${esc(t.title)}`;
        const ico = isPlaying ? '❚❚' : '▶';
        $('profMusicPlayIcon').textContent = ico; $('miniPlayBtn').textContent = ico; $('dockPlayBtn').textContent = ico;
        $('likeTrackBtn').textContent = likedTracks[t.id] ? '♥' : '♡';

        const rows = st.tracks.map((tr, i) => ({ tr, i })).filter(({ tr }) => !q || tr.title.toLowerCase().includes(q) || tr.artist.toLowerCase().includes(q));
        $('playlistRows').innerHTML = rows.map(({ tr, i }) => `
          <div class="track-row ${i === st.trackIdx ? 'playing' : ''}" data-ti="${i}">
            <div class="track-cov">${i === st.trackIdx && isPlaying ? '❚❚' : esc(tr.cover || '♪')}</div>
            <div style="flex:1;min-width:0;"><div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(tr.title)}</div><div style="font-size:12px;color:var(--text-sec);">${esc(tr.artist)}</div></div>
            <span style="color:var(--text-muted);">≡</span>
          </div>
        `).join('');
      }

      function renderPremModal() {
        $('svgIconRow').innerHTML = SVG_ICONS.map(ic => `<button class="icon-pick ${st.premIcon === ic.id ? 'active' : ''}" data-picon="${ic.id}">${ic.svg}</button>`).join('');
        $('profileColorRow').innerHTML = PROFILE_COLORS.map(col => `<button class="color-swatch ${st.profileColor === col ? 'active' : ''}" style="background:${col};" data-pcol="${col}"></button>`).join('');
        $('bannerColorRow').innerHTML = BANNER_GRADS.map(gr => `<button class="color-swatch ${st.bannerGrad === gr ? 'active' : ''}" style="background:${gr};" data-bgrad="${esc(gr)}"></button>`).join('');
      }

      function renderGiftChoices() {
        $('giftChoices').innerHTML = GIFTS.map(g => `<div class="gift-tile" style="cursor:pointer;border-color:${chosenGift === g.id ? 'var(--accent)' : 'var(--border)'}" data-g="${g.id}"><div class="tile-art">${g.icon ? giftArt(g, 46) : g.emoji}${g.icon && g.emoji ? `<span class="g-emo">${g.emoji}</span>` : ''}</div><div style="font-size:12px;font-weight:700;">${g.collection}</div><div style="font-size:11px;color:var(--accent);">${g.edition} · ${g.price} 💎</div></div>`).join('');
      }

      function openGiftInspect(idx) {
        const c = st.chats.find(x => x.id === curChatId);
        const m = c && c.msgs[idx];
        if (!m || !m.gift) return;
        inspectRef = { chatId: curChatId, idx };
        openGiftView(m.gift, { chatId: curChatId, idx }, (m.out && !curChat().local) ? curChat().name : null);
      }

      // Single delegated click handler for rock-solid interactivity
      document.addEventListener('click', e => {
        const nav = e.target.closest('.nav-item');
        if (nav) {
          document.querySelectorAll('.nav-item').forEach(x => x.classList.toggle('active', x === nav));
          document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
          $(nav.dataset.nav).classList.add('active');
          $('profDropdown').classList.remove('open');
          return;
        }
        const folderBtn = e.target.closest('.folder-tab');
        if (folderBtn) {
          folder = folderBtn.dataset.folder;
          document.querySelectorAll('.folder-tab').forEach(x => x.classList.toggle('active', x === folderBtn));
          renderChats(); return;
        }
        const chatRow = e.target.closest('.chat-item');
        if (chatRow) { openChat(chatRow.dataset.cid); return; }

        const closeSub = e.target.closest('[data-close-sub]');
        if (closeSub) { $(closeSub.dataset.closeSub).classList.remove('open'); return; }

        const closeMod = e.target.closest('[data-close-modal]');
        if (closeMod) { $(closeMod.dataset.closeModal).classList.remove('open'); return; }

        const toastBtn = e.target.closest('[data-toast]');
        if (toastBtn) { toast(toastBtn.dataset.toast); return; }

        const pickTheme = e.target.closest('[data-pick-theme]');
        if (pickTheme) {
          st.theme = pickTheme.dataset.pickTheme;
          save(); applyAppearance(); $('themeModal').classList.remove('open');
          toast('Тема применена'); return;
        }

        const pickVer = e.target.closest('[data-pick-version]');
        if (pickVer) {
          st.version = pickVer.dataset.pickVersion;
          const v = window.TG_THEMES && TG_THEMES.version(st.version); if (v) st.theme = v.theme;
          save(); applyAppearance(); toast('Версия: ' + st.version); return;
        }

        const topupBtn = e.target.closest('[data-topup]');
        if (topupBtn) {
          const v = Number(topupBtn.dataset.topup);
          st.balance += v; st.txs.unshift({ title: 'Пополнение баланса', delta: '+' + v, time: nowHm() });
          save(); applyAppearance(); renderAll(); $('topupModal').classList.remove('open');
          toast(`+${v} 💎`); return;
        }

        const txTab = e.target.closest('[data-tx]');
        if (txTab) {
          st.txFilter = txTab.dataset.tx;
          document.querySelectorAll('[data-tx]').forEach(x => x.classList.toggle('active', x === txTab));
          renderAll(); return;
        }

        const pubTab = e.target.closest('[data-pub]');
        if (pubTab) {
          st.pubTab = pubTab.dataset.pub;
          document.querySelectorAll('[data-pub]').forEach(x => x.classList.toggle('active', x === pubTab));
          renderAll(); return;
        }

        const picon = e.target.closest('[data-picon]');
        if (picon) { st.premIcon = picon.dataset.picon; st.premium = true; save(); renderPremModal(); renderAll(); return; }

        const pcol = e.target.closest('[data-pcol]');
        if (pcol) { st.profileColor = pcol.dataset.pcol; st.accentCustom = true; st.premium = true; save(); applyAppearance(); renderPremModal(); return; }

        const bgrad = e.target.closest('[data-bgrad]');
        if (bgrad) { st.bannerGrad = bgrad.dataset.bgrad; st.premium = true; save(); applyAppearance(); renderPremModal(); return; }

        const gChoice = e.target.closest('[data-g]');
        if (gChoice) {
          chosenGift = gChoice.dataset.g;
          const g = GIFTS.find(x => x.id === chosenGift);
          if (g) { $('giftEdition').value = g.edition; $('giftModel').value = g.model; $('giftBackdrop').value = g.backdrop; $('giftPattern').value = g.pattern; }
          renderGiftChoices(); return;
        }

        const inspectBtn = e.target.closest('[data-inspect-idx]');
        if (inspectBtn) { openGiftInspect(Number(inspectBtn.dataset.inspectIdx)); return; }

        const trackRow = e.target.closest('.track-row');
        if (trackRow) { st.trackIdx = Number(trackRow.dataset.ti); playTrack(true); return; }

        const mention = e.target.closest('[data-mention]');
        if (mention) { e.preventDefault(); toast('Открыт @' + mention.dataset.mention); return; }

        if (e.target.closest('#profMusicBanner') || e.target.closest('#miniPlayer')) {
          if (e.target.closest('#miniCloseBtn')) {
            isPlaying = false; audioEl.pause(); clearInterval(synthTimer); $('miniPlayer').classList.remove('visible'); renderMusicUI(); return;
          }
          if (e.target.closest('#miniPlayBtn')) { playTrack(); return; }
          $('subPlaylist').classList.add('open'); renderMusicUI(); return;
        }

        if (!e.target.closest('#profMoreBtn') && !e.target.closest('#profDropdown')) {
          $('profDropdown').classList.remove('open');
        }
      });

      // Double-tap heart & reply on chat bubbles
      let lastTap = 0;
      $('msgFeed').addEventListener('click', e => {
        const b = e.target.closest('.bubble');
        if (!b) return;
        const c = st.chats.find(x => x.id === curChatId);
        const m = c && c.msgs[Number(b.dataset.midx)];
        if (!m) return;
        const now = Date.now();
        if (now - lastTap < 320) {
          toggleRx(m, '❤️'); burst(e.clientX, e.clientY, '❤️'); save(); renderFeed();
        }
        lastTap = now;
      });
      $('cancelReplyBtn').onclick = () => { replyTo = null; $('replyBar').classList.remove('open'); };

      $('chatSearch').oninput = renderChats;
      $('chatsSearchToggle').onclick = () => $('chatSearch').focus();
      $('chatsMoreBtn').onclick = () => $('themeModal').classList.add('open');
      $('chatBack').onclick = () => closeChat();
      $('chatHeaderOpen').onclick = () => toast('Профиль собеседника открыт');
      $('chatGiftBtn').onclick = () => { renderGiftChoices(); $('giftModal').classList.add('open'); startRoll(); };

      $('chatForm').onsubmit = e => {
        e.preventDefault();
        const txt = $('chatInput').value.trim();
        if (!txt || !curChatId) return;
        const c = st.chats.find(x => x.id === curChatId);
        if (xEdit != null && c.msgs[xEdit]) { c.msgs[xEdit].text = txt; c.msgs[xEdit].edited = true; netEdit(c.msgs[xEdit]); xEdit = null; }
        else { const nm = { out: true, text: txt, reply: replyTo, time: nowHm(), status: 'sent', cid: newCid(), ts: Date.now() }; c.msgs.push(nm); bump(c); netSend(c, nm); autoReply(c); }
        c.prev = plain(txt); c.time = nowHm();
        $('chatInput').value = ''; replyTo = null; $('replyBar').classList.remove('open');
        save(); renderFeed(); renderChats();
      };

      $('sendCenterGiftBtn').onclick = () => {
        if (ME) { // деньги и подарок считает сервер
          const cc = curChat(), body = { giftId: (GIFTS.find(x => x.id === chosenGift) || GIFTS[0]).id, caption: $('giftCaption').value.trim(), upgrade: !!window.TG_ROLL };
          if (cc && !cc.local) body.chatId = cc.id;
          window.TG_ROLL = null; $('giftCaption').value = ''; $('giftModal').classList.remove('open'); serverBuy(body); return;
        }
        const base = GIFTS.find(x => x.id === chosenGift) || GIFTS[0], R = window.TG_ROLL, total = base.price + (R ? TG_GIFTS.upgradeCost(base) : 0);
        if (st.balance < total) return toast('Недостаточно tagenStars — пополни баланс');
        st.balance -= total;
        st.txs.unshift({ title: `Подарок ${base.collection}${R ? ' (улучшенный)' : ''}`, delta: `-${total}`, time: nowHm() });
        let gf = { ...base, uid: newUid(), from: st.profile.first };
        if (R) gf = TG_GIFTS.applyRoll(gf, R);
        window.TG_ROLL = null;
        const c = st.chats.find(x => x.id === curChatId);
        const gm = { type: 'gift', gift: gf, text: $('giftCaption').value.trim(), out: true, time: nowHm(), cid: newCid(), ts: Date.now(), status: 'sent' };
        c.msgs.push(gm); c.prev = '🎁 Подарок'; c.time = nowHm(); bump(c); netSend(c, gm);
        if (c.local) (c.got = c.got || []).push(gf); // отправленный подарок в свой профиль не попадает
        $('giftCaption').value = '';
        save(); applyAppearance(); renderFeed(); renderAll(); confetti();
        $('giftModal').classList.remove('open');
        toast(R ? 'Уникальный подарок отправлен!' : 'Подарок отправлен. Получатель сможет его улучшить');
      };

      $('transferGiftBtn').onclick = () => {
        if (!inspectRef) return;
        const to = ($('transferOwnerInput').value || '').trim() || 'Tgweb #fabut';
        const c = st.chats.find(x => x.id === inspectRef.chatId);
        if (!c) return;
        c.msgs.splice(inspectRef.idx + 1, 0, { type: 'transfer', to });
        save(); renderFeed(); confetti();
        $('giftInspectModal').classList.remove('open');
        toast(`Подарок передан: ${to}`);
      };

      // Profile & 3-dots menu
      $('profMoreBtn').onclick = () => $('profDropdown').classList.toggle('open');
      $('menuPremSettings').onclick = () => { $('profDropdown').classList.remove('open'); renderPremModal(); $('premCustomModal').classList.add('open'); };
      $('menuEditName').onclick = () => { $('profDropdown').classList.remove('open'); $('openAccountBtn').click(); };
      $('menuCopyLink').onclick = () => {
        $('profDropdown').classList.remove('open');
        const ta = document.createElement('textarea'); ta.value = 'https://t.me/' + st.profile.username;
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        toast('Ссылка скопирована');
      };
      $('menuPlaylist').onclick = () => { $('profDropdown').classList.remove('open'); $('subPlaylist').classList.add('open'); renderMusicUI(); };

      const pickAvatar = () => $('photoFileInput').click();
      $('btnPickAvatar').onclick = pickAvatar; $('profAvLg').onclick = pickAvatar;
      $('photoFileInput').onchange = e => {
        const f = e.target.files[0]; if (!f) return;
        const asData = () => new Promise(res => { const r = new FileReader(); r.onload = ev => res(ev.target.result); r.readAsDataURL(f); });
        (window.TG_SYNC ? TG_SYNC.upload(f, 'avatar') : Promise.reject()).catch(asData)
          .then(u => { st.profile.avatarImg = u; save(); renderAll(); toast('Фото обновлено'); });
      };
      $('btnGoSet').onclick = () => document.querySelector('[data-nav="viewSettings"]').click();
      $('goChatsFromSet').onclick = () => document.querySelector('[data-nav="viewChats"]').click();
      $('profCopyUser').onclick = () => {
        const ta = document.createElement('textarea'); ta.value = '@' + st.profile.username;
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        toast('Скопировано');
      };

      $('openAccountBtn').onclick = () => {
        $('accFirst').value = st.profile.first; $('accLast').value = st.profile.last;
        $('accBio').value = st.profile.bio; $('accPhone').value = st.profile.phone;
        $('accUser').value = '@' + st.profile.username;
        $('subAccount').classList.add('open');
      };
      $('btnEditAccount').onclick = () => $('openAccountBtn').click();
      $('saveAccBtn').onclick = () => {
        st.profile.first = $('accFirst').value.trim() || 'Эйфория';
        st.profile.last = $('accLast').value.trim();
        st.profile.bio = $('accBio').value.trim();
        st.profile.phone = $('accPhone').value.trim();
        st.profile.username = $('accUser').value.trim().replace(/^@/, '') || '';
        save(); renderAll(); $('subAccount').classList.remove('open'); toast('Сохранено');
      };

      $('openStarsBtn').onclick = () => $('subStars').classList.add('open');
      $('openMoneyBtn').onclick = () => $('subMoney').classList.add('open');
      $('openPremiumBtn').onclick = () => $('subPremium').classList.add('open');
      $('openPlaylistFromSet').onclick = () => { $('subPlaylist').classList.add('open'); renderMusicUI(); };
      $('openThemeSheetBtn').onclick = () => $('themeModal').classList.add('open');
      $('openThemeSheetBtn2').onclick = () => $('themeModal').classList.add('open');
      $('setMoreBtn').onclick = () => $('themeModal').classList.add('open');

      const openTopup = () => $('topupModal').classList.add('open');
      $('profBalChip').onclick = () => openGramScreen(); $('starsTopupBtn').onclick = openTopup;
      $('gramTopupBtn').onclick = () => {
        st.balance += 500; st.txs.unshift({ title: 'tagenStars Card • Пополнение', delta: '+500', time: nowHm() });
        save(); applyAppearance(); renderAll(); confetti(); toast('+500 tagenStars');
      };
      $('applyCustomTopup').onclick = () => {
        const v = Number($('customTopup').value); if (!v || v <= 0) return;
        st.balance += v; st.txs.unshift({ title: 'Пополнение баланса', delta: '+' + v, time: nowHm() });
        $('customTopup').value = ''; save(); applyAppearance(); renderAll(); $('topupModal').classList.remove('open'); toast(`+${v} 💎`);
      };

      $('planAnnual').onclick = () => { st.planPrice = 250; $('activatePremBtn').textContent = 'Подключить за 250 💎'; };
      $('planMonthly').onclick = () => { st.planPrice = 500; $('activatePremBtn').textContent = 'Подключить за 500 💎'; };
      $('activatePremBtn').onclick = () => {
        if (st.balance < st.planPrice) return toast(`Нужно ${st.planPrice} 💎 — пополните баланс`);
        st.balance -= st.planPrice; st.premium = true;
        st.txs.unshift({ title: 'tagengram Premium', delta: `-${st.planPrice}`, time: nowHm() });
        save(); applyAppearance(); renderAll(); confetti(); $('subPremium').classList.remove('open'); toast('Premium подключён 👑');
      };

      // Playlist & MP3
      $('playlistSearchToggle').onclick = () => {
        const w = $('playlistSearchWrap');
        w.style.display = w.style.display === 'none' ? 'block' : 'none';
        if (w.style.display === 'block') $('playlistSearch').focus();
      };
      $('playlistSearch').oninput = renderMusicUI;
      $('repeatTrackBtn').onclick = () => { repeatMode = !repeatMode; toast(repeatMode ? 'Повтор: вкл' : 'Повтор: выкл'); };
      $('likeTrackBtn').onclick = () => { const id = curTrack().id; likedTracks[id] = !likedTracks[id]; renderMusicUI(); };
      $('dockPlayBtn').onclick = () => playTrack();
      $('prevTrackBtn').onclick = () => { st.trackIdx = (st.trackIdx - 1 + st.tracks.length) % st.tracks.length; playTrack(true); };
      $('nextTrackBtn').onclick = () => { st.trackIdx = (st.trackIdx + 1) % st.tracks.length; playTrack(true); };
      $('seekBar').oninput = () => { if (audioEl.duration) audioEl.currentTime = (Number($('seekBar').value) / 100) * audioEl.duration; };
      $('uploadMp3Btn').onclick = () => $('mp3FileInput').click();
      $('mp3FileInput').onchange = e => {
        [...e.target.files].forEach(file => {
          const url = URL.createObjectURL(file);
          st.tracks.unshift({ id: 'mp3_' + Date.now() + Math.random(), title: file.name.replace(/\.[^.]+$/, ''), artist: 'Локальный файл', album: 'tagengram MP3', src: url, cover: '🎵' });
        });
        st.trackIdx = 0; playTrack(true); toast('MP3 добавлен в плейлист');
      };
      audioEl.onended = () => { if (!repeatMode) st.trackIdx = (st.trackIdx + 1) % st.tracks.length; playTrack(true); };

      $('toggleSoundRow').onclick = () => { st.sound = !st.sound; save(); applyAppearance(); };
      $('resetAllBtn').onclick = () => { localStorage.removeItem(KEY); st = makeDefault(); applyAppearance(); renderAll(); $('subAccount').classList.remove('open'); toast('Сброшено'); };

      const card = $('gramCard3d');
      card.onmousemove = e => {
        const r = card.getBoundingClientRect();
        card.style.transform = `rotateX(${((e.clientY - r.top) / r.height - 0.5) * -22}deg) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 22}deg)`;
      };
      card.onmouseleave = () => card.style.transform = '';

      // Snow canvas
      const cv = $('snowCanvas'), ctx = cv.getContext('2d');
      let flakes = [];
      const resize = () => { cv.width = cv.offsetWidth; cv.height = cv.offsetHeight; flakes = Array.from({ length: Math.round(((window.TG_STATE && TG_STATE().snow) ?? 60) * 0.73) }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: 1 + Math.random() * 2, s: 0.4 + Math.random() * 0.7 })); };
      resize(); window.addEventListener('resize', resize);
      (function loop() {
        ctx.clearRect(0, 0, cv.width, cv.height);
        if (st.theme === 'winter') {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          flakes.forEach(f => { f.y += f.s; if (f.y > cv.height) f.y = -4; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); });
        }
        requestAnimationFrame(loop);
      })();

      $('garlandTop').innerHTML = Array.from({ length: 16 }, (_, i) => {
        const c = ['#ff4d6d','#ffd166','#06d6a0','#4cc9f0','#c084fc'][i % 5];
        return `<span class="bulb" style="background:${c};box-shadow:0 0 10px ${c};animation-delay:${i * 0.14}s;"></span>`;
      }).join('');

      
      applyAppearance();
      renderAll();
    
      /* ============================================================
         EXTRAS: поведение как в Telegram Web
         реакции, контекстное меню, закреп, правка, пересылка, голосовые,
         премиум-эмодзи, фоны чата, «печатает…», статусы прочтения
         ============================================================ */
      function toggleRx(m, e) {
        if (m.sid) netReact(m, e);
        m.rx = m.rx || {}; const r = m.rx[e];
        if (r && r.me) { r.n--; r.me = false; if (r.n <= 0) delete m.rx[e]; } else m.rx[e] = { n: (r ? r.n : 0) + 1, me: true };
      }
      function rxHtml(m, idx) {
        if (m.liked) { m.rx = m.rx || {}; if (!m.rx['❤️']) m.rx['❤️'] = { n: 1, me: true }; delete m.liked; }
        const ent = Object.entries(m.rx || {});
        return ent.length ? `<div class="rx-row">${ent.map(([e, r]) => `<button class="rx ${r.me ? 'me' : ''}" data-rx="${idx}" data-e="${e}">${e} ${r.n}</button>`).join('')}</div>` : '';
      }
      const tick = m => m.status === 'sending' ? '<span class="tk">◔</span>' : m.status === 'failed' ? '<span style="color:#ef4444">!</span>' : m.status === 'read' ? '<span class="tk read">✓✓</span>' : m.status === 'sent' ? '<span class="tk">✓</span>' : '✓✓';
      function voiceHtml(m, idx) {
        const bars = Array.from({ length: 30 }, (_, i) => 5 + (Math.abs(Math.sin((i + idx * 3) * 1.7)) * 15 | 0));
        return `<div class="voice" data-voice="${idx}" style="--d:${(m.voice && m.voice.dur) || m.dur || 1}s"><button type="button" class="v-play">▶</button><div class="v-bars">${bars.map(h => `<i style="height:${h}px"></i>`).join('')}</div><span class="v-dur">${fmtDur((m.voice && m.voice.dur) || m.dur || 1)}</span></div>`;
      }

      const REPL = ['Ок, понял 👍', 'Ха-ха, жиза 😂', 'Сейчас гляну', 'Окей, давай позже?', 'Круто!', 'Скинь ещё раз, пожалуйста', 'Согласен 🔥', 'Ща отвечу голосовым', 'Это реально топ ❄️'];
      function autoReply(c) {
        if (!c.local || c.noReply) return;
        const mine = c.msgs[c.msgs.length - 1];
        setTimeout(() => { mine.status = 'read'; save(); if (c.id === curChatId) renderFeed(); }, 700);
        setTimeout(() => { if (c.id === curChatId) $('chatSub').innerHTML = '<span class="typing">печатает<i>.</i><i>.</i><i>.</i></span>'; }, 1000);
        setTimeout(() => {
          const t = REPL[(Math.random() * REPL.length) | 0];
          const rm = { out: false, text: '', time: nowHm() }; c.msgs.push(rm); streamText(c, rm, t);
          c.prev = t; c.time = nowHm();
          if (c.id !== curChatId) c.unread = (c.unread || 0) + 1;
          save(); $('chatSub').textContent = statusOf(c);
          if (c.id === curChatId) renderFeed();
          renderChats();
        }, 2400);
      }

      // ---- закреплённое сообщение
      var pinBar = document.createElement('div');
      pinBar.className = 'pin-bar'; pinBar.id = 'pinBar';
      $('msgFeed').before(pinBar);
      function updatePin() {
        if (!pinBar) return;
        const c = curChat(); const i = c ? c.msgs.findIndex(m => m.pinned) : -1;
        pinBar.classList.toggle('open', i >= 0);
        if (i >= 0) { pinBar.dataset.i = i; pinBar.innerHTML = `<b>📌 Закреплённое сообщение</b><span>${esc(plain(c.msgs[i].text) || '🎤 Голосовое')}</span>`; }
      }
      pinBar.onclick = () => { const el = $('m' + pinBar.dataset.i); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1200); } };

      // ---- контекстное меню (долгое нажатие / правый клик)
      const xMenu = document.createElement('div');
      xMenu.id = 'xMenu'; xMenu.className = 'x-menu'; $('chatScreen').appendChild(xMenu);
      function openCtx(idx, x, y) {
        const c = curChat(), m = c && c.msgs[idx]; if (!m || m.type) return;
        xCtxIdx = idx;
        const acts = [['reply', '↩️ Ответить'], ['copy', '📋 Копировать'], ['pin', m.pinned ? '📌 Открепить' : '📌 Закрепить']];
        if (m.out && !m.voice) acts.push(['edit', '✏️ Изменить']);
        acts.push(['fwd', '↪️ Переслать'], ['del', '🗑 Удалить']);
        xMenu.innerHTML = `<div class="x-rx">${['👍', '❤️', '🔥', '😂', '😮', '😢'].map(e => `<button data-qr="${e}">${e}</button>`).join('')}</div>` +
          acts.map(([a, t]) => `<button class="x-it ${a === 'del' ? 'danger' : ''}" data-a="${a}">${t}</button>`).join('');
        xMenu.classList.add('open'); liftBubble(idx);
        const r = $('chatScreen').getBoundingClientRect();
        xMenu.style.left = Math.max(8, Math.min(x - r.left, r.width - xMenu.offsetWidth - 8)) + 'px';
        xMenu.style.top = Math.max(64, Math.min(y - r.top, r.height - xMenu.offsetHeight - 8)) + 'px';
      }
      const idxOf = e => { const b = e.target.closest('.bubble'); return b ? +b.dataset.midx : null; };
      const xFeed = $('msgFeed');
      xFeed.addEventListener('contextmenu', e => { const i = idxOf(e); if (i != null) { e.preventDefault(); openCtx(i, e.clientX, e.clientY); } });
      xFeed.addEventListener('touchstart', e => { const i = idxOf(e); if (i == null) return; const t = e.touches[0]; xPress = setTimeout(() => openCtx(i, t.clientX, t.clientY), 450); }, { passive: true });
      ['touchend', 'touchmove', 'touchcancel'].forEach(ev => xFeed.addEventListener(ev, () => clearTimeout(xPress), { passive: true }));
      xFeed.addEventListener('click', e => {
        const rx = e.target.closest('[data-rx]');
        if (rx) { toggleRx(curChat().msgs[+rx.dataset.rx], rx.dataset.e); save(); renderFeed(); return; }
        const pl = e.target.closest('.v-play');
        if (pl) { playVoice(pl.closest('.voice')); return; }
        const ph = e.target.closest('.m-photo'); if (ph) { openViewer(ph.src); return; }
        const ci = e.target.closest('.m-circle'); if (ci) { toggleCircle(ci); return; }
      });
      document.addEventListener('pointerdown', e => { if (!e.target.closest('#xMenu')) xMenu.classList.remove('open'); if (!e.target.closest('#emoPanel,#emoBtn')) emoPanel.classList.remove('open'); if (!e.target.closest('#wallSheet,#chatMoreBtn')) wallSheet.classList.remove('open'); }, true);
      xMenu.addEventListener('click', e => {
        const c = curChat(), m = c.msgs[xCtxIdx]; if (!m) return;
        const q = e.target.closest('[data-qr]'), a = e.target.closest('[data-a]'), f = e.target.closest('[data-f]');
        if (q) toggleRx(m, q.dataset.qr);
        else if (f) {
          const to = st.chats.find(x => x.id === f.dataset.f);
          to.msgs.push({ out: true, text: m.text, voice: m.voice, fwd: c.name, time: nowHm(), status: 'sent' });
          to.prev = '↪ ' + (plain(m.text) || 'Голосовое'); to.time = nowHm(); toast('Переслано в «' + to.name + '»');
        } else if (a) {
          const act = a.dataset.a;
          if (act === 'reply') { replyTo = plain(m.text) || 'Голосовое'; $('replyText').textContent = 'Ответ: ' + replyTo; $('replyBar').classList.add('open'); $('chatInput').focus(); }
          if (act === 'copy') { try { navigator.clipboard.writeText(plain(m.text)); } catch (_) {} toast('Скопировано'); }
          if (act === 'pin') { const was = m.pinned; c.msgs.forEach(x => delete x.pinned); if (!was) m.pinned = true; }
          if (act === 'edit') { xEdit = xCtxIdx; $('chatInput').value = m.text; $('replyText').textContent = 'Изменение сообщения'; $('replyBar').classList.add('open'); $('chatInput').focus(); }
          if (act === 'del') { netDel(m); c.msgs.splice(xCtxIdx, 1); const l = c.msgs[c.msgs.length - 1]; c.prev = l ? (plain(l.text) || '🎤 Голосовое') : ''; }
          if (act === 'fwd') {
            xMenu.innerHTML = '<div class="x-title">Переслать в…</div>' + st.chats.filter(x => x.id !== c.id && x.id !== 'arch').map(x => `<button class="x-it" data-f="${x.id}">${esc(x.name)}</button>`).join('');
            return;
          }
        }
        xMenu.classList.remove('open'); save(); renderFeed(); renderChats();
      });
      const baseCancel = $('cancelReplyBtn').onclick;
      $('cancelReplyBtn').onclick = () => { if (xEdit != null) { xEdit = null; $('chatInput').value = ''; } baseCancel(); };

      // ---- премиум-эмодзи и обычные
      const form = $('chatForm'), inp = $('chatInput');
      const emoBtn = document.createElement('button');
      emoBtn.type = 'button'; emoBtn.id = 'emoBtn'; emoBtn.className = 'x-ic'; emoBtn.textContent = '😊'; form.prepend(emoBtn);
      const emoPanel = document.createElement('div');
      emoPanel.id = 'emoPanel'; emoPanel.className = 'emo-panel'; form.before(emoPanel);
      let emoTab = 'std';
      function putText(t) { const s = inp.selectionStart ?? inp.value.length; inp.value = inp.value.slice(0, s) + t + inp.value.slice(inp.selectionEnd ?? s); inp.focus(); inp.setSelectionRange(s + t.length, s + t.length); }
      function renderEmo() {
        const prem = emoTab === 'prem';
        let body;
        if (!prem) body = `<div class="emo-grid">${EMO.map(e => `<button type="button" data-e="${e}">${e}</button>`).join('')}</div>`;
        else if (!st.premium) body = `<div class="emo-lock">⭐ Анимированные эмодзи с выбором цвета доступны в tagengram Premium<button type="button" class="btn-primary" id="emoUnlock">Включить Premium (демо)</button></div>`;
        else body = `<div class="emo-hue"><span>Цвет</span><input type="range" id="emoHue" min="0" max="360" value="${xHue}"></div><div class="emo-grid">${PE.map(p => `<button type="button" data-pe="${p[0]}" class="pemoji ${p[1]}" style="filter:hue-rotate(${xHue}deg) saturate(1.5)">${p[0]}</button>`).join('')}</div>`;
        emoPanel.innerHTML = `<div class="emo-tabs"><button type="button" data-tab="std" class="${prem ? '' : 'on'}">Эмодзи</button><button type="button" data-tab="prem" class="${prem ? 'on' : ''}">⭐ Премиум</button></div>${body}`;
        const h = $('emoHue'); if (h) h.oninput = () => { xHue = +h.value; emoPanel.querySelectorAll('[data-pe]').forEach(b => b.style.filter = `hue-rotate(${xHue}deg) saturate(1.5)`); };
      }
      emoBtn.onclick = () => { emoPanel.classList.toggle('open'); renderEmo(); };
      emoPanel.addEventListener('click', e => {
        const t = e.target.closest('[data-tab]'); if (t) { emoTab = t.dataset.tab; renderEmo(); return; }
        if (e.target.id === 'emoUnlock') { st.premium = true; save(); renderEmo(); toast('Premium включён'); return; }
        const s = e.target.closest('[data-e]'); if (s && !s.closest('.rx')) putText(s.dataset.e);
        const p = e.target.closest('[data-pe]'); if (p) putText(`⟦${p.dataset.pe}:${xHue}⟧`);
      });

      // ---- голосовые (запись по нажатию)
      const mic = document.createElement('button');
      mic.type = 'button'; mic.className = 'x-ic mic'; mic.textContent = '🎤'; mic.title = 'Голосовое сообщение';
      form.insertBefore(mic, form.querySelector('.send-btn'));
      mic.onclick = () => {
        const c = curChat(); if (!c) return;
        const lbl = s => `● Запись ${(s / 60) | 0}:${String(s % 60).padStart(2, '0')} — нажми 🎤 ещё раз, чтобы отправить`;
        if (!xRec) {
          xRec = { t0: Date.now() }; form.classList.add('rec'); inp.placeholder = lbl(0);
          xRec.i = setInterval(() => { inp.placeholder = lbl(((Date.now() - xRec.t0) / 1000) | 0); }, 400); return;
        }
        clearInterval(xRec.i); const dur = Math.max(1, Math.round((Date.now() - xRec.t0) / 1000));
        xRec = null; form.classList.remove('rec'); inp.placeholder = 'Сообщение...';
        c.msgs.push({ out: true, voice: { dur }, text: '', time: nowHm(), status: 'sent' });
        c.prev = '🎤 Голосовое сообщение'; c.time = nowHm();
        autoReply(c); save(); renderFeed(); renderChats();
      };

      // ---- фоны чата и меню ⋮
      const WALLS = [['default', 'По теме', ''], ['night', 'Чёрный', '#000'], ['dusk', 'Закат', 'linear-gradient(160deg,#3b0764,#9d174d 55%,#f97316)'], ['ocean', 'Океан', 'linear-gradient(180deg,#022c42,#0b6e8a)'], ['forest', 'Лес', 'linear-gradient(170deg,#052e16,#14532d 60%,#365314)'], ['sakura', 'Сакура', 'linear-gradient(160deg,#4a1d3f,#be185d 70%,#fda4af)'], ['space', 'Космос', 'radial-gradient(120% 80% at 70% 0%,#312e81,#0b0b2a 60%,#000)']];
      const DOODLES = [['', 'Без узора'], ['🎄⛄', 'Зима'], ['⭐🌙', 'Ночь'], ['💎👑', 'Люкс'], ['🐍🔮', 'Магия']];
      const doodleUrl = d => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='130' height='130'><text x='12' y='44' font-size='24' opacity='.16'>${Array.from(d)[0]}</text><text x='76' y='104' font-size='24' opacity='.16'>${Array.from(d)[1]}</text></svg>`)}")`;
      function applyWall(c) {
        const f = $('msgFeed'), w = WALLS.find(x => x[0] === (c.wall || 'default')) || WALLS[0];
        f.style.backgroundColor = w[2].startsWith('#') ? w[2] : '';
        f.style.backgroundImage = [c.doodle ? doodleUrl(c.doodle) : '', w[2].startsWith('#') ? '' : w[2]].filter(Boolean).join(',');
      }
      const moreBtn = document.createElement('button');
      moreBtn.className = 'icon-btn'; moreBtn.id = 'chatMoreBtn'; moreBtn.textContent = '⋮'; $('chatGiftBtn').after(moreBtn);
      const wallSheet = document.createElement('div');
      wallSheet.id = 'wallSheet'; wallSheet.className = 'wall-sheet'; $('chatScreen').appendChild(wallSheet);
      function renderWall() {
        const c = curChat();
        wallSheet.innerHTML = `<div class="x-title">Фон чата</div><div class="wall-grid">${WALLS.map(w => `<button data-w="${w[0]}" class="${(c.wall || 'default') === w[0] ? 'on' : ''}" style="background:${w[2] || 'var(--bg-card-2)'}">${w[1]}</button>`).join('')}</div>
          <div class="x-title">Узор</div><div class="wall-grid d">${DOODLES.map(d => `<button data-d="${d[0]}" class="${(c.doodle || '') === d[0] ? 'on' : ''}">${d[0] || '—'} ${d[1]}</button>`).join('')}</div>
          <button class="x-it" data-mute>${c.muted ? '🔔 Включить звук' : '🔇 Выключить звук'}</button><button class="x-it danger" data-clear>🧹 Очистить историю</button>`;
      }
      moreBtn.onclick = () => { renderWall(); wallSheet.classList.toggle('open'); };
      wallSheet.addEventListener('click', e => {
        const c = curChat(); const w = e.target.closest('[data-w]'), d = e.target.closest('[data-d]');
        if (w) c.wall = w.dataset.w; if (d) c.doodle = d.dataset.d;
        if (e.target.closest('[data-mute]')) c.muted = !c.muted;
        if (e.target.closest('[data-clear]')) { c.msgs = []; c.prev = ''; wallSheet.classList.remove('open'); }
        save(); applyWall(c); renderWall(); renderFeed(); renderChats();
      });

      // ---- «вниз» с кнопкой
      const fab = document.createElement('button');
      fab.className = 'to-bottom'; fab.textContent = '⌄'; $('chatScreen').appendChild(fab);
      fab.onclick = () => xFeed.scrollTo({ top: xFeed.scrollHeight, behavior: 'smooth' });
      xFeed.addEventListener('scroll', () => fab.classList.toggle('show', xFeed.scrollHeight - xFeed.scrollTop - xFeed.clientHeight > 220), { passive: true });


      /* ============================================================
         ПОДАРКИ: рулетка, открытый вид, подарки-пузырьки на профиле, tagenStars-карточка
         ============================================================ */
      $('giftChoices').addEventListener('click', e => { if (e.target.closest('[data-g]')) setTimeout(startRoll, 0); });

      function openGiftView(gf, ref, ownerName) {
        inspectRef = ref || null;
        const G = TG_GIFTS, up = G.isUp(gf), k = G.look(gf), rl = gf.roll || {}, owner = esc(ownerName || st.profile.first), cost = G.upgradeCost(gf);
        const same = w => (w.uid && gf.uid) ? w.uid === gf.uid : (w.collection === gf.collection && w.edition === gf.edition);
        const worn = (st.wear || []).some(same), lw = (st.wear || [])[(st.wear || []).length - 1], isMain = !!lw && same(lw);
        $('inspectTitle').textContent = 'Подарок';
        const rows = up ? `
            <div><span>Модель</span><b>${esc(gf.model)} <em>${rl.m || k.mp}%</em></b></div>
            <div><span>Узор</span><b>${esc(gf.pattern)} <em>${rl.p || k.pp}%</em></b></div>
            <div><span>Фон</span><b>${esc(gf.backdrop)} <em>${rl.b || k.bp}%</em></b></div>
            <div><span>Количество</span><b>${esc(String(gf.edition).replace('#', ''))}/${(rl.supply || 4000).toLocaleString('en-US')} выпущено</b></div>`
          : `<div><span>Стоимость</span><b>${gf.price} ★</b></div><div><span>Модель</span><b class="gv-q">откроется после улучшения</b></div><div><span>Фон и узор</span><b class="gv-q">откроются после улучшения</b></div>`;
        const btns = ownerName ? '' : (up
          ? `<button class="btn-primary" id="wearBtn">${worn ? '✖ Убрать с профиля' : '✨ Применить на профиль'}</button>${worn && !isMain ? '<button class="btn-primary ghost" id="mainBtn">🎨 Сделать фоном профиля</button>' : ''}`
          : `<button class="btn-primary upg" id="upgBtn">⬆️ Улучшить за ${cost} tagenStars</button><p class="gv-note">Улучшение делает подарок уникальным: ему выпадут модель, фон и узор. Только такие подарки можно поставить на профиль.</p>`);
        $('inspectBody').innerHTML = `<div class="gv-top ${up ? '' : 'plain'}" style="background:${k.bg}">${up ? `<div class="gc-pat">${k.pat}</div>` : ''}<div class="gv-art">${giftArt(gf, 150)}</div>
          <div class="gv-name">${esc(gf.collection)} ${up ? `<span>${esc(gf.edition)}</span>` : ''}</div><div class="gv-from">От ${esc(gf.from || st.profile.first)}</div></div>
          <div class="gv-table"><div><span>Владелец</span><b>${owner} <u>⭐</u></b></div>${rows}</div>${btns}
          <button class="btn-primary ghost" data-close-modal="giftInspectModal">ОК</button>`;
        $('inspectBody').dataset.gf = JSON.stringify(gf);
        ['transferGiftBtn', 'transferOwnerInput'].forEach(id => $(id).style.display = ref && !ownerName && !ME ? '' : 'none');
        $('giftInspectModal').classList.add('open');
      }
      $('inspectBody').addEventListener('click', e => {
        if (e.target.closest('#upgBtn')) { doUpgrade(JSON.parse($('inspectBody').dataset.gf)); return; }
        if (e.target.closest('#mainBtn')) {
          const g0 = JSON.parse($('inspectBody').dataset.gf); st.wear = (st.wear || []).filter(w => !(w.collection === g0.collection && w.edition === g0.edition)); st.wear.push(g0);
          save(); remountBubbles(); $('giftInspectModal').classList.remove('open'); toast('Фон профиля обновлён 🎨'); return;
        }
        if (!e.target.closest('#wearBtn')) return;
        const gf = JSON.parse($('inspectBody').dataset.gf); st.wear = st.wear || [];
        const i = st.wear.findIndex(w => w.collection === gf.collection && w.edition === gf.edition);
        if (i >= 0) { st.wear.splice(i, 1); toast('Подарок убран с профиля'); }
        else { if (st.wear.length >= 8) st.wear.shift(); st.wear.push(gf); toast('Подарок на профиле ✨'); confetti(); setTimeout(() => { const nb = document.querySelector('[data-nav="viewProfile"]'); if (nb) nb.click(); }, 300); }
        save(); renderBubbles(); $('giftInspectModal').classList.remove('open');
      });

      // подарки на профиле: плавают пузырьками вокруг аватарки
      var gBub;
      function renderBubbles() { try { remountBubbles(); } catch (e) { console.warn('bubbles', e); } }
      document.addEventListener('click', e => {
        const t = e.target.closest('[data-pg]'); if (t) {
          const list = st.pubTab === 'posts' ? st.myGifts : st.archivedGifts, g = list[+t.dataset.pg]; if (!g) return;
          openGiftView(g.gift || { icon: g.icon, emoji: g.emoji, collection: g.name, edition: '#' + (1000 + (g.name.length * 137) % 3000), model: 'Classic', backdrop: 'Onyx Black', pattern: 'Starlight', from: g.from }, null);
        }
      });
      renderBubbles();

      // ---- tagenStars-карточка: демо-баланс, магазин
      const gram = document.createElement('div');
      gram.className = 'gram-screen'; gram.id = 'gramScreen';
      $('chatScreen').parentElement.appendChild(gram);
      let gShown = 0;
      const usd = n => '$' + (n * 0.02).toFixed(2);
      function countTo(n) {
        const from = gShown, t0 = performance.now();
        const step = t => { const p = Math.min(1, (t - t0) / 600); gShown = Math.round(from + (n - from) * (1 - Math.pow(1 - p, 3)));
          const el = $('gsNum'); if (el) { el.textContent = gShown.toLocaleString('ru'); $('gsUsd').textContent = usd(gShown); } if (p < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      }
      function openGram() {
        gram.innerHTML = `<button class="gs-close" id="gsClose">✕</button>
          <div class="gs-note">Ваш баланс — открытая информация в силу прозрачности блокчейна.</div>
          <div class="gs-stage"><div class="gs-card" id="gsCard"><div class="gs-shine"></div>
            <div class="gs-bal"><img src="${(window.GIFT_ICONS || {}).g_diamond || ''}" width="34" height="34" alt=""><b id="gsNum">0</b><span>tagenStars</span></div>
            <div class="gs-usd" id="gsUsd">$0.00</div><div class="gs-name">${esc(st.profile.first).toUpperCase()}</div><div class="gs-qr">▦</div><div class="gs-hash">UQDG 6J6H 6QZD XMJ 3OKY UPL8 IZEZ ELZF JQRS</div></div></div>
          <div class="gs-ctl"><button data-gs="100">+100</button><button data-gs="1000">+1 000</button><button data-gs="10000">+10 000</button><button data-gs="-100" class="neg">−100</button><button data-gs="zero" class="neg">Обнулить</button></div>
          <div class="gs-shop" id="gsShop"></div>
          <button class="gs-go" id="gsGo">Перейти к моим Деньгам</button>`;
        gram.classList.add('open'); gShown = 0; countTo(st.balance); renderShop();
        { const ctl = gram.querySelector('.gs-ctl'); if (ctl) { if (ME) ctl.innerHTML = '<button data-gs="topup">➕ Пополнить</button>'; else ctl.insertAdjacentHTML('afterbegin', '<button data-gs="topup">➕ Пополнить</button>'); } const go = $('gsGo'); if (go && ME) go.style.display = 'none'; }
      }
      function renderShop() {
        $('gsShop').innerHTML = `<div class="x-title">Купить за tagenStars (демо)</div>
          <button class="shop-row prem" data-buy="premium"><span>👑</span><div><b>tagengram Premium</b><i>эмодзи, значок, расширенные темы</i></div><em>${st.premium ? 'Куплено ✓' : '250 tagenStars'}</em></button>
          <div class="shop-grid">${GIFTS.map(g => `<button class="shop-g" data-buy="${g.id}"><span class="tile-art">${giftArt(g, 44)}<span class="g-emo">${g.emoji || '🎁'}</span></span><b>${esc(g.collection)}</b><i>${g.price} tagenStars</i></button>`).join('')}</div>`;
      }
      const pay = (n, title) => { if (st.balance < n) { toast('Не хватает tagenStars — пополни демо-баланс'); return false; } st.balance -= n; st.txs.unshift({ title, delta: '-' + n, time: nowHm() }); return true; };
      gram.addEventListener('click', e => {
        if (e.target.closest('#gsClose')) { gram.classList.remove('open'); return; }
        if (e.target.closest('#gsGo')) { gram.classList.remove('open'); openTopup(); return; }
        const c = e.target.closest('[data-gs]'), b = e.target.closest('[data-buy]');
        if (c) {
          const v = c.dataset.gs;
          if (v === 'topup') { gram.classList.remove('open'); PAGE.topup(); return; }
          if (ME) return; st.balance = v === 'zero' ? 0 : Math.max(0, st.balance + Number(v));
          if (v !== 'zero' && Number(v) > 0) st.txs.unshift({ title: 'Демо-пополнение', delta: '+' + v, time: nowHm() });
          save(); applyAppearance(); renderAll(); countTo(st.balance);
        } else if (b) {
          const id = b.dataset.buy;
          if (ME) { if (id === 'premium') { gram.classList.remove('open'); PAGE.premium(); } else serverBuy({ giftId: id }).then(() => countTo(st.balance)); return; }
          if (id === 'premium') { if (st.premium) return toast('Premium уже активен'); if (!pay(250, 'tagengram Premium')) return; st.premium = true; toast('Premium куплен 👑'); }
          else {
            const g = GIFTS.find(x => x.id === id); if (!pay(g.price, 'Подарок ' + g.collection)) return;
            const gf = { ...g, uid: newUid(), from: st.profile.first };
            st.myGifts.unshift({ name: gf.collection, emoji: gf.emoji, icon: gf.icon, from: gf.from, gift: gf });
            toast('Куплено: ' + gf.collection + '. Улучши подарок в профиле ⬆️');
          }
          confetti(); save(); applyAppearance(); renderAll(); countTo(st.balance); renderShop();
        }
      });
      gram.addEventListener('pointermove', e => { const c = $('gsCard'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 30 + 'deg'); c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 22 + 'deg'); c.classList.add('touch'); });
      gram.addEventListener('pointerleave', () => { const c = $('gsCard'); if (c) c.classList.remove('touch'); });
      window.openGramScreen = openGram;


      /* ============================================================
         ЧАТЫ ПО-НАСТОЯЩЕМУ: сервер, поиск людей, фото / видео / голосовые / кружки,
         музыка с сохранением, фон профиля, оживление интерфейса
         ============================================================ */
      const hm2 = ts => new Date(ts).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
      const newCid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      const hueOf = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
      const fmtDur = d => `${(d / 60) | 0}:${String(Math.round(d) % 60).padStart(2, '0')}`;
      const LABELS = { photo: '📷 Фото', video: '🎞 Видео', circle: '⭕ Видеосообщение', voice: '🎤 Голосовое сообщение', gift: '🎁 Подарок' };
      const labelOf = m => m.type === 'gift' ? LABELS.gift : (LABELS[m.kind] || plain(m.text));
      function mkChat(id, name, username, extra) {
        const h = hueOf(name);
        return Object.assign({ id, name, username: username || '', letter: (name[0] || '?').toUpperCase(), bg: `linear-gradient(135deg,hsl(${h},70%,55%),hsl(${(h + 50) % 360},70%,42%))`, color: '#fff', prev: '', time: '', unread: 0, folder: 'all', msgs: [] }, extra || {});
      }
      const bump = c => { const i = st.chats.indexOf(c); if (i > 0) { st.chats.splice(i, 1); st.chats.unshift(c); } };
      function emptyHtml(q) {
        if (q) return '<div class="empty-chats"><div class="ec-ico">🔎</div><b>Ничего не найдено</b></div>';
        return `<div class="empty-chats"><div class="ec-ico">✈️</div><b>Чатов пока нет</b><p>${NET.on ? 'Найди друга по @username и напиши ему' : 'Создай контакт и проверь сообщения, фото, голосовые и кружки'}</p><button class="btn-primary" id="ecNew">✏️ Новый чат</button></div>`;
      }
      function markNew() {
        const c = curChat(); if (!c) return;
        const n = c.msgs.length, prev = seenN[c.id] == null ? n : seenN[c.id]; seenN[c.id] = n;
        for (let i = prev; i < n; i++) { const el = $('m' + i); if (el) el.classList.add('new'); }
      }

      // ---- медиа в ленте
      function mediaHtml(m, idx) {
        const cap = m.text ? `<div class="m-cap">${rich(m.text)}</div>` : '';
        if (m.kind === 'photo' && m.url) return `<img class="m-photo" src="${m.url}" alt="">${cap}`;
        if (m.kind === 'video' && m.url) return `<video class="m-video" src="${m.url}" controls playsinline preload="metadata"></video>${cap}`;
        if (m.kind === 'circle' && m.url) return `<div class="m-circle" data-circle="${idx}"><video src="${m.url}" playsinline loop muted ${(st.prefs && st.prefs.circleAuto === false) ? '' : 'autoplay'}></video><i>${fmtDur(m.dur || 1)}</i></div>`;
        if (m.kind === 'voice' || m.voice) return voiceHtml(m, idx);
        return rich(m.text);
      }
      let vAud = null;
      function playVoice(v) {
        const idx = +v.dataset.voice, m = curChat().msgs[idx], btn = v.querySelector('.v-play');
        const stopAll = () => { if (vAud) { vAud.pause(); } document.querySelectorAll('.voice.playing').forEach(x => { x.classList.remove('playing'); x.querySelector('.v-play').textContent = '▶'; }); };
        if (!m.url) { const on = v.classList.toggle('playing'); btn.textContent = on ? '❚❚' : '▶'; clearTimeout(v._t); if (on) v._t = setTimeout(() => { v.classList.remove('playing'); btn.textContent = '▶'; }, (m.dur || 1) * 1000); return; }
        if (vAud && vAud._i === idx && !vAud.paused) { stopAll(); return; }
        stopAll(); vAud = new Audio(m.url); vAud._i = idx;
        vAud.onloadedmetadata = () => { if (isFinite(vAud.duration)) v.style.setProperty('--d', vAud.duration + 's'); };
        vAud.onended = () => { v.classList.remove('playing'); btn.textContent = '▶'; };
        vAud.play().then(() => { v.classList.add('playing'); btn.textContent = '❚❚'; }).catch(() => toast('Не удалось воспроизвести'));
      }
      function toggleCircle(el) {
        const v = el.querySelector('video'), on = v.muted;
        document.querySelectorAll('.m-circle video').forEach(x => { x.muted = true; });
        v.muted = !on ? true : false; if (on) { v.currentTime = 0; } v.play().catch(() => {});
        el.classList.toggle('loud', on);
      }
      const viewer = document.createElement('div');
      viewer.className = 'viewer'; viewer.innerHTML = '<img alt="">'; document.body.appendChild(viewer);
      viewer.onclick = () => viewer.classList.remove('open');
      const openViewer = src => { viewer.querySelector('img').src = src; viewer.classList.add('open'); };

      // ---- отправка и приём
      async function netPost(c, m) {
        const r = await TG_SYNC.api(`/api/chats/${c.id}/messages`, { method: 'POST', body: JSON.stringify({ kind: m.type === 'gift' ? 'gift' : (m.kind || 'text'), text: m.text || '', fileUrl: m.url, dur: m.dur, cid: m.cid, gift: m.gift, replyText: m.reply }) });
        m.sid = r.id; m.ts = r.ts; m.status = 'sent';
      }
      function netSend(c, m) {
        if (!NET.on || c.local) return;
        netPost(c, m).then(() => { save(); renderFeed(); }).catch(e => { m.status = 'failed'; toast('Не отправилось: ' + e.message); renderFeed(); });
      }
      const netReact = (m, e) => { if (NET.on && m.sid) TG_SYNC.api(`/api/messages/${m.sid}/reactions`, { method: 'POST', body: JSON.stringify({ emoji: e }) }).catch(() => {}); };
      const netDel = m => { if (NET.on && m.sid) TG_SYNC.api(`/api/messages/${m.sid}`, { method: 'DELETE' }).catch(() => {}); };
      const netEdit = m => { if (NET.on && m.sid) TG_SYNC.api(`/api/messages/${m.sid}`, { method: 'PATCH', body: JSON.stringify({ text: m.text }) }).catch(() => {}); };
      let readT;
      function markRead(c) { if (!NET.on || c.local) return; clearTimeout(readT); readT = setTimeout(() => TG_SYNC.api(`/api/chats/${c.id}/read`, { method: 'POST', body: '{}' }).catch(() => {}), 400); }

      const blobToUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
      function shrinkPhoto(file) {
        return new Promise(res => {
          if (/gif$/.test(file.type)) return res(file);
          const img = new Image(), u = URL.createObjectURL(file);
          img.onload = () => {
            const k = Math.min(1, 1600 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
            cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
            cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
            cv.toBlob(b => res(b || file), 'image/jpeg', 0.84); URL.revokeObjectURL(u);
          };
          img.onerror = () => res(file); img.src = u;
        });
      }
      async function sendMedia(c, kind, file, extra) {
        extra = extra || {};
        const nm = { out: true, kind, time: nowHm(), status: 'sending', cid: newCid(), ts: Date.now(), dur: extra.dur, text: extra.text || '' };
        if (kind === 'voice') nm.voice = { dur: extra.dur || 1 };
        try {
          if (kind === 'photo') file = await shrinkPhoto(file);
          if (file.size > 22e6) throw new Error('файл больше 22 МБ');
          nm.url = URL.createObjectURL(file);
          c.msgs.push(nm); c.prev = labelOf(nm); c.time = nowHm(); bump(c); renderFeed(); renderChats();
          if (NET.on && !c.local) { nm.url = await TG_SYNC.upload(file, kind); await netPost(c, nm); }
          else { if (kind === 'photo') nm.url = await blobToUrl(file); nm.status = 'sent'; if (c.local) autoReply(c); }
          nm.status = nm.status === 'sending' ? 'sent' : nm.status;
        } catch (e) { nm.status = 'failed'; toast('Не отправилось: ' + (e.message || 'ошибка')); }
        save(); renderFeed();
      }
      function pickFile(accept, cb, capture) {
        const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (capture) i.setAttribute('capture', capture); i.style.display = 'none';
        i.onchange = () => { if (i.files[0]) cb(i.files[0]); i.remove(); }; document.body.appendChild(i); i.click();
      }

      // ---- кнопки в строке ввода: 📎 фото/видео, 🎥 кружок, 🎤 голосовое (запись)
      const attBtn = document.createElement('button');
      attBtn.type = 'button'; attBtn.className = 'x-ic'; attBtn.textContent = '📎'; attBtn.title = 'Фото или видео';
      emoBtn.after(attBtn);
      attBtn.onclick = () => { const c = curChat(); if (!c) return; pickFile('image/*,video/*', f => sendMedia(c, f.type.startsWith('video') ? 'video' : 'photo', f)); };
      const circBtn = document.createElement('button');
      circBtn.type = 'button'; circBtn.className = 'x-ic'; circBtn.textContent = '⭕'; circBtn.title = 'Видеосообщение (кружок)';
      form.insertBefore(circBtn, mic);

      mic.onclick = async () => {
        const c = curChat(); if (!c) return;
        if (xRec) { xRec.mr.stop(); return; }
        let stream;
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
        catch (e) { toast('Микрофон недоступен — выбери аудиофайл'); pickFile('audio/*', f => sendMedia(c, 'voice', f, { dur: 5 })); return; }
        const mr = new MediaRecorder(stream), chunks = [], t0 = Date.now();
        xRec = { t0, mr, i: setInterval(() => { const s = ((Date.now() - t0) / 1000) | 0; inp.placeholder = `● Запись ${fmtDur(s)} — нажми 🎤, чтобы отправить`; if (s >= 180) mr.stop(); }, 300) };
        mr.ondataavailable = e => e.data.size && chunks.push(e.data);
        mr.onstop = () => {
          clearInterval(xRec.i); stream.getTracks().forEach(t => t.stop());
          const dur = Math.max(1, Math.round((Date.now() - t0) / 1000)); xRec = null; form.classList.remove('rec'); inp.placeholder = 'Сообщение...';
          sendMedia(c, 'voice', new Blob(chunks, { type: mr.mimeType || 'audio/webm' }), { dur });
        };
        form.classList.add('rec'); inp.placeholder = '● Запись 0:00 — нажми 🎤, чтобы отправить'; mr.start();
      };

      const circ = document.createElement('div');
      circ.className = 'circ-rec'; circ.innerHTML = '<div class="circ-ring"><video muted playsinline></video></div><div class="circ-t" id="circT">0:00</div><div class="circ-btns"><button data-c="x">✕</button><button data-c="rec" class="rec-btn">●</button><button data-c="flip">⟲</button></div>';
      $('chatScreen').appendChild(circ);
      let cr = null, facing = 'user';
      async function circOpen() {
        const c = curChat(); if (!c) return;
        try { cr = { stream: await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: 480, height: 480 }, audio: true }), rec: null }; }
        catch (e) { toast('Камера недоступна — выбери видеофайл'); pickFile('video/*', f => sendMedia(c, 'circle', f, { dur: 10 })); return; }
        circ.querySelector('video').srcObject = cr.stream; circ.querySelector('video').play().catch(() => {}); circ.classList.add('open');
      }
      function circClose() { if (cr) { cr.stream.getTracks().forEach(t => t.stop()); clearInterval(cr.i); } cr = null; circ.classList.remove('open', 'on'); $('circT').textContent = '0:00'; }
      circBtn.onclick = circOpen;
      circ.addEventListener('click', async e => {
        const b = e.target.closest('[data-c]'); if (!b || !cr) return;
        if (b.dataset.c === 'x') { if (cr.rec) { cr.cancel = true; cr.rec.stop(); } else circClose(); return; }
        if (b.dataset.c === 'flip') { facing = facing === 'user' ? 'environment' : 'user'; circClose(); circOpen(); return; }
        if (cr.rec) { cr.rec.stop(); return; }
        const mt = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
        const chunks = [], t0 = Date.now(), c = curChat(), me = cr;
        me.rec = new MediaRecorder(me.stream, mt ? { mimeType: mt } : undefined);
        me.rec.ondataavailable = ev => ev.data.size && chunks.push(ev.data);
        me.rec.onstop = () => { const dur = Math.max(1, Math.round((Date.now() - t0) / 1000)), type = me.rec.mimeType || 'video/webm', cancel = me.cancel; circClose(); if (!cancel) sendMedia(c, 'circle', new Blob(chunks, { type }), { dur }); };
        circ.classList.add('on'); me.rec.start();
        me.i = setInterval(() => { const s = ((Date.now() - t0) / 1000) | 0; $('circT').textContent = fmtDur(s); if (s >= 60) me.rec.stop(); }, 250);
      });

      // ---- сервер: проверка, регистрация, опрос
      async function netInit() {
        try {
          const ac = new AbortController(); setTimeout(() => ac.abort(), 2500);
          const r = await fetch((localStorage.getItem('tg_api_base') || '') + '/api/health', { signal: ac.signal });
          NET.on = r.ok && (r.headers.get('content-type') || '').includes('json');
        } catch (e) { NET.on = false; }
        if (NET.on) {
          if (await authStart()) { await syncNow(); setInterval(() => { if (TG_SYNC.token()) syncNow(); }, 2500); document.addEventListener('visibilitychange', () => { if (!document.hidden && TG_SYNC.token()) syncNow(); }); }
        } else if (!st.demoOk) showGate(true); else if (!st.onboarded) openOnboarding();
        renderChats();
      }
      const rxOf = r => { const o = {}; Object.entries(r || {}).forEach(([e, a]) => { if (a.length) o[e] = { n: a.length, me: a.includes(TG_SYNC.uid) }; }); return o; };
      async function syncNow() {
        if (!NET.on || NET.busy) return; NET.busy = true;
        try {
          const r = await TG_SYNC.api('/api/sync?since=' + NET.since);
          NET.since = Math.max(0, r.now - 3000);
          if (ME && r.walletRev !== walletRev) refreshWallet();
          let changed = false;
          r.chats.forEach(sc => {
            let c = st.chats.find(x => x.id === sc.id);
            if (!c) {
              const hid = (st.hidden || {})[sc.id];
              if (hid && !r.messages.some(m => m.chatId === sc.id && m.ts > hid && m.from !== TG_SYNC.uid)) return;
              if (hid) delete st.hidden[sc.id];
              c = mkChat(sc.id, sc.peer ? sc.peer.name : (sc.title || 'Чат'), sc.peer && sc.peer.username); st.chats.unshift(c); changed = true;
            }
            if (sc.peer) { if (c.name !== sc.peer.name) { c.name = sc.peer.name; c.letter = (c.name[0] || '?').toUpperCase(); changed = true; } c.username = sc.peer.username; c.avatar = sc.peer.avatar || null; c.peerId = sc.peer.id; c.lastSeen = sc.peer.lastSeen; }
            if (!!c.typing !== !!sc.typing) { c.typing = !!sc.typing; changed = true; }
            if ((c.peerRead || 0) !== sc.peerRead) { c.peerRead = sc.peerRead; changed = true; }
          });
          r.messages.forEach(sm => {
            const c = st.chats.find(x => x.id === sm.chatId); if (!c) return;
            let m = c.msgs.find(x => x.sid === sm.id || (sm.cid && x.cid === sm.cid));
            if (sm.deleted) { if (m) { c.msgs.splice(c.msgs.indexOf(m), 1); changed = true; } return; }
            const mine = sm.from === TG_SYNC.uid;
            if (!m) { m = {}; c.msgs.push(m); changed = true; if (!mine && !(curChatId === c.id && !document.hidden)) c.unread = (c.unread || 0) + 1; }
            Object.assign(m, { sid: sm.id, cid: sm.cid, ts: sm.ts, out: mine, kind: sm.kind === 'gift' ? undefined : sm.kind, type: sm.kind === 'gift' ? 'gift' : undefined, gift: sm.gift || undefined,
              text: sm.text || '', url: sm.fileUrl || undefined, dur: sm.dur || undefined, voice: sm.kind === 'voice' ? { dur: sm.dur || 1 } : undefined, reply: sm.replyText || undefined,
              edited: sm.edited || undefined, time: hm2(sm.ts), rx: rxOf(sm.reactions) });
            if (sm.kind === 'gift' && sm.gift) giftArrived(sm, mine);
            if (c.id === curChatId && !mine) markRead(c);
          });
          st.chats.forEach(c => {
            if (!c.msgs.length) return;
            c.msgs.sort((a, b) => (a.ts || 0) - (b.ts || 0));
            c.msgs.forEach(m => { if (m.out && m.sid) { const s = c.peerRead >= m.ts ? 'read' : 'sent'; if (m.status !== s) { m.status = s; changed = true; } } });
            const l = c.msgs[c.msgs.length - 1]; if (l && l.ts) { c.lastTs = l.ts; c.prev = (l.out ? 'Вы: ' : '') + labelOf(l); c.time = hm2(l.ts); }
          });
          const cc = curChat(); if (cc && !cc.local && !xRec) $('chatSub').textContent = statusOf(cc);
          netRetry();
          if (changed) { st.chats.sort((a, b) => (b.lastTs || 0) - (a.lastTs || 0)); save(); renderChats(); if (curChatId) renderFeed(); }
        } catch (e) { if (e && e.status === 401) sessionLost(); /* иначе нет сети: попробуем позже */ } finally { NET.busy = false; }
      }

      // ---- онбординг: имя и @username
      const onb = document.createElement('div');
      onb.className = 'onb'; $('chatScreen').parentElement.appendChild(onb);
      function openOnboarding() {
        onb.innerHTML = `<div class="onb-card"><div class="onb-logo">✈️</div><h2>Добро пожаловать в tagengram</h2><p>Как тебя зовут и какой будет твой @username?</p>
          <input id="onbName" maxlength="40" placeholder="Имя" value="${esc(st.profile.first || '')}"><div class="onb-at"><span>@</span><input id="onbUser" maxlength="24" placeholder="username" value="${esc(st.profile.username || '')}"></div>
          <div class="onb-err" id="onbErr"></div><button class="btn-primary" id="onbGo">Начать</button></div>`;
        onb.classList.add('open');
      }
      onb.addEventListener('click', async e => {
        if (!e.target.closest('#onbGo')) return;
        const name = $('onbName').value.trim(), un = $('onbUser').value.trim().replace(/^@/, '');
        if (name.length < 2) { $('onbErr').textContent = 'Имя от 2 символов'; return; }
        if (!/^[A-Za-z0-9_]{3,24}$/.test(un)) { $('onbErr').textContent = 'Username: 3–24 символа, латиница, цифры и _'; return; }
        if (NET.on) { try { await TG_SYNC.api('/api/users/me', { method: 'PATCH', body: JSON.stringify({ name, username: un }) }); } catch (er) { $('onbErr').textContent = 'Этот username занят, придумай другой'; return; } }
        st.profile.first = name; st.profile.last = ''; st.profile.username = un; st.onboarded = true;
        save(); renderAll(); onb.classList.remove('open'); toast('Готово! Найди друга в «✏️»'); setTimeout(handleInvite, 300);
      });

      // ---- новый чат
      const nc = document.createElement('div');
      nc.className = 'nc-sheet'; $('chatScreen').parentElement.appendChild(nc);
      const newBtn = document.createElement('button');
      newBtn.className = 'icon-btn'; newBtn.textContent = '✏️'; newBtn.title = 'Новый чат'; $('chatsSearchToggle').before(newBtn);
      function openNew() {
        nc.innerHTML = `<div class="nc-grab"></div><h3>Новый чат</h3>
          <input id="ncQ" placeholder="${NET.on ? 'Поиск по @username или имени' : 'Имя контакта (демо без сервера)'}" autocomplete="off"><div id="ncRes"></div>`;
        nc.classList.add('open'); setTimeout(() => $('ncQ').focus(), 250);
        let t; $('ncQ').oninput = () => {
          clearTimeout(t); const q = $('ncQ').value.trim();
          if (!NET.on) { $('ncRes').innerHTML = q ? `<button class="nc-row" data-local="${esc(q)}"><div class="av s" style="background:hsl(${hueOf(q)},65%,50%)">${esc(q[0].toUpperCase())}</div><b>Создать «${esc(q)}»</b></button>` : ''; return; }
          if (q.replace('@', '').length < 2) { $('ncRes').innerHTML = ''; return; }
          t = setTimeout(async () => {
            try {
              const us = (await TG_SYNC.api('/api/users?q=' + encodeURIComponent(q))).filter(u => u.id !== TG_SYNC.uid);
              $('ncRes').innerHTML = us.length ? us.map(u => `<button class="nc-row" data-u="${esc(u.username)}"><div class="av s" style="background:hsl(${hueOf(u.name)},65%,50%)">${esc(u.name[0].toUpperCase())}</div><div><b>${esc(u.name)}</b><i>@${esc(u.username)}</i></div></button>`).join('') : '<div class="nc-none">Никого не нашли. Пусть друг зарегистрируется и выберет username.</div>';
            } catch (er) { $('ncRes').innerHTML = '<div class="nc-none">Нет связи с сервером</div>'; }
          }, 300);
        };
      }
      newBtn.onclick = openNew;
      document.addEventListener('click', async e => {
        if (e.target.closest('#ecNew')) { openNew(); return; }
        const u = e.target.closest('[data-u]'), l = e.target.closest('[data-local]');
        if (l && nc.contains(l)) {
          const c = mkChat('l-' + Date.now(), l.dataset.local, '', { local: true }); st.chats.unshift(c); nc.classList.remove('open'); save(); renderChats(); openChat(c.id);
        } else if (u && nc.contains(u)) {
          try { const r = await TG_SYNC.api('/api/chats', { method: 'POST', body: JSON.stringify({ members: [u.dataset.u] }) }); nc.classList.remove('open'); await syncNow(); openChat(r.id); }
          catch (er) { toast(er.message); }
        } else if (nc.classList.contains('open') && !e.target.closest('.nc-sheet') && !e.target.closest('#ecNew') && e.target !== newBtn) nc.classList.remove('open');
      });

      // ---- музыка: добавление, сохранение между запусками
      const idbOpen = () => new Promise((ok, no) => { const r = indexedDB.open('tahengram', 1); r.onupgradeneeded = () => r.result.createObjectStore('blobs'); r.onsuccess = () => ok(r.result); r.onerror = no; });
      const idbPut = async (k, v) => { const db = await idbOpen(); return new Promise((ok, no) => { const t = db.transaction('blobs', 'readwrite'); t.objectStore('blobs').put(v, k); t.oncomplete = ok; t.onerror = no; }); };
      const idbGet = async k => { const db = await idbOpen(); return new Promise((ok, no) => { const r = db.transaction('blobs').objectStore('blobs').get(k); r.onsuccess = () => ok(r.result); r.onerror = no; }); };
      async function restoreTracks() {
        for (const t of st.tracks) if (t.local && (!t.src || t.src.startsWith('blob:'))) { try { const b = await idbGet(t.id); t.src = b ? URL.createObjectURL(b) : null; } catch (e) { t.src = null; } }
        renderMusicUI();
      }
      $('mp3FileInput').setAttribute('accept', 'audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac');
      $('mp3FileInput').onchange = e => {
        const files = [...e.target.files]; e.target.value = '';
        if (!files.length) return;
        files.forEach(file => {
          const id = 'mp3_' + Date.now() + Math.random().toString(36).slice(2, 6);
          const tr = { id, title: file.name.replace(/\.[^.]+$/, ''), artist: 'Локальный файл', album: 'tagengram MP3', src: URL.createObjectURL(file), cover: '🎵', local: true };
          st.tracks.unshift(tr); idbPut(id, file).catch(() => {});
          if (NET.on && file.size < 14e6) TG_SYNC.upload(file, 'audio').then(u => { tr.src = u; tr.local = false; save(); }).catch(() => {});
        });
        st.trackIdx = 0; playTrack(true); renderMusicUI(); save(); toast('Музыка добавлена в плейлист');
      };
      const addMus = document.createElement('button');
      addMus.className = 'btn-primary add-music'; addMus.textContent = '＋ Добавить музыку с телефона'; $('playlistRows').before(addMus);
      addMus.onclick = () => $('mp3FileInput').click();

      // ---- фон профиля
      const PB = [['Аврора', 'linear-gradient(160deg,#0f2027,#2c5364 40%,#2ecc71)'], ['Закат', 'linear-gradient(160deg,#3b0764,#9d174d 55%,#f97316)'], ['Океан', 'linear-gradient(170deg,#022c42,#0b6e8a 60%,#38bdf8)'], ['Космос', 'radial-gradient(120% 70% at 70% 0%,#4338ca,#0b0b2a 60%,#000)'], ['Сакура', 'linear-gradient(160deg,#4a1d3f,#be185d 70%,#fda4af)'], ['Лес', 'linear-gradient(170deg,#052e16,#14532d 60%,#4d7c0f)'], ['Лёд', 'linear-gradient(170deg,#0c4a6e,#7dd3fc)'], ['Графит', 'linear-gradient(170deg,#18181b,#3f3f46)']];
      function applyProfBg() {
        const v = $('viewProfile'), a = $('profileAura'); if (!v) return; const b = st.profBg;
        v.classList.toggle('has-bg', !!b); a.style.display = b ? 'none' : '';
        if (!b) { v.style.backgroundImage = ''; v.style.backgroundSize = ''; return; }
        v.style.backgroundImage = b.type === 'img' ? `linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,.7)), url(${b.v})` : b.v;
        v.style.backgroundSize = b.type === 'img' ? 'cover' : '200% 200%'; v.style.backgroundPosition = 'center';
      }
      const pbs = document.createElement('div');
      pbs.className = 'nc-sheet pb-sheet'; $('chatScreen').parentElement.appendChild(pbs);
      function openPb() {
        pbs.innerHTML = `<div class="nc-grab"></div><h3>Фон профиля</h3><div class="pb-grid">${PB.map((p, i) => `<button data-pb="${i}" style="background:${p[1]}" class="${st.profBg && st.profBg.v === p[1] ? 'on' : ''}">${p[0]}</button>`).join('')}</div>
          <button class="btn-primary" id="pbUp">🖼 Своё фото</button><button class="btn-primary ghost" id="pbReset">Сбросить фон</button>`;
        pbs.classList.add('open');
      }
      pbs.addEventListener('click', e => {
        const g = e.target.closest('[data-pb]');
        if (g) { st.profBg = { type: 'grad', v: PB[+g.dataset.pb][1] }; }
        else if (e.target.closest('#pbReset')) { st.profBg = null; }
        else if (e.target.closest('#pbUp')) { pickFile('image/*', async f => { const b = await shrinkPhoto(f); const img = new Image(); img.onload = () => { const k = Math.min(1, 900 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = img.width * k; cv.height = img.height * k; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); st.profBg = { type: 'img', v: cv.toDataURL('image/jpeg', 0.8) }; save(); applyProfBg(); pbs.classList.remove('open'); toast('Фон профиля применён'); }; img.src = await blobToUrl(b); }); return; }
        else return;
        save(); applyProfBg(); pbs.classList.remove('open'); toast('Фон профиля применён');
      });
      const pbItem = document.createElement('button');
      pbItem.className = 'drop-item'; pbItem.textContent = '🖼 Фон профиля'; $('profDropdown').appendChild(pbItem);
      pbItem.onclick = () => { $('profDropdown').classList.remove('open'); openPb(); };
      document.addEventListener('pointerdown', e => { if (!e.target.closest('.pb-sheet') && !e.target.closest('.drop-item')) pbs.classList.remove('open'); }, true);

      // ---- оживление: сердечки, волна при нажатии
      function burst(x, y, e) {
        for (let i = 0; i < 7; i++) {
          const s = document.createElement('span'); s.className = 'burst'; s.textContent = e; s.style.left = x + 'px'; s.style.top = y + 'px';
          s.style.setProperty('--dx', (Math.random() * 140 - 70) + 'px'); s.style.setProperty('--dr', (Math.random() * 70 - 35) + 'deg'); s.style.animationDelay = (i * 40) + 'ms';
          document.body.appendChild(s); setTimeout(() => s.remove(), 1100);
        }
      }
      window.addEventListener('pointerdown', e => {
        const t = e.target.closest('.chat-item,.set-row,.p-btn,.btn-primary,.drop-item,.nc-row'); if (!t) return;
        const r = t.getBoundingClientRect(), s = document.createElement('span'); s.className = 'ripple';
        s.style.left = (e.clientX - r.left) + 'px'; s.style.top = (e.clientY - r.top) + 'px'; t.appendChild(s); setTimeout(() => s.remove(), 600);
      }, true);

      restoreTracks(); applyProfBg(); renderChats();
      netInit();


      /* ============================================================
         СЛОЙ «КАК TELEtagenStars iOS»: хвостики и группы пузырей, свайп-ответ, свайп-назад,
         подъём пузыря в меню, пилюля-композер, плавающий док с пружиной
         ============================================================ */
      const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms || 8); } catch (e) {} };
      function grp(c, i) {
        const m = c.msgs[i], ok = x => x && !x.type && !m.type && x.out === m.out && x.kind !== 'circle' && m.kind !== 'circle';
        if (m.type) return '';
        const p = ok(c.msgs[i - 1]), n = ok(c.msgs[i + 1]);
        return !p && !n ? ' g-single tail' : !p ? ' g-first' : n ? ' g-mid' : ' g-last tail';
      }
      function closeChat() {
        const cs = $('chatScreen');
        if (!cs.classList.contains('open') || cs.classList.contains('closing')) return;
        cs.classList.add('closing'); $('phone').classList.remove('chat-open'); curChatId = null;
        setTimeout(() => { cs.classList.remove('open', 'closing'); cs.style.removeProperty('--dx'); renderChats(); }, 340);
      }
      const startReply = m => { replyTo = plain(m.text) || labelOf(m); $('replyText').textContent = 'Ответ: ' + replyTo; $('replyBar').classList.add('open'); inp.focus(); };

      // свайп влево по сообщению = ответить
      let sw = null;
      xFeed.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button) return;
        if (st.prefs && st.prefs.swipeReply === false) return;
        const w = e.target.closest('.msg-wrap');
        if (!w || w.classList.contains('center') || e.target.closest('video,.voice,a,.rx')) return;
        sw = { w, x: e.clientX, y: e.clientY, dx: 0, on: false, id: e.pointerId };
      });
      xFeed.addEventListener('pointermove', e => {
        if (!sw || e.pointerId !== sw.id) return;
        const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
        if (!sw.on) {
          if (dx < -10 && Math.abs(dx) > Math.abs(dy) * 1.5) { sw.on = true; clearTimeout(xPress); }
          else { if (Math.abs(dy) > 10) sw = null; return; }
        }
        sw.dx = Math.max(-92, Math.min(0, dx));
        sw.w.style.transition = 'none'; sw.w.style.transform = `translateX(${sw.dx * .85}px)`; sw.w.style.setProperty('--sw', Math.min(1, -sw.dx / 58));
        if (sw.dx < -58 && !sw.hit) { sw.hit = true; buzz(12); }
      });
      const swEnd = () => {
        if (!sw) return; const s = sw; sw = null;
        s.w.style.transition = 'transform .38s cubic-bezier(.2,1.5,.4,1)'; s.w.style.transform = ''; s.w.style.setProperty('--sw', 0);
        if (s.on && s.dx < -58) { const m = curChat().msgs[+s.w.id.slice(1)]; if (m) startReply(m); }
      };
      xFeed.addEventListener('pointerup', swEnd); xFeed.addEventListener('pointercancel', swEnd);

      // свайп от левого края = назад (как в iOS)
      const csr = $('chatScreen'); let eb = null;
      csr.addEventListener('pointerdown', e => { if (e.clientX - csr.getBoundingClientRect().left < 22) eb = { x: e.clientX, id: e.pointerId, dx: 0 }; });
      csr.addEventListener('pointermove', e => { if (!eb || e.pointerId !== eb.id) return; eb.dx = Math.max(0, e.clientX - eb.x); csr.style.transition = 'none'; csr.style.transform = `translateX(${eb.dx}px)`; });
      const ebEnd = () => { if (!eb) return; const d = eb.dx; eb = null; csr.style.transition = ''; csr.style.transform = ''; if (d > 90) { csr.style.setProperty('--dx', d + 'px'); closeChat(); } };
      csr.addEventListener('pointerup', ebEnd); csr.addEventListener('pointercancel', ebEnd);

      // контекстное меню: пузырь «поднимается» над размытым фоном
      let lift = null;
      function dropLift() { if (!lift) return; lift.ov.remove(); lift.hold.remove(); if (lift.el && lift.el.isConnected) lift.el.style.visibility = ''; lift = null; }
      function liftBubble(idx) {
        dropLift();
        const wrap = $('m' + idx), b = wrap && wrap.querySelector('.bubble'); if (!b) return;
        const cr = csr.getBoundingClientRect(), r = b.getBoundingClientRect();
        const ov = document.createElement('div'); ov.className = 'ctx-ov';
        const hold = document.createElement('div'); hold.className = 'ctx-hold ' + wrap.className.replace(/\bnew\b/, '');
        hold.style.cssText = `left:${r.left - cr.left}px;top:${r.top - cr.top}px;width:${r.width}px;`;
        hold.appendChild(b.cloneNode(true)); hold.querySelector('.bubble').removeAttribute('data-midx');
        csr.insertBefore(ov, xMenu); csr.insertBefore(hold, xMenu); wrap.style.visibility = 'hidden'; lift = { ov, hold, el: wrap }; buzz(10);
        requestAnimationFrame(() => {
          const mh = xMenu.offsetHeight, mw = xMenu.offsetWidth, out = wrap.classList.contains('out');
          let top = r.bottom - cr.top + 10; if (top + mh > cr.height - 10) top = Math.max(64, r.top - cr.top - mh - 10);
          xMenu.style.top = top + 'px'; xMenu.style.left = (out ? cr.width - mw - 14 : 14) + 'px';
        });
      }
      new MutationObserver(() => { if (!xMenu.classList.contains('open')) dropLift(); }).observe(xMenu, { attributes: true, attributeFilter: ['class'] });

      // композер как в iOS: «+» | пилюля с полем и смайлом | микрофон или отправка
      const pill = document.createElement('div');
      pill.className = 'c-pill'; form.insertBefore(pill, inp); pill.appendChild(inp); pill.appendChild(emoBtn);
      form.prepend(attBtn); attBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'; attBtn.classList.add('att');
      circBtn.style.display = 'none';
      mic.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15zm6-3.5a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.9V20H9.5a1 1 0 1 0 0 2h5a1 1 0 1 0 0-2H13v-2.6a6 6 0 0 0 5-5.9z"/></svg>';
      const sendB = form.querySelector('.send-btn');
      sendB.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
      const syncText = () => form.classList.toggle('has-text', !!inp.value.trim());
      inp.addEventListener('input', syncText); form.addEventListener('submit', () => { buzz(8); setTimeout(syncText, 0); });
      const att = document.createElement('div');
      att.className = 'att-sheet'; csr.appendChild(att);
      att.innerHTML = '<button data-a="media"><i>🖼</i>Фото или видео</button><button data-a="circle"><i>⭕</i>Видеосообщение</button><button data-a="gift"><i>🎁</i>Подарок</button>';
      attBtn.onclick = e => { att.classList.toggle('open'); buzz(6); };
      att.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return; att.classList.remove('open'); const a = b.dataset.a, c = curChat();
        if (a === 'media') pickFile('image/*,video/*', f => sendMedia(c, f.type.startsWith('video') ? 'video' : 'photo', f));
        if (a === 'circle') circOpen();
        if (a === 'gift') $('chatGiftBtn').click();
      });
      document.addEventListener('pointerdown', e => { if (!e.target.closest('.att-sheet') && !e.target.closest('.att')) att.classList.remove('open'); }, true);
      $('chatBack').innerHTML = '<svg viewBox="0 0 12 21" width="12" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2L2 10.5 10 19"/></svg>';

      // плавающий док: «пилюля» перетекает между вкладками
      const navEl = document.querySelector('.bottom-nav'), navPill = document.createElement('span');
      navPill.className = 'nav-pill'; navEl.prepend(navPill);
      const movePill = () => { const i = [...navEl.querySelectorAll('.nav-item')].findIndex(x => x.classList.contains('active')); navPill.style.transform = `translateX(${Math.max(0, i) * 100}%)`; };
      navEl.addEventListener('click', () => { buzz(6); requestAnimationFrame(movePill); }); movePill();
      document.addEventListener('click', e => { if (e.target.closest('.rx,[data-qr]')) buzz(8); });


      /* ============================================================
         ПРОФИЛИ ДРУГИХ ЛЮДЕЙ, подарок-«скин» профиля, летающие пузырьки, свайп-действия чатов,
         статус «в сети / печатает», @упоминания, повтор неотправленных
         ============================================================ */
      function statusOf(c) {
        if (c.local) return 'в сети';
        if (c.typing) return 'печатает…';
        const t = c.lastSeen; if (!t) return 'был(а) недавно';
        if (Date.now() - t < 90000) return 'в сети';
        const d = new Date(t);
        return 'был(а) ' + (d.toDateString() === new Date().toDateString() ? 'в ' + hm2(t) : d.toLocaleDateString('ru', { day: 'numeric', month: 'short' }));
      }
      let typT = 0;
      inp.addEventListener('input', () => {
        const c = curChat(); if (!c || !NET.on || c.local || !inp.value.trim() || Date.now() - typT < 2500) return;
        typT = Date.now(); TG_SYNC.api(`/api/chats/${c.id}/typing`, { method: 'POST', body: '{}' }).catch(() => {});
      });
      function netRetry() {
        st.chats.forEach(c => c.msgs.forEach(m => {
          if (m.out && !m.sid && m.status === 'failed' && m.cid && !m.type && !m.kind) { m.status = 'sending'; netPost(c, m).then(() => { save(); renderFeed(); }).catch(() => { m.status = 'failed'; }); }
        }));
      }

      // ---- пузырьки подарков: физика, а не CSS, поэтому летают всегда
      function BS() { return window.__bubSets || (window.__bubSets = new Set()); }
      function mountBubbles(box, list, owner) {
        BS().forEach(s => { if (s.box === box) BS().delete(s); });
        box.innerHTML = ''; const set = { box, items: [] };
        list.forEach((gf, i) => {
          const k = TG_GIFTS.look(gf), el = document.createElement('button');
          el.className = 'g-bub'; el.style.background = k.bg; el.innerHTML = giftArt(gf, 44); box.appendChild(el);
          const s = 64, W = box.clientWidth || 360, H = box.clientHeight || 300, a = Math.random() * 6.28;
          set.items.push({ el, s, x: Math.random() * (W - s), y: Math.random() * (H - s), vx: Math.cos(a) * .7, vy: Math.sin(a) * .7, ph: Math.random() * 6 });
          el.onclick = e => { e.stopPropagation(); openGiftView(gf, null, owner); };
        });
        BS().add(set);
      }
      function physTick(t) {
        requestAnimationFrame(physTick);
        BS().forEach(set => {
          const box = set.box; if (!box.isConnected) { BS().delete(set); return; }
          if (!box.offsetParent) return;
          const W = box.clientWidth, H = box.clientHeight, cx = W / 2, cy = 128;
          set.items.forEach(b => {
            b.x += b.vx; b.y += b.vy;
            if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx); } else if (b.x > W - b.s) { b.x = W - b.s; b.vx = -Math.abs(b.vx); }
            if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy); } else if (b.y > H - b.s) { b.y = H - b.s; b.vy = -Math.abs(b.vy); }
            const dx = b.x + b.s / 2 - cx, dy = b.y + b.s / 2 - cy, d = Math.hypot(dx, dy) || 1;
            if (d < 82) { b.vx += dx / d * .07; b.vy += dy / d * .07; }
            const sp = Math.hypot(b.vx, b.vy) || .01;
            if (sp > 1.4) { b.vx *= 1.4 / sp; b.vy *= 1.4 / sp; } else if (sp < .4) { b.vx *= 1.3; b.vy *= 1.3; }
            b.el.style.transform = `translate3d(${b.x}px,${b.y + Math.sin(t / 650 + b.ph) * 5}px,0) rotate(${Math.sin(t / 1000 + b.ph) * 10}deg)`;
          });
        });
      }
      requestAnimationFrame(physTick);
      function skinHtml(gf) { const k = TG_GIFTS.look(gf); return `<div class="g-skin" style="background:${k.bg}"><div class="gc-pat drift">${k.pat}${k.pat}</div></div>`; }
      function remountBubbles() {
        const v = $('viewProfile'); if (!v) return;
        const wear = st.wear || [], sig = wear.map(g => g.collection + g.edition).join('|');
        if (!gBub) { gBub = document.createElement('div'); gBub.id = 'gBubbles'; gBub.className = 'g-bubs'; v.prepend(gBub); }
        let sk = $('gSkin');
        if (!wear.length) { if (sk) sk.remove(); gBub._sig = ''; gBub.innerHTML = ''; v.classList.remove('has-skin'); return; }
        if (gBub._sig === sig) return; gBub._sig = sig;
        if (sk) sk.remove();
        v.insertAdjacentHTML('afterbegin', skinHtml(wear[wear.length - 1]).replace('class="g-skin"', 'class="g-skin" id="gSkin"'));
        v.classList.add('has-skin'); v.prepend(gBub); mountBubbles(gBub, wear, null);
      }

      // ---- профиль другого человека
      const peerEl = document.createElement('div');
      peerEl.className = 'peer-screen'; $('phone').appendChild(peerEl);
      let peerC = null;
      const closePeer = () => { peerEl.classList.add('closing'); setTimeout(() => peerEl.classList.remove('open', 'closing'), 320); peerC = null; };
      const synthGift = g => g.gift || { icon: g.icon, emoji: g.emoji, collection: g.name, edition: '#' + (1000 + (g.name.length * 137) % 3000), model: 'Classic', backdrop: 'Onyx Black', pattern: 'Starlight', from: g.from };
      function renderPeer(p) {
        const c = peerC; if (!c) return;
        const sg = (p.wear || [])[(p.wear || []).length - 1], av = p.avatar ? `<img src="${p.avatar}" alt="">` : esc((p.name || '?')[0].toUpperCase());
        peerEl.style.backgroundImage = p.bg ? p.bg.v : '';
        peerEl.innerHTML = `${sg ? skinHtml(sg) : ''}<div class="g-bubs"></div>
          <header class="ps-nav"><button data-p="back" class="ps-back">‹ Назад</button><button data-p="more">⋮</button></header>
          <div class="ps-scroll"><div class="ps-ava" style="background:${c.bg}">${av}</div>
            <h2>${esc(p.name)}${p.premium ? ' <span class="ps-star">⭐</span>' : ''}</h2><div class="ps-sub">${esc(statusOf(c))}</div>
            <div class="ps-actions"><button data-p="chat"><i>💬</i>Чат</button><button data-p="mute"><i>${c.muted ? '🔔' : '🔇'}</i>${c.muted ? 'Звук' : 'Тихо'}</button><button data-p="call"><i>📞</i>Звонок</button><button data-p="gift"><i>🎁</i>Подарок</button></div>
            <div class="ps-card">${p.bio ? `<div class="ps-row"><span>О себе</span><b>${esc(p.bio)}</b></div>` : ''}${p.username ? `<div class="ps-row"><span>Username</span><b class="acc">@${esc(p.username)}</b></div>` : ''}${!p.bio && !p.username ? '<div class="ps-row"><span>Информация</span><b>Пока пусто</b></div>' : ''}</div>
            <div class="ps-h">Подарки · ${(p.gifts || []).length}</div>
            <div class="ps-gifts">${(p.gifts || []).length ? p.gifts.map((g, i) => giftTile(g, `data-pg2="${i}"`)).join('') : '<div class="ps-empty">Пока нет подарков</div>'}</div></div>`;
        peerEl._p = p; mountBubbles(peerEl.querySelector('.g-bubs'), p.wear || [], p.name);
      }
      async function openPeer(c) {
        peerC = c; let p = { name: c.name, username: c.username, avatar: c.avatar, bio: c.local ? 'Демо-контакт: отвечает автоматически' : '', premium: false, wear: [], gifts: [], bg: null };
        if (c.demoKey) p = Object.assign(p, demoProfile(c.demoKey));
        if (c.got && c.got.length) p.gifts = c.got.slice().reverse().map(g => ({ name: TG_GIFTS.isUp(g) ? `${g.collection} ${g.edition}` : g.collection, emoji: g.emoji, icon: g.icon, from: g.from, gift: g })).concat(p.gifts || []);
        renderPeer(p); peerEl.classList.remove('closing'); peerEl.classList.add('open'); buzz(8);
        if (NET.on && c.peerId && !c.local) {
          try { const r = await TG_SYNC.api('/api/users/' + c.peerId + '/profile'); p = Object.assign(p, r); c.lastSeen = r.lastSeen; if (peerC === c) renderPeer(p); } catch (e) { /* покажем то, что есть */ }
        }
      }
      peerEl.addEventListener('click', e => {
        const c = peerC, b = e.target.closest('[data-p]'), t = e.target.closest('[data-pg2]');
        if (t) { openGiftView(synthGift(peerEl._p.gifts[+t.dataset.pg2]), null, peerEl._p.name); return; }
        if (!b || !c) return; const a = b.dataset.p;
        if (a === 'back') closePeer();
        if (a === 'mute') { c.muted = !c.muted; save(); renderPeer(peerEl._p); renderChats(); }
        if (a === 'call') toast('Звонки появятся позже 📞');
        if (a === 'chat') { closePeer(); openChat(c.id); }
        if (a === 'gift') { closePeer(); openChat(c.id); setTimeout(() => $('chatGiftBtn').click(), 480); }
      });
      async function openPeerByUsername(u) {
        if (!NET.on) { toast('@' + u + ': профили доступны при подключении к серверу'); return; }
        try {
          const us = await TG_SYNC.api('/api/users?q=' + encodeURIComponent(u)), f = us.find(x => x.username.toLowerCase() === u.toLowerCase());
          if (!f) { toast('Пользователь @' + u + ' не найден'); return; }
          if (f.id === TG_SYNC.uid) { $('navAvatar').closest('.nav-item').click(); return; }
          const r = await TG_SYNC.api('/api/chats', { method: 'POST', body: JSON.stringify({ members: [f.username] }) }); await syncNow();
          const c = st.chats.find(x => x.id === r.id); if (c) openPeer(c);
        } catch (er) { toast(er.message); }
      }
      document.addEventListener('click', e => {
        const mu = e.target.closest('.mention[data-mu]'); if (mu) { e.preventDefault(); e.stopPropagation(); openPeerByUsername(mu.dataset.mu); return; }
        if (e.target.closest('#chatHeaderOpen')) { e.stopImmediatePropagation(); const c = curChat(); if (c) openPeer(c); return; }
        const av = e.target.closest('.chat-item .av'); if (av) { e.stopPropagation(); const c = st.chats.find(x => x.id === av.closest('.chat-item').dataset.cid); if (c) openPeer(c); }
      }, true);

      // ---- действия над чатом по долгому нажатию: «Тихо / Закрепить / Удалить»
      let swAt = 0, hold = null;
      const chl = $('chatList');
      const closeActs = except => chl.querySelectorAll('.chat-item.open-a').forEach(x => { if (x !== except) { x.classList.remove('open-a'); x.querySelector('.ci-slide').style.transform = ''; } });
      const openActs = it => { closeActs(it); it.classList.add('open-a'); it.querySelector('.ci-slide').style.transform = 'translateX(-210px)'; swAt = Date.now(); buzz(15); };
      const stopHold = () => { if (hold) clearTimeout(hold.t); hold = null; };
      chl.addEventListener('pointerdown', e => {
        const it = e.target.closest('.chat-item'); if (!it || e.target.closest('.ci-acts') || (e.pointerType === 'mouse' && e.button)) return;
        stopHold(); hold = { x: e.clientX, y: e.clientY, t: setTimeout(() => openActs(it), 420) };
      });
      chl.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10) stopHold(); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => chl.addEventListener(ev, stopHold));
      chl.addEventListener('contextmenu', e => { const it = e.target.closest('.chat-item'); if (it) { e.preventDefault(); if (!it.classList.contains('open-a')) openActs(it); } });
      document.addEventListener('pointerdown', e => { if (!e.target.closest('.chat-item.open-a')) closeActs(); }, true);
      chl.addEventListener('click', e => {
        const it = e.target.closest('.chat-item'); if (!it) return;
        const act = e.target.closest('[data-ca]');
        if (act) {
          e.stopPropagation(); const c = st.chats.find(x => x.id === it.dataset.cid); if (!c) return;
          if (act.dataset.ca === 'mute') c.muted = !c.muted;
          if (act.dataset.ca === 'pin') c.pinned = !c.pinned;
          if (act.dataset.ca === 'del') { st.hidden = st.hidden || {}; st.hidden[c.id] = Date.now(); st.chats.splice(st.chats.indexOf(c), 1); toast('Чат удалён из списка'); }
          save(); renderChats(); return;
        }
        if (Date.now() - swAt < 600) { e.stopPropagation(); return; }
        if (it.classList.contains('open-a')) { e.stopPropagation(); closeActs(); }
      }, true);

      // ---- просмотр фото: потяни вниз, чтобы закрыть
      let vz = null; const vimg = viewer.querySelector('img');
      viewer.addEventListener('pointerdown', e => { vz = { y: e.clientY, dy: 0, id: e.pointerId }; });
      viewer.addEventListener('pointermove', e => { if (!vz || e.pointerId !== vz.id) return; vz.dy = e.clientY - vz.y; vimg.style.transition = 'none'; vimg.style.transform = `translateY(${vz.dy}px) scale(${1 - Math.min(.25, Math.abs(vz.dy) / 900)})`; viewer.style.background = `rgba(0,0,0,${Math.max(.3, .92 - Math.abs(vz.dy) / 500)})`; });
      viewer.addEventListener('pointerup', () => { if (!vz) return; const d = Math.abs(vz.dy); vz = null; vimg.style.transition = 'transform .3s var(--ios-ease)'; vimg.style.transform = ''; viewer.style.background = ''; if (d > 110) viewer.classList.remove('open'); });

      // ---- закрытие шторок свайпом вниз
      const swipeClose = sh => {
        let d = null;
        sh.addEventListener('pointerdown', e => { if (e.target.closest('input,button,.nc-row') && !e.target.closest('.nc-grab')) return; d = { y: e.clientY, id: e.pointerId }; });
        sh.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; const dy = Math.max(0, e.clientY - d.y); sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`; d.dy = dy; });
        sh.addEventListener('pointerup', () => { if (!d) return; const dy = d.dy || 0; d = null; sh.style.transition = ''; sh.style.transform = ''; if (dy > 100) sh.classList.remove('open'); });
      };
      document.querySelectorAll('.nc-sheet').forEach(swipeClose);
      remountBubbles();


      /* ============================================================
         ВИД ЧАТА КАК В CLAUDE, ПОИСК ЛЮДЕЙ, ДЕМО-АККАУНТЫ, ПОДАРКИ НА ПРОФИЛЕ
         ============================================================ */
      // многострочное поле ввода
      const growInp = () => { inp.style.height = 'auto'; inp.style.height = Math.min(150, inp.scrollHeight) + 'px'; };
      inp.addEventListener('input', growInp);
      form.addEventListener('submit', () => setTimeout(growInp, 0));
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey && !(st.prefs && st.prefs.enterSend === false) && window.matchMedia('(hover: hover)').matches) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true })); }
      });
      // ответ «печатается» по буквам, как у Claude
      function streamText(c, m, t) {
        let i = 0; const iv = setInterval(() => {
          i = Math.min(t.length, i + 2); m.text = t.slice(0, i);
          if (c.id === curChatId) { const el = document.querySelector('#msgFeed .msg-wrap:last-child .bubble'); if (el) renderFeed(); }
          if (i >= t.length) { clearInterval(iv); save(); renderChats(); }
        }, 32);
      }

      // демо-аккаунты для превью без сервера
      const DEMO_USERS = [
        { name: 'Алиса Морозова', username: 'alisa_moroz', bio: 'Люблю зиму, кофе и красивые подарки ❄️', wear: ['orb', 'santa', 'bells'], gifts: ['orb', 'santa', 'bells', 'wreath', 'ginger'], bg: 'linear-gradient(160deg,#0c4a6e,#7dd3fc)' },
        { name: 'Макс Ракета', username: 'max_rocket', bio: 'Скорость, космос и музыка 🚀', wear: ['rocket', 'car'], gifts: ['rocket', 'car', 'cup', 'watch'], bg: 'radial-gradient(120% 70% at 70% 0%,#4338ca,#0b0b2a 60%,#000)' },
        { name: 'Нина Луна', username: 'nina_moon', bio: 'Ночные прогулки и розы 🌹', wear: ['rose', 'crescent', 'perfume'], gifts: ['rose', 'crescent', 'perfume', 'heart', 'bear'], bg: 'linear-gradient(160deg,#4a1d3f,#be185d 70%,#fda4af)' },
        { name: 'Илья Dev', username: 'ilya_dev', bio: 'Пишу код, читаю книги 📕', wear: ['book', 'lamp'], gifts: ['book', 'lamp', 'crystal'], bg: 'linear-gradient(170deg,#18181b,#3f3f46)' }
      ];
      function mkGift(id, from) {
        const g = GIFTS.find(x => x.id === id) || GIFTS[0], R = TG_GIFTS.roll();
        return Object.assign({}, g, { uid: newUid(), upgraded: true, from, edition: TG_GIFTS.fmt(R.num), model: R.model[0], backdrop: R.backdrop[0], pattern: R.pattern[0], roll: { m: R.model[1], b: R.backdrop[1], p: R.pattern[1], supply: R.supply } });
      }
      function demoProfile(key) {
        const d = DEMO_USERS.find(x => x.username === key); if (!d) return {};
        if (!d._p) {
          const gifts = d.gifts.map(id => mkGift(id, d.name));
          d._p = { name: d.name, username: d.username, bio: d.bio, premium: true, bg: { type: 'grad', v: d.bg }, wear: d.wear.map(id => gifts.find(g => g.id === id) || mkGift(id, d.name)),
            gifts: gifts.map(g => ({ name: `${g.collection} ${g.edition}`, emoji: g.emoji, icon: g.icon, from: g.from, gift: g })) };
        }
        return d._p;
      }
      const userRow = (u, kind) => `<button class="nc-row" data-${kind}="${esc(u.username)}"><div class="av s" style="background:hsl(${hueOf(u.name)},65%,50%)">${u.avatar ? `<img src="${u.avatar}" alt="">` : esc(u.name[0].toUpperCase())}</div><div><b>${esc(u.name)}</b><i>@${esc(u.username)}${u.demo ? ' · демо' : ''}</i></div></button>`;
      async function loadDirectory(q) {
        const box = $('ncRes'), qq = q.replace(/^@/, '').toLowerCase();
        if (!NET.on) {
          const L = DEMO_USERS.filter(u => !qq || (u.name + ' ' + u.username).toLowerCase().includes(qq));
          box.innerHTML = '<div class="nc-note">Превью без сервера: здесь демо-аккаунты. Настоящих людей можно искать, когда запущен сервер (Render).</div>' + L.map(u => userRow(Object.assign({ demo: true }, u), 'demo')).join('') +
            (q ? `<button class="nc-row" data-local="${esc(q)}"><div class="av s" style="background:hsl(${hueOf(q)},65%,50%)">${esc(q[0].toUpperCase())}</div><b>Создать контакт «${esc(q)}»</b></button>` : ''); return;
        }
        try {
          const us = (await TG_SYNC.api('/api/users?q=' + encodeURIComponent(qq))).filter(u => u.id !== TG_SYNC.uid);
          box.innerHTML = us.length ? us.map(u => userRow(u, 'u')).join('') : `<div class="nc-none">${q ? 'Никого не нашли' : 'Пока больше никто не зарегистрировался. Отправь другу ссылку-приглашение.'}</div>`;
        } catch (er) { box.innerHTML = '<div class="nc-none">Нет связи с сервером</div>'; }
      }
      const inviteLink = () => location.origin + location.pathname + '#u=' + (st.profile.username || '');
      function openNew() {
        nc.innerHTML = '<div class="nc-grab"></div><h3>Новый чат</h3><input id="ncQ" placeholder="Поиск по имени или @username" autocomplete="off"><button class="nc-invite" id="ncInv">🔗 Скопировать мою ссылку-приглашение</button><div id="ncRes"></div>';
        nc.classList.add('open'); loadDirectory('');
        let t; $('ncQ').oninput = () => { clearTimeout(t); t = setTimeout(() => loadDirectory($('ncQ').value.trim()), 250); };
      }
      newBtn.onclick = openNew;
      document.addEventListener('click', e => {
        if (e.target.closest('#ncInv')) {
          const link = inviteLink();
          if (navigator.share) navigator.share({ title: 'tagengram', text: 'Пиши мне в tagengram', url: link }).catch(() => {});
          else { try { navigator.clipboard.writeText(link); } catch (er) {} toast('Ссылка скопирована: ' + link); }
          return;
        }
        const d = e.target.closest('[data-demo]');
        if (d && nc.contains(d)) {
          const u = DEMO_USERS.find(x => x.username === d.dataset.demo); let c = st.chats.find(x => x.demoKey === u.username);
          if (!c) { c = mkChat('l-' + u.username, u.name, u.username, { local: true, demoKey: u.username }); st.chats.unshift(c); }
          nc.classList.remove('open'); save(); renderChats(); openChat(c.id);
        }
      });
      function handleInvite() {
        const m = /[#&]u=([A-Za-z0-9_]{3,24})/.exec(location.hash); if (!m || !st.onboarded) return;
        history.replaceState(null, '', location.pathname + location.search); openPeerByUsername(m[1]);
      }
      setTimeout(handleInvite, 1500);

      // ---- подарки на профиле: менеджер
      const wearSheet = document.createElement('div');
      wearSheet.className = 'nc-sheet'; $('phone').appendChild(wearSheet);
      const wearKey = g => g.collection + '|' + g.edition;
      const giftOf = g => g.gift || synthGift(g);
      function renderWearSheet() {
        const list = st.myGifts || [], worn = new Set((st.wear || []).map(wearKey));
        wearSheet.innerHTML = `<div class="nc-grab"></div><h3>Подарки на профиле</h3><p class="nc-note">Выбери подарки: они полетят пузырьками вокруг аватарки, а последний выбранный покрасит профиль.</p>` +
          (list.length ? list.map((g, i) => { const gf = giftOf(g); return `<button class="nc-row" data-wi2="${i}"><span class="tile-art mini" style="background:${TG_GIFTS.look(gf).bg}">${g.icon ? giftArt(g, 38) : (g.emoji || '🎁')}</span><div><b>${esc(g.name)}</b><i>${esc(gf.model)} · ${esc(gf.backdrop)}</i></div><em class="wr-tg ${worn.has(wearKey(gf)) ? 'on' : ''}">${worn.has(wearKey(gf)) ? 'На профиле' : 'Добавить'}</em></button>`; }).join('')
            : '<div class="nc-none">У тебя пока нет подарков. Купи их за tagenStars (нажми 💎 «Баланс») или получи в чате.</div><button class="btn-primary" id="wrGram">Открыть tagenStars</button>');
      }
      wearSheet.addEventListener('click', e => {
        if (e.target.closest('#wrGram')) { wearSheet.classList.remove('open'); openGramScreen(); return; }
        const r = e.target.closest('[data-wi2]'); if (!r) return;
        const gf = giftOf(st.myGifts[+r.dataset.wi2]); st.wear = st.wear || [];
        const i = st.wear.findIndex(w => wearKey(w) === wearKey(gf));
        if (i >= 0) st.wear.splice(i, 1); else { if (st.wear.length >= 8) st.wear.shift(); st.wear.push(gf); confetti(); }
        save(); remountBubbles(); renderWearSheet(); buzz(10); const b = $('wearMgr'); if (b) b.textContent = `✨ Подарки на профиле · ${st.wear.length}`;
      });
      swipeClose(wearSheet);
      const wearMgr = document.createElement('button');
      wearMgr.id = 'wearMgr'; wearMgr.className = 'btn-primary ghost wear-mgr'; wearMgr.textContent = `✨ Подарки на профиле · ${(st.wear || []).length}`; $('profBio').after(wearMgr);
      wearMgr.onclick = () => { renderWearSheet(); wearSheet.classList.add('open'); };
      document.addEventListener('pointerdown', e => { if (!e.target.closest('.nc-sheet') && !e.target.closest('#wearMgr')) wearSheet.classList.remove('open'); }, true);
      document.querySelector('.profile-hero') && applyAppearance();


      /* ============================================================
         МАКСИМУМ: улучшение подарков, звонки, настройки с переключателями, FAB, закреплённые
         ============================================================ */
      function newUid() { return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
      function decorateSections() {
        const items = [...$('chatList').querySelectorAll('.chat-item')], p = items.filter(x => x.classList.contains('pinned'));
        if (!p.length) return;
        p[0].insertAdjacentHTML('beforebegin', '<div class="sec-lbl">📌 Закреплённые</div>');
        const rest = items.find(x => !x.classList.contains('pinned')); if (rest) rest.insertAdjacentHTML('beforebegin', '<div class="sec-lbl">Все чаты</div>');
      }
      function syncProfMeta() {
        const el = $('profUser'); if (!el) return;
        el.textContent = st.profile.username ? '@' + st.profile.username : 'Добавь username в настройках';
      }

      // ---- улучшение подарка: рулетка, и только после неё открываются модель, фон и узор
      function replaceGift(ng) {
        const same = g => g && g.uid && ng.uid && g.uid === ng.uid;
        (st.myGifts || []).forEach(e => { if (same(e.gift)) { e.gift = ng; e.name = `${ng.collection} ${ng.edition}`; } });
        (st.wear || []).forEach((w, i) => { if (same(w)) st.wear[i] = ng; });
        st.chats.forEach(c => c.msgs.forEach(m => { if (m.type === 'gift' && same(m.gift)) m.gift = ng; }));
      }
      function netUpgrade(ng) {
        if (!NET.on) return;
        st.chats.forEach(c => c.msgs.forEach(m => { if (m.type === 'gift' && m.sid && m.gift && m.gift.uid === ng.uid) TG_SYNC.api(`/api/messages/${m.sid}/upgrade`, { method: 'POST', body: JSON.stringify({ gift: ng }) }).catch(() => {}); }));
      }
      function giftArrived(sm, mine) {
        const g = sm.gift; st.gotG = st.gotG || {};
        if (g.uid && TG_GIFTS.isUp(g)) replaceGift(g);
        if (!mine && !st.gotG[sm.id]) {
          st.gotG[sm.id] = 1;
          if (!ME) st.myGifts.unshift({ name: TG_GIFTS.isUp(g) ? `${g.collection} ${g.edition}` : g.collection, emoji: g.emoji, icon: g.icon, from: g.from, gift: g });
          if (Date.now() - sm.ts < 20000) { toast(`🎁 Подарок «${g.collection}» от ${g.from || 'друга'}`); buzz(20); }
          renderAll();
        }
      }
      const upg = document.createElement('div');
      upg.className = 'upg-ov'; $('phone').appendChild(upg);
      function upgOverlay(base, ng, done) {
        const G = TG_GIFTS, L = { m: G.MODELS, b: G.BACKDROPS, p: G.PATTERNS }, fin = { m: ng.model, b: ng.backdrop, p: ng.pattern }, stop = { m: 1000, b: 1650, p: 2300 }, t0 = Date.now();
        upg.innerHTML = `<div class="upg-card" id="upgCard"><div class="gc-pat" id="upgPat"></div><div class="upg-art">${giftArt(base, 150)}</div><div class="upg-t">${esc(base.collection)}</div><div class="upg-n" id="upgN">#????</div></div>
          <div class="roll-reels" id="upgReels"></div><button class="btn-primary" id="upgOk" disabled>Улучшаем…</button>`;
        upg.classList.add('open');
        const timer = setInterval(() => {
          const el = Date.now() - t0, cur = {}, ok = {};
          ['m', 'b', 'p'].forEach(k => { ok[k] = el >= stop[k]; cur[k] = ok[k] ? L[k].find(x => x[0] === fin[k]) : L[k][Math.random() * L[k].length | 0]; });
          $('upgCard').style.background = `radial-gradient(circle at 50% 30%, ${cur.b[2]}, ${cur.b[3]} 88%)`; $('upgPat').textContent = (cur.p[2] + ' ').repeat(48);
          $('upgReels').innerHTML = [['Модель', cur.m, 'm'], ['Фон', cur.b, 'b'], ['Узор', cur.p, 'p']].map(([t, v, k]) => `<div class="reel ${ok[k] ? 'ok' : ''}"><span>${t}</span><b>${esc(v[0])}</b><i>${ok[k] ? v[1] + '%' : '…'}</i></div>`).join('');
          if (ok.p) { clearInterval(timer); $('upgN').textContent = `${ng.edition} / ${ng.roll.supply.toLocaleString('en-US')}`; $('upgCard').classList.add('done'); $('upgOk').disabled = false; $('upgOk').textContent = 'Готово'; buzz(25); done(); }
        }, 75);
        $('upgOk').onclick = () => upg.classList.remove('open');
      }
      function doUpgrade(gf) {
        if (ME) { serverUpgrade(gf); return; }
        const cost = TG_GIFTS.upgradeCost(gf);
        if (st.balance < cost) { toast(`Нужно ${cost} tagenStars для улучшения. Пополни 💎 Баланс`); return; }
        const ng = TG_GIFTS.applyRoll(gf, TG_GIFTS.roll());
        upgOverlay(gf, ng, () => {
          st.balance -= cost; st.txs.unshift({ title: 'Улучшение: ' + gf.collection, delta: '-' + cost, time: nowHm() });
          replaceGift(ng); netUpgrade(ng); save(); applyAppearance(); renderAll(); renderFeed(); confetti(); $('giftInspectModal').classList.remove('open');
        });
      }

      // окно отправки: сначала обычный подарок, «Улучшить сразу» открывает фон и узор
      let upNow = false, rollTimer = null;
      function paintPreview(g, traits) {
        const up = TG_GIFTS.isUp(g), k = TG_GIFTS.look(g);
        $('rollPrev').style.background = k.bg;
        $('rollPrev').innerHTML = `${up ? `<div class="gc-pat">${k.pat}</div>` : ''}<div class="rp-art ${up ? 'done' : ''}">${giftArt(g, 110)}</div><div class="rp-t">${esc(g.collection)} <span>${up ? esc(g.edition) : g.price + ' ★'}</span></div>`;
        $('rollReels').innerHTML = traits ? [['Модель', traits.m], ['Фон', traits.b], ['Узор', traits.p]].map(([t, v]) => `<div class="reel ${v[2] ? 'ok' : ''}"><span>${t}</span><b>${esc(v[0])}</b><i>${v[2] ? v[1] + '%' : '…'}</i></div>`).join('') : '<div class="reel-hint">Фон, узор и модель откроются после улучшения подарка</div>';
      }
      function startRoll() {
        clearInterval(rollTimer); upNow = false; window.TG_ROLL = null;
        const base = GIFTS.find(x => x.id === chosenGift) || GIFTS[0];
        paintPreview(base, null);
        $('rollBtn').textContent = `⬆️ Улучшить сразу · +${TG_GIFTS.upgradeCost(base)} tagenStars`; $('sendCenterGiftBtn').disabled = false;
      }
      $('rollBtn').onclick = () => {
        if (upNow) { startRoll(); return; }
        if (ME) { upNow = true; window.TG_ROLL = { server: true }; $('rollReels').innerHTML = '<div class="reel-hint">Модель, фон и узор выпадут при отправке</div>'; $('rollBtn').textContent = '✖ Отправить без улучшения'; return; }
        const base = GIFTS.find(x => x.id === chosenGift) || GIFTS[0], G = TG_GIFTS, R = G.roll(), t0 = Date.now();
        if (st.balance < base.price + G.upgradeCost(base)) { toast('Не хватает tagenStars на подарок и улучшение'); return; }
        upNow = true; window.TG_ROLL = null; $('sendCenterGiftBtn').disabled = true; clearInterval(rollTimer);
        const L = { m: G.MODELS, b: G.BACKDROPS, p: G.PATTERNS }, fin = { m: R.model, b: R.backdrop, p: R.pattern }, stop = { m: 800, b: 1300, p: 1800 };
        rollTimer = setInterval(() => {
          const el = Date.now() - t0, cur = {};
          ['m', 'b', 'p'].forEach(k => { cur[k] = el >= stop[k] ? fin[k].concat([1]).slice(0, 3).map((v, i) => i === 2 && k === 'p' ? fin[k][2] : v) : L[k][Math.random() * L[k].length | 0]; });
          const traits = { m: el >= stop.m ? [R.model[0], R.model[1], true] : [cur.m[0], 0, false], b: el >= stop.b ? [R.backdrop[0], R.backdrop[1], true] : [cur.b[0], 0, false], p: el >= stop.p ? [R.pattern[0], R.pattern[1], true] : [cur.p[0], 0, false] };
          const tmp = Object.assign({}, base, { upgraded: true, edition: el >= stop.p ? G.fmt(R.num) : '#????', backdrop: (el >= stop.b ? R.backdrop : cur.b)[0], pattern: (el >= stop.p ? R.pattern : cur.p)[0], model: R.model[0] });
          paintPreview(tmp, traits);
          if (el >= stop.p) { clearInterval(rollTimer); window.TG_ROLL = R; $('sendCenterGiftBtn').disabled = false; $('rollBtn').textContent = '✖ Отправить без улучшения'; buzz(20); }
        }, 75);
      };
      $('giftChoices').addEventListener('click', e => { if (e.target.closest('[data-g]')) setTimeout(startRoll, 0); });

      // ---- кнопка «новый чат» поверх списка
      const fabNew = document.createElement('button');
      fabNew.className = 'fab-new'; fabNew.setAttribute('aria-label', 'Новый чат');
      fabNew.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
      $('viewChats').appendChild(fabNew); fabNew.onclick = openNew;

      // ---- скрепка и камера в поле ввода
      attBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.4 11.1l-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8"/></svg>';
      const camBtn = document.createElement('button');
      camBtn.type = 'button'; camBtn.className = 'x-ic cam'; camBtn.title = 'Камера';
      camBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
      pill.appendChild(camBtn);
      camBtn.onclick = () => { const c = curChat(); if (c) pickFile('image/*', f => sendMedia(c, 'photo', f), 'environment'); };

      // ---- звонки (интерфейс; без настоящего звука, это отмечено в экране)
      let call = null;
      const callEl = document.createElement('div');
      callEl.className = 'call-screen'; $('phone').appendChild(callEl);
      const callSheet = document.createElement('div');
      callSheet.className = 'nc-sheet'; $('phone').appendChild(callSheet); swipeClose(callSheet);
      const avHtml = c => c.avatar ? `<img src="${c.avatar}" alt="">` : esc(c.letter || (c.name || '?')[0]);
      function renderCalls() {
        const L = st.calls || [], box = $('callList'); if (!box) return;
        box.innerHTML = L.length ? '<div class="sec-lbl">Недавние</div>' + L.map((x, i) => `<div class="call-row" data-cr="${i}"><div class="av" style="width:48px;height:48px;font-size:19px;background:${x.bg};color:#fff">${esc(x.letter)}</div><div class="call-mid"><b class="${x.missed ? 'miss' : ''}">${esc(x.name)}</b><i>${x.missed ? '↙ Пропущенный' : (x.dir === 'in' ? '↙ Входящий' : '↗ Исходящий')}${x.dur ? ' · ' + fmtDur(x.dur) : ''}</i></div><span class="call-t">${hm2(x.ts)}</span><button class="call-back" data-cb="${i}">📞</button></div>`).join('')
          : '<div class="empty-chats"><div class="ec-ico">📞</div><b>Звонков пока нет</b><p>Здесь появится история звонков</p><button class="btn-primary" id="callPick">Позвонить</button></div>';
      }
      function openCallPicker() {
        callSheet.innerHTML = '<div class="nc-grab"></div><h3>Кому позвонить</h3>' + (st.chats.length ? st.chats.map(c => `<button class="nc-row" data-cp="${c.id}"><div class="av s" style="background:${c.bg};color:#fff">${avHtml(c)}</div><b>${esc(c.name)}</b></button>`).join('') : '<div class="nc-none">Сначала создай чат (кнопка ✏️)</div>');
        callSheet.classList.add('open');
      }
      function callTick() { const s = ((Date.now() - call.t0) / 1000) | 0; const el = $('callSt'); if (el) el.textContent = fmtDur(s); }
      function startCall(c, video) {
        if (call) return; call = { c, st: 'ring', t0: 0 };
        callEl.style.background = `linear-gradient(180deg, hsl(${hueOf(c.name)},45%,22%), #05050a 75%)`;
        callEl.innerHTML = `<div class="call-top">${video ? 'Видеозвонок' : 'Звонок'} · демо, без звука</div><div class="call-wrap"><i></i><i></i><i></i><div class="call-ava" style="background:${c.bg};color:#fff">${avHtml(c)}</div></div><h2>${esc(c.name)}</h2><div class="call-st" id="callSt">Вызов…</div>
          <div class="call-btns"><button data-k="mute"><i>🎙</i><span>Микрофон</span></button><button data-k="spk"><i>🔊</i><span>Динамик</span></button><button data-k="cam"><i>📹</i><span>Видео</span></button><button data-k="end" class="end"><i>📞</i><span>Завершить</span></button></div>`;
        callEl.classList.add('open'); buzz(25);
        call.tm = setTimeout(() => {
          if (!call) return;
          if (c.local) { call.st = 'on'; call.t0 = Date.now(); call.iv = setInterval(callTick, 500); callTick(); }
          else { $('callSt').textContent = 'Нет ответа'; setTimeout(() => endCall(), 1300); }
        }, 2400);
      }
      function endCall() {
        if (!call) return; const c = call.c, dur = call.t0 ? Math.round((Date.now() - call.t0) / 1000) : 0;
        clearTimeout(call.tm); clearInterval(call.iv);
        st.calls = st.calls || []; st.calls.unshift({ chatId: c.id, name: c.name, bg: c.bg, letter: c.letter || (c.name || '?')[0], dir: 'out', ts: Date.now(), dur, missed: !dur });
        call = null; callEl.classList.remove('open'); save(); renderCalls();
      }
      callEl.addEventListener('click', e => {
        const b = e.target.closest('[data-k]'); if (!b) return; buzz(10);
        if (b.dataset.k === 'end') endCall(); else b.classList.toggle('on');
      });
      document.addEventListener('click', e => {
        if (e.target.closest('#callPick') || e.target.closest('#callsNew')) { openCallPicker(); return; }
        const cp = e.target.closest('[data-cp]'); if (cp) { callSheet.classList.remove('open'); const c = st.chats.find(x => x.id === cp.dataset.cp); if (c) startCall(c, false); return; }
        const cb = e.target.closest('[data-cb]'); if (cb) { const x = st.calls[+cb.dataset.cb], c = st.chats.find(y => y.id === x.chatId); if (c) startCall(c, false); else toast('Чат с этим контактом удалён'); return; }
        if (e.target.closest('#chatCallBtn')) { const c = curChat(); if (c) startCall(c, false); }
      });
      const callBtn = document.createElement('button');
      callBtn.className = 'icon-btn'; callBtn.id = 'chatCallBtn'; callBtn.title = 'Позвонить';
      callBtn.innerHTML = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>';
      $('chatGiftBtn').before(callBtn);
      document.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => { if (b.dataset.nav === 'viewCalls') renderCalls(); }));

      // ---- настройки: страницы с переключателями и поиск
      const SP = {
        privacy: { title: 'Конфиденциальность', groups: [
          { h: 'Кто что видит', items: [{ t: 'sw', k: 'showOnline', l: 'Показывать «в сети»', d: true }, { t: 'sw', k: 'showAvatar', l: 'Показывать фото профиля', d: true }, { t: 'seg', k: 'whoWrite', l: 'Кто может писать мне', o: [['all', 'Все'], ['contacts', 'Контакты']], d: 'all' }, { t: 'seg', k: 'whoCall', l: 'Кто может звонить', o: [['all', 'Все'], ['contacts', 'Контакты'], ['none', 'Никто']], d: 'all' }] },
          { h: 'Безопасность', items: [{ t: 'sw', k: 'confirmDel', l: 'Спрашивать при удалении', d: true }, { t: 'sw', k: 'appLock', l: 'Блокировка приложения', d: false }] }] },
        notif: { title: 'Уведомления', groups: [
          { h: 'Что показывать', items: [{ t: 'sw', k: 'nMsg', l: 'Сообщения', d: true }, { t: 'sw', k: 'nGift', l: 'Подарки', d: true }, { t: 'sw', k: 'nPrev', l: 'Показывать текст сообщения', d: true }, { t: 'sw', k: 'nBadge', l: 'Счётчик непрочитанных', d: true }] },
          { h: 'Звук', items: [{ t: 'sw', k: 'nSound', l: 'Звуки', d: true }, { t: 'sw', k: 'nVib', l: 'Вибрация', d: true }] }] },
        chats: { title: 'Настройки чатов', groups: [
          { h: 'Оформление', items: [{ t: 'seg', k: 'chatStyle', l: 'Вид чата', top: true, o: [['tg', 'Telegram'], ['claude', 'Claude']], d: 'tg' }, { t: 'seg', k: 'fs', l: 'Размер текста', o: [['s', 'Мелкий'], ['m', 'Средний'], ['l', 'Крупный']], d: 'm' }, { t: 'sw', k: 'anim', l: 'Анимации', top: true, d: true }, { t: 'link', l: 'Тема и версия клиента', go: 'theme' }] },
          { h: 'Сообщения', items: [{ t: 'sw', k: 'circleAuto', l: 'Кружки играют сами (без звука)', d: true }, { t: 'sw', k: 'enterSend', l: 'Enter отправляет (на компьютере)', d: true }, { t: 'sw', k: 'swipeReply', l: 'Свайп влево = ответить', d: true }] }] },
        data: { title: 'Данные и память', groups: [
          { h: 'Автозагрузка медиа', items: [{ t: 'sw', k: 'aPhoto', l: 'Фото', d: true }, { t: 'sw', k: 'aVideo', l: 'Видео', d: false }, { t: 'sw', k: 'aVoice', l: 'Голосовые', d: true }, { t: 'sw', k: 'saveData', l: 'Экономия трафика', d: false }] },
          { h: 'Хранилище', items: [{ t: 'btn', l: '⬇ Скачать резервную копию (JSON)', go: 'export' }, { t: 'btn', l: '🧹 Очистить сохранённую музыку', go: 'clearmusic' }] }] }
      };
      const pref = (it) => it.top ? (it.k === 'anim' ? st.anim !== false : (st[it.k] || it.d)) : (st.prefs && st.prefs[it.k] !== undefined ? st.prefs[it.k] : it.d);
      const spEl = document.createElement('div');
      spEl.className = 'sp-page'; $('phone').appendChild(spEl);
      function renderSP(id) {
        const P = SP[id]; spEl.dataset.id = id;
        spEl.innerHTML = `<header class="ps-nav sp-nav"><button data-sp="back">‹ Назад</button><b>${esc(P.title)}</b><span style="width:70px"></span></header><div class="sp-scroll">` + P.groups.map(g => `<div class="sp-h">${esc(g.h)}</div><div class="sp-group">` + g.items.map((it, i) => {
          const key = `${id}|${g.h}|${i}`;
          if (it.t === 'sw') return `<div class="sp-row" data-k="${key}"><span>${esc(it.l)}</span><span class="sw ${pref(it) ? 'on' : ''}"><i></i></span></div>`;
          if (it.t === 'seg') return `<div class="sp-row col"><span>${esc(it.l)}</span><div class="sp-seg">${it.o.map(o => `<button data-seg="${key}" data-v="${o[0]}" class="${pref(it) === o[0] ? 'on' : ''}">${esc(o[1])}</button>`).join('')}</div></div>`;
          return `<button class="sp-row link" data-k="${key}"><span>${esc(it.l)}</span><i>›</i></button>`;
        }).join('') + '</div>').join('') + '</div>';
        spEl.classList.add('open');
        if (id === 'privacy') addBlockList();
      }
      const findItem = key => { const [id, h, i] = key.split('|'); return SP[id].groups.find(g => g.h === h).items[+i]; };
      const setPref = (it, v) => { if (it.top) { if (it.k === 'anim') st.anim = v; else st[it.k] = v; } else { st.prefs = st.prefs || {}; st.prefs[it.k] = v; } save(); applyAppearance(); };
      spEl.addEventListener('click', e => {
        if (e.target.closest('[data-sp="back"]')) { spEl.classList.add('closing'); setTimeout(() => spEl.classList.remove('open', 'closing'), 300); return; }
        const sg = e.target.closest('[data-seg]'); if (sg) { setPref(findItem(sg.dataset.seg), sg.dataset.v); renderSP(spEl.dataset.id); buzz(8); return; }
        const r = e.target.closest('[data-k]'); if (!r) return; const it = findItem(r.dataset.k);
        if (it.t === 'sw') { setPref(it, !pref(it)); r.querySelector('.sw').classList.toggle('on'); buzz(8); }
        if (it.go === 'theme') $('openThemeSheetBtn').click();
        if (it.go === 'export') TG_SYNC.exportMine();
        if (it.go === 'clearmusic') { idbOpen().then(db => { const t = db.transaction('blobs', 'readwrite'); t.objectStore('blobs').clear(); t.oncomplete = () => toast('Сохранённая музыка очищена'); }).catch(() => {}); }
      });
      const goPage = id => { renderSP(id); buzz(6); };
      document.addEventListener('click', e => {
        const map = [['[data-toast^="Конфиденциальность"]', 'privacy'], ['#toggleSoundRow', 'notif'], ['#openThemeSheetBtn2', 'chats'], ['[data-toast^="Кэш"]', 'data']];
        for (const [sel, id] of map) if (e.target.closest(sel)) { e.stopImmediatePropagation(); e.preventDefault(); goPage(id); return; }
        const sx = e.target.closest('[data-page]'); if (sx) { goPage(sx.dataset.page); }
      }, true);
      const pu = document.createElement('div');
      pu.id = 'profUser'; pu.className = 'prof-user'; $('profBio').before(pu); syncProfMeta();
      renderCalls(); renderChats();
      window.__tg_test = { renderFeed, renderChats, renderCalls, openGiftView, openChat, openNew, openPeer, renderSP, renderWearSheet, startRoll, doUpgrade, startCall, endCall, st: () => st };


      /* ============================================================
         ВХОД ЧЕРЕЗ БОТА, НАСТРОЙКИ КАК В TELEtagenStars, ПОКУПКА ПОДАРКОВ, ПАПКИ, ФАЙЛЫ ТЕМ
         ============================================================ */
      // ---- экран входа
      const gate = document.createElement('div');
      gate.className = 'gate'; $('phone').appendChild(gate);
      let gatePoll = null;
      const LOGO = '<div class="gate-logo"><svg viewBox="0 0 64 64" width="64" height="64"><path d="M9 31 55 12 46 54 32 43 25 52 24 39 45 22 18 36Z" fill="#fff"/></svg></div>';
      function showGate(demo) {
        clearInterval(gatePoll);
        gate.innerHTML = `${LOGO}<h1>tagengram</h1><p>${demo ? 'Это превью без сервера. После запуска на Render здесь будет вход через твоего Telegram-бота.' : 'Вход и регистрация через Telegram. Подтверди вход в боте, и всё.'}</p>
          <button class="btn-primary" id="gateLogin" ${demo ? 'disabled' : ''}>✈️ Войти через Telegram</button>
          <div id="gateStep"></div><div class="gate-err" id="gateErr"></div>
          ${demo ? '<button class="btn-primary ghost" id="gateDemo">Посмотреть демо</button>' : ''}`;
        gate.classList.add('open');
        let saved = null; try { saved = JSON.parse(TG_SYNC.LS('tg_pending') || 'null'); } catch (e) {}
        if (!demo && saved && Date.now() - saved.t < 290000) waitLogin(saved);
      }
      function waitLogin(p) {
        $('gateStep').innerHTML = `<div class="gate-code">${esc(p.match)}</div><p>Открой бота, нажми <b>Start</b> и подтверди вход, если там тот же код</p><a class="btn-primary gate-open" href="${esc(p.link)}" target="_blank" rel="noopener">Открыть @${esc(p.bot)}</a><div class="gate-spin"></div>`;
        clearInterval(gatePoll);
        gatePoll = setInterval(async () => {
          try {
            const r = await TG_SYNC.api('/api/auth/check', { method: 'POST', body: JSON.stringify({ nonce: p.nonce }) });
            if (r.status === 'pending') return;
            clearInterval(gatePoll); TG_SYNC.LS('tg_pending', null);
            if (r.status === 'ok') { TG_SYNC.setSession(r.token, r.uid); location.reload(); }
            else { $('gateStep').innerHTML = ''; $('gateErr').textContent = r.status === 'rejected' ? 'Вход отклонён' : 'Время вышло, нажми «Войти» ещё раз'; }
          } catch (e) { $('gateErr').textContent = e.message; }
        }, 2000);
      }
      gate.addEventListener('click', async e => {
        if (e.target.closest('#gateDemo')) { st.demoOk = true; save(); gate.classList.remove('open'); if (!st.onboarded) openOnboarding(); return; }
        if (!e.target.closest('#gateLogin')) return;
        $('gateErr').textContent = '';
        try {
          const ua = /Android/i.test(navigator.userAgent || '') ? 'Android' : /iPhone|iPad/i.test(navigator.userAgent || '') ? 'iPhone' : 'Компьютер';
          const r = await TG_SYNC.api('/api/auth/start', { method: 'POST', body: JSON.stringify({ device: ua }) });
          r.t = Date.now(); TG_SYNC.LS('tg_pending', JSON.stringify(r)); waitLogin(r);
        } catch (er) { $('gateErr').textContent = er.message; }
      });
      let ME = null;
      async function authStart() {
        if (!TG_SYNC.token() && TG_SYNC.initData()) {
          try { const r = await TG_SYNC.api('/api/auth/webapp', { method: 'POST', body: JSON.stringify({ initData: TG_SYNC.initData() }) }); TG_SYNC.setSession(r.token, r.uid); location.reload(); return false; } catch (e) {}
        }
        if (!TG_SYNC.token()) { showGate(false); return false; }
        try { ME = await TG_SYNC.api('/api/auth/me'); }
        catch (e) { if (e.status === 401) { TG_SYNC.clearSession(); showGate(false); return false; } }
        if (ME) { st.profile.first = ME.name; st.profile.last = ''; st.profile.username = ME.username; st.profile.bio = ME.bio || ''; st.onboarded = true; save(); renderAll(); renderSettings(); await loadCatalog(); await refreshWallet(); }
        return true;
      }
      function sessionLost() { TG_SYNC.clearSession(); NET.since = 0; showGate(false); }
      async function loadCatalog() {
        try { (await TG_SYNC.api('/api/shop/catalog')).forEach(x => { const g = GIFTS.find(y => y.id === x.id); if (g) Object.assign(g, { price: x.price, collection: x.collection, icon: x.icon }); else GIFTS.unshift(x); }); } catch (e) {}
      }

      // ---- настройки как в Telegram: каждая строка открывает свою страницу
      const vs = $('viewSettings'), oldBox = document.createElement('div'), tgs = document.createElement('div');
      oldBox.hidden = true; Array.from(vs.children).forEach(ch => oldBox.appendChild(ch)); vs.appendChild(oldBox);
      tgs.className = 'tgs'; vs.appendChild(tgs);
      const SV = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">${d}</svg>`, CUT = 'fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"', LN = 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
      const ICONS = {
        account: `<circle cx="12" cy="12" r="10"/><circle cx="12" cy="9.3" r="3.2" fill="var(--accent)"/><path d="M5.8 18.4c1.4-2.8 3.6-3.8 6.2-3.8s4.8 1 6.2 3.8" ${CUT}/>`,
        chats: `<path d="M12 3c-5.2 0-9.2 3.5-9.2 8 0 2.3 1 4.3 2.8 5.8L4.8 21l4.6-2.2c.8.2 1.7.3 2.6.3 5.2 0 9.2-3.6 9.2-8.1S17.200 3 12 3z"/><path d="M8 9.3h8M8 13h5" ${CUT}/>`,
        privacy: `<path d="M15 3a6 6 0 0 0-5.7 7.8L3 17.1V21h4v-2.4h2.4V16h2.6l1.2-1.2A6 6 0 1 0 15 3z"/><circle cx="16.6" cy="7.4" r="1.7" fill="var(--accent)"/>`,
        notif: `<path d="M3.5 9H7l5.5-4.5v15L7 15H3.500z"/><path d="M15.5 8.500a5 5 0 0 1 0 7M18 5.800a9 9 0 0 1 0 12.400" ${LN}/>`,
        data: '<path d="M11 3.200a9 9 0 1 0 9.800 9.800H11z"/><path d="M13.500 2.800v7.700h7.700a9 9 0 0 0-7.700-7.700z"/>',
        folders: '<path d="M3 6.500a2 2 0 0 1 2-2h4.500L12 7h7a2 2 0 0 1 2 2v8.500a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        devices: '<rect x="4" y="4.500" width="16" height="11.500" rx="2"/><rect x="2" y="17.500" width="20" height="2.500" rx="1.200"/>',
        power: `<rect x="2.500" y="6.500" width="17" height="11" rx="3" ${LN}/><rect x="5.500" y="9.500" width="4" height="5" rx="1"/><rect x="20.500" y="10" width="2" height="4" rx="1"/>`,
        language: `<circle cx="12" cy="12" r="9" ${LN}/><path d="M3 12h18M12 3c2.600 2.400 3.800 5.400 3.800 9s-1.200 6.600-3.800 9c-2.600-2.400-3.800-5.400-3.800-9S9.400 5.400 12 3z" ${LN}/>`,
        money: `<path d="M7 4h10l4.500 5.500L12 21 2.500 9.500z"/><path d="M12 8.500l1.200 2.800L16 12.500l-2.800 1.200L12 16.500l-1.200-2.800L8 12.500l2.800-1.200z" fill="var(--accent)"/>`,
        premium: '<path d="M12 2.600l2.800 5.900 6.400.800-4.700 4.400 1.200 6.400L12 17l-5.700 3.100 1.200-6.400-4.700-4.400 6.400-.800z"/>',
        stars: '<path d="M11 2.500l2.300 6 6.200 2.200-6.200 2.200-2.300 6-2.300-6-6.200-2.200 6.200-2.200z"/><circle cx="18.500" cy="18.500" r="2.500"/>',
        business: '<path d="M4 3.500h16l1.700 5.300a3 3 0 0 1-2.200 3.600V20a1 1 0 0 1-1 1H14v-5h-4v5H5.500a1 1 0 0 1-1-1v-7.600a3 3 0 0 1-2.200-3.600z"/>',
        shop: '<path d="M3 8.500h18V12H3zM4.500 13.500h6.700V21H6a1.500 1.500 0 0 1-1.500-1.500zm8.300 0h6.700v6A1.500 1.500 0 0 1 18 21h-5.200z"/><path d="M12 8.500C10.500 3 5.500 3 6.500 6s5.500 2.500 5.500 2.500zm0 0C13.500 3 18.500 3 17.500 6S12 8.500 12 8.500z"/>',
        ask: `<path d="M12 3c-5.200 0-9.200 3.500-9.200 8 0 2.300 1 4.300 2.800 5.800L4.800 21l4.600-2.2c.8.2 1.7.3 2.6.3 5.200 0 9.200-3.6 9.200-8.1S17.200 3 12 3z"/><path d="M8 11h.01M12 11h.01M16 11h.01" ${CUT}/>`,
        faq: `<circle cx="12" cy="12" r="10"/><path d="M9.400 9.200a2.700 2.700 0 1 1 3.700 2.500c-.8.400-1.1.900-1.100 1.800M12 17h.01" ${CUT}/>`,
        features: '<path d="M12 2.500a6.800 6.800 0 0 0-4 12.300c.6.5 1 1.100 1 1.800v.4h6v-.4c0-.7.4-1.3 1-1.8a6.800 6.800 0 0 0-4-12.300zM9 18.500h6v1a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z"/>',
        policy: `<path d="M12 2.500l8.500 3.200v5.8c0 5-3.500 8.6-8.5 10-5-1.4-8.500-5-8.500-10V5.700z"/><path d="M8.300 12l2.600 2.600 4.800-4.800" ${CUT}/>`,
        admin: '<path d="M3 7.500l4.500 4L12 4.500l4.500 7 4.500-4-2 12H5z"/>',
        logout: '<path d="M10 3.500H5.500a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2H10V18H6V6h4zM15 7l5.500 5-5.500 5v-3.300H9v-3.400h6z"/>'
      };
      ICONS.gate = ICONS.logout; ICONS.saved = '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.500L5 21V4a1 1 0 0 1 1-1z"/>';
      let devCount = '';
      const ROWS = () => [
        ['', [['account', 'Аккаунт'], ['chats', 'Настройки чатов'], ['privacy', 'Конфиденциальность'], ['notif', 'Уведомления'], ['data', 'Данные и память'], ['folders', 'Папки с чатами'], ['devices', 'Устройства', devCount], ['power', 'Энергосбережение'], ['language', 'Язык', 'Русский']]],
        ['', [['money', 'Деньги', fmtN(st.balance) + ' ⭐'], ['saved', 'Избранное']]],
        ['', [['premium', 'tagengram Premium'], ['stars', 'Звёзды tagenStars'], ['business', 'tagengram для бизнеса'], ['shop', 'Отправить подарок']]],
        ['Помощь', [['ask', 'Задать вопрос'], ['faq', 'Вопросы о tagengram'], ['features', 'Возможности tagengram'], ['policy', 'Политика конфиденциальности']]],
        ['', [...(ME && ME.isAdmin ? [['admin', 'Админ-панель']] : []), ME ? ['logout', 'Выйти'] : ['gate', 'Войти через Telegram']]]
      ];
      const meAvatar = () => st.profile.avatarImg ? `<img src="${st.profile.avatarImg}" alt="">` : esc((st.profile.first || '?')[0].toUpperCase());
      function renderSettings() {
        const hb = (go, d, label) => `<button class="hb" data-go="${go}" aria-label="${label}"><svg viewBox="0 0 24 24" width="24" height="24" ${LN}>${d}</svg></button>`;
        tgs.innerHTML = `<header class="top-bar tgs-bar">${hb('mylink', '<rect x="4" y="4" width="6" height="6" rx="1.500"/><rect x="14" y="4" width="6" height="6" rx="1.500"/><rect x="4" y="14" width="6" height="6" rx="1.500"/><path d="M14 14h2v2M20 14v6h-6v-2"/>', 'Моя ссылка')}<div class="top-title">Настройки</div><span class="hb-r">${hb('search', '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', 'Поиск')}${hb('appearance', '<path d="M12 5.500h.01M12 12h.01M12 18.500h.01" stroke-width="3"/>', 'Оформление')}</span></header>
          <div class="tgs-head" data-go="account"><div class="tgs-av">${meAvatar()}</div><div class="tgs-name">${esc(st.profile.first)}${st.premium ? ' ⭐' : ''}</div><div class="tgs-sub">${st.profile.username ? '@' + esc(st.profile.username) : 'добавь username'} · ${ME ? 'вход через Telegram' : 'демо-режим'}</div></div>
          <input class="tgs-search" id="tgsQ" placeholder="Поиск по настройкам" autocomplete="off" hidden>` +
          ROWS().map(([h, g]) => `${h ? `<div class="tgs-h">${h}</div>` : ''}<div class="tgs-group">${g.map(([id, t, val]) => `<button class="tgs-row" data-go="${id}"><span class="tgs-ico">${SV(ICONS[id])}</span><span class="tgs-lbl">${t}</span>${val ? `<em>${esc(String(val))}</em>` : ''}</button>`).join('')}</div>`).join('') +
          '<div class="tgs-ver">tagengram 14.1 (72400)</div>';
        const q = $('tgsQ');
        if (q) q.oninput = () => { const v = q.value.trim().toLowerCase(); tgs.querySelectorAll('.tgs-row').forEach(r => { r.style.display = r.textContent.toLowerCase().includes(v) ? '' : 'none'; }); tgs.querySelectorAll('.tgs-group').forEach(g => { g.style.display = [...g.querySelectorAll('.tgs-row')].some(r => r.style.display !== 'none') ? '' : 'none'; }); };
        if (ME && devCount === '') { devCount = ' '; TG_SYNC.api('/api/auth/sessions').then(l => { devCount = String(l.length || ''); renderSettings(); }).catch(() => {}); }
      }
      let pageClick = null;
      function openPage(title, html, onClick) {
        pageClick = onClick || null; spEl.dataset.id = 'custom';
        spEl.innerHTML = `<header class="ps-nav sp-nav"><button data-sp="back">‹ Назад</button><b>${esc(title)}</b><span style="width:70px"></span></header><div class="sp-scroll">${html}</div>`;
        spEl.classList.remove('closing'); spEl.classList.add('open');
      }
      const closePage = () => { spEl.classList.remove('open'); };
      spEl.addEventListener('click', e => { if (spEl.dataset.id === 'custom' && pageClick && !e.target.closest('[data-sp]')) pageClick(e); });
      const group = (h, body) => `${h ? `<div class="sp-h">${h}</div>` : ''}<div class="sp-group">${body}</div>`;
      const actRow = (act, label, extra) => `<button class="sp-row" data-act="${act}"><span>${label}</span><i class="sp-x">${extra || '›'}</i></button>`;
      const textPage = (title, parts) => openPage(title, parts.map(([h, t]) => group(h, `<div class="sp-text">${t}</div>`)).join(''));

      const PAGE = {
        account() {
          openPage('Мой аккаунт', `<div class="acc-av" data-act="photo">${meAvatar()}<b>Изменить фото</b></div>` +
            group('Имя', `<input class="sp-in" id="accName" maxlength="60" value="${esc(st.profile.first)}">`) +
            group('Имя пользователя', `<input class="sp-in" id="accUser" maxlength="32" value="${esc(st.profile.username || '')}">`) +
            group('О себе', `<input class="sp-in" id="accBio" maxlength="140" value="${esc(st.profile.bio || '')}" placeholder="Несколько слов о себе">`) +
            (ME ? group('Telegram', `<div class="sp-text">ID: ${esc(ME.tgId)}</div>`) : '') + '<button class="btn-primary" data-act="save">Сохранить</button>', async e => {
              if (e.target.closest('[data-act="photo"]')) pickFile('image/*', async f => {
                const b = await shrinkPhoto(f); let url; try { url = ME ? await TG_SYNC.upload(b, 'avatar') : await blobToUrl(b); } catch (er) { toast(er.message); return; }
                st.profile.avatarImg = url; save(); renderAll(); renderSettings(); PAGE.account();
              });
              if (!e.target.closest('[data-act="save"]')) return;
              const name = $('accName').value.trim(), un = $('accUser').value.trim().replace(/^@/, ''), bio = $('accBio').value.trim();
              if (name.length < 2 || !/^[A-Za-z0-9_]{3,32}$/.test(un)) return toast('Имя от 2 символов, username: латиница, цифры, _');
              if (ME) { try { await TG_SYNC.api('/api/users/me', { method: 'PATCH', body: JSON.stringify({ name, username: un, bio }) }); } catch (er) { return toast(er.message); } ME.name = name; ME.username = un; }
              st.profile.first = name; st.profile.last = ''; st.profile.username = un; st.profile.bio = bio; save(); renderAll(); renderSettings(); closePage(); toast('Сохранено ✓');
            });
        },
        saved() {
          let c = st.chats.find(x => x.id === 'saved');
          if (!c) { c = mkChat('saved', 'Избранное', '', { local: true, noReply: true, letter: '🔖', bg: 'linear-gradient(135deg,#3aa0ff,#0a6cf0)' }); st.chats.unshift(c); save(); renderChats(); }
          openChat('saved');
        },
        calls() { const b = document.querySelector('[data-nav="viewCalls"]'); if (b) b.click(); },
        async devices() {
          let list = [{ id: '', device: 'Этот браузер (демо)', last: Date.now(), current: true }];
          if (ME) { try { list = await TG_SYNC.api('/api/auth/sessions'); } catch (e) { toast(e.message); } }
          openPage('Устройства', group('Активные сеансы', list.map(s => `<div class="sp-row"><span><b>${esc(s.device)}</b><small>${s.current ? 'это устройство' : 'был ' + new Date(s.last).toLocaleDateString('ru')}</small></span>${s.current ? '<i class="sp-x ok">●</i>' : `<button class="sp-del" data-sid="${s.id}">Завершить</button>`}</div>`).join('')), async e => {
            const b = e.target.closest('[data-sid]'); if (!b) return;
            try { await TG_SYNC.api('/api/auth/sessions/' + b.dataset.sid, { method: 'DELETE' }); toast('Сеанс завершён'); PAGE.devices(); } catch (er) { toast(er.message); }
          });
        },
        folders() {
          st.folders = st.folders || [];
          openPage('Папки с чатами',
            group('Мои папки', st.folders.length ? st.folders.map(f => `<div class="sp-row"><span><b>${esc(f.name)}</b><small>чатов: ${f.ids.length}</small></span><button class="sp-del" data-fd="${f.id}">Удалить</button></div>`).join('') : '<div class="sp-text">Папок пока нет</div>') +
            group('Новая папка', `<input class="sp-in" id="fName" maxlength="20" placeholder="Название папки">` + (st.chats.length ? st.chats.map(c => `<label class="sp-row"><span>${esc(c.name)}</span><input type="checkbox" value="${c.id}" class="fchk"></label>`).join('') : '<div class="sp-text">Сначала создай чат</div>')) +
            '<button class="btn-primary" data-act="mk">Создать папку</button>', e => {
              const d = e.target.closest('[data-fd]');
              if (d) { st.folders = st.folders.filter(f => f.id !== d.dataset.fd); save(); renderFolders(); PAGE.folders(); return; }
              if (!e.target.closest('[data-act="mk"]')) return;
              const name = $('fName').value.trim(); if (!name) return toast('Дай папке название');
              st.folders.push({ id: 'f_' + Date.now().toString(36), name, ids: [...spEl.querySelectorAll('.fchk')].filter(x => x.checked).map(x => x.value) });
              save(); renderFolders(); PAGE.folders(); toast('Папка создана');
            });
        },
        notif() { renderSP('notif'); }, privacy() { renderSP('privacy'); }, data() { renderSP('data'); }, chats() { renderSP('chats'); },
        appearance() {
          const list = TG_THEMES.list, custom = st.customThemes || [];
          openPage('Оформление', `<div class="th-cards">${list.map(t => `<button class="th-card ${!st.customTheme && st.theme === t.id ? 'on' : ''}" data-th="${t.id}"><span class="th-prev"><i class="in"></i><i class="out"></i></span><b>${t.icon} ${t.label}</b></button>`).join('')}</div>` +
            (custom.length ? group('Мои темы из файлов', custom.map((t, i) => `<div class="sp-row" data-ct="${i}"><span>🎨 ${esc(t.name)}${st.customTheme === t.name ? ' ✓' : ''}</span><button class="sp-del" data-ctd="${i}">Удалить</button></div>`).join('')) : '') +
            group('Файлы тем', actRow('imp', '📂 Загрузить тему из файла (.tagtheme)') + actRow('exp', '💾 Сохранить текущую тему файлом') + actRow('copy', '📋 Скопировать тему текстом')) +
            group('Дополнительно', actRow('wall', 'Версия клиента и снегопад') + actRow('chats', 'Настройки чатов и размер текста')), e => {
              const card = e.target.closest('.th-card');
              if (card) { clearCustomTheme(); st.accentCustom = false; st.theme = card.dataset.th; save(); applyAppearance(); PAGE.appearance(); return; }
              const del = e.target.closest('[data-ctd]');
              if (del) { const t = st.customThemes.splice(+del.dataset.ctd, 1)[0]; if (st.customTheme === t.name) clearCustomTheme(); save(); applyAppearance(); PAGE.appearance(); return; }
              const ct = e.target.closest('[data-ct]');
              if (ct) { const t = st.customThemes[+ct.dataset.ct]; clearCustomTheme(); st.customTheme = t.name; st.theme = t.base; save(); applyAppearance(); PAGE.appearance(); return; }
              const a = e.target.closest('[data-act]'); if (!a) return;
              if (a.dataset.act === 'imp') pickFile('.tagtheme,.json,application/json', importTheme);
              if (a.dataset.act === 'exp') { const el = document.createElement('a'); el.href = URL.createObjectURL(new Blob([themeText()], { type: 'application/json' })); el.download = 'my-theme.tagtheme'; el.click(); toast('Файл темы сохранён'); }
              if (a.dataset.act === 'copy') { try { navigator.clipboard.writeText(themeText()); toast('Тема скопирована'); } catch (er) { toast('Не удалось скопировать'); } }
              if (a.dataset.act === 'wall') { closePage(); $('openThemeSheetBtn').click(); }
              if (a.dataset.act === 'chats') PAGE.chats();
            });
        },
        power() {
          const sw = (k, l, on) => `<button class="sp-row" data-act="${k}"><span>${l}</span><span class="sw ${on ? 'on' : ''}"><i></i></span></button>`;
          openPage('Энергосбережение', group('Что отключить', sw('anim', 'Анимации интерфейса', st.anim !== false) + sw('circ', 'Автопроигрывание кружков', !(st.prefs && st.prefs.circleAuto === false)) + sw('snow', 'Снегопад в зимней теме', st.snow !== 0)), e => {
            const b = e.target.closest('[data-act]'); if (!b) return; const k = b.dataset.act;
            if (k === 'anim') st.anim = st.anim === false;
            if (k === 'circ') { st.prefs = st.prefs || {}; st.prefs.circleAuto = st.prefs.circleAuto === false; }
            if (k === 'snow') { st.snow = st.snow === 0 ? 60 : 0; window.dispatchEvent(new Event('resize')); }
            save(); applyAppearance(); PAGE.power();
          });
        },
        language() { openPage('Язык', group('Язык интерфейса', '<div class="sp-row"><span><b>Русский</b><small>выбран</small></span><i class="sp-x ok">✓</i></div><div class="sp-row"><span><b>English</b><small>пока не переведено</small></span><i class="sp-x">скоро</i></div>')); },
        money() { openGramScreen(); },
        search() { const q = $('tgsQ'); q.hidden = !q.hidden; if (!q.hidden) q.focus(); },
        mylink() { const link = inviteLink(); openPage('Моя ссылка', group('Поделись, чтобы тебе написали', `<div class="sp-text mono">${esc(link)}</div>`) + '<button class="btn-primary" data-act="cp">Скопировать</button>', e => { if (!e.target.closest('[data-act="cp"]')) return; try { navigator.clipboard.writeText(link); toast('Ссылка скопирована'); } catch (er) {} }); },
        business() { textPage('tagengram для бизнеса', [['Скоро', 'Часы работы, быстрые ответы и приветствия пока не сделаны.']]); },
        features() { textPage('Возможности tagengram', [['Общение', 'Текст, фото, видео, голосовые, кружки, реакции, ответы и правка.'], ['Подарки', 'Купить, отправить, улучшить и поставить на профиль.'], ['Оформление', 'Темы отдельными файлами, свои темы, фон чата и профиля.']]); },
        shop() { openShop(); },
        async ask() {
          let bot = null; if (NET.on) { try { bot = (await TG_SYNC.api('/api/auth/info')).bot; } catch (e) {} }
          openPage('Задать вопрос', group('', '<div class="sp-text">Напиши боту, и администратор увидит твой вопрос.</div>') + (bot ? `<a class="btn-primary gate-open" target="_blank" rel="noopener" href="https://t.me/${esc(bot)}">Открыть @${esc(bot)}</a>` : '<div class="sp-text">Бот появится после запуска сервера.</div>'));
        },
        faq() { textPage('Частые вопросы', [['Как найти друга?', 'Нажми кнопку ✏️ в «Чатах» и введи имя или @username.'], ['Что такое улучшение подарка?', 'За tagenStars подарку выпадают модель, фон и узор. Только такой подарок можно поставить на профиль.'], ['Куда уходит отправленный подарок?', 'Получателю. В твой профиль он не попадает.'], ['tagenStars настоящие?', 'Нет, это демонстрационный баланс.']]); },
        policy() { textPage('Конфиденциальность', [['Что хранится на сервере', 'Имя, username, Telegram ID, сообщения, загруженные файлы и настройки.'], ['Чего нет', 'Сквозного шифрования нет: владелец сервера технически может читать данные.'], ['Удаление', 'Свои сообщения можно удалить долгим нажатием.']]); },
        admin() {
          const icons = Object.keys(window.GIFT_ICONS || {}).slice(0, 40); let pick = icons[0];
          openPage('Админ-панель', group('Новый подарок в каталог', `<div class="adm-icons">${icons.map((k, i) => `<button class="adm-ic ${i === 0 ? 'on' : ''}" data-ic="${k}"><img src="${window.GIFT_ICONS[k]}" alt=""></button>`).join('')}</div><input class="sp-in" id="admTitle" placeholder="Название" maxlength="40"><input class="sp-in" id="admPrice" type="number" placeholder="Цена в tagenStars" value="100">`) + '<button class="btn-primary" data-act="dep">Опубликовать подарок</button>', async e => {
            const i = e.target.closest('[data-ic]');
            if (i) { pick = i.dataset.ic; spEl.querySelectorAll('.adm-ic').forEach(x => x.classList.toggle('on', x === i)); return; }
            if (!e.target.closest('[data-act="dep"]')) return;
            const title = $('admTitle').value.trim(); if (!title) return toast('Введи название');
            try { await TG_SYNC.api('/api/admin/gifts/deploy', { method: 'POST', body: JSON.stringify({ giftId: 'c_' + pick, title, price: Number($('admPrice').value) || 100 }) }); await loadCatalog(); toast('Подарок опубликован'); } catch (er) { toast(er.message); }
          });
        },
        async logout() { try { await TG_SYNC.api('/api/auth/logout', { method: 'POST', body: '{}' }); } catch (e) {} TG_SYNC.clearSession(); TG_SYNC.LS(KEY, null); location.reload(); },
        gate() { showGate(!NET.on); }
      };
      tgs.addEventListener('click', e => { const r = e.target.closest('[data-go]'); if (r && PAGE[r.dataset.go]) { buzz(6); PAGE[r.dataset.go](); } });
      async function addBlockList() {
        const box = spEl.querySelector('.sp-scroll'); if (!box) return;
        const ids = (ME && ME.blocked) || [];
        const names = ids.map(id => (st.chats.find(c => c.peerId === id) || {}).name || id);
        box.insertAdjacentHTML('beforeend', group('Чёрный список', ids.length ? names.map((n, i) => `<div class="sp-row"><span>${esc(n)}</span><button class="sp-del" data-unb="${ids[i]}">Разблокировать</button></div>`).join('') : '<div class="sp-text">Пусто. Заблокировать можно в профиле человека (⋮).</div>'));
      }
      async function setBlock(id, on) {
        try { const r = await TG_SYNC.api('/api/users/block', { method: 'POST', body: JSON.stringify({ userId: id, on }) }); if (ME) ME.blocked = r.blocked; toast(on ? 'Пользователь заблокирован' : 'Разблокирован'); } catch (e) { toast(e.message); }
      }
      spEl.addEventListener('click', e => { const u = e.target.closest('[data-unb]'); if (u) setBlock(u.dataset.unb, false).then(() => PAGE.privacy()); });
      peerEl.addEventListener('click', e => {
        if (!e.target.closest('[data-p="more"]') || !peerC) return;
        if (!ME || !peerC.peerId) { toast('Блокировка доступна для настоящих пользователей'); return; }
        setBlock(peerC.peerId, !(ME.blocked || []).includes(peerC.peerId));
      });

      // ---- папки чатов во вкладках
      function renderFolders() {
        const box = document.querySelector('.folder-tabs'); if (!box) return;
        box.querySelectorAll('[data-user-folder]').forEach(x => x.remove());
        (st.folders || []).forEach(f => box.insertAdjacentHTML('beforeend', `<button class="folder-tab" data-user-folder data-folder="${f.id}">${esc(f.name)}</button>`));
        if (String(folder).startsWith('f_') && !(st.folders || []).some(f => f.id === folder)) { folder = 'all'; renderChats(); }
      }
      const tabsBox = document.querySelector('.folder-tabs');
      if (tabsBox) tabsBox.addEventListener('click', e => { const t = e.target.closest('[data-folder]'); if (!t) return; folder = t.dataset.folder; tabsBox.querySelectorAll('.folder-tab').forEach(x => x.classList.toggle('active', x === t)); renderChats(); });

      // ---- файлы тем
      const TOKENS = ['--bg-app', '--bg-card', '--bg-card-2', '--bg-nav', '--bg-pill', '--bg-bubble-in', '--bg-bubble-out', '--accent', '--accent-strong', '--accent-ink', '--accent-soft', '--link', '--text', '--text-sec', '--text-muted', '--border'];
      function themeText() {
        const cs = getComputedStyle(document.documentElement);
        return JSON.stringify({ format: 'tagtheme', name: 'Моя тема', base: st.theme, vars: Object.fromEntries(TOKENS.map(k => [k, cs.getPropertyValue(k).trim()]).filter(x => x[1])) }, null, 2);
      }
      function importTheme(file) {
        const r = new FileReader();
        r.onload = () => {
          try {
            const t = JSON.parse(r.result), vars = {};
            TOKENS.forEach(k => { const v = t.vars && t.vars[k]; if (typeof v === 'string' && v.length < 200 && !/[;{}<>]|url\s*\(/i.test(v)) vars[k] = v; });
            if (!Object.keys(vars).length) throw new Error('пусто');
            const name = String(t.name || file.name).slice(0, 30);
            st.customThemes = (st.customThemes || []).filter(x => x.name !== name);
            st.customThemes.push({ name, base: TG_THEMES.list.some(x => x.id === t.base) ? t.base : 'dark', vars });
            clearCustomTheme(); st.customTheme = name; st.theme = st.customThemes[st.customThemes.length - 1].base;
            save(); applyAppearance(); PAGE.appearance(); toast('Тема «' + name + '» применена');
          } catch (e) { toast('Это не похоже на файл темы'); }
        };
        r.readAsText(file);
      }
      function clearCustomTheme() { TOKENS.forEach(k => document.documentElement.style.removeProperty(k)); st.customTheme = null; }
      function applyCustomTheme() {
        const t = (st.customThemes || []).find(x => x.name === st.customTheme); if (!t) return;
        Object.entries(t.vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
      }

      // ---- купить подарок: себе или кому угодно
      const shopSheet = document.createElement('div');
      shopSheet.className = 'nc-sheet shop-to'; $('phone').appendChild(shopSheet); swipeClose(shopSheet);
      let shopGift = null;
      function openShop() {
        openPage('Купить подарок', `<div class="shop-bal">Баланс: <b>${st.balance}</b> tagenStars · <a data-act="topup">пополнить</a></div><div class="shop-grid">${GIFTS.map(g => `<button class="shop-g" data-buy2="${g.id}">${giftArt(g, 56)}<b>${esc(g.collection)}</b><i>${g.price} tagenStars</i></button>`).join('')}</div>`, e => {
          if (e.target.closest('[data-act="topup"]')) { closePage(); openGramScreen(); return; }
          const b = e.target.closest('[data-buy2]'); if (b) { shopGift = GIFTS.find(g => g.id === b.dataset.buy2); openRecipients(); }
        });
      }
      const whoRow = (attr, val, name, sub, bg) => `<button class="nc-row" ${attr}="${esc(val)}"><div class="av s" style="background:${bg};color:#fff">${esc(name[0].toUpperCase())}</div><div><b>${esc(name)}</b><i>${esc(sub)}</i></div></button>`;
      function openRecipients() {
        const g = shopGift;
        shopSheet.innerHTML = `<div class="nc-grab"></div><h3>Кому: ${esc(g.collection)} · ${g.price} tagenStars</h3><input id="shopCap" placeholder="Подпись (необязательно)" maxlength="120">
          <label class="shop-up"><input type="checkbox" id="shopUp"> Улучшить сразу (+${TG_GIFTS.upgradeCost(g)} tagenStars)</label><input id="shopQ" placeholder="Найти человека" autocomplete="off"><div id="shopList"></div>`;
        shopSheet.classList.add('open'); listRecipients(''); $('shopQ').oninput = () => listRecipients($('shopQ').value.trim());
      }
      async function listRecipients(q) {
        const low = q.toLowerCase().replace('@', ''), match = s => !low || s.toLowerCase().includes(low);
        const chats = st.chats.filter(c => c.id !== 'saved' && match(c.name + ' ' + c.username));
        let html = (match('себе') ? whoRow('data-to-self', '1', 'Себе', 'подарок появится в твоём профиле', 'linear-gradient(135deg,#ff2d55,#ff9500)') : '') + chats.map(c => whoRow('data-to-chat', c.id, c.name, c.username ? '@' + c.username : 'из твоих чатов', c.bg)).join('');
        if (ME) { if (low.length >= 2) { try { (await TG_SYNC.api('/api/users?q=' + encodeURIComponent(low))).filter(u => u.id !== TG_SYNC.uid && !chats.some(c => c.peerId === u.id)).forEach(u => { html += whoRow('data-to-user', u.username, u.name, '@' + u.username, `hsl(${hueOf(u.name)},60%,48%)`); }); } catch (e) {} } }
        else DEMO_USERS.filter(u => match(u.name + ' ' + u.username) && !chats.some(c => c.demoKey === u.username)).forEach(u => { html += whoRow('data-to-demo', u.username, u.name, '@' + u.username + ' · демо', `hsl(${hueOf(u.name)},60%,48%)`); });
        const box = $('shopList'); if (box) box.innerHTML = html || '<div class="nc-none">Никого не нашли</div>';
      }
      let buying = false;
      shopSheet.addEventListener('click', async e => {
        const t = e.target.closest('[data-to-self],[data-to-chat],[data-to-user],[data-to-demo]'); if (!t || buying) return;
        const g = shopGift, up = $('shopUp').checked, cap = $('shopCap').value.trim(), total = g.price + (up ? TG_GIFTS.upgradeCost(g) : 0);
        if (ME) {
          const body = { giftId: g.id, caption: cap, upgrade: up };
          if (t.hasAttribute('data-to-chat')) body.chatId = t.getAttribute('data-to-chat');
          if (t.hasAttribute('data-to-user')) body.toUsername = t.getAttribute('data-to-user');
          if (body.chatId && (st.chats.find(x => x.id === body.chatId) || {}).local) delete body.chatId;
          buying = true; serverBuy(body).then(r => { if (r) shopSheet.classList.remove('open'); }).finally(() => { buying = false; }); return;
        }
        if (st.balance < total) return toast('Не хватает tagenStars — пополни баланс');
        buying = true;
        try {
          let c = null;
          if (t.hasAttribute('data-to-chat')) c = st.chats.find(x => x.id === t.getAttribute('data-to-chat'));
          if (t.hasAttribute('data-to-user')) { const r = await TG_SYNC.api('/api/chats', { method: 'POST', body: JSON.stringify({ members: [t.getAttribute('data-to-user')] }) }); NET.since = 0; await syncNow(); c = st.chats.find(x => x.id === r.id); if (!c) throw new Error('Чат не создался, попробуй ещё раз'); }
          if (t.hasAttribute('data-to-demo')) { const u = DEMO_USERS.find(x => x.username === t.getAttribute('data-to-demo')); c = mkChat('l-' + u.username, u.name, u.username, { local: true, demoKey: u.username }); st.chats.unshift(c); }
          let gf = Object.assign({}, g, { uid: newUid(), from: st.profile.first });
          if (up) gf = TG_GIFTS.applyRoll(gf, TG_GIFTS.roll());
          st.balance -= total; st.txs.unshift({ title: 'Подарок ' + g.collection, delta: '-' + total, time: nowHm() });
          if (!c) st.myGifts.unshift({ name: up ? `${gf.collection} ${gf.edition}` : gf.collection, emoji: gf.emoji, icon: gf.icon, from: gf.from, gift: gf });
          else {
            const gm = { type: 'gift', gift: gf, text: cap, out: true, time: nowHm(), cid: newCid(), ts: Date.now(), status: 'sent' };
            c.msgs.push(gm); c.prev = '🎁 Подарок'; c.time = nowHm(); bump(c);
            if (c.local) (c.got = c.got || []).push(gf); else netSend(c, gm);
          }
          shopSheet.classList.remove('open'); save(); applyAppearance(); renderAll(); confetti();
          toast(c ? `Подарок отправлен: ${c.name}` : 'Подарок добавлен в твой профиль');
          if (up) upgOverlay(g, gf, () => {});
        } catch (er) { toast(er.message); } finally { buying = false; }
      });

      newBtn.style.display = 'none';
      document.addEventListener('pointerdown', e => { if (shopSheet.classList.contains('open') && !e.target.closest('.shop-to')) shopSheet.classList.remove('open'); }, true);
      document.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => { if (b.dataset.nav === 'viewSettings') renderSettings(); }));
      Object.assign(window.__tg_test || {}, { PAGE, showGate, renderSettings, renderFolders, listRecipients, shop: () => { shopGift = GIFTS[0]; openRecipients(); } });
      renderFolders(); renderSettings();


      window.tgBack = () => {
        const has = s => { const l = document.querySelectorAll(s); return l.length ? l[l.length - 1] : null; };
        let el = has('.viewer.open') || has('.upg-ov.open'); if (el) { el.classList.remove('open'); return true; }
        if (call) { endCall(); return true; }
        el = has('#giftInspectModal.open, #giftModal.open, #themeModal.open, #premCustomModal.open, .nc-sheet.open, .att-sheet.open, #xMenu.open'); if (el) { el.classList.remove('open'); return true; }
        if (has('.peer-screen.open')) { closePeer(); return true; }
        el = has('.sp-page.open') || has('.sub-screen.open'); if (el) { el.classList.remove('open'); return true; }
        if (has('#chatScreen.open')) { closeChat(); return true; }
        return false;
      };

      function giftTile(e, attr) {
        const gf = e.gift || { accent: '#e6c36d', emoji: e.emoji }, up = TG_GIFTS.isUp(gf), k = TG_GIFTS.look(gf);
        return `<div class="gift-tile gtile" ${attr} style="background:${k.bg}">${up ? `<div class="gc-pat">${k.pat}</div><span class="gt-num">${esc(gf.edition)}</span>` : ''}<div class="tile-art">${giftArt(e.icon ? e : gf, 58)}</div><div class="gt-name">${esc(up ? gf.collection : e.name)}</div></div>`;
      }

      /* ============================================================
         КОШЕЛЁК НА СЕРВЕРЕ, ЗВЁЗДЫ, PREMIUM, ПОПОЛНЕНИЕ
         ============================================================ */
      var walletRev = -1, payPoll = null;
      function fmtN(n) { return Number(n || 0).toLocaleString('ru'); }
      const jpost = (path, body) => TG_SYNC.api(path, { method: 'POST', body: JSON.stringify(body || {}) });
      const txTime = ts => new Date(ts).toLocaleString('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      const entryOf = g => ({ name: TG_GIFTS.isUp(g) ? `${g.collection} ${g.edition}` : g.collection, emoji: g.emoji, icon: g.icon, from: g.from, gift: g });
      function applyWallet(w) {
        if (!w || !w.inventory) return;
        walletRev = w.rev; st.balance = w.balance; st.premium = w.premium; st.premiumUntil = w.premiumUntil;
        st.txs = w.txs.map(t => ({ title: t.title, delta: t.delta, time: txTime(t.ts) }));
        st.myGifts = w.inventory.map(entryOf);
        st.wear = (st.wear || []).map(x => w.inventory.find(g => g.uid === x.uid)).filter(g => g && TG_GIFTS.isUp(g));
        st.chats.forEach(c => c.msgs.forEach(m => { if (m.type === 'gift' && m.gift) { const n = w.inventory.find(g => g.uid === m.gift.uid); if (n) m.gift = n; } }));
        save(); applyAppearance(); renderAll(); if (curChatId) renderFeed();
      }
      async function refreshWallet() { if (!ME) return; try { applyWallet(await TG_SYNC.api('/api/wallet')); } catch (e) {} }
      const failToast = e => { toast(e.message); if (e.status === 402) PAGE.topup(); };
      async function serverBuy(body) {
        try {
          const r = await jpost('/api/shop/buy', Object.assign({ cid: newCid() }, body));
          applyWallet(r.wallet); NET.since = Math.max(0, NET.since - 6000); await syncNow(); confetti();
          toast(r.message ? 'Подарок отправлен' : 'Подарок в твоём профиле');
          if (body.upgrade) upgOverlay(r.gift, r.gift, () => {});
          return r;
        } catch (e) { failToast(e); return null; }
      }
      async function serverUpgrade(gf) {
        try { const r = await jpost('/api/shop/upgrade', { uid: gf.uid }); $('giftInspectModal').classList.remove('open'); upgOverlay(gf, r.gift, () => { replaceGift(r.gift); applyWallet(r.wallet); confetti(); }); }
        catch (e) { failToast(e); }
      }
      // бесплатные кнопки пополнения при входе через Telegram ведут к настоящей оплате
      document.addEventListener('click', e => {
        const t = e.target;
        let go = null;
        if (t.closest('#openPremiumBtn')) go = 'premium';
        else if (ME && t.closest('#starsTopupBtn,#gramTopupBtn,#applyCustomTopup,[data-topup]')) go = 'topup';
        else if (ME && (t.closest('#activatePremBtn') || (!st.premium && t.closest('#emoUnlock,[data-picon],[data-pcol],[data-bgrad]')))) go = 'premium';
        if (!go) return;
        e.stopImmediatePropagation(); e.preventDefault();
        ['topupModal', 'subPremium'].forEach(id => $(id).classList.remove('open'));
        PAGE[go]();
      }, true);

      const STAR = (size, id) => `<svg viewBox="0 0 100 100" width="${size}" height="${size}"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff6d2"/><stop offset=".45" stop-color="#ffd45c"/><stop offset="1" stop-color="#e8a317"/></linearGradient></defs><path d="M50 10L62 37L91 40L69 60L76 89L50 73L24 89L31 60L9 40L38 37Z" fill="url(#${id})" stroke="url(#${id})" stroke-width="11" stroke-linejoin="round"/></svg>`;
      const hero = (title, text, id) => `<div class="hero"><div class="sparks">${Array.from({ length: 34 }, (_, i) => `<i style="left:${8 + Math.random() * 84}%;top:${Math.random() * 100}%;animation-delay:${(Math.random() * 2.4).toFixed(2)}s;font-size:${8 + (i % 4) * 4}px">✦</i>`).join('')}</div><div class="hero-star">${STAR(132, id)}</div><h2>${title}</h2><p>${text}</p></div>`;

      PAGE.stars = function () {
        let tab = 'all';
        const list = () => (st.txs || []).filter(x => tab === 'all' || (tab === 'in') === String(x.delta).startsWith('+'));
        const rows = () => list().length ? list().map(x => `<div class="tx"><span class="tx-ic">${STAR(22, 'tx')}</span><div><b>${esc(x.title)}</b><small>${esc(x.time || '')}</small></div><em class="${String(x.delta).startsWith('+') ? 'plus' : 'minus'}">${esc(x.delta)}</em></div>`).join('') : '<div class="sp-text">Операций пока нет</div>';
        openPage('', hero('tagenStars', 'Звёзды tagengram нужны для подарков, их улучшения и Premium.', 'sg') +
          `<div class="bal-card"><div class="bal-num">${STAR(40, 'sb')}<b>${fmtN(st.balance)}</b></div><small>Ваш баланс</small>
            <div class="bal-btns"><button data-act="topup">＋ Пополнить</button><button data-act="stats">📊 Статистика</button></div>
            <button class="bal-link" data-act="gift">👥 Подарить звёзды друзьям</button><div id="stBox"></div></div>
          <div class="tx-tabs"><button data-tx="all" class="on">Все операции</button><button data-tx="in">Зачисления</button><button data-tx="out">Списания</button></div><div id="txList">${rows()}</div>`, e => {
            const t = e.target.closest('[data-tx]');
            if (t) { tab = t.dataset.tx; spEl.querySelectorAll('[data-tx]').forEach(b => b.classList.toggle('on', b === t)); $('txList').innerHTML = rows(); return; }
            const a = e.target.closest('[data-act]'); if (!a) return;
            if (a.dataset.act === 'topup') PAGE.topup();
            if (a.dataset.act === 'gift') PAGE.transfer();
            if (a.dataset.act === 'stats') { const sum = s => (st.txs || []).filter(x => String(x.delta).startsWith(s)).reduce((n, x) => n + Math.abs(parseInt(x.delta, 10) || 0), 0); $('stBox').innerHTML = `<div class="stat"><span>Зачислено <b class="plus">+${fmtN(sum('+'))}</b></span><span>Потрачено <b class="minus">−${fmtN(sum('-'))}</b></span></div>`; }
          });
      };

      PAGE.topup = async function () {
        let opt = { perStar: 10, perTon: 100, starPacks: [10, 50, 100, 500], tonPacks: [0.5, 1, 5, 10], ton: true }, method = 'stars';
        if (ME) { try { opt = await TG_SYNC.api('/api/pay/options'); } catch (e) { toast(e.message); } }
        const packs = () => method === 'stars'
          ? opt.starPacks.map(s => `<button class="pack" data-stars="${s}">${STAR(26, 'pk')}<b>${fmtN(s * opt.perStar)}</b><em>${s} ⭐ Telegram</em></button>`).join('')
          : opt.tonPacks.map(t => `<button class="pack" data-ton="${t}">${STAR(26, 'pk')}<b>${fmtN(t * opt.perTon)}</b><em>${t} TON</em></button>`).join('');
        const draw = () => {
          $('packs').innerHTML = packs();
          $('payCustom').placeholder = method === 'stars' ? 'Своя сумма в Telegram Stars' : 'Своя сумма в TON';
          $('payOut').innerHTML = '';
        };
        openPage('Пополнение', `<div class="rate">1 ⭐ Telegram = ${opt.perStar} tagenStars${opt.ton ? `<br>1 TON = ${opt.perTon} tagenStars` : ''}${ME ? '' : '<br><i>демо: начисляется сразу и бесплатно</i>'}</div>
          <div class="sp-seg big"><button data-m="stars" class="on">⭐ Telegram Stars</button>${opt.ton ? '<button data-m="ton">💎 TON</button>' : ''}</div>
          <div class="packs" id="packs"></div><input class="sp-in pay-in" id="payCustom" type="number" min="0" step="any"><button class="btn-primary" data-act="custom">Продолжить</button><div id="payOut"></div>`, async e => {
            const m = e.target.closest('[data-m]');
            if (m) { method = m.dataset.m; spEl.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b === m)); clearInterval(payPoll); draw(); return; }
            const cp = e.target.closest('[data-copy]'); if (cp) { try { navigator.clipboard.writeText(cp.dataset.copy); toast('Скопировано'); } catch (er) {} return; }
            if (e.target.closest('[data-act="check"]')) { try { const w = await jpost('/api/pay/ton/check'); const before = st.balance; applyWallet(w); toast(w.balance > before ? 'Зачислено ✓' : 'Перевод пока не виден, подожди минуту'); } catch (er) { toast(er.message); } return; }
            const s = e.target.closest('[data-stars]'), t = e.target.closest('[data-ton]'), c = e.target.closest('[data-act="custom"]');
            if (!s && !t && !c) return;
            const val = s ? Number(s.dataset.stars) : t ? Number(t.dataset.ton) : Number($('payCustom').value);
            if (!(val > 0)) return toast('Введи сумму');
            const amount = Math.floor(val * (method === 'stars' ? opt.perStar : opt.perTon));
            if (!ME) { st.balance += amount; st.txs.unshift({ title: 'Демо-пополнение', delta: '+' + amount, time: nowHm() }); save(); applyAppearance(); renderAll(); confetti(); toast(`+${fmtN(amount)} tagenStars (демо)`); return; }
            clearInterval(payPoll); const before = st.balance, t0 = Date.now();
            const watch = (ms, path) => { payPoll = setInterval(async () => { try { const w = path ? await jpost(path) : await TG_SYNC.api('/api/wallet'); if (w.balance > before) { clearInterval(payPoll); applyWallet(w); confetti(); toast('Оплата прошла: +' + fmtN(w.balance - before)); PAGE.stars(); } } catch (er) {} if (Date.now() - t0 > 600000) clearInterval(payPoll); }, ms); };
            try {
              if (method === 'stars') {
                const r = await jpost('/api/pay/stars', { stars: val });
                const W = window.Telegram && window.Telegram.WebApp;
                if (W && W.initData && W.openInvoice) W.openInvoice(r.link, () => refreshWallet());
                $('payOut').innerHTML = `<a class="btn-primary gate-open" href="${esc(r.link)}" target="_blank" rel="noopener">Оплатить ${r.stars} ⭐ в Telegram</a><div class="sp-text">Звёзды зачислятся сразу после оплаты.</div>`;
                watch(3000);
              } else {
                const r = await jpost('/api/pay/ton', { ton: val });
                $('payOut').innerHTML = `<div class="sp-group"><div class="sp-row"><span><small>Сумма</small><b>${r.ton} TON → ${fmtN(r.amount)}</b></span></div><div class="sp-row" data-copy="${esc(r.wallet)}"><span><small>Адрес, нажми чтобы скопировать</small><b class="mono">${esc(r.wallet)}</b></span></div><div class="sp-row" data-copy="${esc(r.comment)}"><span><small>Комментарий (обязательно)</small><b class="mono">${esc(r.comment)}</b></span></div></div>
                  <a class="btn-primary gate-open" href="${esc(r.link)}" target="_blank" rel="noopener">Открыть Tonkeeper</a><button class="btn-primary ghost" data-act="check">Я оплатил, проверить</button>`;
                watch(15000, '/api/pay/ton/check');
              }
            } catch (er) { toast(er.message); }
          });
        draw();
      };

      PAGE.transfer = function () {
        openPage('Подарить звёзды', group('Кому', '<input class="sp-in" id="trTo" placeholder="@username" autocomplete="off">') + group('Сколько', '<input class="sp-in" id="trSum" type="number" min="1" placeholder="tagenStars">') + `<div class="sp-text">На балансе: ${fmtN(st.balance)}</div><button class="btn-primary" data-act="send">Подарить</button>`, async e => {
          if (!e.target.closest('[data-act="send"]')) return;
          const to = $('trTo').value.trim().replace(/^@/, ''), n = Math.floor(Number($('trSum').value));
          if (!to || !(n > 0)) return toast('Укажи username и сумму');
          if (ME) { try { applyWallet(await jpost('/api/wallet/transfer', { to, amount: n })); } catch (er) { return toast(er.message); } }
          else { if (st.balance < n) return toast('Не хватает звёзд'); st.balance -= n; st.txs.unshift({ title: 'Подарил звёзды: @' + to, delta: '-' + n, time: nowHm() }); save(); applyAppearance(); renderAll(); }
          confetti(); toast('Звёзды отправлены'); PAGE.stars();
        });
      };

      PAGE.premium = function () {
        let plan = 'year';
        const PL = { year: { price: 1800, label: 'в год' }, month: { price: 250, label: 'в месяц' } };
        const feat = [['#emo', '😎', 'Анимированные эмодзи', 'Премиум-эмодзи в чатах с выбором цвета.'], ['#badge', '⭐', 'Значок в профиле', 'Звезда рядом с именем, её видят другие.'], ['#color', '🎨', 'Цвет и значок профиля', 'Свой цвет акцента, иконка и баннер.'], ['#love', '💛', 'Поддержка проекта', 'Помогаешь tagengram развиваться.']];
        const plans = () => `<button class="plan ${plan === 'year' ? 'on' : ''}" data-plan="year"><i></i><div><b>Ежегодно <u>-40%</u></b><small><s>3 000</s> 1 800 в год</small></div><em>150 в месяц</em></button><button class="plan ${plan === 'month' ? 'on' : ''}" data-plan="month"><i></i><div><b>Ежемесячно</b></div><em>250 в месяц</em></button>`;
        const label = () => `Подключить за ${fmtN(PL[plan].price)} ⭐ ${PL[plan].label}`;
        openPage('', hero('tagengram Premium', 'Больше свободы и эксклюзивные функции с подпиской tagengram Premium.', 'pm') +
          (st.premium ? `<div class="bal-card"><b>Premium активен ✓</b>${st.premiumUntil ? `<small>до ${new Date(st.premiumUntil).toLocaleDateString('ru')}</small>` : ''}<button class="bal-link" data-act="setup">Настроить профиль</button></div>` : '') +
          `<div class="plans" id="plans">${plans()}</div><div class="sp-group">${feat.map(f => `<div class="feat"><span>${f[1]}</span><div><b>${f[2]}</b><small>${f[3]}</small></div></div>`).join('')}</div>
          <div class="prem-bar"><button class="prem-buy" id="premBuy" data-act="buy">${label()}</button></div>`, async e => {
            const p = e.target.closest('[data-plan]');
            if (p) { plan = p.dataset.plan; $('plans').innerHTML = plans(); $('premBuy').textContent = label(); return; }
            const a = e.target.closest('[data-act]'); if (!a) return;
            if (a.dataset.act === 'setup') { closePage(); $('subPremium').classList.add('open'); return; }
            if (ME) { try { applyWallet(await jpost('/api/shop/premium', { plan })); } catch (er) { return failToast(er); } }
            else { const n = PL[plan].price; if (st.balance < n) { toast('Не хватает звёзд'); return PAGE.topup(); } st.balance -= n; st.premium = true; st.txs.unshift({ title: 'tagengram Premium', delta: '-' + n, time: nowHm() }); save(); applyAppearance(); renderAll(); }
            confetti(); toast('Premium подключён ⭐'); PAGE.premium();
          });
      };

      Object.assign(window.__tg_test || {}, { applyWallet, refreshWallet, serverBuy, giftTile });
      renderSettings();
})();
