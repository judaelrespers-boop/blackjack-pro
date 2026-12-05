window.BJDomino = (() => {
  const CSS = `
    .dom-top { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
    .dom-stat { background: var(--bg-elev); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 5px; text-align: center; font-size: 0.68rem; }
    .dom-stat strong { display: block; color: var(--gold); font-size: 0.82rem; }
    .dom-rivals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
    .dom-p { background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 5px; font-size: 0.66rem; text-align: center; }
    .dom-p.turn { border-color: var(--gold); background: rgba(212,175,55,0.12); }
    .dom-board-wrap {
      background: radial-gradient(circle, var(--felt-mid), var(--felt-dark));
      border: 1.5px solid var(--felt-border); border-radius: 12px; padding: 8px;
      display: flex; flex-direction: column; gap: 6px;
    }
    .dom-ends { display: flex; justify-content: space-between; font-size: 0.72rem; color: var(--gold); font-weight: 800; }
    .dom-chain { display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; align-items: center; min-height: 62px; max-height: 130px; overflow-y: auto; }
    .dom-tile {
      display: inline-flex; flex-direction: column; align-items: center; justify-content: space-between;
      width: 34px; height: 64px; background: linear-gradient(160deg, #fff, #e2e8f0);
      border: 1.5px solid #94a3b8; border-radius: 6px; padding: 2px;
      box-shadow: 0 2px 5px rgba(0,0,0,0.45); cursor: pointer; flex-shrink: 0;
    }
    .dom-tile.horiz { flex-direction: row; width: 52px; height: 28px; }
    .dom-tile.sel { border: 2px solid #d4af37; transform: translateY(-6px); box-shadow: 0 5px 10px rgba(212,175,55,0.45); }
    .dom-tile.dim { opacity: 0.45; }
    .dom-half { width: 100%; height: 48%; display: grid; place-items: center; }
    .dom-tile.horiz .dom-half { width: 48%; height: 100%; }
    .dom-div { width: 85%; height: 1.5px; background: #64748b; }
    .dom-tile.horiz .dom-div { width: 1.5px; height: 85%; }
    .dom-hand { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; padding: 8px 0 4px; }
  `;

  const PIPS = {
    0: [],
    1: [[12, 12]],
    2: [[6, 6], [18, 18]],
    3: [[6, 6], [12, 12], [18, 18]],
    4: [[6, 6], [18, 6], [6, 18], [18, 18]],
    5: [[6, 6], [18, 6], [12, 12], [6, 18], [18, 18]],
    6: [[6, 5], [18, 5], [6, 12], [18, 12], [6, 19], [18, 19]]
  };

  const PIP_COLORS = { 0: '#0f172a', 1: '#dc2626', 2: '#2563eb', 3: '#16a34a', 4: '#9333ea', 5: '#d97706', 6: '#0f172a' };

  function pipSVG(n) {
    const col = PIP_COLORS[n] || '#111';
    const dots = PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.7" fill="${col}"/>`).join('');
    return `<svg viewBox="0 0 24 24" style="width:100%;height:100%;">${dots}</svg>`;
  }

  function tileHTML(a, b, opts = {}) {
    const { horiz = false, sel = false, dim = false, id = '' } = opts;
    return `
      <div class="dom-tile ${horiz ? 'horiz' : ''} ${sel ? 'sel' : ''} ${dim ? 'dim' : ''}" ${id !== '' ? `data-tid="${id}"` : ''}>
        <div class="dom-half">${pipSVG(a)}</div>
        <div class="dom-div"></div>
        <div class="dom-half">${pipSVG(b)}</div>
      </div>`;
  }

  let st = {
    scoreUs: 0,
    scoreThem: 0,
    players: [], // 0: Tú, 1: Bot Der, 2: Tu Pareja, 3: Bot Izq
    board: [], // { a, b } donde a es lado izq y b lado der
    leftEnd: null,
    rightEnd: null,
    turn: 0,
    passes: 0,
    passedOn: { 1: [], 2: [], 3: [] },
    selIdx: null,
    over: false,
    msg: 'Toca Nueva Ronda para empezar.'
  };

  let containerRef = null;
  let cssInjected = false;

  function startRound(resetMatch = false) {
    if (resetMatch) { st.scoreUs = 0; st.scoreThem = 0; }
    const tiles = [];
    for (let i = 0; i <= 6; i++) for (let j = i; j <= 6; j++) tiles.push({ a: i, b: j });
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }

    st.players = [
      { name: 'Tú', hand: tiles.slice(0, 7) },
      { name: 'Rival Der.', hand: tiles.slice(7, 14) },
      { name: 'Tu Pareja', hand: tiles.slice(14, 21) },
      { name: 'Rival Izq.', hand: tiles.slice(21, 28) }
    ];
    st.board = [];
    st.leftEnd = null;
    st.rightEnd = null;
    st.passes = 0;
    st.passedOn = { 1: [], 2: [], 3: [] };
    st.selIdx = null;
    st.over = false;

    // Sale quien tenga el [6|6]
    let starter = 0;
    for (let p = 0; p < 4; p++) {
      const idx = st.players[p].hand.findIndex((t) => t.a === 6 && t.b === 6);
      if (idx !== -1) {
        const [t] = st.players[p].hand.splice(idx, 1);
        st.board.push({ a: 6, b: 6 });
        st.leftEnd = 6; st.rightEnd = 6;
        starter = (p + 1) % 4;
        st.msg = `${st.players[p].name} salió con la Mula de 6 [6|6].`;
        break;
      }
    }
    st.turn = starter;
    draw();
    if (st.turn !== 0) setTimeout(botStep, 650);
  }

  function canPlay(t) {
    if (st.leftEnd === null) return { left: true, right: true };
    return {
      left: t.a === st.leftEnd || t.b === st.leftEnd,
      right: t.a === st.rightEnd || t.b === st.rightEnd
    };
  }

  function placeTile(pIdx, handIdx, side) {
    const t = st.players[pIdx].hand.splice(handIdx, 1)[0];
    if (st.board.length === 0) {
      st.board.push({ a: t.a, b: t.b });
      st.leftEnd = t.a; st.rightEnd = t.b;
    } else if (side === 'left') {
      const oriented = t.b === st.leftEnd ? { a: t.a, b: t.b } : { a: t.b, b: t.a };
      st.board.unshift(oriented);
      st.leftEnd = oriented.a;
    } else {
      const oriented = t.a === st.rightEnd ? { a: t.a, b: t.b } : { a: t.b, b: t.a };
      st.board.push(oriented);
      st.rightEnd = oriented.b;
    }
    st.passes = 0;
    st.selIdx = null;

    if (st.players[pIdx].hand.length === 0) {
      finishRound(pIdx, `${st.players[pIdx].name} se quedó sin fichas (¡Dominó!)`);
      return;
    }
    st.turn = (pIdx + 1) % 4;
    if (st.turn === 0) st.msg = `${st.players[pIdx].name} puso [${t.a}|${t.b}]. Tu turno.`;
    else st.msg = `${st.players[pIdx].name} puso [${t.a}|${t.b}].`;
    draw();
    if (!st.over && st.turn !== 0) setTimeout(botStep, 650);
  }

  function passTurn(pIdx) {
    st.passes++;
    if (pIdx > 0 && st.leftEnd !== null) {
      if (!st.passedOn[pIdx].includes(st.leftEnd)) st.passedOn[pIdx].push(st.leftEnd);
      if (!st.passedOn[pIdx].includes(st.rightEnd)) st.passedOn[pIdx].push(st.rightEnd);
    }
    if (st.passes >= 4) {
      finishBlocked();
      return;
    }
    st.turn = (pIdx + 1) % 4;
    st.msg = `${st.players[pIdx].name} PASÓ (no tiene ${st.leftEnd} ni ${st.rightEnd}).`;
    draw();
    if (!st.over && st.turn !== 0) setTimeout(botStep, 650);
  }

  function sumPips(hand) {
    return hand.reduce((s, t) => s + t.a + t.b, 0);
  }

  function finishRound(winnerIdx, title) {
    st.over = true;
    const usWon = winnerIdx === 0 || winnerIdx === 2;
    const pts = st.players.reduce((s, p) => s + sumPips(p.hand), 0);
    if (usWon) st.scoreUs += pts;
    else st.scoreThem += pts;
    const matchMsg = st.scoreUs >= 100 ? ' ¡GANARON LA PARTIDA (100+)!' : (st.scoreThem >= 100 ? ' Rivales ganaron la partida.' : '');
    st.msg = `<strong>${title}</strong> ${usWon ? 'Tu pareja suma' : 'Rivales suman'} <strong>+${pts} pts</strong>.${matchMsg}`;
    if (usWon && window.BJGamify) BJGamify.recordDrillOrHilo();
    draw();
  }

  function finishBlocked() {
    st.over = true;
    const usPts = sumPips(st.players[0].hand) + sumPips(st.players[2].hand);
    const themPts = sumPips(st.players[1].hand) + sumPips(st.players[3].hand);
    const allPts = usPts + themPts;
    if (usPts < themPts) {
      st.scoreUs += allPts;
      st.msg = `<strong>¡TRANCA!</strong> Ustedes tenían menos puntos (${usPts} vs ${themPts}). Suman <strong>+${allPts} pts</strong>.`;
    } else if (themPts < usPts) {
      st.scoreThem += allPts;
      st.msg = `<strong>¡TRANCA!</strong> Rivales tenían menos (${themPts} vs ${usPts}). Suman <strong>+${allPts} pts</strong>.`;
    } else {
      st.msg = `<strong>¡TRANCA EMPATADA!</strong> Ambos equipos con ${usPts} pts.`;
    }
    draw();
  }

  function botStep() {
    if (st.over || st.turn === 0) return;
    const p = st.players[st.turn];
    const moves = [];
    p.hand.forEach((t, idx) => {
      const cp = canPlay(t);
      if (cp.left) moves.push({ idx, side: 'left', score: t.a + t.b + (t.a === t.b ? 8 : 0) });
      if (cp.right) moves.push({ idx, side: 'right', score: t.a + t.b + (t.a === t.b ? 8 : 0) });
    });
    if (moves.length === 0) { passTurn(st.turn); return; }
    moves.sort((a, b) => b.score - a.score);
    placeTile(st.turn, moves[0].idx, moves[0].side);
  }

  function maestroAdvice() {
    const me = st.players[0].hand;
    const counts = { 0:0, 1:0, 2:0, 3:0, 4:0, 5:0, 6:0 };
    st.board.forEach((t) => { counts[t.a]++; if (t.a !== t.b) counts[t.b]++; });
    const playable = me.map((t, i) => ({ t, i, cp: canPlay(t) })).filter((x) => x.cp.left || x.cp.right);
    if (playable.length === 0) {
      st.msg = '<strong>Maestro:</strong> No tienes ficha compatible. Toca <strong>Pasar Turno</strong> y recuerda qué puntas quedaron.';
      draw(); return;
    }
    // Priorizar dobles altos y atacar pintas donde rivales pasaron
    playable.sort((a, b) => (b.t.a + b.t.b + (b.t.a === b.t.b ? 10 : 0)) - (a.t.a + a.t.b + (a.t.a === a.t.b ? 10 : 0)));
    const best = playable[0];
    const deadSix = counts[6] >= 6 ? ' Ya salieron casi todos los 6.' : '';
    const passedInfo = st.passedOn[1].length ? ` Rival Der. pasó a: ${st.passedOn[1].join(',')}.` : '';
    st.msg = `<strong>Maestro:</strong> Juega <strong>[${best.t.a}|${best.t.b}]</strong> para soltar puntos altos.${deadSix}${passedInfo}`;
    draw();
  }

  function draw() {
    if (!containerRef) return;
    const me = st.players[0];
    const myMoves = me.hand.some((t) => { const c = canPlay(t); return c.left || c.right; });
    const selTile = st.selIdx !== null ? me.hand[st.selIdx] : null;
    const selCan = selTile ? canPlay(selTile) : { left: false, right: false };

    containerRef.innerHTML = `
      <div class="dom-top">
        <div class="dom-stat"><span>Nosotros (2v2)</span><strong>${st.scoreUs} / 100</strong></div>
        <div class="dom-stat"><span>Puntas</span><strong>${st.leftEnd ?? '-'} y ${st.rightEnd ?? '-'}</strong></div>
        <div class="dom-stat"><span>Rivales</span><strong>${st.scoreThem} / 100</strong></div>
      </div>

      <div class="dom-rivals">
        <div class="dom-p ${st.turn === 3 ? 'turn' : ''}"><strong>Rival Izq.</strong><br/>${st.players[3].hand.length} fichas</div>
        <div class="dom-p ${st.turn === 2 ? 'turn' : ''}"><strong>Tu Pareja</strong><br/>${st.players[2].hand.length} fichas</div>
        <div class="dom-p ${st.turn === 1 ? 'turn' : ''}"><strong>Rival Der.</strong><br/>${st.players[1].hand.length} fichas</div>
      </div>

      <div class="fb-pill ${st.turn === 0 ? 'ok' : ''}" style="margin-top:0;">${st.msg}</div>

      <div class="dom-board-wrap">
        <div class="dom-ends"><span>Izq: ${st.leftEnd ?? '-'}</span><span>Mesa (${st.board.length}/28)</span><span>Der: ${st.rightEnd ?? '-'}</span></div>
        <div class="dom-chain">
          ${st.board.map((t) => tileHTML(t.a, t.b, { horiz: t.a !== t.b })).join('')}
        </div>
      </div>

      <div class="r51-hand-wrap">
        <div class="r51-util">
          <span class="small"><strong>Tus fichas (${me.hand.length})</strong></span>
          <div style="display:flex;gap:5px;">
            <button class="mini-btn gold-outline" id="dom-help">Maestro</button>
            <button class="mini-btn" id="dom-new">${st.over ? 'Siguiente Ronda' : 'Reiniciar'}</button>
          </div>
        </div>

        <div class="r51-actions" style="margin-bottom:4px;">
          ${selTile && selCan.left && selCan.right ? `
            <button class="btn btn-hit" id="dom-put-l">Poner Izq (${st.leftEnd})</button>
            <button class="btn btn-double" id="dom-put-r">Poner Der (${st.rightEnd})</button>
          ` : `
            <button class="btn btn-primary" id="dom-play" ${(!selTile || st.turn !== 0 || st.over || (!selCan.left && !selCan.right)) ? 'disabled' : ''}>Poner Ficha</button>
            <button class="btn btn-stand" id="dom-pass" ${(st.turn !== 0 || st.over || myMoves) ? 'disabled' : ''}>Pasar Turno</button>
          `}
        </div>

        <div class="dom-hand">
          ${me.hand.map((t, i) => {
            const cp = canPlay(t);
            return tileHTML(t.a, t.b, { sel: st.selIdx === i, dim: st.turn === 0 && !cp.left && !cp.right, id: i });
          }).join('')}
        </div>
      </div>
    `;

    containerRef.querySelectorAll('.dom-hand .dom-tile').forEach((el) => {
      el.onclick = () => {
        if (st.turn !== 0 || st.over) return;
        const idx = Number(el.dataset.tid);
        const cp = canPlay(me.hand[idx]);
        if (!cp.left && !cp.right) return;
        st.selIdx = st.selIdx === idx ? null : idx;
        draw();
      };
    });

    const playBtn = document.getElementById('dom-play');
    if (playBtn) playBtn.onclick = () => {
      if (st.selIdx === null) return;
      const cp = canPlay(me.hand[st.selIdx]);
      placeTile(0, st.selIdx, cp.left ? 'left' : 'right');
    };
    const putL = document.getElementById('dom-put-l');
    if (putL) putL.onclick = () => placeTile(0, st.selIdx, 'left');
    const putR = document.getElementById('dom-put-r');
    if (putR) putR.onclick = () => placeTile(0, st.selIdx, 'right');

    const passBtn = document.getElementById('dom-pass');
    if (passBtn) passBtn.onclick = () => passTurn(0);

    document.getElementById('dom-help').onclick = maestroAdvice;
    document.getElementById('dom-new').onclick = () => startRound(st.scoreUs >= 100 || st.scoreThem >= 100);
  }

  function render(container) {
    containerRef = container;
    if (!cssInjected) {
      const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
      cssInjected = true;
    }
    if (st.players.length === 0) startRound(false);
    else draw();
  }

  return { render };
})();
