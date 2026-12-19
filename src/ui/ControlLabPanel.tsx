import { useRef, useState } from 'react';
import { Vibrate } from 'lucide-react';
import type { VeyloriaSettings } from '../data/settings';
import { triggerHaptic } from '../systems/settingsStore';

interface ControlLabPanelProps {
  settings: VeyloriaSettings;
}

export function ControlLabPanel({ settings }: ControlLabPanelProps) {
  const [dot, setDot] = useState({ x: 50, y: 50 });
  const [joyVec, setJoyVec] = useState({ x: 0, y: 0 });
  const [lastEvent, setLastEvent] = useState('Drag inside either pad to test sensitivity');
  const joyCenter = useRef<{ x: number; y: number } | null>(null);

  const sens = settings.controls.touchSensitivity / 55;
  const dead = settings.controls.presets[settings.controls.activePreset].joystickDeadZone / 100;

  return (
    <div className="rounded-xl border border-[#66D9E8]/35 bg-[#101827] p-3 text-xs text-[#F4F6FA]">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-display font-semibold text-[#66D9E8]">
          Control Lab · Live Sensitivity & Haptics Test
        </span>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(settings, 'weaponAttack', 28);
            setLastEvent(`Vibration fired (${settings.vibration.enabled ? `${settings.vibration.intensity}%` : 'Off'})`);
          }}
          className="flex items-center gap-1 rounded-md bg-[#A78BFA]/20 px-2.5 py-1 text-[11px] font-medium text-[#A78BFA] hover:bg-[#A78BFA]/30"
        >
          <Vibrate className="h-3.5 w-3.5" /> Test Vibration
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {/* Joystick Test */}
        <div
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const r = e.currentTarget.getBoundingClientRect();
            joyCenter.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
            triggerHaptic(settings, 'buttonPress', 12);
          }}
          onPointerMove={(e) => {
            if (!joyCenter.current) return;
            const maxR = 44;
            const dx = ((e.clientX - joyCenter.current.x) * settings.controls.joystickSensitivity) / 60;
            const dy = ((e.clientY - joyCenter.current.y) * settings.controls.joystickSensitivity) / 60;
            const dist = Math.hypot(dx, dy);
            const clamped = Math.min(maxR, dist);
            const ang = Math.atan2(dy, dx);
            const ox = dist > 0 ? Math.cos(ang) * clamped : 0;
            const oy = dist > 0 ? Math.sin(ang) * clamped : 0;
            const active = dist / maxR > dead;
            setJoyVec({ x: ox, y: oy });
            setLastEvent(
              active
                ? `Joystick vector (${Math.round((ox / maxR) * 100)}%, ${Math.round((oy / maxR) * 100)}%)`
                : `Inside dead zone (${Math.round(dead * 100)}%)`
            );
          }}
          onPointerUp={() => {
            joyCenter.current = null;
            setJoyVec({ x: 0, y: 0 });
          }}
          className="relative flex h-28 items-center justify-center rounded-lg border border-[#21334A] bg-[#18263A]/80"
        >
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#66D9E8]/50 bg-[#101827]/70">
            <div
              className="h-8 w-8 rounded-full bg-[#66D9E8]/50 transition-transform duration-75"
              style={{ transform: `translate(${joyVec.x * 0.6}px, ${joyVec.y * 0.6}px)` }}
            />
          </div>
          <span className="pointer-events-none absolute bottom-1.5 text-[10px] text-[#AAB8CA]">
            Joystick Pad
          </span>
        </div>

        {/* Aim / Touch Test */}
        <div
          onPointerMove={(e) => {
            if (e.buttons === 0 && e.pointerType === 'mouse') return;
            const r = e.currentTarget.getBoundingClientRect();
            const nx = 50 + ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 45 * sens;
            const ny = 50 + ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 45 * sens;
            setDot({ x: Math.max(8, Math.min(92, nx)), y: Math.max(8, Math.min(92, ny)) });
            setLastEvent(`Aim sensitivity ${settings.controls.touchSensitivity}%`);
          }}
          className="relative h-28 overflow-hidden rounded-lg border border-[#21334A] bg-[#18263A]/80"
        >
          <div
            className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F4C76B] bg-[#F4C76B]/30"
            style={{ left: `${dot.x}%`, top: `${dot.y}%` }}
          />
          <span className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[10px] text-[#AAB8CA]">
            Drag Aim / Touch Area
          </span>
        </div>
      </div>

      <p className="mt-2 font-mono-num text-[10px] text-[#57C995]">{lastEvent}</p>
    </div>
  );
}
