import { useState } from 'react';
import { ArrowRight, LogOut, Plus, Trash2 } from 'lucide-react';
import {
  CLASS_LIST,
  CLASSES,
  DEFAULT_APPEARANCE,
  EYE_STYLES,
  EYE_SWATCHES,
  HAIR_STYLES,
  HAIR_SWATCHES,
  HELMET_SWATCHES,
  PANTS_SWATCHES,
  SHIRT_SWATCHES,
  SKIN_SWATCHES,
  UNDERSHIRT_SWATCHES,
  VANITY_OUTFITS,
  type CharacterAppearance,
} from '../data/classes';
import type { LocalAccount, SavedCharacter } from '../systems/profileStore';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface CharacterSelectScreenProps {
  account: LocalAccount;
  characters: SavedCharacter[];
  onCreateCharacter: (appearance: CharacterAppearance) => SavedCharacter;
  onDeleteCharacter: (charId: string) => void;
  onSelectCharacter: (char: SavedCharacter) => void;
  onSignOut: () => void;
}

function SwatchBar({
  label,
  swatches,
  value,
  onChange,
}: {
  label: string;
  swatches: string[];
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] text-slate-300">{label}</span>
      <div className="flex flex-wrap justify-end gap-1">
        {swatches.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => onChange(hex)}
            aria-label={`${label} ${hex}`}
            className={`h-5 w-5 rounded border-2 transition-transform ${
              value === hex ? 'scale-110 border-amber-400' : 'border-slate-700 hover:scale-105'
            }`}
            style={{ backgroundColor: hex }}
          />
        ))}
      </div>
    </div>
  );
}

