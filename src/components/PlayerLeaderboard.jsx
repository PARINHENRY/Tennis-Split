import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { groupBalances, formatINR } from '../utils/balanceUtils.js';
import { useFamilyColor } from '../utils/familyUtils.js';

const tone = (b) => (b < 0 ? 'text-red-600 dark:text-red-400' : b > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500');

export default function PlayerLeaderboard({ players, balances, onSelect }) {
  const [open, setOpen] = useState({});
  const colorOf = useFamilyColor();
  const groups = groupBalances(players, balances);
  return (
    <section className="rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-800 p-3">
      <h2 className="font-semibold text-lg mb-1">Balances</h2>
      <p className="text-xs text-slate-500 mb-2">Most negative should pay next · families are netted together</p>
      {groups.length === 0 && <p className="text-sm text-slate-500 py-4 text-center">No players yet — add one when logging a session.</p>}
      <ul className="space-y-1">
        {groups.map((g) => {
          const color = colorOf(g.family);
          const isFamily = !!g.family;
          const accent = color ? `border-l-4 ${color.border} ${color.bg}` : 'border-l-4 border-l-transparent bg-slate-50/60 dark:bg-slate-800/30';
          return (
            <li key={g.key} className={`rounded-lg ${accent}`}>
              <button
                onClick={() => (isFamily ? setOpen((o) => ({ ...o, [g.key]: !o[g.key] })) : onSelect(g.members[0].id))}
                aria-expanded={isFamily ? !!open[g.key] : undefined}
                className="w-full flex items-center justify-between py-3 px-2 gap-2 text-left">
                <span className="min-w-0 flex items-center gap-1">
                  {isFamily && <ChevronDown size={14} className={`shrink-0 transition ${open[g.key] ? 'rotate-180' : ''}`} />}
                  <span className="truncate">{isFamily ? g.members.map((m) => m.name).join(' + ') : g.label}</span>
                  {isFamily && <span className={`shrink-0 px-1.5 py-0.5 rounded-full text-[10px] font-medium ${color.badge}`}>{g.family}</span>}
                </span>
                <span className={`font-semibold tabular-nums ${tone(g.balance)}`}>{formatINR(g.balance, { signed: true })}</span>
              </button>
              {isFamily && open[g.key] && (
                <ul className="pb-2 pl-7 pr-2 space-y-0.5">
                  {g.members.map((m) => (
                    <li key={m.id}>
                      <button onClick={() => onSelect(m.id)} className="w-full flex justify-between text-sm py-1 text-slate-600 dark:text-slate-300">
                        <span>{m.name}</span>
                        <span className={`tabular-nums ${tone(m.balance)}`}>{formatINR(m.balance, { signed: true })}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
