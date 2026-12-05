window.BJDomino = (() => {
  const CSS = `
    .dom-modes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; background: #050b08; padding: 3px; border-radius: 9px; }
    .dom-mbtn { background: transparent; color: var(--muted); border: none; border-radius: 6px; padding: 5px 2px; font-size: 0.68rem; font-weight: 800; cursor: pointer; }
    .dom-mbtn.active { background: var(--gold); color: #09130d; }
    .dom-table {
      background: radial-gradient(circle, var(--felt-mid), var(--felt-dark));
      border: 2px solid var(--felt-border); border-radius: 16px; padding: 8px;
      display: flex; flex-direction: column; gap: 6px; box-shadow: inset 0 0 26px rgba(0,0,0,0.45);
    }
    .dom-seat-top { display: flex; justify-content: center; }
    .dom-seat-mid { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
    .dom-seat {
      display: flex; flex-direction: column; align-items: center; gap: 2px;
      background: rgba(0,0,0,0.38); border: 1.5px solid rgba(255,255,255,0.12);
      border-radius: 10px; padding: 4px 8px; font-size: 0.64rem; min-width: 78px;
    }
    .dom-seat.turn { border-color: #d4af37; box-shadow: 0 0 10px rgba(212,175,55,0.4); }
    .dom-chain {
      display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; align-items: center;
      min-height: 76px; max-height: 128px; overflow-y: auto;
      background: rgba(0,0,0,0.18); border-radius: 10px; padding: 6px;
    }
    .dom-ends { display: flex; justify-content: space-between; font-size: 0.72rem; color: var(--gold); font-weight: 800; padding: 0 4px; }
    .dom-tile {
      display: inline-flex; flex-direction: column; align-items: center; justify-content: space-between;
      width: 34px; height: 62px; background: linear-gradient(160deg, #fff, #e2e8f0);
      border: 1.5px solid #94a3b8; border-radius: 6px; padding: 2px;
      box-shadow: 0 2px 5px rgba(0,0,0,0.45); cursor: pointer; flex-shrink: 0;
    }
    .dom-tile.horiz { flex-direction: row; width: 50px; height: 27px; }
    .dom-tile.sel { border: 2px solid #d4af37; transform: translateY(-6px); box-shadow: 0 5px 10px rgba(212,175,55,0.45); }
    .dom-tile.dim { opacity: 0.42; }
    .dom-half { width: 100%; height: 48%; display: grid; place-items: center; }
    .dom-tile.horiz .dom-half { width: 48%; height: 100%; }
    .dom-div { width: 85%; height: 1.5px; background: #64748b; }
    .dom-tile.horiz .dom-div { width: 1.5px; height: 85%; }
    .dom-hand { display: flex; flex-wrap: wrap; gap: 5px; justify-content: center; padding: 8px 0 3px; }
  `;

  const PIPS = {
    0: [], 1: [[12,12]], 2: [[6,6],[18,18]], 3: [[6,6],[12,12],[18,18]],
    4: [[6,6],[18,6],[6,18],[18,18]], 5: [[6,6],[18,6],[12,12],[6,18],[18,18]],
    6: [[6,5],[18,5],[6,12],[18,12],[6,19],[18,19]]
  };
  const COL = { 0:'#0f172a', 1:'#dc2626', 2:'#2563eb', 3:'#16a34a', 4:'#9333ea', 5:'#d97706', 6:'#0f172a' };

  function pipSVG(n) {
    const c = COL[n] || '#111';
    return `<svg viewBox="0 0 24 24" style="width:100%;height:100%;">${PIPS[n].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2.7" fill="${c}"/>`).join('')}</svg>`;
  }

  function tileHTML(a, b, o = {}) {
    return `<div class="dom-tile ${o.horiz ? 'horiz' : ''} ${o.sel ? 'sel' : ''} ${o.dim ? 'dim' : ''}" ${o.id !== undefined ? `data-tid="${o.id}"` : ''}><div class="dom-half">${pipSVG(a)}</div><div class="dom-div"></div><div class="dom-half">${pipSVG(b)}</div></div>`;
  }

  let st = {
    mode: '1v1', // '1v1' | '4ind' | '2v2'
    players: [], pool: [], board: [], leftEnd: null, rightEnd: null,
    turn: 0, passes: 0, passedOn: {}, selIdx: null, over: false,
    winnerBanner: null, msg: 'Elige tu modo y juega.'
  };

  let containerRef = null, cssOk = false;

  function shuffle(arr) {
    return window.BJAvatar ? window.BJAvatar.cryptoShuffle(arr) : arr.sort(() => Math.random() - 0.5);
  }

  function startRound(resetScores = false) {
    const tiles = [];
    for (let i = 0; i <= 6; i++) for (let j = i; j <= 6; j++) tiles.push({ a: i, b: j });
    shuffle(tiles);

    const prevScores = resetScores ? [] : st.players.map((p) => p.score || 0);
    const myName = window.BJAvatar ? window.BJAvatar.getName() : 'Tú';

    if (st.mode === '1v1') {
      st.players = [
        { name: myName, hand: tiles.slice(0, 7), score: prevScores[0] || 0, seat: 'bot' },
        { name: 'Rival', hand: tiles.slice(7, 14), score: prevScores[1] || 0, seat: 'top', botSeed: 2 }
      ];
      st.pool = tiles.slice(14);
    } else if (st.mode === '4ind') {
      st.players = [
        { name: myName, hand: tiles.slice(0, 7), score: prevScores[0] || 0 },
        { name: 'Carlos', hand: tiles.slice(7, 14), score: prevScores[1] || 0, botSeed: 1 },
        { name: 'Laura', hand: tiles.slice(14, 21), score: prevScores[2] || 0, botSeed: 3 },
        { name: 'Mateo', hand: tiles.slice(21, 28), score: prevScores[3] || 0, botSeed: 4 }
      ];
      st.pool = [];
    } else {
      st.players = [
        { name: myName, hand: tiles.slice(0, 7), score: prevScores[0] || 0 },
        { name: 'Rival Der', hand: tiles.slice(7, 14), score: prevScores[1] || 0, botSeed: 1 },
        { name: 'Tu Pareja', hand: tiles.slice(14, 21), score: prevScores[2] || 0, botSeed: 3 },
        { name: 'Rival Izq', hand: tiles.slice(21, 28), score: prevScores[3] || 0, botSeed: 4 }
      ];
      st.pool = [];
    }

    st.board = []; st.leftEnd = null; st.rightEnd = null;
    st.passes = 0; st.passedOn = {}; st.selIdx = null; st.over = false; st.winnerBanner = null;

    // Quien tenga la mula más alta sale
    let bestP = 0, bestIdx = 0, bestVal = -1;
    st.players.forEach((p, pi) => p.hand.forEach((t, ti) => {
      const v = (t.a === t.b ? 100 : 0) + t.a + t.b;
      if (v > bestVal) { bestVal = v; bestP = pi; bestIdx = ti; }
    }));

    const [first] = st.players[bestP].hand.splice(bestIdx, 1);
    st.board.push({ a: first.a, b: first.b });
    st.leftEnd = first.a; st.rightEnd = first.b;
    st.turn = (bestP + 1) % st.players.length;
    st.msg = `${st.players[bestP].name} salió con [${first.a}|${first.b}].`;
    draw();
    if (st.turn !== 0) setTimeout(botStep, 650);
  }

  const canPlay = (t) => st.leftEnd === null
    ? { left: true, right: true }
    : { left: t.a === st.leftEnd || t.b === st.leftEnd, right: t.a === st.rightEnd || t.b === st.rightEnd };

  const sumPips = (h) => h.reduce((s, t) => s + t.a + t.b, 0);

  function placeTile(pIdx, hIdx, side) {
    const t = st.players[pIdx].hand.splice(hIdx, 1)[0];
    if (side === 'left') {
      const o = t.b === st.leftEnd ? { a: t.a, b: t.b } : { a: t.b, b: t.a };
      st.board.unshift(o); st.leftEnd = o.a;
    } else {
      const o = t.a === st.rightEnd ? { a: t.a, b: t.b } : { a: t.b, b: t.a };
      st.board.push(o); st.rightEnd = o.b;
    }
    st.passes = 0; st.selIdx = null;

    if (st.players[pIdx].hand.length === 0) {
      finishRound(pIdx, '¡DOMINÓ!');
      return;
    }
    st.turn = (pIdx + 1) % st.players.length;
    st.msg = `${st.players[pIdx].name} puso [${t.a}|${t.b}].`;
    draw();
    if (!st.over && st.turn !== 0) setTimeout(botStep, 650);
  }

  function passOrDraw(pIdx) {
    if (st.mode === '1v1' && st.pool.length > 0) {
      st.players[pIdx].hand.push(st.pool.pop());
      st.msg = `${st.players[pIdx].name} robó del pozo (${st.pool.length} rest.).`;
      draw();
      if (pIdx !== 0) setTimeout(botStep, 650);
      return;
    }
    st.passes++;
    if (pIdx > 0 && st.leftEnd !== null) st.passedOn[pIdx] = [st.leftEnd, st.rightEnd];
    if (st.passes >= st.players.length) {
      finishBlocked();
      return;
    }
    st.turn = (pIdx + 1) % st.players.length;
    st.msg = `${st.players[pIdx].name} PASÓ.`;
    draw();
    if (!st.over && st.turn !== 0) setTimeout(botStep, 650);
  }

  function finishRound(wIdx, tag) {
    st.over = true;
    let pts = 0;
    if (st.mode === '2v2') {
      const us = wIdx === 0 || wIdx === 2;
      pts = st.players.reduce((s, p) => s + sumPips(p.hand), 0);
      if (us) { st.players[0].score += pts; st.players[2].score += pts; }
      else { st.players[1].score += pts; st.players[3].score += pts; }
      st.winnerBanner = { title: `${tag} Ganó ${us ? 'Tu Pareja' : 'Rivales'}`, sub: `+${pts} puntos. Marcador: ${st.players[0].score} vs ${st.players[1].score}` };
    } else {
      pts = st.players.reduce((s, p, i) => i === wIdx ? s : s + sumPips(p.hand), 0);
      st.players[wIdx].score += pts;
      st.winnerBanner = { title: `${tag} Ganó ${st.players[wIdx].name}`, sub: `Suma +${pts} pts (Total: ${st.players[wIdx].score}/100)` };
    }
    if ((wIdx === 0 || (st.mode === '2v2' && wIdx === 2)) && window.BJGamify) BJGamify.recordDrillOrHilo();
    draw();
  }

  function finishBlocked() {
    st.over = true;
    const totals = st.players.map((p) => sumPips(p.hand));
    if (st.mode === '2v2') {
      const us = totals[0] + totals[2], them = totals[1] + totals[3], all = us + them;
      if (us <= them) { st.players[0].score += all; st.players[2].score += all; }
      else { st.players[1].score += all; st.players[3].score += all; }
      st.winnerBanner = { title: `¡TRANCA! Ganó ${us <= them ? 'Tu Pareja' : 'Rivales'}`, sub: `Puntos en mano: Nosotros ${us} vs Rivales ${them} (+${all} pts)` };
    } else {
      let best = 0;
      for (let i = 1; i < totals.length; i++) if (totals[i] < totals[best]) best = i;
      const pts = totals.reduce((a, b) => a + b, 0) - totals[best];
      st.players[best].score += pts;
      st.winnerBanner = { title: `¡TRANCA! Ganó ${st.players[best].name}`, sub: `Menor puntaje en mano (${totals[best]} pts). Suma +${pts} pts.` };
    }
    draw();
  }

  function botStep() {
    if (st.over || st.turn === 0) return;
    const p = st.players[st.turn], moves = [];
    p.hand.forEach((t, idx) => {
      const cp = canPlay(t);
      if (cp.left) moves.push({ idx, side: 'left', sc: t.a + t.b + (t.a === t.b ? 8 : 0) });
      if (cp.right) moves.push({ idx, side: 'right', sc: t.a + t.b + (t.a === t.b ? 8 : 0) });
    });
    if (moves.length === 0) { passOrDraw(st.turn); return; }
    moves.sort((a, b) => b.sc - a.sc);
    placeTile(st.turn, moves[0].idx, moves[0].side);
  }

  function seatHTML(pIdx) {
    const p = st.players[pIdx]; if (!p) return '';
    const av = window.BJAvatar ? window.BJAvatar.getBotSVG(p.botSeed || pIdx, 30) : '';
    return `<div class="dom-seat ${st.turn === pIdx ? 'turn' : ''}">${av}<strong>${p.name}</strong><span>${p.hand.length} fichas • ${p.score}p</span></div>`;
  }

  function maestroOrTutorial() {
    if (window.BJAvatar && window.BJAvatar.isMentorUnlocked()) {
      const me = st.players[0].hand;
      const play = me.map((t, i) => ({ t, i, cp: canPlay(t) })).filter((x) => x.cp.left || x.cp.right);
      if (play.length === 0) {
        window.BJAvatar.say(st.mode === '1v1' && st.pool.length ? 'No tienes ficha compatible: roba del pozo.' : 'No tienes jugada: toca Pasar.');
      } else {
        play.sort((a, b) => (b.t.a + b.t.b + (b.t.a === b.t.b ? 10 : 0)) - (a.t.a + a.t.b + (a.t.a === a.t.b ? 10 : 0)));
        window.BJAvatar.say(`Alejo, pon <strong>[${play[0].t.a}|${play[0].t.b}]</strong> para soltar puntos altos y cuidar tu mano.`);
      }
    } else {
      alert('Tutorial Dominó:\n1. Empareja tu ficha con una de las dos puntas de la mesa.\n2. Gana quien se quede sin fichas primero (o quien tenga menos puntos si se tranca la mesa).');
    }
  }

  function draw() {
    if (!containerRef) return;
    const me = st.players[0];
    const hasMove = me.hand.some((t) => { const c = canPlay(t); return c.left || c.right; });
    const selT = st.selIdx !== null ? me.hand[st.selIdx] : null;
    const selCan = selT ? canPlay(selT) : { left: false, right: false };

    containerRef.innerHTML = `
      <div class="dom-modes">
        <button class="dom-mbtn ${st.mode === '1v1' ? 'active' : ''}" data-dm="1v1">1 vs 1</button>
        <button class="dom-mbtn ${st.mode === '4ind' ? 'active' : ''}" data-dm="4ind">4 Todos</button>
        <button class="dom-mbtn ${st.mode === '2v2' ? 'active' : ''}" data-dm="2v2">Parejas 2v2</button>
      </div>

      <div class="dom-table">
        <div class="dom-seat-top">${seatHTML(st.mode === '1v1' ? 1 : 2)}</div>
        ${st.mode !== '1v1' ? `<div class="dom-seat-mid">${seatHTML(3)}${seatHTML(1)}</div>` : ''}
        <div class="dom-ends"><span>Izq: ${st.leftEnd ?? '-'}</span><span>${st.mode === '1v1' ? `Pozo: ${st.pool.length}` : 'Mesa'}</span><span>Der: ${st.rightEnd ?? '-'}</span></div>
        <div class="dom-chain">${st.board.map((t) => tileHTML(t.a, t.b, { horiz: t.a !== t.b })).join('')}</div>
      </div>

      <div class="fb-pill ${st.turn === 0 ? 'ok' : ''}" style="margin-top:0;">${st.msg}</div>

      <div class="r51-hand-wrap">
        <div class="r51-util">
          <span class="small"><strong>${me.name}</strong> (${me.score} pts)</span>
          <div style="display:flex;gap:5px;">
            <button class="mini-btn gold-outline" id="dom-help">${window.BJAvatar && window.BJAvatar.isMentorUnlocked() ? 'Maestro' : 'Tutorial'}</button>
            <button class="mini-btn" id="dom-new">${st.over ? 'Siguiente Ronda' : 'Reiniciar'}</button>
          </div>
        </div>
        <div class="r51-actions" style="margin-bottom:4px;">
          ${selT && selCan.left && selCan.right ? `
            <button class="btn btn-hit" id="dom-put-l">Izquierda (${st.leftEnd})</button>
            <button class="btn btn-double" id="dom-put-r">Derecha (${st.rightEnd})</button>
          ` : `
            <button class="btn btn-primary" id="dom-play" ${(!selT || st.turn !== 0 || st.over) ? 'disabled' : ''}>Poner Ficha</button>
            <button class="btn btn-stand" id="dom-pass" ${(st.turn !== 0 || st.over || hasMove) ? 'disabled' : ''}>${st.mode === '1v1' && st.pool.length ? `Robar (${st.pool.length})` : 'Pasar'}</button>
          `}
        </div>
        <div class="dom-hand">
          ${me.hand.map((t, i) => {
            const cp = canPlay(t);
            return tileHTML(t.a, t.b, { sel: st.selIdx === i, dim: st.turn === 0 && !cp.left && !cp.right, id: i });
          }).join('')}
        </div>
      </div>

      ${st.winnerBanner ? `
        <div class="modal">
          <div class="modal-card center">
            <h3 style="font-size:1.25rem;">${st.winnerBanner.title}</h3>
            <p class="muted">${st.winnerBanner.sub}</p>
            <button class="btn btn-primary btn-full" id="dom-win-next">Jugar Siguiente Ronda</button>
          </div>
        </div>` : ''}
    `;

    containerRef.querySelectorAll('.dom-mbtn').forEach((b) => b.onclick = () => { st.mode = b.dataset.dm; startRound(true); });
    containerRef.querySelectorAll('.dom-hand .dom-tile').forEach((el) => el.onclick = () => {
      if (st.turn !== 0 || st.over) return;
      const i = Number(el.dataset.tid), cp = canPlay(me.hand[i]);
      if (!cp.left && !cp.right) return;
      st.selIdx = st.selIdx === i ? null : i; draw();
    });

    const pBtn = document.getElementById('dom-play');
    if (pBtn) pBtn.onclick = () => { if (st.selIdx === null) return; const cp = canPlay(me.hand[st.selIdx]); placeTile(0, st.selIdx, cp.left ? 'left' : 'right'); };
    const pl = document.getElementById('dom-put-l'); if (pl) pl.onclick = () => placeTile(0, st.selIdx, 'left');
    const pr = document.getElementById('dom-put-r'); if (pr) pr.onclick = () => placeTile(0, st.selIdx, 'right');
    const ps = document.getElementById('dom-pass'); if (ps) ps.onclick = () => passOrDraw(0);
    document.getElementById('dom-help').onclick = maestroOrTutorial;
    document.getElementById('dom-new').onclick = () => startRound(false);
    const wn = document.getElementById('dom-win-next'); if (wn) wn.onclick = () => startRound(false);
  }

  function render(container) {
    containerRef = container;
    if (!cssOk) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); cssOk = true; }
    if (st.players.length === 0) startRound(true);
    else draw();
  }

  return { render };
})();
