import { useState } from 'react';
import { Gift, ScrollText, X } from 'lucide-react';
import { QUEST_DEFS } from '../data/quests';
import { onlineClient, type OnlineUser } from '../systems/onlineClient';

interface MissionsModalProps {
  user: OnlineUser;
  onUserUpdated: (user: OnlineUser) => void;
  onClose: () => void;
}

export function MissionsModal({ user, onUserUpdated, onClose }: MissionsModalProps) {
  const [filter, setFilter] = useState<'all' | 'solo' | 'coop'>('all');
  const [notice, setNotice] = useState('');

  const claim = async (questId: string) => {
    try {
      const res = await onlineClient.claimQuest(questId);
      const refreshed = await onlineClient.refreshMe();
      if (refreshed) onUserUpdated(refreshed);
      if (res.rewardXp) setNotice(`Claimed +${res.rewardXp} XP & +${res.rewardCoins}g!`);
    } catch (e) {
      setNotice((e as Error).message);
    }
  };

  const list = QUEST_DEFS.filter((q) => filter === 'all' || q.kind === filter);

  return (
    <div className="safe-top safe-bottom safe-x fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="clay-panel-dark flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden text-[#F4F6FA]">
        <div className="flex items-center justify-between border-b border-[#21334A] bg-[#18263A] px-4 py-3">
          <div className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-[#F0A65A]" />
            <h2 className="font-display text-base font-bold">Missions & Tasks</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-[#AAB8CA] hover:bg-[#21334A] hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-[#21334A] bg-[#131d2e] px-3 py-2">
          <div className="flex gap-1">
            {(['all', 'solo', 'coop'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                  filter === k ? 'bg-[#F0A65A] text-[#101827] font-semibold' : 'text-[#AAB8CA]'
                }`}
              >
                {k === 'coop' ? 'Cooperative' : k}
              </button>
            ))}
          </div>
          {notice && <span className="text-[11px] font-medium text-[#57C995]">{notice}</span>}
        </div>

        <div className="veyloria-scroll mobile-scroll min-h-0 flex-1 p-3.5 pb-6 sm:p-4">
          <div className="flex flex-col gap-2.5">
            {list.map((q) => {
              const current = q.metric === 'friendsCount' ? user.friends.length : user.stats[q.metric];
              const pct = Math.min(100, Math.round((current / q.target) * 100));
              const claimed = user.claimedQuests.includes(q.id);
              const ready = current >= q.target && !claimed;
              return (
                <div key={q.id} className="rounded-xl border border-[#21334A] bg-[#18263A]/85 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#F4F6FA]">{q.title}</span>
                        <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${q.kind === 'coop' ? 'bg-[#A78BFA]/20 text-[#A78BFA]' : 'bg-[#66D9E8]/20 text-[#66D9E8]'}`}>
                          {q.kind}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#AAB8CA]">{q.description}</p>
                    </div>
                    {claimed ? (
                      <span className="rounded-lg bg-[#21334A] px-2.5 py-1 text-[10px] font-semibold text-[#57C995]">Claimed</span>
                    ) : ready ? (
                      <button type="button" onClick={() => void claim(q.id)} className="flex items-center gap-1 rounded-lg bg-[#F4C76B] px-3 py-1.5 text-[11px] font-bold text-[#101827]">
                        <Gift className="h-3.5 w-3.5" /> Claim
                      </button>
                    ) : (
                      <span className="font-mono-num text-[11px] text-[#F4C76B]">+{q.rewardXp}XP / {q.rewardCoins}g</span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#101827]">
                      <div className="h-full rounded-full bg-[#66D9E8] transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="font-mono-num text-[10px] text-[#AAB8CA]">
                      {Math.min(current, q.target)}/{q.target}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
