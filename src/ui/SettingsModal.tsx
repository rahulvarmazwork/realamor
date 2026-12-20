import { useRef, useState } from 'react';
import {
  Camera,
  Download,
  Eye,
  Gamepad2,
  Globe,
  LayoutDashboard,
  Package,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Upload,
  Vibrate,
  Volume2,
  X,
} from 'lucide-react';
import {
  createDefaultSettings,
  createLayoutPreset,
  type ColorblindMode,
  type FpsLimit,
  type LayoutPresetId,
  type QualityPreset,
  type VeyloriaSettings,
  type VibrationPreset,
} from '../data/settings';
import { getTranslations, LANGUAGE_OPTIONS } from '../systems/i18n';
import {
  detectMaxFpsHint,
  exportSettingsJson,
  getVibrationPresetIntensity,
  importSettingsJson,
  resetControlPreset,
  triggerHaptic,
} from '../systems/settingsStore';
import { ControlLabPanel } from './ControlLabPanel';

type SettingsTab =
  | 'controls'
  | 'vibration'
  | 'graphics'
  | 'audio'
  | 'hud'
  | 'camera'
  | 'inventory'
  | 'accessibility'
  | 'language'
  | 'privacy';

interface SettingsModalProps {
  settings: VeyloriaSettings;
  onChange: (next: VeyloriaSettings) => void;
  onOpenHudEditor?: () => void;
  onClose: () => void;
}

