import type { HotbarSlotView } from '../engine/gameEngine';

interface HotbarProps {
  slots: Array<HotbarSlotView | null>;
  selectedSlot: number;
  selectedName: string;
  onSelect: (index: number) => void;
  hp?: number;
  maxHp?: number;
  mana?: number;
  maxMana?: number;
  defense?: number;
  coins?: number;
  showHealth?: boolean;
  showMana?: boolean;
  healthOpacity?: number;
  manaOpacity?: number;
}

function ClayHeart({ fill, idx }: { fill: 'full' | 'half' | 'empty'; idx: number }) {
  const clipId = `clay-heart-${idx}-${fill}`;
  return (
    <svg viewBox="0 0 16 15" aria-hidden="true" className="landscape-vital-svg h-[11px] w-[12px] shrink-0 drop-shadow-[0_1px_0_rgba(0,0,0,0.45)] sm:h-[15px] sm:w-[16px]">
      <path
        d="M8 14L6.8 12.9C2.7 9.2 0.5 7.2 0.5 4.4C0.5 2.2 2.2 0.5 4.4 0.5C5.7 0.5 7 1.1 8 2.2C9 1.1 10.3 0.5 11.6 0.5C13.8 0.5 15.5 2.2 15.5 4.4C15.5 7.2 13.3 9.2 9.2 12.9L8 14Z"
        fill="#2b141a"
        stroke="#160a0d"
        strokeWidth="1"
      />
      {fill !== 'empty' && (
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width={fill === 'half' ? '8' : '16'} height="15" />
          </clipPath>
        </defs>
      )}
      {fill !== 'empty' && (
        <g clipPath={`url(#${clipId})`}>
          <path
            d="M8 12.7L7.1 11.9C3.5 8.6 1.7 6.9 1.7 4.4C1.7 2.8 2.9 1.7 4.4 1.7C5.6 1.7 6.8 2.3 8 3.6C9.2 2.3 10.4 1.7 11.6 1.7C13.1 1.7 14.3 2.8 14.3 4.4C14.3 6.9 12.5 8.6 8.9 11.9L8 12.7Z"
            fill="#f43f5e"
          />
          <rect x="3.2" y="2.8" width="2.2" height="2" rx="0.8" fill="#fecdd3" />
        </g>
      )}
    </svg>
  );
}

function ClayManaDrop({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 13 15" aria-hidden="true" className="landscape-vital-svg h-[11px] w-[10px] shrink-0 drop-shadow-[0_1px_0_rgba(0,0,0,0.45)] sm:h-[15px] sm:w-[13px]">
      <path
        d="M6.5 1C6.5 1 1 7.2 1 10.3C1 12.9 3.5 14.5 6.5 14.5C9.5 14.5 12 12.9 12 10.3C12 7.2 6.5 1 6.5 1Z"
        fill={filled ? '#38bdf8' : '#172536'}
        stroke="#0c1522"
        strokeWidth="1.2"
      />
      {filled && <ellipse cx="4.5" cy="9.2" rx="1.2" ry="2" fill="#e0f2fe" opacity="0.85" />}
    </svg>
  );
}

