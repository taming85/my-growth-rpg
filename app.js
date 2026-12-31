/* LEVELUP // Tactical Retro RPG — Core Engine, Rank Emblem, Stat Radar & Audio */
(() => {
  'use strict';

  const STORAGE_KEY = 'my_growth_rpg_state_v1';

  const COLOR_PALETTE = [
    { id: 'cyan', label: '시안', main: '#4EA8DE', soft: 'rgba(78, 168, 222, 0.14)', dark: '#8ACBF2' },
    { id: 'sky', label: '스틸', main: '#4EA8DE', soft: 'rgba(78, 168, 222, 0.14)', dark: '#8ACBF2' },
    { id: 'amber', label: '앰버', main: '#E5A93B', soft: 'rgba(229, 169, 59, 0.14)', dark: '#F2C56B' },
    { id: 'coral', label: '크림슨', main: '#E06363', soft: 'rgba(224, 99, 99, 0.14)', dark: '#F09090' },
    { id: 'sage', label: '에메랄드', main: '#34B68A', soft: 'rgba(52, 182, 138, 0.14)', dark: '#66D6AF' },
    { id: 'berry', label: '인디고', main: '#7A8CE0', soft: 'rgba(122, 140, 224, 0.14)', dark: '#A6B3F2' },
    { id: 'gold', label: '골드', main: '#E5A93B', soft: 'rgba(229, 169, 59, 0.14)', dark: '#F2C56B' },
    { id: 'terra', label: '오렌지', main: '#DC8548', soft: 'rgba(220, 133, 72, 0.14)', dark: '#EEA976' }
  ];

  const UI_SWATCHES = COLOR_PALETTE.filter((c) => ['cyan', 'amber', 'coral', 'sage', 'berry', 'terra'].includes(c.id));

  const DIFFICULTY_TIERS = [
    { id: 'easy', code: 'C', label: '가벼움', xp: 10, desc: '5분 내외 · 기본 루틴' },
    { id: 'medium', code: 'B', label: '보통', xp: 25, desc: '20~30분 · 독서, 유산소' },
    { id: 'hard', code: 'A', label: '빡셈', xp: 50, desc: '1시간 이상 · 집중/고강도' },
    { id: 'mission', code: 'S', label: '미션', xp: 100, desc: '핵심 목표 달성 · 완독' }
  ];

  const RANKS = [
    { minLevel: 1, code: 'E', label: '입문자', accent: '#8FA0BA', glow: 'rgba(143,160,186,0.22)' },
    { minLevel: 5, code: 'D', label: '수행자', accent: '#4EA8DE', glow: 'rgba(78,168,222,0.24)' },
    { minLevel: 10, code: 'C', label: '개척자', accent: '#34B68A', glow: 'rgba(52,182,138,0.24)' },
    { minLevel: 20, code: 'B', label: '베테랑', accent: '#7A8CE0', glow: 'rgba(122,140,224,0.24)' },
    { minLevel: 30, code: 'A', label: '마스터', accent: '#E5A93B', glow: 'rgba(229,169,59,0.26)' },
    { minLevel: 40, code: 'S', label: '그랜드마스터', accent: '#E06363', glow: 'rgba(224,99,99,0.28)' },
    { minLevel: 50, code: 'SS', label: '레전드', accent: '#F2C56B', glow: 'rgba(242,197,107,0.34)' }
  ];

  const TITLES = [
    { id: 'rookie', name: 'ROOKIE', minLevel: 1 },
    { id: 'steady', name: 'CONSISTENT', minLevel: 3 },
    { id: 'operator', name: 'OPERATOR', minLevel: 5 },
    { id: 'challenger', name: 'CHALLENGER', minLevel: 10 },
    { id: 'vanguard', name: 'VANGUARD', minLevel: 20 },
    { id: 'master', name: 'MASTER', minLevel: 30 },
    { id: 'apex', name: 'APEX', minLevel: 50 }
  ];

  const EMBLEM_SKINS = [
    { id: 'steel', name: '스틸 기본형', code: 'STD', price: 0, primary: '#9AA8C0', secondary: '#4EA8DE', desc: '기본 전술 프레임' },
    { id: 'amber', name: '앰버 골드', code: 'GLD', price: 150, primary: '#E5A93B', secondary: '#F2C56B', desc: '고대비 골드 엠블럼' },
    { id: 'emerald', name: '에메랄드 펄스', code: 'EMR', price: 280, primary: '#34B68A', secondary: '#66D6AF', desc: '밸런스 특화 그린 프레임' },
    { id: 'crimson', name: '크림슨 코어', code: 'CRM', price: 450, primary: '#E06363', secondary: '#F29494', desc: '하드코어 레드 라인' },
    { id: 'cobalt', name: '코발트 블레이드', code: 'CBL', price: 700, primary: '#5A7CE6', secondary: '#9BB1FA', desc: '샤프한 네이비-코발트' },
    { id: 'obsidian', name: '옵시디언 골드', code: 'OBS', price: 1200, primary: '#F5C451', secondary: '#DCE5F5', desc: '최상위 랭크 전용 실버/골드' }
  ];

  const STATUS_MESSAGES = [
    '시스템 정상 가동',
    '오늘 기록 대기 중',
    '3영역 달성 시 +20%',
    '누적 데이터가 랭크를 결정',
    '보상 목록 점검 가능'
  ];

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function todayKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatTime(iso) {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function formatDateShort(dateStr) {
    const [, m, d] = dateStr.split('-');
    return `${Number(m)}/${Number(d)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getColor(colorId) {
    return COLOR_PALETTE.find((c) => c.id === colorId) || COLOR_PALETTE[0];
  }

  function getTierMeta(tierId, baseXp) {
    const found = DIFFICULTY_TIERS.find((t) => t.id === tierId);
    if (found) return found;
    if (baseXp >= 80) return DIFFICULTY_TIERS[3];
    if (baseXp >= 40) return DIFFICULTY_TIERS[2];
    if (baseXp >= 20) return DIFFICULTY_TIERS[1];
    return DIFFICULTY_TIERS[0];
  }

  /* ========================================
     Level & Bonus Math Engine
     ======================================== */
  function overallNeedXP(level) {
    return 50 + 20 * (level - 1);
  }

  function categoryNeedXP(level) {
    return 30 + 15 * (level - 1);
  }

  function getLevelProgress(totalXp, needFn) {
    let xp = Math.max(0, Math.floor(totalXp || 0));
    let level = 1;
    while (xp >= needFn(level)) {
      xp -= needFn(level);
      level += 1;
    }
    const needXp = needFn(level);
    return {
      level,
      currentXp: xp,
      needXp,
      percent: Math.min(100, Math.round((xp / needXp) * 100))
    };
  }

  function getRank(level) {
    let current = RANKS[0];
    for (const r of RANKS) {
      if (level >= r.minLevel) current = r;
    }
    return current;
  }

  function getStreakDays(logs) {
    const days = new Set(logs.map((l) => l.dateKey));
    if (days.size === 0) return 0;

    let count = 0;
    const cursor = new Date();
    if (!days.has(todayKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (days.has(todayKey(cursor))) {
      count += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }

  function getStreakBonusPct(streakDays) {
    if (streakDays >= 30) return 50;
    if (streakDays >= 14) return 30;
    if (streakDays >= 7) return 20;
    if (streakDays >= 3) return 10;
    return 0;
  }

  function getTodayCategorySet(logs) {
    const tk = todayKey();
    return new Set(logs.filter((l) => l.dateKey === tk).map((l) => l.categoryId));
  }

  function getTotalEarnedXP(state) {
    return state.logs.reduce((sum, l) => sum + (Number(l.earnedXp) || 0), 0);
  }

  function getCategoryXP(state, categoryId) {
    return state.logs
      .filter((l) => l.categoryId === categoryId)
      .reduce((sum, l) => sum + (Number(l.earnedXp) || 0), 0);
  }

  function computeEffectiveXP(baseXp, streakDays, distinctCategoriesAfterThis) {
    const streakPct = getStreakBonusPct(streakDays);
    const balancePct = distinctCategoriesAfterThis >= 3 ? 20 : 0;
    const totalPct = streakPct + balancePct;
    const earnedXp = Math.max(1, Math.round(baseXp * (1 + totalPct / 100)));
    return { earnedXp, streakPct, balancePct, totalPct };
  }

  /* ========================================
     Default Seed State
     ======================================== */
  function createDefaultState() {
    return {
      version: 2,
      profile: {
        name: '플레이어',
        titleId: 'rookie',
        soundOn: true
      },
      coins: 0,
      ownedSkins: ['steel'],
      equippedSkin: 'steel',
      categories: [
        { id: 'cat_read', name: '독서', code: 'INT', color: 'cyan' },
        { id: 'cat_fit', name: '운동', code: 'STR', color: 'coral' },
        { id: 'cat_study', name: '공부', code: 'FOC', color: 'sage' },
        { id: 'cat_habit', name: '습관', code: 'VIT', color: 'amber' }
      ],
      activities: [
        { id: 'act_read_30', categoryId: 'cat_read', title: '독서 30분', tier: 'medium', baseXp: 25 },
        { id: 'act_read_book', categoryId: 'cat_read', title: '책 1권 완독', tier: 'mission', baseXp: 100 },
        { id: 'act_walk', categoryId: 'cat_fit', title: '러닝 · 유산소 20분', tier: 'medium', baseXp: 25 },
        { id: 'act_gym', categoryId: 'cat_fit', title: '웨이트 트레이닝 1시간', tier: 'hard', baseXp: 50 },
        { id: 'act_stretch', categoryId: 'cat_fit', title: '스트레칭 · 코어 10분', tier: 'easy', baseXp: 10 },
        { id: 'act_study_30', categoryId: 'cat_study', title: '집중 학습 30분', tier: 'medium', baseXp: 25 },
        { id: 'act_study_deep', categoryId: 'cat_study', title: '딥워크 1시간', tier: 'hard', baseXp: 50 },
        { id: 'act_water', categoryId: 'cat_habit', title: '수분 섭취 · 영양제', tier: 'easy', baseXp: 10 },
        { id: 'act_tidy', categoryId: 'cat_habit', title: '책상 · 환경 정리', tier: 'easy', baseXp: 10 },
        { id: 'act_journal', categoryId: 'cat_habit', title: '일간 회고 작성', tier: 'medium', baseXp: 25 }
      ],
      milestones: [
        { id: 'ms_lv2', scope: 'overall', categoryId: null, targetLevel: 2, title: '가벼운 간식 보상', claimed: false },
        { id: 'ms_lv5', scope: 'overall', categoryId: null, targetLevel: 5, title: '좋아하는 카페 음료', claimed: false },
        { id: 'ms_fit3', scope: 'category', categoryId: 'cat_fit', targetLevel: 3, title: '든든한 식사 보상', claimed: false },
        { id: 'ms_read5', scope: 'category', categoryId: 'cat_read', targetLevel: 5, title: '신간 도서 1권 구매', claimed: false },
        { id: 'ms_lv30', scope: 'overall', categoryId: null, targetLevel: 30, title: '위시리스트 핵심 장비 구매', claimed: false }
      ],
      shopItems: [
        { id: 'shop_coffee', title: '아메리카노 1잔', price: 150 },
        { id: 'shop_dessert', title: '디저트 · 베이커리', price: 300 },
        { id: 'shop_movie', title: '영화 · OTT 자유시간', price: 500 },
        { id: 'shop_dinner', title: '치킨 · 외식 쿠폰', price: 1000 }
      ],
      coupons: [],
      logs: []
    };
  }

  /* ========================================
     Storage Adapter (Ready for Cloud Sync)
     ======================================== */
  const StorageAdapter = {
    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return createDefaultState();
        return this.migrate(JSON.parse(raw));
      } catch (e) {
        console.warn('Failed to load state, using defaults', e);
        return createDefaultState();
      }
    },
    save(s) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      } catch (e) {
        console.warn('Failed to save state', e);
      }
    },
    migrate(parsed) {
      const def = createDefaultState();
      const cats = Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : def.categories;
      return {
        ...def,
        ...parsed,
        version: 2,
        profile: {
          name: parsed.profile?.name && parsed.profile.name !== '별싹이' ? parsed.profile.name : def.profile.name,
          titleId: parsed.profile?.titleId || def.profile.titleId,
          soundOn: typeof parsed.profile?.soundOn === 'boolean' ? parsed.profile.soundOn : true
        },
        ownedSkins: Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length ? parsed.ownedSkins : def.ownedSkins,
        equippedSkin: parsed.equippedSkin || def.equippedSkin,
        categories: cats.map((c, idx) => ({
          id: c.id,
          name: c.name,
          code: c.code || ['INT', 'STR', 'FOC', 'VIT', 'DEX', 'AGI'][idx % 6],
          color: c.color || 'cyan'
        })),
        activities: Array.isArray(parsed.activities) ? parsed.activities : def.activities,
        milestones: Array.isArray(parsed.milestones) ? parsed.milestones : def.milestones,
        shopItems: Array.isArray(parsed.shopItems) ? parsed.shopItems : def.shopItems,
        coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
        logs: Array.isArray(parsed.logs) ? parsed.logs : []
      };
    },
    reset() {
      const fresh = createDefaultState();
      this.save(fresh);
      return fresh;
    }
  };

  /* ========================================
     Modern Low-Register Tactical UI Audio
     ======================================== */
  let audioCtx = null;
  function getAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playFilteredTone(freq, startOffset, duration, type = 'sine', volume = 0.08, filterFreq = 900) {
    if (!state.profile.soundOn) return;
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const SoundFX = {
    tap() {
      // Crisp muted mechanical click / low tick
      playFilteredTone(210, 0, 0.045, 'triangle', 0.09, 650);
      playFilteredTone(320, 0.02, 0.06, 'sine', 0.06, 900);
    },
    bonus() {
      // Calm low-mid confirmation dyad
      playFilteredTone(261.63, 0, 0.14, 'sine', 0.08, 820);
      playFilteredTone(392.0, 0.05, 0.22, 'sine', 0.07, 920);
    },
    levelUp() {
      // Deep tactical RPG rank-up chord (C3 -> G3 -> C4 -> E4)
      playFilteredTone(130.81, 0, 0.42, 'triangle', 0.09, 480);
      playFilteredTone(196.0, 0.06, 0.42, 'sine', 0.08, 620);
      playFilteredTone(261.63, 0.12, 0.48, 'sine', 0.07, 820);
      playFilteredTone(329.63, 0.18, 0.56, 'sine', 0.05, 920);
    },
    buy() {
      // Subtle metallic latch
      playFilteredTone(293.66, 0, 0.06, 'triangle', 0.07, 720);
      playFilteredTone(440.0, 0.045, 0.16, 'sine', 0.06, 900);
    },
    boop() {
      playFilteredTone(180, 0, 0.05, 'sine', 0.06, 520);
    }
  };

  /* ========================================
     Subtle Tactical Spark Burst
     ======================================== */
  const confettiCanvas = document.getElementById('confetti-canvas');
  let confettiAnimId = null;

  function fireSparks(count = 40) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = confettiCanvas.getContext('2d');
    const w = (confettiCanvas.width = window.innerWidth);
    const h = (confettiCanvas.height = window.innerHeight);
    const colors = ['#E5A93B', '#4EA8DE', '#34B68A', '#DCE5F5'];

    const pieces = Array.from({ length: count }, () => ({
      x: w * (0.35 + Math.random() * 0.3),
      y: h * (0.28 + Math.random() * 0.12),
      vx: (Math.random() - 0.5) * 9,
      vy: -4 - Math.random() * 6,
      size: 3 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1
    }));

    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
    function frame() {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2;
        p.life -= 0.018;
        if (p.life <= 0) continue;
        alive = true;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      if (alive) confettiAnimId = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    }
    confettiAnimId = requestAnimationFrame(frame);
  }

  /* ========================================
     Geometric / Pixel Tactical Rank Emblem SVG
     ======================================== */
  function renderEmblemSVG(level, skinId) {
    const skin = EMBLEM_SKINS.find((s) => s.id === skinId) || EMBLEM_SKINS[0];
    const rank = getRank(level);
    const chevrons = level >= 30 ? 3 : level >= 10 ? 2 : 1;

    let chevronPaths = '';
    for (let i = 0; i < chevrons; i++) {
      const y = 70 - i * 13;
      chevronPaths += `<path d="M35 ${y} L50 ${y - 10} L65 ${y}" fill="none" stroke="${i === chevrons - 1 ? skin.primary : skin.secondary}" stroke-width="4.2" stroke-linecap="square" stroke-linejoin="miter"/>`;
    }

    const outerRing = level >= 20
      ? `<polygon points="50,3 91,26 91,74 50,97 9,74 9,26" fill="none" stroke="${skin.primary}" stroke-width="1.2" stroke-dasharray="6 4" opacity="0.7"/>`
      : '';

    const apexDiamond = level >= 5
      ? `<polygon points="50,15 55,21 50,27 45,21" fill="${skin.primary}"/>`
      : `<rect x="47" y="18" width="6" height="6" fill="${skin.secondary}"/>`;

    return `
      <svg viewBox="0 0 100 100" width="96" height="96" role="img" aria-label="랭크 ${rank.code} 엠블럼">
        ${outerRing}
        <polygon points="50,8 86,29 86,71 50,92 14,71 14,29" fill="#0E1422" stroke="${skin.primary}" stroke-width="2.4"/>
        <polygon points="50,14 80,31 80,69 50,86 20,69 20,31" fill="none" stroke="#28354D" stroke-width="1.2"/>
        ${apexDiamond}
        ${chevronPaths}
        <rect x="48.5" y="74" width="3" height="7" fill="${skin.secondary}" opacity="0.8"/>
      </svg>
    `;
  }

  /* ========================================
     Dynamic Polygon Stat Radar Chart SVG
     ======================================== */
  function renderRadarSVG(categories) {
    const list = categories.slice(0, 6);
    const n = list.length;
    if (n < 3) {
      return `<div style="font-family:var(--font-mono);font-size:11px;color:var(--ink-3);text-align:center;">영역 3개 이상 등록 시<br/>레이더 차트 표시</div>`;
    }
    const cx = 86;
    const cy = 70;
    const maxR = 44;

    const levels = list.map((cat) => getLevelProgress(getCategoryXP(state, cat.id), categoryNeedXP).level);
    const scaleMax = Math.max(5, ...levels);

    const pointAt = (i, ratio) => {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
    };

    const gridRings = [0.33, 0.66, 1]
      .map((r) => {
        const pts = list.map((_, i) => pointAt(i, r).join(',')).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="#233048" stroke-width="1"/>`;
      })
      .join('');

    const axes = list
      .map((_, i) => {
        const [x, y] = pointAt(i, 1);
        return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#233048" stroke-width="1"/>`;
      })
      .join('');

    const dataPts = levels
      .map((lv, i) => {
        const ratio = Math.max(0.16, lv / scaleMax);
        return pointAt(i, ratio).join(',');
      })
      .join(' ');

    const vertices = levels
      .map((lv, i) => {
        const ratio = Math.max(0.16, lv / scaleMax);
        const [x, y] = pointAt(i, ratio);
        return `<rect x="${x - 2.5}" y="${y - 2.5}" width="5" height="5" fill="#E5A93B"/>`;
      })
      .join('');

    const labels = list
      .map((cat, i) => {
        const [x, y] = pointAt(i, 1.32);
        return `<text x="${x}" y="${y + 3}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#9AA8C0">${escapeHtml(cat.code || cat.name.slice(0, 3))}</text>`;
      })
      .join('');

    return `
      <svg viewBox="0 0 172 140" width="100%" height="100%" role="img" aria-label="스탯 레이더 차트">
        ${gridRings}
        ${axes}
        <polygon points="${dataPts}" fill="rgba(78, 168, 222, 0.24)" stroke="#4EA8DE" stroke-width="1.8"/>
        ${vertices}
        ${labels}
      </svg>
    `;
  }

  /* ========================================
     UI State
     ======================================== */
  let state = StorageAdapter.load();
  let activeTab = 'today';
  let activeCategoryFilter = 'all';
  let activeRewardSubtab = 'milestones';
  let statusMsgIdx = 0;

  const el = (id) => document.getElementById(id);

  function showToast(msg, type = '') {
    const container = el('toast-container');
    const div = document.createElement('div');
    div.className = `toast ${type}`;
    div.textContent = msg;
    container.appendChild(div);
    setTimeout(() => div.remove(), 2600);
  }

  function showFloatingFX(text, isBonus = false) {
    const layer = el('floating-fx-layer');
    const div = document.createElement('div');
    div.className = `fx-pop ${isBonus ? 'bonus' : ''}`;
    div.textContent = text;
    layer.appendChild(div);
    setTimeout(() => div.remove(), 1000);
  }

  function pulseEmblem(statusText) {
    const box = el('emblem-box');
    box.classList.remove('hop');
    void box.offsetWidth;
    box.classList.add('hop');
    if (statusText) el('hero-status-text').textContent = statusText;
    setTimeout(() => box.classList.remove('hop'), 400);
  }

  function countClaimableMilestones() {
    const overall = getLevelProgress(getTotalEarnedXP(state), overallNeedXP).level;
    return state.milestones.filter((m) => {
      if (m.claimed) return false;
      if (m.scope === 'overall') return overall >= m.targetLevel;
      const catLv = getLevelProgress(getCategoryXP(state, m.categoryId), categoryNeedXP).level;
      return catLv >= m.targetLevel;
    }).length;
  }

  function getActiveTitleName(level) {
    const found = TITLES.find((t) => t.id === state.profile.titleId);
    if (found && level >= found.minLevel) return found.name;
    let fallback = TITLES[0];
    for (const t of TITLES) {
      if (level >= t.minLevel) fallback = t;
    }
    return fallback.name;
  }

  /* ========================================
     Core Actions
     ======================================== */
  function logActivity(activityId, cardEl) {
    const act = state.activities.find((a) => a.id === activityId);
    if (!act) return;
    const cat = state.categories.find((c) => c.id === act.categoryId);

    const prevOverall = getLevelProgress(getTotalEarnedXP(state), overallNeedXP).level;
    const prevCatLv = getLevelProgress(getCategoryXP(state, act.categoryId), categoryNeedXP).level;

    const tk = todayKey();
    const todayCatsBefore = getTodayCategorySet(state.logs);
    const todayCatsAfter = new Set(todayCatsBefore);
    todayCatsAfter.add(act.categoryId);

    const streakBefore = getStreakDays(state.logs);
    const hasTodayLog = state.logs.some((l) => l.dateKey === tk);
    const streakForCalc = hasTodayLog ? streakBefore : streakBefore + 1;

    const { earnedXp, streakPct, balancePct } = computeEffectiveXP(
      act.baseXp,
      streakForCalc,
      todayCatsAfter.size
    );

    const entry = {
      id: uid('log'),
      activityId: act.id,
      categoryId: act.categoryId,
      title: act.title,
      baseXp: act.baseXp,
      earnedXp,
      streakPct,
      balancePct,
      bonusCoins: 0,
      dateKey: tk,
      createdAt: new Date().toISOString()
    };

    state.logs.unshift(entry);
    state.coins += earnedXp;

    const triggeredBalanceNow = todayCatsBefore.size < 3 && todayCatsAfter.size >= 3;
    const nextOverall = getLevelProgress(getTotalEarnedXP(state), overallNeedXP).level;
    const nextCatLv = getLevelProgress(getCategoryXP(state, act.categoryId), categoryNeedXP).level;

    let levelUpChest = 0;
    let catLevelUpChest = 0;
    if (nextOverall > prevOverall) {
      for (let lv = prevOverall + 1; lv <= nextOverall; lv++) {
        levelUpChest += 50 + lv * 10;
      }
    }
    if (nextCatLv > prevCatLv) {
      for (let lv = prevCatLv + 1; lv <= nextCatLv; lv++) {
        catLevelUpChest += 25 + lv * 5;
      }
    }
    entry.bonusCoins = levelUpChest + catLevelUpChest;
    state.coins += entry.bonusCoins;

    StorageAdapter.save(state);

    if (cardEl) {
      cardEl.classList.remove('just-done');
      void cardEl.offsetWidth;
      cardEl.classList.add('just-done');
    }

    if (nextOverall > prevOverall || nextCatLv > prevCatLv) {
      SoundFX.levelUp();
      fireSparks(52);
      pulseEmblem(`레벨 상승 · LV.${String(nextOverall).padStart(2, '0')}`);
      openLevelUpModal({
        title: nextOverall > prevOverall ? `LV.${nextOverall} 달성` : `${cat ? cat.name : '영역'} LV.${nextCatLv} 달성`,
        subtitle:
          nextOverall > prevOverall && nextCatLv > prevCatLv
            ? `${cat ? cat.name : '영역'} 스탯도 LV.${nextCatLv}로 동시 상승`
            : `누적 경험치 기준 충족`,
        bonusCoins: entry.bonusCoins,
        newLevel: nextOverall
      });
    } else if (triggeredBalanceNow) {
      SoundFX.bonus();
      fireSparks(28);
      showFloatingFX(`BALANCE +20% // +${earnedXp}`, true);
      showToast('오늘 3영역 밸런스 보너스 활성화 (+20%)', 'bonus');
      pulseEmblem('밸런스 보너스 활성 (+20%)');
    } else {
      SoundFX.tap();
      showFloatingFX(`+${earnedXp} XP`, false);
      pulseEmblem(`기록 완료 · +${earnedXp} XP`);
    }

    renderAll();
  }

  function undoLog(logId) {
    const idx = state.logs.findIndex((l) => l.id === logId);
    if (idx === -1) return;
    const removed = state.logs[idx];
    state.logs.splice(idx, 1);
    state.coins = Math.max(0, state.coins - (removed.earnedXp || 0) - (removed.bonusCoins || 0));
    StorageAdapter.save(state);
    showToast(`'${removed.title}' 기록 취소`);
    renderAll();
  }

  function claimMilestone(milestoneId) {
    const m = state.milestones.find((x) => x.id === milestoneId);
    if (!m || m.claimed) return;
    m.claimed = true;
    state.coins += 50;
    StorageAdapter.save(state);
    SoundFX.levelUp();
    fireSparks(44);
    pulseEmblem('보상 수령 완료');
    openSimpleCelebration('보상 수령 완료', m.title, '추가 보너스 +50 코인 지급');
    renderAll();
  }

  function buyShopItem(itemId) {
    const item = state.shopItems.find((x) => x.id === itemId);
    if (!item) return;
    if (state.coins < item.price) {
      showToast(`코인 ${item.price - state.coins} 부족`);
      return;
    }
    state.coins -= item.price;
    state.coupons.unshift({
      id: uid('cpn'),
      title: item.title,
      price: item.price,
      boughtAt: new Date().toISOString(),
      used: false
    });
    StorageAdapter.save(state);
    SoundFX.buy();
    showToast(`'${item.title}' 쿠폰 발급 완료`, 'bonus');
    renderAll();
  }

  function toggleCouponUsed(couponId) {
    const c = state.coupons.find((x) => x.id === couponId);
    if (!c) return;
    c.used = !c.used;
    StorageAdapter.save(state);
    SoundFX.boop();
    renderAll();
  }

  function buyOrEquipSkin(skinId) {
    const skin = EMBLEM_SKINS.find((s) => s.id === skinId);
    if (!skin) return;
    const owned = state.ownedSkins.includes(skin.id);
    if (!owned) {
      if (state.coins < skin.price) {
        showToast(`코인 ${skin.price - state.coins} 부족`);
        return;
      }
      state.coins -= skin.price;
      state.ownedSkins.push(skin.id);
      state.equippedSkin = skin.id;
      SoundFX.buy();
      fireSparks(28);
      showToast(`'${skin.name}' 적용 완료`, 'bonus');
    } else {
      state.equippedSkin = skin.id;
      SoundFX.boop();
      showToast(`'${skin.name}' 장착`);
    }
    StorageAdapter.save(state);
    renderAll();
  }

  function selectTitle(titleId) {
    const t = TITLES.find((x) => x.id === titleId);
    if (!t) return;
    state.profile.titleId = t.id;
    StorageAdapter.save(state);
    SoundFX.boop();
    renderAll();
  }

  /* ========================================
     Render: Hero Status Window
     ======================================== */
  function renderHero() {
    const totalXp = getTotalEarnedXP(state);
    const prog = getLevelProgress(totalXp, overallNeedXP);
    const rank = getRank(prog.level);
    const streak = getStreakDays(state.logs);
    const streakPct = getStreakBonusPct(streak);
    const tk = todayKey();
    const todayLogs = state.logs.filter((l) => l.dateKey === tk);
    const todayXp = todayLogs.reduce((s, l) => s + l.earnedXp, 0);
    const todayCats = getTodayCategorySet(state.logs);

    el('emblem-box').innerHTML = renderEmblemSVG(prog.level, state.equippedSkin);
    el('hero-rank-code').textContent = `RANK ${rank.code}`;
    el('radar-box').innerHTML = renderRadarSVG(state.categories);
    el('hero-tier-label').textContent = `${rank.code} · ${rank.label}`;
    el('hero-name').textContent = state.profile.name || '플레이어';
    el('hero-level-inline').textContent = `LV.${String(prog.level).padStart(2, '0')}`;
    el('hero-title').textContent = getActiveTitleName(prog.level);
    el('hero-coins').textContent = state.coins.toLocaleString('ko-KR');

    el('hero-xp-numbers').textContent = `${prog.currentXp.toLocaleString('ko-KR')} / ${prog.needXp.toLocaleString('ko-KR')} XP`;
    el('hero-xp-fill').style.width = `${prog.percent}%`;
    const track = el('hero-xp-track');
    track.setAttribute('aria-valuemax', prog.needXp);
    track.setAttribute('aria-valuenow', prog.currentXp);

    el('stat-streak').textContent = `${streak}D`;
    el('stat-streak-bonus').textContent = streakPct > 0 ? `+${streakPct}% 활성` : '3D +10%';

    const balanceBox = el('balance-box');
    balanceBox.classList.toggle('balanced', todayCats.size >= 3);
    el('balance-dots').innerHTML = [0, 1, 2]
      .map((i) => `<span class="b-dot ${i < todayCats.size ? 'filled' : ''}"></span>`)
      .join('');
    el('stat-balance-text').textContent = todayCats.size >= 3 ? '+20% 활성' : `${todayCats.size}/3 (+20%)`;

    el('stat-today-xp').textContent = `${todayXp}`;
    el('stat-today-count').textContent = `${todayLogs.length} LOGS`;

    el('btn-sound-toggle').innerHTML = state.profile.soundOn
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;

    const claimable = countClaimableMilestones();
    el('desktop-reward-dot').hidden = claimable === 0;
    el('mobile-reward-dot').hidden = claimable === 0;

    const unclaimed = state.milestones.filter((m) => !m.claimed);
    const bar = el('next-milestone-bar');
    if (unclaimed.length === 0) {
      el('next-milestone-kicker').textContent = 'MILESTONE';
      el('next-milestone-title').textContent = '모든 목표 완료 · 새 보상 등록 가능';
      el('next-milestone-badge').textContent = 'ADD';
      el('next-milestone-badge').className = 'next-milestone-badge';
    } else {
      const annotated = unclaimed.map((m) => {
        const curLv =
          m.scope === 'overall'
            ? prog.level
            : getLevelProgress(getCategoryXP(state, m.categoryId), categoryNeedXP).level;
        const diff = m.targetLevel - curLv;
        const cat = state.categories.find((c) => c.id === m.categoryId);
        const cond = m.scope === 'overall' ? `LV.${m.targetLevel}` : `${cat ? cat.code : 'STAT'} LV.${m.targetLevel}`;
        return { m, diff, cond };
      });
      annotated.sort((a, b) => a.diff - b.diff);
      const best = annotated[0];
      el('next-milestone-kicker').textContent = best.diff <= 0 ? 'UNLOCKED' : 'NEXT REWARD';
      el('next-milestone-title').textContent = `${best.cond} · ${best.m.title}`;
      el('next-milestone-badge').textContent = best.diff <= 0 ? 'CLAIM' : `-${best.diff} LV`;
      el('next-milestone-badge').className = `next-milestone-badge ${best.diff <= 0 ? 'ready' : ''}`;
    }
    bar.onclick = () => {
      activeRewardSubtab = 'milestones';
      switchTab('rewards');
    };
  }

  /* ========================================
     Tab 1: 오늘 (One-Tap Action Deck)
     ======================================== */
  function renderTodayTab() {
    const tk = todayKey();
    const todayLogs = state.logs.filter((l) => l.dateKey === tk);
    const streak = getStreakDays(state.logs);
    const calcStreak = todayLogs.length > 0 ? streak : streak + 1;
    const todayCats = getTodayCategorySet(state.logs);

    const doneCountMap = {};
    todayLogs.forEach((l) => {
      doneCountMap[l.activityId] = (doneCountMap[l.activityId] || 0) + 1;
    });

    const filtered =
      activeCategoryFilter === 'all'
        ? state.activities
        : state.activities.filter((a) => a.categoryId === activeCategoryFilter);

    const chipsHtml = `
      <div class="chip-row" role="tablist" aria-label="영역 필터">
        <button type="button" class="chip ${activeCategoryFilter === 'all' ? 'active' : ''}" data-filter="all">ALL</button>
        ${state.categories
          .map((cat) => {
            const c = getColor(cat.color);
            return `<button type="button" class="chip ${activeCategoryFilter === cat.id ? 'active' : ''}" data-filter="${cat.id}">
              <span class="chip-dot" style="background:${c.main}"></span>
              ${escapeHtml(cat.code)} · ${escapeHtml(cat.name)}
            </button>`;
          })
          .join('')}
      </div>
    `;

    const cardsHtml =
      filtered.length === 0
        ? `<div class="panel empty-state">등록된 활동이 없습니다. + 활동 추가 버튼으로 등록하세요.</div>`
        : `<div class="activity-grid">
            ${filtered
              .map((act) => {
                const cat = state.categories.find((c) => c.id === act.categoryId);
                const c = getColor(cat ? cat.color : 'cyan');
                const tierMeta = getTierMeta(act.tier, act.baseXp);
                const afterCats = new Set(todayCats);
                afterCats.add(act.categoryId);
                const { earnedXp, totalPct } = computeEffectiveXP(act.baseXp, calcStreak, afterCats.size);
                const count = doneCountMap[act.id] || 0;
                return `
                  <button type="button" class="activity-card" data-log-activity="${act.id}">
                    ${count > 0 ? `<span class="done-count-badge">×${count}</span>` : ''}
                    <span class="activity-accent-bar" style="background:${c.main}"></span>
                    <span class="activity-info">
                      <span class="activity-title">${escapeHtml(act.title)}</span>
                      <span class="activity-meta">
                        <span class="cat-tag" style="background:${c.soft};color:${c.dark}">${escapeHtml(cat ? cat.name : '기타')}</span>
                        <span class="tier-tag">${tierMeta.code}</span>
                        ${totalPct > 0 ? `<span style="color:var(--emerald)">+${totalPct}%</span>` : `<span>${act.baseXp} XP</span>`}
                      </span>
                    </span>
                    <span class="activity-xp-btn">
                      <span class="xp-val">+${earnedXp}</span>
                      <span class="xp-lbl">XP / C</span>
                    </span>
                  </button>
                `;
              })
              .join('')}
          </div>`;

    const logHtml =
      todayLogs.length === 0
        ? `<div class="empty-state">오늘 기록된 항목이 없습니다.</div>`
        : `<div class="log-list">
            ${todayLogs
              .map((l) => {
                const cat = state.categories.find((c) => c.id === l.categoryId);
                const col = getColor(cat ? cat.color : 'cyan').main;
                return `
                  <div class="log-item">
                    <div class="log-item-left">
                      <span class="log-code-dot" style="background:${col}"></span>
                      <div class="log-text">
                        <div class="log-title">${escapeHtml(l.title)}</div>
                        <div class="log-time">${formatTime(l.createdAt)}${l.balancePct > 0 ? ' · BAL+20%' : ''}${l.streakPct > 0 ? ` · STK+${l.streakPct}%` : ''}</div>
                      </div>
                    </div>
                    <div class="log-item-right">
                      <span class="log-gain">+${l.earnedXp}</span>
                      <button type="button" class="undo-btn" data-undo-log="${l.id}">취소</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>`;

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">오늘의 기록</h2>
          <p class="section-sub">항목 탭 즉시 XP · 코인 적립</p>
        </div>
        <button type="button" class="btn-primary" id="btn-add-activity-inline">+ 활동 추가</button>
      </div>
      ${chipsHtml}
      ${cardsHtml}

      <section class="panel stack-top">
        <div class="section-header" style="margin-bottom:10px">
          <h3 class="section-title" style="font-size:15px">오늘 로그 <span class="mono" style="color:var(--ink-3)">(${todayLogs.length})</span></h3>
        </div>
        ${logHtml}
      </section>
    `;
  }

  /* ========================================
     Tab 2: 스탯 (Categories, Weights, Manage)
     ======================================== */
  function renderGrowthTab() {
    const catCards = state.categories
      .map((cat) => {
        const c = getColor(cat.color);
        const xp = getCategoryXP(state, cat.id);
        const prog = getLevelProgress(xp, categoryNeedXP);
        const actCount = state.activities.filter((a) => a.categoryId === cat.id).length;
        return `
          <div class="cat-card">
            <div class="cat-card-top">
              <div class="cat-identity">
                <div class="cat-code-badge" style="background:${c.soft};border-color:${c.main};color:${c.dark}">${escapeHtml(cat.code)}</div>
                <div>
                  <div class="cat-name">${escapeHtml(cat.name)}</div>
                  <div class="cat-total">${xp.toLocaleString('ko-KR')} XP · ${actCount} 항목</div>
                </div>
              </div>
              <span class="cat-level-badge" style="background:${c.main}">LV.${prog.level}</span>
            </div>
            <div>
              <div class="xp-label-row" style="font-size:11.5px">
                <span>다음 레벨</span>
                <span class="xp-numbers">${prog.currentXp} / ${prog.needXp}</span>
              </div>
              <div class="xp-track thin">
                <div class="xp-fill" style="width:${prog.percent}%; background:${c.main}"></div>
              </div>
            </div>
            <div class="cat-actions">
              <button type="button" class="btn-secondary" style="padding:5px 9px;font-size:11.5px" data-edit-cat="${cat.id}">수정</button>
              <button type="button" class="btn-danger" data-del-cat="${cat.id}">삭제</button>
            </div>
          </div>
        `;
      })
      .join('');

    const actRows = state.activities
      .map((act) => {
        const cat = state.categories.find((c) => c.id === act.categoryId);
        const c = getColor(cat ? cat.color : 'cyan');
        const t = getTierMeta(act.tier, act.baseXp);
        return `
          <div class="log-item">
            <div class="log-item-left">
              <span class="log-code-dot" style="background:${c.main}"></span>
              <div class="log-text">
                <div class="log-title">${escapeHtml(act.title)}</div>
                <div class="log-time">${escapeHtml(cat ? cat.code : 'ETC')} · ${t.code} · ${act.baseXp} XP</div>
              </div>
            </div>
            <div class="log-item-right">
              <button type="button" class="undo-btn" data-edit-act="${act.id}">수정</button>
              <button type="button" class="undo-btn" data-del-act="${act.id}">삭제</button>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">성장 스탯</h2>
          <p class="section-sub">영역별 레벨 및 활동 가중치 관리</p>
        </div>
        <button type="button" class="btn-primary" id="btn-add-cat">+ 영역 추가</button>
      </div>
      <div class="category-grid">${catCards}</div>

      <section class="panel stack-top">
        <div class="section-header" style="margin-bottom:10px">
          <div>
            <h3 class="section-title" style="font-size:15px">활동 목록</h3>
            <p class="section-sub">등급 선택 또는 XP 직접 지정</p>
          </div>
          <button type="button" class="btn-secondary" id="btn-add-act-growth">+ 활동 추가</button>
        </div>
        <div class="log-list">${actRows || `<div class="empty-state">등록된 활동이 없습니다.</div>`}</div>
      </section>

      <section class="panel stack-top">
        <h3 class="section-title" style="font-size:15px;margin-bottom:10px">경험치 가중치 기준</h3>
        <div class="weight-grid">
          ${DIFFICULTY_TIERS.map(
            (t) => `
            <div class="weight-box">
              <div class="tier">RANK ${t.code} · ${t.label}</div>
              <div class="xp">${t.xp} XP</div>
              <div class="desc">${t.desc}</div>
            </div>
          `
          ).join('')}
        </div>
        <p class="section-sub mono" style="margin-top:12px;line-height:1.7;font-size:11.5px">
          • OVERALL : 50 + 20 × (LV - 1) XP (LV.30 누적 9,570 XP)<br/>
          • STAT    : 30 + 15 × (LV - 1) XP<br/>
          • STREAK  : 3D +10% · 7D +20% · 14D +30% · 30D +50%<br/>
          • BALANCE : 당일 3개 이상 영역 달성 시 +20%
        </p>
      </section>
    `;
  }

  /* ========================================
     Tab 3: 보상 (Milestones, Shop, Emblem Skins)
     ======================================== */
  function renderRewardsTab() {
    const overallLv = getLevelProgress(getTotalEarnedXP(state), overallNeedXP).level;

    const subtabs = `
      <div class="subtab-bar">
        <button type="button" class="chip ${activeRewardSubtab === 'milestones' ? 'active' : ''}" data-rsub="milestones">레벨 보상</button>
        <button type="button" class="chip ${activeRewardSubtab === 'shop' ? 'active' : ''}" data-rsub="shop">코인 상점</button>
        <button type="button" class="chip ${activeRewardSubtab === 'emblem' ? 'active' : ''}" data-rsub="emblem">엠블럼 · 칭호</button>
      </div>
    `;

    let body = '';
    if (activeRewardSubtab === 'milestones') {
      const cards = state.milestones
        .map((m) => {
          const cat = state.categories.find((c) => c.id === m.categoryId);
          const curLv =
            m.scope === 'overall'
              ? overallLv
              : getLevelProgress(getCategoryXP(state, m.categoryId), categoryNeedXP).level;
          const unlocked = curLv >= m.targetLevel;
          const cond =
            m.scope === 'overall' ? `OVERALL LV.${m.targetLevel}` : `${cat ? cat.code : 'STAT'} LV.${m.targetLevel}`;
          return `
            <div class="reward-card ${m.claimed ? 'claimed' : unlocked ? 'unlocked' : ''}">
              <div class="reward-top">
                <div>
                  <div class="reward-title">${escapeHtml(m.title)}</div>
                  <div class="reward-cond">${escapeHtml(cond)} (현재 LV.${curLv})</div>
                </div>
                <span class="reward-code">LV.${m.targetLevel}</span>
              </div>
              <div class="reward-footer">
                <button type="button" class="undo-btn" data-del-ms="${m.id}">삭제</button>
                ${
                  m.claimed
                    ? `<span class="cat-tag mono" style="background:var(--emerald-soft);color:var(--emerald);padding:5px 9px">CLAIMED</span>`
                    : unlocked
                    ? `<button type="button" class="btn-primary emerald" style="padding:7px 12px;font-size:12.5px" data-claim-ms="${m.id}">보상 수령</button>`
                    : `<span class="cat-tag mono" style="background:var(--surface-2);color:var(--ink-3);padding:5px 9px">-${m.targetLevel - curLv} LV</span>`
                }
              </div>
            </div>
          `;
        })
        .join('');

      body = `
        <div class="section-header">
          <div>
            <h2 class="section-title">레벨 보상 마일스톤</h2>
            <p class="section-sub">목표 레벨 도달 시 현실 보상 수령</p>
          </div>
          <button type="button" class="btn-primary" id="btn-add-ms">+ 보상 추가</button>
        </div>
        <div class="reward-grid">${cards || `<div class="panel empty-state">등록된 보상이 없습니다.</div>`}</div>
      `;
    } else if (activeRewardSubtab === 'shop') {
      const shopCards = state.shopItems
        .map((s) => {
          const canBuy = state.coins >= s.price;
          return `
            <div class="reward-card">
              <div class="reward-top">
                <div>
                  <div class="reward-title">${escapeHtml(s.title)}</div>
                  <div class="reward-cond">${s.price.toLocaleString('ko-KR')} COINS</div>
                </div>
                <span class="reward-code">CPN</span>
              </div>
              <div class="reward-footer">
                <button type="button" class="undo-btn" data-del-shop="${s.id}">삭제</button>
                <button type="button" class="btn-primary" style="padding:7px 12px;font-size:12.5px;${canBuy ? '' : 'opacity:0.4;pointer-events:none'}" data-buy-shop="${s.id}">
                  ${canBuy ? '쿠폰 발급' : '코인 부족'}
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      const couponsHtml =
        state.coupons.length === 0
          ? `<div class="empty-state">발급된 쿠폰이 없습니다.</div>`
          : `<div class="log-list">
              ${state.coupons
                .map(
                  (c) => `
                <div class="log-item" style="${c.used ? 'opacity:0.55' : ''}">
                  <div class="log-item-left">
                    <span class="log-code-dot" style="background:${c.used ? 'var(--ink-3)' : 'var(--amber)'}"></span>
                    <div class="log-text">
                      <div class="log-title" style="${c.used ? 'text-decoration:line-through' : ''}">${escapeHtml(c.title)}</div>
                      <div class="log-time">${c.price.toLocaleString('ko-KR')} C · ${c.used ? 'USED' : 'AVAILABLE'}</div>
                    </div>
                  </div>
                  <button type="button" class="btn-secondary" style="padding:5px 9px;font-size:11.5px" data-toggle-coupon="${c.id}">
                    ${c.used ? '복구' : '사용 완료'}
                  </button>
                </div>
              `
                )
                .join('')}
            </div>`;

      body = `
        <div class="section-header">
          <div>
            <h2 class="section-title">코인 상점</h2>
            <p class="section-sub">보유 코인 <span class="mono" style="color:var(--amber)">${state.coins.toLocaleString('ko-KR')}</span></p>
          </div>
          <button type="button" class="btn-primary" id="btn-add-shop">+ 상품 추가</button>
        </div>
        <div class="reward-grid">${shopCards}</div>
        <section class="panel stack-top">
          <h3 class="section-title" style="font-size:15px;margin-bottom:10px">보유 쿠폰 <span class="mono" style="color:var(--ink-3)">(${state.coupons.filter((c) => !c.used).length})</span></h3>
          ${couponsHtml}
        </section>
      `;
    } else {
      const skinCards = EMBLEM_SKINS.map((s) => {
        const owned = state.ownedSkins.includes(s.id);
        const equipped = state.equippedSkin === s.id;
        return `
          <div class="reward-card ${equipped ? 'unlocked' : ''}">
            <div class="reward-top">
              <div>
                <div class="reward-title">${escapeHtml(s.name)}</div>
                <div class="reward-cond">${escapeHtml(s.desc)}</div>
              </div>
              <span class="reward-code" style="border-color:${s.primary};color:${s.primary}">${s.code}</span>
            </div>
            <div class="reward-footer">
              <span class="mono" style="font-size:11.5px;color:var(--ink-3)">${owned ? (equipped ? 'EQUIPPED' : 'OWNED') : `${s.price} C`}</span>
              <button type="button" class="${equipped ? 'btn-secondary' : owned ? 'btn-primary emerald' : 'btn-primary'}" style="padding:7px 12px;font-size:12px" data-skin="${s.id}">
                ${equipped ? '착용 중' : owned ? '장착' : '구매'}
              </button>
            </div>
          </div>
        `;
      }).join('');

      const titleChips = TITLES.map((t) => {
        const unlocked = overallLv >= t.minLevel;
        const active = state.profile.titleId === t.id;
        return `
          <button type="button" class="chip mono ${active ? 'active' : ''}" ${unlocked ? `data-title="${t.id}"` : 'disabled'} style="${unlocked ? '' : 'opacity:0.4;cursor:not-allowed'}">
            ${escapeHtml(t.name)} ${unlocked ? '' : `(LV.${t.minLevel})`}
          </button>
        `;
      }).join('');

      body = `
        <div class="section-header">
          <div>
            <h2 class="section-title">엠블럼 프레임 · 칭호</h2>
            <p class="section-sub">코인으로 랭크 엠블럼 컬러를 해제하고 장착합니다</p>
          </div>
        </div>
        <div class="reward-grid">${skinCards}</div>
        <section class="panel stack-top">
          <h3 class="section-title" style="font-size:15px;margin-bottom:10px">칭호 선택</h3>
          <div class="chip-row" style="flex-wrap:wrap;overflow:visible">${titleChips}</div>
        </section>
      `;
    }

    return `${subtabs}${body}`;
  }

  /* ========================================
     Tab 4: 로그 & 설정
     ======================================== */
  function renderHistoryTab() {
    const days = [];
    const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const tk = todayKey();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dk = todayKey(d);
      const xp = state.logs.filter((l) => l.dateKey === dk).reduce((s, l) => s + l.earnedXp, 0);
      days.push({ dk, label: i === 0 ? 'NOW' : dayNames[d.getDay()], xp, isToday: dk === tk });
    }
    const maxXp = Math.max(50, ...days.map((d) => d.xp));
    const totalXp = getTotalEarnedXP(state);
    const weekXp = days.reduce((s, d) => s + d.xp, 0);
    const claimedCount = state.milestones.filter((m) => m.claimed).length;
    const recentLogs = state.logs.slice(0, 20);

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">로그 & 설정</h2>
          <p class="section-sub">주간 획득 추이 및 데이터 백업</p>
        </div>
      </div>

      <section class="panel">
        <div class="status-strip" style="margin-top:0">
          <div class="status-box">
            <span class="label">TOTAL XP</span>
            <span class="value">${totalXp.toLocaleString('ko-KR')}</span>
          </div>
          <div class="status-box">
            <span class="label">7D XP</span>
            <span class="value">${weekXp.toLocaleString('ko-KR')}</span>
          </div>
          <div class="status-box">
            <span class="label">CLAIMED</span>
            <span class="value">${claimedCount}</span>
          </div>
        </div>
        <div class="week-chart" aria-label="최근 7일 경험치 그래프">
          ${days
            .map((d) => {
              const h = Math.round((d.xp / maxXp) * 100);
              return `
                <div class="week-col">
                  <span class="week-val">${d.xp > 0 ? d.xp : ''}</span>
                  <div class="week-bar-track">
                    <div class="week-bar-fill ${d.isToday ? 'today' : ''}" style="height:${d.xp > 0 ? Math.max(6, h) : 0}%"></div>
                  </div>
                  <span class="week-day ${d.isToday ? 'today' : ''}">${d.label}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>

      <section class="panel">
        <h3 class="section-title" style="font-size:15px;margin-bottom:10px">최근 활동 로그</h3>
        ${
          recentLogs.length === 0
            ? `<div class="empty-state">기록이 없습니다.</div>`
            : `<div class="log-list">
                ${recentLogs
                  .map((l) => {
                    const cat = state.categories.find((c) => c.id === l.categoryId);
                    const col = getColor(cat ? cat.color : 'cyan').main;
                    return `
                      <div class="log-item">
                        <div class="log-item-left">
                          <span class="log-code-dot" style="background:${col}"></span>
                          <div class="log-text">
                            <div class="log-title">${escapeHtml(l.title)}</div>
                            <div class="log-time">${formatDateShort(l.dateKey)} ${formatTime(l.createdAt)}</div>
                          </div>
                        </div>
                        <div class="log-item-right">
                          <span class="log-gain">+${l.earnedXp}</span>
                          <button type="button" class="undo-btn" data-undo-log="${l.id}">취소</button>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </section>

      <section class="panel">
        <h3 class="section-title" style="font-size:15px;margin-bottom:10px">시스템 설정</h3>
        <div class="settings-row">
          <div>
            <div class="settings-label">플레이어 이름</div>
            <div class="settings-desc">${escapeHtml(state.profile.name)}</div>
          </div>
          <button type="button" class="btn-secondary" id="btn-rename">변경</button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">UI 사운드</div>
            <div class="settings-desc">저음 클릭 · 랭크업 코드</div>
          </div>
          <button type="button" class="btn-secondary" id="btn-sound-row">${state.profile.soundOn ? 'ON' : 'OFF'}</button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">JSON 백업</div>
            <div class="settings-desc">기기 간 이동 및 보관</div>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn-secondary" id="btn-export">내보내기</button>
            <button type="button" class="btn-secondary" id="btn-import">불러오기</button>
            <input type="file" id="import-file" accept="application/json" hidden />
          </div>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">초기화</div>
            <div class="settings-desc">모든 로그와 코인을 리셋합니다</div>
          </div>
          <button type="button" class="btn-danger" id="btn-reset">초기화</button>
        </div>
      </section>
    `;
  }

  /* ========================================
     Render & Event Wiring
     ======================================== */
  function renderAll() {
    renderHero();
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === activeTab);
    });
    const content = el('tab-content');
    if (activeTab === 'today') content.innerHTML = renderTodayTab();
    else if (activeTab === 'growth') content.innerHTML = renderGrowthTab();
    else if (activeTab === 'rewards') content.innerHTML = renderRewardsTab();
    else content.innerHTML = renderHistoryTab();
    bindTabEvents();
  }

  function switchTab(tab) {
    activeTab = tab;
    renderAll();
  }

  function bindTabEvents() {
    const content = el('tab-content');
    content.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.onclick = () => {
        activeCategoryFilter = btn.dataset.filter;
        renderAll();
      };
    });
    content.querySelectorAll('[data-log-activity]').forEach((btn) => {
      btn.onclick = () => logActivity(btn.dataset.logActivity, btn);
    });
    content.querySelectorAll('[data-undo-log]').forEach((btn) => {
      btn.onclick = () => undoLog(btn.dataset.undoLog);
    });
    const addInline = el('btn-add-activity-inline');
    if (addInline) addInline.onclick = () => openActivityModal();
    const addActGrowth = el('btn-add-act-growth');
    if (addActGrowth) addActGrowth.onclick = () => openActivityModal();
    const addCat = el('btn-add-cat');
    if (addCat) addCat.onclick = () => openCategoryModal();

    content.querySelectorAll('[data-edit-cat]').forEach((btn) => {
      btn.onclick = () => openCategoryModal(btn.dataset.editCat);
    });
    content.querySelectorAll('[data-del-cat]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.delCat;
        if (state.categories.length <= 1) {
          showToast('최소 1개 영역은 유지해야 합니다.');
          return;
        }
        if (!confirm('영역을 삭제할까요? 연결된 활동은 첫 번째 영역으로 이동됩니다.')) return;
        state.categories = state.categories.filter((c) => c.id !== id);
        const fallbackId = state.categories[0].id;
        state.activities.forEach((a) => {
          if (a.categoryId === id) a.categoryId = fallbackId;
        });
        state.milestones = state.milestones.filter((m) => m.categoryId !== id);
        if (activeCategoryFilter === id) activeCategoryFilter = 'all';
        StorageAdapter.save(state);
        renderAll();
      };
    });
    content.querySelectorAll('[data-edit-act]').forEach((btn) => {
      btn.onclick = () => openActivityModal(btn.dataset.editAct);
    });
    content.querySelectorAll('[data-del-act]').forEach((btn) => {
      btn.onclick = () => {
        state.activities = state.activities.filter((a) => a.id !== btn.dataset.delAct);
        StorageAdapter.save(state);
        renderAll();
      };
    });
    content.querySelectorAll('[data-rsub]').forEach((btn) => {
      btn.onclick = () => {
        activeRewardSubtab = btn.dataset.rsub;
        renderAll();
      };
    });
    const addMs = el('btn-add-ms');
    if (addMs) addMs.onclick = () => openMilestoneModal();
    content.querySelectorAll('[data-claim-ms]').forEach((btn) => {
      btn.onclick = () => claimMilestone(btn.dataset.claimMs);
    });
    content.querySelectorAll('[data-del-ms]').forEach((btn) => {
      btn.onclick = () => {
        state.milestones = state.milestones.filter((m) => m.id !== btn.dataset.delMs);
        StorageAdapter.save(state);
        renderAll();
      };
    });
    const addShop = el('btn-add-shop');
    if (addShop) addShop.onclick = () => openShopModal();
    content.querySelectorAll('[data-buy-shop]').forEach((btn) => {
      btn.onclick = () => buyShopItem(btn.dataset.buyShop);
    });
    content.querySelectorAll('[data-del-shop]').forEach((btn) => {
      btn.onclick = () => {
        state.shopItems = state.shopItems.filter((s) => s.id !== btn.dataset.delShop);
        StorageAdapter.save(state);
        renderAll();
      };
    });
    content.querySelectorAll('[data-toggle-coupon]').forEach((btn) => {
      btn.onclick = () => toggleCouponUsed(btn.dataset.toggleCoupon);
    });
    content.querySelectorAll('[data-skin]').forEach((btn) => {
      btn.onclick = () => buyOrEquipSkin(btn.dataset.skin);
    });
    content.querySelectorAll('[data-title]').forEach((btn) => {
      btn.onclick = () => selectTitle(btn.dataset.title);
    });
    const renameBtn = el('btn-rename');
    if (renameBtn) {
      renameBtn.onclick = () => {
        const next = prompt('플레이어 이름:', state.profile.name);
        if (next && next.trim()) {
          state.profile.name = next.trim().slice(0, 14);
          StorageAdapter.save(state);
          renderAll();
        }
      };
    }
    const soundRow = el('btn-sound-row');
    if (soundRow) soundRow.onclick = () => toggleSound();

    const exportBtn = el('btn-export');
    if (exportBtn) {
      exportBtn.onclick = () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `levelup-backup-${todayKey()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('백업 파일 저장 완료', 'bonus');
      };
    }
    const importBtn = el('btn-import');
    const importFile = el('import-file');
    if (importBtn && importFile) {
      importBtn.onclick = () => importFile.click();
      importFile.onchange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            state = StorageAdapter.migrate(JSON.parse(reader.result));
            StorageAdapter.save(state);
            showToast('백업 데이터 복원 완료', 'bonus');
            renderAll();
          } catch {
            showToast('올바른 JSON 파일이 아닙니다.');
          }
        };
        reader.readAsText(file);
      };
    }
    const resetBtn = el('btn-reset');
    if (resetBtn) {
      resetBtn.onclick = () => {
        if (!confirm('모든 로그와 코인을 초기화할까요?')) return;
        state = StorageAdapter.reset();
        showToast('초기화 완료');
        renderAll();
      };
    }
  }

  /* ========================================
     Modals
     ======================================== */
  function closeModal() {
    el('modal-root').innerHTML = '';
  }

  function showModal(html) {
    el('modal-root').innerHTML = `<div class="modal-backdrop" id="modal-backdrop"><div class="modal-card corner-frame" role="dialog" aria-modal="true">${html}</div></div>`;
    el('modal-backdrop').onclick = (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    };
  }

  function openLevelUpModal({ title, subtitle, bonusCoins, newLevel }) {
    const rank = getRank(newLevel);
    showModal(`
      <div class="modal-celebration">
        <div style="width:104px;height:104px;margin:0 auto 8px">${renderEmblemSVG(newLevel, state.equippedSkin)}</div>
        <div class="rank-code" style="display:inline-block;margin-bottom:8px">RANK ${rank.code} · ${rank.label}</div>
        <h2 class="modal-title" style="margin-bottom:6px">${escapeHtml(title)}</h2>
        <p class="section-sub">${escapeHtml(subtitle)}</p>
        <div class="celebration-reward">BONUS +${bonusCoins} COINS</div>
        <button type="button" class="btn-primary" style="width:100%;padding:11px" id="btn-close-celeb">확인</button>
      </div>
    `);
    el('btn-close-celeb').onclick = closeModal;
  }

  function openSimpleCelebration(heading, itemText, sub) {
    showModal(`
      <div class="modal-celebration">
        <div class="rank-code" style="display:inline-block;margin-bottom:10px">REWARD</div>
        <h2 class="modal-title" style="margin-bottom:6px">${escapeHtml(heading)}</h2>
        <div class="celebration-reward">${escapeHtml(itemText)}</div>
        <p class="section-sub" style="margin-bottom:16px">${escapeHtml(sub)}</p>
        <button type="button" class="btn-primary emerald" style="width:100%;padding:11px" id="btn-close-simple">확인</button>
      </div>
    `);
    el('btn-close-simple').onclick = closeModal;
  }

  function openActivityModal(editId = null) {
    const existing = editId ? state.activities.find((a) => a.id === editId) : null;
    let selectedTier = existing ? existing.tier || 'medium' : 'medium';
    const baseXpVal = existing ? existing.baseXp : 25;

    showModal(`
      <h2 class="modal-title">${existing ? '활동 수정' : '활동 추가'}</h2>
      <form id="act-form">
        <div class="form-group">
          <label class="form-label" for="act-title">활동 이름</label>
          <input id="act-title" class="form-input" required maxlength="30" placeholder="예: 독서 30분" value="${escapeHtml(existing ? existing.title : '')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="act-cat">영역</label>
          <select id="act-cat" class="form-select">
            ${state.categories
              .map(
                (c) => `<option value="${c.id}" ${existing && existing.categoryId === c.id ? 'selected' : ''}>${escapeHtml(c.code)} · ${escapeHtml(c.name)}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-group">
          <span class="form-label">난이도 등급</span>
          <div class="tier-picker" id="tier-picker">
            ${DIFFICULTY_TIERS.map(
              (t) => `<button type="button" class="tier-option ${selectedTier === t.id ? 'active' : ''}" data-tier="${t.id}" data-xp="${t.xp}">${t.code} · ${t.label} (${t.xp})</button>`
            ).join('')}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="act-xp">기본 XP (직접 수정 가능)</label>
          <input id="act-xp" class="form-input mono" type="number" min="1" max="500" required value="${baseXpVal}" />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="btn-cancel-modal">취소</button>
          <button type="submit" class="btn-primary">${existing ? '저장' : '추가'}</button>
        </div>
      </form>
    `);

    el('btn-cancel-modal').onclick = closeModal;
    document.querySelectorAll('#tier-picker [data-tier]').forEach((btn) => {
      btn.onclick = () => {
        selectedTier = btn.dataset.tier;
        el('act-xp').value = btn.dataset.xp;
        document.querySelectorAll('#tier-picker [data-tier]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    el('act-form').onsubmit = (e) => {
      e.preventDefault();
      const title = el('act-title').value.trim();
      const categoryId = el('act-cat').value;
      const baseXp = Math.max(1, Math.min(500, parseInt(el('act-xp').value, 10) || 10));
      if (!title) return;
      if (existing) Object.assign(existing, { title, categoryId, baseXp, tier: selectedTier });
      else state.activities.push({ id: uid('act'), title, categoryId, baseXp, tier: selectedTier });
      StorageAdapter.save(state);
      closeModal();
      renderAll();
      showToast(existing ? '수정 완료' : '활동 추가 완료', 'bonus');
    };
  }

  function openCategoryModal(editId = null) {
    const existing = editId ? state.categories.find((c) => c.id === editId) : null;
    let selectedColor = existing ? existing.color : 'cyan';

    showModal(`
      <h2 class="modal-title">${existing ? '영역 수정' : '영역 추가'}</h2>
      <form id="cat-form">
        <div class="form-group">
          <label class="form-label" for="cat-name">영역 이름</label>
          <input id="cat-name" class="form-input" required maxlength="12" placeholder="예: 영어, 재테크, 음악" value="${escapeHtml(existing ? existing.name : '')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="cat-code">약어 코드 (영문 2~4자)</label>
          <input id="cat-code" class="form-input mono" required maxlength="4" placeholder="예: ENG, FIN" value="${escapeHtml(existing ? existing.code : 'NEW')}" />
        </div>
        <div class="form-group">
          <span class="form-label">색상</span>
          <div class="color-picker-row">
            ${UI_SWATCHES.map(
              (c) => `<button type="button" class="color-swatch ${selectedColor === c.id ? 'active' : ''}" data-swatch="${c.id}" style="background:${c.main}" aria-label="${c.label}"></button>`
            ).join('')}
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="btn-cancel-modal">취소</button>
          <button type="submit" class="btn-primary">${existing ? '저장' : '추가'}</button>
        </div>
      </form>
    `);

    el('btn-cancel-modal').onclick = closeModal;
    document.querySelectorAll('[data-swatch]').forEach((btn) => {
      btn.onclick = () => {
        selectedColor = btn.dataset.swatch;
        document.querySelectorAll('[data-swatch]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    el('cat-form').onsubmit = (e) => {
      e.preventDefault();
      const name = el('cat-name').value.trim();
      const code = (el('cat-code').value.trim() || 'STAT').toUpperCase().slice(0, 4);
      if (!name) return;
      if (existing) Object.assign(existing, { name, code, color: selectedColor });
      else state.categories.push({ id: uid('cat'), name, code, color: selectedColor });
      StorageAdapter.save(state);
      closeModal();
      renderAll();
      showToast(existing ? '수정 완료' : '영역 추가 완료', 'bonus');
    };
  }

  function openMilestoneModal() {
    showModal(`
      <h2 class="modal-title">레벨 보상 추가</h2>
      <form id="ms-form">
        <div class="form-group">
          <label class="form-label" for="ms-title">보상 내용</label>
          <input id="ms-title" class="form-input" required maxlength="30" placeholder="예: 갖고 싶던 키보드 구매" />
        </div>
        <div class="form-group">
          <label class="form-label" for="ms-scope">기준 레벨</label>
          <select id="ms-scope" class="form-select">
            <option value="overall">종합 레벨 (OVERALL)</option>
            ${state.categories.map((c) => `<option value="${c.id}">${escapeHtml(c.code)} · ${escapeHtml(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="ms-lv">목표 레벨</label>
          <input id="ms-lv" class="form-input mono" type="number" min="2" max="100" required value="10" />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="btn-cancel-modal">취소</button>
          <button type="submit" class="btn-primary">추가</button>
        </div>
      </form>
    `);
    el('btn-cancel-modal').onclick = closeModal;
    el('ms-form').onsubmit = (e) => {
      e.preventDefault();
      const title = el('ms-title').value.trim();
      const scopeVal = el('ms-scope').value;
      const targetLevel = Math.max(2, Math.min(100, parseInt(el('ms-lv').value, 10) || 10));
      if (!title) return;
      state.milestones.push({
        id: uid('ms'),
        scope: scopeVal === 'overall' ? 'overall' : 'category',
        categoryId: scopeVal === 'overall' ? null : scopeVal,
        targetLevel,
        title,
        claimed: false
      });
      StorageAdapter.save(state);
      closeModal();
      renderAll();
      showToast('보상 등록 완료', 'bonus');
    };
  }

  function openShopModal() {
    showModal(`
      <h2 class="modal-title">상점 상품 추가</h2>
      <form id="shop-form">
        <div class="form-group">
          <label class="form-label" for="shop-title">보상 쿠폰 이름</label>
          <input id="shop-title" class="form-input" required maxlength="30" placeholder="예: 카페 디저트" />
        </div>
        <div class="form-group">
          <label class="form-label" for="shop-price">가격 (COINS)</label>
          <input id="shop-price" class="form-input mono" type="number" min="10" max="50000" required value="300" />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="btn-cancel-modal">취소</button>
          <button type="submit" class="btn-primary">추가</button>
        </div>
      </form>
    `);
    el('btn-cancel-modal').onclick = closeModal;
    el('shop-form').onsubmit = (e) => {
      e.preventDefault();
      const title = el('shop-title').value.trim();
      const price = Math.max(10, parseInt(el('shop-price').value, 10) || 100);
      if (!title) return;
      state.shopItems.push({ id: uid('shop'), title, price });
      StorageAdapter.save(state);
      closeModal();
      renderAll();
      showToast('상품 등록 완료', 'bonus');
    };
  }

  function toggleSound() {
    state.profile.soundOn = !state.profile.soundOn;
    StorageAdapter.save(state);
    if (state.profile.soundOn) SoundFX.boop();
    renderAll();
  }

  /* ========================================
     Global Shell Events & SW Registration
     ======================================== */
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  el('btn-sound-toggle').addEventListener('click', toggleSound);
  el('btn-quick-add').addEventListener('click', () => openActivityModal());
  el('hero-coin-btn').addEventListener('click', () => {
    activeRewardSubtab = 'shop';
    switchTab('rewards');
  });

  el('hud-stage').addEventListener('click', () => {
    SoundFX.boop();
    statusMsgIdx = (statusMsgIdx + 1) % STATUS_MESSAGES.length;
    pulseEmblem(STATUS_MESSAGES[statusMsgIdx]);
  });

  el('hud-stage').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      SoundFX.boop();
      statusMsgIdx = (statusMsgIdx + 1) % STATUS_MESSAGES.length;
      pulseEmblem(STATUS_MESSAGES[statusMsgIdx]);
    }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  renderAll();
})();
