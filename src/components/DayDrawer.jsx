import { Plus, Pencil } from 'lucide-react';
import Modal from './Modal.jsx';
import { formatLongDate } from '../utils/dateUtils.js';
import { formatINR } from '../utils/balanceUtils.js';
import { FamilyDot } from './FamilyBadge.jsx';

export default function DayDrawer({ pendingSessionIds, date, sessions, playersById, onClose, onAdd, onEdit }) {
  return (
    <Modal title={formatLongDate(date)} onClose={onClose}
      footer={<button onClick={onAdd} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 text-white font-medium"><Plus size={18} /> Add Another Session</button>}>
      <ul className="space-y-3">
        {sessions.map((s) => (
          <li key={s.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <div className="flex items-center justify-between">
              <div className="font-semibold">{formatINR(s.totalCostPaise)} <span className="text-sm font-normal text-slate-500">· {s.slotsBooked} slot{s.slotsBooked > 1 ? 's' : ''}</span></div>
              <button onClick={() => onEdit(s)} className="flex items-center gap-1 text-sm px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800"><Pencil size={14} /> Edit</button>
            </div>
            <ul className="mt-2 text-sm space-y-0.5">
              {s.entries.map((e) => (
                <li key={e.playerId} className="flex justify-between">
                  <span className="inline-flex items-center gap-1.5"><FamilyDot group={playersById[e.playerId]?.familyGroup} />{playersById[e.playerId]?.name || 'Unknown'}</span>
                  <span className={e.amountPaidPaise ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}>
                    {e.amountPaidPaise ? `paid ${formatINR(e.amountPaidPaise)}` : '—'}
                  </span>
                </li>
              ))}
            </ul>
            {pendingSessionIds.has(s.id) && <span className="inline-block mt-2 text-[11px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">Pending sync</span>}
            {s.note && <p className="mt-2 text-xs text-slate-500">{s.note}</p>}
          </li>
        ))}
      </ul>
    </Modal>
  );
}
