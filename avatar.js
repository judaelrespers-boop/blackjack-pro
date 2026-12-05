window.BJAvatar = (() => {
  const K_AV = 'bjpro_avatar_v2', K_MENTOR = 'bjpro_mentor_secret', K_WHEEL = 'bjpro_wheel_last';

  const STYLES = [
    { id: 'avataaars', name: 'Cartoon VIP' },
    { id: 'adventurer', name: 'Aventurero' },
    { id: 'micah', name: 'Urbano Pro' },
    { id: 'lorelei', name: 'Ilustrado' },
    { id: 'notionists', name: 'Elegante' },
    { id: 'bottts', name: 'Cyber Bot' }
  ];
  const BGS = ['0f3626', '1e3a8a', '7f1d1d', '4c1d95', 'b45309', '111827'];
  const FRAMES = {
    bronce: { name: 'Bronce', col: '#cd7f32', price: 0 },
    plata: { name: 'Plata', col: '#cbd5e1', price: 800 },
    oro: { name: 'Oro VIP', col: '#d4af37', price: 2000 },
    diamante: { name: 'Diamante', col: '#38bdf8', price: 3500 }
  };
  const TITLES = ['Jugador Nuevo', 'Tiburón', 'Mente Fría', 'Rey del Club', 'El Imbatible'];

  const DEFAULT_AV = {
    name: 'Alejo H. M.', style: 'avataaars', seed: 'AlejoHM77', bg: '0f3626',
    customPhoto: '', frame: 'oro', unlockedFrames: ['bronce', 'oro'], title: 'Rey del Club', nequi: ''
  };

  let av = load();
  function load() {
    try {
      const r = localStorage.getItem(K_AV);
      return r ? { ...structuredClone(DEFAULT_AV), ...JSON.parse(r) } : structuredClone(DEFAULT_AV);
    } catch { return structuredClone(DEFAULT_AV); }
  }
  function save() { localStorage.setItem(K_AV, JSON.stringify(av)); }

  // Arreglar banca negativa si quedó de antes
  try {
    const st = JSON.parse(localStorage.getItem('bjpro_stats_v1') || '{}');
    if (typeof st.bankroll === 'number' && st.bankroll < 0) {
      st.bankroll = 1000;
      localStorage.setItem('bjpro_stats_v1', JSON.stringify(st));
    }
  } catch {}

  function cryptoRandInt(max) {
    const buf = new Uint32Array(1), lim = Math.floor(0x100000000 / max) * max;
    do { crypto.getRandomValues(buf); } while (buf[0] >= lim);
    return buf[0] % max;
  }

  function cryptoShuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = cryptoRandInt(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function avatarURL(cfg) {
    if (cfg.customPhoto) return cfg.customPhoto;
    return `https://api.dicebear.com/9.x/${cfg.style || 'avataaars'}/svg?seed=${encodeURIComponent(cfg.seed || 'Player')}&backgroundColor=${cfg.bg || '0f3626'}`;
  }

  function getSVG(cfg = av, size = 38) {
    const col = (FRAMES[cfg.frame] || FRAMES.bronce).col;
    const url = avatarURL(cfg);
    return `<img src="${url}" alt="Avatar" width="${size}" height="${size}" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;border:2.5px solid ${col};background:#0a1912;flex-shrink:0;" onerror="this.style.display='none'"/>`;
  }

  function getBotSVG(seed, size = 34) {
    const styles = ['adventurer', 'avataaars', 'micah', 'bottts'];
    return getSVG({ style: styles[seed % styles.length], seed: `ClubBot${seed * 17}`, bg: BGS[seed % BGS.length], frame: 'plata' }, size);
  }

  const isMentorUnlocked = () => localStorage.getItem(K_MENTOR) === 'ALEJO21';

  function say(text) {
    if (!isMentorUnlocked()) return;
    const b = document.getElementById('mentor-bubble-txt'), box = document.getElementById('mentor-bubble');
    if (b && box) { b.innerHTML = text; box.classList.remove('hidden'); }
  }

  function injectUI() {
    const css = `
      .av-btn-top { background:none; border:none; padding:0; cursor:pointer; display:flex; align-items:center; }
      .mentor-float { position: fixed; right: 10px; bottom: 64px; z-index: 45; display: flex; align-items: flex-end; gap: 6px; max-width: 92%; pointer-events: none; }
      .mentor-float > * { pointer-events: auto; }
      .mentor-bubble { background: #0d261c; border: 1.5px solid #d4af37; color: #f8fafc; border-radius: 12px 12px 2px 12px; padding: 8px 10px; font-size: 0.74rem; line-height: 1.3; max-width: 245px; box-shadow: 0 6px 16px rgba(0,0,0,0.6); }
      .mentor-char { width: 50px; height: 50px; border-radius: 50%; background: radial-gradient(circle, #1d4e39, #091c14); border: 2px solid #d4af37; display: grid; place-items: center; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.6); animation: mentorBob 2.8s ease-in-out infinite; flex-shrink: 0; overflow:hidden; }
      @keyframes mentorBob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
      .av-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 10px 0; }
      .wheel-box { text-align: center; padding: 12px; background: rgba(0,0,0,0.28); border: 1px solid rgba(212,175,55,0.35); border-radius: 12px; margin-top: 8px; }
    `;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    const logo = document.querySelector('.brand-logo');
    if (logo) {
      const btn = document.createElement('button');
      btn.className = 'av-btn-top'; btn.id = 'btn-open-avatar';
      btn.innerHTML = getSVG(av, 34); btn.onclick = openStudio;
      logo.replaceWith(btn);
    }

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
          <span class="muted small" id="wheel-status">Gira gratis cada 24h.</span><br/>
          <button class="btn btn-primary btn-full" id="btn-spin-wheel" style="margin-top:8px;">Girar Ruleta Gratis</button>
        </div>`;
      statsTab.prepend(card);
      document.getElementById('btn-stats-av').onclick = openStudio;
      document.getElementById('btn-spin-wheel').onclick = spinWheel;
      updateWheelUI();
    }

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

    const mf = document.createElement('div');
    mf.id = 'mentor-float'; mf.className = 'mentor-float hidden';
    mf.innerHTML = `
      <div class="mentor-bubble hidden" id="mentor-bubble"><strong style="color:#d4af37;">Maestro:</strong> <span id="mentor-bubble-txt">¡Listo para aconsejarte, Alejo!</span></div>
      <div class="mentor-char" id="mentor-char-btn"><img src="https://api.dicebear.com/9.x/notionists/svg?seed=GrandMasterCasino&backgroundColor=0f3626" width="46" height="46" alt="Maestro"/></div>`;
    document.body.appendChild(mf);
    document.getElementById('mentor-char-btn').onclick = () => document.getElementById('mentor-bubble').classList.toggle('hidden');
    renderMentorFloat();
  }

  function renderMentorFloat() {
    const mf = document.getElementById('mentor-float');
    if (mf) mf.classList.toggle('hidden', !isMentorUnlocked());
  }

  function updateWheelUI() {
    const btn = document.getElementById('btn-spin-wheel'), txt = document.getElementById('wheel-status');
    if (!btn || !txt) return;
    const done = localStorage.getItem(K_WHEEL) === new Date().toISOString().slice(0, 10);
    btn.disabled = done; btn.textContent = done ? 'Ya giraste hoy' : 'Girar Ruleta Gratis';
    txt.textContent = done ? 'Premio reclamado.' : 'Gana +$150 a +$1,000 fichas cada día.';
  }

  function spinWheel() {
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem(K_WHEEL) === today) return;
    localStorage.setItem(K_WHEEL, today);
    const win = [150, 300, 500, 750, 1000][cryptoRandInt(5)];
    try {
      const st = JSON.parse(localStorage.getItem('bjpro_stats_v1') || '{}');
      st.bankroll = Math.max(0, st.bankroll || 1000) + win;
      localStorage.setItem('bjpro_stats_v1', JSON.stringify(st));
      const bd = document.getElementById('bankroll-display'); if (bd) bd.textContent = `$${st.bankroll.toLocaleString()}`;
    } catch {}
    updateWheelUI();
    alert(`¡Ruleta Diaria! Ganaste +$${win} fichas.`);
  }

  function openStudio() {
    let modal = document.getElementById('avatar-modal');
    if (!modal) { modal = document.createElement('div'); modal.id = 'avatar-modal'; modal.className = 'modal'; document.body.appendChild(modal); }
    modal.classList.remove('hidden');

    const drawModal = () => {
      const stObj = STYLES.find((s) => s.id === av.style) || STYLES[0];
      modal.innerHTML = `
        <div class="modal-card">
          <div class="row-between"><h3>Estudio de Personaje Pro</h3><button class="icon-btn" id="av-close">X</button></div>
          <div class="center" style="margin:8px 0;">${getSVG(av, 86)}</div>
          <label class="small muted">Tu Apodo:<input id="av-name" value="${av.name}" maxlength="16" style="width:100%;padding:7px;margin-top:3px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:#07130e;color:#fff;"/></label>
          <label class="small muted" style="display:block;margin-top:6px;">Nequi / Cuenta (opcional p/ amigos):<input id="av-nequi" value="${av.nequi || ''}" placeholder="Ej: Nequi 300..." maxlength="26" style="width:100%;padding:7px;margin-top:3px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:#07130e;color:#fff;"/></label>
          <div class="av-grid">
            <button class="mini-btn" id="av-style">Estilo: ${stObj.name}</button>
            <button class="mini-btn gold-outline" id="av-rand">Nuevo Personaje</button>
            <button class="mini-btn" id="av-bg">Color Fondo</button>
            <button class="mini-btn gold-outline" id="av-frame">Marco: ${FRAMES[av.frame].name}</button>
            <button class="mini-btn" id="av-title">Título: ${av.title}</button>
            <label class="mini-btn center" style="cursor:pointer;">Subir Foto<input type="file" id="av-file" accept="image/*" style="display:none;"/></label>
          </div>
          ${av.customPhoto ? '<button class="mini-btn" id="av-clear-photo" style="margin-bottom:6px;width:100%;">Volver a Avatar Ilustrado</button>' : ''}
          <button class="btn btn-primary btn-full" id="av-save">Guardar Personaje</button>
        </div>`;

      document.getElementById('av-close').onclick = () => modal.classList.add('hidden');
      document.getElementById('av-style').onclick = () => {
        av.customPhoto = '';
        av.style = STYLES[(STYLES.findIndex((s) => s.id === av.style) + 1) % STYLES.length].id;
        drawModal();
      };
      document.getElementById('av-rand').onclick = () => { av.customPhoto = ''; av.seed = 'Club' + cryptoRandInt(999999); drawModal(); };
      document.getElementById('av-bg').onclick = () => { av.bg = BGS[(BGS.indexOf(av.bg) + 1) % BGS.length]; drawModal(); };
      document.getElementById('av-title').onclick = () => { av.title = TITLES[(TITLES.indexOf(av.title) + 1) % TITLES.length]; drawModal(); };
      const clr = document.getElementById('av-clear-photo'); if (clr) clr.onclick = () => { av.customPhoto = ''; drawModal(); };

      document.getElementById('av-file').onchange = (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        const img = new Image(), rdr = new FileReader();
        rdr.onload = () => {
          img.onload = () => {
            const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
            const ctx = cv.getContext('2d'), min = Math.min(img.width, img.height);
            ctx.drawImage(img, (img.width - min) / 2, (img.height - min) / 2, min, min, 0, 0, 128, 128);
            av.customPhoto = cv.toDataURL('image/jpeg', 0.72);
            drawModal();
          };
          img.src = rdr.result;
        };
        rdr.readAsDataURL(f);
      };

      document.getElementById('av-frame').onclick = () => {
        const keys = Object.keys(FRAMES), nxt = keys[(keys.indexOf(av.frame) + 1) % keys.length];
        if (av.unlockedFrames.includes(nxt)) { av.frame = nxt; drawModal(); }
        else {
          const st = JSON.parse(localStorage.getItem('bjpro_stats_v1') || '{}');
          if ((st.bankroll || 0) >= FRAMES[nxt].price && confirm(`¿Desbloquear Marco ${FRAMES[nxt].name} por $${FRAMES[nxt].price}?`)) {
            st.bankroll -= FRAMES[nxt].price; localStorage.setItem('bjpro_stats_v1', JSON.stringify(st));
            av.unlockedFrames.push(nxt); av.frame = nxt;
            const bd = document.getElementById('bankroll-display'); if (bd) bd.textContent = `$${st.bankroll.toLocaleString()}`;
            drawModal();
          } else if ((st.bankroll || 0) < FRAMES[nxt].price) alert(`Cuesta $${FRAMES[nxt].price} fichas.`);
        }
      };

      document.getElementById('av-save').onclick = () => {
        av.name = document.getElementById('av-name').value.trim() || 'Jugador';
        av.nequi = document.getElementById('av-nequi').value.trim();
        save();
        const tb = document.getElementById('btn-open-avatar'); if (tb) tb.innerHTML = getSVG(av, 34);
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

  return { getSVG, getMySVG: (s) => getSVG(av, s), getBotSVG, getName: () => av.name, openStudio, say, isMentorUnlocked, cryptoShuffle, cryptoRandInt };
})();
