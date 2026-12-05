(() => {
  const CSS = `
    .game-switcher { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; background: #050b08; padding: 4px; border-radius: 10px; border: 1px solid rgba(212,175,55,0.25); }
    .gsw-btn { background: transparent; color: var(--muted); border: none; border-radius: 7px; padding: 7px 2px; font-size: 0.68rem; font-weight: 800; cursor: pointer; }
    .gsw-btn.active { background: var(--gold); color: #09130d; }
    .hub-wrap { display: flex; flex-direction: column; gap: 8px; }
    .mini-hand { display: flex; flex-wrap: wrap; gap: 5px; justify-content: center; margin: 8px 0; }
    .g-card { min-width: 40px; height: 56px; border-radius: 6px; background: #fff; color: #111; border: 1px solid #cbd5e1; display: flex; flex-direction: column; justify-content: space-between; padding: 3px 4px; font-weight: 800; font-size: 0.72rem; box-shadow: 0 2px 5px rgba(0,0,0,0.4); }
    .g-card.red { color: #dc2626; }
    .g-card.pinche { background: linear-gradient(135deg, #fef08a, #d4af37); color: #111; border: 1px solid #fff; }
    .g-card.esp-oros { border-top: 3px solid #eab308; }
    .g-card.esp-copas { border-top: 3px solid #dc2626; }
    .g-card.esp-espadas { border-top: 3px solid #2563eb; }
    .g-card.esp-bastos { border-top: 3px solid #16a34a; }
    .g-suit-lbl { font-size: 0.56rem; font-weight: 700; opacity: 0.85; text-align: center; }
    .trainer-box { background: rgba(0,0,0,0.28); border: 1px solid rgba(212,175,55,0.35); border-radius: 12px; padding: 10px; }
    .trainer-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
    .trainer-btns-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 8px; }
    .fb-pill { margin-top: 8px; padding: 8px; border-radius: 8px; font-size: 0.76rem; line-height: 1.35; background: rgba(255,255,255,0.06); }
    .fb-pill.ok { background: rgba(34,197,94,0.16); border: 1px solid rgba(34,197,94,0.45); color: #bbf7d0; }
    .fb-pill.bad { background: rgba(239,68,68,0.16); border: 1px solid rgba(239,68,68,0.45); color: #fecaca; }
  `;

  let activeGame = 'bj';
  let rummyCase = null, luloCase = null, pokerCase = null, tuteCase = null;

  const RUMMY_CASES = [
    {
      target: 51,
      cards: [
        { r: 'K', s: '♠', red: false }, { r: 'K', s: '♥', red: true }, { r: 'PIN', s: '★', pinche: true },
        { r: '9', s: '♦', red: true }, { r: '10', s: '♦', red: true }, { r: 'J', s: '♦', red: true },
        { r: '4', s: '♣', red: false }, { r: '7', s: '♠', red: false }, { r: '2', s: '♥', red: true }
      ],
      canLay: true,
      points: 59,
      why: 'Sí puedes bajar superando 51: Terna K-K-Pinche (30 pts) + Escalera 9-10-J♦ (29 pts) = 59 puntos.'
    },
    {
      target: 58,
      cards: [
        { r: 'Q', s: '♠', red: false }, { r: 'Q', s: '♦', red: true }, { r: 'Q', s: '♣', red: false },
        { r: '5', s: '♥', red: true }, { r: '6', s: '♥', red: true }, { r: 'PIN', s: '★', pinche: true },
        { r: 'A', s: '♠', red: false }, { r: '8', s: '♣', red: false }, { r: '3', s: '♦', red: true }
      ],
      canLay: false,
      points: 48,
      why: 'No alcanzas a superar 58: Terna de Q (30 pts) + Escalera 5-6-Pinche(7) (18 pts) = solo 48 puntos. Sigue robando.'
    },
    {
      target: 60,
      cards: [
        { r: 'A', s: '♠', red: false }, { r: 'A', s: '♥', red: true }, { r: 'A', s: '♦', red: true },
        { r: '10', s: '♣', red: false }, { r: 'J', s: '♣', red: false }, { r: 'Q', s: '♣', red: false },
        { r: 'PIN', s: '★', pinche: true }, { r: '4', s: '♥', red: true }, { r: '6', s: '♠', red: false }
      ],
      canLay: true,
      points: 73,
      why: 'Sí superas 60 fácil: Terna Ases (33 pts) + Escalera 10-J-Q-Pinche(K)♣ (40 pts) = 73 puntos.'
    },
    {
      target: 54,
      cards: [
        { r: '7', s: '♠', red: false }, { r: '7', s: '♥', red: true }, { r: '7', s: '♣', red: false },
        { r: '8', s: '♦', red: true }, { r: '9', s: '♦', red: true }, { r: '10', s: '♦', red: true },
        { r: 'K', s: '♠', red: false }, { r: '3', s: '♣', red: false }, { r: '2', s: '♦', red: true }
      ],
      canLay: false,
      points: 48,
      why: 'No superas 54: Terna 7-7-7 (21 pts) + Escalera 8-9-10♦ (27 pts) = 48 puntos. Si bajas te quedas corto.'
    }
  ];

  const LULO_CASES = [
    {
      triunfo: 'Espadas', players: 4,
      cards: [{ r: 'As', p: 'Espadas' }, { r: '3', p: 'Oros' }, { r: '5', p: 'Bastos' }],
      shouldGo: true,
      why: '¡VE SIN MIEDO! El As de triunfo (Espadas) gana prácticamente cualquier baza, más un 3 de Oros fuerte. Casi imposible caer en Lulo.'
    },
    {
      triunfo: 'Copas', players: 5,
      cards: [{ r: '4', p: 'Oros' }, { r: '6', p: 'Bastos' }, { r: 'Sota', p: 'Espadas' }],
      shouldGo: false,
      why: '¡QUÉDATE FUERA! No tienes triunfo ni Ases ni Treses. Con 5 jugadores y cartas bajas, si vas casi seguro quedas en la Lista de Lulo.'
    },
    {
      triunfo: 'Oros', players: 3,
      cards: [{ r: '3', p: 'Oros' }, { r: 'Rey', p: 'Oros' }, { r: '2', p: 'Copas' }],
      shouldGo: true,
      why: '¡VE! Tienes el 3 y el Rey del palo que pinta (Oros). Solo te gana el As de Oros y hay 3 jugadores: altísima probabilidad de ganar olla.'
    },
    {
      triunfo: 'Bastos', players: 5,
      cards: [{ r: 'Caballo', p: 'Copas' }, { r: '7', p: 'Oros' }, { r: '2', p: 'Espadas' }],
      shouldGo: false,
      why: '¡NO VAYAS! Aunque tienes un Caballo, no pinta ni es As/3. Con 5 personas en mesa alguien tendrá triunfo o As/3.'
    }
  ];

  const POKER_CASES = [
    {
      pot: 100, toCall: 25,
      hand: [{ r: 'A', s: '♥', red: true }, { r: '9', s: '♥', red: true }],
      board: [{ r: 'K', s: '♥', red: true }, { r: '7', s: '♥', red: true }, { r: '2', s: '♣', red: false }],
      best: 'call',
      why: 'PAGAR / SUBIR: Tienes proyecto de Color máximo (4 corazones, faltan 9 corazones = ~35% de ligar). Pagar $25 para ganar $125 es rentable.'
    },
    {
      pot: 80, toCall: 60,
      hand: [{ r: '8', s: '♠', red: false }, { r: '4', s: '♣', red: false }],
      board: [{ r: 'A', s: '♦', red: true }, { r: 'K', s: '♣', red: false }, { r: 'Q', s: '♥', red: true }],
      best: 'fold',
      why: 'RETIRARSE: No conectaste nada en un flop con A-K-Q y el rival apuesta fuerte ($60). Cuidar tus fichas aquí te hace ganador.'
    },
    {
      pot: 120, toCall: 30,
      hand: [{ r: 'J', s: '♠', red: false }, { r: '10', s: '♦', red: true }],
      board: [{ r: 'Q', s: '♣', red: false }, { r: '9', s: '♥', red: true }, { r: '3', s: '♠', red: false }],
      best: 'call',
      why: 'PAGAR / APOSTAR: Tienes Escalera abierta (te sirve cualquier 8 o Rey = 8 outs ≈ 32% de probabilidad). El precio ($30 por $150) es buenísimo.'
    },
    {
      pot: 90, toCall: 20,
      hand: [{ r: 'A', s: '♣', red: false }, { r: 'K', s: '♦', red: true }],
      board: [{ r: 'A', s: '♠', red: false }, { r: '7', s: '♣', red: false }, { r: '2', s: '♥', red: true }],
      best: 'raise',
      why: 'APOSTAR FUERTE: Tienes Top Pair (Par de Ases) con el mejor acompañante (Rey). Debes cobrarles caro a quienes buscan escaleras o pares bajos.'
    }
  ];

  const TUTE_CASES = [
    {
      q: 'En tu mano tienes Rey y Caballo de Espadas (palo de triunfo) y ganas una baza. ¿Cuántos puntos cantas?',
      opts: ['20 puntos', '40 puntos', '10 puntos'],
      okIdx: 1,
      why: '¡40 puntos! Rey + Caballo del palo de triunfo valen 40; en cualquier otro palo valen 20.'
    },
    {
      q: 'El rival tiró un 3 de Copas (10 pts) y no tienes Copas, pero tienes un 2 de Espadas (triunfo). ¿Qué haces?',
      opts: ['Fallo con el 2 de Espadas y me llevo los 10 pts', 'Estoy obligado a tirar una carta alta de otro palo'],
      okIdx: 0,
      why: '¡Correcto! Al no tener Copas estás obligado a fallar con triunfo si tienes, y te llevas el 3 (10 pts) con una carta que vale 0.'
    },
    {
      q: '¿Cuál es el orden exacto de fuerza y puntos en Tute?',
      opts: ['Rey (12) > Caballo (11) > As (1)', 'As (11) > 3 (10) > Rey (4) > Caballo (3) > Sota (2)'],
      okIdx: 1,
      why: 'Exacto: en Tute (y Lulo) el As (11 pts) y el 3 (10 pts) son las dos cartas más poderosas de la baraja.'
    }
  ];

  function cardHTML(c) {
    if (c.pinche) return `<div class="g-card pinche"><span>★</span><span class="g-suit-lbl">PINCHE</span><span>★</span></div>`;
    if (c.p) {
      const cls = 'esp-' + c.p.toLowerCase();
      return `<div class="g-card ${cls}"><span>${c.r}</span><span class="g-suit-lbl">${c.p.slice(0,3).toUpperCase()}</span></div>`;
    }
    return `<div class="g-card ${c.red ? 'red' : ''}"><span>${c.r}</span><span class="g-suit-lbl">${c.s}</span></div>`;
  }

  function renderHub() {
    const hub = document.getElementById('games-hub-wrap');
    if (!hub) return;

    if (activeGame === '51') {
      rummyCase = RUMMY_CASES[Math.floor(Math.random() * RUMMY_CASES.length)];
      hub.innerHTML = `
        <div class="card-box">
          <h2>La 51 — Superando y con Pinches</h2>
          <p class="muted">Juego estrella en Colombia. Baja combinaciones sumando 51+ puntos, <strong>superando siempre al jugador anterior</strong>.</p>
          <ul class="lesson-list">
            <li><strong>Valores:</strong> 2–10 su número • J, Q, K = 10 • As = 11 (en A-2-3 vale 1) • <strong>Pinche (Comodín):</strong> toma el valor de la carta que reemplaza.</li>
            <li><strong>Regla Superando:</strong> si el primero bajó 51 pts, el siguiente debe bajar <strong>52 o más</strong>. Si bajaron 60, debes superar 60.</li>
            <li><strong>Sacar la 6ta / Cierre:</strong> al quedarte sin cartas (o en la 6ta ronda de descarte limpio) ganas la mano y los rivales pagan sus cartas en mano.</li>
            <li><strong>Estrategia de Ventaja:</strong> nunca botes cartas del medio (6-7-8) sin ver que ya salieron; roba el <strong>Pinche</strong> de la mesa si tienes la carta real que reemplaza.</li>
          </ul>
          <div class="trainer-box">
            <div class="row-between"><strong>Reto en Mesa: Superar ${rummyCase.target} puntos</strong><span class="bet-advice">Con Pinches</span></div>
            <div class="mini-hand">${rummyCase.cards.map(cardHTML).join('')}</div>
            <div class="muted small center">¿Alcanzas a bajarte superando <strong>${rummyCase.target} pts</strong>?</div>
            <div class="trainer-btns">
              <button class="btn btn-hit" id="g51-yes">Sí, me bajo</button>
              <button class="btn btn-stand" id="g51-no">No, sigo robando</button>
            </div>
            <div id="g51-fb" class="fb-pill hidden"></div>
          </div>
        </div>`;
      const check51 = (ans) => {
        const ok = ans === rummyCase.canLay;
        const fb = document.getElementById('g51-fb');
        fb.className = `fb-pill ${ok ? 'ok' : 'bad'}`;
        fb.innerHTML = `${ok ? '<strong>¡Correcto!</strong> ' : '<strong>Ojo:</strong> '}${rummyCase.why} <button class="mini-btn" id="g51-next" style="margin-top:6px;">Otra Mano</button>`;
        if (ok && window.BJGamify) BJGamify.recordDrillOrHilo();
        document.getElementById('g51-next').onclick = renderHub;
      };
      document.getElementById('g51-yes').onclick = () => check51(true);
      document.getElementById('g51-no').onclick = () => check51(false);
    }

    else if (activeGame === 'lulo') {
      luloCase = LULO_CASES[Math.floor(Math.random() * LULO_CASES.length)];
      hub.innerHTML = `
        <div class="card-box">
          <h2>Lulo / Toruro (Baraja Española)</h2>
          <p class="muted">Clásico colombiano de 3 cartas y 3 ollas: <strong>Cabeza, Barriga y Cola</strong>.</p>
          <ul class="lesson-list">
            <li><strong>Orden de poder:</strong> As (más fuerte) &gt; 3 &gt; Rey &gt; Caballo &gt; Sota &gt; 7 &gt; 6 &gt; 5 &gt; 4 &gt; 2.</li>
            <li><strong>Las 3 Ollas:</strong> quien gana la 1ra baza lleva Cabeza; la 2da lleva Barriga; la 3ra lleva Cola.</li>
            <li><strong>Lista de Lulo (el peligro):</strong> si decides "Ir" y <strong>no ganas ninguna baza</strong>, entras en Lulo y debes pagar todo el pozo acumulado.</li>
            <li><strong>Estrategia de Ventaja:</strong> cuenta cuántos Ases y 3 del triunfo faltan. Si hay 5 jugadores y no tienes As/3 ni triunfo alto, quédate fuera gratis.</li>
          </ul>
          <div class="trainer-box">
            <div class="row-between"><strong>Triunfo: ${luloCase.triunfo}</strong><span class="bet-advice">${luloCase.players} jugadores van</span></div>
            <div class="mini-hand">${luloCase.cards.map(cardHTML).join('')}</div>
            <div class="muted small center">¿Entras a jugar por las ollas o te quedas fuera?</div>
            <div class="trainer-btns">
              <button class="btn btn-hit" id="glulo-go">¡Voy! (Jugar)</button>
              <button class="btn btn-dark" id="glulo-out">Me quedo fuera</button>
            </div>
            <div id="glulo-fb" class="fb-pill hidden"></div>
          </div>
        </div>`;
      const checkLulo = (go) => {
        const ok = go === luloCase.shouldGo;
        const fb = document.getElementById('glulo-fb');
        fb.className = `fb-pill ${ok ? 'ok' : 'bad'}`;
        fb.innerHTML = `${ok ? '<strong>¡Bien leído!</strong> ' : '<strong>Cuidado:</strong> '}${luloCase.why} <button class="mini-btn" id="glulo-next" style="margin-top:6px;">Otra Ronda</button>`;
        if (ok && window.BJGamify) BJGamify.recordDrillOrHilo();
        document.getElementById('glulo-next').onclick = renderHub;
      };
      document.getElementById('glulo-go').onclick = () => checkLulo(true);
      document.getElementById('glulo-out').onclick = () => checkLulo(false);
    }

    else if (activeGame === 'poker') {
      pokerCase = POKER_CASES[Math.floor(Math.random() * POKER_CASES.length)];
      hub.innerHTML = `
        <div class="card-box">
          <h2>Poker Texas Hold'em (Desde Cero)</h2>
          <p class="muted">En Poker no juegas contra la casa, sino contra personas. Ganas usando <strong>probabilidad y posición</strong>.</p>
          <ul class="lesson-list">
            <li><strong>Cómo se juega:</strong> recibes 2 cartas privadas y se abren 5 comunitarias (Flop 3, Turn 1, River 1) para armar la mejor mano de 5 cartas.</li>
            <li><strong>Orden (de menor a mayor):</strong> Carta Alta &lt; Par &lt; Doble Par &lt; Trío &lt; Escalera &lt; Color &lt; Full House &lt; Póker &lt; Escalera Color.</li>
            <li><strong>Regla del 4 y 2 (Tu Ventaja):</strong> en el Flop multiplica tus cartas que te ayudan (<em>Outs</em>) x 4 para saber tu % de ganar (ej. 9 cartas de color x 4 = <strong>36%</strong>).</li>
            <li><strong>Posición:</strong> jugar de último te deja ver qué hacen todos antes de arriesgar fichas.</li>
          </ul>
          <div class="trainer-box">
            <div class="row-between"><strong>Pozo: $${pokerCase.pot}</strong><span class="bet-advice">Pagar cuesta: $${pokerCase.toCall}</span></div>
            <div class="muted small center" style="margin-top:4px;">Tu mano:</div>
            <div class="mini-hand">${pokerCase.hand.map(cardHTML).join('')}</div>
            <div class="muted small center">Mesa (Flop):</div>
            <div class="mini-hand">${pokerCase.board.map(cardHTML).join('')}</div>
            <div class="trainer-btns-3">
              <button class="btn btn-hit" id="gpk-raise">Subir</button>
              <button class="btn btn-double" id="gpk-call">Pagar</button>
              <button class="btn btn-stand" id="gpk-fold">Retirar</button>
            </div>
            <div id="gpk-fb" class="fb-pill hidden"></div>
          </div>
        </div>`;
      const checkPk = (pick) => {
        const ok = pick === pokerCase.best || (pokerCase.best === 'call' && pick === 'raise');
        const fb = document.getElementById('gpk-fb');
        fb.className = `fb-pill ${ok ? 'ok' : 'bad'}`;
        fb.innerHTML = `${ok ? '<strong>¡Jugada rentable!</strong> ' : '<strong>Error matemático:</strong> '}${pokerCase.why} <button class="mini-btn" id="gpk-next" style="margin-top:6px;">Otra Mano</button>`;
        if (ok && window.BJGamify) BJGamify.recordDrillOrHilo();
        document.getElementById('gpk-next').onclick = renderHub;
      };
      document.getElementById('gpk-raise').onclick = () => checkPk('raise');
      document.getElementById('gpk-call').onclick = () => checkPk('call');
      document.getElementById('gpk-fold').onclick = () => checkPk('fold');
    }

    else if (activeGame === 'tute') {
      tuteCase = TUTE_CASES[Math.floor(Math.random() * TUTE_CASES.length)];
      hub.innerHTML = `
        <div class="card-box">
          <h2>Tute Colombiano (Baraja Española)</h2>
          <p class="muted">Juego clásico de bazas donde cuentas puntos y cantas las <strong>20</strong> o las <strong>40</strong>.</p>
          <ul class="lesson-list">
            <li><strong>Puntos:</strong> As = 11 • 3 = 10 • Rey = 4 • Caballo = 3 • Sota = 2 • (7,6,5,4,2 = 0).</li>
            <li><strong>Cantar:</strong> al ganar una baza, si tienes Rey + Caballo del palo de triunfo cantas <strong>40</strong>; de otro palo cantas <strong>20</strong>.</li>
            <li><strong>Obligaciones:</strong> debes tirar del mismo palo y superar la carta en mesa si puedes; si no tienes palo, debes fallar con triunfo.</li>
          </ul>
          <div class="trainer-box">
            <strong>Pregunta de Maestro:</strong>
            <p style="margin:6px 0;font-size:0.8rem;">${tuteCase.q}</p>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${tuteCase.opts.map((o, i) => `<button class="btn btn-dark gtute-opt" data-i="${i}" style="text-align:left;font-size:0.78rem;">${o}</button>`).join('')}
            </div>
            <div id="gtute-fb" class="fb-pill hidden"></div>
          </div>
        </div>`;
      document.querySelectorAll('.gtute-opt').forEach((b) => {
        b.onclick = () => {
          const ok = Number(b.dataset.i) === tuteCase.okIdx;
          const fb = document.getElementById('gtute-fb');
          fb.className = `fb-pill ${ok ? 'ok' : 'bad'}`;
          fb.innerHTML = `${ok ? '<strong>¡Exacto!</strong> ' : '<strong>Repasa:</strong> '}${tuteCase.why} <button class="mini-btn" id="gtute-next" style="margin-top:6px;">Siguiente</button>`;
          if (ok && window.BJGamify) BJGamify.recordDrillOrHilo();
          document.getElementById('gtute-next').onclick = renderHub;
        };
      });
    }
  }

  function mount() {
    const learnTab = document.getElementById('tab-learn');
    if (!learnTab || document.getElementById('bj-game-switcher')) return;

    const st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    const bjWrap = document.createElement('div');
    bjWrap.id = 'bj-lessons-wrap';
    bjWrap.style.display = 'flex';
    bjWrap.style.flexDirection = 'column';
    bjWrap.style.gap = '6px';
    while (learnTab.firstChild) bjWrap.appendChild(learnTab.firstChild);

    const switcher = document.createElement('div');
    switcher.id = 'bj-game-switcher';
    switcher.className = 'game-switcher';
    switcher.innerHTML = `
      <button class="gsw-btn active" data-g="bj">Blackjack</button>
      <button class="gsw-btn" data-g="51">La 51</button>
      <button class="gsw-btn" data-g="lulo">Lulo</button>
      <button class="gsw-btn" data-g="poker">Poker</button>
      <button class="gsw-btn" data-g="tute">Tute</button>
    `;

    const hub = document.createElement('div');
    hub.id = 'games-hub-wrap';
    hub.className = 'hub-wrap hidden';

    learnTab.appendChild(switcher);
    learnTab.appendChild(bjWrap);
    learnTab.appendChild(hub);

    switcher.querySelectorAll('.gsw-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        switcher.querySelectorAll('.gsw-btn').forEach((x) => x.classList.remove('active'));
        btn.classList.add('active');
        activeGame = btn.dataset.g;
        if (activeGame === 'bj') {
          bjWrap.classList.remove('hidden');
          hub.classList.add('hidden');
        } else {
          bjWrap.classList.add('hidden');
          hub.classList.remove('hidden');
          renderHub();
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', mount);
})();
