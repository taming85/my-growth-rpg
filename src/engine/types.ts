export type DifficultyTier = 'easy' | 'medium' | 'hard' | 'mission';

export type StatId = 'stat_int' | 'stat_str' | 'stat_foc' | 'stat_vit' | 'stat_fin' | 'stat_soc';

export interface StatCategory {
  id: string;
  code: string;
  name: string;
  color: string;
  icon: string;
}

export interface Activity {
  id: string;
  categoryId: string;
  title: string;
  tier: DifficultyTier;
  baseXp: number;
  icon: string;
}

export interface Milestone {
  id: string;
  scope: 'overall' | 'category';
  categoryId: string | null;
  targetLevel: number;
  title: string;
  claimed: boolean;
}

export interface ShopItem {
  id: string;
  title: string;
  price: number;
}

export interface Coupon {
  id: string;
  title: string;
  price: number;
  boughtAt: string;
  used: boolean;
}

export interface LogEntry {
  id: string;
  activityId: string;
  categoryId: string;
  title: string;
  baseXp: number;
  earnedXp: number;
  streakPct: number;
  balancePct: number;
  bonusCoins: number;
  dateKey: string;
  createdAt: string;
}

export interface AppState {
  version: number;
  profile: {
    name: string;
    titleId: string;
    soundOn: boolean;
    dailyXpGoal: number;
    splineUrl: string;
    mobile3d: boolean;
  };
  coins: number;
  ownedSkins: string[];
  equippedSkin: string;
  categories: StatCategory[];
  activities: Activity[];
  milestones: Milestone[];
  shopItems: ShopItem[];
  coupons: Coupon[];
  logs: LogEntry[];
}
