export type SkillBranchId = 'assault' | 'drone' | 'overdrive';

export type SkillId =
  | 'energy_nova'
  | 'nova_overload'
  | 'nova_emp'
  | 'tactical_drone'
  | 'drone_twin_cannon'
  | 'drone_medic_link'
  | 'overdrive_protocol'
  | 'overdrive_siphon'
  | 'vanguard_aegis';

export interface SkillNodeDef {
  id: SkillId;
  branch: SkillBranchId;
  tier: 1 | 2 | 3;
  kind: 'active' | 'passive';
  hotkey?: 'X' | 'C' | 'V';
  title: string;
  subtitle: string;
  description: string;
  statsSummary: string[];
  creditCost: number;
  xpCost: number;
  requires: SkillId | null;
}

export interface SkillBranchMeta {
  id: SkillBranchId;
  title: string;
  subtitle: string;
  accentColor: string;
  borderClass: string;
  textClass: string;
  bgTintClass: string;
}

export const SKILL_BRANCHES: SkillBranchMeta[] = [
  {
    id: 'assault',
    title: 'Enerji Patlaması',
    subtitle: 'Alan Hasarı & EMP',
    accentColor: '#f97316',
    borderClass: 'border-orange-400/60',
    textClass: 'text-orange-300',
    bgTintClass: 'bg-orange-500/12',
  },
  {
    id: 'drone',
    title: 'Taktiksel İHA',
    subtitle: 'Otonom Hava Desteği',
    accentColor: '#38bdf8',
    borderClass: 'border-sky-400/60',
    textClass: 'text-sky-300',
    bgTintClass: 'bg-sky-500/12',
  },
  {
    id: 'overdrive',
    title: 'Aşırı Yük Protokolü',
    subtitle: 'Hız, Atış & Sifon',
    accentColor: '#34d399',
    borderClass: 'border-emerald-400/60',
    textClass: 'text-emerald-300',
    bgTintClass: 'bg-emerald-500/12',
  },
];

