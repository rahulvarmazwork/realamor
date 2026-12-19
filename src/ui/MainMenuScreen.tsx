import { useEffect, useRef } from 'react';
import {
  CircleUser,
  Gamepad2,
  LogOut,
  ScrollText,
  Settings,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { PROFILE_AVATARS } from '../data/quests';
import type { VeyloriaSettings } from '../data/settings';
import { getTranslations } from '../systems/i18n';
import type { OnlineUser } from '../systems/onlineClient';

interface MainMenuScreenProps {
  user: OnlineUser;
  settings: VeyloriaSettings;
  onPlaySolo: () => void;
  onPlayOnline: () => void;
  onOpenFriends: () => void;
  onOpenAchievements: () => void;
  onOpenMissions: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

export function MainMenuScreen({
  user,
  settings,
  onPlaySolo,
  onPlayOnline,
  onOpenFriends,
  onOpenAchievements,
  onOpenMissions,
  onOpenProfile,
  onOpenSettings,
  onSignOut,
}: MainMenuScreenProps) {
  const t = getTranslations(settings.language.locale);
  const bgRef = useRef<HTMLCanvasElement | null>(null);
  const avatar = PROFILE_AVATARS.find((a) => a.id === user.avatarId) ?? PROFILE_AVATARS[0];
  const pendingCount = user.incomingRequests.length + user.notifications.filter((n) => !n.read).length;

  // Original panoramic sunset voxel castle & forest lake canvas
  useEffect(() => {
    const canvas = bgRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const drawBlockTree = (x: number, baseY: number, h: number, leafColor: string, leafShade: string) => {
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(x - 5, baseY - h, 10, h);
      ctx.fillStyle = leafShade;
      ctx.fillRect(x - 22, baseY - h - 22, 44, 24);
      ctx.fillStyle = leafColor;
      ctx.fillRect(x - 20, baseY - h - 26, 40, 18);
      ctx.fillRect(x - 12, baseY - h - 38, 24, 14);
    };

    const draw = (now: number) => {
      const time = now / 1000;
      const w = canvas.width;
      const h = canvas.height;

      // Warm golden-hour to lavender sunset sky (matching reference palette)
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      sky.addColorStop(0, '#5a63b3');
      sky.addColorStop(0.32, '#9c7eb8');
      sky.addColorStop(0.62, '#ef9c73');
      sky.addColorStop(0.88, '#ffd278');
      sky.addColorStop(1, '#fff1b5');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Blocky sunset sun on the left horizon
      const sunX = w * 0.14;
      const sunY = h * 0.56;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 180);
      sunGlow.addColorStop(0, 'rgba(255, 248, 200, 0.95)');
      sunGlow.addColorStop(0.3, 'rgba(255, 200, 110, 0.45)');
      sunGlow.addColorStop(1, 'rgba(255, 170, 90, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(sunX - 180, sunY - 180, 360, 360);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(sunX - 30, sunY - 30, 60, 60);

      // Soft puffy blocky sunset clouds
      for (let i = 0; i < 7; i++) {
        const speed = 6 + (i % 3) * 3;
        const cw = 90 + (i % 4) * 36;
        const cx = ((i * 290 + time * speed) % (w + cw * 2)) - cw;
        const cy = h * (0.09 + (i % 3) * 0.085);
        // Bottom warm shadow face
        ctx.fillStyle = 'rgba(202, 146, 152, 0.72)';
        ctx.fillRect(cx, cy + 12, cw, 16);
        // Top lit face
        ctx.fillStyle = 'rgba(255, 236, 226, 0.86)';
        ctx.fillRect(cx, cy, cw, 14);
        ctx.fillRect(cx + cw * 0.22, cy - 10, cw * 0.5, 12);
      }

      // Distant lavender mountains
      ctx.fillStyle = '#6c5a8a';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.68);
      for (let x = 0; x <= w; x += 44) {
        ctx.lineTo(x, h * 0.58 + Math.sin(x * 0.0055) * 26 + Math.cos(x * 0.015) * 14);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Right hillside with sunlit voxel castle & warm lantern windows
      const hillX = w * 0.78;
      const hillY = h * 0.58;
      ctx.fillStyle = '#3b4a3f';
      ctx.fillRect(hillX - 180, hillY + 24, 360, h);
      ctx.fillStyle = '#536e42';
      ctx.fillRect(hillX - 150, hillY + 12, 300, 20);
      ctx.fillStyle = '#6aa14b';
      ctx.fillRect(hillX - 120, hillY + 2, 240, 14);

      // Castle keep & towers
      const drawTower = (tx: number, ty: number, tw: number, th: number) => {
        ctx.fillStyle = '#4c4654';
        ctx.fillRect(tx, ty - th, tw, th);
        ctx.fillStyle = '#655d6e';
        ctx.fillRect(tx, ty - th, Math.round(tw * 0.55), th);
        // Battlements
        for (let bx = 0; bx < tw; bx += 10) {
          ctx.fillStyle = '#5a5263';
          ctx.fillRect(tx + bx, ty - th - 8, 6, 8);
        }
        // Steep roof turret
        ctx.fillStyle = '#363244';
        ctx.beginPath();
        ctx.moveTo(tx - 4, ty - th - 6);
        ctx.lineTo(tx + tw / 2, ty - th - 26);
        ctx.lineTo(tx + tw + 4, ty - th - 6);
        ctx.closePath();
        ctx.fill();
      };
      drawTower(hillX - 66, hillY + 6, 26, 78);
      drawTower(hillX - 24, hillY + 6, 48, 108);
      drawTower(hillX + 38, hillY + 6, 28, 86);
      ctx.fillStyle = '#4c4654';
      ctx.fillRect(hillX - 44, hillY - 52, 88, 58);

      // Glowing amber castle windows
      for (let wy = 0; wy < 3; wy++) {
        for (let wx = -2; wx <= 2; wx++) {
          const glow = 0.75 + Math.sin(time * 2.2 + wx + wy) * 0.2;
          ctx.fillStyle = `rgba(255, 208, 105, ${glow})`;
          ctx.fillRect(hillX + wx * 16 - 3, hillY - 82 + wy * 22, 6, 8);
        }
      }

      // Shimmering lake reflection
      const lakeY = h * 0.71;
      const lakeGrad = ctx.createLinearGradient(0, lakeY, 0, h);
      lakeGrad.addColorStop(0, '#4f6aa8');
      lakeGrad.addColorStop(0.5, '#33528c');
      lakeGrad.addColorStop(1, '#203661');
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(0, lakeY, w, h - lakeY);

      // Golden water ripples
      for (let r = 0; r < 14; r++) {
        const ry = lakeY + 12 + r * ((h - lakeY) / 14);
        const rw = 40 + (r % 5) * 32;
        const rx = sunX - rw / 2 + Math.sin(time * 1.4 + r) * 26;
        ctx.fillStyle = `rgba(255, 224, 140, ${0.32 - r * 0.015})`;
        ctx.fillRect(rx, ry, rw, 4);
      }

      // Foreground lush stepped meadow banks + voxel trees
      ctx.fillStyle = '#2d4a26';
      ctx.fillRect(0, h * 0.67, w * 0.28, h);
      ctx.fillStyle = '#4e8a38';
      ctx.fillRect(0, h * 0.67, w * 0.28, 14);
      ctx.fillStyle = '#6abf48';
      ctx.fillRect(0, h * 0.67, w * 0.24, 7);

      ctx.fillStyle = '#284023';
      ctx.fillRect(w * 0.76, h * 0.78, w * 0.24, h);
      ctx.fillStyle = '#4c8537';
      ctx.fillRect(w * 0.76, h * 0.78, w * 0.24, 12);

      drawBlockTree(w * 0.06, h * 0.67, 46, '#64ba46', '#3e7f2b');
      drawBlockTree(w * 0.14, h * 0.68, 34, '#56a83c', '#336b22');
      drawBlockTree(w * 0.86, h * 0.79, 52, '#5cb241', '#387427');
      drawBlockTree(w * 0.94, h * 0.80, 38, '#73cc52', '#448a2f');

      // Warm floating fireflies / lanterns
      for (let f = 0; f < 22; f++) {
        const fx = ((f * 157 + time * 10 * (f % 2 ? 1 : -0.6)) % w + w) % w;
        const fy = h * 0.35 + ((f * 83) % (h * 0.55)) + Math.sin(time * 2 + f) * 10;
        const alpha = 0.35 + Math.sin(time * 3.1 + f * 1.3) * 0.35;
        ctx.fillStyle = `rgba(255, 224, 118, ${alpha})`;
        ctx.fillRect(fx, fy, 4, 4);
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="mobile-scroll safe-top safe-bottom safe-x fixed inset-0 bg-[#2b3759] text-white">
      <canvas ref={bgRef} className="pointer-events-none fixed inset-0 h-full w-full" aria-hidden="true" />

      {/* Top player profile strip */}
      <div className="safe-top safe-x fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 bg-gradient-to-b from-[#17213d]/85 via-[#17213d]/45 to-transparent px-3 py-2 sm:px-4 sm:py-3">
        <button
          type="button"
          onClick={onOpenProfile}
          className="clay-btn clay-hud-dock flex min-w-0 items-center gap-2.5 px-2.5 py-1.5 text-left sm:gap-3 sm:px-3 sm:py-2"
        >
          <div
            style={{ backgroundColor: avatar.bg }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-white/40 text-base shadow-inner sm:h-10 sm:w-10 sm:text-lg"
          >
            <span style={{ color: avatar.accent }}>{avatar.symbol}</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-display text-xs font-bold text-white sm:gap-2 sm:text-sm">
              <span className="truncate">{user.username}</span>
              {user.isGuest && (
                <span className="shrink-0 text-[10px] font-semibold text-amber-300 sm:text-[11px]">Guest</span>
              )}
            </div>
            <div className="font-mono-num truncate text-[10px] text-slate-300 sm:text-[11px]">
              Lv.{user.level} · {user.coins}g · {user.friendCode}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="clay-btn clay-btn-stone flex shrink-0 items-center gap-1.5 px-3 py-2 text-xs font-bold sm:px-3.5"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">{t.signOut}</span>
        </button>
      </div>

      {/* Scrollable menu body */}
      <div className="relative z-10 flex min-h-full w-full flex-col items-center px-4 pt-20 pb-8 sm:pt-24 sm:pb-10">
        {/* Classic stacked title menu layout (inspired by reference image 3) */}
        <div className="my-auto flex w-full max-w-md shrink-0 flex-col items-center">
          {/* Chunky 3D-extruded logo */}
          <div className="clay-float mb-5 text-center sm:mb-8">
          <div className="inline-flex items-center gap-3">
            <svg width="52" height="52" viewBox="0 0 44 44" aria-hidden="true" className="drop-shadow-[0_8px_14px_rgba(0,0,0,0.5)]">
              <rect x="4" y="8" width="36" height="32" rx="8" fill="#8b5a2b" stroke="#4f2f16" strokeWidth="3" />
              <rect x="4" y="6" width="36" height="15" rx="7" fill="#63d14b" stroke="#25611f" strokeWidth="3" />
              <rect x="9" y="10" width="12" height="4" rx="2" fill="#a8f58a" opacity="0.7" />
              <rect x="11" y="21" width="6" height="5" rx="2" fill="#63d14b" />
              <rect x="27" y="20" width="7" height="6" rx="2" fill="#63d14b" />
            </svg>
            <h1 className="font-display clay-title-3d text-5xl font-bold sm:text-6xl">
              REALAMOR
            </h1>
          </div>
          <p className="mt-2 text-sm font-bold text-amber-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]">
            Build, Explore & Survive Together
          </p>
        </div>

        {/* Stacked primary wide clay buttons */}
        <div className="flex w-full flex-col gap-3">
          <button
            type="button"
            onClick={onPlaySolo}
            className="clay-btn clay-btn-grass flex h-14 w-full items-center justify-center gap-3 font-display text-lg font-bold tracking-wide"
          >
            <Gamepad2 className="h-5 w-5" />
            {t.playSolo}
          </button>

          <button
            type="button"
            onClick={onPlayOnline}
            className="clay-btn clay-btn-sky flex h-14 w-full items-center justify-center gap-3 font-display text-lg font-bold tracking-wide"
          >
            <Users className="h-5 w-5" />
            {t.playOnline}
          </button>

          <button
            type="button"
            onClick={onOpenFriends}
            className="clay-btn clay-btn-berry relative flex h-14 w-full items-center justify-center gap-3 font-display text-lg font-bold tracking-wide"
          >
            <UserPlus className="h-5 w-5" />
            <span>{t.friends}</span>
            <span className="font-mono-num text-xs font-semibold opacity-90">
              · {user.friends.length}
            </span>
            {pendingCount > 0 && (
              <span className="absolute right-4 rounded-full bg-amber-300 px-2 py-0.5 font-mono-num text-[11px] font-bold text-stone-900 shadow">
                {pendingCount}
              </span>
            )}
          </button>

          {/* Secondary compact clay button row (Options / Quests / Trophies / Profile) */}
          <div className="mt-1 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenSettings}
              className="clay-btn clay-btn-stone flex h-12 items-center justify-center gap-2 font-display text-sm font-bold"
            >
              <Settings className="h-4 w-4" />
              {t.settings}
            </button>
            <button
              type="button"
              onClick={onOpenMissions}
              className="clay-btn clay-btn-wood flex h-12 items-center justify-center gap-2 font-display text-sm font-bold"
            >
              <ScrollText className="h-4 w-4" />
              {t.missions}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenAchievements}
              className="clay-btn clay-btn-gold flex h-11 items-center justify-center gap-2 font-display text-sm font-bold"
            >
              <Trophy className="h-4 w-4" />
              {t.achievements}
              <span className="font-mono-num text-xs opacity-80">({user.achievements.length})</span>
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              className="clay-btn clay-btn-stone flex h-11 items-center justify-center gap-2 font-display text-sm font-bold"
            >
              <CircleUser className="h-4 w-4" />
              {t.profile}
            </button>
          </div>
        </div>
      </div>

        {/* Non-overlapping footer caption inside scroll flow */}
        <div className="mt-6 flex w-full max-w-md shrink-0 flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]">
          <span>Realamor Sandbox Edition</span>
          <span className="font-mono-num font-semibold">Up to 5 players per realm</span>
        </div>
      </div>
    </div>
  );
}
