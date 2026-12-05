(() => {
  const K_SET = 'bjpro_settings_v1', K_STAT = 'bjpro_stats_v1', K_LES = 'bjpro_lessons_v1';
  let settings = loadJSON(K_SET, BJEngine.DEFAULT_SETTINGS);
  let stats = loadJSON(K_STAT, BJEngine.DEFAULT_STATS);
  let completedLessons = loadJSON(K_LES, {});

  let shoe = [], runningCount = 0, mode = 'mentor', countHidden = false, currentBet = 25;
  let hands = [], activeHandIdx = 0, dealerCards = [], roundActive = false, roundCounter = 0;
  let roundCardsLog = [], decisionStart = 0, practiceWeaknessMode = false;
  let dailyChallenge = false, dailyHandsLeft = 0, dailyNet = 0;

  let hiloCard = null, hiloStreak = 0, simRC = 6, simDecks = 3.0;
  let drillTimer = null, drillDeck = [], drillIdx = 0, drillRC = 0, drillGuess = 0, drillStartMs = 0;
  let quizRcGuess = 0, quizTcGuess = 0, audioCtx = null;

  const ICONS = {
    ok: '<svg class="svg-icon sm" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>',
    err: '<svg class="svg-icon sm" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    warn: '<svg class="svg-icon sm" viewBox="0 0 24 24"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.6L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z"/></svg>',
    info: '<svg class="svg-icon sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>'
  };

  const $ = (id) => document.getElementById(id);

  function loadJSON(key, fb) {
    try {
      const r = localStorage.getItem(key);
      return r ? { ...structuredClone(fb), ...JSON.parse(r) } : structuredClone(fb);
    } catch { return structuredClone(fb); }
  }

  function saveState() {
    localStorage.setItem(K_SET, JSON.stringify(settings));
    localStorage.setItem(K_STAT, JSON.stringify(stats));
    localStorage.setItem(K_LES, JSON.stringify(completedLessons));
  }

  function playTone(type) {
    if (!settings.sound) return;
    try {
      if (navigator.vibrate) {
        if (type === 'error') navigator.vibrate([45, 35, 45]);
        else if (type === 'card') navigator.vibrate(10);
      }
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.connect(gain); gain.connect(audioCtx.destination);
      const t = audioCtx.currentTime;
      if (type === 'card') {
        osc.frequency.setValueAtTime(520, t); osc.frequency.exponentialRampToValueAtTime(220, t + 0.04);
        gain.gain.setValueAtTime(0.06, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        osc.start(t); osc.stop(t + 0.05);
      } else if (type === 'chip') {
        osc.frequency.setValueAtTime(1400, t);
        gain.gain.setValueAtTime(0.05, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.start(t); osc.stop(t + 0.07);
      } else if (type === 'win') {
        osc.frequency.setValueAtTime(587, t); osc.frequency.setValueAtTime(880, t + 0.08);
        gain.gain.setValueAtTime(0.08, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.start(t); osc.stop(t + 0.24);
      } else if (type === 'error') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(180, t);
        gain.gain.setValueAtTime(0.07, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.start(t); osc.stop(t + 0.2);
      }
    } catch {}
  }

  function init() {
    const dayInfo = BJGamify.checkDayRollover();
    BJGamify.applyTheme(BJGamify.data().activeTheme);
    initShoe(); bindEvents(); syncSettingsUI(); renderLessons();
    nextHiloCard(); updateTcSimulator(); updateHUD(); renderStats(); renderChart();
    if (dayInfo.shieldUsed) setCoach(`<strong>Escudo Activado:</strong> Protegiste tu racha de ${dayInfo.streak} días.`, 'good');
    else mentorBetWisdom();
    registerSW();
  }

  function initShoe(seeded = false) {
    shoe = seeded ? BJGamify.createSeededShoe(settings.decks) : BJEngine.createShoe(settings.decks);
    runningCount = 0; roundCardsLog = [];
    renderMentorStrip(); updateShoeUI();
  }

  const decksRemaining = () => Math.max(0.5, shoe.length / 52);
  const trueCount = () => runningCount / decksRemaining();

  function drawCard(counted = true, owner = '') {
    if (shoe.length === 0) initShoe(dailyChallenge);
    const c = shoe.pop();
    if (counted) {
      runningCount += c.hilo;
      if (owner) roundCardsLog.push({ owner, rank: c.rank, hilo: c.hilo });
    }
    playTone('card'); updateShoeUI(); updateHUD(); renderMentorStrip();
    return c;
  }

  function renderMentorStrip() {
    const strip = $('mentor-strip');
    if (mode !== 'mentor' || roundCardsLog.length === 0) { strip.classList.add('hidden'); return; }
    strip.classList.remove('hidden');
    let delta = 0;
    const tags = roundCardsLog.map((c) => {
      delta += c.hilo;
      const cls = c.hilo > 0 ? 'm-pos' : c.hilo < 0 ? 'm-neg' : 'm-neu';
      return `<span class="m-tag ${cls}">${c.rank} (${c.hilo > 0 ? '+1' : c.hilo})</span>`;
    }).join('');
    strip.innerHTML = `<span class="muted small">Conteo:</span> ${tags} <span class="m-sum">Ronda ${delta >= 0 ? '+' + delta : delta} → RC ${runningCount >= 0 ? '+' + runningCount : runningCount}</span>`;
  }

  function mentorBetWisdom() {
    if (mode !== 'mentor' || roundActive || dailyChallenge) return;
    const tc = trueCount(), sug = BJEngine.getSuggestedBet(tc, 25);
    if (tc < 1.5) setCoach(`<strong>Maestro (Apuesta):</strong> TC en <strong>${tc.toFixed(1)}</strong>. Apuesta el mínimo (<strong>$25</strong>) para cuidar tu banca.`, 'neutral');
    else if (tc < 3) setCoach(`<strong>Maestro (Ventaja):</strong> TC subió a <strong>+${tc.toFixed(1)}</strong>. Sube tu apuesta a <strong>$${sug}</strong>.`, 'warn');
    else setCoach(`<strong>Maestro (Zapato Caliente):</strong> TC <strong>+${tc.toFixed(1)}</strong>. Sobran 10 y Ases: apuesta fuerte (<strong>$${sug}</strong>).`, 'good');
  }

  function mentorHandThought() {
    if (mode !== 'mentor') return;
    const h = hands[activeHandIdx], up = BJEngine.dealerUpKey(dealerCards[0]), assumed = dealerCards[0].val + 10;
    if (h.cards.length === 2 && h.cards[0].val === h.cards[1].val) {
      setCoach(`<strong>Maestro:</strong> Par de <strong>${h.cards[0].rank}-${h.cards[1].rank}</strong> vs <strong>${up}</strong>. Piensa si dividir mejora manos débiles o rompe una ya ganadora.`, 'neutral');
    } else if (['2','3','4','5','6'].includes(up)) {
      setCoach(`<strong>Maestro:</strong> Crupier muestra <strong>${up}</strong> (carta débil; asume <strong>${assumed}</strong> abajo). Evita pasarte con 12+.`, 'neutral');
    } else {
      setCoach(`<strong>Maestro:</strong> Crupier muestra <strong>${up}</strong> (carta fuerte; asume <strong>${assumed}</strong> abajo). Pide si tienes mano baja.`, 'neutral');
    }
  }

  function drawWeaknessPairIfNeeded() {
    if (dailyChallenge || (mode !== 'strategy' && mode !== 'mentor') || (!settings.spaced && !practiceWeaknessMode)) return null;
    const entries = Object.entries(stats.cells).filter(([, v]) => v.total >= 2 && (v.ok / v.total) < 0.75);
    if (entries.length === 0 || (!practiceWeaknessMode && Math.random() > 0.4)) return null;
    entries.sort((a, b) => (a[1].ok / a[1].total) - (b[1].ok / b[1].total));
    const [type, pVal, dUp] = entries[Math.floor(Math.random() * Math.min(4, entries.length))][0].split('_');
    const take = (pred, owner) => {
      const i = shoe.findIndex(pred);
      if (i === -1) return drawCard(true, owner);
      const [c] = shoe.splice(i, 1); runningCount += c.hilo;
      roundCardsLog.push({ owner, rank: c.rank, hilo: c.hilo });
      return c;
    };
    const dCard = take((c) => BJEngine.dealerUpKey(c) === dUp, 'Crupier');
    let p1, p2;
    if (type === 'P') {
      p1 = take((c) => (pVal === 'A' ? c.rank === 'A' : String(c.val) === pVal), 'Tú');
      p2 = take((c) => (pVal === 'A' ? c.rank === 'A' : String(c.val) === pVal), 'Tú');
    } else if (type === 'S') {
      p1 = take((c) => c.rank === 'A', 'Tú'); p2 = take((c) => c.val === parseInt(pVal, 10) - 11, 'Tú');
    } else {
      const sum = parseInt(pVal, 10), f = Math.min(10, Math.max(2, Math.floor(sum / 2)));
      p1 = take((c) => c.val === f && c.rank !== 'A', 'Tú'); p2 = take((c) => c.val === (sum - f) && c.rank !== 'A', 'Tú');
    }
    renderMentorStrip();
    return { p1, p2, dCard };
  }

  function updateShoeUI() {
    $('cards-left').textContent = shoe.length;
    $('decks-remaining').textContent = decksRemaining().toFixed(1);
    $('shoe-fill').style.width = `${Math.round((shoe.length / (settings.decks * 52)) * 100)}%`;
    $('cut-marker').style.left = `${Math.round((1 - settings.penetration) * 100)}%`;
    $('rules-summary').textContent = `${settings.decks}M • ${settings.h17 ? 'H17' : 'S17'} • ${settings.das ? 'DAS' : 'NoDAS'}`;
  }

  function updateHUD() {
    const g = BJGamify.data();
    $('rank-badge').textContent = BJEngine.calculateMastery(stats).currentRank.name;
    $('streak-val').textContent = `${g.streak}d`;
    $('bankroll-display').textContent = `$${stats.bankroll.toLocaleString()}`;
    const hide = countHidden || mode === 'casino';
    $('count-display').textContent = hide ? 'Oculto' : `${runningCount >= 0 ? '+' : ''}${runningCount} / ${trueCount().toFixed(1)}`;
    $('current-bet-display').textContent = `$${currentBet}`;
    const sug = BJEngine.getSuggestedBet(trueCount(), 25);
    $('bet-advice-pill').textContent = mode === 'strategy' ? 'Modo Estrategia' : (hide ? 'Apuesta según TC' : `Sugerido: $${sug}`);

    const cp = $('combo-pill');
    cp.textContent = `Combo x${g.combo}`;
    cp.classList.toggle('hot', g.combo >= 3);
    const quests = BJGamify.getQuests();
    const pending = quests.find((q) => !q.done);
    $('mini-quest-text').textContent = BJGamify.canOpenChest()
      ? 'Cofre listo en Progreso'
      : (pending ? `Misión: ${pending.prog}/${pending.target}` : 'Misiones listas hoy');
    $('btn-daily-challenge').textContent = dailyChallenge ? `Reto: ${dailyHandsLeft} rest.` : 'Reto Hoy';
  }

  function setCoach(msg, tone = 'neutral') {
    const el = $('coach-banner');
    el.className = `coach-banner ${tone}`;
    const icon = tone === 'good' ? ICONS.ok : tone === 'bad' ? ICONS.err : tone === 'warn' ? ICONS.warn : ICONS.info;
    el.innerHTML = `<span>${icon}</span><div>${msg}</div>`;
  }

  function renderCard(c, hidden = false) {
    const d = document.createElement('div');
    if (hidden) { d.className = 'playing-card back'; return d; }
    d.className = `playing-card ${c.red ? 'red' : ''}`;
    d.innerHTML = `<span class="card-corner">${c.rank}</span><span class="card-suit">${c.suit}</span><span class="card-corner bottom">${c.rank}</span>`;
    return d;
  }

  function renderTable(revealDealer = false) {
    const dBox = $('dealer-cards'); dBox.innerHTML = '';
    dealerCards.forEach((c, i) => dBox.appendChild(renderCard(c, i === 1 && !revealDealer)));
    $('dealer-score').textContent = dealerCards.length === 0 ? '—' : (revealDealer ? BJEngine.evaluateHand(dealerCards).total : dealerCards[0].val);
    const pWrap = $('player-hands'); pWrap.innerHTML = '';
    hands.forEach((h, i) => {
      const box = document.createElement('div');
      box.className = `player-hand-box ${roundActive && i === activeHandIdx ? 'active-hand' : ''}`;
      const ev = BJEngine.evaluateHand(h.cards);
      box.innerHTML = `<div class="zone-header"><span>${hands.length > 1 ? `MANO ${i + 1}` : 'TU MANO'} ($${h.bet})</span><span class="score-badge">${h.resultText || `${ev.total}${ev.isSoft ? 's' : ''}`}</span></div><div class="cards-row"></div>`;
      const row = box.querySelector('.cards-row');
      h.cards.forEach((c) => row.appendChild(renderCard(c)));
      pWrap.appendChild(box);
    });
  }

  function renderLessons() {
    let done = 0;
    for (let i = 1; i <= 6; i++) {
      const card = document.querySelector(`.lesson-card[data-lesson="${i}"]`), badge = $(`lstatus-${i}`);
      if (!card || !badge) continue;
      const ok = !!completedLessons[i]; if (ok) done++;
      card.classList.toggle('done', ok); badge.textContent = ok ? 'Completada' : 'Pendiente';
    }
    $('lessons-progress-text').textContent = `${done} / 6 listas`;
    $('lessons-progress-bar').style.width = `${Math.round((done / 6) * 100)}%`;
  }

  function nextHiloCard() {
    hiloCard = BJEngine.createShoe(1)[0];
    const slot = $('hilo-card-slot'); slot.innerHTML = ''; slot.appendChild(renderCard(hiloCard));
  }

  function updateTcSimulator() {
    const tc = simRC / simDecks;
    $('tc-sim-rc').textContent = `${simRC >= 0 ? '+' : ''}${simRC}`;
    $('tc-sim-decks').textContent = simDecks.toFixed(1);
    $('tc-sim-result').textContent = `${tc >= 0 ? '+' : ''}${tc.toFixed(1)}`;
    $('tc-sim-bet').textContent = `$${BJEngine.getSuggestedBet(tc, 25)}`;
  }

  function startRound() {
    if (!dailyChallenge && shoe.length < Math.max(20, settings.decks * 52 * (1 - settings.penetration))) {
      initShoe(false); setCoach('Carta de corte alcanzada: zapato recién barajado (RC = 0).', 'warn');
    }
    if (currentBet > stats.bankroll) stats.bankroll = Math.max(stats.bankroll, 1000);
    if (mode !== 'strategy') {
      const sug = BJEngine.getSuggestedBet(trueCount(), 25);
      stats.betTotal++;
      if ((trueCount() < 1.5 && currentBet <= 25) || (trueCount() >= 1.5 && currentBet >= sug * 0.65 && currentBet <= sug * 1.5)) stats.betOk++;
    }

    stats.bankroll -= currentBet; roundActive = true; activeHandIdx = 0; roundCardsLog = [];
    const rigged = drawWeaknessPairIfNeeded();
    let p1, p2, d1, d2;
    if (rigged) { p1 = rigged.p1; p2 = rigged.p2; d1 = rigged.dCard; d2 = drawCard(false); }
    else { p1 = drawCard(true, 'Tú'); d1 = drawCard(true, 'Crupier'); p2 = drawCard(true, 'Tú'); d2 = drawCard(false); }

    hands = [{ cards: [p1, p2], bet: currentBet, doubled: false, isSplit: false, done: false, resultText: '' }];
    dealerCards = [d1, d2];
    $('betting-panel').classList.add('hidden');
    renderTable(false); updateHUD();

    const pEv = BJEngine.evaluateHand(hands[0].cards), dEv = BJEngine.evaluateHand(dealerCards);
    if (d1.rank === 'A' && mode !== 'strategy' && !pEv.isBlackjack) {
      $('insurance-panel').classList.remove('hidden'); $('action-panel').classList.add('hidden');
      if (mode === 'mentor') setCoach('<strong>Maestro:</strong> El crupier muestra As. Solo toma seguro si el TC es <strong>+3 o mayor</strong>.', 'warn');
      return;
    }
    if (pEv.isBlackjack || dEv.isBlackjack) { finishDealerAndSettle(); return; }
    showActionPanel();
    if (mode === 'mentor') mentorHandThought();
    else if (mode === 'strategy') setCoach(practiceWeaknessMode ? 'Repaso de debilidad detectada.' : 'Elige la jugada óptima.', 'neutral');
    else setCoach('Juega tu mano y mantén el conteo.', 'neutral');
  }

  function showActionPanel() {
    const h = hands[activeHandIdx];
    $('btn-double').disabled = !(h.cards.length === 2 && stats.bankroll >= h.bet && (!h.isSplit || settings.das));
    $('btn-split').disabled = !(h.cards.length === 2 && hands.length < 3 && h.cards[0].val === h.cards[1].val && stats.bankroll >= h.bet);
    $('btn-surrender').disabled = !(settings.surrender && h.cards.length === 2 && !h.isSplit);
    $('btn-hint').classList.toggle('hidden', mode === 'casino');
    $('action-panel').classList.remove('hidden');
    decisionStart = performance.now();
  }

  function evaluatePlayerDecision(code) {
    const h = hands[activeHandIdx];
    const opt = BJEngine.getOptimalPlay(h.cards, dealerCards[0], {
      canDouble: h.cards.length === 2 && (!h.isSplit || settings.das),
      canSplit: h.cards.length === 2 && hands.length < 3 && h.cards[0].val === h.cards[1].val,
      canSurrender: settings.surrender && h.cards.length === 2 && !h.isSplit,
      h17: settings.h17, das: settings.das,
      useDeviations: mode !== 'strategy' && settings.deviations, trueCount: trueCount()
    });
    stats.reactionMsSum += Math.min(15000, Math.round(performance.now() - decisionStart));
    stats.reactionCount++; stats.stratTotal++;
    if (opt.cat === 'hard') stats.hardTotal++; else if (opt.cat === 'soft') stats.softTotal++; else stats.pairTotal++;
    if (!stats.cells[opt.cellKey]) stats.cells[opt.cellKey] = { ok: 0, total: 0 };
    stats.cells[opt.cellKey].total++;

    if (code === opt.code) {
      stats.stratOk++; stats.cells[opt.cellKey].ok++;
      if (opt.cat === 'hard') stats.hardOk++; else if (opt.cat === 'soft') stats.softOk++; else stats.pairOk++;
      const res = BJGamify.recordOptimalMove();
      if (res.bonusChips > 0) {
        stats.bankroll += res.bonusChips;
        playTone('win');
        setCoach(`<strong>Combo x${res.combo} (+$${res.bonusChips} bono):</strong> ${opt.reason}`, 'good');
      } else if (mode !== 'casino') {
        setCoach(`<strong>Óptimo (${opt.label}):</strong> ${opt.reason}`, 'good');
      }
    } else {
      playTone('error');
      BJGamify.resetCombo();
      const names = { H: 'Pedir', S: 'Plantarse', D: 'Doblar', P: 'Dividir', R: 'Rendirse' };
      const ev = BJEngine.evaluateHand(h.cards);
      stats.mistakes.unshift({ hand: `${ev.isSoft ? 'Suave ' : ''}${ev.total} vs ${BJEngine.dealerUpKey(dealerCards[0])}`, picked: names[code], correct: opt.label });
      stats.mistakes = stats.mistakes.slice(0, 15);
      if (mode !== 'casino') setCoach(`Elegiste <strong>${names[code]}</strong>, pero debías <strong>${opt.label}</strong>. ${opt.reason}`, 'bad');
    }
    saveState(); updateHUD();
  }

  function handleAction(code) {
    if (!roundActive) return;
    evaluatePlayerDecision(code);
    const h = hands[activeHandIdx];
    if (code === 'H') {
      h.cards.push(drawCard(true, 'Tú'));
      const ev = BJEngine.evaluateHand(h.cards);
      if (ev.isBust || ev.total === 21) { h.done = true; advanceHand(); } else { renderTable(false); showActionPanel(); }
    } else if (code === 'S') { h.done = true; advanceHand(); }
    else if (code === 'D') { stats.bankroll -= h.bet; h.bet *= 2; h.cards.push(drawCard(true, 'Tú')); h.done = true; advanceHand(); }
    else if (code === 'P') {
      stats.bankroll -= h.bet; h.isSplit = true;
      const nh = { cards: [h.cards.pop(), drawCard(true, 'Tú')], bet: h.bet, isSplit: true, done: false, resultText: '' };
      h.cards.push(drawCard(true, 'Tú')); hands.splice(activeHandIdx + 1, 0, nh);
      renderTable(false); showActionPanel();
    } else if (code === 'R') { stats.bankroll += Math.floor(h.bet / 2); h.resultText = 'Rendido'; h.done = true; h.surrendered = true; advanceHand(); }
  }

  function advanceHand() {
    while (activeHandIdx < hands.length && hands[activeHandIdx].done) activeHandIdx++;
    if (activeHandIdx < hands.length) { renderTable(false); showActionPanel(); } else finishDealerAndSettle();
  }

  function finishDealerAndSettle() {
    $('action-panel').classList.add('hidden');
    if (dealerCards[1]) {
      runningCount += dealerCards[1].hilo;
      roundCardsLog.push({ owner: 'Crupier', rank: dealerCards[1].rank, hilo: dealerCards[1].hilo });
      renderMentorStrip();
    }
    if (hands.some((h) => !h.surrendered && !BJEngine.evaluateHand(h.cards).isBust && !BJEngine.evaluateHand(h.cards).isBlackjack)) {
      while (true) {
        const dEv = BJEngine.evaluateHand(dealerCards);
        if (dEv.total > 17 || (dEv.total === 17 && !(settings.h17 && dEv.isSoft))) break;
        dealerCards.push(drawCard(true, 'Crupier'));
      }
    }
    const dEv = BJEngine.evaluateHand(dealerCards);
    let net = 0;
    hands.forEach((h) => {
      if (h.surrendered) { net -= h.bet / 2; return; }
      const pEv = BJEngine.evaluateHand(h.cards), nat = pEv.isBlackjack && !h.isSplit;
      if (pEv.isBust) { h.resultText = `Pasado (${pEv.total})`; net -= h.bet; }
      else if (nat && !dEv.isBlackjack) { stats.bankroll += Math.round(h.bet * 2.5); h.resultText = 'BLACKJACK'; net += h.bet * 1.5; }
      else if (dEv.isBlackjack && !nat) { h.resultText = 'Dealer BJ'; net -= h.bet; }
      else if (dEv.isBust || pEv.total > dEv.total) { stats.bankroll += h.bet * 2; h.resultText = `Ganas (${pEv.total})`; net += h.bet; }
      else if (pEv.total === dEv.total) { stats.bankroll += h.bet; h.resultText = `Empate (${pEv.total})`; }
      else { h.resultText = `Pierdes (${pEv.total})`; net -= h.bet; }
    });
    if (net > 0) playTone('win');
    roundActive = false; stats.handsPlayed++; roundCounter++;
    BJGamify.recordHandPlayed();

    if (dailyChallenge) {
      dailyNet += net;
      dailyHandsLeft -= 1;
      if (dailyHandsLeft <= 0) {
        dailyChallenge = false;
        BJGamify.saveDailyResult(dailyNet);
        setCoach(`<strong>Reto del Día Terminado:</strong> Resultado neto <strong>${dailyNet >= 0 ? '+' : ''}$${dailyNet}</strong>. ¡Compártelo en Progreso!`, 'good');
        initShoe(false);
      }
    }

    renderTable(true); updateHUD(); renderStats(); renderChart(); saveState();
    $('betting-panel').classList.remove('hidden');
    if (mode === 'mentor' && !dailyChallenge) setTimeout(mentorBetWisdom, 2200);
    if ((mode === 'counting' || mode === 'casino') && roundCounter % settings.quizFreq === 0) openCountQuiz();
  }

  function openCountQuiz() {
    quizRcGuess = 0; quizTcGuess = 0;
    $('quiz-rc-val').textContent = '0'; $('quiz-tc-val').textContent = '0';
    $('quiz-decks-hint').textContent = decksRemaining().toFixed(1);
    $('quiz-feedback').classList.add('hidden');
    $('btn-submit-quiz').textContent = 'Confirmar Respuesta'; $('btn-submit-quiz').dataset.done = '0';
    $('quiz-modal').classList.remove('hidden');
  }

  function startDrill() {
    if (drillTimer) { clearInterval(drillTimer); drillTimer = null; $('btn-start-drill').textContent = 'Iniciar Drill'; return; }
    const total = parseInt($('drill-count').value, 10), pairMode = parseInt($('drill-pair-mode').value, 10), speed = parseInt($('drill-speed').value, 10);
    drillDeck = BJEngine.createShoe(Math.ceil(total / 52)).slice(0, total);
    drillIdx = 0; drillRC = 0; drillGuess = 0; drillStartMs = performance.now();
    $('drill-answer-box').classList.add('hidden'); $('drill-result-box').classList.add('hidden');
    $('drill-guess-val').textContent = '0'; $('btn-start-drill').textContent = 'Detener Drill';

    const step = () => {
      if (drillIdx >= drillDeck.length) {
        clearInterval(drillTimer); drillTimer = null; $('btn-start-drill').textContent = 'Iniciar Drill';
        $('drill-stage').innerHTML = '<div class="drill-placeholder">Serie completada. Ingresa tu conteo abajo.</div>';
        $('drill-answer-box').classList.remove('hidden'); return;
      }
      const batch = drillDeck.slice(drillIdx, drillIdx + pairMode); drillIdx += batch.length;
      const stage = $('drill-stage'); stage.innerHTML = '';
      batch.forEach((c) => { drillRC += c.hilo; stage.appendChild(renderCard(c)); });
      playTone('card');
      $('drill-progress-text').textContent = `${drillIdx} / ${drillDeck.length} cartas`;
      $('drill-bar').style.width = `${Math.round((drillIdx / drillDeck.length) * 100)}%`;
      $('drill-live-rc').textContent = mode === 'strategy' ? `RC: ${drillRC}` : 'RC oculto';
    };
    step(); drillTimer = setInterval(step, speed);
  }

  function renderStats() {
    const { mastery, currentRank, nextRank } = BJEngine.calculateMastery(stats);
    const g = BJGamify.data();
    $('stats-rank-name').textContent = currentRank.name;
    $('stats-mastery').textContent = `${mastery}% Maestría`;
    $('rank-progress-bar').style.width = `${mastery}%`;
    $('stats-next-rank').textContent = nextRank ? `Siguiente: ${nextRank.name} (${nextRank.minMastery}% y ${nextRank.minHands} manos — llevas ${stats.handsPlayed})` : 'Rango máximo alcanzado.';
    $('stats-streak-info').textContent = `Racha: ${g.streak}d • Escudos: ${g.shields} • Mejor Combo: x${g.bestCombo}`;

    // Misiones y Cofre
    const quests = BJGamify.getQuests();
    $('quests-list').innerHTML = quests.map((q) => `
      <div class="breakdown-item">
        <span>${q.title}</span>
        <strong style="color:${q.done ? '#86efac' : '#d4af37'}">${q.prog}/${q.target}${q.done ? ' ✓' : ''}</strong>
      </div>
    `).join('');

    const chestBtn = $('btn-open-chest');
    if (g.chestOpenedToday) {
      chestBtn.textContent = 'Cofre Abierto Hoy'; chestBtn.disabled = true; chestBtn.classList.remove('btn-chest-ready');
    } else if (BJGamify.canOpenChest()) {
      chestBtn.textContent = 'Abrir Cofre'; chestBtn.disabled = false; chestBtn.classList.add('btn-chest-ready');
    } else {
      chestBtn.textContent = 'Cofre Bloqueado'; chestBtn.disabled = true; chestBtn.classList.remove('btn-chest-ready');
    }

    // Tapetes VIP
    $('themes-grid').innerHTML = Object.entries(BJGamify.THEMES).map(([id, t]) => {
      const unlocked = g.unlockedThemes.includes(id), active = g.activeTheme === id;
      const btnTxt = active ? 'En uso' : (unlocked ? 'Usar Tapete' : `Desbloquear ($${t.price})`);
      return `
        <div class="theme-card ${active ? 'active' : ''}">
          <div class="theme-swatch" style="background:${t.vars['--felt']};border-color:${t.vars['--felt-border']}"></div>
          <strong>${t.name}</strong>
          <button class="mini-btn ${active ? 'gold-outline' : ''} theme-pick-btn" data-id="${id}" ${active ? 'disabled' : ''}>${btnTxt}</button>
        </div>`;
    }).join('');

    document.querySelectorAll('.theme-pick-btn').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.id, th = BJGamify.THEMES[id], gd = BJGamify.data();
      if (gd.unlockedThemes.includes(id)) {
        BJGamify.applyTheme(id); renderStats(); playTone('chip');
      } else if (stats.bankroll >= th.price) {
        stats.bankroll -= th.price;
        gd.unlockedThemes.push(id);
        BJGamify.applyTheme(id);
        saveState(); updateHUD(); renderStats(); playTone('win');
      } else {
        playTone('error');
        alert(`Necesitas $${th.price} en tu banca para desbloquear "${th.name}". ¡Gana manos o abre Cofres!`);
      }
    }));

    const pct = (ok, tot) => (tot > 0 ? `${Math.round((ok / tot) * 100)}%` : '0%');
    $('kpi-strategy').textContent = pct(stats.stratOk, stats.stratTotal); $('kpi-strategy-sub').textContent = `${stats.stratOk} / ${stats.stratTotal} jugadas`;
    $('kpi-counting').textContent = pct(stats.countOk, stats.countTotal); $('kpi-counting-sub').textContent = `${stats.countOk} / ${stats.countTotal} exámenes`;
    $('kpi-betting').textContent = pct(stats.betOk, stats.betTotal); $('kpi-betting-sub').textContent = `${stats.betOk} / ${stats.betTotal} rondas`;
    const avgMs = stats.reactionCount > 0 ? Math.round(stats.reactionMsSum / stats.reactionCount) : 0;
    $('kpi-speed').textContent = avgMs > 0 ? `${(avgMs / 1000).toFixed(2)}s` : '—';
    $('kpi-speed-sub').textContent = stats.bestDrillCps > 0 ? `Mejor Drill: ${stats.bestDrillCps} c/s` : 'Haz un Drill';
    $('stats-breakdown').innerHTML = `
      <div class="breakdown-item"><span>Manos Duras</span><strong>${pct(stats.hardOk, stats.hardTotal)} (${stats.hardOk}/${stats.hardTotal})</strong></div>
      <div class="breakdown-item"><span>Manos Suaves (As)</span><strong>${pct(stats.softOk, stats.softTotal)} (${stats.softOk}/${stats.softTotal})</strong></div>
      <div class="breakdown-item"><span>Pares (Dividir)</span><strong>${pct(stats.pairOk, stats.pairTotal)} (${stats.pairOk}/${stats.pairTotal})</strong></div>`;
    $('mistakes-list').innerHTML = stats.mistakes.length === 0 ? '<div class="muted">Sin errores recientes.</div>'
      : stats.mistakes.map((m) => `<div class="mistake-item"><div><strong>${m.hand}</strong><br/><span class="muted small">Elegiste ${m.picked} → Correcto: <strong>${m.correct}</strong></span></div></div>`).join('');
  }

  function renderChart() {
    const view = document.querySelector('.chart-view-btn.active')?.dataset.view || 'strategy';
    const type = document.querySelector('.chart-type-btn.active')?.dataset.type || 'hard';
    const container = $('chart-container');
    $('chart-type-bar').classList.toggle('hidden', view === 'i18');
    $('chart-legend').classList.toggle('hidden', view !== 'strategy');
    if (view === 'i18') {
      container.innerHTML = BJEngine.ILLUSTRIOUS_18.map((d) => `<div class="mistake-item"><div><strong>${d.hand}</strong> <span class="bet-advice">${d.cond}</span><br/><span class="small" style="color:#86efac;">${d.play}</span> — <span class="muted small">${d.reason}</span></div></div>`).join('');
      return;
    }
    const cols = ['2','3','4','5','6','7','8','9','10','A'];
    let table, rows, prefix;
    if (type === 'hard') { table = BJEngine.HARD_TABLE; rows = [17,16,15,14,13,12,11,10,9,8]; prefix = 'H'; }
    else if (type === 'soft') { table = BJEngine.SOFT_TABLE; rows = [20,19,18,17,16,15,14,13]; prefix = 'S'; }
    else { table = BJEngine.PAIR_TABLE; rows = ['A','10','9','8','7','6','5','4','3','2']; prefix = 'P'; }
    let html = '<table class="strategy-table"><thead><tr><th>Mano</th>' + cols.map((c) => `<th>${c}</th>`).join('') + '</tr></thead><tbody>';
    rows.forEach((r) => {
      html += `<tr><th>${type === 'pair' ? `${r},${r}` : (type === 'soft' ? `A,${r - 11}` : r)}</th>`;
      table[r].forEach((code, idx) => {
        const key = `${prefix}_${r}_${cols[idx]}`;
        if (view === 'strategy') {
          const disp = code === 'Ds' ? 'D' : (code === 'H' ? 'P' : (code === 'P' ? 'Y' : code));
          html += `<td class="cell-${code === 'Ds' ? 'D' : code}">${disp}</td>`;
        } else {
          const st = stats.cells[key];
          if (!st || st.total === 0) html += '<td class="hm-none">·</td>';
          else { const p = Math.round((st.ok / st.total) * 100); html += `<td class="${p >= 85 ? 'hm-good' : (p >= 60 ? 'hm-mid' : 'hm-bad')}">${p}%</td>`; }
        }
      });
      html += '</tr>';
    });
    container.innerHTML = html + '</tbody></table>';
  }

  function bindEvents() {
    document.querySelectorAll('.nav-btn').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach((x) => x.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      b.classList.add('active'); $(`tab-${b.dataset.tab}`).classList.add('active');
      if (b.dataset.tab === 'stats') renderStats(); if (b.dataset.tab === 'chart') renderChart();
    }));

    document.querySelectorAll('.lesson-header').forEach((h) => h.addEventListener('click', () => h.closest('.lesson-card').classList.toggle('open')));
    document.querySelectorAll('.btn-complete-lesson').forEach((b) => b.addEventListener('click', () => {
      const n = b.dataset.lesson; completedLessons[n] = true; saveState(); renderLessons(); playTone('win');
      document.querySelector(`.lesson-card[data-lesson="${n}"]`).classList.remove('open');
      const nxt = document.querySelector(`.lesson-card[data-lesson="${Number(n) + 1}"]`); if (nxt) nxt.classList.add('open');
    }));

    document.querySelectorAll('.hilo-btn').forEach((b) => b.addEventListener('click', () => {
      if (!hiloCard) return;
      const g = parseInt(b.dataset.val, 10), fb = $('hilo-feedback');
      if (g === hiloCard.hilo) {
        hiloStreak++; playTone('win');
        if (hiloStreak === 5) { BJGamify.recordDrillOrHilo(); updateHUD(); renderStats(); }
        fb.innerHTML = `<span style="color:#86efac;">Correcto: ${hiloCard.rank} vale ${hiloCard.hilo > 0 ? '+1' : hiloCard.hilo}</span>`;
      } else { hiloStreak = 0; playTone('error'); fb.innerHTML = `<span style="color:#fca5a5;">Error: ${hiloCard.rank} vale ${hiloCard.hilo > 0 ? '+1' : hiloCard.hilo}</span>`; }
      $('hilo-streak').textContent = hiloStreak; setTimeout(nextHiloCard, 480);
    }));

    document.querySelectorAll('.tc-rc-adj').forEach((b) => b.addEventListener('click', () => { simRC = Math.max(-16, Math.min(20, simRC + Number(b.dataset.d))); updateTcSimulator(); }));
    document.querySelectorAll('.tc-deck-adj').forEach((b) => b.addEventListener('click', () => { simDecks = Math.max(0.5, Math.min(6, simDecks + Number(b.dataset.d))); updateTcSimulator(); }));
    $('btn-go-table').addEventListener('click', () => document.querySelector('.nav-btn[data-tab="table"]').click());

    document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => b.addEventListener('click', () => {
      if (roundActive) return;
      document.querySelectorAll('.mode-btn[data-mode]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active'); mode = b.dataset.mode; practiceWeaknessMode = false;
      renderMentorStrip(); updateHUD();
      if (mode === 'mentor') mentorBetWisdom(); else setCoach(`Modo <strong>${b.textContent}</strong> activo. Toca <strong>REPARTIR MANO</strong>.`, 'neutral');
    }));

    $('btn-daily-challenge').addEventListener('click', () => {
      if (roundActive) return;
      dailyChallenge = !dailyChallenge;
      if (dailyChallenge) {
        dailyHandsLeft = 10; dailyNet = 0;
        initShoe(true);
        setCoach('<strong>Reto del Día (10 manos):</strong> Todos juegan las mismas cartas hoy. ¡Haz tu mejor puntaje!', 'warn');
      } else {
        initShoe(false);
        setCoach('Saliste del Reto del Día. Volviste al zapato normal.', 'neutral');
      }
      updateHUD();
    });

    $('count-hud').addEventListener('click', () => { countHidden = !countHidden; updateHUD(); });
    $('btn-reshuffle').addEventListener('click', () => { if (!roundActive && !dailyChallenge) { initShoe(false); setCoach('Zapato barajado (RC = 0).', 'neutral'); } });
    document.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => { playTone('chip'); currentBet = Math.min(2000, currentBet + parseInt(c.dataset.val, 10)); updateHUD(); }));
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
        h17: settings.h17, das: settings.das, useDeviations: mode !== 'strategy' && settings.deviations, trueCount: trueCount()
      });
      setCoach(`Pista: Lo mejor es <strong>${opt.label}</strong>. ${opt.reason}`, 'warn');
    });

    const resIns = (took) => {
      $('insurance-panel').classList.add('hidden');
      const ok = trueCount() >= 3, ins = Math.floor(hands[0].bet / 2);
      if (took) stats.bankroll -= ins;
      setCoach(took === ok ? (ok ? 'Bien: con TC ≥ +3 el seguro conviene.' : 'Correcto: sin TC ≥ +3 no tomes seguro.') : (ok ? 'Con TC ≥ +3 sí convenía seguro.' : 'Error: con TC < +3 nunca tomes seguro.'), took === ok ? 'good' : 'bad');
      if (BJEngine.evaluateHand(dealerCards).isBlackjack) { if (took) stats.bankroll += ins * 3; finishDealerAndSettle(); } else showActionPanel();
    };
    $('btn-ins-yes').addEventListener('click', () => resIns(true));
    $('btn-ins-no').addEventListener('click', () => resIns(false));

    document.querySelectorAll('.q-rc').forEach((b) => b.addEventListener('click', () => { quizRcGuess += parseInt(b.dataset.delta, 10); $('quiz-rc-val').textContent = quizRcGuess; }));
    document.querySelectorAll('.q-tc').forEach((b) => b.addEventListener('click', () => { quizTcGuess += parseInt(b.dataset.delta, 10); $('quiz-tc-val').textContent = quizTcGuess; }));
    $('btn-submit-quiz').addEventListener('click', () => {
      const btn = $('btn-submit-quiz');
      if (btn.dataset.done === '1') { $('quiz-modal').classList.add('hidden'); return; }
      const realRC = runningCount, okRC = quizRcGuess === realRC, okTC = Math.abs(quizTcGuess - Math.round(trueCount())) <= 1;
      stats.countTotal++; if (okRC && okTC) stats.countOk++; saveState(); renderStats();
      const fb = $('quiz-feedback'); fb.classList.remove('hidden');
      fb.innerHTML = okRC && okTC ? `<strong>Excelente:</strong> RC <strong>${realRC}</strong> • TC <strong>${trueCount().toFixed(1)}</strong>` : `Dijiste RC ${quizRcGuess} / TC ${quizTcGuess}. Real: <strong>RC ${realRC} / TC ${trueCount().toFixed(1)}</strong>.`;
      if (!okRC || !okTC) playTone('error');
      btn.textContent = 'Seguir Entrenando'; btn.dataset.done = '1';
    });

    $('btn-start-drill').addEventListener('click', startDrill);
    $('drill-minus-5').addEventListener('click', () => { drillGuess -= 5; $('drill-guess-val').textContent = drillGuess; });
    $('drill-minus-1').addEventListener('click', () => { drillGuess -= 1; $('drill-guess-val').textContent = drillGuess; });
    $('drill-plus-1').addEventListener('click', () => { drillGuess += 1; $('drill-guess-val').textContent = drillGuess; });
    $('drill-plus-5').addEventListener('click', () => { drillGuess += 5; $('drill-guess-val').textContent = drillGuess; });
    $('btn-drill-check').addEventListener('click', () => {
      const cps = (drillDeck.length / Math.max(1, (performance.now() - drillStartMs) / 1000)).toFixed(2), ok = drillGuess === drillRC;
      stats.drillRuns++; stats.countTotal++; BJGamify.recordDrillOrHilo();
      if (ok) { stats.countOk++; if (parseFloat(cps) > stats.bestDrillCps) stats.bestDrillCps = parseFloat(cps); playTone('win'); } else playTone('error');
      saveState(); updateHUD(); renderStats();
      const box = $('drill-result-box'); box.classList.remove('hidden');
      box.innerHTML = ok ? `<strong>Conteo Perfecto (${drillRC})</strong><br/><span class="muted">Velocidad: ${cps} cartas/seg</span>` : `Tu respuesta: <strong>${drillGuess}</strong> • Real: <strong>${drillRC}</strong><br/><span class="muted">Velocidad: ${cps} cartas/seg</span>`;
      $('drill-answer-box').classList.add('hidden');
    });

    $('btn-open-chest').addEventListener('click', () => {
      if (!BJGamify.canOpenChest()) return;
      const rw = BJGamify.openChest();
      if (rw.type === 'chips') stats.bankroll += rw.value;
      saveState(); playTone('win'); updateHUD(); renderStats();
      $('chest-reward-title').textContent = rw.title;
      $('chest-reward-desc').textContent = rw.desc;
      $('chest-modal').classList.remove('hidden');
    });
    $('btn-close-chest').addEventListener('click', () => $('chest-modal').classList.add('hidden'));
    $('btn-share-wa').addEventListener('click', () => BJGamify.shareChallenge(stats, BJEngine.calculateMastery(stats).currentRank.name));

    $('btn-practice-weaknesses').addEventListener('click', () => {
      practiceWeaknessMode = true; mode = 'strategy';
      document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === 'strategy'));
      document.querySelector('.nav-btn[data-tab="table"]').click();
      setCoach('Modo Debilidades activo.', 'warn');
    });

    $('btn-reset-stats').addEventListener('click', () => {
      if (confirm('¿Reiniciar estadísticas?')) { stats = structuredClone(BJEngine.DEFAULT_STATS); saveState(); renderStats(); renderChart(); updateHUD(); }
    });

    document.querySelectorAll('.chart-view-btn').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('.chart-view-btn').forEach((x) => x.classList.remove('active')); b.classList.add('active'); renderChart(); }));
    document.querySelectorAll('.chart-type-btn').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('.chart-type-btn').forEach((x) => x.classList.remove('active')); b.classList.add('active'); renderChart(); }));

    $('btn-open-settings').addEventListener('click', () => $('settings-modal').classList.remove('hidden'));
    $('btn-close-settings').addEventListener('click', () => $('settings-modal').classList.add('hidden'));
    const bindSet = (id, k, p) => $(id).addEventListener('change', (e) => { settings[k] = p(e.target.value); saveState(); if (k === 'decks' || k === 'penetration') initShoe(dailyChallenge); updateShoeUI(); });
    bindSet('set-decks', 'decks', Number); bindSet('set-penetration', 'penetration', Number);
    bindSet('set-h17', 'h17', (v) => v === 'true'); bindSet('set-das', 'das', (v) => v === 'true');
    bindSet('set-surrender', 'surrender', (v) => v === 'true'); bindSet('set-deviations', 'deviations', (v) => v === 'true');
    bindSet('set-spaced', 'spaced', (v) => v === 'true'); bindSet('set-quiz-freq', 'quizFreq', Number); bindSet('set-sound', 'sound', (v) => v === 'true');
    $('btn-refill-bankroll').addEventListener('click', () => { stats.bankroll = 1000; saveState(); updateHUD(); $('settings-modal').classList.add('hidden'); });
    $('btn-check-update').addEventListener('click', async () => { if ('serviceWorker' in navigator) { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } location.reload(); });
    $('btn-reload-app').addEventListener('click', () => location.reload());
  }

  function syncSettingsUI() {
    $('set-decks').value = String(settings.decks); $('set-penetration').value = String(settings.penetration);
    $('set-h17').value = String(settings.h17); $('set-das').value = String(settings.das);
    $('set-surrender').value = String(settings.surrender); $('set-deviations').value = String(settings.deviations);
    $('set-spaced').value = String(settings.spaced); $('set-quiz-freq').value = String(settings.quizFreq);
    $('set-sound').value = String(settings.sound);
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (nw) nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) $('update-banner').classList.remove('hidden'); });
      });
    }).catch(() => {});
  }

  document.addEventListener('DOMContentLoaded', init);
})();
