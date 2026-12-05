(() => {
  const STORAGE_SETTINGS = 'bjpro_settings_v1';
  const STORAGE_STATS = 'bjpro_stats_v1';
  const STORAGE_LESSONS = 'bjpro_lessons_v1';

  let settings = loadJSON(STORAGE_SETTINGS, BJEngine.DEFAULT_SETTINGS);
  let stats = loadJSON(STORAGE_STATS, BJEngine.DEFAULT_STATS);
  let completedLessons = loadJSON(STORAGE_LESSONS, {});

  let shoe = [];
  let runningCount = 0;
  let mode = 'mentor'; // 'mentor' | 'strategy' | 'counting' | 'casino'
  let countHidden = false;
  let currentBet = 25;
  let hands = [];
  let activeHandIdx = 0;
  let dealerCards = [];
  let roundActive = false;
  let roundCounter = 0;
  let roundCardsLog = [];
  let decisionStart = 0;
  let practiceWeaknessMode = false;

  let hiloCard = null;
  let hiloStreak = 0;
  let simRC = 6;
  let simDecks = 3.0;

  let drillTimer = null;
  let drillDeck = [];
  let drillIdx = 0;
  let drillRC = 0;
  let drillGuess = 0;
  let drillStartMs = 0;

  let quizRcGuess = 0;
  let quizTcGuess = 0;
  let audioCtx = null;

  const ICONS = {
    ok: '<svg class="svg-icon sm" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>',
    err: '<svg class="svg-icon sm" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    warn: '<svg class="svg-icon sm" viewBox="0 0 24 24"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.6L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z"/></svg>',
    info: '<svg class="svg-icon sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>'
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...structuredClone(fallback), ...JSON.parse(raw) } : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
    localStorage.setItem(STORAGE_STATS, JSON.stringify(stats));
    localStorage.setItem(STORAGE_LESSONS, JSON.stringify(completedLessons));
  }

  function playTone(type) {
    if (!settings.sound) return;
    try {
      if (navigator.vibrate) {
        if (type === 'error') navigator.vibrate([45, 35, 45]);
        else if (type === 'card') navigator.vibrate(10);
      }
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain); gain.connect(audioCtx.destination);
      const now = audioCtx.currentTime;

      if (type === 'card') {
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.04);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc.start(now); osc.stop(now + 0.05);
      } else if (type === 'chip') {
        osc.frequency.setValueAtTime(1400, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now); osc.stop(now + 0.07);
      } else if (type === 'win') {
        osc.frequency.setValueAtTime(587, now);
        osc.frequency.setValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now); osc.stop(now + 0.24);
      } else if (type === 'error') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now); osc.stop(now + 0.2);
      }
    } catch {}
  }

  const $ = (id) => document.getElementById(id);

  function init() {
    initShoe();
    bindEvents();
    syncSettingsUI();
    renderLessons();
    nextHiloCard();
    updateTcSimulator();
    updateHUD();
    renderStats();
    renderChart();
    mentorBetWisdom();
    registerSW();
  }

  function initShoe() {
    shoe = BJEngine.createShoe(settings.decks);
    runningCount = 0;
    roundCardsLog = [];
    renderMentorStrip();
    updateShoeUI();
  }

  function decksRemaining() { return Math.max(0.5, shoe.length / 52); }
  function trueCount() { return runningCount / decksRemaining(); }

  function drawCard(counted = true, owner = '') {
    if (shoe.length === 0) initShoe();
    const card = shoe.pop();
    if (counted) {
      runningCount += card.hilo;
      if (owner) roundCardsLog.push({ owner, rank: card.rank, hilo: card.hilo });
    }
    playTone('card');
    updateShoeUI();
    updateHUD();
    renderMentorStrip();
    return card;
  }

  function renderMentorStrip() {
    const strip = $('mentor-strip');
    if (mode !== 'mentor' || roundCardsLog.length === 0) {
      strip.classList.add('hidden');
      return;
    }
    strip.classList.remove('hidden');
    let delta = 0;
    const tags = roundCardsLog.map((c) => {
      delta += c.hilo;
      const cls = c.hilo > 0 ? 'm-pos' : c.hilo < 0 ? 'm-neg' : 'm-neu';
      const val = c.hilo > 0 ? '+1' : String(c.hilo);
      return `<span class="m-tag ${cls}">${c.rank} (${val})</span>`;
    }).join('');
    const dTxt = delta >= 0 ? `+${delta}` : String(delta);
    strip.innerHTML = `<span class="muted small">Conteo en vivo:</span> ${tags} <span class="m-sum">Ronda ${dTxt} → RC ${runningCount >= 0 ? '+' : ''}${runningCount}</span>`;
  }

  function mentorBetWisdom() {
    if (mode !== 'mentor' || roundActive) return;
    const tc = trueCount();
    const sug = BJEngine.getSuggestedBet(tc, 25);
    if (tc < 1.5) {
      setCoach(`<strong>Maestro (Apuesta):</strong> El True Count es <strong>${tc.toFixed(1)}</strong>. Aún no hay exceso de dieces: apuesta el mínimo (<strong>$25</strong>) para proteger tu banca.`, 'neutral');
    } else if (tc < 3) {
      setCoach(`<strong>Maestro (Ventaja):</strong> ¡Bien! El True Count subió a <strong>+${tc.toFixed(1)}</strong> porque salieron cartas bajas. Sube tu apuesta a <strong>$${sug}</strong>.`, 'warn');
    } else {
      setCoach(`<strong>Maestro (Zapato Caliente):</strong> ¡TC <strong>+${tc.toFixed(1)}</strong>! Sobran dieces y Ases en el zapato. Apuesta fuerte (<strong>$${sug}</strong>) porque ahora tú tienes la ventaja.`, 'good');
    }
  }

  function mentorHandThought() {
    if (mode !== 'mentor') return;
    const h = hands[activeHandIdx];
    const ev = BJEngine.evaluateHand(h.cards);
    const up = BJEngine.dealerUpKey(dealerCards[0]);
    const assumed = dealerCards[0].val + 10;

    if (h.cards.length === 2 && h.cards[0].val === h.cards[1].val) {
      setCoach(`<strong>Maestro:</strong> Tienes par de <strong>${h.cards[0].rank}-${h.cards[1].rank}</strong> contra <strong>${up}</strong>. Pregúntate si te conviene dividir una mano mala o proteger una mano ya fuerte.`, 'neutral');
    } else if (['2','3','4','5','6'].includes(up)) {
      setCoach(`<strong>Maestro:</strong> El crupier muestra <strong>${up}</strong> (carta débil; asumiendo un 10 abajo tendría <strong>${assumed}</strong> y deberá pedir). No te arriesgues a pasarte si tienes 12+.`, 'neutral');
    } else {
      setCoach(`<strong>Maestro:</strong> El crupier muestra <strong>${up}</strong> (carta fuerte; asume <strong>${assumed}</strong> abajo). Si tienes mano baja, no temas pedir para alcanzarlo.`, 'neutral');
    }
  }

  function drawWeaknessPairIfNeeded() {
    if ((mode !== 'strategy' && mode !== 'mentor') || (!settings.spaced && !practiceWeaknessMode)) return null;
    const entries = Object.entries(stats.cells).filter(([, v]) => v.total >= 2 && (v.ok / v.total) < 0.75);
    if (entries.length === 0) return null;
    if (!practiceWeaknessMode && Math.random() > 0.4) return null;

    entries.sort((a, b) => (a[1].ok / a[1].total) - (b[1].ok / b[1].total));
    const target = entries[Math.floor(Math.random() * Math.min(4, entries.length))][0];
    const [type, pVal, dUp] = target.split('_');

    const takeMatching = (pred, owner) => {
      const idx = shoe.findIndex(pred);
      if (idx === -1) return drawCard(true, owner);
      const [c] = shoe.splice(idx, 1);
      runningCount += c.hilo;
      roundCardsLog.push({ owner, rank: c.rank, hilo: c.hilo });
      return c;
    };

    const dCard = takeMatching((c) => BJEngine.dealerUpKey(c) === dUp, 'Crupier');
    let p1, p2;
    if (type === 'P') {
      p1 = takeMatching((c) => (pVal === 'A' ? c.rank === 'A' : String(c.val) === pVal), 'Tú');
      p2 = takeMatching((c) => (pVal === 'A' ? c.rank === 'A' : String(c.val) === pVal), 'Tú');
    } else if (type === 'S') {
      const needVal = parseInt(pVal, 10) - 11;
      p1 = takeMatching((c) => c.rank === 'A', 'Tú');
      p2 = takeMatching((c) => c.val === needVal, 'Tú');
    } else {
      const targetSum = parseInt(pVal, 10);
      const firstVal = Math.min(10, Math.max(2, Math.floor(targetSum / 2)));
      const secondVal = targetSum - firstVal;
      p1 = takeMatching((c) => c.val === firstVal && c.rank !== 'A', 'Tú');
      p2 = takeMatching((c) => c.val === secondVal && c.rank !== 'A', 'Tú');
    }
    renderMentorStrip();
    return { p1, p2, dCard };
  }

  function updateShoeUI() {
    const totalCards = settings.decks * 52;
    const pct = Math.round((shoe.length / totalCards) * 100);
    $('cards-left').textContent = shoe.length;
    $('decks-remaining').textContent = decksRemaining().toFixed(1);
    $('shoe-fill').style.width = `${pct}%`;
    $('cut-marker').style.left = `${Math.round((1 - settings.penetration) * 100)}%`;
    $('rules-summary').textContent = `${settings.decks}M • ${settings.h17 ? 'H17' : 'S17'} • ${settings.das ? 'DAS' : 'NoDAS'}`;
  }

  function updateHUD() {
    const { currentRank } = BJEngine.calculateMastery(stats);
    $('rank-badge').textContent = currentRank.name;
    $('bankroll-display').textContent = `$${stats.bankroll.toLocaleString()}`;
    const hide = countHidden || mode === 'casino';
    $('count-display').textContent = hide ? 'Oculto' : `${runningCount >= 0 ? '+' : ''}${runningCount} / ${trueCount().toFixed(1)}`;
    $('current-bet-display').textContent = `$${currentBet}`;
    const sug = BJEngine.getSuggestedBet(trueCount(), 25);
    $('bet-advice-pill').textContent = mode === 'strategy' ? 'Modo Estrategia' : (hide ? 'Apuesta según TC' : `Sugerido: $${sug}`);
  }

  function setCoach(msg, tone = 'neutral') {
    const el = $('coach-banner');
    el.className = `coach-banner ${tone}`;
    const icon = tone === 'good' ? ICONS.ok : tone === 'bad' ? ICONS.err : tone === 'warn' ? ICONS.warn : ICONS.info;
    el.innerHTML = `<span>${icon}</span><div>${msg}</div>`;
  }

  function renderCard(card, hidden = false) {
    const div = document.createElement('div');
    if (hidden) { div.className = 'playing-card back'; return div; }
    div.className = `playing-card ${card.red ? 'red' : ''}`;
    div.innerHTML = `<span class="card-corner">${card.rank}</span><span class="card-suit">${card.suit}</span><span class="card-corner bottom">${card.rank}</span>`;
    return div;
  }

  function renderTable(revealDealer = false) {
    const dBox = $('dealer-cards');
    dBox.innerHTML = '';
    dealerCards.forEach((c, idx) => dBox.appendChild(renderCard(c, idx === 1 && !revealDealer)));
    if (dealerCards.length === 0) $('dealer-score').textContent = '—';
    else if (revealDealer) $('dealer-score').textContent = BJEngine.evaluateHand(dealerCards).total;
    else $('dealer-score').textContent = dealerCards[0].val;

    const pWrap = $('player-hands');
    pWrap.innerHTML = '';
    hands.forEach((h, i) => {
      const box = document.createElement('div');
      box.className = `player-hand-box ${roundActive && i === activeHandIdx ? 'active-hand' : ''}`;
      const ev = BJEngine.evaluateHand(h.cards);
      const badge = h.resultText ? h.resultText : `${ev.total}${ev.isSoft ? 's' : ''}`;
      box.innerHTML = `<div class="zone-header"><span>${hands.length > 1 ? `MANO ${i + 1}` : 'TU MANO'} ($${h.bet})</span><span class="score-badge">${badge}</span></div><div class="cards-row"></div>`;
      const row = box.querySelector('.cards-row');
      h.cards.forEach((c) => row.appendChild(renderCard(c)));
      pWrap.appendChild(box);
    });
  }

  function renderLessons() {
    let doneCount = 0;
    for (let i = 1; i <= 6; i++) {
      const card = document.querySelector(`.lesson-card[data-lesson="${i}"]`);
      const badge = $(`lstatus-${i}`);
      if (!card || !badge) continue;
      const isDone = !!completedLessons[i];
      if (isDone) doneCount++;
      card.classList.toggle('done', isDone);
      badge.textContent = isDone ? 'Completada' : 'Pendiente';
    }
    $('lessons-progress-text').textContent = `${doneCount} / 6 listas`;
    $('lessons-progress-bar').style.width = `${Math.round((doneCount / 6) * 100)}%`;
  }

  function nextHiloCard() {
    hiloCard = BJEngine.createShoe(1)[0];
    const slot = $('hilo-card-slot');
    slot.innerHTML = '';
    slot.appendChild(renderCard(hiloCard));
  }

  function updateTcSimulator() {
    const tc = simRC / simDecks;
    $('tc-sim-rc').textContent = `${simRC >= 0 ? '+' : ''}${simRC}`;
    $('tc-sim-decks').textContent = simDecks.toFixed(1);
    $('tc-sim-result').textContent = `${tc >= 0 ? '+' : ''}${tc.toFixed(1)}`;
    $('tc-sim-bet').textContent = `$${BJEngine.getSuggestedBet(tc, 25)}`;
  }

  function startRound() {
    const cutCards = settings.decks * 52 * (1 - settings.penetration);
    if (shoe.length < Math.max(20, cutCards)) {
      initShoe();
      setCoach('Carta de corte alcanzada: zapato recién barajado (RC = 0).', 'warn');
    }
    if (currentBet > stats.bankroll) {
      stats.bankroll = Math.max(stats.bankroll, 1000);
    }

    if (mode !== 'strategy') {
      const sug = BJEngine.getSuggestedBet(trueCount(), 25);
      stats.betTotal++;
      const okBet = (trueCount() < 1.5 && currentBet <= 25) || (trueCount() >= 1.5 && currentBet >= sug * 0.65 && currentBet <= sug * 1.5);
      if (okBet) stats.betOk++;
    }

    stats.bankroll -= currentBet;
    roundActive = true;
    activeHandIdx = 0;
    roundCardsLog = [];

    const rigged = drawWeaknessPairIfNeeded();
    let p1, p2, d1, d2;
    if (rigged) {
      p1 = rigged.p1; p2 = rigged.p2; d1 = rigged.dCard;
      d2 = drawCard(false);
    } else {
      p1 = drawCard(true, 'Tú');
      d1 = drawCard(true, 'Crupier');
      p2 = drawCard(true, 'Tú');
      d2 = drawCard(false);
    }

    hands = [{ cards: [p1, p2], bet: currentBet, doubled: false, isSplit: false, done: false, resultText: '' }];
    dealerCards = [d1, d2];

    $('betting-panel').classList.add('hidden');
    renderTable(false);
    updateHUD();

    const pEval = BJEngine.evaluateHand(hands[0].cards);
    const dEval = BJEngine.evaluateHand(dealerCards);

    if (d1.rank === 'A' && mode !== 'strategy' && !pEval.isBlackjack) {
      $('insurance-panel').classList.remove('hidden');
      $('action-panel').classList.add('hidden');
      if (mode === 'mentor') setCoach('<strong>Maestro:</strong> El crupier muestra As. En la vida real solo toma seguro si el True Count es <strong>+3 o mayor</strong>.', 'warn');
      return;
    }

    if (pEval.isBlackjack || dEval.isBlackjack) {
      finishDealerAndSettle();
      return;
    }

    showActionPanel();
    if (mode === 'mentor') mentorHandThought();
    else if (mode === 'strategy') setCoach(practiceWeaknessMode ? 'Repaso de debilidad detectada. Elige la mejor jugada.' : 'Elige la jugada matemáticamente óptima.', 'neutral');
    else setCoach('Juega tu mano y mantén el conteo en mente.', 'neutral');
  }

  function showActionPanel() {
    const h = hands[activeHandIdx];
    const canDouble = h.cards.length === 2 && stats.bankroll >= h.bet && (!h.isSplit || settings.das);
    const canSplit = h.cards.length === 2 && hands.length < 3 && h.cards[0].val === h.cards[1].val && stats.bankroll >= h.bet;
    const canSurrender = settings.surrender && h.cards.length === 2 && !h.isSplit;

    $('btn-double').disabled = !canDouble;
    $('btn-split').disabled = !canSplit;
    $('btn-surrender').disabled = !canSurrender;
    $('btn-hint').classList.toggle('hidden', mode === 'casino');
    $('action-panel').classList.remove('hidden');
    decisionStart = performance.now();
  }

  function evaluatePlayerDecision(actionCode) {
    const h = hands[activeHandIdx];
    const canDouble = h.cards.length === 2 && (!h.isSplit || settings.das);
    const canSplit = h.cards.length === 2 && hands.length < 3 && h.cards[0].val === h.cards[1].val;
    const canSurrender = settings.surrender && h.cards.length === 2 && !h.isSplit;

    const opt = BJEngine.getOptimalPlay(h.cards, dealerCards[0], {
      canDouble, canSplit, canSurrender,
      h17: settings.h17, das: settings.das,
      useDeviations: mode !== 'strategy' && settings.deviations,
      trueCount: trueCount()
    });

    const elapsed = Math.min(15000, Math.round(performance.now() - decisionStart));
    stats.reactionMsSum += elapsed;
    stats.reactionCount++;

    stats.stratTotal++;
    if (opt.cat === 'hard') stats.hardTotal++;
    if (opt.cat === 'soft') stats.softTotal++;
    if (opt.cat === 'pair') stats.pairTotal++;

    if (!stats.cells[opt.cellKey]) stats.cells[opt.cellKey] = { ok: 0, total: 0 };
    stats.cells[opt.cellKey].total++;

    if (actionCode === opt.code) {
      stats.stratOk++;
      if (opt.cat === 'hard') stats.hardOk++;
      if (opt.cat === 'soft') stats.softOk++;
      if (opt.cat === 'pair') stats.pairOk++;
      stats.cells[opt.cellKey].ok++;
      if (mode !== 'casino') setCoach(`<strong>Óptimo (${opt.label}):</strong> ${opt.reason}`, 'good');
    } else {
      playTone('error');
      const names = { H: 'Pedir', S: 'Plantarse', D: 'Doblar', P: 'Dividir', R: 'Rendirse' };
      const ev = BJEngine.evaluateHand(h.cards);
      stats.mistakes.unshift({
        hand: `${ev.isSoft ? 'Suave ' : ''}${ev.total} vs ${BJEngine.dealerUpKey(dealerCards[0])}`,
        picked: names[actionCode],
        correct: opt.label,
        reason: opt.reason
      });
      stats.mistakes = stats.mistakes.slice(0, 15);
      if (mode !== 'casino') setCoach(`Elegiste <strong>${names[actionCode]}</strong>, pero debías <strong>${opt.label}</strong>. ${opt.reason}`, 'bad');
    }
    saveState();
  }

  function handleAction(actionCode) {
    if (!roundActive) return;
    evaluatePlayerDecision(actionCode);
    const h = hands[activeHandIdx];

    if (actionCode === 'H') {
      h.cards.push(drawCard(true, 'Tú'));
      const ev = BJEngine.evaluateHand(h.cards);
      if (ev.isBust || ev.total === 21) { h.done = true; advanceHand(); }
      else { renderTable(false); showActionPanel(); }
    } else if (actionCode === 'S') {
      h.done = true; advanceHand();
    } else if (actionCode === 'D') {
      stats.bankroll -= h.bet; h.bet *= 2; h.doubled = true;
      h.cards.push(drawCard(true, 'Tú')); h.done = true; advanceHand();
    } else if (actionCode === 'P') {
      stats.bankroll -= h.bet;
      const secondCard = h.cards.pop();
      h.isSplit = true;
      const newHand = { cards: [secondCard, drawCard(true, 'Tú')], bet: h.bet, doubled: false, isSplit: true, done: false, resultText: '' };
      h.cards.push(drawCard(true, 'Tú'));
      hands.splice(activeHandIdx + 1, 0, newHand);
      renderTable(false); showActionPanel();
    } else if (actionCode === 'R') {
      stats.bankroll += Math.floor(h.bet / 2);
      h.resultText = 'Rendido'; h.done = true; h.surrendered = true;
      advanceHand();
    }
  }

  function advanceHand() {
    while (activeHandIdx < hands.length && hands[activeHandIdx].done) activeHandIdx++;
    if (activeHandIdx < hands.length) { renderTable(false); showActionPanel(); }
    else finishDealerAndSettle();
  }

  function finishDealerAndSettle() {
    $('action-panel').classList.add('hidden');
    if (dealerCards[1]) {
      runningCount += dealerCards[1].hilo;
      roundCardsLog.push({ owner: 'Crupier', rank: dealerCards[1].rank, hilo: dealerCards[1].hilo });
      renderMentorStrip();
    }

    const anyAlive = hands.some((h) => !h.surrendered && !BJEngine.evaluateHand(h.cards).isBust && !BJEngine.evaluateHand(h.cards).isBlackjack);
    if (anyAlive) {
      while (true) {
        const dEv = BJEngine.evaluateHand(dealerCards);
        if (dEv.total > 17) break;
        if (dEv.total === 17 && !(settings.h17 && dEv.isSoft)) break;
        dealerCards.push(drawCard(true, 'Crupier'));
      }
    }

    const dEv = BJEngine.evaluateHand(dealerCards);
    let netProfit = 0;

    hands.forEach((h) => {
      if (h.surrendered) { netProfit -= h.bet / 2; return; }
      const pEv = BJEngine.evaluateHand(h.cards);
      const isNaturalBJ = pEv.isBlackjack && !h.isSplit;

      if (pEv.isBust) { h.resultText = `Pasado (${pEv.total})`; netProfit -= h.bet; }
      else if (isNaturalBJ && !dEv.isBlackjack) { stats.bankroll += Math.round(h.bet * 2.5); h.resultText = 'BLACKJACK'; netProfit += h.bet * 1.5; }
      else if (dEv.isBlackjack && !isNaturalBJ) { h.resultText = 'Dealer BJ'; netProfit -= h.bet; }
      else if (dEv.isBust || pEv.total > dEv.total) { stats.bankroll += h.bet * 2; h.resultText = `Ganas (${pEv.total})`; netProfit += h.bet; }
      else if (pEv.total === dEv.total) { stats.bankroll += h.bet; h.resultText = `Empate (${pEv.total})`; }
      else { h.resultText = `Pierdes (${pEv.total})`; netProfit -= h.bet; }
    });

    if (netProfit > 0) playTone('win');
    roundActive = false;
    stats.handsPlayed++;
    roundCounter++;

    renderTable(true);
    updateHUD();
    renderStats();
    renderChart();
    saveState();

    $('betting-panel').classList.remove('hidden');
    if (mode === 'mentor') setTimeout(mentorBetWisdom, 2200);
    if ((mode === 'counting' || mode === 'casino') && roundCounter % settings.quizFreq === 0) openCountQuiz();
  }

  function openCountQuiz() {
    quizRcGuess = 0; quizTcGuess = 0;
    $('quiz-rc-val').textContent = '0';
    $('quiz-tc-val').textContent = '0';
    $('quiz-decks-hint').textContent = decksRemaining().toFixed(1);
    $('quiz-feedback').classList.add('hidden');
    $('btn-submit-quiz').textContent = 'Confirmar Respuesta';
    $('btn-submit-quiz').dataset.done = '0';
    $('quiz-modal').classList.remove('hidden');
  }

  function startDrill() {
    if (drillTimer) { clearInterval(drillTimer); drillTimer = null; $('btn-start-drill').textContent = 'Iniciar Drill'; return; }
    const total = parseInt($('drill-count').value, 10);
    const pairMode = parseInt($('drill-pair-mode').value, 10);
    const speed = parseInt($('drill-speed').value, 10);

    drillDeck = BJEngine.createShoe(Math.ceil(total / 52)).slice(0, total);
    drillIdx = 0; drillRC = 0; drillGuess = 0;
    drillStartMs = performance.now();

    $('drill-answer-box').classList.add('hidden');
    $('drill-result-box').classList.add('hidden');
    $('drill-guess-val').textContent = '0';
    $('btn-start-drill').textContent = 'Detener Drill';

    const step = () => {
      if (drillIdx >= drillDeck.length) {
        clearInterval(drillTimer); drillTimer = null;
        $('btn-start-drill').textContent = 'Iniciar Drill';
        $('drill-stage').innerHTML = '<div class="drill-placeholder">Serie completada. Ingresa tu conteo abajo.</div>';
        $('drill-answer-box').classList.remove('hidden');
        return;
      }
      const batch = drillDeck.slice(drillIdx, drillIdx + pairMode);
      drillIdx += batch.length;
      const stage = $('drill-stage');
      stage.innerHTML = '';
      batch.forEach((c) => { drillRC += c.hilo; stage.appendChild(renderCard(c)); });
      playTone('card');
      $('drill-progress-text').textContent = `${drillIdx} / ${drillDeck.length} cartas`;
      $('drill-bar').style.width = `${Math.round((drillIdx / drillDeck.length) * 100)}%`;
      $('drill-live-rc').textContent = mode === 'strategy' ? `RC: ${drillRC}` : 'RC oculto';
    };
    step();
    drillTimer = setInterval(step, speed);
  }

  function renderStats() {
    const { mastery, currentRank, nextRank } = BJEngine.calculateMastery(stats);
    $('stats-rank-name').textContent = currentRank.name;
    $('stats-mastery').textContent = `${mastery}% Maestría`;
    $('rank-progress-bar').style.width = `${mastery}%`;
    $('stats-next-rank').textContent = nextRank
      ? `Siguiente rango: ${nextRank.name} (${nextRank.minMastery}% maestría y ${nextRank.minHands} manos — llevas ${stats.handsPlayed})`
      : 'Has alcanzado el rango máximo de Maestro MIT.';

    const pct = (ok, tot) => (tot > 0 ? `${Math.round((ok / tot) * 100)}%` : '0%');
    $('kpi-strategy').textContent = pct(stats.stratOk, stats.stratTotal);
    $('kpi-strategy-sub').textContent = `${stats.stratOk} / ${stats.stratTotal} jugadas`;
    $('kpi-counting').textContent = pct(stats.countOk, stats.countTotal);
    $('kpi-counting-sub').textContent = `${stats.countOk} / ${stats.countTotal} exámenes`;
    $('kpi-betting').textContent = pct(stats.betOk, stats.betTotal);
    $('kpi-betting-sub').textContent = `${stats.betOk} / ${stats.betTotal} rondas`;

    const avgMs = stats.reactionCount > 0 ? Math.round(stats.reactionMsSum / stats.reactionCount) : 0;
    $('kpi-speed').textContent = avgMs > 0 ? `${(avgMs / 1000).toFixed(2)}s` : '—';
    $('kpi-speed-sub').textContent = stats.bestDrillCps > 0 ? `Mejor Drill: ${stats.bestDrillCps} c/s` : 'Haz un Drill';

    $('stats-breakdown').innerHTML = `
      <div class="breakdown-item"><span>Manos Duras</span><strong>${pct(stats.hardOk, stats.hardTotal)} (${stats.hardOk}/${stats.hardTotal})</strong></div>
      <div class="breakdown-item"><span>Manos Suaves (As)</span><strong>${pct(stats.softOk, stats.softTotal)} (${stats.softOk}/${stats.softTotal})</strong></div>
      <div class="breakdown-item"><span>Pares (Dividir)</span><strong>${pct(stats.pairOk, stats.pairTotal)} (${stats.pairOk}/${stats.pairTotal})</strong></div>
    `;

    const mList = $('mistakes-list');
    mList.innerHTML = stats.mistakes.length === 0
      ? '<div class="muted">Sin errores recientes. Excelente precisión.</div>'
      : stats.mistakes.map((m) => `<div class="mistake-item"><div><strong>${m.hand}</strong><br/><span class="muted small">Elegiste ${m.picked} → Correcto: <strong>${m.correct}</strong></span></div></div>`).join('');
  }

  function renderChart() {
    const view = document.querySelector('.chart-view-btn.active')?.dataset.view || 'strategy';
    const type = document.querySelector('.chart-type-btn.active')?.dataset.type || 'hard';
    const container = $('chart-container');

    $('chart-type-bar').classList.toggle('hidden', view === 'i18');
    $('chart-legend').classList.toggle('hidden', view !== 'strategy');

    if (view === 'i18') {
      container.innerHTML = BJEngine.ILLUSTRIOUS_18.map((d) => `
        <div class="mistake-item"><div><strong>${d.hand}</strong> <span class="bet-advice">${d.cond}</span><br/><span class="small" style="color:#86efac;">${d.play}</span> — <span class="muted small">${d.reason}</span></div></div>
      `).join('');
      return;
    }

    const cols = ['2','3','4','5','6','7','8','9','10','A'];
    let table, rows, prefix;
    if (type === 'hard') { table = BJEngine.HARD_TABLE; rows = [17,16,15,14,13,12,11,10,9,8]; prefix = 'H'; }
    else if (type === 'soft') { table = BJEngine.SOFT_TABLE; rows = [20,19,18,17,16,15,14,13]; prefix = 'S'; }
    else { table = BJEngine.PAIR_TABLE; rows = ['A','10','9','8','7','6','5','4','3','2']; prefix = 'P'; }

    let html = '<table class="strategy-table"><thead><tr><th>Mano</th>' + cols.map((c) => `<th>${c}</th>`).join('') + '</tr></thead><tbody>';
    rows.forEach((r) => {
      const label = type === 'pair' ? `${r},${r}` : (type === 'soft' ? `A,${r - 11}` : r);
      html += `<tr><th>${label}</th>`;
      table[r].forEach((code, idx) => {
        const up = cols[idx];
        const cellKey = `${prefix}_${r}_${up}`;
        if (view === 'strategy') {
          const disp = code === 'Ds' ? 'D' : (code === 'H' ? 'P' : (code === 'P' ? 'Y' : code));
          const cls = code === 'Ds' ? 'D' : code;
          html += `<td class="cell-${cls}">${disp}</td>`;
        } else {
          const stat = stats.cells[cellKey];
          if (!stat || stat.total === 0) html += `<td class="hm-none">·</td>`;
          else {
            const p = Math.round((stat.ok / stat.total) * 100);
            const cls = p >= 85 ? 'hm-good' : (p >= 60 ? 'hm-mid' : 'hm-bad');
            html += `<td class="${cls}">${p}%</td>`;
          }
        }
      });
      html += '</tr>';
    });
    html += '</tbody></table>';
    container.innerHTML = html;
  }

  function bindEvents() {
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        $(`tab-${btn.dataset.tab}`).classList.add('active');
        if (btn.dataset.tab === 'stats') renderStats();
        if (btn.dataset.tab === 'chart') renderChart();
      });
    });

    document.querySelectorAll('.lesson-header').forEach((hdr) => {
      hdr.addEventListener('click', () => hdr.closest('.lesson-card').classList.toggle('open'));
    });

    document.querySelectorAll('.btn-complete-lesson').forEach((btn) => {
      btn.addEventListener('click', () => {
        const num = btn.dataset.lesson;
        completedLessons[num] = true;
        saveState(); renderLessons(); playTone('win');
        const nextCard = document.querySelector(`.lesson-card[data-lesson="${Number(num) + 1}"]`);
        document.querySelector(`.lesson-card[data-lesson="${num}"]`).classList.remove('open');
        if (nextCard) nextCard.classList.add('open');
      });
    });

    document.querySelectorAll('.hilo-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!hiloCard) return;
        const guess = parseInt(btn.dataset.val, 10);
        const fb = $('hilo-feedback');
        if (guess === hiloCard.hilo) {
          hiloStreak++; playTone('win');
          fb.innerHTML = `<span style="color:#86efac;">Correcto: ${hiloCard.rank} vale ${hiloCard.hilo > 0 ? '+1' : hiloCard.hilo}</span>`;
        } else {
          hiloStreak = 0; playTone('error');
          fb.innerHTML = `<span style="color:#fca5a5;">Error: ${hiloCard.rank} vale ${hiloCard.hilo > 0 ? '+1' : hiloCard.hilo}</span>`;
        }
        $('hilo-streak').textContent = hiloStreak;
        setTimeout(nextHiloCard, 480);
      });
    });

    document.querySelectorAll('.tc-rc-adj').forEach((b) => b.addEventListener('click', () => { simRC = Math.max(-16, Math.min(20, simRC + Number(b.dataset.d))); updateTcSimulator(); }));
    document.querySelectorAll('.tc-deck-adj').forEach((b) => b.addEventListener('click', () => { simDecks = Math.max(0.5, Math.min(6, simDecks + Number(b.dataset.d))); updateTcSimulator(); }));
    $('btn-go-table').addEventListener('click', () => document.querySelector('.nav-btn[data-tab="table"]').click());

    document.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (roundActive) return;
        document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        mode = btn.dataset.mode;
        practiceWeaknessMode = false;
        renderMentorStrip();
        updateHUD();
        if (mode === 'mentor') mentorBetWisdom();
        else setCoach(`Modo <strong>${btn.textContent}</strong> activo. Toca <strong>REPARTIR MANO</strong>.`, 'neutral');
      });
    });

    $('count-hud').addEventListener('click', () => { countHidden = !countHidden; updateHUD(); });
    $('btn-reshuffle').addEventListener('click', () => { if (!roundActive) { initShoe(); setCoach('Zapato barajado manualmente (RC = 0).', 'neutral'); } });

    document.querySelectorAll('.chip').forEach((ch) => ch.addEventListener('click', () => {
      playTone('chip');
      currentBet = Math.min(2000, currentBet + parseInt(ch.dataset.val, 10));
      updateHUD();
    }));

    $('btn-clear-bet').addEventListener('click', () => { currentBet = 5; updateHUD(); });
    $('btn-deal').addEventListener('click', startRound);

    $('btn-hit').addEventListener('click', () => handleAction('H'));
    $('btn-stand').addEventListener('click', () => handleAction('S'));
    $('btn-double').addEventListener('click', () => handleAction('D'));
    $('btn-split').addEventListener('click', () => handleAction('P'));
    $('btn-surrender').addEventListener('click', () => handleAction('R'));
    $('btn-hint').addEventListener('click', () => {
      const h = hands[activeHandIdx];
      const opt = BJEngine.getOptimalPlay(h.cards, dealerCards[0], {
        canDouble: h.cards.length === 2 && (!h.isSplit || settings.das),
        canSplit: h.cards.length === 2 && hands.length < 3 && h.cards[0].val === h.cards[1].val,
        canSurrender: settings.surrender && h.cards.length === 2 && !h.isSplit,
        h17: settings.h17, das: settings.das,
        useDeviations: mode !== 'strategy' && settings.deviations,
        trueCount: trueCount()
      });
      setCoach(`Pista: Lo mejor es <strong>${opt.label}</strong>. ${opt.reason}`, 'warn');
    });

    const resolveInsurance = (took) => {
      $('insurance-panel').classList.add('hidden');
      const shouldTake = trueCount() >= 3;
      const insBet = Math.floor(hands[0].bet / 2);
      if (took) stats.bankroll -= insBet;
      if (took === shouldTake) setCoach(shouldTake ? 'Bien: con TC ≥ +3 el seguro tiene valor positivo.' : 'Correcto: sin TC ≥ +3 no tomes seguro.', 'good');
      else setCoach(shouldTake ? 'Con TC ≥ +3 sí convenía tomar seguro.' : 'Error: con TC < +3 nunca tomes seguro.', 'bad');

      if (BJEngine.evaluateHand(dealerCards).isBlackjack) { if (took) stats.bankroll += insBet * 3; finishDealerAndSettle(); }
      else showActionPanel();
    };
    $('btn-ins-yes').addEventListener('click', () => resolveInsurance(true));
    $('btn-ins-no').addEventListener('click', () => resolveInsurance(false));

    document.querySelectorAll('.q-rc').forEach((b) => b.addEventListener('click', () => { quizRcGuess += parseInt(b.dataset.delta, 10); $('quiz-rc-val').textContent = quizRcGuess; }));
    document.querySelectorAll('.q-tc').forEach((b) => b.addEventListener('click', () => { quizTcGuess += parseInt(b.dataset.delta, 10); $('quiz-tc-val').textContent = quizTcGuess; }));
    $('btn-submit-quiz').addEventListener('click', () => {
      const btn = $('btn-submit-quiz');
      if (btn.dataset.done === '1') { $('quiz-modal').classList.add('hidden'); return; }
      const realRC = runningCount, realTC = Math.round(trueCount());
      const okRC = quizRcGuess === realRC, okTC = Math.abs(quizTcGuess - realTC) <= 1;
      stats.countTotal++; if (okRC && okTC) stats.countOk++;
      saveState(); renderStats();
      const fb = $('quiz-feedback'); fb.classList.remove('hidden');
      fb.innerHTML = okRC && okTC
        ? `<strong>Excelente:</strong> RC real <strong>${realRC}</strong> • TC real <strong>${trueCount().toFixed(1)}</strong>`
        : `Dijiste RC ${quizRcGuess} / TC ${quizTcGuess}. El real era <strong>RC ${realRC} / TC ${trueCount().toFixed(1)}</strong>.`;
      if (!okRC || !okTC) playTone('error');
      btn.textContent = 'Seguir Entrenando'; btn.dataset.done = '1';
    });

    $('btn-start-drill').addEventListener('click', startDrill);
    $('drill-minus-5').addEventListener('click', () => { drillGuess -= 5; $('drill-guess-val').textContent = drillGuess; });
    $('drill-minus-1').addEventListener('click', () => { drillGuess -= 1; $('drill-guess-val').textContent = drillGuess; });
    $('drill-plus-1').addEventListener('click', () => { drillGuess += 1; $('drill-guess-val').textContent = drillGuess; });
    $('drill-plus-5').addEventListener('click', () => { drillGuess += 5; $('drill-guess-val').textContent = drillGuess; });
    $('btn-dril
