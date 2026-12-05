window.BJAvatar = (() => {
  const K_AV = 'bjpro_avatar_v1';
  const K_MENTOR = 'bjpro_mentor_secret';
  const K_WHEEL = 'bjpro_wheel_last';

  const SKINS = ['#f5cba7', '#e0ac69', '#c68642', '#8d5524', '#5c3818'];
  const HAIRS = ['corto', 'puntas', 'largo', 'calvo', 'afro'];
  const HAIR_COLS = ['#111827', '#78350f', '#ca8a04', '#dc2626', '#94a3b8'];
  const GLASSES = ['ninguna', 'oscuras', 'doradas'];
  const HATS = ['ninguno', 'gorra', 'sombrero', 'corona'];
  const SHIRTS = ['#0f766e', '#1d4ed8', '#b91c1c', '#7e22ce', '#111827'];
  const FRAMES = {
    bronce: { name: 'Marco Bronce', col: '#cd7f32', price: 0 },
    plata: { name: 'Marco Plata', col: '#cbd5e1', price: 800 },
    oro: { name: 'Marco Oro VIP', col: '#d4af37', price: 2000 },
    fuego: { name: 'Marco Diamante', col: '#38bdf8', price: 3500 }
  };
  const TITLES = ['Jugador Nuevo', 'Tiburón', 'Mente Fría', 'Rey del Club', 'El Imbatible'];

  const DEFAULT_AV = {
    name: 'Alejo H. M.',
    skin: 1, hair: 0, hairCol: 0, glasses: 0, hat: 0, shirt: 0,
    frame: 'bronce', unlockedFrames: ['bronce'], title: 'Jugador Nuevo', nequi: ''
  };

  let av = load();

  function load() {
    try {
      const r = localStorage.getItem(K_AV);
      return r ? { ...structuredClone(DEFAULT_AV), ...JSON.parse(r) } : structuredClone(DEFAULT_AV);
    } catch { return structuredClone(DEFAULT_AV); }
  }
  function save() { localStorage.setItem(K_AV, JSON.stringify(av)); }

  function cryptoRandInt(max) {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;
    do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % max;
  }

  function cryptoShuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = cryptoRandInt(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function getSVG(cfg = av, size = 38) {
    const skin = SKINS[cfg.skin % SKINS.length];
    const hc = HAIR_COLS[cfg.hairCol % HAIR_COLS.length];
    const shirt = SHIRTS[cfg.shirt % SHIRTS.length];
    const frameCol = (FRAMES[cfg.frame] || FRAMES.bronce).col;

    const hairShapes = [
      `<path d="M18 22c0-9 28-9 28 0v4c-4-4-24-4-28 0Z" fill="${hc}"/>`,
      `<path d="M17 23l5-10 5 5 5-7 5 7 5-5 5 10c-5-3-25-3-30 0Z" fill="${hc}"/>`,
      `<path d="M17 24c0-11 30-11 30 0v18h-4V27c-5-4-17-4-22 0v15h-4Z" fill="${hc}"/>`,
      '',
      `<circle cx="32" cy="21" r="16" fill="${hc}"/>`
    ];
    const glassShapes = [
      '',
      `<rect x="21" y="25" width="9" height="6" rx="2" fill="#0f172a"/><rect x="34" y="25" width="9" height="6" rx="2" fill="#0f172a"/><path d="M30 27h4" stroke="#0f172a" stroke-width="2"/>`,
      `<rect x="21" y="25" width="9" height="6" rx="2" fill="rgba(212,175,55,0.28)" stroke="#d4af37" stroke-width="1.5"/><rect x="34" y="25" width="9" height="6" rx="2" fill="rgba(212,175,55,0.28)" stroke="#d4af37" stroke-width="1.5"/><path d="M30 27h4" stroke="#d4af37" stroke-width="1.5"/>`
    ];
    const hatShapes = [
      '',
      `<path d="M19 19c0-7 26-7 26 0Z" fill="#dc2626"/><rect x="19" y="17" width="32" height="3" rx="1.5" fill="#991b1b"/>`,
      `<rect x="16" y="16" width="32" height="3" rx="1" fill="#111"/><rect x="22" y="6" width="20" height="11" rx="2" fill="#1e293b"/><rect x="22" y="14" width="20" height="2" fill="#d4af37"/>`,
      `<path d="M20 17l3-9 6 5 3-7 3 7 6-5 3 9Z" fill="#facc15" stroke="#b45309" stroke-width="1.2"/>`
    ];

    return `
      <svg viewBox="0 0 64 64" width="${size}" height="${size}" style="border-radius:50%;background:#0a1912;border:2.5px solid ${frameCol};flex-shrink:0;">
        <path d="M12 64c2-14 38-14 40 0Z" fill="${shirt}"/>
        ${hairShapes[cfg.hair] || ''}
        <circle cx="32" cy="30" r="13" fill="${skin}"/>
        <circle cx="26.5" cy="28" r="2" fill="#111"/><circle cx="37.5" cy="28" r="2" fill="#111"/>
        <path d="M27 36c3 2.5 7 2.5 10 0" stroke="#7c2d12" stroke-width="2" fill="none" stroke-linecap="round"/>
        ${glassShapes[cfg.glasses] || ''}
        ${hatShapes[cfg.hat] || ''}
      </svg>`;
  }

  function getBotSVG(seed, size = 34) {
    return getSVG({ skin: seed % 5, hair: (seed + 1) % 5, hairCol: (seed + 2) % 5, glasses: seed % 3, hat: (seed + 1) % 4, shirt: (seed + 3) % 5, frame: 'plata' }, size);
  }

  const isMentorUnlocked = () => localStorage.getItem(K_MENTOR) === 'ALEJO21';

  function say(text) {
    if (!isMentorUnlocked()) return;
    const bubble = document.getElementById('mentor-bubble-txt');
    const box = document.getElementById('mentor-bubble');
    if (bubble && box) {
      bubble.innerHTML = text;
      box.classList.remove('hidden');
    }
  }

  function injectUI() {
    const css = `
      .av-btn-top { background:none; border:none; padding:0; cursor:pointer; display:flex; align-items:center; }
      .mentor-float { position: fixed; right: 10px; bottom: 64px; z-index: 45; display: flex; align-items: flex-end; gap: 6px; max-width: 92%; pointer-events: none; }
      .mentor-float > * { pointer-events: auto; }
      .mentor-bubble { background: #0d261c; border: 1.5px solid #d4af37; color: #f8fafc; border-radius: 12px 12px 2px 12px; padding: 8px 10px; font-size: 0.74rem; line-height: 1.3; max-width: 245px; box-shadow: 0 6px 16px rgba(0,0,0,0.6); }
      .mentor-char { width: 52px; height: 52px; border-radius: 50%; background: radial-gradient(circle, #1d4e39, #091c14); border: 2px solid #d4af37; display: grid; place-items: center; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.6); animation: mentorBob 2.8s ease-in-out infinite; flex-shrink: 0; }
      @keyframes mentorBob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
      .av-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 10px 0; }
      .wheel-box { text-align: center; padding: 12px; background: rgba(0,0,0,0.28); border: 1px solid rgba(212,175,55,0.35); border-radius: 12px; margin-top: 8px; }
    `;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    // Reemplazar logo superior por tu Avatar tocable
    const logo = document.querySelector('.brand-logo');
    if (logo) {
      const btn = document.createElement('button');
      btn.className = 'av-btn-top'; btn.id = 'btn-open-avatar';
      btn.innerHTML = getSVG(av, 34);
      btn.onclick = openStudio;
      logo.replaceWith(btn);
    }

    // Agregar tarjeta de Personaje + Ruleta en Progreso
    const statsTab = document.getElementById('tab-stats');
    if (statsTab) {
      const card = document.createElement('div');
      card.className = 'card-box';
      card.innerHTML = `
        <div class="row-between">
          <div style="display:flex;align-items:center;gap:10px;">
            <div id="stats-av-preview">${getSVG(av, 48)}</div>
            <div><strong id="stats-av-name" style="color:var(--gold);">${av.name}</strong><br/><span class="muted small" id="stats-av-title">${av.title}</span></div>
          </div>
          <button class="mini-btn gold-outline" id="btn-stats-av">Editar Avatar</button>
        </div>
        <div class="wheel-box">
          <strong>Ruleta Diaria de Premios</strong><br/>
          <span class="muted small" id="wheel-status">Gira gratis cada 24h para ganar fichas o marcos.</span><br/>
          <button class="btn btn-primary btn-full" id="btn-spin-wheel" style="margin-top:8px;">Girar Ruleta Gratis</button>
        </div>`;
      statsTab.prepend(card);
      document.getElementById('btn-stats-av').onclick = openStudio;
      document.getElementById('btn-spin-wheel').onclick = spinWheel;
      updateWheelUI();
    }

    // Campo de código secreto del Maestro en Ajustes
    const setList = document.querySelector('.settings-list');
    if (setList) {
      const row = document.createElement('label');
      row.innerHTML = `Código Maestro Privado <input id="set-mentor-code" type="text" placeholder="Código" value="${localStorage.getItem(K_MENTOR) || ''}" style="width:110px;background:#07130e;color:#d4af37;border:1px solid rgba(212,175,55,0.4);border-radius:6px;padding:5px;font-weight:700;"/>`;
      setList.appendChild(row);
      document.getElementById('set-mentor-code').addEventListener('input', (e) => {
        localStorage.setItem(K_MENTOR, e.target.value.trim().toUpperCase());
        renderMentorFloat();
      });
    }

    // Muñequito animado del Maestro
    const mf = document.createElement('div');
    mf.id = 'mentor-float'; mf.className = 'mentor-float hidden';
    mf.innerHTML = `
      <div class="mentor-bubble hidden" id="mentor-bubble">
        <strong style="color:#d4af37;">El Maestro:</strong> <span id="mentor-bubble-txt">¡Listo para enseñarte! Toca mi cara para ocultar.</span>
      </div>
      <div class="mentor-char" id="mentor-char-btn" title="Tu Maestro Privado">
        <svg viewBox="0 0 64 64" width="44" height="44">
          <circle cx="32" cy="34" r="14" fill="#f5cba7"/>
          <rect x="16" y="18" width="32" height="3.5" rx="1.5" fill="#111"/>
          <rect x="22" y="6" width="20" height="13" rx="2" fill="#1e293b"/>
          <rect x="22" y="15" width="20" height="2.5" fill="#d4af37"/>
          <circle cx="26" cy="32" r="2.2" fill="#111"/><circle cx="38" cy="32" r="2.2" fill="#111"/>
          <circle cx="38" cy="32" r="5.5" fill="none" stroke="#d4af37" stroke-width="1.6"/>
          <path d="M22 40c4-4 16-4 20 0-3 4-17 4-20 0Z" fill="#e2e8f0"/>
        </svg>
      </div>`;
    document.body.appendChild(mf);
    document.getElementById('mentor-char-btn').onclick = () => {
      document.getElementById('mentor-bubble').classList.toggle('hidden');
    };
    renderMentorFloat();
  }

  function renderMentorFloat() {
    const mf = document.getElementById('mentor-float');
    if (mf) mf.classList.toggle('hidden', !isMentorUnlocked());
  }

  function updateWheelUI() {
    const btn = document.getElementById('btn-spin-wheel'), txt = document.getElementById('wheel-status');
    if (!btn || !txt) return;
    const today = new Date().toISOString().slice(0, 10);
    const done = localStorage.getItem(K_WHEEL) === today;
    btn.disabled = done;
    btn.textContent = done ? 'Ya giraste hoy (Vuelve mañana)' : 'Girar Ruleta Gratis';
    txt.textContent = done ? 'Premio de hoy reclamado.' : 'Gana de +$150 a +$1,000 fichas o Marcos VIP.';
  }

  function spinWheel() {
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem(K_WHEEL) === today) return;
    localStorage.setItem(K_WHEEL, today);
    const prizes = [150, 300, 500, 750, 1000];
    const win = prizes[cryptoRandInt(prizes.length)];
    try {
      const st = JSON.parse(localStorage.getItem('bjpro_stats_v1') || '{}');
      st.bankroll = (st.bankroll || 1000) + win;
      localStorage.setItem('bjpro_stats_v1', JSON.stringify(st));
      const bd = document.getElementById('bankroll-display');
      if (bd) bd.textContent = `$${st.bankroll.toLocaleString()}`;
    } catch {}
    updateWheelUI();
    alert(`¡Ruleta Diaria! Ganaste +$${win} fichas para tu banca.`);
  }

  function openStudio() {
    let modal = document.getElementById('avatar-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'avatar-modal'; modal.className = 'modal';
      document.body.appendChild(modal);
    }
    modal.classList.remove('hidden');
    const drawModal = () => {
      modal.innerHTML = `
        <div class="modal-card">
          <div class="row-between"><h3>Estudio de Personaje</h3><button class="icon-btn" id="av-close">X</button></div>
          <div class="center" style="margin:8px 0;">${getSVG(av, 78)}</div>
          <label class="small muted">Tu Apodo:<input id="av-name" value="${av.name}" maxlength="16" style="width:100%;padding:7px;margin-top:3px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:#07130e;color:#fff;"/></label>
          <label class="small muted" style="display:block;margin-top:6px;">Nequi / Cuenta (opcional p/ amigos):<input id="av-nequi" value="${av.nequi || ''}" placeholder="Ej: Nequi 300..." maxlength="26" style="width:100%;padding:7px;margin-top:3px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:#07130e;color:#fff;"/></label>
          <div class="av-grid">
            <button class="mini-btn" id="av-skin">Piel (${av.skin + 1}/5)</button>
            <button class="mini-btn" id="av-hair">Pelo (${HAIRS[av.hair]})</button>
            <button class="mini-btn" id="av-hcol">Color Pelo</button>
            <button class="mini-btn" id="av-glass">Gafas (${GLASSES[av.glasses]})</button>
            <button class="mini-btn" id="av-hat">Sombrero (${HATS[av.hat]})</button>
            <button class="mini-btn" id="av-shirt">Ropa</button>
            <button class="mini-btn gold-outline" id="av-frame">${FRAMES[av.frame].name}</button>
            <button class="mini-btn" id="av-title">Título: ${av.title}</button>
          </div>
          <button class="btn btn-primary btn-full" id="av-save">Guardar Personaje</button>
        </div>`;

      document.getElementById('av-close').onclick = () => modal.classList.add('hidden');
      document.getElementById('av-skin').onclick = () => { av.skin = (av.skin + 1) % SKINS.length; drawModal(); };
      document.getElementById('av-hair').onclick = () => { av.hair = (av.hair + 1) % HAIRS.length; drawModal(); };
      document.getElementById('av-hcol').onclick = () => { av.hairCol = (av.hairCol + 1) % HAIR_COLS.length; drawModal(); };
      document.getElementById('av-glass').onclick = () => { av.glasses = (av.glasses + 1) % GLASSES.length; drawModal(); };
      document.getElementById('av-hat').onclick = () => { av.hat = (av.hat + 1) % HATS.length; drawModal(); };
      document.getElementById('av-shirt').onclick = () => { av.shirt = (av.shirt + 1) % SHIRTS.length; drawModal(); };
      document.getElementById('av-title').onclick = () => { av.title = TITLES[(TITLES.indexOf(av.title) + 1) % TITLES.length]; drawModal(); };
      document.getElementById('av-frame').onclick = () => {
        const keys = Object.keys(FRAMES);
        const next = keys[(keys.indexOf(av.frame) + 1) % keys.length];
        if (av.unlockedFrames.includes(next)) { av.frame = next; drawModal(); }
        else {
          const st = JSON.parse(localStorage.getItem('bjpro_stats_v1') || '{}');
          if ((st.bankroll || 0) >= FRAMES[next].price) {
            if (confirm(`¿Desbloquear ${FRAMES[next].name} por $${FRAMES[next].price} fichas?`)) {
              st.bankroll -= FRAMES[next].price;
              localStorage.setItem('bjpro_stats_v1', JSON.stringify(st));
              av.unlockedFrames.push(next); av.frame = next;
              const bd = document.getElementById('bankroll-display'); if (bd) bd.textContent = `$${st.bankroll.toLocaleString()}`;
              drawModal();
            }
          } else alert(`${FRAMES[next].name} cuesta $${FRAMES[next].price} fichas. ¡Gana partidas o gira la Ruleta!`);
        }
      };
      document.getElementById('av-save').onclick = () => {
        av.name = document.getElementById('av-name').value.trim() || 'Jugador';
        av.nequi = document.getElementById('av-nequi').value.trim();
        save();
        const topBtn = document.getElementById('btn-open-avatar'); if (topBtn) topBtn.innerHTML = getSVG(av, 34);
        const sp = document.getElementById('stats-av-preview'); if (sp) sp.innerHTML = getSVG(av, 48);
        const sn = document.getElementById('stats-av-name'); if (sn) sn.textContent = av.name;
        const st = document.getElementById('stats-av-title'); if (st) st.textContent = av.title;
        modal.classList.add('hidden');
      };
    };
    drawModal();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectUI);
  else injectUI();

  return {
    getSVG, getMySVG: (s) => getSVG(av, s), getBotSVG,
    getName: () => av.name, openStudio, say, isMentorUnlocked, cryptoShuffle
  };
})();
