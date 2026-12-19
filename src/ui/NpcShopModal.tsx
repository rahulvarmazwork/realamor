import { useMemo } from 'react';
import { Coins, X } from 'lucide-react';
import { getItemDef } from '../data/items';
import type { NpcEntity } from '../entities/npcs';
import type { HotbarSlotView } from '../engine/gameEngine';

interface NpcShopModalProps {
  npc: NpcEntity;
  coins: number;
  inventory: Array<HotbarSlotView | null>;
  onBuy: (itemId: string, price: number) => void;
  onSell: (slotIndex: number) => void;
  onClose: () => void;
}

export function NpcShopModal({
  npc,
  coins,
  inventory,
  onBuy,
  onSell,
  onClose,
}: NpcShopModalProps) {
  const greeting = useMemo(
    () => npc.lines[Math.floor(Math.random() * npc.lines.length)],
    [npc]
  );

  const sellable = useMemo(
    () =>
      inventory
        .map((slot, idx) => ({ slot, idx }))
        .filter((entry) => entry.slot && entry.slot.itemId !== 'coin' && entry.slot.category !== 'tool'),
    [inventory]
  );

  return (
    <div
      className="safe-top safe-bottom safe-x fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-700 bg-[#0d131c]/98 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700/80 px-4 py-3">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              {npc.name} <span className="text-xs font-normal text-slate-400">· {npc.role}</span>
            </h2>
            <p className="text-xs italic text-amber-200/90">“{greeting}”</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-mono-num text-xs font-semibold text-amber-300">
              <Coins className="h-3.5 w-3.5" />
              {coins}g
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shop"
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mobile-scroll grid min-h-0 flex-1 grid-cols-1 gap-4 p-3.5 pb-6 sm:grid-cols-2 sm:p-4">
          {/* Buy column */}
          <div className="flex flex-col gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Buy Wares
            </h3>
            {npc.shop.map((entry) => {
              const def = getItemDef(entry.itemId);
              const afford = coins >= entry.price;
              return (
                <div
                  key={entry.itemId}
                  className="flex items-center justify-between gap-2 rounded-md border border-slate-700/70 bg-slate-900/75 p-2.5"
                >
                  <div className="min-w-0">
                    <div className="font-display text-xs font-semibold text-white">
                      {def?.name ?? entry.itemId}
                    </div>
                    <div className="truncate text-[10px] text-slate-400">
                      {def?.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!afford}
                    onClick={() => onBuy(entry.itemId, entry.price)}
                    className="font-mono-num shrink-0 rounded bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                  >
                    {entry.price}g
                  </button>
                </div>
              );
            })}
          </div>

          {/* Sell column */}
          <div className="flex flex-col gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Sell from Backpack
            </h3>
            <div className="flex flex-col gap-1.5 pr-1 sm:max-h-72 sm:overflow-y-auto">
              {sellable.length === 0 ? (
                <div className="rounded-md border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-500">
                  No extra materials to sell yet.
                </div>
              ) : (
                sellable.map(({ slot, idx }) => {
                  if (!slot) return null;
                  const def = getItemDef(slot.itemId);
                  const total = (def?.sellPrice ?? 2) * slot.count;
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-900/60 p-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={slot.iconUrl}
                          alt={slot.name}
                          className="pixelated h-6 w-6 shrink-0"
                        />
                        <div className="min-w-0 truncate text-xs text-slate-200">
                          {slot.name} <span className="text-slate-500">×{slot.count}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSell(idx)}
                        className="font-mono-num shrink-0 rounded bg-emerald-600/90 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-500"
                      >
                        +{total}g
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
