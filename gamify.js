const BJGamify = (() => {
  const K_GAM = 'bjpro_gamify_v1';

  const THEMES = {
    emerald: {
      name: 'Verde Esmeralda', price: 0,
      vars: { '--bg': '#07130e', '--bg-elev': '#0e241b', '--felt': '#0f3626', '--felt-border': '#1e5940', '--felt-mid': '#165139', '--felt-dark': '#092318' }
    },
    royal: {
      name: 'Azul Montecarlo', price: 1500,
      vars: { '--bg': '#070d18', '--bg-elev': '#0f1b2e', '--felt': '#102a4c', '--felt-border': '#2563eb', '--felt-mid': '#173b6b', '--felt-dark': '#09182e' }
    },
    vegas: {
      name: 'Rojo Las Vegas', price: 2500,
      vars: { '--bg': '#16070a', '--bg-elev': '#280e14', '--felt': '#45101a', '--felt-border': '#be123c', '--felt-mid': '#5e1624', '--felt-dark': '#26070d' }
    },
    obsidian: {
      name: 'Negro & Oro VIP', price: 4000,
      vars: { '--bg': '#080808', '--bg-elev': '#141414', '--felt': '#1a1812', '--felt-border': '#d4af37', '--felt-mid': '#262216', '--felt-dark': '#0c0b08' }
    }
  };

  const todayStr = () => new Date().toISOString().slice(0, 10);

  const DEFAULT_DATA = {
    streak: 1,
    lastDate: todayStr(),
    shields: 1,
    activeTheme: 'emerald',
    unlockedThemes: ['emerald'],
    combo: 0,
    bestCombo: 0,
    questDate: todayStr(),
    qOpt: 0,
    qHands: 0,
    qDrill: 0,
    chestOpenedToday: false,
    dailyDate: '',
    dailyBestNet: null
  };

  let data = load();

  function load() {
    try {
      const r = localStorage.getItem(K_GAM);
      const parsed = r ? { ...structuredClone(DEFAULT_DATA), ...JSON.parse(r) } : structuredClone(DEFAULT_DATA);
      return parsed;
    } catch { return structuredClone(DEFAULT_DATA); }
  }

  function save() {
    localStorage.setItem(K_GAM, JSON.stringify(data));
  }

  function checkDayRollover() {
    const today = todayStr();
    let shieldUsed = false;

    if (data.lastDate !== today) {
      const prev = new Date(data.lastDate + 'T00:00:00Z');
      const curr = new Date(today + 'T00:00:00Z');
      const diffDays = Math.round((curr - prev) / 86400000);
      if (diffDays === 1) {
        data.streak += 1;
      } else if (diffDays === 2 && data.shields > 0) {
        data.shields -= 1;
        data.streak += 1;
        shieldUsed = true;
      } else if (diffDays > 1) {
        data.streak = 1;
      }
      data.lastDate = today;
    }

    if (data.questDate !== today) {
      data.questDate = today;
      data.qOpt = 0;
      data.qHands = 0;
      data.qDrill = 0;
      data.chestOpenedToday = false;
    }
    save();
    return { shieldUsed, streak: data.streak, shields: data.shields };
  }

  function recordOptimalMove() {
    data.combo += 1;
    if (data.combo > data.bestCombo) data.bestCombo = data.combo;
    data.qOpt = Math.min(5, data.qOpt + 1);
    let bonusChips = 0;
    if (data.combo === 5) bonusChips = 75;
    else if (data.combo === 10) bonusChips = 200;
    else if (data.combo > 10 && data.combo % 5 === 0) bonusChips = 150;
    save();
    return { combo: data.combo, bonusChips };
  }

  function resetCombo() {
    data.combo = 0;
    save();
  }

  function recordHandPlayed() {
    data.qHands = Math.min(8, data.qHands + 1);
    save();
  }

  function recordDrillOrHilo() {
    data.qDrill = Math.min(1, data.qDrill + 1);
    save();
  }

  function getQuests() {
    return [
      { id: 'opt', title: 'Haz 5 jugadas óptimas hoy', prog: data.qOpt, target: 5, done: data.qOpt >= 5 },
      { id: 'hands', title: 'Juega 8 manos en la mesa', prog: data.qHands, target: 8, done: data.qHands >= 8 },
      { id: 'drill', title: 'Completa 1 Drill o racha de 5 en Hi-Lo', prog: data.qDrill, target: 1, done: data.qDrill >= 1 }
    ];
  }

  function canOpenChest() {
    return !data.chestOpenedToday && getQuests().every((q) => q.done);
  }

  function openChest() {
    data.chestOpenedToday = true;
    const locked = Object.keys(THEMES).filter((t) => !data.unlockedThemes.includes(t));
    const roll = Math.random();
    let reward;
    if (locked.length > 0 && roll < 0.35) {
      const themeId = locked[0];
      data.unlockedThemes.push(themeId);
      data.activeTheme = themeId;
      applyTheme(themeId);
      reward = { type: 'theme', title: 'Nuevo Tapete VIP', desc: `Desbloqueaste el diseño exclusivo "${THEMES[themeId].name}" y ya quedó activado.` };
    } else if (roll < 0.65) {
      data.shields += 1;
      reward = { type: 'shield', title: 'Escudo de Racha +1', desc: 'Ganaste un Escudo que protege tu racha si algún día olvidas entrenar.' };
    } else {
      const chips = [350, 500, 750, 1000][Math.floor(Math.random() * 4)];
      reward = { type: 'chips', value: chips, title: `+$${chips} Fichas VIP`, desc: 'Bono del Cofre del Maestro sumado directamente a tu banca.' };
    }
    save();
    return reward;
  }

  function applyTheme(id) {
    const t = THEMES[id] || THEMES.emerald;
    Object.entries(t.vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
    data.activeTheme = id;
    save();
  }

  function createSeededShoe(numDecks) {
    const seedStr = todayStr();
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const rand = () => {
      h += 0x6D2B79F5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const SUITS = ['♠', '♥', '♦', '♣'];
    const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    const shoe = [];
    for (let d = 0; d < numDecks; d++) {
      for (const suit of SUITS) {
        for (const rank of RANKS) {
          const val = rank === 'A' ? 11 : (['10', 'J', 'Q', 'K'].includes(rank) ? 10 : parseInt(rank, 10));
          const hilo = ['2', '3', '4', '5', '6'].includes(rank) ? 1 : (['7', '8', '9'].includes(rank) ? 0 : -1);
          shoe.push({ rank, suit, red: suit === '♥' || suit === '♦', val, hilo });
        }
      }
    }
    for (let i = shoe.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
    }
    return shoe;
  }

  function saveDailyResult(net) {
    const t = todayStr();
    if (data.dailyDate !== t || data.dailyBestNet === null || net > data.dailyBestNet) {
      data.dailyDate = t;
      data.dailyBestNet = net;
      save();
    }
  }

  function shareChallenge(stats, rankName) {
    const acc = stats.stratTotal > 0 ? Math.round((stats.stratOk / stats.stratTotal) * 100) : 0;
    const dailyTxt = data.dailyDate === todayStr() && data.dailyBestNet !== null
      ? ` | Reto del Día: ${data.dailyBestNet >= 0 ? '+' : ''}$${data.dailyBestNet}`
      : '';
    const msg = `Reto Blackjack Pro (Alejo H. M.)\nRango: ${rankName} | Racha: ${data.streak} días | Precisión: ${acc}% | Banca: $${stats.bankroll}${dailyTxt}\n¿Puedes superarme? Juega gratis aquí: https://judaelrespers-boop.github.io/blackjack-pro/`;

    if (navigator.share) {
      navigator.share({ title: 'Reto Blackjack Pro', text: msg }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
    }
  }

  return {
    THEMES, data: () => data, checkDayRollover, recordOptimalMove, resetCombo,
    recordHandPlayed, recordDrillOrHilo, getQuests, canOpenChest, openChest,
    applyTheme, createSeededShoe, saveDailyResult, shareChallenge, save, todayStr
  };
})();
