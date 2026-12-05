(() => {
  const CSS = `
    .game-switcher { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; background: #050b08; padding: 4px; border-radius: 10px; border: 1px solid rgba(212,175,55,0.25); }
    .gsw-btn { background: transparent; color: var(--muted); border: none; border-radius: 7px; padding: 6px 2px; font-size: 0.68rem; font-weight: 800; cursor: pointer; }
    .gsw-btn.active { background: var(--gold); color: #09130d; }
    .hub-wrap { display: flex; flex-direction: column; gap: 6px; }

    .lux-card {
      width: 40px; height: 56px; border-radius: 6px; background: linear-gradient(160deg, #fff 0%, #f1f5f9 100%);
      color: #0f172a; border: 1.5px solid #cbd5e1; box-shadow: 0 2px 5px rgba(0,0,0,0.45);
      display: flex; flex-direction: column; justify-content: space-between;
      padding: 2px 3px; font-weight: 800; cursor: pointer; user-select: none;
      transition: transform 0.14s ease, border-color 0.14s ease; flex-shrink: 0;
    }
    .lux-card.red { color: #dc2626; }
    .lux-card.selected { transform: translateY(-7px); border: 2px solid #d4af37; box-shadow: 0 5px 10px rgba(212,175,55,0.45); }
    .lux-card.back { background: repeating-linear-gradient(45deg, #1e3a8a, #1e3a8a 5px, #172554 5px, #172554 10px); border: 2px solid #e2e8f0; color: #fff; align-items: center; justify-content: center; }
    .lux-top { font-size: 0.66rem; line-height: 1; }
    .lux-mid { display: grid; place-items: center; flex: 1; }
    .lux-mid svg { width: 17px; height: 17px; }
    .lux-bot { font-size: 0.6rem; line-height: 1; align-self: flex-end; transform: rotate(180deg); }

    .r51-top { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
    .r51-stat { background: var(--bg-elev); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 4px; text-align: center; font-size: 0.66rem; }
    .r51-stat strong { display: block; color: var(--gold); font-size: 0.8rem; }
    .r51-rivals { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
    .r51-rival { background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 5px 7px; font-size: 0.7rem; }
    .r51-rival.turn { border-color: var(--gold); background: rgba(212,175,55,0.1); }
    .r51-center { background: radial-gradient(circle, var(--felt-mid), var(--felt-dark)); border: 1.5px solid var(--felt-border); border-radius: 12px; padding: 6px; display: flex; flex-direction: column; gap: 5px; }
    .r51-piles { display: flex; justify-content: center; align-items: center; gap: 16px; }
    .r51-pile-box { display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 0.64rem; color: var(--muted); }
    .r51-melds { display: flex; flex-direction: column; gap: 3px; max-height: 70px; overflow-y: auto; }
    .r51-meld-row { background: rgba(0,0,0,0.28); padding: 3px 6px; border-radius: 5px; font-size: 0.66rem; }
    .r51-hand-wrap { background: var(--bg-elev); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 7px; }
    .r51-hand { display: flex; flex-wrap: wrap; gap: 3px; justify-content: center; padding: 8px 0 2px; }
    .r51-actions { display: grid; grid-template-columns: repeat(2, 1fr); gap: 5px; margin-top: 5px; }
    .r51-util { display: flex; justify-content: space-between; align-items: center; gap: 4px; flex-wrap: wrap; }
    .mini-hand { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin: 8px 0; }
    .trainer-box { background: rgba(0,0,0,0.28); border: 1px solid rgba(212,175,55,0.35); border-radius: 12px; padding: 10px; }
    .trainer-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
    .trainer-btns-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 8px; }
    .fb-pill { margin-top: 6px; padding: 7px; border-radius: 8px; font-size: 0.74rem; line-height: 1.3; background: rgba(255,255,255,0.06); }
    .fb-pill.ok { background: rgba(34,197,94,0.16); border: 1px solid rgba(34,197,94,0.45); color: #bbf7d0; }
    .fb-pill.bad { background: rgba(239,68,68,0.16); border: 1px solid rgba(239,68,68,0.45); color: #fecaca; }
  `;

  const SUIT_SVG = {
    '♠': '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2C9 7 4 10.5 4 14.5a4.5 4.5 0 0 0 7.2 3.6L10 22h4l-1.2-3.9A4.5 4.5 0 0 0 20 14.5C20 10.5 15 7 12 2Z"/></svg>',
    '♥': '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21s-7.5-4.7-9.5-9.2C1 8.5 3.3 5 6.8 5c2 0 3.9 1.1 5.2 2.8C13.3 6.1 15.2 5 17.2 5 20.7 5 23 8.5 21.5 11.8 19.5 16.3 12 21 12 21Z"/></svg>',
    '♦': '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2L20 12 12 22 4 12Z"/></svg>',
    '♣': '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 3a4 4 0 0 0-3.5 5.9A4 4 0 0 0 4 13a4 4 0 0 0 6.5 3.1L9.5 21h5l-1-4.9A4 4 0 0 0 20 13a4 4 0 0 0-4.5-4.1A4 4 0 0 0 12 3Z"/></svg>',
    'Oros': '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#facc15" stroke="#b45309" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#b45309" stroke-width="1.5"/></svg>',
    'Copas': '<svg viewBox="0 0 24 24"><path d="M6 4h12v4a6 6 0 0 1-12 0V4Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.5"/><path d="M12 14v5M8 20h8" stroke="#b45309" stroke-width="2.2" stroke-linecap="round"/></svg>',
    'Espadas': '<svg viewBox="0 0 24 24"><path d="M12 2l3 11h-6L12 2Z" fill="#38bdf8" stroke="#1e3a8a" stroke-width="1.4"/><path d="M7 14h10M12 14v7" stroke="#b45309" stroke-width="2.2" stroke-linecap="round"/></svg>',
    'Bastos': '<svg viewBox="0 0 24 24"><path d="M10 4h4l1 15H9L10 4Z" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/><circle cx="12" cy="5" r="2.5" fill="#22c55e"/></svg>'
  };

  function makeLuxCard(c, selected = false, clickId = null) {
    const isRed = c.red || c.s === '♥' || c.s === '♦';
    const suitIcon = SUIT_SVG[c.p || c.s] || c.s;
    return `
      <div class="lux-card ${isRed ? 'red' : ''} ${selected ? 'selected' : ''}" ${clickId !== null ? `data-cid="${clickId}"` : ''}>
        <div class="lux-top"><span>${c.r}</span></div>
        <div class="lux-mid">${suitIcon}</div>
        <div class="lux-bot">${c.r}</div>
      </div>`;
  }

  let activeGame = 'bj';
  const R_ORDER = { 'A': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13 };
  let r51 = { modeLen: 6, pot56: 150, casa: 50, pinchoVal: 50, deck: [], discard: [], players: [], dealerIdx: 0, turnIdx: 0, phase: 'draw', minBaje: 51, selectedIds: [], stagedMelds: [], tableMelds: [], msg: '', nextCid: 1 };

  const cardPts51 = (r, lowAce = false) => r === 'A' ? (lowAce ? 1 : 11) : (['J','Q','K'].includes(r) ? 10 : parseInt(r, 10));

  function validateMeld51(cards) {
    if (cards.length < 3) return null;
    if (cards.every((c) => c.r === cards[0].r) && cards.length <= 4) {
      return { type: cards.length === 4 ? 'Cuarta' : 'Terna', cards: [...cards], pts: cards.reduce((s, c) => s + cardPts51(c.r, false), 0), isSpecial: false };
    }
    if (!cards.every((c) => c.s === cards[0].s)) return null;
    const sorted = [...cards].sort((a, b) => R_ORDER[a.r] - R_ORDER[b.r]);
    let seq = true;
    for (let i = 1; i < sorted.length; i++) if (R_ORDER[sorted[i].r] !== R_ORDER[sorted[i - 1].r] + 1) { seq = false; break; }
    if (seq) return { type: `Escalera (${sorted.length})`, cards: sorted, pts: sorted.reduce((s, c) => s + cardPts51(c.r, true), 0), isSpecial: sorted.length >= r51.modeLen };
    if (cards.some((c) => c.r === 'A')) {
      const hs = [...cards].sort((a, b) => (a.r === 'A' ? 14 : R_ORDER[a.r]) - (b.r === 'A' ? 14 : R_ORDER[b.r]));
      let seqH = true;
      for (let i = 1; i < hs.length; i++) {
        const p = hs[i - 1].r === 'A' ? 14 : R_ORDER[hs[i - 1].r], cur = hs[i].r === 'A' ? 14 : R_ORDER[hs[i].r];
        if (cur !== p + 1) { seqH = false; break; }
      }
      if (seqH) return { type: `Escalera (${hs.length})`, cards: hs, pts: hs.reduce((s, c) => s + cardPts51(c.r, false), 0), isSpecial: hs.length >= r51.modeLen };
    }
    return null;
  }

  function findBestMelds(hand) {
    const used = new Set(), melds = [], bySuit = {};
    hand.forEach((c) => { (bySuit[c.s] = bySuit[c.s] || []).push(c); });
    Object.values(bySuit).forEach((arr) => {
      arr.sort((a, b) => R_ORDER[a.r] - R_ORDER[b.r]);
      let run = [arr[0]];
      for (let i = 1; i < arr.length; i++) {
        if (R_ORDER[arr[i].r] === R_ORDER[arr[i - 1].r] + 1) run.push(arr[i]);
        else if (R_ORDER[arr[i].r] !== R_ORDER[arr[i - 1].r]) { if (run.length >= 3) melds.push(validateMeld51(run)); run = [arr[i]]; }
      }
      if (run.length >= 3) melds.push(validateMeld51(run));
    });
    melds.forEach((m) => m.cards.forEach((c) => used.add(c.id)));
    const byRank = {};
    hand.filter((c) => !used.has(c.id)).forEach((c) => { (byRank[c.r] = byRank[c.r] || []).push(c); });
    Object.values(byRank).forEach((arr) => {
      if (arr.length >= 3) { const grp = arr.slice(0, 4), m = validateMeld51(grp); if (m) { melds.push(m); grp.forEach((c) => used.add(c.id)); } }
    });
    return { melds, totalPts: melds.reduce((s, m) => s + m.pts, 0), used };
  }

  function start51Round(keepPot = false) {
    const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
    const deck = []; r51.nextCid = 1;
    for (let d = 0; d < 2; d++) for (const s of SUITS) for (const r of RANKS) deck.push({ id: r51.nextCid++, r, s, red: s === '♥' || s === '♦' });
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    r51.pot56 = keepPot ? r51.pot56 + r51.casa * 3 : r51.casa * 3;
    r51.deck = deck; r51.discard = []; r51.minBaje = 51; r51.selectedIds = []; r51.stagedMelds = []; r51.tableMelds = [];
    r51.players = [{ name: 'Tú', hand: [], laid: false }, { name: 'Bot Derecha', hand: [], laid: false }, { name: 'Bot Izquierda', hand: [], laid: false }];
    for (let i = 0; i < 3; i++) for (let k = 0; k < (i === r51.dealerIdx ? 14 : 13); k++) r51.players[i].hand.push(r51.deck.pop());
    r51.turnIdx = r51.dealerIdx; r51.phase = 'play';
    r51.msg = r51.dealerIdx === 0 ? 'Repartiste (14 cartas). Bota 1 carta (o baja si superas 51).' : `${r51.players[r51.dealerIdx].name} repartió con 14 cartas...`;
    renderHub();
    if (r51.turnIdx !== 0) setTimeout(runBot51Turn, 650);
  }

  function runBot51Turn() {
    if (r51.phase === 'over' || r51.turnIdx === 0) return;
    const bot = r51.players[r51.turnIdx]; let msg = '';
    if (bot.hand.length === 13) {
      const top = r51.discard[r51.discard.length - 1];
      if (top && findBestMelds([...bot.hand, top]).totalPts > findBestMelds(bot.hand).totalPts + 6) {
        bot.hand.push(r51.discard.pop()); msg = `${bot.name} recogió ${top.r}${top.s}. `;
      } else {
        if (r51.deck.length === 0) { end51Round(-1, 'Se acabó el mazo'); return; }
        bot.hand.push(r51.deck.pop()); msg = `${bot.name} robó del mazo. `;
      }
    }
    if (!bot.laid) {
      const best = findBestMelds(bot.hand);
      if (best.totalPts >= r51.minBaje) {
        bot.laid = true; r51.minBaje = best.totalPts + 1;
        best.melds.forEach((m) => { r51.tableMelds.push({ owner: bot.name, ...m }); if (m.isSpecial) { msg += `¡SACÓ LA ${r51.modeLen}ta ($${r51.pot56})! `; r51.pot56 = r51.casa * 3; } });
        bot.hand = bot.hand.filter((c) => !best.used.has(c.id));
        msg += `Bajó ${best.totalPts} pts. `;
      }
    }
    if (bot.hand.length > 0) {
      const best = findBestMelds(bot.hand), loose = bot.hand.filter((c) => !best.used.has(c.id)), pool = loose.length > 0 ? loose : bot.hand;
      pool.sort((a, b) => cardPts51(a.r) - cardPts51(b.r));
      const drop = pool[pool.length - 1];
      bot.hand = bot.hand.filter((c) => c.id !== drop.id); r51.discard.push(drop);
      msg += `Botó ${drop.r}${drop.s}.`;
    }
    if (bot.hand.length === 0) { end51Round(r51.turnIdx, `${bot.name} cerró la partida.`); return; }
    r51.turnIdx = (r51.turnIdx + 1) % 3; r51.phase = r51.turnIdx === 0 ? 'draw' : 'play';
    r51.msg = r51.turnIdx === 0 ? `${msg} Tu turno: recoge la botada o roba del mazo.` : msg;
    renderHub(); if (r51.turnIdx !== 0) setTimeout(runBot51Turn, 700);
  }

  function end51Round(winnerIdx, reason) {
    r51.phase = 'over';
    const pinched = r51.players.filter((p) => !p.laid).map((p) => p.name);
    r51.dealerIdx = (r51.dealerIdx + 1) % 3;
    r51.msg = `<strong>${reason}</strong> ${pinched.length ? `Pinchados ($${r51.pinchoVal}): ${pinched.join(', ')}.` : 'Sin pinchados.'} Pozo ${r51.modeLen}ta: <strong>$${r51.pot56}</strong>.`;
    renderHub();
  }

  function render51(hub) {
    if (r51.players.length === 0) start51Round(false);
    const me = r51.players[0], topDisc = r51.discard[r51.discard.length - 1];
    const selCards = me.hand.filter((c) => r51.selectedIds.includes(c.id));
    const selMeld = validateMeld51(selCards), stagedPts = r51.stagedMelds.reduce((s, m) => s + m.pts, 0);

    hub.innerHTML = `
      <div class="r51-top">
        <div class="r51-stat"><span>Pozo ${r51.modeLen}ta</span><strong>$${r51.pot56}</strong></div>
        <div class="r51-stat"><span>Superar</span><strong>${r51.minBaje} pts</strong></div>
        <div class="r51-stat"><span>Mazo</span><strong>${r51.deck.length}</strong></div>
      </div>
      <div class="r51-rivals">
        <div class="r51-rival ${r51.turnIdx === 2 ? 'turn' : ''}"><strong>Bot Izq.</strong> (${r51.players[2].hand.length}) • ${r51.players[2].laid ? 'Bajó' : 'Pincho'}</div>
        <div class="r51-rival ${r51.turnIdx === 1 ? 'turn' : ''}"><strong>Bot Der.</strong> (${r51.players[1].hand.length}) • ${r51.players[1].laid ? 'Bajó' : 'Pincho'}</div>
      </div>
      <div class="fb-pill ${r51.turnIdx === 0 ? 'ok' : ''}" style="margin-top:0;">${r51.msg}</div>
      <div class="r51-center">
        <div class="r51-piles">
          <div class="r51-pile-box"><div class="lux-card back" id="r51-draw-deck"><span style="font-size:0.62rem;">MAZO</span></div><span>Robar mazo</span></div>
          <div class="r51-pile-box"><div id="r51-pick-disc">${topDisc ? makeLuxCard(topDisc) : '<div class="lux-card" style="opacity:0.25;"></div>'}</div><span>${topDisc ? 'Recoger izq.' : 'Vacío'}</span></div>
        </div>
        ${r51.tableMelds.length > 0 ? `<div class="r51-melds">${r51.tableMelds.map((m) => `<div class="r51-meld-row"><strong>${m.owner}:</strong> ${m.cards.map((c) => `${c.r}${c.s}`).join(' ')} (${m.pts}p)</div>`).join('')}</div>` : ''}
      </div>
      <div class="r51-hand-wrap">
        <div class="r51-util">
          <span class="small"><strong>Tu mano (${me.hand.length})</strong></span>
          <div style="display:flex;gap:4px;">
            <button class="mini-btn" id="r51-sort-num">1-K</button><button class="mini-btn" id="r51-sort-suit">Palos</button>
            <button class="mini-btn gold-outline" id="r51-help">Maestro</button><button class="mini-btn" id="r51-toggle-len">Meta:${r51.modeLen}ta</button>
          </div>
        </div>
        <div class="r51-actions">
          <button class="btn btn-double" id="r51-group" ${!selMeld ? 'disabled' : ''}>Armar (${selMeld ? selMeld.pts + 'p' : '0'})</button>
          <button class="btn btn-primary" id="r51-lay" ${(stagedPts < r51.minBaje || r51.turnIdx !== 0 || r51.phase !== 'play' || me.laid) ? 'disabled' : ''}>Bajar (${stagedPts}p)</button>
          <button class="btn btn-stand" id="r51-discard" ${(selCards.length !== 1 || r51.turnIdx !== 0 || r51.phase !== 'play') ? 'disabled' : ''}>Botar a Der.</button>
          <button class="btn btn-dark" id="r51-new">${r51.phase === 'over' ? 'Siguiente (+Casa)' : 'Reiniciar'}</button>
        </div>
        ${r51.stagedMelds.length > 0 ? `<div class="fb-pill ok" style="margin-top:4px;">Listo: <strong>${stagedPts} pts</strong> <button class="mini-btn" id="r51-unstage">Deshacer</button></div>` : ''}
        <div class="r51-hand">${me.hand.map((c) => makeLuxCard(c, r51.selectedIds.includes(c.id), c.id)).join('')}</div>
      </div>
    `;

    document.querySelectorAll('.r51-hand .lux-card').forEach((el) => {
      el.onclick = () => {
        const id = Number(el.dataset.cid);
        r51.selectedIds = r51.selectedIds.includes(id) ? r51.selectedIds.filter((x) => x !== id) : [...r51.selectedIds, id];
        renderHub();
      };
    });
    document.getElementById('r51-draw-deck').onclick = () => {
      if (r51.turnIdx !== 0 || r51.phase !== 'draw') return;
      if (r51.deck.length === 0) { end51Round(-1, 'Se acabó el mazo'); return; }
      me.hand.push(r51.deck.pop()); r51.phase = 'play'; r51.msg = 'Robaste del mazo. Baja o bota 1 carta.'; renderHub();
    };
    document.getElementById('r51-pick-disc').onclick = () => {
      if (r51.turnIdx !== 0 || r51.phase !== 'draw' || !topDisc) return;
      me.hand.push(r51.discard.pop()); r51.phase = 'play'; r51.msg = `Recogiste ${topDisc.r}${topDisc.s}. Baja o bota 1 carta.`; renderHub();
    };
    document.getElementById('r51-sort-num').onclick = () => { me.hand.sort((a, b) => R_ORDER[a.r] - R_ORDER[b.r]); renderHub(); };
    document.getElementById('r51-sort-suit').onclick = () => { me.hand.sort((a, b) => a.s.localeCompare(b.s) || R_ORDER[a.r] - R_ORDER[b.r]); renderHub(); };
    document.getElementById('r51-toggle-len').onclick = () => { r51.modeLen = r51.modeLen === 6 ? 5 : 6; start51Round(false); };
    document.getElementById('r51-help').onclick = () => {
      const best = findBestMelds(me.hand), loose = me.hand.filter((c) => !best.used.has(c.id));
      const drop = loose.length > 0 ? loose.sort((a, b) => cardPts51(b.r) - cardPts51(a.r))[0] : me.hand[0];
      r51.msg = best.melds.length > 0
        ? `<strong>Maestro:</strong> Llevas ${best.totalPts} pts. ${best.totalPts >= r51.minBaje ? '¡Ya superas!' : `Faltan ${r51.minBaje - best.totalPts}p.`} Bota <strong>${drop.r}${drop.s}</strong>.`
        : `<strong>Maestro:</strong> Aún sin grupos completos. Bota la más aislada: <strong>${drop.r}${drop.s}</strong>.`;
      renderHub();
    };
    document.getElementById('r51-group').onclick = () => {
      if (!selMeld) return;
      r51.stagedMelds.push(selMeld); const ids = new Set(selMeld.cards.map((c) => c.id));
      me.hand = me.hand.filter((c) => !ids.has(c.id)); r51.selectedIds = []; renderHub();
    };
    const un = document.getElementById('r51-unstage');
    if (un) un.onclick = () => { r51.stagedMelds.forEach((m) => me.hand.push(...m.cards)); r51.stagedMelds = []; renderHub(); };
    document.getElementById('r51-lay').onclick = () => {
      if (stagedPts < r51.minBaje || me.laid) return;
      me.laid = true; r51.minBaje = stagedPts + 1; let won = false;
      r51.stagedMelds.forEach((m) => { r51.tableMelds.push({ owner: 'Tú', ...m }); if (m.isSpecial) won = true; });
      r51.stagedMelds = [];
      if (won) { r51.msg = `<strong>¡SACASTE LA ${r51.modeLen}TA ($${r51.pot56})!</strong>`; r51.pot56 = r51.casa * 3; }
      else r51.msg = `Bajaste <strong>${stagedPts} pts</strong>. Bota 1 carta para terminar turno.`;
      if (window.BJGamify) BJGamify.recordDrillOrHilo();
      if (me.hand.length === 0) { end51Round(0, '¡Cerraste sin cartas!'); return; }
      renderHub();
    };
    document.getElementById('r51-discard').onclick = () => {
      if (selCards.length !== 1 || r51.turnIdx !== 0 || r51.phase !== 'play') return;
      const drop = selCards[0]; me.hand = me.hand.filter((c) => c.id !== drop.id);
      r51.discard.push(drop); r51.selectedIds = [];
      if (me.hand.length === 0) { end51Round(0, '¡Cerraste la ronda!'); return; }
      r51.turnIdx = 1; r51.phase = 'play'; r51.msg = `Botaste ${drop.r}${drop.s}.`; renderHub();
      setTimeout(runBot51Turn, 700);
    };
    document.getElementById('r51-new').onclick = () => start51Round(r51.phase === 'over');
  }

  const LULO_CASES = [
    { triunfo: 'Espadas', players: 4, cards: [{ r: 'As', p: 'Espadas' }, { r: '3', p: 'Oros' }, { r: '5', p: 'Bastos' }], shouldGo: true, why: '¡VE! As de triunfo + 3 de Oros garantizan baza.' },
    { triunfo: 'Copas', players: 5, cards: [{ r: '4', p: 'Oros' }, { r: '6', p: 'Bastos' }, { r: 'Sota', p: 'Espadas' }], shouldGo: false, why: '¡QUÉDATE FUERA! Sin triunfo ni As/3 casi seguro caes en Lulo.' },
    { triunfo: 'Oros', players: 3, cards: [{ r: '3', p: 'Oros' }, { r: 'Rey', p: 'Oros' }, { r: '2', p: 'Copas' }], shouldGo: true, why: '¡VE! 3 y Rey del triunfo te dan enorme ventaja.' }
  ];
  const POKER_CASES = [
    { pot: 100, toCall: 25, hand: [{ r: 'A', s: '♥' }, { r: '9', s: '♥' }], board: [{ r: 'K', s: '♥' }, { r: '7', s: '♥' }, { r: '2', s: '♣' }], best: 'call', why: 'PAGAR: 9 outs a Color (~35%). Pagar $25 por $125 es rentable.' },
    { pot: 80, toCall: 60, hand: [{ r: '8', s: '♠' }, { r: '4', s: '♣' }], board: [{ r: 'A', s: '♦' }, { r: 'K', s: '♣' }, { r: 'Q', s: '♥' }], best: 'fold', why: 'RETIRARSE: No conectaste nada en flop peligroso.' },
    { pot: 90, toCall: 20, hand: [{ r: 'A', s: '♣' }, { r: 'K', s: '♦' }], board: [{ r: 'A', s: '♠' }, { r: '7', s: '♣' }, { r: '2', s: '♥' }], best: 'raise', why: 'SUBIR: Par de Ases con Rey; cobra caro a los proyectos.' }
  ];

  function renderHub() {
    const hub = document.getElementById('games-hub-wrap');
    if (!hub) return;
    if (activeGame === '51') { render51(hub); return; }
    if (activeGame === 'domino' && window.BJDomino) { window.BJDomino.render(hub); return; }

    if (activeGame === 'lulo') {
      const lc = LULO_CASES[Math.floor(Math.random() * LULO_CASES.length)];
      hub.innerHTML = `<div class="card-box"><h2>Lulo / Toruro</h2><p class="muted">As &gt; 3 &gt; Rey &gt; Caballo &gt; Sota &gt; 7–2. 3 ollas: Cabeza, Barriga, Cola.</p><div class="trainer-box"><div class="row-between"><strong>Triunfo: ${lc.triunfo}</strong><span class="bet-advice">${lc.players} van</span></div><div class="mini-hand">${lc.cards.map((c) => makeLuxCard(c)).join('')}</div><div class="trainer-btns"><button class="btn btn-hit" id="gl-go">¡Voy!</button><button class="btn btn-dark" id="gl-out">Fuera</button></div><div id="gl-fb" class="fb-pill hidden"></div></div></div>`;
      const chk = (g) => { const fb = document.getElementById('gl-fb'); fb.className = `fb-pill ${g === lc.shouldGo ? 'ok' : 'bad'}`; fb.innerHTML = `${lc.why} <button class="mini-btn" id="gl-nxt">Otra</button>`; if (g === lc.shouldGo && window.BJGamify) BJGamify.recordDrillOrHilo(); document.getElementById('gl-nxt').onclick = renderHub; };
      document.getElementById('gl-go').onclick = () => chk(true); document.getElementById('gl-out').onclick = () => chk(false);
    } else if (activeGame === 'poker') {
      const pk = POKER_CASES[Math.floor(Math.random() * POKER_CASES.length)];
      hub.innerHTML = `<div class="card-box"><h2>Poker Texas Hold'em</h2><p class="muted">Regla del 4 y 2: Outs x 4 en Flop = % de ligar.</p><div class="trainer-box"><div class="row-between"><strong>Pozo: $${pk.pot}</strong><span class="bet-advice">Pagar: $${pk.toCall}</span></div><div class="mini-hand">${pk.hand.map((c) => makeLuxCard(c)).join('')}</div><div class="mini-hand">${pk.board.map((c) => makeLuxCard(c)).join('')}</div><div class="trainer-btns-3"><button class="btn btn-hit" id="gp-r">Subir</button><button class="btn btn-double" id="gp-c">Pagar</button><button class="btn btn-stand" id="gp-f">Retirar</button></div><div id="gp-fb" class="fb-pill hidden"></div></div></div>`;
      const chk = (p) => { const ok = p === pk.best || (pk.best === 'call' && p === 'raise'), fb = document.getElementById('gp-fb'); fb.className = `fb-pill ${ok ? 'ok' : 'bad'}`; fb.innerHTML = `${pk.why} <button class="mini-btn" id="gp-nxt">Otra</button>`; if (ok && window.BJGamify) BJGamify.recordDrillOrHilo(); document.getElementById('gp-nxt').onclick = renderHub; };
      document.getElementById('gp-r').onclick = () => chk('raise'); document.getElementById('gp-c').onclick = () => chk('call'); document.getElementById('gp-f').onclick = () => chk('fold');
    } else if (activeGame === 'tute') {
      hub.innerHTML = `<div class="card-box"><h2>Tute Colombiano</h2><p class="muted">As=11 • 3=10 • Rey=4 • Caballo=3 • Sota=2. Rey + Caballo del triunfo cantan <strong>40</strong>; otro palo <strong>20</strong>.</p><div class="mini-hand">${makeLuxCard({ r: 'As', p: 'Oros' })}${makeLuxCard({ r: '3', p: 'Copas' })}${makeLuxCard({ r: 'Rey', p: 'Espadas' })}${makeLuxCard({ r: 'Cab.', p: 'Bastos' })}</div></div>`;
    }
  }

  function mount() {
    const learnTab = document.getElementById('tab-learn');
    if (!learnTab || document.getElementById('bj-game-switcher')) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const bjWrap = document.createElement('div');
    bjWrap.id = 'bj-lessons-wrap'; bjWrap.style.display = 'flex'; bjWrap.style.flexDirection = 'column'; bjWrap.style.gap = '6px';
    while (learnTab.firstChild) bjWrap.appendChild(learnTab.firstChild);

    const switcher = document.createElement('div');
    switcher.id = 'bj-game-switcher'; switcher.className = 'game-switcher';
    switcher.innerHTML = `<button class="gsw-btn active" data-g="bj">Blackjack</button><button class="gsw-btn" data-g="51">La 51</button><button class="gsw-btn" data-g="domino">Dominó</button><button class="gsw-btn" data-g="lulo">Lulo</button><button class="gsw-btn" data-g="poker">Poker</button><button class="gsw-btn" data-g="tute">Tute</button>`;
    const hub = document.createElement('div'); hub.id = 'games-hub-wrap'; hub.className = 'hub-wrap hidden';
    learnTab.appendChild(switcher); learnTab.appendChild(bjWrap); learnTab.appendChild(hub);

    switcher.querySelectorAll('.gsw-btn').forEach((btn) => btn.addEventListener('click', () => {
      switcher.querySelectorAll('.gsw-btn').forEach((x) => x.classList.remove('active'));
      btn.classList.add('active'); activeGame = btn.dataset.g;
      if (activeGame === 'bj') { bjWrap.classList.remove('hidden'); hub.classList.add('hidden'); }
      else { bjWrap.classList.add('hidden'); hub.classList.remove('hidden'); renderHub(); }
    }));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
