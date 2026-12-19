import type { DebugSnapshot } from '../engine/gameEngine';

interface DebugOverlayProps {
  debug: DebugSnapshot;
}

export function DebugOverlay({ debug }: DebugOverlayProps) {
  return (
    <div className="font-mono-num pointer-events-none fixed top-20 left-3 z-30 rounded-md border border-slate-700/80 bg-[#0a0f17]/88 px-3 py-2 text-[11px] leading-relaxed text-slate-200 shadow-lg backdrop-blur-sm">
      <div className="flex items-center justify-between gap-4 border-b border-slate-700/60 pb-1 text-[10px] font-semibold text-amber-300">
        <span>Debug Inspector (F3)</span>
        <span>Seed #{debug.seed}</span>
      </div>
      <div className="mt-1 grid grid-cols-2 gap-x-5 gap-y-0.5">
        <span className="text-slate-400">FPS / Frame</span>
        <span className="text-right text-slate-100">
          {debug.fps} / {debug.frameMs.toFixed(1)}ms
        </span>

        <span className="text-slate-400">Chunks (vis/tot)</span>
        <span className="text-right text-slate-100">
          {debug.visibleChunks} / {debug.totalChunks} ({debug.rebuiltChunks} rebuilt)
        </span>

        <span className="text-slate-400">Entities</span>
        <span className="text-right text-slate-100">
          {debug.entities} ({debug.enemiesCount} mob / {debug.faunaCount} fauna)
        </span>

        <span className="text-slate-400">Time / Biome</span>
        <span className="text-right text-slate-100">
          {debug.isNight ? 'Night' : 'Day'} · {debug.biome}
        </span>

        <span className="text-slate-400">Cursor tile</span>
        <span className="text-right text-slate-100">
          {debug.cursorTileX >= 0
            ? `${debug.cursorTileName} (#${debug.cursorTileId})`
            : 'Out of frame'}
        </span>

        <span className="text-slate-400">Hardness / Light</span>
        <span className="text-right text-slate-100">
          {debug.cursorHardness} / {debug.cursorLight}/15
        </span>

        <span className="text-slate-400">World gen</span>
        <span className="text-right text-slate-100">{debug.genMs}ms</span>
      </div>
    </div>
  );
}
