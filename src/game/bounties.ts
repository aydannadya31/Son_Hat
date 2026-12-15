import type { GameAchievementEvent } from './engine';

export type BountyMetric =
  | 'kill'
  | 'shield_absorb'
  | 'station_collect'
  | 'stage_clear'
  | 'boss_defeat'
  | 'level_complete';

export interface DailyBountyDef {
  id: string;
  tier: 'standard' | 'tactical' | 'elite';
  metric: BountyMetric;
  title: string;
  description: string;
  unitLabel: string;
  target: number;
  rewardCredits: number;
  rewardXp: number;
}

export interface DailyBountyState {
  dateKey: string; // YYYY-MM-DD (local date)
  progress: Record<string, number>;
  claimedIds: string[];
  bonusClaimed: boolean;
}

export const DAILY_COMPLETION_BONUS = {
  credits: 250,
  xp: 350,
  title: 'Günlük Operasyon Serisi (3/3)',
  description: 'Bugünün 3 günlük görevini de tamamlayıp ödüllerini topla.',
};

const STORAGE_KEY = 'sonhat_daily_bounties_v1';

const STANDARD_POOL: DailyBountyDef[] = [
  {
    id: 'kill_20',
    tier: 'standard',
    metric: 'kill',
    title: 'Makine Avcısı',
    description: 'Herhangi bir sektörde 20 düşman makinesi yok et.',
    unitLabel: 'Makine',
    target: 20,
    rewardCredits: 140,
    rewardXp: 180,
  },
  {
    id: 'kill_35',
    tier: 'standard',
    metric: 'kill',
    title: 'Sektör Temizliği',
    description: 'Tekli veya çok oyunculu modda 35 düşman makinesi devre dışı bırak.',
    unitLabel: 'Makine',
    target: 35,
    rewardCredits: 210,
    rewardXp: 260,
  },
  {
    id: 'stage_4',
    tier: 'standard',
    metric: 'stage_clear',
    title: 'Hat Savunucusu',
    description: 'Toplam 4 savunma kısmını başarıyla temizle.',
    unitLabel: 'Kısım',
    target: 4,
    rewardCredits: 160,
    rewardXp: 210,
  },
];

const TACTICAL_POOL: DailyBountyDef[] = [
  {
    id: 'shield_260',
    tier: 'tactical',
    metric: 'shield_absorb',
    title: 'Bariyer Ustası',
    description: 'Enerji kalkanınla toplam 260 puan hasar em.',
    unitLabel: 'Hasar',
    target: 260,
    rewardCredits: 155,
    rewardXp: 200,
  },
  {
    id: 'shield_520',
    tier: 'tactical',
    metric: 'shield_absorb',
    title: 'Kalkan Duvarı',
    description: 'Aktif kalkan bariyeri ile 520 puan düşman ateşi soğur.',
    unitLabel: 'Hasar',
    target: 520,
    rewardCredits: 230,
    rewardXp: 290,
  },
  {
    id: 'station_3',
    tier: 'tactical',
    metric: 'station_collect',
    title: 'Saha İkmali',
    description: 'Sahada beliren 3 Can veya Güç iyileştirme noktasını etkinleştir.',
    unitLabel: 'Nokta',
    target: 3,
    rewardCredits: 150,
    rewardXp: 195,
  },
  {
    id: 'stage_8',
    tier: 'tactical',
    metric: 'stage_clear',
    title: 'Cephe İlerleyişi',
    description: 'Bir günde toplam 8 savunma kısmını aş.',
    unitLabel: 'Kısım',
    target: 8,
    rewardCredits: 240,
    rewardXp: 310,
  },
];

const ELITE_POOL: DailyBountyDef[] = [
  {
    id: 'boss_1',
    tier: 'elite',
    metric: 'boss_defeat',
    title: 'Koruyucu Avı',
    description: 'Herhangi bir sektörün ana Boss koruyucusunu alt et.',
    unitLabel: 'Boss',
    target: 1,
    rewardCredits: 280,
    rewardXp: 380,
  },
  {
    id: 'level_1',
    tier: 'elite',
    metric: 'level_complete',
    title: 'Sektör Kurtarıcısı',
    description: 'Bir haritayı baştan sona tamamlayıp tahliye hattını aç.',
    unitLabel: 'Bölüm',
    target: 1,
    rewardCredits: 320,
    rewardXp: 420,
  },
  {
    id: 'kill_60',
    tier: 'elite',
    metric: 'kill',
    title: 'Ağır İmhacı',
    description: 'Aynı gün içinde 60 düşman makinesi yok et.',
    unitLabel: 'Makine',
    target: 60,
    rewardCredits: 300,
    rewardXp: 390,
  },
];

