import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crosshair,
  Flame,
  HeartPulse,
  Infinity as InfinityIcon,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import {
  type LeaderboardEntry,
  type MutatorId,
  OPERATIVE_ROLES,
  OPERATIVE_ROLE_LIST,
  type OperativeRoleId,
  WEEKLY_MUTATOR_LIST,
  fetchEndlessLeaderboard,
  getFeaturedWeeklyMutator,
} from '../game/tacticalSystems';

export type OpsHubTab = 'roles' | 'mutators' | 'endless';

interface ModesAndLeaderboardModalProps {
  initialTab?: OpsHubTab;
  selectedRole: OperativeRoleId;
  activeMutator: MutatorId;
  currentUid?: string;
  onSelectRole: (roleId: OperativeRoleId) => void;
  onSelectMutator: (mutatorId: MutatorId) => void;
  onStartEndless: () => void;
  onClose: () => void;
}

function getRoleIcon(roleId: OperativeRoleId) {
  switch (roleId) {
    case 'assault':
      return Flame;
    case 'medic':
      return HeartPulse;
    case 'engineer':
      return Wrench;
    case 'recon':
      return Crosshair;
  }
}

export const ModesAndLeaderboardModal: React.FC<ModesAndLeaderboardModalProps> = ({
  initialTab = 'roles',
  selectedRole,
  activeMutator,
  currentUid,
  onSelectRole,
  onSelectMutator,
  onStartEndless,
  onClose,
}) => {
  const [tab, setTab] = useState<OpsHubTab>(initialTab);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(false);

  const featuredMutator = getFeaturedWeeklyMutator();

  const loadLeaderboard = async () => {
    setLoadingBoard(true);
    try {
      const data = await fetchEndlessLeaderboard();
      setEntries(data);
    } finally {
      setLoadingBoard(false);
    }
  };

  useEffect(() => {
    if (tab === 'endless') {
      void loadLeaderboard();
    }
  }, [tab]);

  return (
    <div
      className="fixed inset-0 z-40 bg-[#080f1b]/92 flex items-center justify-center p-3 sm:p-5 select-none"
      role="dialog"
      aria-label="Operatif Rolü, Haftalık Operasyonlar ve Sonsuz Mod"
    >
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#0e1726] border border-slate-500/35 rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-700/80 bg-[#0b1320]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-tight">
              Taktik Komuta Merkezi
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Operatif sınıfını seç, haftalık özel mutatörleri etkinleştir veya Sonsuz Hayatta Kalma liderlik yarışına katıl
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Komuta merkezini kapat"
            className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-5 pt-3 border-b border-slate-800 bg-[#0c1422]">
          <button
            type="button"
            onClick={() => setTab('roles')}
            className={`px-4 py-2.5 text-xs sm:text-sm font-display font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              tab === 'roles'
                ? 'border-sky-400 text-sky-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            Operatif Rolü
          </button>
          <button
            type="button"
            onClick={() => setTab('mutators')}
            className={`px-4 py-2.5 text-xs sm:text-sm font-display font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              tab === 'mutators'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Haftalık Operasyonlar
          </button>
          <button
            type="button"
            onClick={() => setTab('endless')}
            className={`px-4 py-2.5 text-xs sm:text-sm font-display font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              tab === 'endless'
                ? 'border-rose-400 text-rose-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <InfinityIcon className="w-4 h-4" />
            Sonsuz Mod &amp; Liderlik
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'roles' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {OPERATIVE_ROLE_LIST.map((role) => {
                const Icon = getRoleIcon(role.id);
                const isSelected = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => onSelectRole(role.id)}
                    className={`text-left rounded-xl border p-4 transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#132238] border-sky-400'
                        : 'bg-[#0b1322] border-slate-700/80 hover:border-slate-500'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-10 h-10 rounded-lg border flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: `${role.accentColor}1c`,
                              borderColor: `${role.accentColor}70`,
                            }}
                          >
                            <Icon className="w-5 h-5" style={{ color: role.accentColor }} />
                          </div>
                          <div>
                            <div className="font-display text-base font-bold text-white">
                              {role.name}
                            </div>
                            <div className="text-xs text-slate-400">{role.tagline}</div>
                          </div>
                        </div>

                        {isSelected && (
                          <span className="flex items-center gap-1 text-xs font-bold text-emerald-300 shrink-0">
                            <CheckCircle2 className="w-4 h-4" />
                            Seçili
                          </span>
                        )}
                      </div>

                      <ul className="space-y-1.5 pt-2 border-t border-slate-800 text-xs text-slate-200">
                        {role.perks.map((perk, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span
                              className="w-1.5 h-1.5 rounded-xs mt-1.5 shrink-0"
                              style={{ backgroundColor: role.accentColor }}
                            />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'mutators' && (
            <div className="space-y-3.5">
              <div className="rounded-lg border border-amber-400/45 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-amber-200">
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>
                    Bu Haftanın Öne Çıkan Operasyonu:{' '}
                    <strong className="text-white">{featuredMutator.title}</strong> (×
                    {featuredMutator.rewardMult.toFixed(2)} Kredi &amp; TP)
                  </span>
                </div>
                {activeMutator !== featuredMutator.id && (
                  <button
                    type="button"
                    onClick={() => onSelectMutator(featuredMutator.id)}
                    className="px-3 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Haftalık Modu Seç
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {WEEKLY_MUTATOR_LIST.map((mut) => {
                  const isSelected = activeMutator === mut.id;
                  const isFeatured = featuredMutator.id === mut.id;
                  return (
                    <button
                      key={mut.id}
                      type="button"
                      onClick={() => onSelectMutator(mut.id)}
                      className={`text-left rounded-xl border p-4 transition-colors cursor-pointer space-y-2.5 ${
                        isSelected
                          ? 'bg-[#142238] border-amber-400'
                          : 'bg-[#0b1322] border-slate-700/80 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-4 rounded-xs shrink-0"
                              style={{ backgroundColor: mut.accentColor }}
                            />
                            <span className="font-display text-sm sm:text-base font-bold text-white">
                              {mut.title}
                            </span>
                            {isFeatured && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200">
                                HAFTALIK
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">{mut.subtitle}</div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono-num text-xs font-bold text-emerald-300">
                            ×{mut.rewardMult.toFixed(2)}
                          </div>
                          {isSelected && (
                            <div className="text-[11px] font-semibold text-amber-300">Aktif</div>
                          )}
                        </div>
                      </div>

                      <ul className="space-y-1 pt-2 border-t border-slate-800 text-xs text-slate-300">
                        {mut.rules.map((r, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-slate-500">·</span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'endless' && (
            <div className="space-y-4">
              {/* Endless Launch Banner */}
              <div className="rounded-xl border border-rose-400/45 bg-[#161325] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-rose-300 text-xs font-bold uppercase tracking-wider">
                    <InfinityIcon className="w-4 h-4" />
                    Sonsuz Hayatta Kalma Modu
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                    Bitmeyen Dalgalar · Her 5 Dalgada Süper Boss
                  </h3>
                  <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
                    Her dalgada düşman gücü ve elit makine oranı artar. Maç içi saha kredileriyle taret ve hava ikmali çağır, skorunu küresel liderlik tablosuna yazdır.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartEndless();
                  }}
                  className="px-5 py-3 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Sonsuz Modu Başlat
                </button>
              </div>

              {/* Leaderboard Table */}
              <div className="rounded-xl border border-slate-700/80 bg-[#0b1322] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-300" />
                    <h4 className="font-display text-sm font-bold text-white">
                      Küresel Liderlik Tablosu (En İyi 20)
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadLeaderboard()}
                    disabled={loadingBoard}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingBoard ? 'animate-spin' : ''}`} />
                    Yenile
                  </button>
                </div>

                {entries.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    {loadingBoard
                      ? 'Liderlik tablosu yükleniyor...'
                      : 'Henüz kayıtlı Sonsuz Mod skoru yok. İlk skoru yazdıran operatif sen ol!'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#0e1728] text-slate-400 uppercase text-[10px]">
                        <tr>
                          <th className="px-4 py-2.5">#</th>
                          <th className="px-4 py-2.5">Operatif</th>
                          <th className="px-4 py-2.5">Sınıf</th>
                          <th className="px-4 py-2.5 text-right">Dalga</th>
                          <th className="px-4 py-2.5 text-right">İmha</th>
                          <th className="px-4 py-2.5 text-right">Skor</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {entries.map((entry, idx) => {
                          const role = OPERATIVE_ROLES[entry.roleId] || OPERATIVE_ROLES.assault;
                          const isMe = currentUid && entry.uid === currentUid;
                          return (
                            <tr
                              key={`${entry.uid}-${idx}`}
                              className={isMe ? 'bg-sky-500/15' : 'hover:bg-slate-800/40'}
                            >
                              <td className="px-4 py-2.5 font-mono-num font-bold text-slate-300">
                                {idx === 0 ? (
                                  <span className="text-amber-300">01</span>
                                ) : idx === 1 ? (
                                  <span className="text-slate-200">02</span>
                                ) : idx === 2 ? (
                                  <span className="text-orange-300">03</span>
                                ) : (
                                  String(idx + 1).padStart(2, '0')
                                )}
                              </td>
                              <td className="px-4 py-2.5 font-semibold text-white">
                                {entry.displayName}
                                <span className="ml-1.5 font-mono-num text-[10px] text-slate-400">
                                  Sv.{entry.level}
                                </span>
                              </td>
                              <td className="px-4 py-2.5">
                                <span
                                  className="font-semibold"
                                  style={{ color: role.accentColor }}
                                >
                                  {role.name}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono-num text-sky-300 font-semibold">
                                D{entry.wave}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono-num text-slate-300">
                                {entry.kills}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono-num font-bold text-amber-300">
                                {entry.score.toLocaleString('tr-TR')}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
