import { useStore } from '../data/StoreContext';
import { useDocs } from '../data/useDocs';
import { dayKey } from '../date/dayKey';
import type { Chore } from '../lists/chores';
import { rewardProgress } from '../lists/stars';
import { useReward } from '../lists/useReward';

/** "⭐ 12 / 20 · Movie night" with a bar; the number is always in words, never colour alone. */
export function RewardBar({ personId, onlyAfterChore = false }: { personId: string; onlyAfterChore?: boolean }) {
  const store = useStore();
  const { reward } = useReward(store, personId);
  const chores = useDocs<{ items?: Chore[] }>(store, [['chores', personId]]).docs[`chores/${personId}`];
  // On Today it shows only once a chore is done today (stars come from chores).
  if (onlyAfterChore && !(chores?.items ?? []).some((c) => c.doneOn === dayKey(new Date()))) return null;
  const ready = reward.banked >= reward.target;
  return (
    <div className="reward" aria-label={`${reward.banked} of ${reward.target} stars for ${reward.label}`}>
      <span className="reward-text">
        <span aria-hidden="true">⭐</span> {reward.banked} / {reward.target} · {reward.label}{ready ? ' · ready!' : ''}
      </span>
      <span className="reward-bar" aria-hidden="true"><span style={{ width: `${rewardProgress(reward) * 100}%` }} /></span>
    </div>
  );
}
