import { createDefaultState } from './rpg';
import type { AppState } from './types';

const STORAGE_KEY = 'my_growth_rpg_state_v3';

export const StorageAdapter = {
  load(): AppState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('my_growth_rpg_state_v1');
      if (!raw) return createDefaultState();
      return this.migrate(JSON.parse(raw));
    } catch {
      return createDefaultState();
    }
  },
  save(state: AppState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  },
  migrate(parsed: Partial<AppState>): AppState {
    const def = createDefaultState();
    return {
      ...def,
      ...parsed,
      version: 3,
      profile: {
        ...def.profile,
        ...(parsed.profile || {})
      },
      categories: Array.isArray(parsed.categories) && parsed.categories.length === 6 ? parsed.categories : def.categories,
      activities: Array.isArray(parsed.activities) && parsed.activities.length ? parsed.activities : def.activities,
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones : def.milestones,
      shopItems: Array.isArray(parsed.shopItems) ? parsed.shopItems : def.shopItems,
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      ownedSkins: Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length ? parsed.ownedSkins : def.ownedSkins,
      equippedSkin: parsed.equippedSkin || def.equippedSkin
    };
  },
  reset(): AppState {
    const fresh = createDefaultState();
    this.save(fresh);
    return fresh;
  }
};
