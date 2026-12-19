import type { BossId } from '../data/bosses';

export interface ActiveBossView {
  id: BossId;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  accentColor: string;
}

interface BossBarProps {
  boss: ActiveBossView;
}

export function BossBar({ boss }: BossBarProps) {
  const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));

  return (
    <div className="pointer-events-none fixed top-3 left-1/2 z-30 w-[min(460px,86vw)] -translate-x-1/2">
      <div className="clay-hud-dock px-4 py-2.5">
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2 truncate">
            <span className="font-display text-sm font-bold tracking-wide text-amber-100">
              {boss.name}
            </span>
            <span className="hidden text-xs font-semibold text-slate-300 sm:inline">
              Phase {boss.phase}
            </span>
          </div>
          <span className="font-mono-num text-xs font-bold text-white">
            {boss.hp} / {boss.maxHp}
          </span>
        </div>
        <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#0d1422] bg-[#162033] shadow-inner">
          <div
            className="h-full rounded-full transition-[width] duration-150"
            style={{
              width: `${pct}%`,
              backgroundColor: boss.accentColor,
              boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
