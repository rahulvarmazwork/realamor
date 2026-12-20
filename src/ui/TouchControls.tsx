import { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  Compass,
  Droplets,
  Hammer,
  Heart,
  Map as MapIcon,
  MessageSquare,
  Pickaxe,
  Smartphone,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import {
  ACTION_BUTTON_ORDER,
  type ActionButtonConfig,
  type ActionButtonId,
  type VeyloriaSettings,
} from '../data/settings';
import { triggerHaptic } from '../systems/settingsStore';

interface TouchControlsProps {
  mode: 'mine' | 'place';
  settings: VeyloriaSettings;
  onSetInput: (part: 'left' | 'right' | 'jump', active: boolean) => void;
  onToggleMode: () => void;
  onAction: (action: ActionButtonId) => void;
}

export function renderActionIcon(id: ActionButtonId, iconClass: string) {
  switch (id) {
    case 'attack': return <Sword className={iconClass} />;
    case 'jump': return <ArrowUp className={iconClass} />;
    case 'interact': return <MessageSquare className={iconClass} />;
    case 'build': return <Hammer className={iconClass} />;
    case 'mine': return <Pickaxe className={iconClass} />;
    case 'grapple': return <Anchor className={iconClass} />;
    case 'dash': return <Zap className={iconClass} />;
    case 'inventory': return <Backpack className={iconClass} />;
    case 'map': return <MapIcon className={iconClass} />;
    case 'heal': return <Heart className={iconClass} />;
    case 'mana': return <Droplets className={iconClass} />;
    case 'mount': return <Compass className={iconClass} />;
  }
}

export function shapeRadiusClass(shape: ActionButtonConfig['shape']): string {
  if (shape === 'circle') return 'rounded-full';
  if (shape === 'square') return 'rounded-md';
  return 'rounded-2xl';
}

export function iconSizeClass(size: ActionButtonConfig['iconSize']): string {
  if (size === 'sm') return 'h-4 w-4';
  if (size === 'lg') return 'h-6 w-6';
  return 'h-5 w-5';
}

function detectTouchViewport(): { isTouch: boolean; w: number; h: number; isPortrait: boolean } {
  if (typeof window === 'undefined') {
    return { isTouch: false, w: 1280, h: 720, isPortrait: false };
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = coarse || navigator.maxTouchPoints > 0;
  // Show touch controls on touch devices (both portrait AND landscape phones/tablets)
  // or very narrow mobile viewports (so desktop browser mobile emulation shows them too).
  return {
    isTouch: hasTouch || w < 768,
    w,
    h,
    isPortrait: h > w && w < 640,
  };
}

/** Safe compact button layout overrides for narrow portrait phones so buttons stay clear of the hotbar. */
const PORTRAIT_POSITIONS: Partial<Record<ActionButtonId, { xPct: number; yPct: number }>> = {
  attack: { xPct: 86, yPct: 68 },
  jump: { xPct: 86, yPct: 55 },
  mine: { xPct: 69, yPct: 69 },
  build: { xPct: 69, yPct: 56 },
  interact: { xPct: 53, yPct: 69 },
  grapple: { xPct: 53, yPct: 56 },
  dash: { xPct: 86, yPct: 43 },
  mount: { xPct: 69, yPct: 43 },
  heal: { xPct: 16, yPct: 43 },
  mana: { xPct: 32, yPct: 43 },
};

export function TouchControls({
  mode,
  settings,
  onSetInput,
  onToggleMode,
  onAction,
}: TouchControlsProps) {
  const [vp, setVp] = useState(detectTouchViewport);
  const [rotateHintDismissed, setRotateHintDismissed] = useState(false);
  const layout = settings.controls.presets[settings.controls.activePreset];
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const joyOrigin = useRef<{ x: number; y: number; pointerId: number } | null>(null);

  useEffect(() => {
    const update = () => setVp(detectTouchViewport());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  if (settings.controls.showTouchControls === 'never') return null;
  if (settings.controls.showTouchControls === 'auto' && !vp.isTouch) return null;

  const isLandscapePhone = vp.h <= 520 && vp.w > vp.h;
  const sizeFactor = vp.isPortrait ? 0.84 : isLandscapePhone ? 0.88 : 1;
  const targetBoost = settings.accessibility.largerTouchTargets ? 1.12 : 1;

  const joyPx = Math.max(72, Math.round((isLandscapePhone ? 84 : 92) * (layout.joystickSize / 100) * sizeFactor));
  const joyOpacity = Math.min(layout.joystickOpacity, settings.hud.joystickOpacity) / 100;
  const deadZoneRatio = layout.joystickDeadZone / 100;
  const sensScale = Math.max(0.4, settings.controls.joystickSensitivity / 60);

  // Clamp coordinates safely away from top HUD bar, bottom Hotbar dock, and left/right notch edges
  const padX = Math.max(joyPx * 0.56, 36);
  const topSafePx = isLandscapePhone ? 52 : 62;
  const bottomSafePx = vp.isPortrait ? 132 : isLandscapePhone ? 76 : 112;

  const clampCenterX = (rawPct: number, halfW: number) => {
    const raw = (rawPct / 100) * vp.w;
    return Math.max(halfW + 10, Math.min(vp.w - halfW - 10, raw));
  };
  const clampCenterY = (rawPct: number, halfH: number) => {
    const raw = (rawPct / 100) * vp.h;
    return Math.max(topSafePx + halfH, Math.min(vp.h - bottomSafePx - halfH, raw));
  };

  const joyX = clampCenterX(
    vp.isPortrait ? 20 : layout.joystickXPct,
    padX
  );
  const joyY = clampCenterY(
    vp.isPortrait ? 68 : layout.joystickYPct,
    joyPx * 0.5
  );

  const handleJoyDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      pointerId: e.pointerId,
    };
    triggerHaptic(settings, 'buttonPress', 10);
    handleJoyMove(e);
  };

  const handleJoyMove = (e: React.PointerEvent) => {
    if (!joyOrigin.current || e.pointerId !== joyOrigin.current.pointerId) return;
    const maxR = joyPx * 0.36;
    const dx = (e.clientX - joyOrigin.current.x) * sensScale;
    const dy = (e.clientY - joyOrigin.current.y) * sensScale;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    setKnobOffset({
      x: dist > 0 ? Math.cos(ang) * clamped : 0,
      y: dist > 0 ? Math.sin(ang) * clamped : 0,
    });
    const normX = dx / Math.max(1, maxR);
    onSetInput('left', normX < -deadZoneRatio);
    onSetInput('right', normX > deadZoneRatio);
    if (settings.controls.autoJump && dy / Math.max(1, maxR) < -0.65) {
      onSetInput('jump', true);
    }
  };

  const handleJoyUp = (e: React.PointerEvent) => {
    if (joyOrigin.current && e.pointerId !== joyOrigin.current.pointerId) return;
    joyOrigin.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onSetInput('left', false);
    onSetInput('right', false);
    if (settings.controls.autoJump) onSetInput('jump', false);
  };

  const bindDir = (part: 'left' | 'right' | 'jump') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      triggerHaptic(settings, 'buttonPress', 12);
      onSetInput(part, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.stopPropagation();
      onSetInput(part, false);
    },
    onPointerCancel: () => onSetInput(part, false),
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-20 touch-none overflow-hidden">
      {/* Gentle non-blocking portrait orientation tip (game remains fully playable in portrait!) */}
      {vp.isPortrait && !rotateHintDismissed && (
        <div className="pointer-events-auto fixed top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-amber-300/60 bg-[#1c283b]/92 px-3 py-1.5 text-[11px] font-bold text-amber-100 shadow-lg">
          <Smartphone className="h-3.5 w-3.5 rotate-90 text-amber-300" />
          <span className="whitespace-nowrap">Rotate sideways for wider view</span>
          <button
            type="button"
            onClick={() => setRotateHintDismissed(true)}
            aria-label="Dismiss rotate hint"
            className="ml-0.5 text-slate-300 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Movement control: Virtual Joystick or D-Pad */}
      <div
        className="pointer-events-auto fixed -translate-x-1/2 -translate-y-1/2 touch-none"
        style={{
          left: joyX,
          top: joyY,
          opacity: joyOpacity,
        }}
      >
        {layout.movementType === 'joystick' ? (
          <div
            onPointerDown={handleJoyDown}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyUp}
            onPointerCancel={handleJoyUp}
            aria-label="Virtual movement joystick"
            style={{ width: joyPx, height: joyPx }}
            className="clay-hud-dock relative flex items-center justify-center rounded-full bg-[#1d2b40]/75"
          >
            <div
              className="rounded-full border-2 border-amber-200/90 bg-amber-300/45 shadow-lg transition-transform duration-75"
              style={{
                width: Math.round(joyPx * 0.42),
                height: Math.round(joyPx * 0.42),
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
            />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Move left"
              {...bindDir('left')}
              style={{
                width: Math.max(44, Math.round(52 * (layout.joystickSize / 100) * sizeFactor * targetBoost)),
                height: Math.max(44, Math.round(52 * (layout.joystickSize / 100) * sizeFactor * targetBoost)),
              }}
              className="clay-btn clay-hud-dock flex items-center justify-center text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Move right"
              {...bindDir('right')}
              style={{
                width: Math.max(44, Math.round(52 * (layout.joystickSize / 100) * sizeFactor * targetBoost)),
                height: Math.max(44, Math.round(52 * (layout.joystickSize / 100) * sizeFactor * targetBoost)),
              }}
              className="clay-btn clay-hud-dock flex items-center justify-center text-white"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Independently customizable action buttons, safely clamped inside viewport */}
      {ACTION_BUTTON_ORDER.map((id) => {
        const btn = layout.buttons[id];
        if (!btn || btn.hidden) return null;
        if (settings.controls.simplifiedControls && (id === 'grapple' || id === 'map' || id === 'mana')) {
          return null;
        }
        const px = Math.max(
          isLandscapePhone ? 42 : 40,
          Math.min(isLandscapePhone ? 50 : 68, Math.round(48 * (btn.size / 100) * sizeFactor * targetBoost))
        );
        const alpha = (btn.opacity / 100) * (settings.hud.actionButtonOpacity / 100);
        const isActiveMode =
          (id === 'mine' && mode === 'mine') || (id === 'build' && mode === 'place');

        const override = vp.isPortrait ? PORTRAIT_POSITIONS[id] : undefined;
        const bx = clampCenterX(override ? override.xPct : btn.xPct, px * 0.52);
        const by = clampCenterY(override ? override.yPct : btn.yPct, px * 0.52);

        const bgCls =
          btn.bgStyle === 'transparent'
            ? 'bg-[#1a2639]/65 border-[#7c94b8]/60'
            : isActiveMode
              ? 'clay-btn-grass'
              : id === 'attack'
                ? 'clay-btn-gold'
                : 'clay-hud-dock';

        const handlers =
          id === 'jump'
            ? bindDir('jump')
            : {
                onPointerDown: (e: React.PointerEvent) => {
                  e.preventDefault();
                  e.stopPropagation();
                  triggerHaptic(settings, 'buttonPress', 14);
                  if (id === 'mine' && mode !== 'mine') onToggleMode();
                  if (id === 'build' && mode !== 'place') onToggleMode();
                  onAction(id);
                },
              };

        return (
          <button
            key={id}
            type="button"
            aria-label={btn.label}
            {...handlers}
            style={{
              left: bx,
              top: by,
              width: px,
              height: px,
              opacity: alpha,
            }}
            className={`pointer-events-auto clay-btn fixed flex -translate-x-1/2 -translate-y-1/2 touch-none flex-col items-center justify-center border text-white shadow-lg ${shapeRadiusClass(btn.shape)} ${bgCls}`}
          >
            {renderActionIcon(
              id,
              `${isLandscapePhone ? (btn.iconSize === 'lg' ? 'h-5 w-5' : btn.iconSize === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4') : iconSizeClass(btn.iconSize)} ${
                id === 'heal'
                  ? 'text-rose-300'
                  : id === 'mana'
                    ? 'text-sky-300'
                    : id === 'attack'
                      ? 'text-amber-950'
                      : 'text-white'
              }`
            )}
            <span
              className={`mt-0.5 text-[8px] font-bold leading-none ${isLandscapePhone ? 'text-[7.5px]' : 'sm:text-[9px]'} ${
                id === 'attack' ? 'text-amber-950' : 'text-slate-100'
              }`}
            >
              {btn.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
