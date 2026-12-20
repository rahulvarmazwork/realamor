import { useState } from 'react';
import { X } from 'lucide-react';
import {
  CLASS_LIST,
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
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface CharacterModalProps {
  appearance: CharacterAppearance;
  onSave: (next: CharacterAppearance) => void;
  onClose: () => void;
}

function SwatchRow({
  label,
  swatches,
  value,
  onChange,
}: {
  label: string;
  swatches: string[];
  value: string;
  onChange: (c: string) => void;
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

export function CharacterModal({ appearance, onSave, onClose }: CharacterModalProps) {
  const [draft, setDraft] = useState<CharacterAppearance>({ ...appearance });
  const isNameValid = draft.name.trim().length >= 2;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isNameValid) return;
    onSave({ ...draft, tunicColor: draft.shirtColor, name: draft.name.trim() });
    onClose();
  };

  return (
    <div
      className="safe-top safe-bottom safe-x fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-700 bg-[#0d131c]/98 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700/80 px-4 py-3">
          <h2 className="font-display text-base font-bold text-white">Stylist & Character Class</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close character menu"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mobile-scroll grid min-h-0 flex-1 gap-4 p-3.5 pb-6 sm:grid-cols-[160px_1fr] sm:p-4">
          <div className="flex flex-col items-center gap-3">
            <CharacterPreviewCanvas
              appearance={draft}
              width={136}
              height={136}
              scale={3.4}
              className="rounded-md border border-slate-700/80 bg-[#0b111a]"
            />
            <input
              type="text"
              maxLength={14}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="Explorer name"
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-center text-xs text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {CLASS_LIST.map((cls) => (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, classId: cls.id })}
                  className={`rounded-md border p-2 text-left transition-colors ${
                    draft.classId === cls.id
                      ? 'border-amber-400 bg-amber-500/12'
                      : 'border-slate-700/80 bg-slate-900/70 hover:border-slate-500'
                  }`}
                >
                  <div className="font-display text-xs font-semibold text-white">{cls.name}</div>
                  <div className="text-[10px]" style={{ color: cls.accentColor }}>{cls.role}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {VANITY_OUTFITS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, vanityOutfit: o.id })}
                  className={`rounded border px-2 py-1 text-left text-[10px] ${
                    draft.vanityOutfit === o.id
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>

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
                  Eyes: {es.label}
                </button>
              ))}
            </div>

            <div className="grid gap-1.5 rounded-md border border-slate-800 bg-slate-950/60 p-3 sm:grid-cols-2">
              <SwatchRow label="Hair" swatches={HAIR_SWATCHES} value={draft.hairColor} onChange={(hairColor) => setDraft({ ...draft, hairColor })} />
              <SwatchRow label="Skin" swatches={SKIN_SWATCHES} value={draft.skinColor} onChange={(skinColor) => setDraft({ ...draft, skinColor })} />
              <SwatchRow label="Eyes" swatches={EYE_SWATCHES} value={draft.eyeColor} onChange={(eyeColor) => setDraft({ ...draft, eyeColor })} />
              <SwatchRow label="Shirt" swatches={SHIRT_SWATCHES} value={draft.shirtColor} onChange={(shirtColor) => setDraft({ ...draft, shirtColor, tunicColor: shirtColor })} />
              <SwatchRow label="Under" swatches={UNDERSHIRT_SWATCHES} value={draft.undershirtColor} onChange={(undershirtColor) => setDraft({ ...draft, undershirtColor })} />
              <SwatchRow label="Pants" swatches={PANTS_SWATCHES} value={draft.pantsColor} onChange={(pantsColor) => setDraft({ ...draft, pantsColor })} />
              <SwatchRow label="Helm" swatches={HELMET_SWATCHES} value={draft.helmetColor} onChange={(helmetColor) => setDraft({ ...draft, helmetColor })} />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!isNameValid}
                className="rounded-md bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Apply Look
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
