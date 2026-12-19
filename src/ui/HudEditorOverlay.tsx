import { useRef, useState } from 'react';
import { Eye, EyeOff, RotateCcw, Save, X } from 'lucide-react';
import {
  ACTION_BUTTON_ORDER,
  createLayoutPreset,
  type ActionButtonConfig,
  type ActionButtonId,
  type LayoutPresetId,
  type VeyloriaSettings,
} from '../data/settings';
import { iconSizeClass, renderActionIcon, shapeRadiusClass } from './TouchControls';

interface HudEditorOverlayProps {
  settings: VeyloriaSettings;
  onChange: (next: VeyloriaSettings) => void;
  onClose: () => void;
}

const PRESETS: Array<{ id: LayoutPresetId; label: string }> = [
  { id: 'default', label: 'Default' },
  { id: 'leftHanded', label: 'Left-Handed' },
  { id: 'rightHanded', label: 'Right-Handed' },
  { id: 'custom1', label: 'Custom 1' },
  { id: 'custom2', label: 'Custom 2' },
  { id: 'custom3', label: 'Custom 3' },
];

export function HudEditorOverlay({ settings, onChange, onClose }: HudEditorOverlayProps) {
  const [selectedId, setSelectedId] = useState<'joystick' | ActionButtonId>('attack');
  const dragRef = useRef<'joystick' | ActionButtonId | null>(null);
  const presetId = settings.controls.activePreset;
  const layout = settings.controls.presets[presetId];

  const updateLayout = (patch: Partial<typeof layout>) => {
    onChange({
      ...settings,
      controls: {
        ...settings.controls,
        presets: {
          ...settings.controls.presets,
          [presetId]: { ...layout, ...patch },
        },
      },
    });
  };

  const updateButton = (id: ActionButtonId, patch: Partial<ActionButtonConfig>) => {
    updateLayout({
      buttons: {
        ...layout.buttons,
        [id]: { ...layout.buttons[id], ...patch },
      },
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const id = dragRef.current;
    if (!id) return;
    const xPct = Math.max(6, Math.min(94, (e.clientX / window.innerWidth) * 100));
    const yPct = Math.max(12, Math.min(92, (e.clientY / window.innerHeight) * 100));
    if (id === 'joystick') {
      updateLayout({ joystickXPct: Math.round(xPct), joystickYPct: Math.round(yPct), joystickPosition: 'custom' });
    } else {
      updateButton(id, { xPct: Math.round(xPct), yPct: Math.round(yPct) });
    }
  };

  const selectedBtn = selectedId === 'joystick' ? null : layout.buttons[selectedId];

  return (
    <div
      className="fixed inset-0 z-[70] select-none bg-[#101827]/72 backdrop-blur-[2px]"
      onPointerMove={handlePointerMove}
      onPointerUp={() => { dragRef.current = null; }}
    >
      {/* Top toolbar */}
      <div className="fixed inset-x-3 top-3 z-20 mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 rounded-xl border border-[#66D9E8]/50 bg-[#18263A]/95 px-3 py-2 text-xs text-[#F4F6FA] shadow-2xl">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-display mr-2 text-sm font-bold text-[#66D9E8]">
            HUD Layout Editor
          </span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() =>
                onChange({
                  ...settings,
                  controls: { ...settings.controls, activePreset: p.id },
                })
              }
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                presetId === p.id
                  ? 'bg-[#66D9E8] text-[#101827]'
                  : 'bg-[#21334A] text-[#AAB8CA] hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => updateLayout(createLayoutPreset(presetId))}
            className="flex items-center gap-1 rounded-md border border-[#AAB8CA]/30 px-2.5 py-1 text-[11px] text-[#F4F6FA] hover:bg-[#21334A]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Preset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 rounded-md bg-[#57C995] px-3 py-1 text-[11px] font-semibold text-[#101827] hover:brightness-110"
          >
            <Save className="h-3.5 w-3.5" /> Save & Exit
          </button>
        </div>
      </div>

      {/* Draggable Joystick */}
      <div
        onPointerDown={(e) => {
          e.stopPropagation();
          setSelectedId('joystick');
          dragRef.current = 'joystick';
        }}
        style={{
          left: `${layout.joystickXPct}%`,
          top: `${layout.joystickYPct}%`,
          width: Math.round(92 * (layout.joystickSize / 100)),
          height: Math.round(92 * (layout.joystickSize / 100)),
          opacity: layout.joystickOpacity / 100,
        }}
        className={`fixed flex -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border-2 bg-[#18263A]/80 text-[10px] font-semibold text-[#66D9E8] active:cursor-grabbing ${
          selectedId === 'joystick' ? 'border-[#F4C76B] ring-2 ring-[#F4C76B]/40' : 'border-[#66D9E8]'
        }`}
      >
        {layout.movementType === 'joystick' ? 'JOYSTICK' : 'D-PAD'}
      </div>

      {/* Draggable Action Buttons */}
      {ACTION_BUTTON_ORDER.map((id) => {
        const btn = layout.buttons[id];
        const px = Math.round(48 * (btn.size / 100));
        return (
          <div
            key={id}
            onPointerDown={(e) => {
              e.stopPropagation();
              setSelectedId(id);
              dragRef.current = id;
            }}
            style={{
              left: `${btn.xPct}%`,
              top: `${btn.yPct}%`,
              width: px,
              height: px,
              opacity: btn.hidden ? 0.28 : btn.opacity / 100,
            }}
            className={`fixed flex -translate-x-1/2 -translate-y-1/2 cursor-grab flex-col items-center justify-center border-2 text-[#F4F6FA] active:cursor-grabbing ${shapeRadiusClass(btn.shape)} ${
              btn.bgStyle === 'solid' ? 'bg-[#21334A]/95' : 'bg-[#101827]/45'
            } ${
              selectedId === id
                ? 'border-[#F4C76B] ring-2 ring-[#F4C76B]/40'
                : 'border-[#66D9E8]/70'
            }`}
          >
            {renderActionIcon(id, iconSizeClass(btn.iconSize))}
            <span className="mt-0.5 text-[9px] leading-none">{btn.label}</span>
          </div>
        );
      })}

      {/* Bottom Inspector for selected control */}
      <div className="fixed inset-x-3 bottom-3 z-20 mx-auto max-w-2xl rounded-xl border border-[#66D9E8]/45 bg-[#18263A]/95 p-3 text-xs text-[#F4F6FA] shadow-2xl">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-display font-semibold text-[#F4C76B]">
            Editing: {selectedId === 'joystick' ? 'Movement Control' : selectedBtn?.label}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="rounded p-1 text-[#AAB8CA] hover:bg-[#21334A] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {selectedId === 'joystick' ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[#AAB8CA]">Type</span>
              <div className="flex gap-1">
                {(['joystick', 'dpad'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => updateLayout({ movementType: t })}
                    className={`flex-1 rounded px-2 py-1 text-[11px] ${
                      layout.movementType === t ? 'bg-[#66D9E8] text-[#101827] font-semibold' : 'bg-[#21334A] text-[#AAB8CA]'
                    }`}
                  >
                    {t === 'joystick' ? 'Joystick' : 'D-Pad'}
                  </button>
                ))}
              </div>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[#AAB8CA]">Size: {layout.joystickSize}%</span>
              <input
                type="range"
                min={60}
                max={160}
                value={layout.joystickSize}
                onChange={(e) => updateLayout({ joystickSize: Number(e.target.value) })}
                className="accent-[#66D9E8]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[#AAB8CA]">Opacity: {layout.joystickOpacity}%</span>
              <input
                type="range"
                min={10}
                max={100}
                value={layout.joystickOpacity}
                onChange={(e) => updateLayout({ joystickOpacity: Number(e.target.value) })}
                className="accent-[#66D9E8]"
              />
            </label>
          </div>
        ) : (
          selectedBtn && (
            <div className="grid gap-2.5 sm:grid-cols-4">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-[#AAB8CA]">Size: {selectedBtn.size}%</span>
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={selectedBtn.size}
                  onChange={(e) => updateButton(selectedBtn.id, { size: Number(e.target.value) })}
                  className="accent-[#66D9E8]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-[#AAB8CA]">Opacity: {selectedBtn.opacity}%</span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={selectedBtn.opacity}
                  onChange={(e) => updateButton(selectedBtn.id, { opacity: Number(e.target.value) })}
                  className="accent-[#66D9E8]"
                />
              </label>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-[#AAB8CA]">Shape</span>
                <div className="flex gap-1">
                  {(['circle', 'rounded', 'square'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateButton(selectedBtn.id, { shape: s })}
                      className={`flex-1 rounded px-1.5 py-1 text-[10px] capitalize ${
                        selectedBtn.shape === s ? 'bg-[#66D9E8] font-semibold text-[#101827]' : 'bg-[#21334A] text-[#AAB8CA]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-end gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateButton(selectedBtn.id, {
                      bgStyle: selectedBtn.bgStyle === 'solid' ? 'transparent' : 'solid',
                    })
                  }
                  className="flex-1 rounded bg-[#21334A] px-2 py-1.5 text-[10px] text-[#F4F6FA] hover:bg-[#2a405c]"
                >
                  {selectedBtn.bgStyle === 'solid' ? 'Solid BG' : 'Clear BG'}
                </button>
                <button
                  type="button"
                  onClick={() => updateButton(selectedBtn.id, { hidden: !selectedBtn.hidden })}
                  className="flex items-center gap-1 rounded bg-[#21334A] px-2 py-1.5 text-[10px] text-[#F4F6FA] hover:bg-[#2a405c]"
                >
                  {selectedBtn.hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {selectedBtn.hidden ? 'Show' : 'Hide'}
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
