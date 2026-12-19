import { useEffect, useState } from 'react';
import { Award, Medal, ShieldCheck, X } from 'lucide-react';
import { BADGE_DEFS, PROFILE_AVATARS, PROFILE_BACKGROUNDS, PROFILE_TITLES } from '../data/quests';
import { onlineClient, type LeaderboardEntry, type OnlineUser, type PrivacyLevel } from '../systems/onlineClient';

interface ProfileModalProps {
  user: OnlineUser;
  onUserUpdated: (user: OnlineUser) => void;
  onClose: () => void;
}

export function ProfileModal({ user, onUserUpdated, onClose }: ProfileModalProps) {
  const [tab, setTab] = useState<'profile' | 'upgrade' | 'leaderboard'>('profile');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [upName, setUpName] = useState(user.username);
  const [upEmail, setUpEmail] = useState('');
  const [upPass, setUpPass] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (tab === 'leaderboard') {
      void onlineClient.getLeaderboard().then(setLeaderboard).catch(() => setLeaderboard([]));
    }
  }, [tab]);

  const avatar = PROFILE_AVATARS.find((a) => a.id === user.avatarId) ?? PROFILE_AVATARS[0];
  const bg = PROFILE_BACKGROUNDS.find((b) => b.id === user.profileBg) ?? PROFILE_BACKGROUNDS[0];

  const savePatch = async (patch: Parameters<typeof onlineClient.updateProfile>[0]) => {
    try {
      const updated = await onlineClient.updateProfile(patch);
      onUserUpdated(updated);
      setMsg('Profile saved.');
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const handleUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const updated = await onlineClient.upgradeGuest({
        username: upName,
        email: upEmail,
        password: upPass,
      });
      onUserUpdated(updated);
      setMsg('Guest account upgraded! All progress, badges, and achievements are preserved.');
      setTab('profile');
    } catch (e2) {
      setErr((e2 as Error).message);
    }
  };

  return (
    <div className="safe-top safe-bottom safe-x fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="clay-panel-dark flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden text-[#F4F6FA]">
        {/* Banner */}
        <div style={{ background: bg.css }} className="relative flex items-center justify-between border-b border-[#21334A] px-5 py-4">
          <div className="flex items-center gap-3.5">
            <div style={{ backgroundColor: avatar.bg }} className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-[#66D9E8]/70 text-2xl shadow-lg">
              <span style={{ color: avatar.accent }}>{avatar.symbol}</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold">{user.username}</h2>
                {user.isGuest && (
                  <span className="rounded bg-[#F0A65A]/25 px-2 py-0.5 text-[10px] font-bold text-[#F0A65A]">GUEST</span>
                )}
              </div>
              <div className="text-xs text-[#F4C76B]">{user.title} · Lv.{user.level} ({user.xp} XP)</div>
              <div className="font-mono-num text-[10px] text-[#AAB8CA]">Friend Code: {user.friendCode}</div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg bg-black/30 p-1.5 text-white hover:bg-black/50">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-1 border-b border-[#21334A] bg-[#131d2e] px-3 py-2">
          <button type="button" onClick={() => setTab('profile')} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${tab === 'profile' ? 'bg-[#66D9E8] text-[#101827] font-semibold' : 'text-[#AAB8CA]'}`}>
            Profile & Badges
          </button>
          {user.isGuest && (
            <button type="button" onClick={() => setTab('upgrade')} className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium ${tab === 'upgrade' ? 'bg-[#F0A65A] text-[#101827] font-semibold' : 'text-[#F0A65A]'}`}>
              <ShieldCheck className="h-3.5 w-3.5" /> Upgrade Guest
            </button>
          )}
          <button type="button" onClick={() => setTab('leaderboard')} className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium ${tab === 'leaderboard' ? 'bg-[#F4C76B] text-[#101827] font-semibold' : 'text-[#AAB8CA]'}`}>
            <Medal className="h-3.5 w-3.5" /> Leaderboard
          </button>
        </div>

        <div className="veyloria-scroll mobile-scroll min-h-0 flex-1 p-3.5 pb-6 sm:p-4">
          {err && <div className="mb-3 rounded-lg border border-[#EF777E]/60 bg-[#EF777E]/15 px-3 py-2 text-xs text-[#EF777E]">{err}</div>}
          {msg && <div className="mb-3 rounded-lg border border-[#57C995]/60 bg-[#57C995]/15 px-3 py-2 text-xs text-[#57C995]">{msg}</div>}

          {tab === 'profile' && (
            <div className="flex flex-col gap-4">
              {/* Stats grid */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ['Tiles Mined', user.stats.tilesMined],
                  ['Enemies Defeated', user.stats.enemiesKilled],
                  ['Bosses Slain', user.stats.bossesDefeated],
                  ['Achievements', user.achievements.length],
                  ['Worlds Explored', user.stats.worldsExplored],
                  ['Quests Claimed', user.claimedQuests.length],
                  ['Playtime', `${Math.floor(user.stats.playtimeSec / 60)}m`],
                  ['Coins', `${user.coins}g`],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-xl border border-[#21334A] bg-[#18263A]/80 p-2.5">
                    <div className="text-[10px] text-[#AAB8CA]">{label}</div>
                    <div className="font-mono-num text-sm font-bold text-[#F4F6FA]">{val}</div>
                  </div>
                ))}
              </div>

              {/* Status & Privacy */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#21334A] bg-[#18263A]/70 p-3">
                  <div className="mb-2 text-[11px] font-semibold text-[#AAB8CA]">Online Status</div>
                  <div className="flex gap-1.5">
                    {(['online', 'away', 'dnd'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => void savePatch({ statusPref: s })}
                        className={`flex-1 rounded-lg py-1.5 text-[11px] font-medium capitalize ${
                          user.statusPref === s ? 'bg-[#66D9E8] text-[#101827] font-bold' : 'bg-[#21334A] text-[#AAB8CA]'
                        }`}
                      >
                        {s === 'dnd' ? 'DND' : s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-[#21334A] bg-[#18263A]/70 p-3">
                  <div className="mb-2 text-[11px] font-semibold text-[#AAB8CA]">Profile Visibility</div>
                  <div className="flex gap-1.5">
                    {(['public', 'friends', 'private'] as PrivacyLevel[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => void savePatch({ privacy: p })}
                        className={`flex-1 rounded-lg py-1.5 text-[11px] font-medium capitalize ${
                          user.privacy === p ? 'bg-[#A78BFA] text-[#101827] font-bold' : 'bg-[#21334A] text-[#AAB8CA]'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Avatar & Background & Title */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#21334A] bg-[#18263A]/70 p-3">
                  <div className="mb-2 text-[11px] font-semibold text-[#AAB8CA]">Avatar</div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {PROFILE_AVATARS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => void savePatch({ avatarId: av.id })}
                        style={{ backgroundColor: av.bg, borderColor: user.avatarId === av.id ? '#66D9E8' : 'transparent' }}
                        className="flex h-9 items-center justify-center rounded-lg border-2"
                      >
                        <span style={{ color: av.accent }}>{av.symbol}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-[#21334A] bg-[#18263A]/70 p-3">
                  <div className="mb-2 text-[11px] font-semibold text-[#AAB8CA]">Profile Title</div>
                  <select
                    value={user.title}
                    onChange={(e) => void savePatch({ title: e.target.value })}
                    className="w-full rounded-lg border border-[#21334A] bg-[#101827] px-2.5 py-2 text-xs text-white"
                  >
                    {PROFILE_TITLES.map((title) => (
                      <option key={title} value={title}>{title}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Badges */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#F4C76B]">
                  <Award className="h-4 w-4" /> Collectible Badges
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {BADGE_DEFS.map((b) => {
                    const unlocked = user.badges.includes(b.id);
                    const equipped = user.featuredBadge === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => void savePatch({ featuredBadge: b.id })}
                        className={`flex items-center justify-between rounded-xl border p-2.5 text-left ${
                          equipped ? 'border-[#F4C76B] bg-[#F4C76B]/15' : unlocked ? 'border-[#21334A] bg-[#18263A]' : 'border-[#21334A]/60 bg-[#101827] opacity-50'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold" style={{ color: unlocked ? b.color : '#AAB8CA' }}>{b.name}</div>
                          <div className="text-[10px] text-[#AAB8CA]">{b.description}</div>
                        </div>
                        {equipped && <span className="text-[10px] font-bold text-[#F4C76B]">Featured</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'upgrade' && user.isGuest && (
            <form onSubmit={handleUpgrade} className="flex flex-col gap-3 rounded-xl border border-[#F0A65A]/45 bg-[#18263A]/85 p-4">
              <h3 className="font-display text-sm font-bold text-[#F0A65A]">
                Upgrade Guest Profile to Permanent Account
              </h3>
              <p className="text-xs text-[#AAB8CA]">
                Your level, XP, friend code ({user.friendCode}), badges, quests, and achievements stay intact with zero reset.
              </p>
              <input
                type="text"
                required
                value={upName}
                onChange={(e) => setUpName(e.target.value)}
                placeholder="Username"
                className="rounded-lg border border-[#21334A] bg-[#101827] px-3 py-2 text-sm text-white"
              />
              <input
                type="email"
                required
                value={upEmail}
                onChange={(e) => setUpEmail(e.target.value)}
                placeholder="Email address"
                className="rounded-lg border border-[#21334A] bg-[#101827] px-3 py-2 text-sm text-white"
              />
              <input
                type="password"
                required
                minLength={6}
                value={upPass}
                onChange={(e) => setUpPass(e.target.value)}
                placeholder="Create password (6+ characters)"
                className="rounded-lg border border-[#21334A] bg-[#101827] px-3 py-2 text-sm text-white"
              />
              <button type="submit" className="rounded-xl bg-[#F0A65A] py-2.5 text-sm font-bold text-[#101827]">
                Convert & Keep All Progress
              </button>
            </form>
          )}

          {tab === 'leaderboard' && (
            <div className="flex flex-col gap-2">
              {leaderboard.map((entry, idx) => (
                <div key={entry.id} className="flex items-center justify-between rounded-xl border border-[#21334A] bg-[#18263A]/85 px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num w-6 text-xs font-bold text-[#F4C76B]">#{idx + 1}</span>
                    <div>
                      <div className="text-xs font-bold">{entry.username}</div>
                      <div className="text-[10px] text-[#AAB8CA]">Lv.{entry.level} · {entry.bossesDefeated} bosses · {entry.achievementsCount} achievements</div>
                    </div>
                  </div>
                  <div className="font-mono-num text-xs font-bold text-[#66D9E8]">{entry.xp} XP</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