export const SKILL_TREE_NODES: SkillNodeDef[] = [
  // ---- BRANCH 1: ENERGY NOVA (X) ----
  {
    id: 'energy_nova',
    branch: 'assault',
    tier: 1,
    kind: 'active',
    hotkey: 'X',
    title: 'Aktif Enerji Patlaması',
    subtitle: 'Aktif Yetenek · Tuş X',
    description:
      'Operatifin çevresinde yüksek voltajlı plazma şok dalgası patlatarak yakındaki tüm düşmanlara alan hasarı verir ve onları geri iter.',
    statsSummary: ['11m Etki Çapı', '85 Alan Hasarı', '14 sn Dolum Süresi'],
    creditCost: 140,
    xpCost: 110,
    requires: null,
  },
  {
    id: 'nova_overload',
    branch: 'assault',
    tier: 2,
    kind: 'passive',
    title: 'Şok Aşırı Yükü',
    subtitle: 'Patlama Güçlendirmesi',
    description:
      'Enerji Patlamasının yarıçapını ve plazma basıncını büyütür. Boss çekirdeğine zırhı kapalıyken bile sarsıntı hasarı işler.',
    statsSummary: ['14m Etki Çapı', '135 Alan Hasarı', '+%8 Kalıcı Silah Hasarı'],
    creditCost: 250,
    xpCost: 260,
    requires: 'energy_nova',
  },
  {
    id: 'nova_emp',
    branch: 'assault',
    tier: 3,
    kind: 'passive',
    title: 'EMP Devre Kesici',
    subtitle: 'Usta Saldırı Protokolü',
    description:
      'Enerji Patlamasına yakalanan tüm makinelerin silah devreleri 2.5 saniye kilitlenir ve patlama anında +30 Enerji Kalkanı geri yüklenir.',
    statsSummary: ['2.5 sn Düşman Kilidi', '+30 Anlık Kalkan', '10 sn Dolum Süresi'],
    creditCost: 390,
    xpCost: 480,
    requires: 'nova_overload',
  },

  // ---- BRANCH 2: TACTICAL DRONE (C) ----
  {
    id: 'tactical_drone',
    branch: 'drone',
    tier: 1,
    kind: 'active',
    hotkey: 'C',
    title: 'Taktiksel İHA Desteği',
    subtitle: 'Aktif Yetenek · Tuş C',
    description:
      'Operatifin çevresinde süzülen zırhlı bir otonom İHA konuşlandırır. En yakın düşmanları ve Boss hedefini otomatik kilitleyerek ateş eder.',
    statsSummary: ['16 sn Görev Süresi', '24 Plazma Hasarı', '24 sn Dolum Süresi'],
    creditCost: 170,
    xpCost: 140,
    requires: null,
  },
  {
    id: 'drone_twin_cannon',
    branch: 'drone',
    tier: 2,
    kind: 'passive',
    title: 'Çift Namlu İHA Topu',
    subtitle: 'İHA Silah Yükseltmesi',
    description:
      'Taktiksel İHA çift namlulu hızlı plazma topuna yükseltilir; atış hızı, mermi hasarı ve havada kalış süresi belirgin biçimde artar.',
    statsSummary: ['22 sn Görev Süresi', '+%50 İHA Hasarı', '+%45 İHA Atış Hızı'],
    creditCost: 280,
    xpCost: 310,
    requires: 'tactical_drone',
  },
  {
    id: 'drone_medic_link',
    branch: 'drone',
    tier: 3,
    kind: 'passive',
    title: 'Nano-Onarım Bağlantısı',
    subtitle: 'Usta İHA Protokolü',
    description:
      'Taktiksel İHA havadayken operatife sürekli nano-onarım ışını aktararak Can, Kalkan ve yakındaki Röle bütünlüğünü yeniler.',
    statsSummary: ['+5 Can / sn', '+8 Kalkan / sn', '+6 Röle Onarımı / sn'],
    creditCost: 430,
    xpCost: 540,
    requires: 'drone_twin_cannon',
  },

  // ---- BRANCH 3: OVERDRIVE PROTOCOL (V) ----
  {
    id: 'overdrive_protocol',
    branch: 'overdrive',
    tier: 1,
    kind: 'active',
    hotkey: 'V',
    title: 'Aşırı Yük Protokolü',
    subtitle: 'Aktif Yetenek · Tuş V',
    description:
      '8 saniye boyunca zırh reaktörünü tam güce geçirir; silah atış hızını ve koşu çevikliğini artırırken anında +40 Enerji Kalkanı yükler.',
    statsSummary: ['+%40 Atış Hızı', '+%22 Hareket Hızı', '+40 Anlık Kalkan'],
    creditCost: 155,
    xpCost: 125,
    requires: null,
  },
  {
    id: 'overdrive_siphon',
    branch: 'overdrive',
    tier: 2,
    kind: 'passive',
    title: 'Kinetik Enerji Sifonu',
    subtitle: 'Savaş Geri Kazanımı',
    description:
      'Aşırı Yük aktifken yok edilen her makine operatife +12 Can ve +18 Kalkan geri kazandırır; şarjör değiştirme hızı kalıcı artar.',
    statsSummary: ['İmha Başına +12 Can', 'İmha Başına +18 Kalkan', '-%20 Şarjör Süresi'],
    creditCost: 270,
    xpCost: 290,
    requires: 'overdrive_protocol',
  },
  {
    id: 'vanguard_aegis',
    branch: 'overdrive',
    tier: 3,
    kind: 'passive',
    title: 'Aegis Çekirdek Senkronu',
    subtitle: 'Usta Savunma Protokolü',
    description:
      'Aşırı Yük süresini 11 saniyeye çıkarır ve Yetenek Ağacındaki tüm aktif yeteneklerin bekleme süresini kalıcı %15 azaltır.',
    statsSummary: ['11 sn Aşırı Yük Süresi', '-%15 Tüm Yetenek Dolumu', '+15 Maks. Kalkan'],
    creditCost: 420,
    xpCost: 520,
    requires: 'overdrive_siphon',
  },
];

export const VALID_SKILL_IDS = new Set<SkillId>(SKILL_TREE_NODES.map((n) => n.id));

export interface ComputedSkillEffects {
  // Energy Nova (X)
  hasEnergyNova: boolean;
  novaRadius: number;
  novaDamage: number;
  novaCooldown: number;
  novaEmpDuration: number;
  novaShieldRestore: number;
  novaBossPierce: boolean;
  // Tactical Drone (C)
  hasTacticalDrone: boolean;
  droneDuration: number;
  droneDamage: number;
  droneFireInterval: number;
  droneCooldown: number;
  droneHealPerSec: number;
  droneShieldPerSec: number;
  droneRelayRepairPerSec: number;
  // Overdrive Protocol (V)
  hasOverdrive: boolean;
  overdriveDuration: number;
  overdriveCooldown: number;
  overdriveFireRateMult: number;
  overdriveSpeedMult: number;
  overdriveInstantShield: number;
  overdriveKillHeal: number;
  overdriveKillShield: number;
  // Global Passive Bonuses
  passiveDamageMult: number;
  passiveReloadMult: number;
  passiveBonusMaxShield: number;
}

export interface ActiveAbilitySlotSnapshot {
  id: 'nova' | 'drone' | 'overdrive';
  hotkey: 'X' | 'C' | 'V';
  label: string;
  unlocked: boolean;
  cooldownRemaining: number;
  cooldownTotal: number;
  activeRemaining: number;
  activeTotal: number;
}

export interface ActiveAbilitiesHudSnapshot {
  nova: ActiveAbilitySlotSnapshot;
  drone: ActiveAbilitySlotSnapshot;
  overdrive: ActiveAbilitySlotSnapshot;
}