export function CharacterSelectScreen({
  account,
  characters,
  onCreateCharacter,
  onDeleteCharacter,
  onSelectCharacter,
  onSignOut,
}: CharacterSelectScreenProps) {
  const [creating, setCreating] = useState(characters.length === 0);
  const [draft, setDraft] = useState<CharacterAppearance>({ ...DEFAULT_APPEARANCE, name: '' });
  const [nameError, setNameError] = useState('');
  const isHeroNameValid = draft.name.trim().length >= 2;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.name.trim();
    if (cleaned.length < 2) {
      setNameError('Please choose a hero name (at least 2 characters) to continue.');
      return;
    }
    setNameError('');
    const saved = onCreateCharacter({
      ...draft,
      tunicColor: draft.shirtColor,
      name: cleaned,
    });
    setCreating(false);
    onSelectCharacter(saved);
  };

  return (
    <div className="mobile-scroll safe-top safe-bottom safe-x fixed inset-0 bg-[#0b1017] text-slate-100">
      <div className="flex min-h-full w-full flex-col items-center p-3 py-5 sm:p-5">
      <div className="my-auto w-full max-w-4xl shrink-0 overflow-hidden rounded-xl border border-slate-700/80 bg-[#0d131c] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <h1 className="font-display text-base font-bold text-white sm:text-lg">
              Realamor · {creating ? 'Create Hero' : 'Select Character'}
            </h1>
            <p className="truncate text-[11px] text-slate-400">
              Signed in as <span className="text-amber-300">{account.displayName}</span> ({account.email})
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {!creating && (
              <button
                type="button"
                onClick={() => { setDraft({ ...DEFAULT_APPEARANCE, name: '' }); setNameError(''); setCreating(true); }}
                className="flex items-center gap-1 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                <Plus className="h-3.5 w-3.5" />
                New Character
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Body */}
        {!creating ? (
          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {characters.map((ch) => {
              const cls = CLASSES[ch.appearance.classId];
              const maxHp = Math.min(500, 100 + ch.lifeCrystalBonus + ch.lifeFruitBonus + cls.hpBonus);
              const maxMp = Math.min(200, 20 + ch.manaCrystalBonus);
              return (
                <div
                  key={ch.id}
                  className="flex flex-col items-center gap-2.5 rounded-lg border border-slate-700/80 bg-slate-900/75 p-4"
                >
                  <CharacterPreviewCanvas
                    appearance={ch.appearance}
                    width={96}
                    height={96}
                    scale={2.5}
                    className="rounded border border-slate-800 bg-[#0b111a]"
                  />
                  <div className="text-center">
                    <div className="font-display text-sm font-bold text-white">
                      {ch.appearance.name}
                    </div>
                    <div className="text-[11px]" style={{ color: cls.accentColor }}>
                      {cls.name} · {ch.appearance.vanityOutfit}
                    </div>
                    <div className="font-mono-num mt-0.5 text-[10px] text-slate-400">
                      {maxHp} HP · {maxMp} MP · {8 + cls.defenseBonus} DEF
                    </div>
                  </div>
                  <div className="flex w-full gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectCharacter(ch)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-md bg-amber-500 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                    >
                      Play
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCharacter(ch.id)}
                      aria-label={`Delete ${ch.appearance.name}`}
                      className="rounded-md border border-slate-700 px-2 text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <form onSubmit={handleCreate} className="grid gap-5 p-5 lg:grid-cols-[200px_1fr]">
            {/* Live preview & name */}
            <div className="flex flex-col items-center gap-3">
              <CharacterPreviewCanvas
                appearance={draft}
                width={160}
                height={160}
                scale={4.0}
                className="rounded-lg border border-slate-700 bg-[#0b111a]"
              />
              <div className="w-full">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={14}
                  value={draft.name}
                  onChange={(e) => {
                    setDraft({ ...draft, name: e.target.value });
                    if (nameError) setNameError('');
                  }}
                  placeholder="Choose hero name (required)"
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-center text-sm font-medium text-white focus:border-amber-400 focus:outline-none"
                />
                {nameError ? (
                  <p className="mt-1 text-center text-[11px] font-medium text-rose-400">{nameError}</p>
                ) : !isHeroNameValid ? (
                  <p className="mt-1 text-center text-[10px] text-amber-300/90">Enter at least 2 characters</p>
                ) : null}
              </div>
              <div className="font-mono-num w-full rounded-md border border-slate-800 bg-slate-950/70 p-2.5 text-[11px] text-slate-300">
                <div className="flex justify-between"><span>Health</span><span className="text-rose-300">{100 + CLASSES[draft.classId].hpBonus} → 500</span></div>
                <div className="flex justify-between"><span>Mana</span><span className="text-sky-300">20 → 200</span></div>
                <div className="flex justify-between"><span>Defense</span><span>{8 + CLASSES[draft.classId].defenseBonus}</span></div>
                <div className="flex justify-between"><span>Crit Chance</span><span>{8 + CLASSES[draft.classId].critBonus}%</span></div>
              </div>
            </div>

            {/* Full customization grid */}
            <div className="flex flex-col gap-3.5">
              {/* Combat Class */}
              <div>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Combat Class <span className="font-normal normal-case text-slate-500">(swap gear anytime)</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CLASS_LIST.map((cls) => (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => setDraft({ ...draft, classId: cls.id })}
                      className={`rounded-md border p-2 text-left transition-colors ${
                        draft.classId === cls.id
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-slate-700/80 bg-slate-900/70 hover:border-slate-500'
                      }`}
                    >
                      <div className="font-display text-xs font-bold text-white">{cls.name}</div>
                      <div className="text-[10px]" style={{ color: cls.accentColor }}>{cls.role}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Vanity Outfit */}
              <div>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Vanity Outfit <span className="font-normal normal-case text-slate-500">(appearance only)</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {VANITY_OUTFITS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setDraft({ ...draft, vanityOutfit: o.id })}
                      className={`rounded border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                        draft.vanityOutfit === o.id
                          ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                          : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hairstyle & Eye style */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 text-[11px] text-slate-400">Hairstyle</div>
                  <div className="flex flex-wrap gap-1">
                    {HAIR_STYLES.map((hs) => (
                      <button
                        key={hs.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, hairStyle: hs.id })}
                        className={`rounded border px-2 py-1 text-[10px] ${
                          draft.hairStyle === hs.id
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        {hs.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1 text-[11px] text-slate-400">Eye Style</div>
                  <div className="flex flex-wrap gap-1">
                    {EYE_STYLES.map((es) => (
                      <button
                        key={es.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, eyeStyle: es.id })}
                        className={`rounded border px-2 py-1 text-[10px] ${
                          draft.eyeStyle === es.id
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        {es.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Color Swatches */}
              <div className="grid gap-2 rounded-md border border-slate-800 bg-slate-950/60 p-3 sm:grid-cols-2">
                <SwatchBar label="Hair" swatches={HAIR_SWATCHES} value={draft.hairColor} onChange={(hairColor) => setDraft({ ...draft, hairColor })} />
                <SwatchBar label="Skin" swatches={SKIN_SWATCHES} value={draft.skinColor} onChange={(skinColor) => setDraft({ ...draft, skinColor })} />
                <SwatchBar label="Eyes" swatches={EYE_SWATCHES} value={draft.eyeColor} onChange={(eyeColor) => setDraft({ ...draft, eyeColor })} />
                <SwatchBar label="Shirt" swatches={SHIRT_SWATCHES} value={draft.shirtColor} onChange={(shirtColor) => setDraft({ ...draft, shirtColor, tunicColor: shirtColor })} />
                <SwatchBar label="Undershirt" swatches={UNDERSHIRT_SWATCHES} value={draft.undershirtColor} onChange={(undershirtColor) => setDraft({ ...draft, undershirtColor })} />
                <SwatchBar label="Pants" swatches={PANTS_SWATCHES} value={draft.pantsColor} onChange={(pantsColor) => setDraft({ ...draft, pantsColor })} />
                <SwatchBar label="Trim/Helm" swatches={HELMET_SWATCHES} value={draft.helmetColor} onChange={(helmetColor) => setDraft({ ...draft, helmetColor })} />
              </div>

              <div className="flex justify-end gap-2">
                {characters.length > 0 && (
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
                  disabled={!isHeroNameValid}
                  className="flex items-center gap-1.5 rounded-md bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Create & Choose World
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
      </div>
    </div>
  );
}