export const ALL_BOUNTY_DEFS: DailyBountyDef[] = [
  ...STANDARD_POOL,
  ...TACTICAL_POOL,
  ...ELITE_POOL,
];

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTurkishDateLabel(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateKey;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getTimeUntilMidnightText(now: Date = new Date()): string {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}s ${String(mins).padStart(2, '0')}dk`;
}

function hashDateSeed(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * Deterministically picks 3 distinct daily bounties (Standard, Tactical, Elite)
 * with distinct metrics whenever possible for the given YYYY-MM-DD dateKey.
 */
export function getDailyBountiesForDate(dateKey: string): DailyBountyDef[] {
  const seed = hashDateSeed(dateKey);
  const pickStandard = STANDARD_POOL[seed % STANDARD_POOL.length];

  const tacticalCandidates = TACTICAL_POOL.filter((b) => b.metric !== pickStandard.metric);
  const tacticalList = tacticalCandidates.length > 0 ? tacticalCandidates : TACTICAL_POOL;
  const pickTactical = tacticalList[Math.floor(seed / 7) % tacticalList.length];

  const eliteCandidates = ELITE_POOL.filter(
    (b) => b.metric !== pickStandard.metric && b.metric !== pickTactical.metric,
  );
  const eliteList = eliteCandidates.length > 0 ? eliteCandidates : ELITE_POOL;
  const pickElite = eliteList[Math.floor(seed / 31) % eliteList.length];

  return [pickStandard, pickTactical, pickElite];
}

export function createFreshDailyBountyState(dateKey: string = getTodayDateKey()): DailyBountyState {
  const active = getDailyBountiesForDate(dateKey);
  const progress: Record<string, number> = {};
  for (const b of active) {
    progress[b.id] = 0;
  }
  return {
    dateKey,
    progress,
    claimedIds: [],
    bonusClaimed: false,
  };
}

export function sanitizeDailyBountyState(
  raw: Partial<DailyBountyState> | undefined | null,
  todayKey: string = getTodayDateKey(),
): DailyBountyState {
  if (!raw || typeof raw.dateKey !== 'string' || raw.dateKey !== todayKey) {
    return createFreshDailyBountyState(todayKey);
  }
  const active = getDailyBountiesForDate(todayKey);
  const activeIds = new Set(active.map((b) => b.id));
  const progress: Record<string, number> = {};
  for (const b of active) {
    const val = Number(raw.progress?.[b.id] ?? 0);
    progress[b.id] = Number.isFinite(val)
      ? Math.max(0, Math.min(b.target * 5, Math.floor(val)))
      : 0;
  }
  const claimedIds = Array.isArray(raw.claimedIds)
    ? Array.from(
        new Set(
          raw.claimedIds.filter(
            (id): id is string => typeof id === 'string' && activeIds.has(id),
          ),
        ),
      ).slice(0, 3)
    : [];
  const bonusClaimed = Boolean(raw.bonusClaimed) && claimedIds.length === active.length;
  return {
    dateKey: todayKey,
    progress,
    claimedIds,
    bonusClaimed,
  };
}

export function mergeDailyBountyStates(
  localState: DailyBountyState,
  cloudState: Partial<DailyBountyState> | undefined | null,
  todayKey: string = getTodayDateKey(),
): DailyBountyState {
  const a = sanitizeDailyBountyState(localState, todayKey);
  const b = sanitizeDailyBountyState(cloudState, todayKey);
  const active = getDailyBountiesForDate(todayKey);
  const progress: Record<string, number> = {};
  for (const def of active) {
    progress[def.id] = Math.max(a.progress[def.id] || 0, b.progress[def.id] || 0);
  }
  const claimedIds = Array.from(new Set([...a.claimedIds, ...b.claimedIds])).slice(0, 3);
  const bonusClaimed = (a.bonusClaimed || b.bonusClaimed) && claimedIds.length === active.length;
  return {
    dateKey: todayKey,
    progress,
    claimedIds,
    bonusClaimed,
  };
}

export function loadLocalDailyBounties(): DailyBountyState {
  const todayKey = getTodayDateKey();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createFreshDailyBountyState(todayKey);
    const parsed = JSON.parse(raw) as Partial<DailyBountyState>;
    return sanitizeDailyBountyState(parsed, todayKey);
  } catch {
    return createFreshDailyBountyState(todayKey);
  }
}

export function saveLocalDailyBounties(state: DailyBountyState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function applyEventToDailyBounties(
  prev: DailyBountyState,
  event: GameAchievementEvent,
  todayKey: string = getTodayDateKey(),
): { next: DailyBountyState; changed: boolean; newlyCompleted: DailyBountyDef[] } {
  const base = sanitizeDailyBountyState(prev, todayKey);
  if (event.type === 'inventory_changed') {
    return { next: base, changed: false, newlyCompleted: [] };
  }

  const active = getDailyBountiesForDate(todayKey);
  const nextProgress = { ...base.progress };
  const newlyCompleted: DailyBountyDef[] = [];
  let changed = base.dateKey !== prev.dateKey;

  for (const def of active) {
    if (def.metric !== event.type) continue;
    const oldVal = nextProgress[def.id] || 0;
    if (oldVal >= def.target) continue;

    const delta =
      event.type === 'shield_absorb' ? Math.max(0, Math.round(event.amount)) : 1;
    if (delta <= 0) continue;

    const updatedVal = Math.min(def.target, oldVal + delta);
    if (updatedVal !== oldVal) {
      nextProgress[def.id] = updatedVal;
      changed = true;
      if (oldVal < def.target && updatedVal >= def.target) {
        newlyCompleted.push(def);
      }
    }
  }

  if (!changed) {
    return { next: base, changed: false, newlyCompleted: [] };
  }

  return {
    next: {
      ...base,
      progress: nextProgress,
    },
    changed: true,
    newlyCompleted,
  };
}

export function countClaimableDailyRewards(state: DailyBountyState): number {
  const todayKey = getTodayDateKey();
  const safe = sanitizeDailyBountyState(state, todayKey);
  const active = getDailyBountiesForDate(todayKey);
  let count = 0;
  for (const def of active) {
    const val = safe.progress[def.id] || 0;
    if (val >= def.target && !safe.claimedIds.includes(def.id)) {
      count += 1;
    }
  }
  if (safe.claimedIds.length === active.length && !safe.bonusClaimed) {
    count += 1;
  }
  return count;
}