export function computeSkillEffects(unlockedIds: SkillId[]): ComputedSkillEffects {
  const has = (id: SkillId) => unlockedIds.includes(id);

  const hasAegis = has('vanguard_aegis');
  const cdMult = hasAegis ? 0.85 : 1.0;

  const hasEnergyNova = has('energy_nova');
  const hasNovaOverload = hasEnergyNova && has('nova_overload');
  const hasNovaEmp = hasNovaOverload && has('nova_emp');

  const hasTacticalDrone = has('tactical_drone');
  const hasTwinCannon = hasTacticalDrone && has('drone_twin_cannon');
  const hasMedicLink = hasTwinCannon && has('drone_medic_link');

  const hasOverdrive = has('overdrive_protocol');
  const hasSiphon = hasOverdrive && has('overdrive_siphon');

  return {
    hasEnergyNova,
    novaRadius: hasNovaOverload ? 14.0 : 11.0,
    novaDamage: hasNovaOverload ? 135 : 85,
    novaCooldown: (hasNovaEmp ? 10 : 14) * cdMult,
    novaEmpDuration: hasNovaEmp ? 2.5 : 0,
    novaShieldRestore: hasNovaEmp ? 30 : 0,
    novaBossPierce: hasNovaOverload,

    hasTacticalDrone,
    droneDuration: hasTwinCannon ? 22 : 16,
    droneDamage: hasTwinCannon ? 36 : 24,
    droneFireInterval: hasTwinCannon ? 0.42 : 0.62,
    droneCooldown: 24 * cdMult,
    droneHealPerSec: hasMedicLink ? 5 : 0,
    droneShieldPerSec: hasMedicLink ? 8 : 0,
    droneRelayRepairPerSec: hasMedicLink ? 6 : 0,

    hasOverdrive,
    overdriveDuration: hasAegis ? 11 : 8,
    overdriveCooldown: (hasAegis ? 16 : 20) * cdMult,
    overdriveFireRateMult: 1.4,
    overdriveSpeedMult: 1.22,
    overdriveInstantShield: 40,
    overdriveKillHeal: hasSiphon ? 12 : 0,
    overdriveKillShield: hasSiphon ? 18 : 0,

    passiveDamageMult: hasNovaOverload ? 1.08 : 1.0,
    passiveReloadMult: hasSiphon ? 0.8 : 1.0,
    passiveBonusMaxShield: hasAegis ? 15 : 0,
  };
}

export function createDefaultAbilitiesHud(unlockedIds: SkillId[] = []): ActiveAbilitiesHudSnapshot {
  const fx = computeSkillEffects(unlockedIds);
  return {
    nova: {
      id: 'nova',
      hotkey: 'X',
      label: 'Enerji Patlaması',
      unlocked: fx.hasEnergyNova,
      cooldownRemaining: 0,
      cooldownTotal: fx.novaCooldown,
      activeRemaining: 0,
      activeTotal: 0.7,
    },
    drone: {
      id: 'drone',
      hotkey: 'C',
      label: 'Taktik İHA',
      unlocked: fx.hasTacticalDrone,
      cooldownRemaining: 0,
      cooldownTotal: fx.droneCooldown,
      activeRemaining: 0,
      activeTotal: fx.droneDuration,
    },
    overdrive: {
      id: 'overdrive',
      hotkey: 'V',
      label: 'Aşırı Yük',
      unlocked: fx.hasOverdrive,
      cooldownRemaining: 0,
      cooldownTotal: fx.overdriveCooldown,
      activeRemaining: 0,
      activeTotal: fx.overdriveDuration,
    },
  };
}

export function sanitizeUnlockedSkills(raw: unknown): SkillId[] {
  if (!Array.isArray(raw)) return [];
  const unique: SkillId[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && VALID_SKILL_IDS.has(item as SkillId)) {
      if (!unique.includes(item as SkillId)) {
        unique.push(item as SkillId);
      }
    }
  }
  return unique.slice(0, 15);
}

/**
 * Total cumulative XP earned across all operative levels so players are never
 * penalized for leveling up when checking Skill Tree XP requirements.
 */
export function computeCumulativeEarnedXp(
  level: number,
  currentXp: number,
  xpForLevelFn: (lvl: number) => number,
): number {
  let total = Math.max(0, Math.floor(currentXp));
  const clampedLevel = Math.max(1, Math.min(100, Math.floor(level)));
  for (let l = 1; l < clampedLevel; l++) {
    total += xpForLevelFn(l);
  }
  return total;
}

const LOCAL_SKILLS_KEY = 'sonhat_unlocked_skills_v1';

export function loadLocalUnlockedSkills(): SkillId[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_SKILLS_KEY);
    if (!raw) return [];
    return sanitizeUnlockedSkills(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveLocalUnlockedSkills(ids: SkillId[]): void {
  try {
    window.localStorage.setItem(LOCAL_SKILLS_KEY, JSON.stringify(sanitizeUnlockedSkills(ids)));
  } catch {
    // ignore storage quota errors
  }
}
