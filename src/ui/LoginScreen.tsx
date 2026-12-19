import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Mail, UserCheck } from 'lucide-react';
import type { LocalAccount } from '../systems/profileStore';

interface LoginScreenProps {
  existingAccounts: LocalAccount[];
  onEmailSignIn: (email: string, displayName?: string) => void;
  onGuestSignIn: () => void;
  onPickAccount: (account: LocalAccount) => void;
}

export function LoginScreen({
  existingAccounts,
  onEmailSignIn,
  onGuestSignIn,
  onPickAccount,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const bgRef = useRef<HTMLCanvasElement | null>(null);

  // Subtle living parallax Realamora landscape behind login panel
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

    const draw = (now: number) => {
      const t = now / 1000;
      const w = canvas.width;
      const h = canvas.height;
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0f172a');
      sky.addColorStop(0.5, '#1e3a5f');
      sky.addColorStop(1, '#312e81');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Gentle stars
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 173) % w);
        const sy = ((i * 89) % Math.max(100, h * 0.55));
        const twinkle = 0.4 + Math.sin(t * 2.2 + i) * 0.35;
        ctx.fillStyle = `rgba(255,248,220,${twinkle.toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 2);
      }

      // Moon halo
      const mx = w * 0.76;
      const my = h * 0.22;
      const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
      halo.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
      halo.addColorStop(0.3, 'rgba(254, 240, 138, 0.22)');
      halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, 90, 0, Math.PI * 2);
      ctx.fill();

      // Parallax ridges
      const drawRidge = (baseY: number, amp: number, freq: number, speed: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + 24; x += 24) {
          const y = baseY + Math.sin((x + t * speed) * freq) * amp + Math.cos((x + t * speed * 0.5) * freq * 2.1) * (amp * 0.35);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      };
      drawRidge(h * 0.65, 34, 0.005, 6, '#1e293b');
      drawRidge(h * 0.76, 22, 0.008, 12, '#0f172a');

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@')) {
      setError('Enter a valid Gmail or email address.');
      return;
    }
    setError('');
    onEmailSignIn(cleaned, displayName);
  };

  return (
    <div className="mobile-scroll safe-top safe-bottom safe-x fixed inset-0 bg-[#0b1017] text-slate-100">
      <canvas ref={bgRef} className="pointer-events-none fixed inset-0 h-full w-full" />
      <div className="relative z-10 flex min-h-full w-full flex-col items-center p-4">
        <div className="my-auto w-full max-w-md shrink-0 rounded-xl border border-slate-700/80 bg-[#0d131c]/90 p-5 shadow-2xl backdrop-blur-md sm:p-6">
        <div className="mb-5 text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">Realamor</h1>
          <p className="mt-1 text-xs text-slate-400">
            Explore 10 biomes, craft gear, customize heroes, and delve into the Underworld.
          </p>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <div>
            <label htmlFor="realamora-email" className="mb-1 block text-xs font-medium text-slate-300">
              Gmail / Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="realamora-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full rounded-md border border-slate-700 bg-slate-950/90 py-2.5 pr-3 pl-9 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label htmlFor="realamora-display" className="mb-1 block text-xs font-medium text-slate-300">
              Player Name <span className="text-slate-500">(optional)</span>
            </label>
            <input
              id="realamora-display"
              type="text"
              maxLength={20}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Alex"
              className="w-full rounded-md border border-slate-700 bg-slate-950/90 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-md bg-amber-500 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
          >
            Continue with Email
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <button
          type="button"
          onClick={onGuestSignIn}
          className="mt-2.5 w-full rounded-md border border-slate-700 bg-slate-900/70 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
        >
          Play as Guest
        </button>

        {existingAccounts.length > 0 && (
          <div className="mt-5 border-t border-slate-800 pt-4">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Recent Profiles
            </div>
            <div className="flex flex-col gap-1.5">
              {existingAccounts.slice(0, 3).map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => onPickAccount(acc)}
                  className="flex items-center justify-between rounded-md border border-slate-800 bg-slate-950/60 px-3 py-2 text-left text-xs transition-colors hover:border-amber-400/60"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-white">{acc.displayName}</div>
                      <div className="truncate text-[10px] text-slate-400">{acc.email}</div>
                    </div>
                  </div>
                  <span className="text-[10px] text-amber-300">Resume</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="mt-4 text-center text-[10px] text-slate-500">
          Profiles, characters, and worlds are stored locally in this browser.
        </p>
        </div>
      </div>
    </div>
  );
}
