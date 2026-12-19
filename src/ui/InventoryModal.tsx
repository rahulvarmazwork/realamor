import { useMemo, useState } from 'react';
import { Hammer, Shield, Sparkles, X } from 'lucide-react';
import { getItemDef, type EquipSlot } from '../data/items';
import { RECIPES, type CraftingStation } from '../data/recipes';
import type { HotbarSlotView } from '../engine/gameEngine';

interface InventoryModalProps {
  inventory: Array<HotbarSlotView | null>;
  equipment: Record<EquipSlot, HotbarSlotView | null>;
  nearbyStations: CraftingStation[];
  defense: number;
  canGlide: boolean;
  coins: number;
  onSwap: (a: number, b: number) => void;
  onSplit: (index: number) => void;
  onEquip: (index: number) => void;
  onUnequip: (slot: EquipSlot) => void;
  onCraft: (recipeId: string) => void;
  onClose: () => void;
}

const EQUIP_LABELS: Record<EquipSlot, string> = {
  head: 'Head',
  chest: 'Chest',
  legs: 'Legs',
  accessory: 'Accessory',
};

export function InventoryModal({
  inventory,
  equipment,
  nearbyStations,
  defense,
  canGlide,
  coins,
  onSwap,
  onSplit,
  onEquip,
  onUnequip,
  onCraft,
  onClose,
}: InventoryModalProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of inventory) {
      if (!s) continue;
      map.set(s.itemId, (map.get(s.itemId) ?? 0) + s.count);
    }
    return map;
  }, [inventory]);

  const stationSet = useMemo(() => new Set(nearbyStations), [nearbyStations]);

  const handleSlotClick = (idx: number, e: React.MouseEvent) => {
    if (e.shiftKey) {
      onSplit(idx);
      setSelectedIdx(null);
      return;
    }
    if (selectedIdx === null) {
      setSelectedIdx(idx);
    } else if (selectedIdx === idx) {
      const slot = inventory[idx];
      if (slot?.equipSlot) onEquip(idx);
      setSelectedIdx(null);
    } else {
      onSwap(selectedIdx, idx);
      setSelectedIdx(null);
    }
  };

  const selectedSlot = selectedIdx !== null ? inventory[selectedIdx] : null;
  const selectedDef = selectedSlot ? getItemDef(selectedSlot.itemId) : undefined;

  return (
    <div
      className="safe-top safe-bottom safe-x fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-2.5 backdrop-blur-xs sm:p-3"
      onClick={onClose}
    >
      {/* Classic light stone-clay Inventory & Crafting window inspired by reference image 3 */}
      <div
        className="clay-panel-stone flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-stone-500/35 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-bold text-stone-800">Inventory & Crafting</h2>
            <span className="font-mono-num text-xs font-bold text-amber-800">{coins}g</span>
            <span className="text-stone-400">·</span>
            <span className="flex items-center gap-1 font-mono-num text-xs font-bold text-stone-700">
              <Shield className="h-3.5 w-3.5 text-sky-700" />
              {defense} DEF
            </span>
            {canGlide && (
              <>
                <span className="text-stone-400">·</span>
                <span className="flex items-center gap-1 text-xs font-bold text-violet-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Glide Active
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inventory"
            className="clay-btn clay-btn-stone flex h-9 w-9 items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="realamor-scroll mobile-scroll grid min-h-0 flex-1 grid-cols-1 gap-3 p-2.5 sm:gap-4 sm:p-5 lg:grid-cols-[1.25fr_0.95fr]">
          {/* Left: Equipment + 40-slot sunken clay bag */}
          <div className="flex flex-col gap-4">
            {/* Equipment row */}
            <div className="grid grid-cols-4 gap-2.5">
              {(['head', 'chest', 'legs', 'accessory'] as EquipSlot[]).map((slotKey) => {
                const eq = equipment[slotKey];
                return (
                  <button
                    key={slotKey}
                    type="button"
                    onClick={() => eq && onUnequip(slotKey)}
                    title={eq ? `${eq.name} (click to unequip)` : `Empty ${EQUIP_LABELS[slotKey]} slot`}
                    className="clay-btn clay-slot-stone flex flex-col items-center justify-center gap-1 p-2.5 text-center hover:brightness-105"
                  >
                    <span className="font-display text-[11px] font-bold text-stone-600">
                      {EQUIP_LABELS[slotKey]}
                    </span>
                    {eq ? (
                      <>
                        <img
                          src={eq.iconUrl}
                          alt={eq.name}
                          className="pixelated h-8 w-8"
                          draggable={false}
                        />
                        <span className="w-full truncate text-[10px] font-bold text-stone-800">{eq.name}</span>
                      </>
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-dashed border-stone-500/50 text-xs font-bold text-stone-500">
                        —
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 40-slot Grid */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-bold text-stone-600">
                <span>Drag or click two slots to swap · Shift-click splits</span>
                <span>Row 1 = Hotbar</span>
              </div>
              <div className="clay-inset-stone grid grid-cols-10 gap-1 p-1.5 sm:gap-1.5 sm:p-2.5">
                {inventory.map((slot, idx) => {
                  const isSelected = selectedIdx === idx;
                  const isHotbar = idx < 10;
                  return (
                    <button
                      key={idx}
                      type="button"
                      draggable={Boolean(slot)}
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIdx !== null && dragIdx !== idx) {
                          onSwap(dragIdx, idx);
                        }
                        setDragIdx(null);
                      }}
                      onClick={(e) => handleSlotClick(idx, e)}
                      onDoubleClick={() => {
                        if (slot?.equipSlot) onEquip(idx);
                      }}
                      title={slot ? `${slot.name} (${slot.count})` : `Slot ${idx + 1}`}
                      className={`clay-btn relative flex aspect-square items-center justify-center ${
                        isSelected
                          ? 'clay-slot-stone-active scale-105'
                          : isHotbar
                            ? 'clay-slot-stone border-stone-600/80 hover:brightness-105'
                            : 'clay-slot-stone hover:brightness-105'
                      }`}
                    >
                      {slot && (
                        <>
                          <img
                            src={slot.iconUrl}
                            alt={slot.name}
                            className="pixelated h-[72%] w-[72%] max-h-7 max-w-7"
                            draggable={false}
                          />
                          {slot.count > 1 && (
                            <span className="font-mono-num absolute right-1 bottom-0.5 text-[9px] font-bold text-stone-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
                              {slot.count}
                            </span>
                          )}
                        </>
                      )}
                      {isHotbar && (
                        <span className="font-mono-num absolute top-0.5 left-1 text-[8px] font-bold text-stone-600">
                          {idx === 9 ? '0' : idx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected item detail card */}
            {selectedSlot && selectedDef && (
              <div className="clay-inset-stone flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src={selectedSlot.iconUrl}
                    alt={selectedSlot.name}
                    className="pixelated h-9 w-9 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-stone-900">{selectedDef.name}</div>
                    <div className="truncate text-[11px] font-semibold text-stone-700">
                      {selectedDef.description}
                    </div>
                  </div>
                </div>
                {selectedDef.equipSlot && selectedIdx !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      onEquip(selectedIdx);
                      setSelectedIdx(null);
                    }}
                    className="clay-btn clay-btn-grass shrink-0 px-3.5 py-1.5 text-xs font-bold"
                  >
                    Equip
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right: Raised Crafting Workbench Panel */}
          <div className="clay-inset-stone flex flex-col p-3 lg:min-h-0">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5 font-display text-base font-bold text-stone-800">
                <Hammer className="h-4 w-4 text-amber-800" />
                Crafting
              </div>
              <span className="text-xs font-bold text-stone-600">
                {stationSet.has('workbench') ? 'Workbench nearby' : 'Hand crafting'}
              </span>
            </div>
            <div className="realamor-scroll flex flex-col gap-2 pr-1 lg:mobile-scroll lg:flex-1 lg:overflow-y-auto">
              {RECIPES.map((recipe) => {
                const outDef = getItemDef(recipe.outputItemId);
                const hasStation = stationSet.has(recipe.station);
                const hasMats = recipe.ingredients.every(
                  (ing) => (counts.get(ing.itemId) ?? 0) >= ing.count
                );
                const craftable = hasStation && hasMats;
                return (
                  <div
                    key={recipe.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border-2 p-2.5 transition-colors ${
                      craftable
                        ? 'border-emerald-700/40 bg-[#f6f3eb] shadow-sm'
                        : 'border-stone-500/30 bg-[#dad3c6]/70 opacity-65'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-xs font-bold text-stone-900">
                          {outDef?.name ?? recipe.outputItemId}
                        </span>
                        {recipe.outputCount > 1 && (
                          <span className="font-mono-num text-[11px] font-bold text-amber-800">
                            ×{recipe.outputCount}
                          </span>
                        )}
                        {!hasStation && (
                          <span className="text-[10px] font-bold text-rose-700">Needs {recipe.station}</span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-x-2 text-[10px] font-bold">
                        {recipe.ingredients.map((ing) => {
                          const have = counts.get(ing.itemId) ?? 0;
                          const name = getItemDef(ing.itemId)?.name ?? ing.itemId;
                          return (
                            <span
                              key={ing.itemId}
                              className={have >= ing.count ? 'text-emerald-800' : 'text-rose-800'}
                            >
                              {name} {have}/{ing.count}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!craftable}
                      onClick={() => onCraft(recipe.id)}
                      className={`clay-btn shrink-0 px-3 py-1.5 text-xs font-bold ${
                        craftable
                          ? 'clay-btn-grass'
                          : 'cursor-not-allowed rounded-xl border-2 border-stone-500/40 bg-stone-400/50 text-stone-600'
                      }`}
                    >
                      Craft
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
