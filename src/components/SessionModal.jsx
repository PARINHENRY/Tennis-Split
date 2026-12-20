import { useState } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import Modal from './Modal.jsx';
import { formatLongDate, newId } from '../utils/dateUtils.js';
import { formatINR, paiseToInput, rupeesToPaise, splitShares, sumPaid } from '../utils/balanceUtils.js';

export default function SessionModal({ date, session, players, onAddPlayer, onSave, onDelete, onClose }) {
  const isEdit = !!session;
  const [sessionId] = useState(() => session?.id || newId());
  const [d, setD] = useState(session?.date || date);
  const [slots, setSlots] = useState(session?.slotsBooked || 2);
  const [customSlots, setCustomSlots] = useState(session && ![1, 2, 3].includes(session.slotsBooked));
  const [selected, setSelected] = useState(() => session?.entries.map((e) => e.playerId) || []);
  const [paid, setPaid] = useState(() => Object.fromEntries((session?.entries || []).map((e) => [e.playerId, paiseToInput(e.amountPaidPaise)])));
  const [total, setTotal] = useState(session ? paiseToInput(session.totalCostPaise) : '');
  const [note, setNote] = useState(session?.note || '');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [error, setError] = useState('');

  const totalPaise = rupeesToPaise(total);
  const paidPaise = selected.reduce((a, id) => a + rupeesToPaise(paid[id]), 0);
  const diff = totalPaise - paidPaise;
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  const shares = splitShares(totalPaise, selected, sessionId);

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const submitNewPlayer = async () => {
    if (!newName.trim()) return;
    setBusy(true); setError('');
    try {
      const p = await onAddPlayer(newName);
      setSelected((s) => (s.includes(p.id) ? s : [...s, p.id]));
      setNewName(''); setAdding(false);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const problem = !d ? 'Pick a date'
    : selected.length === 0 ? 'Select at least one player'
    : totalPaise <= 0 ? 'Enter the total price'
    : diff !== 0 ? (diff > 0 ? `${formatINR(diff)} still unassigned` : `Paid exceeds total by ${formatINR(-diff)}`)
    : '';

  const save = async () => {
    if (problem) return;
    setBusy(true); setError('');
    try {
      await onSave({
        id: sessionId, date: d, slotsBooked: slots, totalCostPaise: totalPaise,
        entries: selected.map((id) => ({ playerId: id, amountPaidPaise: rupeesToPaise(paid[id]) })),
        note: note.trim(),
      }, isEdit);
    } catch (e) { setError(e.message); setBusy(false); }
  };

  const del = async () => {
    setBusy(true); setError('');
    try { await onDelete(session.id); } catch (e) { setError(e.message); setBusy(false); }
  };

  const input = 'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-base';

  const footer = confirmDel ? (
    <div className="space-y-2">
      <p className="text-sm text-center">Delete this session? Balances will be recalculated.</p>
      <div className="flex gap-2">
        <button onClick={() => setConfirmDel(false)} className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800">Cancel</button>
        <button onClick={del} disabled={busy} className="flex-1 py-3 rounded-xl bg-red-600 text-white font-medium">Yes, delete</button>
      </div>
    </div>
  ) : (
    <div className="space-y-2">
      <div className={`text-sm text-center ${problem ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600'}`}>{problem || 'Looks good ✓'}</div>
      <div className="flex gap-2">
        {isEdit && <button onClick={() => setConfirmDel(true)} aria-label="Delete session" className="px-4 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600"><Trash2 size={20} /></button>}
        <button onClick={save} disabled={!!problem || busy} className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-medium disabled:opacity-40 flex items-center justify-center gap-2">
          {busy && <Loader2 size={18} className="animate-spin" />} {isEdit ? 'Save changes' : 'Save session'}
        </button>
      </div>
    </div>
  );

  return (
    <Modal title={isEdit ? 'Edit Session' : 'Add Session'} onClose={onClose} footer={footer}>
      <div className="space-y-5">
        <label className="block">
          <span className="text-sm text-slate-500">Date{d && ` · ${formatLongDate(d)}`}</span>
          <input type="date" value={d} onChange={(e) => setD(e.target.value)} className={input} />
        </label>

        <div>
          <span className="text-sm text-slate-500">Slots booked</span>
          <div className="flex gap-2 mt-1">
            {[1, 2, 3].map((n) => (
              <button key={n} onClick={() => { setSlots(n); setCustomSlots(false); }}
                className={`flex-1 py-2 rounded-lg border ${!customSlots && slots === n ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-300 dark:border-slate-700'}`}>{n}</button>
            ))}
            <button onClick={() => setCustomSlots(true)}
              className={`flex-1 py-2 rounded-lg border ${customSlots ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-300 dark:border-slate-700'}`}>Custom</button>
          </div>
          {customSlots && (
            <input type="number" min="1" max="50" value={slots} aria-label="Custom slots"
              onChange={(e) => setSlots(Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1)))} className={`${input} mt-2`} />
          )}
        </div>

        <div>
          <span className="text-sm text-slate-500">Who played?</span>
          <div className="flex flex-wrap gap-2 mt-1">
            {players.map((p) => (
              <button key={p.id} onClick={() => toggle(p.id)} aria-pressed={selected.includes(p.id)}
                className={`px-3 py-1.5 rounded-full text-sm border ${selected.includes(p.id) ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-300 dark:border-slate-700'}`}>{p.name}</button>
            ))}
            {!adding && (
              <button onClick={() => setAdding(true)} className="px-3 py-1.5 rounded-full text-sm border border-dashed border-emerald-500 text-emerald-600 dark:text-emerald-400 flex items-center gap-1"><Plus size={14} /> Add Player</button>
            )}
          </div>
          {adding && (
            <div className="flex gap-2 mt-2">
              <input autoFocus value={newName} maxLength={40} placeholder="New player name" onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitNewPlayer()} className={input} />
              <button onClick={submitNewPlayer} disabled={busy || !newName.trim()} className="px-4 rounded-lg bg-emerald-600 text-white disabled:opacity-40">Add</button>
              <button onClick={() => { setAdding(false); setNewName(''); }} className="px-3 rounded-lg bg-slate-100 dark:bg-slate-800">✕</button>
            </div>
          )}
        </div>

        <label className="block">
          <span className="text-sm text-slate-500">Total price (₹)</span>
          <input inputMode="decimal" value={total} placeholder="0" onChange={(e) => setTotal(e.target.value)} className={input} />
        </label>

        {selected.length > 0 && (
          <div>
            <span className="text-sm text-slate-500">Who paid how much (₹)</span>
            <ul className="mt-1 space-y-2">
              {selected.map((id) => (
                <li key={id} className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="truncate">{byId[id]?.name}</div>
                    {totalPaise > 0 && <div className="text-xs text-slate-500">share {formatINR(shares[id] || 0)}</div>}
                  </div>
                  {diff > 0 && !rupeesToPaise(paid[id]) && (
                    <button onClick={() => setPaid((p) => ({ ...p, [id]: paiseToInput(rupeesToPaise(p[id]) + diff) }))}
                      className="text-xs px-2 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">Assign remaining {formatINR(diff)}</button>
                  )}
                  <input inputMode="decimal" placeholder="0" aria-label={`Amount paid by ${byId[id]?.name}`} value={paid[id] ?? ''}
                    onChange={(e) => setPaid((p) => ({ ...p, [id]: e.target.value }))} className={`${input} !w-24 text-right`} />
                </li>
              ))}
            </ul>
            <div className={`mt-2 text-sm flex justify-between ${diff === 0 && totalPaise > 0 ? 'text-emerald-600' : 'text-amber-600 dark:text-amber-400'}`}>
              <span>Paid {formatINR(paidPaise)} of {formatINR(totalPaise)}</span>
              <span>{diff === 0 ? 'Balanced' : `Difference ${formatINR(diff, { signed: true })}`}</span>
            </div>
          </div>
        )}

        <label className="block">
          <span className="text-sm text-slate-500">Note (optional)</span>
          <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} className={input} />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      </div>
    </Modal>
  );
}
