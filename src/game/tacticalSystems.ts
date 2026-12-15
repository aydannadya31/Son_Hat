import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';

// ============================================================
// 1. OPERATIVE ROLES (4-Player Squad Class Synergy)
// ============================================================

export type OperativeRoleId = 'assault' | 'medic' | 'engineer' | 'recon';

export interface OperativeRoleDef {
  id: OperativeRoleId;
  name: string;
  tagline: string;
  perks: string[];
  accentColor: string;
  damageMult: number;
  healSpeedMult: number;
  turretDamageMult: number;
  relayRepairMult: number;
  critDamageMult: number;
  moveSpeedMult: number;
  radarRangeMult: number;
  passiveSquadRegenPerSec: number;
}

export const OPERATIVE_ROLES: Record<OperativeRoleId, OperativeRoleDef> = {
  assault: {
    id: 'assault',
    name: 'Taarruz',
    tagline: 'Ön cephe ateş gücü ve agresif kırıcı',
    perks: [
      '+%14 Tüm silah ve yakın dövüş hasarı',
      '-%15 Kayma ve sıyrılma bekleme süresi',
      'Öldürme başına +%20 ekstra saha kredisi',
    ],
    accentColor: '#f97316',
    damageMult: 1.14,
    healSpeedMult: 1.0,
    turretDamageMult: 1.0,
    relayRepairMult: 1.0,
    critDamageMult: 1.0,
    moveSpeedMult: 1.03,
    radarRangeMult: 1.0,
    passiveSquadRegenPerSec: 0,
  },
  medic: {
    id: 'medic',
    name: 'Sıhhiye',
    tagline: 'Hızlı iyileştirme ve takım hayatta kalma uzmanı',
    perks: [
      '+%35 Hızlı kit, bandaj ve enerji kullanımı',
      'Yakındaki takım arkadaşlarına saniyede +2 Can yenileme',
      'Takım arkadaşını %40 daha hızlı canlandırır',
    ],
    accentColor: '#34d399',
    damageMult: 1.0,
    healSpeedMult: 1.35,
    turretDamageMult: 1.0,
    relayRepairMult: 1.1,
    critDamageMult: 1.0,
    moveSpeedMult: 1.02,
    radarRangeMult: 1.0,
    passiveSquadRegenPerSec: 2.0,
  },
  engineer: {
    id: 'engineer',
    name: 'Mühendis',
    tagline: 'Otomatik savunma tareti ve röle mühendisi',
    perks: [
      '+%40 Otomatik Savunma Tareti ateş gücü',
      '+%30 Röle şarj hızı ve tamir verimi',
      'Saha ikmalinde taret maliyeti -%25 indirimli',
    ],
    accentColor: '#38bdf8',
    damageMult: 1.02,
    healSpeedMult: 1.0,
    turretDamageMult: 1.4,
    relayRepairMult: 1.3,
    critDamageMult: 1.0,
    moveSpeedMult: 1.0,
    radarRangeMult: 1.05,
    passiveSquadRegenPerSec: 0,
  },
  recon: {
    id: 'recon',
    name: 'Gözcü',
    tagline: 'Zayıf nokta kritik hasarı ve yüksek çeviklik',
    perks: [
      '+%24 Zayıf nokta / kafa kritik hasarı',
      '+%10 Hareket hızı ve genişletilmiş taktik radar',
      'İşaretlenen düşmanlara +%15 ekstra kritik şansı',
    ],
    accentColor: '#facc15',
    damageMult: 1.04,
    healSpeedMult: 1.0,
    turretDamageMult: 1.0,
    relayRepairMult: 1.0,
    critDamageMult: 1.24,
    moveSpeedMult: 1.1,
    radarRangeMult: 1.35,
    passiveSquadRegenPerSec: 0,
  },
};

export const OPERATIVE_ROLE_LIST: OperativeRoleDef[] = [
  OPERATIVE_ROLES.assault,
  OPERATIVE_ROLES.medic,
  OPERATIVE_ROLES.engineer,
  OPERATIVE_ROLES.recon,
];

const ROLE_STORAGE_KEY = 'sonhat_operative_role_v1';

