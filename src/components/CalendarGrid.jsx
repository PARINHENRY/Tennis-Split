import { ChevronLeft, ChevronRight } from 'lucide-react';
import { monthGrid } from '../utils/dateUtils.js';
import { formatINR } from '../utils/balanceUtils.js';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function CalendarGrid({ pendingSessionIds, month, sessionsByDate, todayISO, onPrev, onNext, onToday, onSelectDate }) {
  const cells = monthGrid(month);
  const title = month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <section className="rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-800 p-3">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-semibold text-lg">{title}</h2>
        <div className="flex items-center gap-1">
          <button onClick={onToday} className="px-3 py-1.5 text-sm rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700">Today</button>
          <button onClick={onPrev} aria-label="Previous month" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><ChevronLeft size={20} /></button>
          <button onClick={onNext} aria-label="Next month" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><ChevronRight size={20} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-slate-500 mb-1">
        {DOW.map((d) => <div key={d} className="py-1">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((c) => {
          const list = sessionsByDate[c.iso] || [];
          const total = list.reduce((a, s) => a + s.totalCostPaise, 0);
          const people = new Set(list.flatMap((s) => s.entries.map((e) => e.playerId))).size;
          const isToday = c.iso === todayISO;
          const pending = list.some((s) => pendingSessionIds.has(s.id));
          return (
            <button key={c.iso} onClick={() => onSelectDate(c.iso)}
              aria-label={`${c.iso}${list.length ? `, ${list.length} sessions` : ''}`}
              className={[
                'aspect-square sm:aspect-[4/3] min-h-[3.25rem] rounded-lg p-1 flex flex-col items-center justify-between text-sm border transition',
                c.inMonth ? '' : 'opacity-35',
                isToday ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-transparent',
                list.length ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'hover:bg-slate-100 dark:hover:bg-slate-800',
              ].join(' ')}>
              <span className={isToday ? 'font-bold text-emerald-600 dark:text-emerald-400' : ''}>{c.date.getDate()}</span>
              {list.length > 0 && (
                <span className="text-[10px] leading-tight font-medium rounded bg-emerald-600 text-white px-1 py-0.5 whitespace-nowrap max-w-full overflow-hidden">
                  {formatINR(total)} · {people}p{list.length > 1 ? ` ×${list.length}` : ''}{pending ? ' ⏳' : ''}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
