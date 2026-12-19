import { useState } from 'react';
import { ArrowLeft, ArrowRight, Globe, Plus, Trash2 } from 'lucide-react';
import { BIOME_GUIDE } from '../data/biomes';
import type { SavedCharacter, SavedWorldMeta } from '../systems/profileStore';
import { WORLD_SIZE_CONFIG, type WorldEvilId, type WorldSizeId } from '../world/chunks';

interface WorldSelectScreenProps {
  character: SavedCharacter;
  worlds: SavedWorldMeta[];
  onCreateWorld: (name: string, sizeId: WorldSizeId, evilId: WorldEvilId, seed?: number) => SavedWorldMeta;
  onDeleteWorld: (worldId: string) => void;
  onSelectWorld: (world: SavedWorldMeta) => void;
  onBack: () => void;
}

const LAYERS = [
  { name: 'Space', color: '#38bdf8', desc: 'Floating islands & sky' },
  { name: 'Surface', color: '#4ade80', desc: 'Forest, dunes, snow, ocean' },
  { name: 'Underground', color: '#a16207', desc: 'Tunnels, ores & mushroom' },
  { name: 'Caverns', color: '#64748b', desc: 'Deep slate & crystals' },
  { name: 'Underworld', color: '#f97316', desc: 'Ash, lava & hellstone' },
];

export function WorldSelectScreen({
  character,
  worlds,
  onCreateWorld,
  onDeleteWorld,
  onSelectWorld,
  onBack,
}: WorldSelectScreenProps) {
  const [creating, setCreating] = useState(worlds.length === 0);
  const [name, setName] = useState('Aurora Realm');
  const [seedInput, setSeedInput] = useState('');
  const [sizeId, setSizeId] = useState<WorldSizeId>('medium');
  const [evilId, setEvilId] = useState<WorldEvilId>('corruption');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = seedInput.trim() === '' ? undefined : Number(seedInput.trim());
    const world = onCreateWorld(name, sizeId, evilId, Number.isFinite(parsed) ? parsed : undefined);
    setCreating(false);
    onSelectWorld(world);
  };

  return (
    <div className="mobile-scroll safe-top safe-bottom safe-x fixed inset-0 bg-[#0b1017] text-slate-100">
      <div className="flex min-h-full w-full flex-col items-center p-3 py-5 sm:p-5">
      <div className="my-auto w-full max-w-4xl shrink-0 overflow-hidden rounded-xl border border-slate-700/80 bg-[#0d131c] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <h1 className="font-display text-base font-bold text-white sm:text-lg">
              Realamor · {creating ? 'Create World Map' : 'Choose World'}
            </h1>
            <p className="truncate text-[11px] text-slate-400">
              Playing as <span className="text-amber-300">{character.appearance.name}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {!creating && (
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="flex items-center gap-1 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                <Plus className="h-3.5 w-3.5" />
                New World
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Characters
            </button>
          </div>
        </div>

        <div className="grid gap-5 p-5 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Left: List or Create Form */}
          {!creating ? (
            <div className="flex flex-col gap-2.5">
              {worlds.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-700/80 bg-slate-900/75 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Globe
                      className="h-5 w-5 shrink-0"
                      style={{ color: w.evilId === 'crimson' ? '#f43f5e' : '#a78bfa' }}
                    />
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-bold text-white">
                        {w.name}
                      </div>
                      <div className="font-mono-num text-[11px] text-slate-400">
                        {WORLD_SIZE_CONFIG[w.sizeId].label} ·{' '}
                        <span className={w.evilId === 'crimson' ? 'text-rose-300' : 'text-violet-300'}>
                          {w.evilId === 'crimson' ? 'Crimson' : 'Corruption'}
                        </span>{' '}
                        · Seed #{w.seed}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectWorld(w)}
                      className="flex items-center gap-1 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                    >
                      Enter
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteWorld(w.id)}
                      aria-label={`Delete ${w.name}`}
                      className="rounded-md border border-slate-700 p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">World Name</label>
                  <input
                    type="text"
                    maxLength={24}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aurora Realm"
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Seed (optional)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={seedInput}
                    onChange={(e) => setSeedInput(e.target.value.replace(/[^\d]/g, '').slice(0, 10))}
                    placeholder="Random"
                    className="font-mono-num w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs text-slate-300">World Size</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['small', 'medium', 'large'] as WorldSizeId[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSizeId(s)}
                      className={`rounded-md border p-2.5 text-left transition-colors ${
                        sizeId === s
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-slate-700 bg-slate-900/70 hover:border-slate-500'
                      }`}
                    >
                      <div className="font-display text-xs font-bold text-white">
                        {WORLD_SIZE_CONFIG[s].label}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {WORLD_SIZE_CONFIG[s].width}×{WORLD_SIZE_CONFIG[s].height}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs text-slate-300">World Evil Biome</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEvilId('corruption')}
                    className={`rounded-md border p-2.5 text-left transition-colors ${
                      evilId === 'corruption'
                        ? 'border-violet-400 bg-violet-500/15'
                        : 'border-slate-700 bg-slate-900/70 hover:border-slate-500'
                    }`}
                  >
                    <div className="font-display text-xs font-bold text-violet-300">Corruption</div>
                    <div className="text-[10px] text-slate-400">Purple terrain & Ebonstone</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEvilId('crimson')}
                    className={`rounded-md border p-2.5 text-left transition-colors ${
                      evilId === 'crimson'
                        ? 'border-rose-400 bg-rose-500/15'
                        : 'border-slate-700 bg-slate-900/70 hover:border-slate-500'
                    }`}
                  >
                    <div className="font-display text-xs font-bold text-rose-300">Crimson</div>
                    <div className="text-[10px] text-slate-400">Blood-red terrain & Crimstone</div>
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                {worlds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCreating(false)}
                    className="rounded-md px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-800"
                  >
                    Back
                  </button>
                )}
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-md bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Generate & Enter World
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          )}

          {/* Right: World Layers & Biomes visual map guide */}
          <div className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3.5">
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                5 World Layers
              </div>
              <div className="flex flex-col gap-1">
                {LAYERS.map((l) => (
                  <div key={l.name} className="flex items-center gap-2 text-[11px]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: l.color }} />
                    <span className="font-medium text-slate-100">{l.name}</span>
                    <span className="truncate text-[10px] text-slate-500">{l.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-800 pt-2.5">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                10 Major Biomes
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                {BIOME_GUIDE.map((b) => (
                  <div key={b.id} className="flex items-center gap-1.5 text-slate-300">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: b.color }} />
                    <span className="truncate">{b.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
