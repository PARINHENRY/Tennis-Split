import { rankPlayers, formatINR } from '../utils/balanceUtils.js';

export default function PlayerLeaderboard({ players, balances, onSelect }) {
  const ranked = rankPlayers(players, balances);
  return (
    <section className="rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-800 p-3">
      <h2 className="font-semibold text-lg mb-1">Balances</h2>
      <p className="text-xs text-slate-500 mb-2">Most negative should pay next</p>
      {ranked.length === 0 && <p className="text-sm text-slate-500 py-4 text-center">No players yet — add one when logging a session.</p>}
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {ranked.map((p) => {
          const color = p.balance < 0 ? 'text-red-600 dark:text-red-400' : p.balance > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500';
          return (
            <li key={p.id}>
              <button onClick={() => onSelect(p.id)} className="w-full flex items-center justify-between py-3 px-1 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg">
                <span>{p.name}</span>
                <span className={`font-semibold tabular-nums ${color}`}>{formatINR(p.balance, { signed: true })}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
