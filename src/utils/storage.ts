import type { PlayerSave } from '../types/game';

const STORAGE_KEY = 'vectoria_grade10_save_v1';

const DEFAULT_SAVE: PlayerSave = {
  xp: 0,
  streak: 0,
  bestStreak: 0,
  totalSolved: 0,
  muted: false,
  missions: {},
  numbers: {},
};

export function loadSave(): PlayerSave {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, missions: {}, numbers: {} };
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    return {
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      totalSolved: typeof parsed.totalSolved === 'number' ? parsed.totalSolved : 0,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      missions: parsed.missions && typeof parsed.missions === 'object' ? parsed.missions : {},
      numbers: parsed.numbers && typeof parsed.numbers === 'object' ? parsed.numbers : {},
    };
  } catch {
    return { ...DEFAULT_SAVE, missions: {}, numbers: {} };
  }
}

export function persistSave(save: PlayerSave): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function resetSave(): PlayerSave {
  const fresh: PlayerSave = { ...DEFAULT_SAVE, missions: {}, numbers: {} };
  persistSave(fresh);
  return fresh;
}
