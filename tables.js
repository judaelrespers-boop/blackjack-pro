window.BJTables = (() => {
  const CSS = `
    .tbl-felt {
      background: radial-gradient(circle, var(--felt-mid), var(--felt-dark));
      border: 2px solid var(--felt-border); border-radius: 16px; padding: 8px;
      display: flex; flex-direction: column; gap: 7px; box-shadow: inset 0 0 26px rgba(0,0,0,0.45);
    }
    .tbl-seats-top { display: flex; justify-content: space-around; gap: 6px; }
    .tbl-seat {
      display: flex; flex-direction: column; align-items: center; gap: 2px;
      background: rgba(0,0,0,0.36); border: 1.5px solid rgba(255,255,255,0.12);
      border-radius: 10px; padding: 4px 8px; font-size: 0.64rem; min-width: 82px; text-align: center;
    }
    .tbl-seat.turn { border-color: #d4af37; box-shadow: 0 0 10px rgba(212,175,55,0.45); }
    .tbl-seat.folded { opacity: 0.4; }
    .tbl-center-cards { display: flex; justify-content: center; flex-wrap: wrap; gap: 5px; min-height: 60px; align-items: center; background: rgba(0,0,0,0.2); border-radius: 10px; padding: 6px; }
    .tbl-pots { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; text-align: center; font-size: 0.66rem; }
    .tbl-pot { background: rgba(0,0,0,0.3); border-radius: 7px; padding: 4px; border: 1px solid rgba(212,175,55,0.25); }
    .tbl-pot strong { display: block; color: var(--gold); }
  `;

  let cssOk = false;
  function ensureCSS() {
    if (!cssOk) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); cssOk = true; }
  }
  const shuffle = (a) => window.BJAvatar ? window.BJAvatar.cryptoShuffle(a) : a.sort(() => Math.random() - 0.5);
  const myAv = (sz = 30) => window.BJAvatar ? window.BJAvatar.getMySVG(sz) : '';
  const botAv = (seed, sz = 30) => window.BJAvatar ? window.BJAvatar.getBotSVG(seed, sz) : '';
  const myName = () => window.BJAvatar ? window.BJAvatar.getName() : 'Tú';

  // ==================== LULO COMPLETO ====================
  const LULO_ORD = { 'As': 10, '3': 9, 'Rey': 8, 'Cab': 7, 'Sota': 6, '7': 5, '6': 4, '5': 3, '4': 2, '2': 1 };
  let lulo = { players: [], triunfo: 'Oros', pot: 200, trickNum: 0, trick: [], leadSuit: null, turn: 0, phase: 'bet', msg: '', winners: [], modal: null };

  function startLulo() {
    const palos = ['Oros', 'Copas', 'Espadas', 'Bastos'], ranks = ['As', '3', 'Rey', 'Cab', 'Sota', '7', '6', '5', '4', '2'];
    const deck = [];
    for (const p of palos) for (const r of ranks) deck.push({ r, p });
    shuffle(deck);
    lulo.triunfo = palos[Math.floor(Math.random() * 4)];
    lulo.players = [
      { name: myName(), hand: deck.slice(0, 3), inGame: null, tricks: 0, av: myAv(30) },
      { name: 'Sofía', hand: deck.slice(3, 6), inGame: null, tricks: 0, av: botAv(1, 30) },
      { name: 'Andrés', hand: deck.slice(6, 9), inGame: null, tricks: 0, av: botAv(2, 30) },
      { name: 'Camila', hand: deck.slice(9, 12), inGame: null, tricks: 0, av: botAv(3, 30) }
    ];
    lulo.trickNum = 1; lulo.trick = []; lulo.leadSuit = null; lulo.turn = 0; lulo.phase = 'bet';
    lulo.winners = []; lulo.modal = null;
    lulo.msg = `Triunfo: <strong>${lulo.triunfo}</strong>. Decide si vas por Cabeza, Barriga y Cola.`;
  }

  function luloBotDecide(p) {
    return p.hand.some((c) => c.p === lulo.triunfo && LULO_ORD[c.r] >= 7) || p.hand.some((c) => c.r === 'As');
  }

  function luloScoreCard(c, lead) {
    return (c.p === lulo.triunfo ? 100 : (c.p === lead ? 50 : 0)) + LULO_ORD[c.r];
  }

  function renderLulo(c, makeLuxCard) {
    ensureCSS();
    if (lulo.players.length === 0) startLulo();
    const me = lulo.players[0];

    c.innerHTML = `
      <div class="tbl-pots">
        <div class="tbl-pot"><span>Pozo Lulo</span><strong>$${lulo.pot}</strong></div>
        <div class="tbl-pot"><span>Triunfo</span><strong>${lulo.triunfo}</strong></div>
        <div class="tbl-pot"><span>Olla Actual</span><strong>${['—','Cabeza','Barriga','Cola'][lulo.trickNum] || 'Fin'}</strong></div>
      </div>

      <div class="tbl-felt">
        <div class="tbl-seats-top">
          ${[1,2,3].map((i) => {
            const p = lulo.players[i];
            const cls = `${lulo.turn === i && lulo.phase === 'play' ? 'turn' : ''} ${p.inGame === false ? 'folded' : ''}`;
            return `<div class="tbl-seat ${cls}">${p.av}<strong>${p.name}</strong><span>${p.inGame === false ? 'Fuera' : `${p.tricks} ollas`}</span></div>`;
          }).join('')}
        </div>
        <div class="tbl-center-cards">
          ${lulo.trick.length ? lulo.trick.map((x) => `<div style="text-align:center;">${makeLuxCard(x.card)}<div class="small muted">${x.name}</div></div>`).join('') : '<span class="muted small">Mesa lista para la baza</span>'}
        </div>
      </div>

      <div class="fb-pill ${lulo.turn === 0 ? 'ok' : ''}" style="margin-top:0;">${lulo.msg}</div>

      <div class="r51-hand-wrap">
        <div class="r51-util">
          <span class="small"><strong>${me.name}</strong> (${me.tricks} ollas)</span>
          <button class="mini-btn" id="lu-new">Nueva Ronda</button>
        </div>
        ${lulo.phase === 'bet' ? `
          <div class="trainer-btns">
            <button class="btn btn-hit" id="lu-go">¡Voy! ($50)</button>
            <button class="btn btn-dark" id="lu-out">Me quedo fuera</button>
          </div>` : ''}
        <div class="mini-hand">
          ${me.hand.map((card, i) => `<div data-li="${i}">${makeLuxCard(card)}</div>`).join('')}
        </div>
      </div>

      ${lulo.modal ? `<div class="modal"><div class="modal-card center"><h3>${lulo.modal.title}</h3><p class="muted">${lulo.modal.sub}</p><button class="btn btn-primary btn-full" id="lu-mnext">Siguiente Ronda</button></div></div>` : ''}
    `;

    document.getElementById('lu-new').onclick = () => { startLulo(); renderLulo(c, makeLuxCard); };
    const mnext = document.getElementById('lu-mnext'); if (mnext) mnext.onclick = () => { startLulo(); renderLulo(c, makeLuxCard); };

    if (lulo.phase === 'bet') {
      const choose = (go) => {
        me.inGame = go;
        for (let i = 1; i < 4; i++) lulo.players[i].inGame = luloBotDecide(lulo.players[i]);
        const active = lulo.players.filter((p) => p.inGame);
        if (active.length <= 1) {
          lulo.modal = { title: 'Ronda sin rivales', sub: active.length === 1 ? `${active[0].name} se llevó el pozo solo.` : 'Todos se quedaron fuera.' };
          renderLulo(c, makeLuxCard); return;
        }
        lulo.phase = 'play';
        lulo.turn = lulo.players.findIndex((p) => p.inGame);
        lulo.msg = 'Inicia la baza por la <strong>Cabeza</strong>.';
        renderLulo(c, makeLuxCard);
        if (lulo.turn !== 0) setTimeout(() => luloBotPlay(c, makeLuxCard), 650);
      };
      document.getElementById('lu-go').onclick = () => choose(true);
      document.getElementById('lu-out').onclick = () => choose(false);
    } else if (lulo.phase === 'play' && lulo.turn === 0 && me.inGame) {
      c.querySelectorAll('[data-li]').forEach((el) => el.onclick = () => {
        const card = me.hand.splice(Number(el.dataset.li), 1)[0];
        luloPushCard(0, card, c, makeLuxCard);
      });
    }
  }

  function luloPushCard(pIdx, card, c, makeLuxCard) {
    if (lulo.trick.length === 0) lulo.leadSuit = card.p;
    lulo.trick.push({ pIdx, name: lulo.players[pIdx].name, card });
    const inCount = lulo.players.filter((p) => p.inGame).length;
    if (lulo.trick.length >= inCount) {
      let best = lulo.trick[0];
      lulo.trick.forEach((x) => { if (luloScoreCard(x.card, lulo.leadSuit) > luloScoreCard(best.card, lulo.leadSuit)) best = x; });
      lulo.players[best.pIdx].tricks++;
      lulo.winners.push(`${['Cabeza','Barriga','Cola'][lulo.trickNum - 1]}: ${best.name}`);
      if (lulo.trickNum >= 3) {
        const inLulo = lulo.players.filter((p) => p.inGame && p.tricks === 0).map((p) => p.name);
        lulo.phase = 'over';
        lulo.modal = {
          title: inLulo.length ? `¡LULO para ${inLulo.join(', ')}!` : 'Ronda Completada',
          sub: `${lulo.winners.join(' • ')}.${inLulo.length ? ` Quien cayó en Lulo paga $${lulo.pot}.` : ''}`
        };
        if (meWonAny()) { if (window.BJGamify) BJGamify.recordDrillOrHilo(); }
        renderLulo(c, makeLuxCard); return;
      }
      lulo.trickNum++; lulo.trick = []; lulo.leadSuit = null; lulo.turn = best.pIdx;
      lulo.msg = `${best.name} ganó la olla. Sale ahora.`;
      renderLulo(c, makeLuxCard);
      if (lulo.turn !== 0) setTimeout(() => luloBotPlay(c, makeLuxCard), 750);
    } else {
      let nxt = (pIdx + 1) % 4;
      while (!lulo.players[nxt].inGame) nxt = (nxt + 1) % 4;
      lulo.turn = nxt;
      renderLulo(c, makeLuxCard);
      if (lulo.turn !== 0) setTimeout(() => luloBotPlay(c, makeLuxCard), 650);
    }
  }
  const meWonAny = () => lulo.players[0] && lulo.players[0].tricks > 0;
  function luloBotPlay(c, makeLuxCard) {
    if (lulo.phase !== 'play' || lulo.turn === 0) return;
    const p = lulo.players[lulo.turn];
    p.hand.sort((a, b) => luloScoreCard(b, lulo.leadSuit) - luloScoreCard(a, lulo.leadSuit));
    luloPushCard(lulo.turn, p.hand.shift(), c, makeLuxCard);
  }

  // ==================== POKER TEXAS HOLD'EM COMPLETO ====================
  const PK_VAL = { '2':2,'3':3,'4':4,'5':5,'6':6,'7':7,'8':8,'9':9,'10':10,'J':11,'Q':12,'K':13,'A':14 };
  let pk = { players: [], board: [], deck: [], pot: 0, street: 0, turn: 0, bet: 20, modal: null, msg: '' };

  function startPoker() {
    const suits = ['♠','♥','♦','♣'], ranks = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'], deck = [];
    for (const s of suits) for (const r of ranks) deck.push({ r, s, red: s === '♥' || s === '♦' });
    shuffle(deck);
    pk.deck = deck; pk.board = []; pk.pot = 60; pk.street = 0; pk.turn = 0; pk.bet = 20; pk.modal = null;
    pk.players = [
      { name: myName(), hand: [deck.pop(), deck.pop()], stack: 980, fold: false, av: myAv(30) },
      { name: 'Mateo', hand: [deck.pop(), deck.pop()], stack: 980, fold: false, av: botAv(5, 30) },
      { name: 'Valeria', hand: [deck.pop(), deck.pop()], stack: 980, fold: false, av: botAv(6, 30) }
    ];
    pk.msg = 'Pre-Flop: Decide si pasas/pagas, subes o te retiras.';
  }

  function evalPoker7(cards) {
    const cnt = {}, scnt = {};
    cards.forEach((c) => { const v = PK_VAL[c.r]; cnt[v] = (cnt[v] || 0) + 1; (scnt[c.s] = scnt[c.s] || []).push(v); });
    const vals = Object.keys(cnt).map(Number).sort((a, b) => b - a);
    const groups = Object.entries(cnt).map(([v, n]) => ({ v: Number(v), n })).sort((a, b) => b.n - a.n || b.v - a.v);
    const flushSuit = Object.keys(scnt).find((s) => scnt[s].length >= 5);
    const uniq = [...new Set(vals)].sort((a, b) => b - a);
    if (uniq.includes(14)) uniq.push(1);
    let straightHigh = 0;
    for (let i = 0; i <= uniq.length - 5; i++) {
      if (uniq[i] - uniq[i + 4] === 4) { straightHigh = uniq[i]; break; }
    }
    if (groups[0].n === 4) return { rank: 7, name: 'Póker', tie: groups[0].v };
    if (groups[0].n === 3 && groups[1]?.n >= 2) return { rank: 6, name: 'Full House', tie: groups[0].v };
    if (flushSuit) return { rank: 5, name: 'Color', tie: Math.max(...scnt[flushSuit]) };
    if (straightHigh) return { rank: 4, name: 'Escalera', tie: straightHigh };
    if (groups[0].n === 3) return { rank: 3, name: 'Trío', tie: groups[0].v };
    if (groups[0].n === 2 && groups[1]?.n === 2) return { rank: 2, name: 'Doble Par', tie: groups[0].v * 20 + groups[1].v };
    if (groups[0].n === 2) return { rank: 1, name: 'Par', tie: groups[0].v };
    return { rank: 0, name: 'Carta Alta', tie: vals[0] };
  }

  function renderPoker(c, makeLuxCard) {
    ensureCSS();
    if (pk.players.length === 0) startPoker();
    const me = pk.players[0];
    const streetNames = ['Pre-Flop', 'Flop', 'Turn', 'River', 'Showdown'];

    c.innerHTML = `
      <div class="tbl-pots">
        <div class="tbl-pot"><span>Pozo Total</span><strong>$${pk.pot}</strong></div>
        <div class="tbl-pot"><span>Ronda</span><strong>${streetNames[pk.street]}</strong></div>
        <div class="tbl-pot"><span>Tus Fichas</span><strong>$${me.stack}</strong></div>
      </div>
      <div class="tbl-felt">
        <div class="tbl-seats-top">
          ${[1,2].map((i) => {
            const p = pk.players[i];
            return `<div class="tbl-seat ${p.fold ? 'folded' : ''}">${p.av}<strong>${p.name}</strong><span>$${p.stack}${p.fold ? ' (Retirado)' : ''}</span></div>`;
          }).join('')}
        </div>
        <div class="tbl-center-cards">
          ${pk.board.length ? pk.board.map((cd) => makeLuxCard(cd)).join('') : '<span class="muted small">Cartas comunitarias (Flop / Turn / River)</span>'}
        </div>
      </div>
      <div class="fb-pill ok" style="margin-top:0;">${pk.msg}</div>
      <div class="r51-hand-wrap">
        <div class="r51-util"><span class="small"><strong>Tu mano</strong> (${pk.board.length ? evalPoker7([...me.hand, ...pk.board]).name : 'Privada'})</span><button class="mini-btn" id="pk-new">Nueva Mano</button></div>
        <div class="mini-hand">${me.hand.map((cd) => makeLuxCard(cd)).join('')}</div>
        <div class="trainer-btns-3">
          <button class="btn btn-double" id="pk-call" ${pk.modal ? 'disabled' : ''}>Pagar $${pk.bet}</button>
          <button class="btn btn-hit" id="pk-raise" ${pk.modal ? 'disabled' : ''}>Subir +$40</button>
          <button class="btn btn-stand" id="pk-fold" ${pk.modal ? 'disabled' : ''}>Retirar</button>
        </div>
      </div>
      ${pk.modal ? `<div class="modal"><div class="modal-card center"><h3>${pk.modal.title}</h3><p class="muted">${pk.modal.sub}</p><button class="btn btn-primary btn-full" id="pk-mnext">Siguiente Mano</button></div></div>` : ''}
    `;

    document.getElementById('pk-new').onclick = () => { startPoker(); renderPoker(c, makeLuxCard); };
    const mn = document.getElementById('pk-mnext'); if (mn) mn.onclick = () => { startPoker(); renderPoker(c, makeLuxCard); };

    const advanceStreet = (added) => {
      me.stack = Math.max(0, me.stack - added); pk.pot += added;
      for (let i = 1; i < 3; i++) {
        const b = pk.players[i]; if (b.fold) continue;
        const ev = evalPoker7([...b.hand, ...pk.board]);
        if (added > 30 && ev.rank === 0 && Math.random() < 0.45) { b.fold = true; }
        else { b.stack = Math.max(0, b.stack - added); pk.pot += added; }
      }
      const alive = pk.players.filter((p) => !p.fold);
      if (alive.length === 1) {
        pk.modal = { title: `Ganó ${alive[0].name}`, sub: `Todos se retiraron. Se lleva el pozo de $${pk.pot}.` };
        renderPoker(c, makeLuxCard); return;
      }
      pk.street++;
      if (pk.street === 1) pk.board.push(pk.deck.pop(), pk.deck.pop(), pk.deck.pop());
      else if (pk.street === 2 || pk.street === 3) pk.board.push(pk.deck.pop());
      else {
        let bestP = alive[0], bestE = evalPoker7([...alive[0].hand, ...pk.board]);
        alive.forEach((p) => {
          const e = evalPoker7([...p.hand, ...pk.board]);
          if (e.rank > bestE.rank || (e.rank === bestE.rank && e.tie > bestE.tie)) { bestE = e; bestP = p; }
        });
        const detail = alive.map((p) => `${p.name}: ${p.hand.map((x) => x.r + x.s).join(' ')} (${evalPoker7([...p.hand, ...pk.board]).name})`).join(' | ');
        pk.modal = { title: `Ganó ${bestP.name} (${bestE.name})`, sub: `Pozo: $${pk.pot}. ${detail}` };
        if (bestP === me && window.BJGamify) BJGamify.recordDrillOrHilo();
      }
      renderPoker(c, makeLuxCard);
    };

    document.getElementById('pk-call').onclick = () => advanceStreet(pk.bet);
    document.getElementById('pk-raise').onclick = () => advanceStreet(pk.bet + 40);
    document.getElementById('pk-fold').onclick = () => {
      pk.modal = { title: 'Te retiraste', sub: 'Guardaste tus fichas para una mejor mano.' };
      renderPoker(c, makeLuxCard);
    };
  }

  // ==================== TUTE COMPLETO ====================
  const TUTE_PTS = { 'As': 11, '3': 10, 'Rey': 4, 'Cab': 3, 'Sota': 2, '7': 0, '6': 0, '5': 0, '4': 0, '2': 0 };
  const TUTE_STR = { 'As': 10, '3': 9, 'Rey': 8, 'Cab': 7, 'Sota': 6, '7': 5, '6': 4, '5': 3, '4': 2, '2': 1 };
  let tute = { deck: [], me: [], bot: [], pMe: 0, pBot: 0, triunfo: 'Oros', mesa: [], turn: 0, modal: null, msg: '' };

  function startTute() {
    const palos = ['Oros','Copas','Espadas','Bastos'], ranks = ['As','3','Rey','Cab','Sota','7','6','5','4','2'], deck = [];
    for (const p of palos) for (const r of ranks) deck.push({ r, p });
    shuffle(deck);
    tute = { deck: deck.slice(12), me: deck.slice(0, 6), bot: deck.slice(6, 12), pMe: 0, pBot: 0, triunfo: deck[39].p, mesa: [], turn: 0, modal: null, msg: `Triunfo: ${deck[39].p}. Tu turno.` };
  }

  function renderTute(c, makeLuxCard) {
    ensureCSS();
    if (tute.me.length === 0 && tute.bot.length === 0 && !tute.modal) startTute();
    c.innerHTML = `
      <div class="tbl-pots">
        <div class="tbl-pot"><span>Tus Puntos</span><strong>${tute.pMe}</strong></div>
        <div class="tbl-pot"><span>Triunfo</span><strong>${tute.triunfo}</strong></div>
        <div class="tbl-pot"><span>Rival</span><strong>${tute.pBot}</strong></div>
      </div>
      <div class="tbl-felt">
        <div class="tbl-seats-top"><div class="tbl-seat ${tute.turn === 1 ? 'turn' : ''}">${botAv(7, 30)}<strong>Rival Tute</strong><span>${tute.bot.length} cartas</span></div></div>
        <div class="tbl-center-cards">${tute.mesa.map((x) => makeLuxCard(x.card)).join('') || '<span class="muted small">Tira una carta</span>'}</div>
      </div>
      <div class="fb-pill ok" style="margin-top:0;">${tute.msg}</div>
      <div class="r51-hand-wrap">
        <div class="r51-util"><span class="small"><strong>${myName()}</strong> (Mazo: ${tute.deck.length})</span><button class="mini-btn" id="tu-new">Nueva</button></div>
        <div class="mini-hand">${tute.me.map((cd, i) => `<div data-ti="${i}">${makeLuxCard(cd)}</div>`).join('')}</div>
      </div>
      ${tute.modal ? `<div class="modal"><div class="modal-card center"><h3>${tute.modal.title}</h3><p class="muted">${tute.modal.sub}</p><button class="btn btn-primary btn-full" id="tu-mn">Siguiente</button></div></div>` : ''}
    `;
    document.getElementById('tu-new').onclick = () => { startTute(); renderTute(c, makeLuxCard); };
    const mn = document.getElementById('tu-mn'); if (mn) mn.onclick = () => { startTute(); renderTute(c, makeLuxCard); };

    if (tute.turn === 0 && !tute.modal) {
      c.querySelectorAll('[data-ti]').forEach((el) => el.onclick = () => {
        const myCard = tute.me.splice(Number(el.dataset.ti), 1)[0];
        const botCard = tute.bot.shift();
        tute.mesa = [{ who: 0, card: myCard }, { who: 1, card: botCard }];
        const pts = TUTE_PTS[myCard.r] + TUTE_PTS[botCard.r];
        const sc = (cd) => (cd.p === tute.triunfo ? 50 : (cd.p === myCard.p ? 20 : 0)) + TUTE_STR[cd.r];
        const iWon = sc(myCard) >= sc(botCard);
        if (iWon) { tute.pMe += pts; tute.msg = `Ganaste la baza (+${pts} pts) con ${myCard.r} ${myCard.p}.`; }
        else { tute.pBot += pts; tute.msg = `El rival ganó con ${botCard.r} ${botCard.p} (+${pts} pts).`; }
        if (tute.deck.length >= 2) { tute.me.push(tute.deck.pop()); tute.bot.push(tute.deck.pop()); }
        if (tute.me.length === 0) {
          if (iWon) tute.pMe += 10; else tute.pBot += 10;
          tute.modal = { title: tute.pMe >= tute.pBot ? '¡Ganaste el Tute!' : 'Ganó el Rival', sub: `Marcador final: Tú ${tute.pMe} vs Rival ${tute.pBot} (incluye 10 de últimas).` };
        }
        renderTute(c, makeLuxCard);
      });
    }
  }

  return { renderLulo, renderPoker, renderTute };
})();
