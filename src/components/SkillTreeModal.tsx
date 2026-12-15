import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Crosshair,
  Flame,
  Gauge,
  HeartPulse,
  Lock,
  LogIn,
  Radar,
  ShieldCheck,
  ShieldPlus,
  Sparkles,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import type { PlayerProfileData } from '../game/progression';
import {
  SKILL_BRANCHES,
  SKILL_TREE_NODES,
  type SkillId,
  type SkillNodeDef,
} from '../game/skills';

interface SkillTreeModalProps {
  unlockedSkills: SkillId[];
  availableCredits: number;
  totalEarnedXp: number;
  profile: PlayerProfileData | null;
  authLoading: boolean;
  onUnlockSkill: (skillId: SkillId) => void;
  onSignInGoogle: () => void;
  onClose: () => void;
}

const NODE_ICONS: Record<SkillId, React.ComponentType<{ className?: string }>> = {
  energy_nova: Flame,
  nova_overload: Zap,
  nova_emp: ShieldPlus,
  tactical_drone: Radar,
  drone_twin_cannon: Crosshair,
  drone_medic_link: HeartPulse,
  overdrive_protocol: Gauge,
  overdrive_siphon: Sparkles,
  vanguard_aegis: ShieldCheck,
};

export const SkillTreeModal: React.FC<SkillTreeModalProps> = ({
  unlockedSkills,
  availableCredits,
  totalEarnedXp,
  profile,
  authLoading,
  onUnlockSkill,
  onSignInGoogle,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<SkillId>('energy_nova');

  const unlockedSet = useMemo(() => new Set<SkillId>(unlockedSkills), [unlockedSkills]);
  const selectedNode: SkillNodeDef = useMemo(
    () => SKILL_TREE_NODES.find((n) => n.id === selectedId) || SKILL_TREE_NODES[0],
    [selectedId],
  );

  const selectedBranch = useMemo(
    () => SKILL_BRANCHES.find((b) => b.id === selectedNode.branch) || SKILL_BRANCHES[0],
    [selectedNode.branch],
  );

  const prereqNode = useMemo(
    () =>
      selectedNode.requires
        ? SKILL_TREE_NODES.find((n) => n.id === selectedNode.requires) || null
        : null,
    [selectedNode.requires],
  );

  const isSelectedUnlocked = unlockedSet.has(selectedNode.id);
  const prereqMet = !selectedNode.requires || unlockedSet.has(selectedNode.requires);
  const creditsMet = availableCredits >= selectedNode.creditCost;
  const xpMet = totalEarnedXp >= selectedNode.xpCost;
  const canUnlockSelected = !isSelectedUnlocked && prereqMet && creditsMet && xpMet;

  const SelectedIcon = NODE_ICONS[selectedNode.id];

  return (
    <div className="fixed inset-0 z-40 bg-[#080d17]/94 flex items-center justify-center p-3 sm:p-6">
      <div className="max-w-5xl w-full max-h-[92vh] bg-[#0f1726] border border-slate-500/30 rounded-xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-700/70 bg-[#0c1320]">
          <div>
            <div className="flex items-center gap-2.5">
              <Zap className="w-5 h-5 text-sky-300 shrink-0" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                Yetenek Ağacı
              </h2>
              <span className="font-mono-num text-xs font-bold text-sky-300 bg-sky-500/15 border border-sky-400/35 px-2 py-0.5 rounded">
                {unlockedSkills.length}/{SKILL_TREE_NODES.length} Açık
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Kazandığın TP ve Kredilerle aktif savaş protokolleri aç (Tuşlar: X · C · V) ve dalları güçlendir.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-3 bg-[#0a101b] border border-slate-700/80 rounded-lg px-3.5 py-2 text-xs">
              <div className="flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-300 shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400 leading-none">Kredi</div>
                  <div className="font-mono-num font-bold text-amber-200 text-sm leading-tight">
                    {availableCredits}
                  </div>
                </div>
              </div>
              <div className="w-px h-6 bg-slate-700/80" />
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400 leading-none">Toplam TP</div>
                  <div className="font-mono-num font-bold text-sky-200 text-sm leading-tight">
                    {totalEarnedXp}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Yetenek ağacını kapat"
              className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Cloud Sync Banner for Guests */}
        {!profile && (
          <div className="px-5 sm:px-6 py-2.5 bg-[#121e33] border-b border-sky-400/25 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-200">
              Misafir modundasın — açtığın yetenekler bu tarayıcıda saklanır. Google hesabıyla bağlanarak buluta kaydet.
            </span>
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignInGoogle}
              className="px-3 py-1.5 rounded-md bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {authLoading ? 'Bağlanıyor...' : 'Google ile Bağlan'}
            </button>
          </div>
        )}

        {/* Main Scrollable Body: 3-Branch Interactive Tree */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {SKILL_BRANCHES.map((branch) => {
              const branchNodes = SKILL_TREE_NODES.filter((n) => n.branch === branch.id).sort(
                (a, b) => a.tier - b.tier,
              );
              const branchUnlockedCount = branchNodes.filter((n) => unlockedSet.has(n.id)).length;

              return (
                <div
                  key={branch.id}
                  className="bg-[#0b121f] border border-slate-700/75 rounded-xl p-4 flex flex-col"
                >
                  {/* Branch Header */}
                  <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-1.5 h-7 rounded-xs shrink-0"
                        style={{ backgroundColor: branch.accentColor }}
                      />
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-white truncate">
                          {branch.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {branch.subtitle}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-num text-[11px] font-bold text-slate-300 shrink-0">
                      {branchUnlockedCount}/3
                    </span>
                  </div>

                  {/* Vertical Connected Tiers 1 -> 2 -> 3 */}
                  <div className="flex flex-col items-stretch">
                    {branchNodes.map((node, idx) => {
                      const Icon = NODE_ICONS[node.id];
                      const isUnlocked = unlockedSet.has(node.id);
                      const isPrereqMet = !node.requires || unlockedSet.has(node.requires);
                      const isAffordable =
                        !isUnlocked &&
                        isPrereqMet &&
                        availableCredits >= node.creditCost &&
                        totalEarnedXp >= node.xpCost;
                      const isSelected = selectedNode.id === node.id;
                      const prevUnlocked = idx > 0 && unlockedSet.has(branchNodes[idx - 1].id);

                      return (
                        <React.Fragment key={node.id}>
                          {idx > 0 && (
                            <div className="flex justify-center py-1">
                              <div
                                className="w-0.5 h-6 transition-colors"
                                style={{
                                  backgroundColor: prevUnlocked
                                    ? branch.accentColor
                                    : 'rgba(51, 65, 85, 0.7)',
                                }}
                              />
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedId(node.id)}
                            className={`text-left rounded-lg border p-3 transition-colors cursor-pointer relative ${
                              isSelected
                                ? 'bg-[#15243b] border-white/80'
                                : isUnlocked
                                  ? `bg-[#111d30] ${branch.borderClass}`
                                  : isAffordable
                                    ? 'bg-[#101a2c] border-amber-400/55 hover:border-amber-300'
                                    : 'bg-[#0c1322] border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className="w-9 h-9 rounded-md border flex items-center justify-center shrink-0"
                                  style={{
                                    borderColor: isUnlocked
                                      ? branch.accentColor
                                      : isAffordable
                                        ? 'rgba(251, 191, 36, 0.55)'
                                        : 'rgba(71, 85, 105, 0.6)',
                                    backgroundColor: isUnlocked
                                      ? `${branch.accentColor}22`
                                      : 'rgba(15, 23, 42, 0.9)',
                                    color: isUnlocked
                                      ? branch.accentColor
                                      : isPrereqMet
                                        ? '#e2e8f0'
                                        : '#64748b',
                                  }}
                                >
                                  <Icon className="w-4 h-4" />
                                </div>

                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono-num text-[10px] font-bold text-slate-400">
                                      K{node.tier}
                                    </span>
                                    {node.hotkey && (
                                      <span
                                        className="font-mono-num text-[10px] font-bold px-1.5 py-0.2 rounded text-slate-950"
                                        style={{ backgroundColor: branch.accentColor }}
                                      >
                                        {node.hotkey}
                                      </span>
                                    )}
                                  </div>
                                  <div
                                    className={`font-display text-xs sm:text-sm font-bold leading-snug truncate mt-0.5 ${
                                      isUnlocked || isPrereqMet ? 'text-white' : 'text-slate-400'
                                    }`}
                                  >
                                    {node.title}
                                  </div>
                                </div>
                              </div>

                              <div className="shrink-0 mt-0.5">
                                {isUnlocked ? (
                                  <CheckCircle2
                                    className="w-4 h-4"
                                    style={{ color: branch.accentColor }}
                                  />
                                ) : isAffordable ? (
                                  <Unlock className="w-4 h-4 text-amber-300" />
                                ) : (
                                  <Lock className="w-4 h-4 text-slate-500" />
                                )}
                              </div>
                            </div>

                            <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono-num">
                              {isUnlocked ? (
                                <span
                                  className="font-bold uppercase tracking-wide text-[10px]"
                                  style={{ color: branch.accentColor }}
                                >
                                  Aktif Protokol
                                </span>
                              ) : (
                                <>
                                  <span
                                    className={
                                      availableCredits >= node.creditCost
                                        ? 'text-amber-300'
                                        : 'text-rose-400'
                                    }
                                  >
                                    {node.creditCost} Kredi
                                  </span>
                                  <span
                                    className={
                                      totalEarnedXp >= node.xpCost
                                        ? 'text-sky-300'
                                        : 'text-rose-400'
                                    }
                                  >
                                    {node.xpCost} TP
                                  </span>
                                </>
                              )}
                            </div>
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Selected Node Detail & Unlock Bar */}
        <div className="border-t border-slate-700/80 bg-[#0b1322] px-5 sm:px-6 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="w-8 h-8 rounded-md border flex items-center justify-center shrink-0"
                  style={{
                    borderColor: selectedBranch.accentColor,
                    backgroundColor: `${selectedBranch.accentColor}22`,
                    color: selectedBranch.accentColor,
                  }}
                >
                  <SelectedIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base sm:text-lg font-bold text-white leading-tight">
                      {selectedNode.title}
                    </h3>
                    <span className="font-mono-num text-[11px] font-semibold text-slate-300 bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded">
                      {selectedNode.subtitle}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {selectedNode.description}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {selectedNode.statsSummary.map((stat) => (
                  <span
                    key={stat}
                    className="font-mono-num text-[11px] font-semibold text-slate-100 bg-[#132036] border border-slate-700/80 px-2.5 py-1 rounded"
                  >
                    {stat}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Unlock Control Column */}
            <div className="lg:w-72 shrink-0 bg-[#0f192b] border border-slate-700/80 rounded-lg p-3.5 space-y-2.5">
              {isSelectedUnlocked ? (
                <div className="flex items-center justify-center gap-2 py-2.5 text-sm font-display font-bold text-emerald-300">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Yetenek Aktif</span>
                </div>
              ) : (
                <>
                  <div className="space-y-1 text-xs font-mono-num">
                    {prereqNode && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">Ön Koşul</span>
                        <span className={prereqMet ? 'text-emerald-300 font-semibold' : 'text-rose-400 font-semibold'}>
                          {prereqMet ? 'Tamam' : prereqNode.title}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Gerekli Kredi</span>
                      <span className={creditsMet ? 'text-amber-300 font-bold' : 'text-rose-400 font-bold'}>
                        {availableCredits} / {selectedNode.creditCost}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Gerekli Toplam TP</span>
                      <span className={xpMet ? 'text-sky-300 font-bold' : 'text-rose-400 font-bold'}>
                        {totalEarnedXp} / {selectedNode.xpCost}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canUnlockSelected}
                    onClick={() => onUnlockSkill(selectedNode.id)}
                    className={`w-full py-2.5 px-4 rounded-lg font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                      canUnlockSelected
                        ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    {canUnlockSelected ? (
                      <>
                        <Unlock className="w-4 h-4" />
                        <span>Yeteneği Aç ({selectedNode.creditCost} Kredi)</span>
                      </>
                    ) : !prereqMet ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Önceki Kademe Gerekli</span>
                      </>
                    ) : !xpMet ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Yetersiz TP ({selectedNode.xpCost - totalEarnedXp} eksik)</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Yetersiz Kredi ({selectedNode.creditCost - availableCredits} eksik)</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