export function loadSelectedRole(): OperativeRoleId {
  try {
    const raw = window.localStorage.getItem(ROLE_STORAGE_KEY);
    if (raw === 'assault' || raw === 'medic' || raw === 'engineer' || raw === 'recon') {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'assault';
}

export function saveSelectedRole(role: OperativeRoleId): void {
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // ignore
  }
}

// ============================================================
// 2. IN-MATCH FIELD SUPPLY TERMINAL & AUTO-TURRET CATALOG
// ============================================================

export type SupplyItemId =
  | 'ammo_pack'
  | 'armor_kit'
  | 'med_bundle'
  | 'auto_turret'
  | 'airdrop_flare';

export interface SupplyItemDef {
  id: SupplyItemId;
  name: string;
  subtitle: string;
  cost: number;
  accentColor: string;
  hotkey: string;
}

export const SUPPLY_CATALOG: SupplyItemDef[] = [
  {
    id: 'ammo_pack',
    name: 'Taktik Mühimmat İkmali',
    subtitle: '+60 5.56, +14 12G ve +16 7.62 cephane paketi',
    cost: 45,
    accentColor: '#38bdf8',
    hotkey: '1',
  },
  {
    id: 'med_bundle',
    name: 'Acil Medikal & Enerji Paketi',
    subtitle: '+1 İlk Yardım Kiti, +1 Enerji İçeceği, +1 Kalkan Bataryası',
    cost: 65,
    accentColor: '#34d399',
    hotkey: '2',
  },
  {
    id: 'armor_kit',
    name: 'Zırh Onarım & Yükseltme Kiti',
    subtitle: 'Kask ve Zırhı tamir eder, seviye < 3 ise bir üst seviyeye çıkarır',
    cost: 95,
    accentColor: '#fbbf24',
    hotkey: '3',
  },
  {
    id: 'auto_turret',
    name: 'Otomatik Savunma Tareti',
    subtitle: '35 sn boyunca yakındaki düşmanlara otomatik plazma ateşi açar (Maks. 2)',
    cost: 120,
    accentColor: '#f97316',
    hotkey: '4',
  },
  {
    id: 'airdrop_flare',
    name: 'Özel Hava İkmali Çağır',
    subtitle: 'Paraşütlü Sv.3 silah, zırh ve eklenti sandığı indirir',
    cost: 175,
    accentColor: '#c084fc',
    hotkey: '5',
  },
];

// ============================================================
// 3. WEEKLY SPECIAL OPERATIONS (MUTATORS)
// ============================================================

export type MutatorId =
  | 'none'
  | 'shotgun_blitz'
  | 'glass_cannon'
  | 'hyper_swarm'
  | 'twin_boss';

export interface WeeklyMutatorDef {
  id: MutatorId;
  title: string;
  subtitle: string;
  rules: string[];
  rewardMult: number;
  accentColor: string;
}

export const WEEKLY_MUTATORS: Record<MutatorId, WeeklyMutatorDef> = {
  none: {
    id: 'none',
    title: 'Standart Operasyon',
    subtitle: 'Klasik taktik kurallar',
    rules: ['Tüm silah ve ekipmanlar serbest', 'Standart düşman ve kalkan dengesi'],
    rewardMult: 1.0,
    accentColor: '#38bdf8',
  },
  shotgun_blitz: {
    id: 'shotgun_blitz',
    title: 'Pompalı Fırtınası',
    subtitle: 'Yakın mesafe yüksek aksiyon',
    rules: [
      'Göreve V-90 Taktik Pompalı + bol 12G fişek ile başlarsın',
      'Pompalı hasarı +%35 artar, hareket hızı +%12 hızlanır',
      'Ödül çarpanı: ×1.55 Kredi & TP',
    ],
    rewardMult: 1.55,
    accentColor: '#f97316',
  },
  glass_cannon: {
    id: 'glass_cannon',
    title: 'Kalkan Yok · Çift Hasar',
    subtitle: 'Yüksek risk, yüksek ödül protokolü',
    rules: [
      'Kişisel enerji kalkanı devre dışı bırakılır',
      'Oyuncu ve düşman hasarları ×1.85 katına çıkar',
      'Ödül çarpanı: ×1.80 Kredi & TP',
    ],
    rewardMult: 1.8,
    accentColor: '#f43f5e',
  },
  hyper_swarm: {
    id: 'hyper_swarm',
    title: 'Aşırı Hızlı Makineler',
    subtitle: 'Durmaksızın akın eden sürü dalgaları',
    rules: [
      'Düşman hareket hızı +%32, İntihar Dronu oranı artar',
      'Kayma ve yakın dövüş bekleme süresi -%35 kısalır',
      'Ödül çarpanı: ×1.65 Kredi & TP',
    ],
    rewardMult: 1.65,
    accentColor: '#eab308',
  },
  twin_boss: {
    id: 'twin_boss',
    title: 'Çift Koruyucu Baskını',
    subtitle: 'Finalde takviyeli elit korumalı Boss',
    rules: [
      'Boss +%45 zırh kazanır ve yanında Kalkanlı Ağır Makine + Onarım Dronu çağırır',
      'Zayıf nokta kritik hasarı +%25 ekstra güçlenir',
      'Ödül çarpanı: ×2.00 Kredi & TP',
    ],
    rewardMult: 2.0,
    accentColor: '#a855f7',
  },
};

export const WEEKLY_MUTATOR_LIST: WeeklyMutatorDef[] = [
  WEEKLY_MUTATORS.none,
  WEEKLY_MUTATORS.shotgun_blitz,
  WEEKLY_MUTATORS.glass_cannon,
  WEEKLY_MUTATORS.hyper_swarm,
  WEEKLY_MUTATORS.twin_boss,
];

export function getFeaturedWeeklyMutator(date = new Date()): WeeklyMutatorDef {
  const start = new Date(date.getFullYear(), 0, 1);
  const weekNum = Math.floor(((date.getTime() - start.getTime()) / 86400000 + start.getDay() + 1) / 7);
  const rotation: MutatorId[] = ['shotgun_blitz', 'glass_cannon', 'hyper_swarm', 'twin_boss'];
  return WEEKLY_MUTATORS[rotation[Math.abs(weekNum) % rotation.length]];
}

// ============================================================
// 4. DYNAMIC WEATHER EVENTS & QUICK COMMS
// ============================================================

export type WeatherEventKind = 'clear' | 'sandstorm' | 'emp_storm' | 'airdrop';

export const WEATHER_EVENT_META: Record<
  WeatherEventKind,
  { label: string; detail: string; accentColor: string }
> = {
  clear: {
    label: 'Açık Hava',
    detail: 'Görüş hattı ve sensörler normal',
    accentColor: '#38bdf8',
  },
  sandstorm: {
    label: 'Kum Fırtınası',
    detail: 'Görüş mesafesi düştü · Düşman isabeti azalır',
    accentColor: '#f59e0b',
  },
  emp_storm: {
    label: 'EMP Fırtınası',
    detail: 'Elektromanyetik parazit · Kalkan dolumu yavaşladı',
    accentColor: '#a855f7',
  },
  airdrop: {
    label: 'Özel Hava Yardımı',
    detail: 'Paraşütlü Sv.3 ikmal sandığı sahaya iniyor!',
    accentColor: '#fbbf24',
  },
};

export type PingKind = 'enemy' | 'loot' | 'defend' | 'ammo' | 'help';
export type QuickCommId = PingKind;

export interface QuickCommDef {
  id: QuickCommId;
  kind: PingKind;
  label: string;
  text: string;
  message: string;
  colorHex: number;
  cssColor: string;
}

export const QUICK_COMMS: QuickCommDef[] = [
  {
    id: 'enemy',
    kind: 'enemy',
    label: 'Düşman!',
    text: 'Düşman tespit edildi, ateş yoğunlaştırın!',
    message: 'Düşman tespit edildi, ateş yoğunlaştırın!',
    colorHex: 0xf43f5e,
    cssColor: '#f43f5e',
  },
  {
    id: 'defend',
    kind: 'defend',
    label: 'Röleyi Koru',
    text: 'Enerji rölesi etrafında toplanın!',
    message: 'Enerji rölesi etrafında toplanın!',
    colorHex: 0x38bdf8,
    cssColor: '#38bdf8',
  },
  {
    id: 'loot',
    kind: 'loot',
    label: 'Ganimet',
    text: 'Burada yüksek seviye teçhizat var!',
    message: 'Burada yüksek seviye teçhizat var!',
    colorHex: 0xfbbf24,
    cssColor: '#fbbf24',
  },
  {
    id: 'ammo',
    kind: 'ammo',
    label: 'Cephane',
    text: 'Cephane ve ikmal gerekiyor!',
    message: 'Cephane ve ikmal gerekiyor!',
    colorHex: 0xf97316,
    cssColor: '#f97316',
  },
  {
    id: 'help',
    kind: 'help',
    label: 'Yardım!',
    text: 'Acil destek gerekiyor, buraya gelin!',
    message: 'Acil destek gerekiyor, buraya gelin!',
    colorHex: 0x34d399,
    cssColor: '#34d399',
  },
];

// ============================================================
// 5. ENDLESS SURVIVAL GLOBAL LEADERBOARD (Firestore + Local)
// ============================================================

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  roleId: OperativeRoleId;
  score: number;
  wave: number;
  kills: number;
  level: number;
  updatedAtMs: number;
}

