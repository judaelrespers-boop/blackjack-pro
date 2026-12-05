const BJEngine = (() => {
  const SUITS = ['♠', '♥', '♦', '♣'];
  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

  const DEFAULT_SETTINGS = {
    decks: 6,
    penetration: 0.75,
    h17: false,
    das: true,
    surrender: true,
    deviations: true,
    spaced: true,
    quizFreq: 5,
    sound: true
  };

  const DEFAULT_STATS = {
    bankroll: 1000,
    handsPlayed: 0,
    stratOk: 0,
    stratTotal: 0,
    hardOk: 0, hardTotal: 0,
    softOk: 0, softTotal: 0,
    pairOk: 0, pairTotal: 0,
    countOk: 0, countTotal: 0,
    betOk: 0, betTotal: 0,
    reactionMsSum: 0,
    reactionCount: 0,
    bestDrillCps: 0,
    drillRuns: 0,
    cells: {},
    mistakes: []
  };

  const RANKS_LADDER = [
    { name: 'Novato', minMastery: 0, minHands: 0 },
    { name: 'Aprendiz', minMastery: 35, minHands: 15 },
    { name: 'Jugador Básico', minMastery: 60, minHands: 40 },
    { name: 'Contador Junior', minMastery: 75, minHands: 80 },
    { name: 'Jugador con Ventaja', minMastery: 88, minHands: 140 },
    { name: 'Maestro MIT', minMastery: 95, minHands: 220 }
  ];

  function cardPoints(rank) {
    if (rank === 'A') return 11;
    if (['10', 'J', 'Q', 'K'].includes(rank)) return 10;
    return parseInt(rank, 10);
  }

  function hiloValue(rank) {
    if (['2', '3', '4', '5', '6'].includes(rank)) return 1;
    if (['7', '8', '9'].includes(rank)) return 0;
    return -1;
  }

  function createShoe(numDecks) {
    const shoe = [];
    for (let d = 0; d < numDecks; d++) {
      for (const suit of SUITS) {
        for (const rank of RANKS) {
          shoe.push({
            rank,
            suit,
            red: suit === '♥' || suit === '♦',
            val: cardPoints(rank),
            hilo: hiloValue(rank)
          });
        }
      }
    }
    for (let i = shoe.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
    }
    return shoe;
  }

  function evaluateHand(cards) {
    let total = 0;
    let aces = 0;
    for (const c of cards) {
      total += c.val;
      if (c.rank === 'A') aces++;
    }
    while (total > 21 && aces > 0) {
      total -= 10;
      aces--;
    }
    const isSoft = aces > 0 && total <= 21;
    const isBlackjack = cards.length === 2 && total === 21;
    const isBust = total > 21;
    return { total, isSoft, isBlackjack, isBust };
  }

  function dealerUpKey(card) {
    return card.rank === 'A' ? 'A' : String(card.val);
  }

  function dealerIndex(upKey) {
    if (upKey === 'A') return 9;
    return parseInt(upKey, 10) - 2;
  }

  // Tablas base (columnas: 2,3,4,5,6,7,8,9,10,A)
  const HARD_TABLE = {
    17: ['S','S','S','S','S','S','S','S','S','S'],
    16: ['S','S','S','S','S','H','H','R','R','R'],
    15: ['S','S','S','S','S','H','H','H','R','H'],
    14: ['S','S','S','S','S','H','H','H','H','H'],
    13: ['S','S','S','S','S','H','H','H','H','H'],
    12: ['H','H','S','S','S','H','H','H','H','H'],
    11: ['D','D','D','D','D','D','D','D','D','H'],
    10: ['D','D','D','D','D','D','D','D','H','H'],
    9:  ['H','D','D','D','D','H','H','H','H','H'],
    8:  ['H','H','H','H','H','H','H','H','H','H']
  };

  const SOFT_TABLE = {
    20: ['S','S','S','S','S','S','S','S','S','S'],
    19: ['S','S','S','S','S','S','S','S','S','S'],
    18: ['S','Ds','Ds','Ds','Ds','S','S','H','H','H'],
    17: ['H','D','D','D','D','H','H','H','H','H'],
    16: ['H','H','D','D','D','H','H','H','H','H'],
    15: ['H','H','D','D','D','H','H','H','H','H'],
    14: ['H','H','H','D','D','H','H','H','H','H'],
    13: ['H','H','H','D','D','H','H','H','H','H']
  };

  const PAIR_TABLE = {
    'A':  ['P','P','P','P','P','P','P','P','P','P'],
    '10': ['S','S','S','S','S','S','S','S','S','S'],
    '9':  ['P','P','P','P','P','S','P','P','S','S'],
    '8':  ['P','P','P','P','P','P','P','P','P','P'],
    '7':  ['P','P','P','P','P','P','H','H','H','H'],
    '6':  ['P','P','P','P','P','H','H','H','H','H'],
    '5':  ['D','D','D','D','D','D','D','D','H','H'],
    '4':  ['H','H','H','P','P','H','H','H','H','H'],
    '3':  ['P','P','P','P','P','P','H','H','H','H'],
    '2':  ['P','P','P','P','P','P','H','H','H','H']
  };

  const ILLUSTRIOUS_18 = [
    { hand: 'Seguro (As)', cond: 'TC ≥ +3', play: 'Tomar Seguro', reason: 'Con TC +3 o más hay exceso de cartas de valor 10.' },
    { hand: '16 vs 10', cond: 'TC ≥ 0', play: 'Plantarse', reason: 'En conteo positivo es mejor evitar pasarse.' },
    { hand: '15 vs 10', cond: 'TC ≥ +4', play: 'Plantarse (o Rendirse TC≥0)', reason: 'El dealer tiene alta probabilidad de pasarse o hacer 20.' },
    { hand: '10,10 vs 5', cond: 'TC ≥ +5', play: 'Dividir', reason: 'Con muchos dieces y Ases en el zapato, dividir maximiza ganancia.' },
    { hand: '10,10 vs 6', cond: 'TC ≥ +4', play: 'Dividir', reason: 'El 6 del crupier es muy débil en conteo alto.' },
    { hand: '10 vs 10', cond: 'TC ≥ +4', play: 'Doblar', reason: 'Alta probabilidad de sacar 10 o As para 20/21.' },
    { hand: '12 vs 3', cond: 'TC ≥ +2', play: 'Plantarse', reason: 'Más dieces hacen que pedir 12 sea muy riesgoso.' },
    { hand: '12 vs 2', cond: 'TC ≥ +3', play: 'Plantarse', reason: 'Proteges el 12 esperando que el dealer se pase.' },
    { hand: '11 vs A', cond: 'TC ≥ +1', play: 'Doblar', reason: 'El conteo positivo favorece tu mano de 11.' },
    { hand: '9 vs 2', cond: 'TC ≥ +1', play: 'Doblar', reason: 'Mayor chance de lograr 19 mientras el dealer quiebra.' },
    { hand: '10 vs A', cond: 'TC ≥ +4', play: 'Doblar', reason: 'Solo en conteos muy altos vale el riesgo vs As.' },
    { hand: '9 vs 7', cond: 'TC ≥ +3', play: 'Doblar', reason: 'El exceso de dieces mejora tu valor esperado al doblar.' },
    { hand: '16 vs 9', cond: 'TC ≥ +5', play: 'Plantarse', reason: 'Evitas bustear cuando sobran dieces.' },
    { hand: '13 vs 2', cond: 'TC ≥ -1', play: 'Plantarse (Pedir si TC < -1)', reason: 'En conteo negativo faltan dieces y conviene pedir.' },
    { hand: '12 vs 4', cond: 'TC ≥ 0', play: 'Plantarse (Pedir si TC < 0)', reason: 'Con TC negativo es más seguro pedir con 12.' },
    { hand: '12 vs 5', cond: 'TC ≥ -2', play: 'Plantarse (Pedir si TC < -2)', reason: 'Solo con conteo muy negativo pides contra un 5.' },
    { hand: '12 vs 6', cond: 'TC ≥ -1', play: 'Plantarse (Pedir si TC < -1)', reason: 'El 6 sigue siendo débil salvo conteo muy negativo.' },
    { hand: '13 vs 3', cond: 'TC ≥ -2', play: 'Plantarse (Pedir si TC < -2)', reason: 'Con muchas cartas bajas restantes puedes pedir.' }
  ];

  function getHandCategory(cards, canSplit) {
    if (canSplit && cards.length === 2 && cards[0].val === cards[1].val) {
      return { type: 'pair', keyVal: cards[0].rank === 'A' ? 'A' : String(cards[0].val) };
    }
    const ev = evaluateHand(cards);
    if (ev.isSoft && ev.total <= 20) {
      return { type: 'soft', keyVal: ev.total };
    }
    return { type: 'hard', keyVal: ev.total };
  }

  function getCellKey(cards, dealerUp, canSplit) {
    const cat = getHandCategory(cards, canSplit);
    const up = dealerUpKey(dealerUp);
    if (cat.type === 'pair') return `P_${cat.keyVal}_${up}`;
    if (cat.type === 'soft') return `S_${cat.keyVal}_${up}`;
    return `H_${Math.max(8, Math.min(17, cat.keyVal))}_${up}`;
  }

  function getOptimalPlay(cards, dealerUp, opts) {
    const {
      canDouble = false,
      canSplit = false,
      canSurrender = false,
      h17 = false,
      das = true,
      useDeviations = false,
      trueCount = 0
    } = opts;

    const ev = evaluateHand(cards);
    const up = dealerUpKey(dealerUp);
    const dIdx = dealerIndex(up);
    const tc = trueCount;
    let code = 'H';
    let deviationNote = null;

    // Desviaciones Illustrious 18 + Fab 4
    if (useDeviations) {
      if (canSplit && cards.length === 2 && cards[0].val === 10 && cards[1].val === 10) {
        if (up === '5' && tc >= 5) { code = 'P'; deviationNote = 'Desviación I18: Dividir 10-10 vs 5 con TC ≥ +5'; }
        if (up === '6' && tc >= 4) { code = 'P'; deviationNote = 'Desviación I18: Dividir 10-10 vs 6 con TC ≥ +4'; }
      }
      if (!deviationNote && !ev.isSoft) {
        if (ev.total === 16 && up === '10') {
          if (canSurrender) { code = 'R'; deviationNote = 'Estrategia/Desviación: Rendirse con 16 vs 10'; }
          else if (tc >= 0) { code = 'S'; deviationNote = 'Desviación I18: Plantarse con 16 vs 10 (TC ≥ 0)'; }
        } else if (ev.total === 15 && up === '10') {
          if (canSurrender && tc >= 0) { code = 'R'; deviationNote = 'Desviación Fab4: Rendirse con 15 vs 10 (TC ≥ 0)'; }
          else if (tc >= 4) { code = 'S'; deviationNote = 'Desviación I18: Plantarse con 15 vs 10 (TC ≥ +4)'; }
        } else if (ev.total === 15 && up === '9' && canSurrender && tc >= 2) {
          code = 'R'; deviationNote = 'Desviación Fab4: Rendirse con 15 vs 9 (TC ≥ +2)';
        } else if (ev.total === 14 && up === '10' && canSurrender && tc >= 3) {
          code = 'R'; deviationNote = 'Desviación Fab4: Rendirse con 14 vs 10 (TC ≥ +3)';
        } else if (ev.total === 12 && up === '3' && tc >= 2) {
          code = 'S'; deviationNote = 'Desviación I18: Plantarse con 12 vs 3 (TC ≥ +2)';
        } else if (ev.total === 12 && up === '2' && tc >= 3) {
          code = 'S'; deviationNote = 'Desviación I18: Plantarse con 12 vs 2 (TC ≥ +3)';
        } else if (ev.total === 12 && up === '4' && tc < 0) {
          code = 'H'; deviationNote = 'Desviación I18: Pedir con 12 vs 4 (TC < 0)';
        } else if (ev.total === 12 && up === '5' && tc < -2) {
          code = 'H'; deviationNote = 'Desviación I18: Pedir con 12 vs 5 (TC < -2)';
        } else if (ev.total === 12 && up === '6' && tc < -1) {
          code = 'H'; deviationNote = 'Desviación I18: Pedir con 12 vs 6 (TC < -1)';
        } else if (ev.total === 13 && up === '2' && tc < -1) {
          code = 'H'; deviationNote = 'Desviación I18: Pedir con 13 vs 2 (TC < -1)';
        } else if (ev.total === 13 && up === '3' && tc < -2) {
          code = 'H'; deviationNote = 'Desviación I18: Pedir con 13 vs 3 (TC < -2)';
        } else if (ev.total === 16 && up === '9' && tc >= 5) {
          code = 'S'; deviationNote = 'Desviación I18: Plantarse con 16 vs 9 (TC ≥ +5)';
        } else if (ev.total === 11 && up === 'A' && canDouble && tc >= 1) {
          code = 'D'; deviationNote = 'Desviación I18: Doblar 11 vs A (TC ≥ +1)';
        } else if (ev.total === 10 && up === '10' && canDouble && tc >= 4) {
          code = 'D'; deviationNote = 'Desviación I18: Doblar 10 vs 10 (TC ≥ +4)';
        } else if (ev.total === 10 && up === 'A' && canDouble && tc >= 4) {
          code = 'D'; deviationNote = 'Desviación I18: Doblar 10 vs A (TC ≥ +4)';
        } else if (ev.total === 9 && up === '2' && canDouble && tc >= 1) {
          code = 'D'; deviationNote = 'Desviación I18: Doblar 9 vs 2 (TC ≥ +1)';
        } else if (ev.total === 9 && up === '7' && canDouble && tc >= 3) {
          code = 'D'; deviationNote = 'Desviación I18: Doblar 9 vs 7 (TC ≥ +3)';
        }
      }
    }

    // Si no hubo desviación, usar Estrategia Básica
    if (!deviationNote) {
      if (canSplit && cards.length === 2 && cards[0].val === cards[1].val) {
        const pKey = cards[0].rank === 'A' ? 'A' : String(cards[0].val);
        let pCode = PAIR_TABLE[pKey][dIdx];
        if (!das && ((pKey === '2' || pKey === '3' || pKey === '6') && dIdx <= 1 || (pKey === '4' && (dIdx === 3 || dIdx === 4)))) {
          pCode = 'H';
        }
        code = pCode;
      } else if (ev.isSoft && ev.total <= 20) {
        if (ev.total >= 19) {
          code = (h17 && ev.total === 19 && up === '6' && canDouble) ? 'D' : 'S';
        } else {
          code = SOFT_TABLE[ev.total][dIdx];
          if (h17 && ev.total === 18 && up === '2' && canDouble) code = 'Ds';
        }
      } else {
        if (ev.total >= 18) code = 'S';
        else if (ev.total <= 8) code = 'H';
        else {
          code = HARD_TABLE[ev.total][dIdx];
          if (h17 && ev.total === 11 && up === 'A') code = 'D';
          if (h17 && canSurrender && up === 'A' && (ev.total === 15 || ev.total === 17)) code = 'R';
        }
      }
    }

    // Ajustar si acción no está disponible en la mano actual
    let finalAction = code;
    if (code === 'R' && !canSurrender) {
      finalAction = (ev.total >= 17) ? 'S' : 'H';
    } else if (code === 'D') {
      finalAction = canDouble ? 'D' : 'H';
    } else if (code === 'Ds') {
      finalAction = canDouble ? 'D' : 'S';
    } else if (code === 'P' && !canSplit) {
      finalAction = (ev.total >= 17) ? 'S' : 'H';
    }

    const actionNames = { H: 'Pedir', S: 'Plantarse', D: 'Doblar', P: 'Dividir', R: 'Rendirse' };
    const reason = deviationNote || explainBasic(cards, ev, up, finalAction);

    return {
      code: finalAction,
      label: actionNames[finalAction],
      reason,
      cat: getHandCategory(cards, canSplit).type,
      cellKey: getCellKey(cards, dealerUp, canSplit)
    };
  }

  function explainBasic(cards, ev, up, action) {
    const weakDealer = ['2','3','4','5','6'].includes(up);
    if (action === 'P') return `Dividir el par contra ${up} maximiza tu ganancia a largo plazo.`;
    if (action === 'R') return `Rendirse con ${ev.total} vs ${up} ahorra la mitad de tu apuesta en una mano muy desfavorable.`;
    if (action === 'D') return `Doblar con ${ev.total} vs ${up} aprovecha la alta probabilidad de mejorar mientras el crupier está vulnerable.`;
    if (action === 'S') {
      return weakDealer
        ? `Con ${ev.total} vs ${up}, el crupier tiene alto riesgo de pasarse. Mejor plantarse.`
        : `Tu ${ev.total} es suficientemente fuerte para plantarse contra ${up}.`;
    }
    return weakDealer
      ? `Con ${ev.total} no te pasas pidiendo y necesitas mejorar contra ${up}.`
      : `Contra el ${up} fuerte del crupier, necesitas buscar una mano más alta.`;
  }

  function getSuggestedBet(trueCount, unit = 25) {
    if (trueCount < 1.5) return unit;
    if (trueCount < 2.5) return unit * 2;
    if (trueCount < 3.5) return unit * 4;
    if (trueCount < 4.5) return unit * 6;
    return unit * 8;
  }

  function calculateMastery(stats) {
    const stratAcc = stats.stratTotal > 0 ? (stats.stratOk / stats.stratTotal) * 100 : 0;
    const countAcc = stats.countTotal > 0 ? (stats.countOk / stats.countTotal) * 100 : 0;
    const betAcc = stats.betTotal > 0 ? (stats.betOk / stats.betTotal) * 100 : 0;

    let weightSum = 0;
    let scoreSum = 0;
    if (stats.stratTotal > 0) { scoreSum += stratAcc * 0.5; weightSum += 0.5; }
    if (stats.countTotal > 0) { scoreSum += countAcc * 0.3; weightSum += 0.3; }
    if (stats.betTotal > 0) { scoreSum += betAcc * 0.2; weightSum += 0.2; }

    const mastery = weightSum > 0 ? Math.round(scoreSum / weightSum) : 0;
    let currentRank = RANKS_LADDER[0];
    let nextRank = RANKS_LADDER[1];

    for (let i = 0; i < RANKS_LADDER.length; i++) {
      const r = RANKS_LADDER[i];
      if (mastery >= r.minMastery && stats.handsPlayed >= r.minHands) {
        currentRank = r;
        nextRank = RANKS_LADDER[i + 1] || null;
      }
    }
    return { mastery, currentRank, nextRank };
  }

  return {
    DEFAULT_SETTINGS,
    DEFAULT_STATS,
    HARD_TABLE,
    SOFT_TABLE,
    PAIR_TABLE,
    ILLUSTRIOUS_18,
    createShoe,
    evaluateHand,
    getOptimalPlay,
    getSuggestedBet,
    calculateMastery,
    dealerUpKey
  };
})();