export function Hotbar({
  slots,
  selectedSlot,
  selectedName,
  onSelect,
  hp,
  maxHp,
  mana,
  maxMana,
  defense,
  coins,
  showHealth = true,
  showMana = true,
  healthOpacity = 100,
  manaOpacity = 100,
}: HotbarProps) {
  const hasVitals = typeof hp === 'number' && typeof maxHp === 'number' && maxHp > 0;
  const totalHearts = 10;
  const heartUnits = hasVitals ? (hp / maxHp) * totalHearts : 0;

  const hasMana = typeof mana === 'number' && typeof maxMana === 'number' && maxMana > 0;
  const totalDrops = 8;
  const filledDrops = hasMana ? Math.ceil((mana / maxMana) * totalDrops) : 0;

  const xpLikePct = hasVitals ? Math.max(0, Math.min(100, (hp / maxHp) * 100)) : 100;

  return (
    <div
      className="landscape-hotbar-wrap pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-1 px-1.5 sm:gap-1.5 sm:px-2"
      style={{
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(0.375rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.375rem, env(safe-area-inset-right, 0px))',
      }}
    >
      {/* Floating item name */}
      <div className="max-w-[92vw] truncate font-display text-[11px] font-bold tracking-wide text-amber-100 drop-shadow-[0_2px_2px_rgba(0,0,0,0.92)] sm:text-xs">
        {selectedName}
      </div>

      {/* Classic sandbox Hearts + Mana + emerald strip directly above hotbar */}
      {(hasVitals || hasMana) && (
        <div className="landscape-hotbar-vitals flex w-full max-w-[548px] flex-col gap-0.5 px-0.5 sm:gap-1 sm:px-1">
          <div className="flex items-center justify-between gap-2 overflow-hidden">
            {/* Left: Clay Heart Row */}
            {showHealth && hasVitals ? (
              <div
                className="flex min-w-0 items-center gap-[1px] sm:gap-0.5"
                style={{ opacity: healthOpacity / 100 }}
                aria-label={`Health ${hp} of ${maxHp}`}
              >
                {Array.from({ length: totalHearts }).map((_, i) => {
                  const diff = heartUnits - i;
                  const fill: 'full' | 'half' | 'empty' =
                    diff >= 0.75 ? 'full' : diff >= 0.25 ? 'half' : 'empty';
                  return <ClayHeart key={i} idx={i} fill={fill} />;
                })}
                <span className="font-mono-num ml-1 shrink-0 text-[10px] font-bold text-rose-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] sm:text-[11px]">
                  {hp}
                </span>
              </div>
            ) : (
              <div />
            )}

            {/* Right: Mana Droplets */}
            {showMana && hasMana && (
              <div
                className="flex min-w-0 items-center gap-[1px] sm:gap-0.5"
                style={{ opacity: manaOpacity / 100 }}
                aria-label={`Mana ${mana} of ${maxMana}`}
              >
                <span className="font-mono-num mr-1 shrink-0 text-[10px] font-bold text-sky-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] sm:text-[11px]">
                  {mana}
                </span>
                {Array.from({ length: totalDrops }).map((_, i) => (
                  <ClayManaDrop key={i} filled={i < filledDrops} />
                ))}
              </div>
            )}
          </div>

          {/* Slim green vitality/level rail */}
          <div className="relative h-2 w-full overflow-hidden rounded-full border border-[#122616] bg-[#162218]/90 shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4ade80] to-[#22c55e] transition-[width] duration-150"
              style={{ width: `${xpLikePct}%` }}
            />
            {(defense !== undefined || coins !== undefined) && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono-num text-[8px] font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)] sm:text-[9px]">
                {defense ?? 0} DEF · {coins ?? 0}g
              </div>
            )}
          </div>
        </div>
      )}

      {/* Responsive raised claymorphic hotbar — all 10 slots fit visibly even on 320px portrait phones */}
      <div className="landscape-hotbar-bar pointer-events-auto clay-hud-dock grid w-full max-w-[548px] grid-cols-10 gap-0.5 rounded-2xl p-1 sm:gap-1.5 sm:p-1.5">
        {slots.map((slot, idx) => {
          const isSelected = idx === selectedSlot;
          const keyLabel = idx === 9 ? '0' : String(idx + 1);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelect(idx)}
              aria-label={`Hotbar slot ${keyLabel}${slot ? `: ${slot.name}` : ' (empty)'}`}
              className={`clay-btn relative flex aspect-square w-full min-w-0 items-center justify-center rounded-lg sm:rounded-xl ${
                isSelected ? 'clay-slot-active -translate-y-0.5' : 'clay-slot hover:brightness-110'
              }`}
            >
              <span
                className={`font-mono-num pointer-events-none absolute top-0.5 left-1 hidden text-[9px] font-bold leading-none sm:inline ${
                  isSelected ? 'text-amber-950' : 'text-slate-400'
                }`}
              >
                {keyLabel}
              </span>

              {slot && (
                <>
                  <img
                    src={slot.iconUrl}
                    alt={slot.name}
                    draggable={false}
                    className="landscape-hotbar-icon pixelated pointer-events-none h-[68%] w-[68%] max-h-8 max-w-8"
                  />
                  {slot.count > 1 && (
                    <span
                      className={`font-mono-num pointer-events-none absolute right-0.5 bottom-0 text-[8px] font-bold leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)] sm:right-1 sm:bottom-0.5 sm:text-[10px] ${
                        isSelected ? 'text-amber-950' : 'text-white'
                      }`}
                    >
                      {slot.count}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
