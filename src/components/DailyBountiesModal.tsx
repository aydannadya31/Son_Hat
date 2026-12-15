import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Crosshair,
  Gift,
  LogIn,
  Shield,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  DAILY_COMPLETION_BONUS,
  type DailyBountyDef,
  type DailyBountyState,
  formatTurkishDateLabel,
  getDailyBountiesForDate,
  getTimeUntilMidnightText,
  getTodayDateKey,
  sanitizeDailyBountyState,
} from '../game/bounties';
import type { PlayerProfileData } from '../game/progression';

interface DailyBountiesModalProps {
  bounties: DailyBountyState;
  profile: PlayerProfileData | null;
  authLoading: boolean;
  onClaimBounty: (bountyId: string) => void;
  onClaimBonus: () => void;
  onSignInGoogle: () => void;
  onClose: () => void;
}

const TIER_META: Record<
  DailyBountyDef['tier'],
  { label: string; border: string; text: string }
> = {
  standard: {
    label: 'Standart Kontrat',
    border: 'border-slate-600/80',
    text: 'text-slate-300',
  },
  tactical: {
    label: 'Taktik Kontrat',
    border: 'border-sky-400/50',
    text: 'text-sky-300',
  },
  elite: {
    label: 'Elit Kontrat',
    border: 'border-amber-400/60',
    text: 'text-amber-300',
  },
};

function renderMetricIcon(metric: DailyBountyDef['metric']) {
  switch (metric) {
    case 'kill':
      return <Crosshair className="w-4 h-4 text-rose-300 shrink-0" />;
    case 'shield_absorb':
      return <Shield className="w-4 h-4 text-cyan-300 shrink-0" />;
    case 'station_collect':
      return <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />;
    case 'stage_clear':
      return <Zap className="w-4 h-4 text-sky-300 shrink-0" />;
    case 'boss_defeat':
    case 'level_complete':
      return <Trophy className="w-4 h-4 text-amber-300 shrink-0" />;
  }
}

