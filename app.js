/* 나의 성장 RPG · 별싹이 — Core Engine, Storage, Audio & UI */
(() => {
  'use strict';

  const STORAGE_KEY = 'my_growth_rpg_state_v1';

  const COLOR_PALETTE = [
    { id: 'sky', label: '하늘', main: '#3A82C4', soft: '#E7F2FC', dark: '#286299' },
    { id: 'coral', label: '산호', main: '#F06449', soft: '#FFEDE8', dark: '#C9462D' },
    { id: 'sage', label: '민트', main: '#2C9B72', soft: '#E5F6EE', dark: '#1F7756' },
    { id: 'berry', label: '베리', main: '#D45B7A', soft: '#FCEBF0', dark: '#AA3F5B' },
    { id: 'gold', label: '햇살', main: '#E09F00', soft: '#FFF5D1', dark: '#A67500' },
    { id: 'terra', label: '테라', main: '#C96A3B', soft: '#FBEDE5', dark: '#9A4D27' }
  ];

  const DIFFICULTY_TIERS = [
    { id: 'easy', label: '가벼움', xp: 10, desc: '5분 내외 · 물 마시기, 스트레칭' },
    { id: 'medium', label: '보통', xp: 25, desc: '20~30분 · 독서, 걷기' },
    { id: 'hard', label: '빡셈', xp: 50, desc: '1시간 이상 · 헬스, 집중 공부' },
    { id: 'mission', label: '특별 미션', xp: 100, desc: '큰 목표 · 완독, 프로젝트 완료' }
  ];

  const EVOLUTION_TIERS = [
    { minLevel: 1, label: '1단계 새싹' },
    { minLevel: 5, label: '2단계 아기 탐험가' },
    { minLevel: 10, label: '3단계 용감한 모험가' },
    { minLevel: 20, label: '4단계 빛나는 기사' },
    { minLevel: 30, label: '5단계 마법의 영웅' },
    { minLevel: 50, label: '6단계 전설의 챔피언' }
  ];

  const TITLES = [
    { id: 'sprout', name: '새싹 도전자', minLevel: 1 },
    { id: 'walker', name: '꾸준한 산책러', minLevel: 3 },
    { id: 'explorer', name: '호기심 탐험가', minLevel: 5 },
    { id: 'adventurer', name: 'Lv.10 모험가', minLevel: 10 },
    { id: 'knight', name: '빛나는 기사', minLevel: 20 },
    { id: 'hero', name: '마법의 영웅', minLevel: 30 },
    { id: 'legend', name: '전설의 챔피언', minLevel: 50 }
  ];

  const COSMETICS = [
    { id: 'scarf', slot: 'neck', name: '산호 뜨개 목도리', icon: '🧣', price: 0, desc: '별싹이의 기본 애착 목도리' },
    { id: 'glasses', slot: 'eyes', name: '동그란 학자 안경', icon: '👓', price: 120, desc: '지적이고 똑똑한 느낌 UP' },
    { id: 'star_ribbon', slot: 'head', name: '별빛 리본', icon: '🎀', price: 180, desc: '톡톡 튀는 포인트 리본' },
    { id: 'explorer_hat', slot: 'head', name: '민트 탐험 모자', icon: '🧢', price: 280, desc: '어디든 떠날 수 있는 모자' },
    { id: 'cape', slot: 'back', name: '용사 망토', icon: '🦸', price: 450, desc: '바람에 펄럭이는 붉은 망토' },
    { id: 'wings', slot: 'back', name: '요정 날개', icon: '🪽', price: 700, desc: '반짝반짝 투명한 날개' },
    { id: 'crown', slot: 'head', name: '황금 왕관', icon: '👑', price: 1000, desc: '꾸준함의 왕에게 어울리는 왕관' },
    { id: 'rainbow_aura', slot: 'aura', name: '햇살 별 오라', icon: '✨', price: 1500, desc: '몸 주위를 감싸는 빛나는 별빛' }
  ];

  const MASCOT_QUOTES = [
    '오늘도 한 걸음 성장해볼까요?',
    '작은 기록이 모여 큰 레벨이 돼요!',
    '3가지 영역을 채우면 +20% 보너스!',
    '잘하고 있어요, 별싹이가 응원해요!',
    '보상 상점에서 나에게 선물을 줘봐요.'
  ];

  const EMOJI_PRESETS = ['📚', '🏃', '💻', '💧', '🧘', '🥗', '🎨', '🎵', '📝', '💪', '🧹', '🌙', '☕', '🎯', '🏆', '🌱'];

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

  function getStreakDays(logs) {
    const days = new Set(logs.map((l) => l.dateKey));
    if (days.size === 0) return 0;

    let count = 0;
    const cursor = new Date();
    // Allow streak to stay alive if today has no log yet, as long as yesterday did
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

  function getEvolutionTier(level) {
    let current = EVOLUTION_TIERS[0];
    for (const tier of EVOLUTION_TIERS) {
      if (level >= tier.minLevel) current = tier;
    }
    return current;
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
      version: 1,
      profile: {
        name: '별싹이',
        titleId: 'sprout',
        soundOn: true
      },
      coins: 0,
      ownedCosmetics: ['scarf'],
      equipped: {
        neck: 'scarf',
        eyes: null,
        head: null,
        back: null,
        aura: null
      },
      categories: [
        { id: 'cat_read', name: '독서', icon: '📚', color: 'sky' },
        { id: 'cat_fit', name: '운동', icon: '🏃', color: 'coral' },
        { id: 'cat_study', name: '공부', icon: '💻', color: 'sage' },
        { id: 'cat_habit', name: '습관', icon: '🌱', color: 'berry' }
      ],
      activities: [
        { id: 'act_read_30', categoryId: 'cat_read', title: '독서 30분', icon: '📖', tier: 'medium', baseXp: 25 },
        { id: 'act_read_book', categoryId: 'cat_read', title: '책 1권 완독', icon: '🏆', tier: 'mission', baseXp: 100 },
        { id: 'act_walk', categoryId: 'cat_fit', title: '산책 · 러닝 20분', icon: '👟', tier: 'medium', baseXp: 25 },
        { id: 'act_gym', categoryId: 'cat_fit', title: '근력 운동 1시간', icon: '💪', tier: 'hard', baseXp: 50 },
        { id: 'act_stretch', categoryId: 'cat_fit', title: '가벼운 스트레칭', icon: '🧘', tier: 'easy', baseXp: 10 },
        { id: 'act_study_30', categoryId: 'cat_study', title: '집중 공부 30분', icon: '✍️', tier: 'medium', baseXp: 25 },
        { id: 'act_study_deep', categoryId: 'cat_study', title: '딥워크 1시간', icon: '🎯', tier: 'hard', baseXp: 50 },
        { id: 'act_water', categoryId: 'cat_habit', title: '물 한 잔 마시기', icon: '💧', tier: 'easy', baseXp: 10 },
        { id: 'act_tidy', categoryId: 'cat_habit', title: '책상 정리 정돈', icon: '🧹', tier: 'easy', baseXp: 10 },
        { id: 'act_journal', categoryId: 'cat_habit', title: '오늘 하루 회고', icon: '📝', tier: 'medium', baseXp: 25 }
      ],
      milestones: [
        { id: 'ms_lv2', scope: 'overall', categoryId: null, targetLevel: 2, title: '달콤한 간식 사먹기', icon: '🍪', claimed: false },
        { id: 'ms_lv5', scope: 'overall', categoryId: null, targetLevel: 5, title: '좋아하는 카페 음료', icon: '☕', claimed: false },
        { id: 'ms_fit3', scope: 'category', categoryId: 'cat_fit', targetLevel: 3, title: '맛있는 단백질 · 한 끼', icon: '🥗', claimed: false },
        { id: 'ms_read5', scope: 'category', categoryId: 'cat_read', targetLevel: 5, title: '새 책 1권 선물하기', icon: '📕', claimed: false },
        { id: 'ms_lv30', scope: 'overall', categoryId: null, targetLevel: 30, title: '갖고 싶던 위시리스트 선물!', icon: '🎁', claimed: false }
      ],
      shopItems: [
        { id: 'shop_coffee', title: '아메리카노 1잔 쿠폰', icon: '☕', price: 150 },
        { id: 'shop_dessert', title: '좋아하는 디저트', icon: '🍰', price: 300 },
        { id: 'shop_movie', title: '영화 · 드라마 자유시간', icon: '🎬', price: 500 },
        { id: 'shop_chicken', title: '치킨 · 배달 야식 쿠폰', icon: '🍗', price: 1000 }
      ],
      coupons: [],
      logs: []
    };
  }

  /* ========================================
     Storage Adapter (Easy to swap to Cloud later)
     ======================================== */
  const StorageAdapter = {
    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return createDefaultState();
        const parsed = JSON.parse(raw);
        return this.migrate(parsed);
      } catch (e) {
        console.warn('Failed to load state, using defaults', e);
        return createDefaultState();
      }
    },
    save(state) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {
        console.warn('Failed to save state', e);
      }
    },
    migrate(parsed) {
      const def = createDefaultState();
      return {
        ...def,
        ...parsed,
        profile: { ...def.profile, ...(parsed.profile || {}) },
        equipped: { ...def.equipped, ...(parsed.equipped || {}) },
        ownedCosmetics: Array.isArray(parsed.ownedCosmetics) && parsed.ownedCosmetics.length ? parsed.ownedCosmetics : def.ownedCosmetics,
        categories: Array.isArray(parsed.categories) ? parsed.categories : def.categories,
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
     Web Audio Feedback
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

  function playTone(freq, startOffset, duration, type = 'triangle', volume = 0.12) {
    if (!state.profile.soundOn) return;
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const SoundFX = {
    tap() {
      playTone(523.25, 0, 0.11, 'triangle', 0.11);
      playTone(659.25, 0.05, 0.14, 'triangle', 0.1);
    },
    bonus() {
      playTone(587.33, 0, 0.12, 'triangle', 0.11);
      playTone(783.99, 0.06, 0.14, 'triangle', 0.11);
      playTone(1046.5, 0.12, 0.24, 'sine', 0.12);
    },
    levelUp() {
      playTone(523.25, 0, 0.14, 'triangle', 0.13);
      playTone(659.25, 0.08, 0.14, 'triangle', 0.13);
      playTone(783.99, 0.16, 0.16, 'triangle', 0.13);
      playTone(1046.5, 0.25, 0.42, 'sine', 0.15);
    },
    buy() {
      playTone(740, 0, 0.09, 'sine', 0.11);
      playTone(987.77, 0.06, 0.18, 'sine', 0.12);
    },
    boop() {
      playTone(440, 0, 0.09, 'sine', 0.08);
      playTone(554.37, 0.05, 0.11, 'sine', 0.08);
    }
  };

  /* ========================================
     Confetti Burst Canvas
     ======================================== */
  const confettiCanvas = document.getElementById('confetti-canvas');
  let confettiAnimId = null;

  function fireConfetti(count = 64) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = confettiCanvas.getContext('2d');
    const w = (confettiCanvas.width = window.innerWidth);
    const h = (confettiCanvas.height = window.innerHeight);
    const colors = ['#F06449', '#F5B400', '#2C9B72', '#3A82C4', '#D45B7A', '#FFE082'];

    const pieces = Array.from({ length: count }, () => ({
      x: w * (0.25 + Math.random() * 0.5),
      y: h * (0.25 + Math.random() * 0.18),
      vx: (Math.random() - 0.5) * 11,
      vy: -6 - Math.random() * 8,
      size: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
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
        p.vy += 0.28;
        p.vx *= 0.99;
        p.rot += p.vr;
        p.life -= 0.012;
        if (p.life <= 0 || p.y > h + 30) continue;
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.6);
        ctx.restore();
      }
      if (alive) {
        confettiAnimId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    }
    confettiAnimId = requestAnimationFrame(frame);
  }

  /* ========================================
     Star Sprout ("별싹이") SVG Renderer
     ======================================== */
  function renderAvatarSVG(equipped, level) {
    const eq = equipped || {};
    const hasAura = eq.aura === 'rainbow_aura' || level >= 30;
    const hasWings = eq.wings === 'wings';
    const hasCape = eq.cape === 'cape';
    const hasScarf = eq.neck === 'scarf';
    const hasGlasses = eq.glasses === 'glasses';
    const hasHat = eq.head === 'explorer_hat';
    const hasRibbon = eq.head === 'star_ribbon';
    const hasCrown = eq.head === 'crown';

    return `
      <svg viewBox="0 0 200 205" width="100%" height="100%" role="img" aria-label="별싹이 캐릭터">
        <defs>
          <radialGradient id="bodyGrad" cx="42%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#FFF9DC"/>
            <stop offset="55%" stop-color="#FFE6A3"/>
            <stop offset="100%" stop-color="#F6C86E"/>
          </radialGradient>
          <linearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#A8DF8C"/>
            <stop offset="100%" stop-color="#48A36D"/>
          </linearGradient>
          <radialGradient id="starGrad" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#FFF9B8"/>
            <stop offset="60%" stop-color="#FFD44D"/>
            <stop offset="100%" stop-color="#F0A500"/>
          </radialGradient>
        </defs>

        <!-- Ground shadow -->
        <ellipse cx="100" cy="183" rx="46" ry="9" fill="rgba(107, 68, 35, 0.16)"/>

        ${hasAura ? `
          <g opacity="0.88">
            <circle cx="100" cy="112" r="74" fill="none" stroke="#FFD66B" stroke-width="3" stroke-dasharray="10 8"/>
            <circle cx="100" cy="112" r="64" fill="rgba(255, 240, 175, 0.25)"/>
            <path d="M28 74 l4 9 l9 4 l-9 4 l-4 9 l-4 -9 l-9 -4 l9 -4z" fill="#FF9E7D"/>
            <path d="M174 88 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z" fill="#63C59F"/>
          </g>
        ` : ''}

        ${hasWings ? `
          <g>
            <path d="M62 118 C22 86, 18 128, 56 142 C40 150, 44 166, 68 152 Z" fill="#FFFFFF" fill-opacity="0.9" stroke="#6B4423" stroke-width="3.2" stroke-linejoin="round"/>
            <path d="M138 118 C178 86, 182 128, 144 142 C160 150, 156 166, 132 152 Z" fill="#FFFFFF" fill-opacity="0.9" stroke="#6B4423" stroke-width="3.2" stroke-linejoin="round"/>
          </g>
        ` : ''}

        ${hasCape ? `
          <path d="M66 122 Q44 156 54 178 Q100 186 146 178 Q156 156 134 122 Z" fill="#E3533B" stroke="#6B4423" stroke-width="3.5" stroke-linejoin="round"/>
        ` : ''}

        <!-- Sprout stem, leaf & glowing star -->
        <g>
          <path d="M100 62 Q99 42 84 35" fill="none" stroke="#5B8C45" stroke-width="5" stroke-linecap="round"/>
          <path d="M100 62 Q103 42 118 33" fill="none" stroke="#5B8C45" stroke-width="5" stroke-linecap="round"/>
          <path d="M84 35 C68 24, 58 34, 64 46 C72 52, 82 46, 84 35 Z" fill="url(#leafGrad)" stroke="#6B4423" stroke-width="3" stroke-linejoin="round"/>
          <path d="M122 14 L127 25 L139 27 L130 35 L132 47 L122 41 L112 47 L114 35 L105 27 L117 25 Z" fill="url(#starGrad)" stroke="#6B4423" stroke-width="3" stroke-linejoin="round"/>
        </g>

        <!-- Arms -->
        <path d="M56 126 C38 118, 30 132, 42 142 C49 147, 56 143, 60 139" fill="#FFE29B" stroke="#6B4423" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M144 126 C162 118, 170 132, 158 142 C151 147, 144 143, 140 139" fill="#FFE29B" stroke="#6B4423" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Body -->
        <path d="M100 58 C64 58, 48 92, 50 130 C52 158, 63 169, 76 171 L76 180 C76 185, 89 185, 91 178 L93 172 L107 172 L109 178 C111 185, 124 185, 124 180 L124 171 C137 169, 148 158, 150 130 C152 92, 136 58, 100 58 Z" fill="url(#bodyGrad)" stroke="#6B4423" stroke-width="3.8" stroke-linejoin="round"/>

        <!-- Gloss highlight -->
        <ellipse cx="78" cy="79" rx="11" ry="6" transform="rotate(-26 78 79)" fill="#FFFFFF" opacity="0.65"/>

        <!-- Rosy cheeks -->
        <ellipse cx="73" cy="112" rx="8" ry="4.5" fill="#FF9E8A" opacity="0.58"/>
        <ellipse cx="127" cy="112" rx="8" ry="4.5" fill="#FF9E8A" opacity="0.58"/>

        <!-- Eyes -->
        <circle cx="81" cy="100" r="6.8" fill="#4A2E1B"/>
        <circle cx="119" cy="100" r="6.8" fill="#4A2E1B"/>
        <circle cx="78.8" cy="97.5" r="2.5" fill="#FFFFFF"/>
        <circle cx="116.8" cy="97.5" r="2.5" fill="#FFFFFF"/>

        <!-- Smile -->
        <path d="M90 107 Q100 123 110 107 Z" fill="#C95F56" stroke="#4A2E1B" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M95 113 Q100 118 105 113" fill="#FF9B8D"/>

        ${hasGlasses ? `
          <g fill="none" stroke="#4A2E1B" stroke-width="3">
            <circle cx="81" cy="100" r="12" fill="rgba(255,255,255,0.2)"/>
            <circle cx="119" cy="100" r="12" fill="rgba(255,255,255,0.2)"/>
            <path d="M93 100 L107 100"/>
          </g>
        ` : ''}

        ${hasScarf ? `
          <g>
            <path d="M58 124 Q100 139 142 124 C146 130 144 139 138 141 Q100 153 62 141 C56 139 54 130 58 124 Z" fill="#F06449" stroke="#6B4423" stroke-width="3.2" stroke-linejoin="round"/>
            <path d="M114 134 L126 132 L132 162 L118 164 Z" fill="#F06449" stroke="#6B4423" stroke-width="3" stroke-linejoin="round"/>
            <path d="M116 144 L128 142 M118 154 L130 152" stroke="#C9462D" stroke-width="2.2" stroke-linecap="round"/>
          </g>
        ` : ''}

        ${hasRibbon ? `
          <g transform="translate(66, 66) rotate(-18)">
            <path d="M0 0 C-14 -12, -16 10, 0 4 C16 10, 14 -12, 0 0 Z" fill="#FF799A" stroke="#6B4423" stroke-width="2.6" stroke-linejoin="round"/>
            <circle cx="0" cy="2" r="4" fill="#FFD147" stroke="#6B4423" stroke-width="2.2"/>
          </g>
        ` : ''}

        ${hasHat ? `
          <g>
            <path d="M62 72 Q100 42 138 72 Z" fill="#3BA881" stroke="#6B4423" stroke-width="3.4" stroke-linejoin="round"/>
            <ellipse cx="100" cy="72" rx="44" ry="9" fill="#2C9B72" stroke="#6B4423" stroke-width="3.2"/>
            <circle cx="100" cy="59" r="5.5" fill="#FFD147" stroke="#6B4423" stroke-width="2.2"/>
          </g>
        ` : ''}

        ${hasCrown ? `
          <g>
            <path d="M74 68 L70 43 L88 55 L100 36 L112 55 L130 43 L126 68 Z" fill="#FFD147" stroke="#6B4423" stroke-width="3.2" stroke-linejoin="round"/>
            <circle cx="100" cy="58" r="4" fill="#F06449"/>
            <circle cx="84" cy="60" r="3" fill="#3A82C4"/>
            <circle cx="116" cy="60" r="3" fill="#2C9B72"/>
          </g>
        ` : ''}
      </svg>
    `;
  }

  /* ========================================
     UI State
     ======================================== */
  let state = StorageAdapter.load();
  let activeTab = 'today'; // today | growth | rewards | history
  let activeCategoryFilter = 'all';
  let activeRewardSubtab = 'milestones'; // milestones | shop | avatar
  let quoteIndex = 0;

  /* ========================================
     DOM Refs & Helpers
     ======================================== */
  const el = (id) => document.getElementById(id);

  function showToast(msg, type = '') {
    const container = el('toast-container');
    const div = document.createElement('div');
    div.className = `toast ${type}`;
    div.textContent = msg;
    container.appendChild(div);
    setTimeout(() => div.remove(), 2700);
  }

  function showFloatingFX(text, isBonus = false) {
    const layer = el('floating-fx-layer');
    const div = document.createElement('div');
    div.className = `fx-pop ${isBonus ? 'bonus' : ''}`;
    div.textContent = text;
    layer.appendChild(div);
    setTimeout(() => div.remove(), 1100);
  }

  function bounceAvatar(bubbleText) {
    const wrap = el('avatar-wrap');
    wrap.classList.remove('hop');
    void wrap.offsetWidth;
    wrap.classList.add('hop');
    if (bubbleText) {
      el('hero-bubble').textContent = bubbleText;
    }
    setTimeout(() => wrap.classList.remove('hop'), 600);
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

    // Estimate streak including today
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
      icon: act.icon || (cat ? cat.icon : '⭐'),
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

    // Visual & Audio Juice
    if (cardEl) {
      cardEl.classList.remove('just-done');
      void cardEl.offsetWidth;
      cardEl.classList.add('just-done');
    }

    if (nextOverall > prevOverall || nextCatLv > prevCatLv) {
      SoundFX.levelUp();
      fireConfetti(84);
      bounceAvatar(`우와! 레벨업! 축하해요!`);
      openLevelUpModal({
        title: nextOverall > prevOverall ? `종합 Lv.${nextOverall} 달성!` : `${cat ? cat.name : '영역'} Lv.${nextCatLv} 달성!`,
        subtitle:
          nextOverall > prevOverall && nextCatLv > prevCatLv
            ? `${cat ? cat.name : '영역'}도 Lv.${nextCatLv}로 함께 올랐어요!`
            : `꾸준한 기록으로 한 단계 더 성장했어요.`,
        bonusCoins: entry.bonusCoins,
        newLevel: nextOverall
      });
    } else if (triggeredBalanceNow) {
      SoundFX.bonus();
      fireConfetti(42);
      showFloatingFX(`밸런스 +20%! +${earnedXp} XP`, true);
      showToast(`오늘 3영역 밸런스 보너스 발동! (+20%)`, 'bonus');
      bounceAvatar('3가지 영역 달성! 정말 균형 잡혔어요!');
    } else {
      SoundFX.tap();
      showFloatingFX(`+${earnedXp} XP`, false);
      bounceAvatar(`${act.title} 완료! +${earnedXp} XP`);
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
    showToast(`'${removed.title}' 기록을 취소했어요.`);
    renderAll();
  }

  function claimMilestone(milestoneId) {
    const m = state.milestones.find((x) => x.id === milestoneId);
    if (!m || m.claimed) return;
    m.claimed = true;
    state.coins += 50; // small bonus for claiming!
    StorageAdapter.save(state);
    SoundFX.levelUp();
    fireConfetti(72);
    bounceAvatar(`보상 달성! 나에게 선물을 줘요!`);
    openSimpleCelebration('보상 달성!', `${m.icon} ${m.title}`, '+50 축하 코인도 함께 드렸어요!');
    renderAll();
  }

  function buyShopItem(itemId) {
    const item = state.shopItems.find((x) => x.id === itemId);
    if (!item) return;
    if (state.coins < item.price) {
      showToast(`코인이 ${item.price - state.coins}개 부족해요.`);
      return;
    }
    state.coins -= item.price;
    state.coupons.unshift({
      id: uid('cpn'),
      title: item.title,
      icon: item.icon,
      price: item.price,
      boughtAt: new Date().toISOString(),
      used: false
    });
    StorageAdapter.save(state);
    SoundFX.buy();
    fireConfetti(48);
    showToast(`'${item.title}' 쿠폰을 구매했어요!`, 'bonus');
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

  function buyOrEquipCosmetic(cosmeticId) {
    const item = COSMETICS.find((c) => c.id === cosmeticId);
    if (!item) return;
    const owned = state.ownedCosmetics.includes(item.id);
    if (!owned) {
      if (state.coins < item.price) {
        showToast(`코인이 ${item.price - state.coins}개 부족해요.`);
        return;
      }
      state.coins -= item.price;
      state.ownedCosmetics.push(item.id);
      state.equipped[item.slot] = item.id;
      SoundFX.buy();
      fireConfetti(42);
      bounceAvatar(`${item.name} 장착! 정말 잘 어울려요!`);
    } else {
      state.equipped[item.slot] = state.equipped[item.slot] === item.id ? null : item.id;
      SoundFX.boop();
      bounceAvatar(state.equipped[item.slot] ? `${item.name} 착용 완료!` : `${item.name} 잠시 벗었어요!`);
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
    showToast(`칭호를 '${t.name}'(으)로 바꿨어요.`);
    renderAll();
  }

  /* ========================================
     Render: Hero Column
     ======================================== */
  function renderHero() {
    const totalXp = getTotalEarnedXP(state);
    const prog = getLevelProgress(totalXp, overallNeedXP);
    const tier = getEvolutionTier(prog.level);
    const streak = getStreakDays(state.logs);
    const streakPct = getStreakBonusPct(streak);
    const tk = todayKey();
    const todayLogs = state.logs.filter((l) => l.dateKey === tk);
    const todayXp = todayLogs.reduce((s, l) => s + l.earnedXp, 0);
    const todayCats = getTodayCategorySet(state.logs);

    el('hero-level-pill').textContent = `Lv. ${prog.level}`;
    el('hero-tier-pill').textContent = tier.label;
    el('avatar-wrap').innerHTML = renderAvatarSVG(state.equipped, prog.level);
    el('hero-name').textContent = state.profile.name || '별싹이';
    el('hero-title').textContent = getActiveTitleName(prog.level);
    el('hero-coins').textContent = state.coins.toLocaleString('ko-KR');

    el('hero-xp-numbers').textContent = `${prog.currentXp.toLocaleString('ko-KR')} / ${prog.needXp.toLocaleString('ko-KR')} XP`;
    el('hero-xp-fill').style.width = `${prog.percent}%`;
    const track = el('hero-xp-track');
    track.setAttribute('aria-valuemax', prog.needXp);
    track.setAttribute('aria-valuenow', prog.currentXp);

    el('stat-streak').textContent = `${streak}일`;
    el('stat-streak-bonus').textContent = streakPct > 0 ? `보너스 +${streakPct}%` : '3일 연속 +10%';

    const balanceBox = el('balance-box');
    balanceBox.classList.toggle('balanced', todayCats.size >= 3);
    el('balance-dots').innerHTML = [0, 1, 2]
      .map((i) => `<span class="b-dot ${i < todayCats.size ? 'filled' : ''}"></span>`)
      .join('');
    el('stat-balance-text').textContent = todayCats.size >= 3 ? '발동 완료 +20%' : `${todayCats.size}/3 영역 (+20%)`;

    el('stat-today-xp').textContent = `${todayXp}`;
    el('stat-today-count').textContent = `${todayLogs.length}회 기록`;

    // Sound icon
    el('btn-sound-toggle').innerHTML = state.profile.soundOn
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;

    // Reward notification dots
    const claimable = countClaimableMilestones();
    el('desktop-reward-dot').hidden = claimable === 0;
    el('mobile-reward-dot').hidden = claimable === 0;

    // Next milestone bar
    const unclaimed = state.milestones.filter((m) => !m.claimed);
    const bar = el('next-milestone-bar');
    if (unclaimed.length === 0) {
      el('next-milestone-kicker').textContent = '마일스톤';
      el('next-milestone-title').textContent = '모든 보상을 달성했어요! 새 보상을 추가해보세요';
      el('next-milestone-badge').textContent = '추가하기';
      el('next-milestone-badge').className = 'next-milestone-badge';
    } else {
      const annotated = unclaimed.map((m) => {
        const curLv =
          m.scope === 'overall'
            ? prog.level
            : getLevelProgress(getCategoryXP(state, m.categoryId), categoryNeedXP).level;
        const diff = m.targetLevel - curLv;
        const cat = state.categories.find((c) => c.id === m.categoryId);
        const cond = m.scope === 'overall' ? `종합 Lv.${m.targetLevel}` : `${cat ? cat.name : '영역'} Lv.${m.targetLevel}`;
        return { m, diff, cond };
      });
      annotated.sort((a, b) => a.diff - b.diff);
      const best = annotated[0];
      el('next-milestone-kicker').textContent = best.diff <= 0 ? '수령 가능한 보상!' : '다음 보상 목표';
      el('next-milestone-title').textContent = `${best.m.icon} ${best.cond} · ${best.m.title}`;
      el('next-milestone-badge').textContent = best.diff <= 0 ? '받기' : `-${best.diff} Lv`;
      el('next-milestone-badge').className = `next-milestone-badge ${best.diff <= 0 ? 'ready' : ''}`;
    }
    bar.onclick = () => {
      activeRewardSubtab = 'milestones';
      switchTab('rewards');
    };
  }

  /* ========================================
     Render: Tab 1 — 오늘 (One-Tap Deck)
     ======================================== */
  function renderTodayTab() {
    const tk = todayKey();
    const todayLogs = state.logs.filter((l) => l.dateKey === tk);
    const streak = getStreakDays(state.logs);
    const hasTodayLog = todayLogs.length > 0;
    const calcStreak = hasTodayLog ? streak : streak + 1;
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
        <button type="button" class="chip ${activeCategoryFilter === 'all' ? 'active' : ''}" data-filter="all">전체</button>
        ${state.categories
          .map((cat) => {
            const c = getColor(cat.color);
            return `<button type="button" class="chip ${activeCategoryFilter === cat.id ? 'active' : ''}" data-filter="${cat.id}">
              <span class="chip-dot" style="background:${c.main}"></span>
              ${escapeHtml(cat.icon)} ${escapeHtml(cat.name)}
            </button>`;
          })
          .join('')}
      </div>
    `;

    const cardsHtml =
      filtered.length === 0
        ? `<div class="panel empty-state"><span class="big-emoji">🌱</span>이 영역에 아직 활동이 없어요.<br/>오른쪽 위 + 버튼으로 첫 활동을 추가해보세요!</div>`
        : `<div class="activity-grid">
            ${filtered
              .map((act) => {
                const cat = state.categories.find((c) => c.id === act.categoryId);
                const c = getColor(cat ? cat.color : 'sky');
                const afterCats = new Set(todayCats);
                afterCats.add(act.categoryId);
                const { earnedXp, totalPct } = computeEffectiveXP(act.baseXp, calcStreak, afterCats.size);
                const count = doneCountMap[act.id] || 0;
                return `
                  <button type="button" class="activity-card" data-log-activity="${act.id}">
                    ${count > 0 ? `<span class="done-count-badge">오늘 ${count}회</span>` : ''}
                    <span class="activity-icon" style="background:${c.soft}">${escapeHtml(act.icon || '⭐')}</span>
                    <span class="activity-info">
                      <span class="activity-title">${escapeHtml(act.title)}</span>
                      <span class="activity-meta">
                        <span class="cat-tag" style="background:${c.soft};color:${c.dark}">${escapeHtml(cat ? cat.name : '기타')}</span>
                        ${totalPct > 0 ? `<span>보너스 +${totalPct}%</span>` : `<span>기본 ${act.baseXp} XP</span>`}
                      </span>
                    </span>
                    <span class="activity-xp-btn">
                      <span class="xp-val">+${earnedXp}</span>
                      <span class="xp-lbl">XP · C</span>
                    </span>
                  </button>
                `;
              })
              .join('')}
          </div>`;

    const logHtml =
      todayLogs.length === 0
        ? `<div class="empty-state">아직 오늘 기록이 없어요. 위 활동 버튼을 한 번 눌러 시작해보세요!</div>`
        : `<div class="log-list">
            ${todayLogs
              .map(
                (l) => `
              <div class="log-item">
                <div class="log-item-left">
                  <span class="log-emoji">${escapeHtml(l.icon)}</span>
                  <div class="log-text">
                    <div class="log-title">${escapeHtml(l.title)}</div>
                    <div class="log-time">${formatTime(l.createdAt)}${l.balancePct > 0 ? ' · 밸런스 +20%' : ''}${l.streakPct > 0 ? ` · 스트릭 +${l.streakPct}%` : ''}</div>
                  </div>
                </div>
                <div class="log-item-right">
                  <span class="log-gain">+${l.earnedXp} XP</span>
                  <button type="button" class="undo-btn" data-undo-log="${l.id}">취소</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>`;

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">오늘의 원탭 기록</h2>
          <p class="section-sub">버튼을 누르면 경험치와 코인이 바로 쌓여요</p>
        </div>
        <button type="button" class="btn-primary" id="btn-add-activity-inline">+ 활동 추가</button>
      </div>
      ${chipsHtml}
      ${cardsHtml}

      <section class="panel stack-top">
        <div class="section-header" style="margin-bottom:10px">
          <h3 class="section-title" style="font-size:18px">오늘 기록한 활동 (${todayLogs.length})</h3>
        </div>
        ${logHtml}
      </section>
    `;
  }

  /* ========================================
     Render: Tab 2 — 성장 (Categories, Weights, Manage)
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
                <div class="cat-icon-box" style="background:${c.soft}">${escapeHtml(cat.icon)}</div>
                <div>
                  <div class="cat-name">${escapeHtml(cat.name)}</div>
                  <div class="cat-total">누적 ${xp.toLocaleString('ko-KR')} XP · 활동 ${actCount}개</div>
                </div>
              </div>
              <span class="cat-level-badge" style="background:${c.main}">Lv.${prog.level}</span>
            </div>
            <div>
              <div class="xp-label-row" style="font-size:12px">
                <span>다음 레벨까지</span>
                <span class="xp-numbers">${prog.currentXp} / ${prog.needXp} XP</span>
              </div>
              <div class="xp-track thin">
                <div class="xp-fill" style="width:${prog.percent}%; background:${c.main}"></div>
              </div>
            </div>
            <div class="cat-actions">
              <button type="button" class="btn-secondary" style="padding:6px 10px;font-size:12.5px" data-edit-cat="${cat.id}">수정</button>
              <button type="button" class="btn-danger" data-del-cat="${cat.id}">삭제</button>
            </div>
          </div>
        `;
      })
      .join('');

    const actRows = state.activities
      .map((act) => {
        const cat = state.categories.find((c) => c.id === act.categoryId);
        const c = getColor(cat ? cat.color : 'sky');
        return `
          <div class="log-item">
            <div class="log-item-left">
              <span class="log-emoji">${escapeHtml(act.icon)}</span>
              <div class="log-text">
                <div class="log-title">${escapeHtml(act.title)}</div>
                <div class="log-time">
                  <span style="color:${c.dark};font-weight:700">${escapeHtml(cat ? cat.name : '기타')}</span> · 기본 ${act.baseXp} XP
                </div>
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
          <h2 class="section-title">성장 영역 (스탯)</h2>
          <p class="section-sub">원하는 영역을 자유롭게 추가하고 관리하세요</p>
        </div>
        <button type="button" class="btn-primary" id="btn-add-cat">+ 영역 추가</button>
      </div>
      <div class="category-grid">${catCards || `<div class="panel empty-state">첫 성장 영역을 추가해보세요!</div>`}</div>

      <section class="panel stack-top">
        <div class="section-header" style="margin-bottom:10px">
          <div>
            <h3 class="section-title" style="font-size:18px">활동 목록 관리</h3>
            <p class="section-sub">난이도 등급을 고르거나 XP를 직접 정할 수 있어요</p>
          </div>
          <button type="button" class="btn-secondary" id="btn-add-act-growth">+ 활동 추가</button>
        </div>
        <div class="log-list">${actRows || `<div class="empty-state">등록된 활동이 없습니다.</div>`}</div>
      </section>

      <section class="panel stack-top">
        <h3 class="section-title" style="font-size:18px;margin-bottom:10px">경험치 가중치 & 레벨업 규칙</h3>
        <div class="weight-grid">
          ${DIFFICULTY_TIERS.map(
            (t) => `
            <div class="weight-box">
              <div class="tier">${t.label}</div>
              <div class="xp">${t.xp} XP</div>
              <div class="desc">${t.desc}</div>
            </div>
          `
          ).join('')}
        </div>
        <p class="section-sub" style="margin-top:12px;line-height:1.6">
          • <strong>종합 레벨</strong>: 50 + 20 × (레벨 - 1) XP (Lv.30 누적 약 9,570 XP ≈ 2~3달 꾸준함)<br/>
          • <strong>영역별 레벨</strong>: 30 + 15 × (레벨 - 1) XP<br/>
          • <strong>스트릭 보너스</strong>: 3일 +10% · 7일 +20% · 14일 +30% · 30일 +50%<br/>
          • <strong>밸런스 보너스</strong>: 하루에 3개 이상 다른 영역 기록 시 +20%
        </p>
      </section>
    `;
  }

  /* ========================================
     Render: Tab 3 — 보상 (Milestones, Coin Shop, Avatar)
     ======================================== */
  function renderRewardsTab() {
    const overallLv = getLevelProgress(getTotalEarnedXP(state), overallNeedXP).level;

    const subtabs = `
      <div class="subtab-bar">
        <button type="button" class="chip ${activeRewardSubtab === 'milestones' ? 'active' : ''}" data-rsub="milestones">레벨 보상</button>
        <button type="button" class="chip ${activeRewardSubtab === 'shop' ? 'active' : ''}" data-rsub="shop">코인 상점</button>
        <button type="button" class="chip ${activeRewardSubtab === 'avatar' ? 'active' : ''}" data-rsub="avatar">캐릭터 꾸미기</button>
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
            m.scope === 'overall' ? `종합 Lv.${m.targetLevel}` : `${cat ? cat.name : '영역'} Lv.${m.targetLevel}`;
          return `
            <div class="reward-card ${m.claimed ? 'claimed' : unlocked ? 'unlocked' : ''}">
              <div class="reward-top">
                <div>
                  <div class="reward-title">${escapeHtml(m.title)}</div>
                  <div class="reward-cond">${escapeHtml(cond)} (현재 Lv.${curLv})</div>
                </div>
                <span class="reward-icon">${escapeHtml(m.icon)}</span>
              </div>
              <div class="reward-footer">
                <button type="button" class="undo-btn" data-del-ms="${m.id}">삭제</button>
                ${
                  m.claimed
                    ? `<span class="cat-tag" style="background:var(--sage-soft);color:var(--sage-dark);padding:6px 11px">수령 완료</span>`
                    : unlocked
                    ? `<button type="button" class="btn-primary sage" style="padding:8px 14px;font-size:13.5px" data-claim-ms="${m.id}">보상 받기</button>`
                    : `<span class="cat-tag" style="background:var(--surface-soft);color:var(--ink-3);padding:6px 11px">${m.targetLevel - curLv} 레벨 남음</span>`
                }
              </div>
            </div>
          `;
        })
        .join('');

      body = `
        <div class="section-header">
          <div>
            <h2 class="section-title">레벨 달성 현실 보상</h2>
            <p class="section-sub">목표 레벨에 도달하면 나에게 주는 선물을 수령해요</p>
          </div>
          <button type="button" class="btn-primary" id="btn-add-ms">+ 보상 추가</button>
        </div>
        <div class="reward-grid">${cards || `<div class="panel empty-state">첫 목표 보상을 등록해보세요!</div>`}</div>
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
                  <div class="reward-cond">${s.price.toLocaleString('ko-KR')} 코인</div>
                </div>
                <span class="reward-icon">${escapeHtml(s.icon)}</span>
              </div>
              <div class="reward-footer">
                <button type="button" class="undo-btn" data-del-shop="${s.id}">삭제</button>
                <button type="button" class="btn-primary ${canBuy ? 'gold' : ''}" style="padding:8px 14px;font-size:13.5px;${canBuy ? '' : 'opacity:0.55;box-shadow:none;background:#DDD;color:#666'}" data-buy-shop="${s.id}">
                  ${canBuy ? '쿠폰 구매' : '코인 부족'}
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      const couponsHtml =
        state.coupons.length === 0
          ? `<div class="empty-state">구매한 쿠폰이 아직 없어요. 코인을 모아 보상을 사보세요!</div>`
          : `<div class="log-list">
              ${state.coupons
                .map(
                  (c) => `
                <div class="log-item" style="${c.used ? 'opacity:0.6' : ''}">
                  <div class="log-item-left">
                    <span class="log-emoji">${escapeHtml(c.icon)}</span>
                    <div class="log-text">
                      <div class="log-title" style="${c.used ? 'text-decoration:line-through' : ''}">${escapeHtml(c.title)}</div>
                      <div class="log-time">${c.price.toLocaleString('ko-KR')} 코인 · ${c.used ? '사용 완료' : '사용 대기'}</div>
                    </div>
                  </div>
                  <button type="button" class="btn-secondary" style="padding:6px 10px;font-size:12.5px" data-toggle-coupon="${c.id}">
                    ${c.used ? '되돌리기' : '사용 완료'}
                  </button>
                </div>
              `
                )
                .join('')}
            </div>`;

      body = `
        <div class="section-header">
          <div>
            <h2 class="section-title">코인 상점 (자기 선물 쿠폰)</h2>
            <p class="section-sub">활동으로 모은 코인 ${state.coins.toLocaleString('ko-KR')}개를 바로 써보세요</p>
          </div>
          <button type="button" class="btn-primary" id="btn-add-shop">+ 상품 추가</button>
        </div>
        <div class="reward-grid">${shopCards}</div>
        <section class="panel stack-top">
          <h3 class="section-title" style="font-size:18px;margin-bottom:10px">내 쿠폰함 (${state.coupons.filter((c) => !c.used).length}장)</h3>
          ${couponsHtml}
        </section>
      `;
    } else {
      const cosmeticCards = COSMETICS.map((item) => {
        const owned = state.ownedCosmetics.includes(item.id);
        const equipped = state.equipped[item.slot] === item.id;
        return `
          <div class="reward-card ${equipped ? 'unlocked' : ''}">
            <div class="reward-top">
              <div>
                <div class="reward-title">${escapeHtml(item.name)}</div>
                <div class="reward-cond">${escapeHtml(item.desc)}</div>
              </div>
              <span class="reward-icon">${item.icon}</span>
            </div>
            <div class="reward-footer">
              <span style="font-size:12.5px;font-weight:800;color:var(--ink-3)">${owned ? (equipped ? '착용 중' : '보유 중') : `${item.price} 코인`}</span>
              <button type="button" class="${equipped ? 'btn-secondary' : owned ? 'btn-primary sage' : 'btn-primary gold'}" style="padding:8px 14px;font-size:13px" data-cosmetic="${item.id}">
                ${equipped ? '벗기' : owned ? '착용하기' : '구매하기'}
              </button>
            </div>
          </div>
        `;
      }).join('');

      const titleChips = TITLES.map((t) => {
        const unlocked = overallLv >= t.minLevel;
        const active = state.profile.titleId === t.id;
        return `
          <button type="button" class="chip ${active ? 'active' : ''}" ${unlocked ? `data-title="${t.id}"` : 'disabled'} style="${unlocked ? '' : 'opacity:0.48;cursor:not-allowed'}">
            ${escapeHtml(t.name)} ${unlocked ? '' : `(Lv.${t.minLevel})`}
          </button>
        `;
      }).join('');

      body = `
        <div class="section-header">
          <div>
            <h2 class="section-title">별싹이 꾸미기</h2>
            <p class="section-sub">코인으로 소품을 모으고 나만의 별싹이를 꾸며보세요</p>
          </div>
        </div>
        <div class="reward-grid">${cosmeticCards}</div>
        <section class="panel stack-top">
          <h3 class="section-title" style="font-size:18px;margin-bottom:10px">칭호 선택</h3>
          <div class="chip-row" style="flex-wrap:wrap;overflow:visible">${titleChips}</div>
        </section>
      `;
    }

    return `${subtabs}${body}`;
  }

  /* ========================================
     Render: Tab 4 — 기록 & 설정
     ======================================== */
  function renderHistoryTab() {
    const days = [];
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    const tk = todayKey();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dk = todayKey(d);
      const xp = state.logs.filter((l) => l.dateKey === dk).reduce((s, l) => s + l.earnedXp, 0);
      days.push({ dk, label: i === 0 ? '오늘' : dayNames[d.getDay()], xp, isToday: dk === tk });
    }
    const maxXp = Math.max(50, ...days.map((d) => d.xp));
    const totalXp = getTotalEarnedXP(state);
    const weekXp = days.reduce((s, d) => s + d.xp, 0);
    const claimedCount = state.milestones.filter((m) => m.claimed).length;

    const recentLogs = state.logs.slice(0, 20);

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">성장 기록 & 설정</h2>
          <p class="section-sub">최근 7일 흐름과 백업·복원을 관리해요</p>
        </div>
      </div>

      <section class="panel">
        <div class="status-strip" style="margin-top:0">
          <div class="status-box">
            <span class="label">총 누적 XP</span>
            <span class="value">${totalXp.toLocaleString('ko-KR')}</span>
          </div>
          <div class="status-box">
            <span class="label">최근 7일 XP</span>
            <span class="value">${weekXp.toLocaleString('ko-KR')}</span>
          </div>
          <div class="status-box">
            <span class="label">수령 보상</span>
            <span class="value">${claimedCount}개</span>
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
                    <div class="week-bar-fill ${d.isToday ? 'today' : ''}" style="height:${d.xp > 0 ? Math.max(8, h) : 0}%"></div>
                  </div>
                  <span class="week-day ${d.isToday ? 'today' : ''}">${d.label}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>

      <section class="panel">
        <h3 class="section-title" style="font-size:18px;margin-bottom:10px">최근 활동 내역</h3>
        ${
          recentLogs.length === 0
            ? `<div class="empty-state">아직 기록된 활동이 없어요.</div>`
            : `<div class="log-list">
                ${recentLogs
                  .map(
                    (l) => `
                  <div class="log-item">
                    <div class="log-item-left">
                      <span class="log-emoji">${escapeHtml(l.icon)}</span>
                      <div class="log-text">
                        <div class="log-title">${escapeHtml(l.title)}</div>
                        <div class="log-time">${formatDateShort(l.dateKey)} ${formatTime(l.createdAt)}</div>
                      </div>
                    </div>
                    <div class="log-item-right">
                      <span class="log-gain">+${l.earnedXp} XP</span>
                      <button type="button" class="undo-btn" data-undo-log="${l.id}">취소</button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </section>

      <section class="panel">
        <h3 class="section-title" style="font-size:18px;margin-bottom:10px">설정 & 백업</h3>
        <div class="settings-row">
          <div>
            <div class="settings-label">캐릭터 이름</div>
            <div class="settings-desc">현재: ${escapeHtml(state.profile.name)}</div>
          </div>
          <button type="button" class="btn-secondary" id="btn-rename">이름 변경</button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">효과음</div>
            <div class="settings-desc">기록 · 보상 · 레벨업 사운드</div>
          </div>
          <button type="button" class="btn-secondary" id="btn-sound-row">${state.profile.soundOn ? '켜짐' : '꺼짐'}</button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">데이터 백업 (JSON)</div>
            <div class="settings-desc">폰 ↔ PC 이동이나 안전 보관용</div>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn-secondary" id="btn-export">내보내기</button>
            <button type="button" class="btn-secondary" id="btn-import">불러오기</button>
            <input type="file" id="import-file" accept="application/json" hidden />
          </div>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">데이터 초기화</div>
            <div class="settings-desc">모든 기록과 코인을 처음 상태로 되돌립니다</div>
          </div>
          <button type="button" class="btn-danger" id="btn-reset">초기화</button>
        </div>
      </section>
    `;
  }

  /* ========================================
     Master Render & Event Binding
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
          showToast('최소 1개의 성장 영역은 있어야 해요.');
          return;
        }
        if (!confirm('이 영역을 삭제할까요? 연결된 활동은 첫 번째 영역으로 이동됩니다.')) return;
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

    content.querySelectorAll('[data-cosmetic]').forEach((btn) => {
      btn.onclick = () => buyOrEquipCosmetic(btn.dataset.cosmetic);
    });

    content.querySelectorAll('[data-title]').forEach((btn) => {
      btn.onclick = () => selectTitle(btn.dataset.title);
    });

    const renameBtn = el('btn-rename');
    if (renameBtn) {
      renameBtn.onclick = () => {
        const next = prompt('새 캐릭터 이름을 입력하세요:', state.profile.name);
        if (next && next.trim()) {
          state.profile.name = next.trim().slice(0, 14);
          StorageAdapter.save(state);
          renderAll();
        }
      };
    }

    const soundRow = el('btn-sound-row');
    if (soundRow) {
      soundRow.onclick = () => toggleSound();
    }

    const exportBtn = el('btn-export');
    if (exportBtn) {
      exportBtn.onclick = () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `my-growth-rpg-backup-${todayKey()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('백업 파일을 저장했어요!', 'bonus');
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
            const parsed = JSON.parse(reader.result);
            state = StorageAdapter.migrate(parsed);
            StorageAdapter.save(state);
            showToast('백업 데이터를 복원했어요!', 'bonus');
            renderAll();
          } catch {
            showToast('올바른 백업 JSON 파일이 아니에요.');
          }
        };
        reader.readAsText(file);
      };
    }

    const resetBtn = el('btn-reset');
    if (resetBtn) {
      resetBtn.onclick = () => {
        if (!confirm('정말 모든 기록과 코인을 초기화할까요? 되돌릴 수 없어요.')) return;
        state = StorageAdapter.reset();
        showToast('데이터를 처음 상태로 초기화했어요.');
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
    const root = el('modal-root');
    root.innerHTML = `<div class="modal-backdrop" id="modal-backdrop"><div class="modal-card" role="dialog" aria-modal="true">${html}</div></div>`;
    el('modal-backdrop').onclick = (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    };
  }

  function openLevelUpModal({ title, subtitle, bonusCoins, newLevel }) {
    showModal(`
      <div class="modal-celebration">
        <div style="width:136px;height:142px;margin:0 auto 4px">${renderAvatarSVG(state.equipped, newLevel)}</div>
        <h2 class="modal-title" style="margin-bottom:6px">${escapeHtml(title)}</h2>
        <p class="section-sub" style="font-size:14px">${escapeHtml(subtitle)}</p>
        <div class="celebration-reward">보너스 상자 +${bonusCoins} 코인</div>
        <button type="button" class="btn-primary" style="width:100%;padding:12px" id="btn-close-celeb">계속 성장하기!</button>
      </div>
    `);
    el('btn-close-celeb').onclick = closeModal;
  }

  function openSimpleCelebration(heading, itemText, sub) {
    showModal(`
      <div class="modal-celebration">
        <div style="font-size:52px;margin-bottom:6px">🎉</div>
        <h2 class="modal-title" style="margin-bottom:6px">${escapeHtml(heading)}</h2>
        <div class="celebration-reward">${escapeHtml(itemText)}</div>
        <p class="section-sub" style="margin-bottom:16px">${escapeHtml(sub)}</p>
        <button type="button" class="btn-primary sage" style="width:100%;padding:12px" id="btn-close-simple">확인</button>
      </div>
    `);
    el('btn-close-simple').onclick = closeModal;
  }

  function openActivityModal(editId = null) {
    const existing = editId ? state.activities.find((a) => a.id === editId) : null;
    let selectedTier = existing ? existing.tier || 'medium' : 'medium';
    let selectedIcon = existing ? existing.icon : '📖';
    const baseXpVal = existing ? existing.baseXp : 25;

    showModal(`
      <h2 class="modal-title">${existing ? '활동 수정' : '새 활동 추가'}</h2>
      <form id="act-form">
        <div class="form-group">
          <label class="form-label" for="act-title">활동 이름</label>
          <input id="act-title" class="form-input" required maxlength="30" placeholder="예: 독서 30분" value="${escapeHtml(existing ? existing.title : '')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="act-cat">성장 영역</label>
          <select id="act-cat" class="form-select">
            ${state.categories
              .map(
                (c) => `<option value="${c.id}" ${existing && existing.categoryId === c.id ? 'selected' : ''}>${escapeHtml(c.icon)} ${escapeHtml(c.name)}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-group">
          <span class="form-label">난이도 등급 (누르면 기본 XP 자동 입력)</span>
          <div class="tier-picker" id="tier-picker">
            ${DIFFICULTY_TIERS.map(
              (t) => `<button type="button" class="tier-option ${selectedTier === t.id ? 'active' : ''}" data-tier="${t.id}" data-xp="${t.xp}">${t.label} · ${t.xp} XP</button>`
            ).join('')}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="act-xp">기본 경험치 (직접 수정 가능)</label>
          <input id="act-xp" class="form-input" type="number" min="1" max="500" required value="${baseXpVal}" />
        </div>
        <div class="form-group">
          <span class="form-label">아이콘</span>
          <div class="chip-row" style="flex-wrap:wrap;overflow:visible">
            ${EMOJI_PRESETS.map(
              (em) => `<button type="button" class="chip ${selectedIcon === em ? 'active' : ''}" data-pick-icon="${em}" style="padding:6px 10px;font-size:17px">${em}</button>`
            ).join('')}
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="btn-cancel-modal">취소</button>
          <button type="submit" class="btn-primary">${existing ? '저장' : '추가하기'}</button>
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
    document.querySelectorAll('[data-pick-icon]').forEach((btn) => {
      btn.onclick = () => {
        selectedIcon = btn.dataset.pickIcon;
        document.querySelectorAll('[data-pick-icon]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    el('act-form').onsubmit = (e) => {
      e.preventDefault();
      const title = el('act-title').value.trim();
      const categoryId = el('act-cat').value;
      const baseXp = Math.max(1, Math.min(500, parseInt(el('act-xp').value, 10) || 10));
      if (!title) return;
      if (existing) {
        Object.assign(existing, { title, categoryId, baseXp, tier: selectedTier, icon: selectedIcon });
      } else {
        state.activities.push({ id: uid('act'), title, categoryId, baseXp, tier: selectedTier, icon: selectedIcon });
      }
      StorageAdapter.save(state);
      closeModal();
      renderAll();
      showToast(existing ? '활동을 수정했어요.' : '새 활동을 추가했어요!', 'bonus');
    };
  }

  function openCategoryModal(editId = null) {
    const existing = editId ? state.categories.find((c) => c.id === editId) : null;
    let selectedColor = existing ? existing.color : 'sky';
    let selectedIcon = existing ? existing.icon : '🎯';

    showModal(`
      <h2 class="modal-title">${existing ? '성장 영역 수정' : '새 성장 영역 추가'}</h2>
      <form id="cat-form">
        <div class="form-group">
          <label class="form-label" for="cat-name">영역 이름</label>
          <input id="cat-name" class="form-input" required maxlength="12" placeholder="예: 영어, 재테크, 음악" value="${escapeHtml(existing ? existing.name : '')}" />
        </div>
        <div class="form-group">
          <span class="form-label">색상</span>
          <div class="color-picker-row">
            ${COLOR_PALETTE.map(
              (c) => `<button type="button" class="color-swatch ${selectedColor === c.id ? 'active' : ''}" data-swatch="${c.id}" style="background:${c.main}" aria-label="${c.label}"></button>`
            ).join('')}
          </div>
        </div>
        <div class="form-group">
          <span class="form-label">아이콘</span>
          <div class="chip-row" style="flex-wrap:wrap;overflow:visible">
            ${EMOJI_PRESETS.map(
              (em) => `<button type="button" class="chip ${selectedIcon === em ? 'active' : ''}" data-pick-icon="${em}" style="padding:6px 10px;font-size:17px">${em}</button>`
            ).join('')}
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="btn-cancel-modal">취소</button>
          <button type="submit" class="btn-primary">${existing ? '저장' : '추가하기'}</button>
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
    document.querySelectorAll('[data-pick-icon]').forEach((btn) => {
      btn.onclick = () => {
        selectedIcon = btn.dataset.pickIcon;
        document.querySelectorAll('[data-pick-icon]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    el('cat-form').onsubmit = (e) => {
      e.preventDefault();
      const name = el('cat-name').value.trim();
      if (!name) return;
      if (existing) {
        Object.assign(existing, { name, color: selectedColor, icon: selectedIcon });
      } else {
        state.categories.push({ id: uid('cat'), name, color: selectedColor, icon: selectedIcon });
      }
      StorageAdapter.save(state);
      closeModal();
      renderAll();
      showToast(existing ? '영역을 수정했어요.' : '새 성장 영역을 추가했어요!', 'bonus');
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
            <option value="overall">종합 캐릭터 레벨</option>
            ${state.categories.map((c) => `<option value="${c.id}">${escapeHtml(c.icon)} ${escapeHtml(c.name)} 레벨</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="ms-lv">목표 레벨</label>
          <input id="ms-lv" class="form-input" type="number" min="2" max="100" required value="10" />
        </div>
        <div class="form-group">
          <label class="form-label" for="ms-icon">이모지</label>
          <input id="ms-icon" class="form-input" maxlength="4" value="🎁" />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="btn-cancel-modal">취소</button>
          <button type="submit" class="btn-primary">추가하기</button>
        </div>
      </form>
    `);
    el('btn-cancel-modal').onclick = closeModal;
    el('ms-form').onsubmit = (e) => {
      e.preventDefault();
      const title = el('ms-title').value.trim();
      const scopeVal = el('ms-scope').value;
      const targetLevel = Math.max(2, Math.min(100, parseInt(el('ms-lv').value, 10) || 10));
      const icon = el('ms-icon').value.trim() || '🎁';
      if (!title) return;
      state.milestones.push({
        id: uid('ms'),
        scope: scopeVal === 'overall' ? 'overall' : 'category',
        categoryId: scopeVal === 'overall' ? null : scopeVal,
        targetLevel,
        title,
        icon,
        claimed: false
      });
      StorageAdapter.save(state);
      closeModal();
      renderAll();
      showToast('새 레벨 보상을 등록했어요!', 'bonus');
    };
  }

  function openShopModal() {
    showModal(`
      <h2 class="modal-title">코인 상점 상품 추가</h2>
      <form id="shop-form">
        <div class="form-group">
          <label class="form-label" for="shop-title">보상 쿠폰 이름</label>
          <input id="shop-title" class="form-input" required maxlength="30" placeholder="예: 카페 케이크 한 조각" />
        </div>
        <div class="form-group">
          <label class="form-label" for="shop-price">가격 (코인)</label>
          <input id="shop-price" class="form-input" type="number" min="10" max="50000" required value="300" />
        </div>
        <div class="form-group">
          <label class="form-label" for="shop-icon">이모지</label>
          <input id="shop-icon" class="form-input" maxlength="4" value="🍰" />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-secondary" id="btn-cancel-modal">취소</button>
          <button type="submit" class="btn-primary">추가하기</button>
        </div>
      </form>
    `);
    el('btn-cancel-modal').onclick = closeModal;
    el('shop-form').onsubmit = (e) => {
      e.preventDefault();
      const title = el('shop-title').value.trim();
      const price = Math.max(10, parseInt(el('shop-price').value, 10) || 100);
      const icon = el('shop-icon').value.trim() || '🎁';
      if (!title) return;
      state.shopItems.push({ id: uid('shop'), title, price, icon });
      StorageAdapter.save(state);
      closeModal();
      renderAll();
      showToast('상점에 새 쿠폰을 추가했어요!', 'bonus');
    };
  }

  function toggleSound() {
    state.profile.soundOn = !state.profile.soundOn;
    StorageAdapter.save(state);
    if (state.profile.soundOn) SoundFX.boop();
    renderAll();
  }

  /* ========================================
     Global Shell Events & PWA Registration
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

  el('character-stage').addEventListener('click', () => {
    SoundFX.boop();
    quoteIndex = (quoteIndex + 1) % MASCOT_QUOTES.length;
    bounceAvatar(MASCOT_QUOTES[quoteIndex]);
  });

  el('character-stage').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      SoundFX.boop();
      quoteIndex = (quoteIndex + 1) % MASCOT_QUOTES.length;
      bounceAvatar(MASCOT_QUOTES[quoteIndex]);
    }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service worker registration skipped:', err);
      });
    });
  }

  renderAll();
})();
