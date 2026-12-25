import { useState } from 'react';
import { Crown } from 'lucide-react';
import Modal from './Modal.jsx';
import FamilyBadge from './FamilyBadge.jsx';
import { useFamilyColor } from '../utils/familyUtils.js';
import { formatINR, groupBalances, whoPaysToday } from '../utils/balanceUtils.js';

export default function WhoPaysTodayModal({ players, balances, onClose }) {
  const [selected, setSelected] = useState([]);
  const colorOf = useFamilyColor();
  const payers = whoPaysToday(selected, players, balances);
  const payerIds = new Set(payers.flatMap((p) => p.memberIds));
  const famBalance = Object.fromEntries(groupBalances(players, balances).flatMap((g) => g.members.map((m) => [m.id, g])));
  const sorted = [...players].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Modal title="Who pays today?" onClose={onClose}
      footer={
        <div className="text-center min-h-[3rem] flex items-center justify-center">
          {payers.length ? (
            <div>
              <div className="text-xs text-slate-500">{payers.length > 1 ? 'Tied — any of these can pay' : 'Should pay today'}</div>
              <div className="text-xl font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2 justify-center flex-wrap"><Crown size={20} /> {payers.map((p) => p.label).join(' / ')}</div>
              {payers.some((p) => p.family) && <div className="text-xs text-slate-500">Family balances are netted together</div>}
            </div>
          ) : <span className="text-sm text-slate-500">Tap the players at the court</span>}
        </div>
      }>
      {players.length === 0 && <p className="text-sm text-slate-500">No players yet. Add them from the Add Session form.</p>}
      <ul className="space-y-2">
        {sorted.map((p) => {
          const on = selected.includes(p.id);
          const isPayer = payerIds.has(p.id);
          const bal = balances[p.id] || 0;
          const g = famBalance[p.id];
          const color = colorOf(p.familyGroup);
          return (
            <li key={p.id}>
              <button onClick={() => setSelected((s) => (on ? s.filter((x) => x !== p.id) : [...s, p.id]))} aria-pressed={on}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border border-l-4 text-left transition ${color ? color.border : 'border-l-transparent'} ${
                  isPayer ? 'bg-amber-100 dark:bg-amber-900/40 border-amber-500'
                  : on ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                  : 'border-slate-200 dark:border-slate-800'}`}>
                <span className="flex items-center gap-1">{isPayer && <Crown size={16} className="text-amber-600" />}{p.name}<FamilyBadge group={p.familyGroup} /></span>
                <span className="text-right">
                  <span className={`block text-sm font-medium ${bal < 0 ? 'text-red-600 dark:text-red-400' : bal > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>{formatINR(bal, { signed: true })}</span>
                  {g?.family && g.members.length > 1 && <span className="block text-[11px] text-slate-500">family {formatINR(g.balance, { signed: true })}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
