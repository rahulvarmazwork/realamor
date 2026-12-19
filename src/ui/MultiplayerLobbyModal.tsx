import { useEffect, useState } from 'react';
import { Globe, Lock, Plus, RefreshCw, Users, X } from 'lucide-react';
import { onlineClient, type MultiplayerRoomSummary, type OnlineUser } from '../systems/onlineClient';
import type { WorldEvilId, WorldSizeId } from '../world/chunks';

interface MultiplayerLobbyModalProps {
  user: OnlineUser;
  onEnterRoom: (room: MultiplayerRoomSummary) => void;
  onClose: () => void;
}

export function MultiplayerLobbyModal({
  user,
  onEnterRoom,
  onClose,
}: MultiplayerLobbyModalProps) {
  const [rooms, setRooms] = useState<MultiplayerRoomSummary[]>([]);
  const [tab, setTab] = useState<'browse' | 'create' | 'code'>('browse');
  const [roomName, setRoomName] = useState(`${user.username}'s Realm`);
  const [isPrivate, setIsPrivate] = useState(false);
  const [worldSize, setWorldSize] = useState<WorldSizeId>('medium');
  const [evilId, setEvilId] = useState<WorldEvilId>('corruption');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadRooms = async () => {
    try {
      const list = await onlineClient.listRooms();
      setRooms(list);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  useEffect(() => {
    void loadRooms();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const room = await onlineClient.createRoom({
        name: roomName,
        isPrivate,
        worldSize,
        evilId,
      });
      onEnterRoom(room);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleJoinCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const room = await onlineClient.joinRoomHttp({ code: joinCode.trim().toUpperCase() });
      onEnterRoom(room);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (roomId: string) => {
    setError('');
    setBusy(true);
    try {
      const room = await onlineClient.joinRoomHttp({ roomId });
      onEnterRoom(room);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="safe-top safe-bottom safe-x fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="clay-panel-dark flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden text-[#F4F6FA]">
        <div className="flex items-center justify-between border-b border-[#21334A] bg-[#18263A] px-4 py-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#A78BFA]" />
            <div>
              <h2 className="font-display text-base font-bold">Play Online · 5-Player Realms</h2>
              <p className="text-[11px] text-[#AAB8CA]">Real-time WebSocket rooms with shared building, exploration & chat</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-[#AAB8CA] hover:bg-[#21334A] hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-[#21334A] bg-[#131d2e] px-3 py-2">
          <div className="flex gap-1">
            {([['browse', 'Live Rooms'], ['create', 'Create Room'], ['code', 'Join by Code']] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => { setTab(id); setError(''); }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  tab === id ? 'bg-[#A78BFA] text-[#101827] font-semibold' : 'text-[#AAB8CA] hover:bg-[#21334A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {tab === 'browse' && (
            <button type="button" onClick={() => void loadRooms()} className="flex items-center gap-1 rounded-lg bg-[#21334A] px-2.5 py-1.5 text-[11px] text-[#66D9E8]">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          )}
        </div>

        <div className="veyloria-scroll mobile-scroll min-h-0 flex-1 p-3.5 pb-6 sm:p-4">
          {error && <div className="mb-3 rounded-lg border border-[#EF777E]/60 bg-[#EF777E]/15 px-3 py-2 text-xs text-[#EF777E]">{error}</div>}

          {tab === 'browse' && (
            <div className="flex flex-col gap-2">
              {rooms.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-10 text-center">
                  <p className="text-xs text-[#AAB8CA]">No active rooms yet. Host a public or private realm for up to 5 players!</p>
                  <button type="button" onClick={() => setTab('create')} className="flex items-center gap-1.5 rounded-xl bg-[#A78BFA] px-4 py-2 text-xs font-bold text-[#101827]">
                    <Plus className="h-4 w-4" /> Create First Room
                  </button>
                </div>
              ) : (
                rooms.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#21334A] bg-[#18263A]/85 p-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold">
                        {r.isPrivate ? <Lock className="h-3.5 w-3.5 text-[#F0A65A]" /> : <Globe className="h-3.5 w-3.5 text-[#66D9E8]" />}
                        {r.name}
                        <span className="font-mono-num text-[10px] text-[#F4C76B]">{r.code}</span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#AAB8CA]">
                        Host: {r.hostUsername} · {r.worldSize} · {r.evilId} · Seed #{r.seed}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs text-[#57C995]">
                        {r.playerCount}/{r.maxPlayers}
                      </span>
                      <button
                        type="button"
                        disabled={busy || r.playerCount >= r.maxPlayers}
                        onClick={() => void handleJoinRoom(r.id)}
                        className="rounded-lg bg-[#66D9E8] px-3 py-1.5 text-xs font-bold text-[#101827] disabled:opacity-40"
                      >
                        Join
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'create' && (
            <form onSubmit={handleCreate} className="flex flex-col gap-3">
              <input
                type="text"
                maxLength={28}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Room name"
                className="rounded-lg border border-[#21334A] bg-[#18263A] px-3 py-2 text-sm text-white focus:border-[#A78BFA] focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                {(['small', 'medium', 'large'] as WorldSizeId[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setWorldSize(s)}
                    className={`rounded-lg border py-2 text-xs capitalize ${
                      worldSize === s ? 'border-[#66D9E8] bg-[#66D9E8]/20 text-[#66D9E8]' : 'border-[#21334A] bg-[#18263A] text-[#AAB8CA]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['corruption', 'crimson'] as WorldEvilId[]).map((ev) => (
                  <button
                    key={ev}
                    type="button"
                    onClick={() => setEvilId(ev)}
                    className={`rounded-lg border py-2 text-xs capitalize ${
                      evilId === ev ? 'border-[#A78BFA] bg-[#A78BFA]/20 text-[#A78BFA]' : 'border-[#21334A] bg-[#18263A] text-[#AAB8CA]'
                    }`}
                  >
                    {ev}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 rounded-lg border border-[#21334A] bg-[#18263A]/70 px-3 py-2 text-xs">
                <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="accent-[#F0A65A]" />
                Private Room (invite or room code required)
              </label>
              <button type="submit" disabled={busy} className="rounded-xl bg-[#A78BFA] py-2.5 text-sm font-bold text-[#101827] disabled:opacity-50">
                {busy ? 'Creating Realm…' : 'Create & Enter Room'}
              </button>
            </form>
          )}

          {tab === 'code' && (
            <form onSubmit={handleJoinCode} className="flex flex-col gap-3">
              <p className="text-xs text-[#AAB8CA]">Enter the 6-character room code shared by your friend.</p>
              <input
                type="text"
                maxLength={8}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. X7K9P2"
                className="font-mono-num rounded-lg border border-[#21334A] bg-[#18263A] px-3 py-2.5 text-center text-base tracking-widest text-white focus:border-[#66D9E8] focus:outline-none"
              />
              <button type="submit" disabled={busy || joinCode.trim().length < 4} className="rounded-xl bg-[#66D9E8] py-2.5 text-sm font-bold text-[#101827] disabled:opacity-40">
                Join Room
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
