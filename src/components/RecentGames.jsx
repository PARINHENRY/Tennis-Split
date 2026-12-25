import { formatINR } from '../utils/balanceUtils.js';
import { FamilyDot } from './FamilyBadge.jsx';
import { formatShortDate } from '../utils/dateUtils.js';

/** Newest first by date, then updatedAt. */
const newestFirst = (a, b) => b.date.localeCompare(a.date) || (b.updatedAt || '').localeCompare(a.updatedAt || '');

export default function RecentGames({ sessions, playersById, pendingSessionIds, onSelect }) {
  const latest = [...sessions].sort(newestFirst).slice(0, 10);
  return (
    <section className="rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-800 p-3">
      <h2 className="font-semibold text-lg mb-2">Recent games</h2>
      {latest.length === 0 && <p className="text-sm text-slate-500 py-3 text-center">No games logged yet.</p>}
      <ul className="space-y-2">
        {latest.map((s) => {
          const payers = s.entries.filter((e) => e.amountPaidPaise > 0);
          const n = s.entries.length;
          return (
            <li key={s.id}>
              <button onClick={() => onSelect(s)} className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:bg-slate-50 dark:hover:bg-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{formatShortDate(s.date)} · {s.slotsBooked} slot{s.slotsBooked === 1 ? '' : 's'}</span>
                  {pendingSessionIds.has(s.id) && <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">Pending sync</span>}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-300">{formatINR(s.totalCostPaise)} · {n} player{n === 1 ? '' : 's'}</div>
                <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>Paid:</span>
                  {payers.map((e) => (
                    <span key={e.playerId} className="inline-flex items-center gap-1">
                      <FamilyDot group={playersById[e.playerId]?.familyGroup} />
                      {playersById[e.playerId]?.name || 'Unknown'} {formatINR(e.amountPaidPaise)}
                    </span>
                  ))}
                  {payers.length === 0 && <span>—</span>}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
