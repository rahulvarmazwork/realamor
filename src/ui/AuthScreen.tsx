import { useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldAlert, Timer, UserCheck, UserCircle, UserPlus } from 'lucide-react';
import { PROFILE_AVATARS } from '../data/quests';
import { ApiError, onlineClient, type OnlineUser } from '../systems/onlineClient';

interface AuthScreenProps {
  onAuthenticated: (user: OnlineUser) => void;
}

type AuthMode = 'choose' | 'guest' | 'register' | 'login';

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('choose');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dob, setDob] = useState('');
  const [avatarId, setAvatarId] = useState<string>('knight');
  const [terms, setTerms] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [lockoutSec, setLockoutSec] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const MAX_ATTEMPTS = 5;
  const isLocked = lockoutSec > 0;

  useEffect(() => {
    if (!isLocked) return;
    const timer = window.setInterval(() => {
      setLockoutSec((prev) => {
        if (prev <= 1) {
          setAttemptsLeft(null);
          setError('');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isLocked]);

  const trimmedName = username.trim();
  const isNameValid = /^[A-Za-z0-9_ -]{2,20}$/.test(trimmedName);

  const handleGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isNameValid) {
      setError('Please choose a player name (2–20 letters, numbers, spaces, _ or -) before entering.');
      return;
    }
    setBusy(true);
    try {
      const user = await onlineClient.continueAsGuest(trimmedName, avatarId);
      onAuthenticated(user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!terms) {
      setError('Please accept the terms and privacy notice.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const user = await onlineClient.register({
        username,
        email,
        password,
        avatarId,
        dob,
      });
      onAuthenticated(user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSec > 0) return;
    setError('');
    setBusy(true);
    try {
      const user = await onlineClient.login(email, password);
      setAttemptsLeft(null);
      setLockoutSec(0);
      onAuthenticated(user);
    } catch (err) {
      if (err instanceof ApiError) {
        if (typeof err.retryAfterSec === 'number' && err.retryAfterSec > 0) {
          setLockoutSec(err.retryAfterSec);
          setAttemptsLeft(0);
        } else if (typeof err.attemptsRemaining === 'number') {
          setAttemptsLeft(err.attemptsRemaining);
        }
      }
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="mobile-scroll safe-top safe-bottom safe-x fixed inset-0 text-slate-900"
      style={{
        background: 'linear-gradient(180deg, #5eaef2 0%, #8cd4f5 42%, #7cc45e 75%, #4d7e36 100%)',
      }}
    >
      {/* Attached sunlit voxel meadow backdrop with gentle pan & fallback */}
      {!bgFailed && (
        <img
          src="/assets/aistudio/images__2__f0c21e04.jfif"
          alt="Sunlit voxel meadow world"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="meadow-pan pointer-events-none fixed inset-0 h-full w-full object-cover"
        />
      )}

      {/* Measured atmospheric scrim for crisp contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#173052]/40 via-[#10243d]/30 to-[#0e1a2b]/65"
      />

      <div className="relative z-10 flex min-h-full w-full flex-col items-center p-3 py-6 sm:p-6">
        <div className="my-auto flex w-full shrink-0 flex-col items-center">
          {/* Floating carved-stone REALAMOR logo */}
          <div className="clay-float mb-4 shrink-0 text-center sm:mb-6">
            <div className="mx-auto inline-flex items-center gap-2.5 sm:gap-3">
              {/* Original miniature grass-block clay emblem */}
              <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true" className="shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] sm:h-11 sm:w-11">
                <rect x="4" y="8" width="36" height="32" rx="8" fill="#8b5a2b" stroke="#4f2f16" strokeWidth="3" />
                <rect x="4" y="6" width="36" height="15" rx="7" fill="#63d14b" stroke="#25611f" strokeWidth="3" />
                <rect x="9" y="10" width="12" height="4" rx="2" fill="#a8f58a" opacity="0.7" />
                <rect x="11" y="21" width="6" height="5" rx="2" fill="#63d14b" />
                <rect x="27" y="20" width="7" height="6" rx="2" fill="#63d14b" />
              </svg>
              <h1 className="font-display clay-title-3d text-4xl font-bold tracking-wider sm:text-6xl">
                REALAMOR
              </h1>
            </div>
            <p className="mt-1.5 text-xs font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)] sm:mt-2 sm:text-sm">
              Explore · Build · Craft · Play with Friends
            </p>
          </div>

          {/* Plump claymorphic welcome card */}
          <div className="clay-panel-stone w-full max-w-md shrink-0 p-4 sm:p-6">
        <div className="mb-4 text-center">
          <h2 className="font-display text-xl font-bold text-stone-800">
            {mode === 'choose' && 'Choose How to Play'}
            {mode === 'guest' && 'Quick Guest Entry'}
            {mode === 'register' && 'Create Your Account'}
            {mode === 'login' && 'Welcome Back'}
          </h2>
          <p className="mt-0.5 text-xs font-semibold text-stone-600">
            {mode === 'choose' && 'Jump in solo or join 5-player realms'}
            {mode === 'guest' && 'Upgrade to a full account anytime inside Profile'}
            {mode === 'register' && 'Save your friend code, badges, and progress'}
            {mode === 'login' && 'Sign in with your username or email'}
          </p>
        </div>

        {mode === 'login' && lockoutSec > 0 ? (
          <div className="mb-3 rounded-xl border-2 border-rose-700/60 bg-rose-100 p-3 text-rose-900 shadow-inner">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-700" />
                Account Temporarily Locked
              </span>
              <span className="font-mono-num inline-flex items-center gap-1 rounded-lg bg-rose-700 px-2 py-0.5 text-[11px] font-bold text-white">
                <Timer className="h-3 w-3" />
                {lockoutSec}s
              </span>
            </div>
            <p className="mt-1 text-[11px] font-semibold text-rose-800">
              5 wrong passwords entered. Please wait {lockoutSec} second{lockoutSec === 1 ? '' : 's'} before trying again.
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-rose-300/70">
              <div
                className="h-full rounded-full bg-rose-700 transition-[width] duration-1000 ease-linear"
                style={{ width: `${Math.max(0, Math.min(100, (lockoutSec / 30) * 100))}%` }}
              />
            </div>
          </div>
        ) : (
          error && (
            <div className="mb-3 rounded-xl border-2 border-rose-700/40 bg-rose-100 px-3 py-2 text-xs font-bold text-rose-800">
              {error}
            </div>
          )
        )}

        {mode === 'choose' && (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => { setError(''); setMode('guest'); }}
              className="clay-btn clay-btn-grass flex items-center justify-between px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-3">
                <UserCircle className="h-6 w-6 shrink-0" />
                <div>
                  <div className="font-display text-base font-bold leading-tight">
                    Play as Guest
                  </div>
                  <div className="text-[11px] font-semibold opacity-90">
                    Start building in one tap
                  </div>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => { setError(''); setMode('register'); }}
              className="clay-btn clay-btn-sky flex items-center justify-between px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-3">
                <UserPlus className="h-6 w-6 shrink-0" />
                <div>
                  <div className="font-display text-base font-bold leading-tight">
                    Create Account
                  </div>
                  <div className="text-[11px] font-semibold opacity-90">
                    Permanent profile and RM- friend code
                  </div>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => { setError(''); setMode('login'); }}
              className="clay-btn clay-btn-gold flex items-center justify-between px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-3">
                <UserCheck className="h-6 w-6 shrink-0" />
                <div>
                  <div className="font-display text-base font-bold leading-tight">
                    Sign In
                  </div>
                  <div className="text-[11px] font-semibold opacity-85">
                    Return with username or email
                  </div>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </button>
          </div>
        )}

        {mode === 'guest' && (
          <form onSubmit={handleGuest} className="flex flex-col gap-3">
            <div>
              <input
                type="text"
                required
                minLength={2}
                maxLength={20}
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Choose player name (required)"
                className="clay-inset-stone w-full px-3.5 py-2.5 text-sm font-bold text-stone-800 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {!isNameValid && (
                <p className="mt-1 text-[11px] font-semibold text-stone-600">
                  Enter a name (2–20 characters) to continue.
                </p>
              )}
            </div>
            <div>
              <div className="mb-1.5 text-xs font-bold text-stone-700">Pick an Avatar</div>
              <div className="grid grid-cols-6 gap-2">
                {PROFILE_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    style={{ backgroundColor: av.bg }}
                    className={`clay-btn flex h-11 items-center justify-center rounded-xl border-2 text-lg ${
                      avatarId === av.id
                        ? 'scale-105 border-amber-400 shadow-[0_0_0_2px_#78350f,0_6px_10px_rgba(0,0,0,0.3)]'
                        : 'border-stone-700/60 opacity-85 hover:opacity-100'
                    }`}
                    title={av.label}
                  >
                    <span style={{ color: av.accent }}>{av.symbol}</span>
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={busy || !isNameValid}
              className="clay-btn clay-btn-grass py-3 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? 'Entering World…' : 'Enter World'}
            </button>
            <button
              type="button"
              onClick={() => setMode('choose')}
              className="py-1 text-xs font-bold text-stone-600 hover:text-stone-900"
            >
              Back
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="flex flex-col gap-2.5">
            <input
              type="text"
              required
              maxLength={20}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username (2–20 chars)"
              className="clay-inset-stone w-full px-3.5 py-2 text-sm font-bold text-stone-800 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <div className="relative">
              <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-stone-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="clay-inset-stone w-full py-2 pr-3 pl-9 text-sm font-bold text-stone-800 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (6+)"
                className="clay-inset-stone w-full px-3 py-2 text-sm font-bold text-stone-800 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm"
                className="clay-inset-stone w-full px-3 py-2 text-sm font-bold text-stone-800 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="flex items-center gap-1 self-end text-[11px] font-bold text-stone-600 hover:text-stone-900"
            >
              {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPassword ? 'Hide passwords' : 'Show passwords'}
            </button>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="clay-inset-stone w-full px-3 py-2 text-xs font-bold text-stone-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <div className="grid grid-cols-6 gap-1.5">
              {PROFILE_AVATARS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  style={{ backgroundColor: av.bg }}
                  className={`clay-btn flex h-9 items-center justify-center rounded-xl border-2 text-base ${
                    avatarId === av.id
                      ? 'scale-105 border-amber-400 shadow-[0_0_0_2px_#78350f]'
                      : 'border-stone-700/60 opacity-85'
                  }`}
                  title={av.label}
                >
                  <span style={{ color: av.accent }}>{av.symbol}</span>
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-700">
              <input
                type="checkbox"
                checked={terms}
                onChange={(e) => setTerms(e.target.checked)}
                className="h-4 w-4 accent-sky-600"
              />
              I accept the terms and privacy notice.
            </label>
            <button
              type="submit"
              disabled={busy}
              className="clay-btn clay-btn-sky py-2.5 font-display text-base font-bold disabled:opacity-50"
            >
              {busy ? 'Creating Account…' : 'Create Account'}
            </button>
            <button
              type="button"
              onClick={() => setMode('choose')}
              className="py-1 text-xs font-bold text-stone-600 hover:text-stone-900"
            >
              Back
            </button>
          </form>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <div className="relative">
              <Mail className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-stone-500" />
              <input
                type="text"
                required
                disabled={lockoutSec > 0}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Username or email"
                autoComplete="username"
                className="clay-inset-stone w-full py-2.5 pr-3 pl-9 text-sm font-bold text-stone-800 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-60"
              />
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-stone-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                disabled={lockoutSec > 0}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoComplete="current-password"
                className="clay-inset-stone w-full py-2.5 pr-10 pl-9 text-sm font-bold text-stone-800 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-2.5 right-2.5 rounded p-0.5 text-stone-600 hover:text-stone-900"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {attemptsLeft !== null && attemptsLeft > 0 && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-amber-900/10 px-2.5 py-1.5 text-[11px] font-bold text-stone-700">
                <span>Attempts left: {attemptsLeft}/{MAX_ATTEMPTS}</span>
                <div className="flex items-center gap-1" aria-hidden="true">
                  {Array.from({ length: MAX_ATTEMPTS }).map((_, i) => {
                    const used = i < MAX_ATTEMPTS - attemptsLeft;
                    return (
                      <span
                        key={i}
                        className={`h-2.5 w-2.5 rounded-full border border-stone-600/50 transition-colors ${
                          used ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy || lockoutSec > 0}
              className="clay-btn clay-btn-gold py-2.5 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {lockoutSec > 0
                ? `Locked · Try again in ${lockoutSec}s`
                : busy
                  ? 'Signing In…'
                  : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => { setError(''); setMode('choose'); }}
              className="py-1 text-xs font-bold text-stone-600 hover:text-stone-900"
            >
              Back
            </button>
          </form>
        )}
          </div>
        </div>
      </div>
    </div>
  );
}