function Toggle({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#21334A] bg-[#18263A]/65 px-3 py-2 text-left transition-colors hover:border-[#66D9E8]/40"
    >
      <div>
        <div className="text-xs font-medium text-[#F4F6FA]">{label}</div>
        {hint && <div className="text-[10px] text-[#AAB8CA]">{hint}</div>}
      </div>
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
          value ? 'bg-[#57C995]' : 'bg-[#2a3b52]'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
            value ? 'left-4.5' : 'left-0.5'
          }`}
        />
      </span>
    </button>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '%',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1 rounded-lg border border-[#21334A] bg-[#18263A]/65 px-3 py-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#F4F6FA]">{label}</span>
        <span className="font-mono-num text-[11px] font-semibold text-[#66D9E8]">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer accent-[#66D9E8]"
      />
    </label>
  );
}

export function SettingsModal({
  settings,
  onChange,
  onOpenHudEditor,
  onClose,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('controls');
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const t = getTranslations(settings.language.locale);
  const maxFpsHint = detectMaxFpsHint();
  const fpsOptions: FpsLimit[] = maxFpsHint >= 120 ? [30, 60, 90, 120, 0] : [30, 60, 90, 0];
  const activeLayout = settings.controls.presets[settings.controls.activePreset];

  const notify = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(null), 2200);
  };

  const patchControls = (p: Partial<VeyloriaSettings['controls']>) =>
    onChange({ ...settings, controls: { ...settings.controls, ...p } });
  const patchLayout = (p: Partial<typeof activeLayout>) =>
    onChange({
      ...settings,
      controls: {
        ...settings.controls,
        presets: {
          ...settings.controls.presets,
          [settings.controls.activePreset]: { ...activeLayout, ...p },
        },
      },
    });
  const patchVibration = (p: Partial<VeyloriaSettings['vibration']>) =>
    onChange({ ...settings, vibration: { ...settings.vibration, ...p } });
  const patchGraphics = (p: Partial<VeyloriaSettings['graphics']>) =>
    onChange({ ...settings, graphics: { ...settings.graphics, ...p } });
  const patchAudio = (p: Partial<VeyloriaSettings['audio']>) =>
    onChange({ ...settings, audio: { ...settings.audio, ...p } });
  const patchHud = (p: Partial<VeyloriaSettings['hud']>) =>
    onChange({ ...settings, hud: { ...settings.hud, ...p } });
  const patchCamera = (p: Partial<VeyloriaSettings['camera']>) =>
    onChange({ ...settings, camera: { ...settings.camera, ...p } });
  const patchInv = (p: Partial<VeyloriaSettings['inventory']>) =>
    onChange({ ...settings, inventory: { ...settings.inventory, ...p } });
  const patchGameplay = (p: Partial<VeyloriaSettings['gameplay']>) =>
    onChange({ ...settings, gameplay: { ...settings.gameplay, ...p } });
  const patchAccess = (p: Partial<VeyloriaSettings['accessibility']>) =>
    onChange({ ...settings, accessibility: { ...settings.accessibility, ...p } });
  const patchLang = (p: Partial<VeyloriaSettings['language']>) =>
    onChange({ ...settings, language: { ...settings.language, ...p } });
  const patchPrivacy = (p: Partial<VeyloriaSettings['privacy']>) =>
    onChange({ ...settings, privacy: { ...settings.privacy, ...p } });

  const applyQualityPreset = (quality: QualityPreset) => {
    if (quality === 'low') {
      patchGraphics({
        quality,
        dynamicLighting: 'off',
        shadows: 'off',
        particles: 'low',
        waterEffects: 'low',
        backgroundQuality: 'low',
        weatherEffects: false,
        bloom: false,
        ambientOcclusion: false,
      });
    } else if (quality === 'medium') {
      patchGraphics({
        quality,
        dynamicLighting: 'low',
        shadows: 'low',
        particles: 'medium',
        waterEffects: 'low',
        backgroundQuality: 'high',
        weatherEffects: true,
        bloom: false,
        ambientOcclusion: false,
      });
    } else if (quality === 'high') {
      patchGraphics({
        quality,
        dynamicLighting: 'high',
        shadows: 'high',
        particles: 'high',
        waterEffects: 'high',
        backgroundQuality: 'high',
        weatherEffects: true,
        bloom: true,
        ambientOcclusion: false,
      });
    } else {
      patchGraphics({
        quality,
        dynamicLighting: 'high',
        shadows: 'high',
        particles: 'high',
        waterEffects: 'high',
        backgroundQuality: 'high',
        weatherEffects: true,
        bloom: true,
        ambientOcclusion: true,
      });
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        patchGraphics({ fullscreen: true });
      } else {
        await document.exitFullscreen();
        patchGraphics({ fullscreen: false });
      }
    } catch {
      notify('Fullscreen not permitted in this window.');
    }
  };

  const handleExport = () => {
    const blob = new Blob([exportSettingsJson(settings)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'realamor-settings.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Settings exported to JSON.');
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = importSettingsJson(String(reader.result || ''));
      if (parsed) {
        onChange(parsed);
        notify('Settings imported!');
      } else {
        notify('Invalid settings file.');
      }
    };
    reader.readAsText(file);
  };

  const TABS: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: 'controls', label: t.catControls, icon: <Gamepad2 className="h-4 w-4" /> },
    { id: 'vibration', label: t.catVibration, icon: <Vibrate className="h-4 w-4" /> },
    { id: 'graphics', label: t.catGraphics, icon: <Sparkles className="h-4 w-4" /> },
    { id: 'audio', label: t.catAudio, icon: <Volume2 className="h-4 w-4" /> },
    { id: 'hud', label: t.catHud, icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'camera', label: t.catCamera, icon: <Camera className="h-4 w-4" /> },
    { id: 'inventory', label: t.catInventory, icon: <Package className="h-4 w-4" /> },
    { id: 'accessibility', label: t.catAccessibility, icon: <Eye className="h-4 w-4" /> },
    { id: 'language', label: t.catLanguage, icon: <Globe className="h-4 w-4" /> },
    { id: 'privacy', label: t.catPrivacy, icon: <Shield className="h-4 w-4" /> },
  ];

  return (
    <div
      className="settings-backdrop safe-top safe-bottom safe-x fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-2 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      {/* Ambient floating aurora blobs & glowing voxel firefly lanterns */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="settings-aurora absolute -top-24 -left-20 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="settings-aurora absolute top-1/4 -right-24 h-80 w-80 rounded-full bg-violet-400/20 blur-3xl" style={{ animationDelay: '-4s' }} />
        <div className="settings-aurora absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-amber-400/18 blur-3xl" style={{ animationDelay: '-7s' }} />

        {/* Decorative floating voxel skyline silhouette along bottom edge */}
        <svg
          viewBox="0 0 1200 180"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-32 w-full opacity-30 sm:h-44"
        >
          <path
            d="M0 180 L0 120 L60 120 L60 90 L130 90 L130 130 L210 130 L210 70 L250 70 L250 50 L290 50 L290 70 L330 70 L330 120 L460 120 L460 100 L560 100 L560 135 L680 135 L680 85 L760 85 L760 115 L890 115 L890 60 L930 60 L930 40 L970 40 L970 60 L1020 60 L1020 110 L1120 110 L1120 125 L1200 125 L1200 180 Z"
            fill="#0a1221"
          />
          <rect x="262" y="64" width="12" height="14" rx="2" fill="#ffd15c" opacity="0.7" />
          <rect x="942" y="54" width="12" height="14" rx="2" fill="#ffd15c" opacity="0.75" />
          <rect x="706" y="102" width="10" height="12" rx="2" fill="#66d9e8" opacity="0.65" />
          <rect x="92" y="104" width="10" height="10" rx="2" fill="#6fd65a" opacity="0.55" />
        </svg>

        {/* Glowing floating sky lanterns / stars */}
        {[
          { left: '8%', top: '18%', color: '#ffd15c', delay: '0s', size: 6 },
          { left: '22%', top: '72%', color: '#66d9e8', delay: '-1.5s', size: 5 },
          { left: '76%', top: '14%', color: '#ffd15c', delay: '-2.6s', size: 7 },
          { left: '91%', top: '58%', color: '#a78bfa', delay: '-0.8s', size: 6 },
          { left: '46%', top: '12%', color: '#6fd65a', delay: '-3.4s', size: 5 },
          { left: '64%', top: '82%', color: '#ffd15c', delay: '-1.9s', size: 5 },
        ].map((l, idx) => (
          <span
            key={idx}
            className="settings-lantern absolute rounded-sm"
            style={{
              left: l.left,
              top: l.top,
              width: l.size,
              height: l.size,
              backgroundColor: l.color,
              boxShadow: `0 0 12px 3px ${l.color}88`,
              animationDelay: l.delay,
            }}
          />
        ))}
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="clay-panel-dark relative z-10 flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden text-[#F4F6FA]"
      >
        {/* Header with warm workshop sky gradient */}
        <div className="settings-header-art flex items-center justify-between border-b border-[#385074] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#66D9E8]/50 bg-[#0e1a2c]/70 shadow-inner">
              <Sliders className="h-4.5 w-4.5 text-[#66D9E8]" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold tracking-wide text-[#F4F6FA]">
                REALAMOR SETTINGS
              </h2>
              <p className="text-[11px] text-[#B8C7DB]">
                Every change applies immediately and saves automatically
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {statusMsg && (
              <span className="rounded-md bg-[#57C995]/20 px-2.5 py-1 text-[11px] font-medium text-[#57C995]">
                {statusMsg}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="clay-btn rounded-xl border border-white/15 bg-[#121e33]/75 p-1.5 text-[#CBD5E1] hover:bg-[#21334A] hover:text-white"
              aria-label="Close settings"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content layout */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Category Rail */}
          <nav className="veyloria-scroll mobile-scroll-x flex shrink-0 gap-1 border-b border-[#2a3f5c] bg-[#111b2c]/95 p-2 md:mobile-scroll md:w-56 md:flex-col md:border-r md:border-b-0">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all ${
                  tab === item.id
                    ? 'border border-[#66D9E8]/70 bg-gradient-to-r from-[#213c5c] to-[#1a2e47] text-[#66D9E8] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                    : 'border border-transparent text-[#AAB8CA] hover:bg-[#18263A]/85 hover:text-[#F4F6FA]'
                }`}
              >
                {item.icon}
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Active Category Panel with subtle blueprint & aurora texture */}
          <div className="veyloria-scroll mobile-scroll settings-blueprint min-h-0 flex-1 p-3.5 pb-6 sm:p-4">
            {tab === 'controls' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#F4F6FA]">
                      Movement & Touch Layout
                    </h3>
                    <p className="text-[11px] text-[#AAB8CA]">
                      Customize joystick/D-pad, 12 action buttons, presets & sensitivity.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {onOpenHudEditor && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenHudEditor();
                        }}
                        className="rounded-lg bg-[#66D9E8] px-3 py-1.5 text-xs font-semibold text-[#101827] hover:brightness-110"
                      >
                        {t.editHud}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onChange(resetControlPreset(settings));
                        notify('Active layout reset.');
                      }}
                      className="flex items-center gap-1 rounded-lg border border-[#21334A] bg-[#18263A] px-2.5 py-1.5 text-xs text-[#AAB8CA] hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset Layout
                    </button>
                  </div>
                </div>

                {/* Presets */}
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                  {(['default', 'leftHanded', 'rightHanded', 'custom1', 'custom2', 'custom3'] as LayoutPresetId[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => patchControls({ activePreset: p, leftHanded: p === 'leftHanded' })}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium capitalize ${
                        settings.controls.activePreset === p
                          ? 'border-[#66D9E8] bg-[#66D9E8]/18 text-[#66D9E8]'
                          : 'border-[#21334A] bg-[#18263A] text-[#AAB8CA]'
                      }`}
                    >
                      {p.replace('Handed', '-Hand').replace('custom', 'Custom ')}
                    </button>
                  ))}
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="flex flex-col gap-1 rounded-lg border border-[#21334A] bg-[#18263A]/65 px-3 py-2">
                    <span className="text-[11px] text-[#AAB8CA]">Movement Type</span>
                    <div className="flex gap-1.5">
                      {(['joystick', 'dpad'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => patchLayout({ movementType: m })}
                          className={`flex-1 rounded py-1 text-[11px] font-medium ${
                            activeLayout.movementType === m ? 'bg-[#66D9E8] text-[#101827]' : 'bg-[#21334A] text-[#AAB8CA]'
                          }`}
                        >
                          {m === 'joystick' ? 'Joystick' : 'D-Pad'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 rounded-lg border border-[#21334A] bg-[#18263A]/65 px-3 py-2">
                    <span className="text-[11px] text-[#AAB8CA]">Touch Controls Display</span>
                    <div className="flex gap-1">
                      {(['auto', 'always', 'never'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => patchControls({ showTouchControls: m })}
                          className={`flex-1 rounded py-1 text-[11px] capitalize ${
                            settings.controls.showTouchControls === m ? 'bg-[#66D9E8] text-[#101827] font-medium' : 'bg-[#21334A] text-[#AAB8CA]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 rounded-lg border border-[#21334A] bg-[#18263A]/65 px-3 py-2">
                    <span className="text-[11px] text-[#AAB8CA]">Sprint Mode</span>
                    <div className="flex gap-1.5">
                      {(['hold', 'toggle'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => patchControls({ sprintMode: m })}
                          className={`flex-1 rounded py-1 text-[11px] capitalize ${
                            settings.controls.sprintMode === m ? 'bg-[#66D9E8] text-[#101827] font-medium' : 'bg-[#21334A] text-[#AAB8CA]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  <SliderRow label="Joystick Size" value={activeLayout.joystickSize} min={60} max={160} onChange={(v) => patchLayout({ joystickSize: v })} />
                  <SliderRow label="Joystick Opacity" value={activeLayout.joystickOpacity} min={10} max={100} onChange={(v) => patchLayout({ joystickOpacity: v })} />
                  <SliderRow label="Joystick Dead Zone" value={activeLayout.joystickDeadZone} min={0} max={50} onChange={(v) => patchLayout({ joystickDeadZone: v })} />
                  <SliderRow label="Touch Sensitivity" value={settings.controls.touchSensitivity} min={1} max={100} onChange={(v) => patchControls({ touchSensitivity: v })} />
                  <SliderRow label="Joystick Sensitivity" value={settings.controls.joystickSensitivity} min={1} max={100} onChange={(v) => patchControls({ joystickSensitivity: v })} />
                  <SliderRow label="Aim Sensitivity" value={settings.controls.aimSensitivity} min={1} max={100} onChange={(v) => patchControls({ aimSensitivity: v })} />
                  <SliderRow label="Mining Sensitivity" value={settings.controls.miningSensitivity} min={1} max={100} onChange={(v) => patchControls({ miningSensitivity: v })} />
                  <SliderRow label="Building Sensitivity" value={settings.controls.buildingSensitivity} min={1} max={100} onChange={(v) => patchControls({ buildingSensitivity: v })} />
                  <SliderRow label="Scroll Sensitivity" value={settings.controls.scrollSensitivity} min={1} max={100} onChange={(v) => patchControls({ scrollSensitivity: v })} />
                </div>

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <Toggle label="Auto-Jump" value={settings.controls.autoJump} onChange={(v) => patchControls({ autoJump: v })} />
                  <Toggle label="Auto-Climb Ledges" value={settings.controls.autoClimb} onChange={(v) => patchControls({ autoClimb: v })} />
                  <Toggle label="Left-Handed Layout" value={settings.controls.leftHanded} onChange={(v) => {
                    patchControls({
                      leftHanded: v,
                      activePreset: v ? 'leftHanded' : 'default',
                      presets: {
                        ...settings.controls.presets,
                        leftHanded: createLayoutPreset('leftHanded'),
                      },
                    });
                  }} />
                  <Toggle label="Simplified Controls" hint="Hide secondary buttons" value={settings.controls.simplifiedControls} onChange={(v) => patchControls({ simplifiedControls: v })} />
                </div>

                <ControlLabPanel settings={settings} />
              </div>
            )}

            {tab === 'vibration' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold">Vibration & Haptics</h3>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic({ ...settings, vibration: { ...settings.vibration, enabled: true, buttonPress: true } }, 'buttonPress', 35);
                      notify('Haptic test pulse sent.');
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-[#A78BFA] px-3 py-1.5 text-xs font-semibold text-[#101827] hover:brightness-110"
                  >
                    <Vibrate className="h-3.5 w-3.5" /> Test Vibration
                  </button>
                </div>
                <Toggle label="Master Vibration" hint="Uses device haptics when supported" value={settings.vibration.enabled} onChange={(v) => patchVibration({ enabled: v })} />
                <div className="grid grid-cols-5 gap-1.5">
                  {(['off', 'light', 'medium', 'strong', 'custom'] as VibrationPreset[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() =>
                        patchVibration({
                          preset: p,
                          enabled: p !== 'off',
                          intensity: p === 'custom' ? settings.vibration.intensity : getVibrationPresetIntensity(p),
                        })
                      }
                      className={`rounded-lg border py-1.5 text-xs capitalize ${
                        settings.vibration.preset === p
                          ? 'border-[#A78BFA] bg-[#A78BFA]/20 text-[#A78BFA]'
                          : 'border-[#21334A] bg-[#18263A] text-[#AAB8CA]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <SliderRow label="Vibration Intensity" value={settings.vibration.intensity} min={0} max={100} onChange={(v) => patchVibration({ intensity: v, preset: 'custom' })} />
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <Toggle label="Button Press" value={settings.vibration.buttonPress} onChange={(v) => patchVibration({ buttonPress: v })} />
                  <Toggle label="Mining Blocks" value={settings.vibration.mining} onChange={(v) => patchVibration({ mining: v })} />
                  <Toggle label="Weapon Attacks" value={settings.vibration.weaponAttack} onChange={(v) => patchVibration({ weaponAttack: v })} />
                  <Toggle label="Enemy Hits" value={settings.vibration.enemyHit} onChange={(v) => patchVibration({ enemyHit: v })} />
                  <Toggle label="Player Damage" value={settings.vibration.playerDamage} onChange={(v) => patchVibration({ playerDamage: v })} />
                  <Toggle label="Boss Attacks" value={settings.vibration.bossAttack} onChange={(v) => patchVibration({ bossAttack: v })} />
                  <Toggle label="Explosions" value={settings.vibration.explosion} onChange={(v) => patchVibration({ explosion: v })} />
                  <Toggle label="Environment" value={settings.vibration.environment} onChange={(v) => patchVibration({ environment: v })} />
                  <Toggle label="Notifications" value={settings.vibration.notification} onChange={(v) => patchVibration({ notification: v })} />
                </div>
              </div>
            )}

            {tab === 'graphics' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold">Graphics & Display</h3>
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="rounded-lg border border-[#66D9E8]/50 bg-[#18263A] px-3 py-1.5 text-xs font-medium text-[#66D9E8] hover:bg-[#21334A]"
                  >
                    {settings.graphics.fullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                  </button>
                </div>

                {/* Graphics Quality Preview Card */}
                <div className="relative flex h-24 items-end justify-between overflow-hidden rounded-xl border border-[#21334A] p-3"
                  style={{
                    background:
                      settings.graphics.dynamicLighting === 'off'
                        ? 'linear-gradient(180deg, #1b2838 0%, #263547 100%)'
                        : 'linear-gradient(180deg, #0f172a 0%, #1e3a5f 55%, #0e7490 100%)',
                    boxShadow: settings.graphics.bloom ? 'inset 0 0 38px rgba(102,217,232,0.28)' : 'none',
                  }}
                >
                  <div className="text-[11px] font-medium text-[#F4F6FA]">
                    Live Preview · <span className="text-[#66D9E8] uppercase">{settings.graphics.quality}</span>
                  </div>
                  <div className="font-mono-num text-[11px] text-[#F4C76B]">
                    {settings.graphics.fpsLimit === 0 ? 'Unlocked FPS' : `${settings.graphics.fpsLimit} FPS`} · Particles: {settings.graphics.particles}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {(['low', 'medium', 'high', 'ultra'] as QualityPreset[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => applyQualityPreset(q)}
                      className={`rounded-lg border py-1.5 text-xs font-medium capitalize ${
                        settings.graphics.quality === q
                          ? 'border-[#66D9E8] bg-[#66D9E8]/20 text-[#66D9E8]'
                          : 'border-[#21334A] bg-[#18263A] text-[#AAB8CA]'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-2 text-xs text-[#AAB8CA]">Frame Rate:</span>
                  {fpsOptions.map((fps) => (
                    <button
                      key={fps}
                      type="button"
                      onClick={() => patchGraphics({ fpsLimit: fps })}
                      className={`rounded-md border px-3 py-1 text-xs font-mono-num ${
                        settings.graphics.fpsLimit === fps
                          ? 'border-[#F4C76B] bg-[#F4C76B]/20 text-[#F4C76B]'
                          : 'border-[#21334A] bg-[#18263A] text-[#AAB8CA]'
                      }`}
                    >
                      {fps === 0 ? 'Unlocked' : `${fps} FPS`}
                    </button>
                  ))}
                </div>

                <SliderRow label="Resolution Scale" value={settings.graphics.resolutionScale} min={50} max={100} onChange={(v) => patchGraphics({ resolutionScale: v })} />

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <Toggle label="Weather Effects" value={settings.graphics.weatherEffects} onChange={(v) => patchGraphics({ weatherEffects: v })} />
                  <Toggle label="Screen Shake" value={settings.graphics.screenShake} onChange={(v) => patchGraphics({ screenShake: v })} />
                  <Toggle label="Bloom Glow" value={settings.graphics.bloom} onChange={(v) => patchGraphics({ bloom: v })} />
                  <Toggle label="Motion Blur" value={settings.graphics.motionBlur} onChange={(v) => patchGraphics({ motionBlur: v })} />
                  <Toggle label="Battery Saver" value={settings.graphics.batterySaver} onChange={(v) => patchGraphics({ batterySaver: v, fpsLimit: v ? 30 : settings.graphics.fpsLimit })} />
                  <Toggle label="Low-End Device Mode" value={settings.graphics.lowEndMode} onChange={(v) => {
                    if (v) applyQualityPreset('low');
                    patchGraphics({ lowEndMode: v });
                  }} />
                </div>
              </div>
            )}

            {tab === 'audio' && (
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-sm font-bold">Audio Mixer</h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <SliderRow label="Master Volume" value={settings.audio.master} min={0} max={100} onChange={(v) => patchAudio({ master: v })} />
                  <SliderRow label="Background Music" value={settings.audio.music} min={0} max={100} onChange={(v) => patchAudio({ music: v })} />
                  <SliderRow label="Sound Effects" value={settings.audio.sfx} min={0} max={100} onChange={(v) => patchAudio({ sfx: v })} />
                  <SliderRow label="Environment Sounds" value={settings.audio.environment} min={0} max={100} onChange={(v) => patchAudio({ environment: v })} />
                  <SliderRow label="Weapon Sounds" value={settings.audio.weapons} min={0} max={100} onChange={(v) => patchAudio({ weapons: v })} />
                  <SliderRow label="Enemy Sounds" value={settings.audio.enemies} min={0} max={100} onChange={(v) => patchAudio({ enemies: v })} />
                  <SliderRow label="NPC Sounds" value={settings.audio.npcs} min={0} max={100} onChange={(v) => patchAudio({ npcs: v })} />
                  <SliderRow label="UI Sounds" value={settings.audio.ui} min={0} max={100} onChange={(v) => patchAudio({ ui: v })} />
                  <SliderRow label="Boss Music" value={settings.audio.bossMusic} min={0} max={100} onChange={(v) => patchAudio({ bossMusic: v })} />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Toggle label="Mute When Minimized" value={settings.audio.muteWhenMinimized} onChange={(v) => patchAudio({ muteWhenMinimized: v })} />
                  <Toggle label="Reduce Loud Effects" value={settings.audio.reduceLoudEffects} onChange={(v) => patchAudio({ reduceLoudEffects: v })} />
                  <Toggle label="Randomize Music" value={settings.audio.randomizeMusic} onChange={(v) => patchAudio({ randomizeMusic: v })} />
                </div>
              </div>
            )}

            {tab === 'hud' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold">Interface & HUD</h3>
                  <button
                    type="button"
                    onClick={() => patchHud(createDefaultSettings().hud)}
                    className="rounded-lg border border-[#21334A] bg-[#18263A] px-2.5 py-1 text-xs text-[#AAB8CA] hover:text-white"
                  >
                    Reset All HUD
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <Toggle label="Health Bar" value={settings.hud.showHealth} onChange={(v) => patchHud({ showHealth: v })} />
                  <Toggle label="Mana Bar" value={settings.hud.showMana} onChange={(v) => patchHud({ showMana: v })} />
                  <Toggle label="Minimap" value={settings.hud.showMinimap} onChange={(v) => patchHud({ showMinimap: v })} />
                  <Toggle label="Coordinates" value={settings.hud.showCoordinates} onChange={(v) => patchHud({ showCoordinates: v })} />
                  <Toggle label="Clock" value={settings.hud.showClock} onChange={(v) => patchHud({ showClock: v })} />
                  <Toggle label="FPS Counter" value={settings.hud.showFps} onChange={(v) => patchHud({ showFps: v })} />
                  <Toggle label="Ping Display" value={settings.hud.showPing} onChange={(v) => patchHud({ showPing: v })} />
                  <Toggle label="Boss Health Bar" value={settings.hud.showBossBar} onChange={(v) => patchHud({ showBossBar: v })} />
                  <Toggle label="Damage Numbers" value={settings.hud.showDamageNumbers} onChange={(v) => patchHud({ showDamageNumbers: v })} />
                  <Toggle label="Enemy Health Bars" value={settings.hud.showEnemyHealthBars} onChange={(v) => patchHud({ showEnemyHealthBars: v })} />
                  <Toggle label="Notifications" value={settings.hud.showNotifications} onChange={(v) => patchHud({ showNotifications: v })} />
                  <Toggle label="Hide HUD Temporarily" value={settings.hud.hideHudTemporarily} onChange={(v) => patchHud({ hideHudTemporarily: v })} />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  <SliderRow label="HUD Scale" value={settings.hud.hudScale} min={50} max={150} onChange={(v) => patchHud({ hudScale: v })} />
                  <SliderRow label="Health Opacity" value={settings.hud.healthOpacity} min={10} max={100} onChange={(v) => patchHud({ healthOpacity: v })} />
                  <SliderRow label="Mana Opacity" value={settings.hud.manaOpacity} min={10} max={100} onChange={(v) => patchHud({ manaOpacity: v })} />
                  <SliderRow label="Minimap Opacity" value={settings.hud.minimapOpacity} min={10} max={100} onChange={(v) => patchHud({ minimapOpacity: v })} />
                  <SliderRow label="Joystick Opacity" value={settings.hud.joystickOpacity} min={10} max={100} onChange={(v) => patchHud({ joystickOpacity: v })} />
                  <SliderRow label="Action Button Opacity" value={settings.hud.actionButtonOpacity} min={10} max={100} onChange={(v) => patchHud({ actionButtonOpacity: v })} />
                </div>
              </div>
            )}

            {tab === 'camera' && (
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-sm font-bold">Camera Settings</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Toggle label="Camera Follow Player" value={settings.camera.follow} onChange={(v) => patchCamera({ follow: v })} />
                  <Toggle label="Camera World Boundaries" value={settings.camera.boundaries} onChange={(v) => patchCamera({ boundaries: v })} />
                  <Toggle label="Boss Camera Mode" value={settings.camera.bossCameraMode} onChange={(v) => patchCamera({ bossCameraMode: v })} />
                  <Toggle label="Auto Zoom" value={settings.camera.autoZoom} onChange={(v) => patchCamera({ autoZoom: v })} />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <SliderRow label="Camera Smoothing" value={settings.camera.smoothing} min={0} max={100} unit="" onChange={(v) => patchCamera({ smoothing: v })} />
                  <SliderRow label="Camera Zoom" value={settings.camera.zoomPct} min={50} max={200} onChange={(v) => patchCamera({ zoomPct: v })} />
                  <SliderRow label="Camera Shake" value={settings.camera.shakeIntensity} min={0} max={100} onChange={(v) => patchCamera({ shakeIntensity: v })} />
                  <SliderRow label="Vertical Offset" value={settings.camera.offsetY} min={-90} max={90} unit="px" onChange={(v) => patchCamera({ offsetY: v })} />
                  <SliderRow label="Horizontal Offset" value={settings.camera.offsetX} min={-90} max={90} unit="px" onChange={(v) => patchCamera({ offsetX: v })} />
                </div>
              </div>
            )}

            {tab === 'inventory' && (
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-sm font-bold">Inventory & Gameplay</h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <Toggle label="Auto-Pickup Drops" value={settings.inventory.autoPickup} onChange={(v) => patchInv({ autoPickup: v })} />
                  <Toggle label="Auto-Stack Items" value={settings.inventory.autoStack} onChange={(v) => patchInv({ autoStack: v })} />
                  <Toggle label="Auto-Sort Inventory" value={settings.inventory.autoSort} onChange={(v) => patchInv({ autoSort: v })} />
                  <Toggle label="Quick Heal Button" value={settings.inventory.quickHeal} onChange={(v) => patchInv({ quickHeal: v })} />
                  <Toggle label="Quick Mana Button" value={settings.inventory.quickMana} onChange={(v) => patchInv({ quickMana: v })} />
                  <Toggle label="Item Tooltips" value={settings.inventory.itemTooltips} onChange={(v) => patchInv({ itemTooltips: v })} />
                  <Toggle label="Autosave (60s)" value={settings.gameplay.autosave} onChange={(v) => patchGameplay({ autosave: v })} />
                  <Toggle label="Interaction Prompts" value={settings.gameplay.showInteractionPrompts} onChange={(v) => patchGameplay({ showInteractionPrompts: v })} />
                  <Toggle label="Quest Notifications" value={settings.gameplay.questNotifications} onChange={(v) => patchGameplay({ questNotifications: v })} />
                  <Toggle label="Smart Mining" value={settings.gameplay.smartMining} onChange={(v) => patchGameplay({ smartMining: v })} />
                  <Toggle label="Tutorial Hints" value={settings.gameplay.tutorialHints} onChange={(v) => patchGameplay({ tutorialHints: v })} />
                  <Toggle label="Friendly Fire" value={settings.gameplay.friendlyFire} onChange={(v) => patchGameplay({ friendlyFire: v })} />
                </div>
                <SliderRow label="Item Pickup Radius" value={settings.inventory.pickupRadius} min={32} max={160} unit="px" onChange={(v) => patchInv({ pickupRadius: v })} />
              </div>
            )}

            {tab === 'accessibility' && (
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-sm font-bold">Accessibility</h3>
                <div className="flex flex-wrap gap-1.5">
                  <span className="mr-2 self-center text-xs text-[#AAB8CA]">Colourblind Mode:</span>
                  {(['none', 'deuteranopia', 'protanopia', 'tritanopia'] as ColorblindMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => patchAccess({ colorblindMode: mode })}
                      className={`rounded-lg border px-3 py-1.5 text-xs capitalize ${
                        settings.accessibility.colorblindMode === mode
                          ? 'border-[#66D9E8] bg-[#66D9E8]/20 text-[#66D9E8]'
                          : 'border-[#21334A] bg-[#18263A] text-[#AAB8CA]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Toggle label="High-Contrast UI" value={settings.accessibility.highContrast} onChange={(v) => patchAccess({ highContrast: v })} />
                  <Toggle label="Larger Text" value={settings.accessibility.largerText} onChange={(v) => patchAccess({ largerText: v })} />
                  <Toggle label="Larger Touch Targets" value={settings.accessibility.largerTouchTargets} onChange={(v) => patchAccess({ largerTouchTargets: v })} />
                  <Toggle label="Reduced Flashing" value={settings.accessibility.reducedFlashing} onChange={(v) => patchAccess({ reducedFlashing: v })} />
                  <Toggle label="Reduced Screen Shake" value={settings.accessibility.reducedShake} onChange={(v) => patchAccess({ reducedShake: v })} />
                  <Toggle label="Reduced Motion" value={settings.accessibility.reducedMotion} onChange={(v) => patchAccess({ reducedMotion: v })} />
                  <Toggle label="Subtitles" value={settings.accessibility.subtitles} onChange={(v) => patchAccess({ subtitles: v })} />
                  <Toggle label="Hold-to-Toggle Alternative" value={settings.accessibility.holdToToggle} onChange={(v) => patchAccess({ holdToToggle: v })} />
                </div>
              </div>
            )}

            {tab === 'language' && (
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-sm font-bold">Language & Region</h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => patchLang({ locale: lang.code })}
                      className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        settings.language.locale === lang.code
                          ? 'border-[#66D9E8] bg-[#66D9E8]/18 text-[#F4F6FA]'
                          : 'border-[#21334A] bg-[#18263A] text-[#AAB8CA] hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-semibold">{lang.native}</div>
                      <div className="text-[10px] opacity-75">{lang.label}</div>
                    </button>
                  ))}
                </div>
                <Toggle label="24-Hour Clock" value={settings.language.clock24h} onChange={(v) => patchLang({ clock24h: v })} />
              </div>
            )}

            {tab === 'privacy' && (
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-sm font-bold">Privacy, Profiles & Backup</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Toggle label="Sync Progress to Server" value={settings.privacy.cloudSyncEnabled} onChange={(v) => patchPrivacy({ cloudSyncEnabled: v })} />
                  <Toggle label="Allow Friend Invites" value={settings.privacy.allowFriendInvites} onChange={(v) => patchPrivacy({ allowFriendInvites: v })} />
                  <Toggle label="Show Online Status" value={settings.privacy.showOnlineStatus} onChange={(v) => patchPrivacy({ showOnlineStatus: v })} />
                  <Toggle label="Share Play Stats" value={settings.privacy.sharePlayStats} onChange={(v) => patchPrivacy({ sharePlayStats: v })} />
                </div>

                <div className="mt-2 flex flex-wrap gap-2 rounded-xl border border-[#21334A] bg-[#18263A]/75 p-3">
                  <button
                    type="button"
                    onClick={handleExport}
                    className="flex items-center gap-1.5 rounded-lg bg-[#21334A] px-3 py-2 text-xs font-medium text-[#66D9E8] hover:bg-[#2a405c]"
                  >
                    <Download className="h-4 w-4" /> Export Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-lg bg-[#21334A] px-3 py-2 text-xs font-medium text-[#F4F6FA] hover:bg-[#2a405c]"
                  >
                    <Upload className="h-4 w-4" /> Import Settings
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => handleImportFile(e.target.files?.[0])}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      const d = createDefaultSettings();
                      onChange({ ...settings, graphics: d.graphics });
                      notify('Graphics defaults restored.');
                    }}
                    className="rounded-lg border border-[#21334A] px-3 py-2 text-xs text-[#AAB8CA] hover:text-white"
                  >
                    Reset Graphics
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = createDefaultSettings();
                      onChange({ ...settings, audio: d.audio });
                      notify('Audio defaults restored.');
                    }}
                    className="rounded-lg border border-[#21334A] px-3 py-2 text-xs text-[#AAB8CA] hover:text-white"
                  >
                    Reset Audio
                  </button>

                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="ml-auto rounded-lg border border-[#EF777E]/60 bg-[#EF777E]/12 px-3 py-2 text-xs font-semibold text-[#EF777E] hover:bg-[#EF777E]/22"
                    >
                      {t.resetAll}
                    </button>
                  ) : (
                    <div className="ml-auto flex items-center gap-2">
                      <span className="text-[11px] text-[#F0A65A]">Reset everything?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onChange(createDefaultSettings());
                          setConfirmReset(false);
                          notify('All settings restored to defaults.');
                        }}
                        className="rounded-lg bg-[#EF777E] px-3 py-1.5 text-xs font-bold text-[#101827]"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rounded-lg bg-[#21334A] px-2.5 py-1.5 text-xs text-[#AAB8CA]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-[#21334A] bg-[#131d2e] px-4 py-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#66D9E8] px-5 py-1.5 text-xs font-bold text-[#101827] hover:brightness-110"
          >
            {t.saveAndClose}
          </button>
        </div>
      </div>
    </div>
  );
}