export const DailyBountiesModal: React.FC<DailyBountiesModalProps> = ({
  bounties,
  profile,
  authLoading,
  onClaimBounty,
  onClaimBonus,
  onSignInGoogle,
  onClose,
}) => {
  const [countdown, setCountdown] = useState<string>(() => getTimeUntilMidnightText());
  const todayKey = getTodayDateKey();
  const safeState = sanitizeDailyBountyState(bounties, todayKey);
  const activeDefs = getDailyBountiesForDate(todayKey);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getTimeUntilMidnightText());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const claimedCount = safeState.claimedIds.length;
  const canClaimBonus = claimedCount >= activeDefs.length && !safeState.bonusClaimed;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#080f1b]/92 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-label="Günlük Görevler"
    >
      <div className="max-w-3xl w-full max-h-[90vh] bg-[#0f1829] border border-slate-400/25 rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-700/75 bg-[#0b1320]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-400/15 border border-amber-400/35 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                Günlük Görevler
              </h2>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-400 mt-0.5">
                <span>{formatTurkishDateLabel(todayKey)}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono-num text-amber-300 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Yenilenmeye: {countdown}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Günlük görevler panelini kapat"
            className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Account Sync Callout (when guest) OR Profile Currency Strip */}
        {!profile ? (
          <div className="px-5 sm:px-6 py-3 bg-[#121f35] border-b border-sky-400/30 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-200 leading-relaxed">
              Görev ilerlemen takip ediliyor. Ödül <strong className="text-amber-300">Kredi</strong> ve <strong className="text-sky-300">TP</strong> kazançlarını operatif hesabına eklemek için Google ile giriş yap.
            </p>
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignInGoogle}
              className="px-3.5 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              {authLoading ? 'Bağlanıyor...' : 'Google ile Giriş Yap'}
            </button>
          </div>
        ) : (
          <div className="px-5 sm:px-6 py-2.5 bg-[#0b1322] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-300">
              Operatif: <strong className="text-white">{profile.displayName}</strong>{' '}
              <span className="font-mono-num text-sky-300 font-bold">Sv.{profile.level}</span>
            </span>
            <div className="flex items-center gap-4 font-mono-num">
              <span className="text-amber-300 font-bold flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" />
                {profile.credits} Kredi
              </span>
              <span className="text-sky-300 font-semibold">
                {profile.xp} TP
              </span>
            </div>
          </div>
        )}

        {/* Daily Bounties List */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5">
          {activeDefs.map((def) => {
            const rawVal = safeState.progress[def.id] || 0;
            const clamped = Math.min(def.target, Math.max(0, rawVal));
            const pct = Math.round((clamped / def.target) * 100);
            const completed = clamped >= def.target;
            const claimed = safeState.claimedIds.includes(def.id);
            const tierMeta = TIER_META[def.tier];

            return (
              <div
                key={def.id}
                className={`rounded-lg border p-4 space-y-3 transition-colors ${
                  claimed
                    ? 'bg-[#0c1624] border-slate-700/70 opacity-85'
                    : completed
                      ? 'bg-[#122236] border-emerald-400/60'
                      : `bg-[#101a2c] ${tierMeta.border}`
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {renderMetricIcon(def.metric)}
                      <span className={`text-[11px] font-mono-num font-bold uppercase ${tierMeta.text}`}>
                        {tierMeta.label}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-white leading-snug">
                      {def.title}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {def.description}
                    </p>
                  </div>

                  {/* Reward Pill-Free Readout */}
                  <div className="flex items-center gap-2 shrink-0 bg-[#0b1320] border border-slate-700/80 rounded-lg px-3 py-2 font-mono-num text-xs">
                    <span className="text-amber-300 font-bold flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" />+{def.rewardCredits}
                    </span>
                    <span className="text-slate-600">|</span>
                    <span className="text-sky-300 font-bold">+{def.rewardXp} TP</span>
                  </div>
                </div>

                {/* Progress Bar + Action Button */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className={
                          claimed
                            ? 'text-slate-400 font-medium'
                            : completed
                              ? 'text-emerald-300 font-semibold'
                              : 'text-slate-400'
                        }
                      >
                        {claimed
                          ? 'Ödül Alındı'
                          : completed
                            ? 'Tamamlandı · Ödül Hazır'
                            : 'İlerleme'}
                      </span>
                      <span className="font-mono-num text-slate-200 font-semibold">
                        {clamped}/{def.target} {def.unitLabel}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-xs overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full transition-[width] duration-200 ${
                          claimed
                            ? 'bg-slate-500'
                            : completed
                              ? 'bg-emerald-400'
                              : 'bg-sky-400'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="shrink-0">
                    {claimed ? (
                      <div className="h-9 px-3.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Alındı
                      </div>
                    ) : completed ? (
                      <button
                        type="button"
                        onClick={() => onClaimBounty(def.id)}
                        className="h-9 px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Gift className="w-4 h-4" />
                        Ödülü Al
                      </button>
                    ) : (
                      <div className="h-9 px-3.5 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-400 text-xs font-medium flex items-center justify-center">
                        Devam Ediyor
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Daily Completion Bonus Card (3/3) */}
          <div
            className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              safeState.bonusClaimed
                ? 'bg-[#0b1320] border-slate-700/70'
                : canClaimBonus
                  ? 'bg-[#1a2214] border-amber-400/70'
                  : 'bg-[#0d1626] border-amber-400/30'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="font-display text-sm sm:text-base font-bold text-white">
                  {DAILY_COMPLETION_BONUS.title}
                </span>
                <span className="font-mono-num text-xs font-bold text-amber-300">
                  ({claimedCount}/{activeDefs.length})
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {DAILY_COMPLETION_BONUS.description}
              </p>
              <div className="flex items-center gap-3 text-xs font-mono-num pt-0.5">
                <span className="text-amber-300 font-bold">
                  +{DAILY_COMPLETION_BONUS.credits} Kredi
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-sky-300 font-bold">
                  +{DAILY_COMPLETION_BONUS.xp} TP
                </span>
              </div>
            </div>

            <div className="shrink-0">
              {safeState.bonusClaimed ? (
                <div className="h-10 px-4 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Seri Ödülü Alındı
                </div>
              ) : canClaimBonus ? (
                <button
                  type="button"
                  onClick={onClaimBonus}
                  className="h-10 px-5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  Seri Ödülünü Al
                </button>
              ) : (
                <div className="h-10 px-4 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-400 text-xs font-mono-num flex items-center justify-center">
                  {claimedCount}/{activeDefs.length} Görev
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-700/75 bg-[#0b1320] flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            Görevler her gece 00:00&apos;da yenilenir · Tekli ve 4 kişilik oyunlarda geçerlidir.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
