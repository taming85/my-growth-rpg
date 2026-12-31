import type { AppState, DifficultyTier } from './types';

export const DIFFICULTY_TIERS: { id: DifficultyTier; code: string; label: string; xp: number; desc: string }[] = [
  { id: 'easy', code: 'C', label: '가벼움', xp: 10, desc: '5분 내외 기본 루틴' },
  { id: 'medium', code: 'B', label: '보통', xp: 25, desc: '20~30분 핵심 활동' },
  { id: 'hard', code: 'A', label: '빡셈', xp: 50, desc: '1시간 이상 고강도' },
  { id: 'mission', code: 'S', label: '미션', xp: 100, desc: '주요 목표 달성' }
];

export const RANKS = [
  { minLevel: 1, code: 'BRONZE', label: 'BRONZE', kr: '브론즈', color: '#CD8C5B' },
  { minLevel: 5, code: 'SILVER', label: 'SILVER', kr: '실버', color: '#CBD5E1' },
  { minLevel: 10, code: 'GOLD', label: 'GOLD', kr: '골드', color: '#F4C44E' },
  { minLevel: 20, code: 'PLATINUM', label: 'PLATINUM', kr: '플래티넘', color: '#5EEAD4' },
  { minLevel: 30, code: 'DIAMOND', label: 'DIAMOND', kr: '다이아', color: '#60A5FA' },
  { minLevel: 40, code: 'MASTER', label: 'MASTER', kr: '마스터', color: '#A78BFA' },
  { minLevel: 50, code: 'LEGEND', label: 'LEGEND', kr: '레전드', color: '#C7F238' }
];

export const HERO_SKINS = [
  { id: 'cyan', name: '라임 & 스카이', code: 'DEF', price: 0, core: '#63B8FF', accent: '#C7F238', armor: '#1E212B', desc: '기본 스튜디오 림 라이트' },
  { id: 'violet', name: '소프트 바이올렛', code: 'VIO', price: 180, core: '#9B7CFF', accent: '#C4B5FD', armor: '#1F1B2E', desc: '차분한 미션 퍼플 오라' },
  { id: 'emerald', name: '민트 밸런스', code: 'MNT', price: 320, core: '#34D399', accent: '#A7F3D0', armor: '#132420', desc: '균형 달성 에메랄드 글로우' },
  { id: 'gold', name: '골드 앰버', code: 'GLD', price: 500, core: '#F5C443', accent: '#FDE68A', armor: '#241E14', desc: '상위 랭커 골드 조명' },
  { id: 'crimson', name: '코랄 레드', code: 'CRL', price: 800, core: '#FF6B6B', accent: '#FECACA', armor: '#26171A', desc: '시그니처 코랄 스포트라이트' }
];

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function overallNeedXP(level: number): number {
  return 50 + 20 * (level - 1);
}

export function categoryNeedXP(level: number): number {
  return 30 + 15 * (level - 1);
}

