import { Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import type { OnlineUser } from '../systems/onlineClient';

interface AchievementsModalProps {
  user: OnlineUser;
  onClose: () => void;
}

export function AchievementsModal({ user, onClose }: AchievementsModalProps) {
  return (
    <div className="safe-top safe-bottom safe-x fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="clay-panel-dark flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden text-[#F4F6FA]">
        <div className="flex items-center justify-between border-b border-[#21334A] bg-[#18263A] px-4 py-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#F4C76B]" />
            <div>
              <h2 className="font-display text-base font-bold">Achievements</h2>
              <p className="font-mono-num text-[11px] text-[#F4C76B]">
                {user.achievements.length} / {ACHIEVEMENTS.length} Unlocked
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-[#AAB8CA] hover:bg-[#21334A] hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="veyloria-scroll mobile-scroll min-h-0 flex-1 p-3.5 pb-6 sm:p-4">
          <div className="grid gap-2.5 sm:grid-cols-2">
            {ACHIEVEMENTS.map((ach) => {
              const done = user.achievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`rounded-xl border p-3 ${
                    done ? 'border-[#F4C76B]/60 bg-[#F4C76B]/12' : 'border-[#21334A] bg-[#18263A]/60 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#F4F6FA]">{ach.name}</span>
                    <span className="font-mono-num text-[10px] font-semibold text-[#F4C76B]">
                      {done ? 'Unlocked' : `+${ach.rewardCoins}g`}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#AAB8CA]">{ach.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