const LOCAL_LEADERBOARD_KEY = 'sonhat_endless_leaderboard_v1';

export function loadLocalLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e): e is LeaderboardEntry => Boolean(e && typeof e.score === 'number'))
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
  } catch {
    return [];
  }
}

function saveLocalLeaderboard(entries: LeaderboardEntry[]): void {
  try {
    window.localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(entries.slice(0, 20)));
  } catch {
    // ignore
  }
}

export async function submitEndlessLeaderboardScore(entry: {
  uid: string;
  displayName: string;
  roleId: OperativeRoleId;
  score: number;
  wave: number;
  kills: number;
  level: number;
}): Promise<LeaderboardEntry[]> {
  const safeScore = Math.max(0, Math.min(100000000, Math.floor(entry.score)));
  const safeWave = Math.max(1, Math.min(500, Math.floor(entry.wave)));
  const safeKills = Math.max(0, Math.min(50000, Math.floor(entry.kills)));
  const safeLevel = Math.max(1, Math.min(100, Math.floor(entry.level)));
  const safeName = (entry.displayName || 'Operatif').slice(0, 48);

  // Update local leaderboard immediately
  const local = loadLocalLeaderboard();
  const existingLocal = local.find((x) => x.uid === entry.uid);
  if (!existingLocal || safeScore > existingLocal.score) {
    const filtered = local.filter((x) => x.uid !== entry.uid);
    filtered.push({
      uid: entry.uid,
      displayName: safeName,
      roleId: entry.roleId,
      score: safeScore,
      wave: safeWave,
      kills: safeKills,
      level: safeLevel,
      updatedAtMs: Date.now(),
    });
    filtered.sort((a, b) => b.score - a.score);
    saveLocalLeaderboard(filtered);
  }

  // Persist to Firestore if Google-authenticated
  const currentUser = auth.currentUser;
  if (currentUser && currentUser.uid === entry.uid && currentUser.emailVerified) {
    try {
      const ref = doc(db, 'leaderboard', currentUser.uid);
      const snap = await getDoc(ref);
      const prevScore = snap.exists() ? Number(snap.data().score) || 0 : 0;
      if (!snap.exists() || safeScore > prevScore) {
        await setDoc(ref, {
          uid: currentUser.uid,
          displayName: safeName,
          roleId: entry.roleId,
          score: safeScore,
          wave: safeWave,
          kills: safeKills,
          level: safeLevel,
          isPublic: true,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Fall back gracefully to local cache if offline or rules pending
    }
  }

  return fetchEndlessLeaderboard();
}

export async function fetchEndlessLeaderboard(): Promise<LeaderboardEntry[]> {
  const local = loadLocalLeaderboard();
  if (!auth.currentUser) {
    return local;
  }

  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('isPublic', '==', true),
      orderBy('score', 'desc'),
      limit(20),
    );
    const snap = await getDocs(q);
    const cloudEntries: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const roleRaw = String(d.roleId || 'assault');
      const roleId: OperativeRoleId =
        roleRaw === 'medic' || roleRaw === 'engineer' || roleRaw === 'recon' ? roleRaw : 'assault';
      cloudEntries.push({
        uid: String(d.uid || docSnap.id),
        displayName: String(d.displayName || 'Operatif'),
        roleId,
        score: Number(d.score) || 0,
        wave: Number(d.wave) || 1,
        kills: Number(d.kills) || 0,
        level: Number(d.level) || 1,
        updatedAtMs: d.updatedAt?.toMillis?.() ?? Date.now(),
      });
    });

    if (cloudEntries.length > 0) {
      // Merge with any local entry if higher
      const mergedMap = new Map<string, LeaderboardEntry>();
      for (const e of [...local, ...cloudEntries]) {
        const prev = mergedMap.get(e.uid);
        if (!prev || e.score > prev.score) {
          mergedMap.set(e.uid, e);
        }
      }
      const merged = Array.from(mergedMap.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, 20);
      saveLocalLeaderboard(merged);
      return merged;
    }
  } catch {
    // Fallback to local cache
  }
  return local;
}
