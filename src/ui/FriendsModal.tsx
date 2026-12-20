import { useState } from 'react';
import { Ban, Check, Flag, Search, Trash2, UserPlus, X } from 'lucide-react';
import { PROFILE_AVATARS } from '../data/quests';
import { onlineClient, type OnlineUser, type PresenceStatus, type PublicPlayer } from '../systems/onlineClient';

interface FriendsModalProps {
  user: OnlineUser;
  activeRoomId?: string | null;
  onUserUpdated: (user: OnlineUser) => void;
  onJoinRoom: (roomId: string) => void;
  onClose: () => void;
}

const STATUS_META: Record<PresenceStatus, { color: string; label: string }> = {
  online: { color: '#57C995', label: 'Online' },
  playing: { color: '#A78BFA', label: 'Playing Realamor' },
  away: { color: '#F0A65A', label: 'Away' },
  dnd: { color: '#EF777E', label: 'Do Not Disturb' },
  offline: { color: '#64748b', label: 'Offline' },
};

export function FriendsModal({
  user,
  activeRoomId,
  onUserUpdated,
  onJoinRoom,
  onClose,
}: FriendsModalProps) {
  const [tab, setTab] = useState<'online' | 'playing' | 'offline' | 'pending' | 'add'>('online');
  const [searchQ, setSearchQ] = useState('');
  const [results, setResults] = useState<PublicPlayer[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const users = await onlineClient.searchUsers(searchQ);
      setResults(users);
      if (users.length === 0) setNotice('No players found matching that name or friend code.');
      else setNotice('');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const sendReq = async (target: string) => {
    setError('');
    try {
      const updated = await onlineClient.sendFriendRequest(target);
      onUserUpdated(updated);
      setNotice(`Friend request sent to ${target}!`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const respond = async (fromId: string, action: 'accept' | 'decline' | 'block') => {
    try {
      const updated = await onlineClient.respondFriendRequest(fromId, action);
      onUserUpdated(updated);
      setNotice(action === 'accept' ? 'Friend added!' : action === 'block' ? 'Player blocked.' : 'Request declined.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const invite = async (friendId: string) => {
    if (!activeRoomId) {
      setError('Join or create a multiplayer room first to invite friends.');
      return;
    }
    try {
      await onlineClient.inviteFriendToRoom(activeRoomId, friendId);
      setNotice('Invitation sent!');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const report = async (targetId: string) => {
    try {
      await onlineClient.reportPlayer(targetId, 'Reported from friends menu');
      setNotice('Player report recorded for review.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const filtered = user.friends.filter((f) => {
    if (tab === 'online') return f.status === 'online' || f.status === 'away' || f.status === 'dnd';
    if (tab === 'playing') return f.status === 'playing';
    if (tab === 'offline') return f.status === 'offline';
    return false;
  });

  const renderAvatar = (id: string) => {
    const av = PROFILE_AVATARS.find((a) => a.id === id) ?? PROFILE_AVATARS[0];
    return (
      <div style={{ backgroundColor: av.bg }} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#66D9E8]/30 text-base">
        <span style={{ color: av.accent }}>{av.symbol}</span>
      </div>
    );
  };

  return (
    <div className="safe-top safe-bottom safe-x fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="clay-panel-dark flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden text-[#F4F6FA]">
        <div className="flex items-center justify-between border-b border-[#21334A] bg-[#18263A] px-4 py-3">
          <div>
            <h2 className="font-display text-base font-bold">Friends & Allies</h2>
            <p className="font-mono-num text-[11px] text-[#66D9E8]">Your Friend Code: {user.friendCode}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-[#AAB8CA] hover:bg-[#21334A] hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-[#21334A] bg-[#131d2e] px-3 py-2">
          {([
            ['online', 'Online'],
            ['playing', 'In Game'],
            ['offline', 'Offline'],
            ['pending', `Pending (${user.incomingRequests.length})`],
            ['add', 'Add Friend'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => { setTab(id); setError(''); setNotice(''); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                tab === id ? 'bg-[#66D9E8] text-[#101827] font-semibold' : 'text-[#AAB8CA] hover:bg-[#21334A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="veyloria-scroll mobile-scroll min-h-0 flex-1 p-3.5 pb-6 sm:p-4">
          {error && <div className="mb-3 rounded-lg border border-[#EF777E]/60 bg-[#EF777E]/15 px-3 py-2 text-xs text-[#EF777E]">{error}</div>}
          {notice && <div className="mb-3 rounded-lg border border-[#57C995]/60 bg-[#57C995]/15 px-3 py-2 text-xs text-[#57C995]">{notice}</div>}

          {tab === 'add' && (
            <div className="flex flex-col gap-3">
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#AAB8CA]" />
                  <input
                    type="text"
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder="Friend code (RM-...), ID, or friend's name"
                    className="w-full rounded-lg border border-[#21334A] bg-[#18263A] py-2 pr-3 pl-9 text-xs text-white focus:border-[#66D9E8] focus:outline-none"
                  />
                </div>
                <button type="submit" className="rounded-lg bg-[#66D9E8] px-4 py-2 text-xs font-bold text-[#101827]">
                  Search
                </button>
              </form>
              <p className="text-[10px] text-[#AAB8CA]">
                For privacy, players&apos; real names stay hidden until you become friends or enter the same room.
              </p>
              <div className="flex flex-col gap-2">
                {results.map((p) => {
                  const isFriend = user.friends.some((f) => f.id === p.id);
                  const isPending = user.outgoingRequests.some((r) => r.id === p.id);
                  const st = STATUS_META[p.status];
                  return (
                    <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#21334A] bg-[#18263A]/80 p-3">
                      <div className="flex items-center gap-3">
                        {renderAvatar(p.avatarId)}
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-bold">
                            <span>{p.username}</span>
                            {p.nameHidden && <span className="rounded bg-[#21334A] px-1.5 py-0.5 text-[9px] font-semibold text-[#AAB8CA]">Name hidden</span>}
                            <span className="font-mono-num text-[10px] text-[#AAB8CA]">Lv.{p.level}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px]">
                            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: st.color }} />
                            <span style={{ color: st.color }}>{st.label}</span>
                            <span className="text-[#AAB8CA]">· {p.friendCode}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isFriend || isPending}
                        onClick={() => void sendReq(p.friendCode)}
                        className="flex items-center gap-1 rounded-lg bg-[#57C995] px-3 py-1.5 text-xs font-bold text-[#101827] disabled:bg-[#21334A] disabled:text-[#AAB8CA]"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        {isFriend ? 'Friends' : isPending ? 'Pending' : 'Add Friend'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'pending' && (
            <div className="flex flex-col gap-2">
              {user.incomingRequests.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#AAB8CA]">No pending friend requests.</p>
              ) : (
                user.incomingRequests.map((req) => (
                  <div key={req.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#21334A] bg-[#18263A]/85 p-3">
                    <div className="flex items-center gap-3">
                      {renderAvatar(req.avatarId)}
                      <div>
                        <div className="text-xs font-bold">{req.username}</div>
                        <div className="text-[10px] text-[#AAB8CA]">Lv.{req.level} · {req.friendCode}</div>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => void respond(req.id, 'accept')} className="rounded-lg bg-[#57C995] px-2.5 py-1.5 text-xs font-bold text-[#101827]">
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => void respond(req.id, 'decline')} className="rounded-lg bg-[#21334A] px-2.5 py-1.5 text-xs text-[#AAB8CA]">
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => void respond(req.id, 'block')} title="Block" className="rounded-lg bg-[#EF777E]/20 px-2.5 py-1.5 text-xs text-[#EF777E]">
                        <Ban className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {(tab === 'online' || tab === 'playing' || tab === 'offline') && (
            <div className="flex flex-col gap-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#AAB8CA]">
                  No friends in this group yet. Share your friend code <span className="font-mono-num text-[#66D9E8]">{user.friendCode}</span>!
                </p>
              ) : (
                filtered.map((f) => {
                  const st = STATUS_META[f.status];
                  return (
                    <div key={f.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#21334A] bg-[#18263A]/85 p-3">
                      <div className="flex items-center gap-3">
                        {renderAvatar(f.avatarId)}
                        <div>
                          <div className="text-xs font-bold">{f.username} <span className="font-mono-num text-[10px] text-[#AAB8CA]">Lv.{f.level}</span></div>
                          <div className="flex items-center gap-1.5 text-[10px]">
                            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: st.color }} />
                            <span style={{ color: st.color }}>{st.label}</span>
                            {f.roomName && <span className="text-[#AAB8CA]">· {f.roomName}</span>}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {f.roomId && (
                          <button type="button" onClick={() => onJoinRoom(f.roomId!)} className="rounded-lg bg-[#A78BFA] px-2.5 py-1.5 text-[11px] font-bold text-[#101827]">
                            Join
                          </button>
                        )}
                        <button type="button" onClick={() => void invite(f.id)} className="rounded-lg bg-[#21334A] px-2.5 py-1.5 text-[11px] text-[#66D9E8]">
                          Invite
                        </button>
                        <button type="button" onClick={() => void report(f.id)} title="Report" className="rounded-lg p-1.5 text-[#AAB8CA] hover:text-[#F0A65A]">
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const updated = await onlineClient.removeFriend(f.id);
                            onUserUpdated(updated);
                          }}
                          title="Remove friend"
                          className="rounded-lg p-1.5 text-[#AAB8CA] hover:text-[#EF777E]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
