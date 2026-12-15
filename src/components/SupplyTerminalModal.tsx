import React, { useEffect } from 'react';
import {
  Coins,
  Crosshair,
  HeartPulse,
  Package,
  RadioTower,
  Shield,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  OPERATIVE_ROLES,
  SUPPLY_CATALOG,
  type SupplyItemId,
} from '../game/tacticalSystems';
import type { HudSnapshot } from '../game/types';

interface SupplyTerminalModalProps {
  hud: HudSnapshot;
  onPurchase: (itemId: SupplyItemId) => void;
  onClose: () => void;
}

function getSupplyIcon(id: SupplyItemId) {
  switch (id) {
    case 'ammo_pack':
      return Crosshair;
    case 'med_bundle':
      return HeartPulse;
    case 'armor_kit':
      return Shield;
    case 'auto_turret':
      return RadioTower;
    case 'airdrop_flare':
      return Package;
  }
}

export const SupplyTerminalModal: React.FC<SupplyTerminalModalProps> = ({
  hud,
  onPurchase,
  onClose,
}) => {
  const isEngineer = hud.operativeRole === 'engineer';
  const roleDef = OPERATIVE_ROLES[hud.operativeRole];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyB') {
        e.preventDefault();
        onClose();
        return;
      }
      const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
      if (idx >= 0 && idx < SUPPLY_CATALOG.length) {
        e.preventDefault();
        onPurchase(SUPPLY_CATALOG[idx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onPurchase]);

  return (
    <div
      className="fixed inset-0 z-40 bg-[#080f1b]/90 flex items-center justify-center p-4 select-none"
      role="dialog"
      aria-label="Saha İkmal Terminali"
    >
      <div className="w-full max-w-3xl bg-[#0e1726] border border-amber-400/40 rounded-xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-700/80 bg-[#0b1320]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-tight">
                Saha İkmal Terminali
              </h2>
              <p className="text-xs text-slate-400">
                Maç içi kazandığın saha kredileriyle anında mühimmat, taret veya paraşütlü hava ikmali çağır · [1–5] Hızlı Al
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3 py-1.5 rounded-lg bg-[#121d30] border border-amber-400/40 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-300" />
              <span className="font-mono-num text-sm font-bold text-amber-200">
                {hud.matchCredits}
              </span>
              <span className="text-[11px] text-slate-400">Kredi</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="İkmal terminalini kapat"
              className="h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              Kapat [B]
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="px-5 py-2.5 bg-[#0c1423] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-xs"
              style={{ backgroundColor: roleDef.accentColor }}
            />
            <span>
              Aktif Sınıf: <strong className="text-white">{roleDef.name}</strong>
              {isEngineer && (
                <span className="text-sky-300 ml-1.5 font-semibold">
                  (Otomatik Taret -%25 İndirimli)
                </span>
              )}
            </span>
          </div>
          <div className="font-mono-num text-slate-300">
            Aktif Taret:{' '}
            <strong className={hud.turretCount >= hud.maxTurrets ? 'text-amber-300' : 'text-emerald-300'}>
              {hud.turretCount}/{hud.maxTurrets}
            </strong>
          </div>
        </div>

        {/* Catalog Grid */}
        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[68vh] overflow-y-auto">
          {SUPPLY_CATALOG.map((item) => {
            const Icon = getSupplyIcon(item.id);
            const effectiveCost =
              item.id === 'auto_turret' && isEngineer
                ? Math.round(item.cost * 0.75)
                : item.cost;
            const turretMaxed = item.id === 'auto_turret' && hud.turretCount >= hud.maxTurrets;
            const canAfford = hud.matchCredits >= effectiveCost && !turretMaxed;

            return (
              <div
                key={item.id}
                className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                  canAfford
                    ? 'bg-[#111c30] border-slate-600/80 hover:border-amber-400/60'
                    : 'bg-[#0b1220] border-slate-800 opacity-75'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `${item.accentColor}1a`,
                      borderColor: `${item.accentColor}66`,
                    }}
                  >
                    <Icon className="w-4 h-4" style={{ color: item.accentColor }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-white leading-snug">
                        {item.name}
                      </span>
                      <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-300 shrink-0">
                        [{item.hotkey}]
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-1.5 font-mono-num text-xs">
                    <Coins className="w-3.5 h-3.5 text-amber-300" />
                    <span className={canAfford ? 'text-amber-200 font-bold' : 'text-rose-300 font-bold'}>
                      {effectiveCost}
                    </span>
                    {effectiveCost < item.cost && (
                      <span className="line-through text-slate-500 text-[11px]">
                        {item.cost}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onPurchase(item.id)}
                    className={`px-3.5 py-1.5 rounded-md font-display font-bold text-xs transition-colors ${
                      canAfford
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {turretMaxed ? 'Limit Dolu' : canAfford ? 'Satın Al' : 'Yetersiz Kredi'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
