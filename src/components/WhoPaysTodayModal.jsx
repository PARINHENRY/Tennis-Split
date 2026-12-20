import { useState } from 'react';
import { Crown } from 'lucide-react';
import Modal from './Modal.jsx';
import { formatINR, whoPaysAmong } from '../utils/balanceUtils.js';

export default function WhoPaysTodayModal({ players, balances, onClose }) {
  const [selected, setSelected] = useState([]);
  const payers = whoPaysAmong(selected, balances);
  const names = payers.map((id) => players.find((p) => p.id === id)?.name).join(' / ');
  const sorted = [...players].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Modal title="Who pays today?" onClose={onClose}
      footer={
        <div className="text-center min-h-[3rem] flex items-center justify-center">
          {payers.length ? (
            <div>
              <div className="text-xs text-slate-500">{payers.length > 1 ? 'Tied — any of these can pay' : 'Should pay today'}</div>
              <div className="text-xl font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2 justify-center"><Crown size={20} /> {names}</div>
            </div>
          ) : <span className="text-sm text-slate-500">Tap the players at the court</span>}
        </div>
      }>
      {players.length === 0 && <p className="text-sm text-slate-500">No players yet. Add them from the Add Session form.</p>}
      <ul className="space-y-2">
        {sorted.map((p) => {
          const on = selected.includes(p.id);
          const isPayer = payers.includes(p.id);
          const bal = balances[p.id] || 0;
          return (
            <li key={p.id}>
              <button onClick={() => setSelected((s) => (on ? s.filter((x) => x !== p.id) : [...s, p.id]))} aria-pressed={on}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition ${
                  isPayer ? 'bg-amber-100 dark:bg-amber-900/40 border-amber-500'
                  : on ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                  : 'border-slate-200 dark:border-slate-800'}`}>
                <span className="flex items-center gap-2">{isPayer && <Crown size={16} className="text-amber-600" />}{p.name}</span>
                <span className={`text-sm font-medium ${bal < 0 ? 'text-red-600 dark:text-red-400' : bal > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>{formatINR(bal, { signed: true })}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