export function getLevelProgress(totalXp: number, needFn: (lv: number) => number) {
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

export function getRank(level: number) {
  let current = RANKS[0];
  for (const r of RANKS) {
    if (level >= r.minLevel) current = r;
  }
  return current;
}

export function getStreakDays(logs: AppState['logs']): number {
  const days = new Set(logs.map((l) => l.dateKey));
  if (days.size === 0) return 0;
  let count = 0;
  const cursor = new Date();
  if (!days.has(todayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(todayKey(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

export function getStreakBonusPct(streakDays: number): number {
  if (streakDays >= 30) return 50;
  if (streakDays >= 14) return 30;
  if (streakDays >= 7) return 20;
  if (streakDays >= 3) return 10;
  return 0;
}

export function getTodayCategorySet(logs: AppState['logs']): Set<string> {
  const tk = todayKey();
  return new Set(logs.filter((l) => l.dateKey === tk).map((l) => l.categoryId));
}

export function getTotalEarnedXP(state: AppState): number {
  return state.logs.reduce((sum, l) => sum + (Number(l.earnedXp) || 0), 0);
}

export function getCategoryXP(state: AppState, categoryId: string): number {
  return state.logs
    .filter((l) => l.categoryId === categoryId)
    .reduce((sum, l) => sum + (Number(l.earnedXp) || 0), 0);
}

export function computeEffectiveXP(baseXp: number, streakDays: number, distinctCategoriesAfter: number) {
  const streakPct = getStreakBonusPct(streakDays);
  const balancePct = distinctCategoriesAfter >= 3 ? 20 : 0;
  const totalPct = streakPct + balancePct;
  return {
    earnedXp: Math.max(1, Math.round(baseXp * (1 + totalPct / 100))),
    streakPct,
    balancePct,
    totalPct
  };
}

export function getStatDeficitReport(state: AppState) {
  const stats = state.categories.map((cat) => {
    const xp = getCategoryXP(state, cat.id);
    const prog = getLevelProgress(xp, categoryNeedXP);
    return { cat, xp, ...prog };
  });
  const totalXp = stats.reduce((s, x) => s + x.xp, 0);
  const avg = stats.reduce((s, x) => s + x.level, 0) / Math.max(1, stats.length);
  const maxLv = Math.max(...stats.map((x) => x.level));
  const minLv = Math.min(...stats.map((x) => x.level));

  // Only set a deficit benchmark when real growth imbalance exists (maxLv >= 2)
  const hasImbalance = maxLv >= 2 && maxLv > minLv;
  const targetLevel = hasImbalance ? Math.max(2, Math.round(Math.max(avg, maxLv - 0.5))) : maxLv;

  const items = stats.map((s) => {
    const gap = hasImbalance ? Math.max(0, targetLevel - s.level) : 0;
    const isDeficit = hasImbalance && (gap > 0 || s.level < maxLv - 1);
    const sharePct = totalXp > 0 ? Math.round((s.xp / totalXp) * 100) : 0;
    return {
      ...s,
      gap,
      isDeficit,
      sharePct,
      deficitSeverity: gap >= 2 ? 'high' : gap === 1 ? 'warn' : 'ok'
    };
  });

  // Balance score: 100 when all levels match, gently drops as spread grows
  const spread = maxLv - minLv;
  const balanceScore = Math.max(0, Math.min(100, Math.round(100 - spread * 14)));
  const weakest = [...items].sort((a, b) => a.level - b.level || a.xp - b.xp)[0];
  return { items, targetLevel, avg, maxLv, minLv, hasImbalance, balanceScore, totalXp, weakest };
}

export function getTierMeta(tier: DifficultyTier) {
  return DIFFICULTY_TIERS.find((t) => t.id === tier) || DIFFICULTY_TIERS[1];
}

export function createDefaultState(): AppState {
  return {
    version: 3,
    profile: {
      name: 'PLAYER 01',
      titleId: 'rookie',
      soundOn: true,
      dailyXpGoal: 120,
      splineUrl: '',
      mobile3d: false
    },
    coins: 0,
    ownedSkins: ['cyan'],
    equippedSkin: 'cyan',
    categories: [
      { id: 'stat_int', code: 'INT', name: '독서', color: '#38BDF8', icon: 'book' },
      { id: 'stat_str', code: 'STR', name: '운동', color: '#F97316', icon: 'dumbbell' },
      { id: 'stat_foc', code: 'FOC', name: '공부', color: '#818CF8', icon: 'target' },
      { id: 'stat_vit', code: 'VIT', name: '습관', color: '#34D399', icon: 'shield' },
      { id: 'stat_fin', code: 'FIN', name: '재테크', color: '#F5B942', icon: 'trending' },
      { id: 'stat_soc', code: 'SOC', name: '관계', color: '#E879F9', icon: 'users' }
    ],
    activities: [
      { id: 'act_book_30', categoryId: 'stat_int', title: '독서 30분', tier: 'medium', baseXp: 25, icon: 'book' },
      { id: 'act_book_fin', categoryId: 'stat_int', title: '책 1권 완독', tier: 'mission', baseXp: 100, icon: 'award' },
      { id: 'act_run', categoryId: 'stat_str', title: '러닝 · 유산소 20분', tier: 'medium', baseXp: 25, icon: 'flame' },
      { id: 'act_gym', categoryId: 'stat_str', title: '근력 운동 1시간', tier: 'hard', baseXp: 50, icon: 'dumbbell' },
      { id: 'act_focus', categoryId: 'stat_foc', title: '집중 학습 30분', tier: 'medium', baseXp: 25, icon: 'zap' },
      { id: 'act_deep', categoryId: 'stat_foc', title: '딥워크 1시간', tier: 'hard', baseXp: 50, icon: 'target' },
      { id: 'act_water', categoryId: 'stat_vit', title: '수분 · 스트레칭', tier: 'easy', baseXp: 10, icon: 'droplet' },
      { id: 'act_tidy', categoryId: 'stat_vit', title: '일간 회고 · 정리', tier: 'medium', baseXp: 25, icon: 'shield' },
      { id: 'act_fin_log', categoryId: 'stat_fin', title: '가계부 · 지출 점검', tier: 'easy', baseXp: 10, icon: 'wallet' },
      { id: 'act_fin_study', categoryId: 'stat_fin', title: '투자 · 경제 리서치', tier: 'hard', baseXp: 50, icon: 'trending' },
      { id: 'act_soc_msg', categoryId: 'stat_soc', title: '가족 · 지인 안부 연락', tier: 'easy', baseXp: 10, icon: 'message' },
      { id: 'act_soc_meet', categoryId: 'stat_soc', title: '네트워킹 · 만남', tier: 'medium', baseXp: 25, icon: 'users' }
    ],
    milestones: [
      { id: 'ms_lv2', scope: 'overall', categoryId: null, targetLevel: 2, title: '가벼운 간식 보상', claimed: false },
      { id: 'ms_lv5', scope: 'overall', categoryId: null, targetLevel: 5, title: '카페 시그니처 음료', claimed: false },
      { id: 'ms_str3', scope: 'category', categoryId: 'stat_str', targetLevel: 3, title: '운동 보급품 · 식사 보상', claimed: false },
      { id: 'ms_int5', scope: 'category', categoryId: 'stat_int', targetLevel: 5, title: '신간 도서 1권 구매', claimed: false },
      { id: 'ms_lv30', scope: 'overall', categoryId: null, targetLevel: 30, title: '위시리스트 장비 언락', claimed: false }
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
