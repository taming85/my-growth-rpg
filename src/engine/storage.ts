import { createDefaultState } from './rpg';
import type { AppState } from './types';

const STORAGE_KEY = 'my_growth_rpg_state_v3';

const LEGACY_CAT_MAP: Record<string, string> = {
  cat_read: 'stat_int',
  cat_fit: 'stat_str',
  cat_study: 'stat_foc',
  cat_habit: 'stat_vit'
};

const VALID_ICON_KEYS = new Set([
  'book', 'dumbbell', 'target', 'shield', 'trending', 'users',
  'award', 'flame', 'zap', 'droplet', 'wallet', 'message'
]);

const CAT_DEFAULT_ICON: Record<string, string> = {
  stat_int: 'book',
  stat_str: 'dumbbell',
  stat_foc: 'target',
  stat_vit: 'shield',
  stat_fin: 'trending',
  stat_soc: 'users'
};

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
    const categories =
      Array.isArray(parsed.categories) && parsed.categories.length === 6
        ? parsed.categories.map((c, idx) => ({
            ...def.categories[idx],
            ...c,
            icon: VALID_ICON_KEYS.has(c.icon) ? c.icon : def.categories[idx].icon
          }))
        : def.categories;

    const validCatIds = new Set(categories.map((c) => c.id));
    const remapCatId = (id?: string | null): string => {
      if (!id) return categories[0].id;
      if (LEGACY_CAT_MAP[id]) return LEGACY_CAT_MAP[id];
      if (validCatIds.has(id)) return id;
      return categories[0].id;
    };

    const rawActivities = Array.isArray(parsed.activities) && parsed.activities.length ? parsed.activities : def.activities;
    const activities = rawActivities.map((a) => {
      const categoryId = remapCatId(a.categoryId);
      const icon = VALID_ICON_KEYS.has(a.icon) ? a.icon : (CAT_DEFAULT_ICON[categoryId] || 'target');
      return { ...a, categoryId, icon };
    });

    const milestones = (Array.isArray(parsed.milestones) ? parsed.milestones : def.milestones).map((m) => ({
      ...m,
      categoryId: m.scope === 'category' ? remapCatId(m.categoryId) : null
    }));

    const logs = (Array.isArray(parsed.logs) ? parsed.logs : []).map((l) => ({
      ...l,
      categoryId: remapCatId(l.categoryId)
    }));

    return {
      ...def,
      ...parsed,
      version: 3,
      profile: {
        ...def.profile,
        ...(parsed.profile || {})
      },
      categories,
      activities,
      milestones,
      shopItems: Array.isArray(parsed.shopItems) ? parsed.shopItems : def.shopItems,
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
      logs,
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
