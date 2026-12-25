import { useState } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import Modal from './Modal.jsx';
import FamilyBadge from './FamilyBadge.jsx';
import FamilyPicker from './FamilyPicker.jsx';
import { formatLongDate, newId } from '../utils/dateUtils.js';
import { formatINR, paiseToInput, rupeesToPaise, splitShares } from '../utils/balanceUtils.js';
import { canonicalFamily, useFamilyColor, familyNames } from '../utils/familyUtils.js';
import { familyKey } from '../utils/balanceUtils.js';

export default function SessionModal({ date, session, players, onAddPlayer, onSave, onDelete, onClose }) {
  const isEdit = !!session;
  const [sessionId] = useState(() => session?.id || newId());
  const [d, setD] = useState(session?.date || date);
  const [slots, setSlots] = useState(Number(session?.slotsBooked) || 2);
  const colorOf = useFamilyColor();
  const [selected, setSelected] = useState(() => session?.entries.map((e) => e.playerId) || []);
  const [paid, setPaid] = useState(() => Object.fromEntries((session?.entries || []).map((e) => [e.playerId, paiseToInput(e.amountPaidPaise)])));
  const [total, setTotal] = useState(session ? paiseToInput(session.totalCostPaise) : '');
  // 'single' = one player paid all (default). Existing sessions with several payers open in 'split'.
  const [mode, setMode] = useState(() => (session && session.entries.filter((e) => e.amountPaidPaise > 0).length > 1 ? 'split' : 'single'));
  const [payerId, setPayerId] = useState(() => session?.entries.find((e) => e.amountPaidPaise > 0)?.playerId || null);
  const [note, setNote] = useState(session?.note || '');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newFamily, setNewFamily] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [error, setError] = useState('');

  const totalPaise = rupeesToPaise(total);
  // In single mode the payer follows the selection automatically (falls back to first selected).
  const effPayer = selected.includes(payerId) ? payerId : selected[0] || null;
  const paidOf = (id) => (mode === 'single' ? (id === effPayer ? totalPaise : 0) : rupeesToPaise(paid[id]));
  const paidPaise = selected.reduce((a, id) => a + paidOf(id), 0);
  const diff = totalPaise - paidPaise;
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  const shares = splitShares(totalPaise, selected, sessionId);
  const families = familyNames(players);

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const switchMode = (m) => {
    if (m === 'split' && mode === 'single') {
      setPaid(Object.fromEntries(selected.map((id) => [id, paiseToInput(paidOf(id))]))); // carry over current amounts
    }
    if (m === 'single' && mode === 'split') {
      const top = [...selected].sort((a, b) => rupeesToPaise(paid[b]) - rupeesToPaise(paid[a]))[0];
      if (top && rupeesToPaise(paid[top]) > 0) setPayerId(top);
    }
    setMode(m);
  };

  // Quick "Paid all": this player gets 100% of the total, others zero (switches to split inputs view state).
  const paidAll = (id) => {
    setPaid(Object.fromEntries(selected.map((x) => [x, x === id ? paiseToInput(totalPaise) : ''])));
    setPayerId(id);
  };

  const submitNewPlayer = async () => {
    if (!newName.trim()) return;
    setBusy(true); setError('');
    try {
      const p = await onAddPlayer(newName, canonicalFamily(newFamily, players));
      setSelected((s) => (s.includes(p.id) ? s : [...s, p.id]));
      setNewName(''); setNewFamily(''); setAdding(false);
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
        entries: selected.map((id) => ({ playerId: id, amountPaidPaise: paidOf(id) })),
        note: note.trim(),
      }, isEdit);
    } catch (e) { setError(e.message); setBusy(false); }
  };

  const del = async () => {
    setBusy(true); setError('');
    try { await onDelete(session.id); } catch (e) { setError(e.message); setBusy(false); }
  };

  const input = 'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-base';
  const seg = (on) => `flex-1 py-2 rounded-lg text-sm border ${on ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-300 dark:border-slate-700'}`;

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
          <div className="flex items-center gap-2 mt-1 select-none">
            <div className="flex gap-2 flex-1">
              {[1, 2, 3, 4].map((n) => (
                <button type="button" key={n} onClick={() => setSlots(n)} aria-pressed={slots === n}
                  className={`${seg(slots === n)} min-h-[44px] text-base`}>{n}</button>
              ))}
            </div>
            <div className="flex items-center rounded-lg border border-slate-300 dark:border-slate-700">
              <button type="button" aria-label="Fewer slots" disabled={slots <= 1} onClick={() => setSlots((s) => Math.max(1, s - 1))}
                className="w-11 h-11 flex items-center justify-center text-xl disabled:opacity-30">−</button>
              <span aria-live="polite" className="min-w-[2rem] text-center text-base font-semibold tabular-nums">{slots}</span>
              <button type="button" aria-label="More slots" disabled={slots >= 10} onClick={() => setSlots((s) => Math.min(10, s + 1))}
                className="w-11 h-11 flex items-center justify-center text-xl disabled:opacity-30">+</button>
            </div>
          </div>
        </div>

        <div>
          <span className="text-sm text-slate-500">Who played?</span>
          <div className="flex flex-wrap gap-2 mt-1">
            {[...players].sort((a, b) => (familyKey(a.familyGroup) || '￿').localeCompare(familyKey(b.familyGroup) || '￿') || a.name.localeCompare(b.name)).map((p) => {
              const c = colorOf(p.familyGroup);
              const on = selected.includes(p.id);
              return (
                <button key={p.id} onClick={() => toggle(p.id)} aria-pressed={on}
                  className={`px-3 py-1.5 rounded-full text-sm border-2 inline-flex items-center gap-1.5 min-h-[36px] ${on ? 'bg-emerald-600 text-white' : ''} ${c ? c.borderAll : on ? 'border-emerald-600' : 'border-slate-300 dark:border-slate-700'}`}>
                  {c && <span className={`w-2 h-2 rounded-full ${on ? 'bg-white' : c.dot}`} />}
                  {p.name}{p.familyGroup && <span className="text-[10px] opacity-80">· {p.familyGroup}</span>}
                </button>
              );
            })}
            {!adding && (
              <button onClick={() => setAdding(true)} className="px-3 py-1.5 rounded-full text-sm border border-dashed border-emerald-500 text-emerald-600 dark:text-emerald-400 flex items-center gap-1"><Plus size={14} /> Add Player</button>
            )}
          </div>
          {adding && (
            <div className="mt-2 space-y-2">
              <div className="flex gap-2">
                <input autoFocus value={newName} maxLength={40} placeholder="New player name" onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submitNewPlayer()} className={input} />
                <button onClick={submitNewPlayer} disabled={busy || !newName.trim()} className="px-4 rounded-lg bg-emerald-600 text-white disabled:opacity-40">Add</button>
                <button onClick={() => { setAdding(false); setNewName(''); setNewFamily(''); }} aria-label="Cancel" className="px-3 rounded-lg bg-slate-100 dark:bg-slate-800">✕</button>
              </div>
              <FamilyPicker value={newFamily} onChange={setNewFamily} families={families} />
            </div>
          )}
        </div>

        <label className="block">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Total price (₹)</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {selected.length} player{selected.length === 1 ? '' : 's'} selected{selected.length > 0 && totalPaise > 0 ? ` · ~${formatINR(Math.floor(totalPaise / selected.length))} each` : ''}
            </span>
          </div>
          <input inputMode="decimal" value={total} placeholder="0" onChange={(e) => setTotal(e.target.value)} className={input} />
        </label>

        {selected.length > 0 && (
          <div>
            <div className="flex gap-2 mb-2">
              <button onClick={() => switchMode('single')} aria-pressed={mode === 'single'} className={seg(mode === 'single')}>One player paid all</button>
              <button onClick={() => switchMode('split')} aria-pressed={mode === 'split'} className={seg(mode === 'split')}>Split payment</button>
            </div>

            {mode === 'single' ? (
              <div>
                <span className="text-sm text-slate-500">Who paid?</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {selected.map((id) => (
                    <button key={id} onClick={() => setPayerId(id)} aria-pressed={id === effPayer}
                      className={`px-3 py-1.5 rounded-full text-sm border ${id === effPayer ? 'bg-amber-500 text-white border-amber-500' : 'border-slate-300 dark:border-slate-700'}`}>{byId[id]?.name}</button>
                  ))}
                </div>
                <ul className="mt-2 text-xs text-slate-500 space-y-0.5">
                  {selected.map((id) => <li key={id} className="flex justify-between"><span>{byId[id]?.name} share</span><span>{formatINR(shares[id] || 0)}</span></li>)}
                </ul>
              </div>
            ) : (
              <div>
                <span className="text-sm text-slate-500">Who paid how much (₹)</span>
                <ul className="mt-1 space-y-2">
                  {selected.map((id) => (
                    <li key={id} className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="truncate">{byId[id]?.name}<FamilyBadge group={byId[id]?.familyGroup} /></div>
                        {totalPaise > 0 && <div className="text-xs text-slate-500">share {formatINR(shares[id] || 0)}</div>}
                      </div>
                      {diff > 0 && !rupeesToPaise(paid[id]) && (
                        <button onClick={() => setPaid((p) => ({ ...p, [id]: paiseToInput(rupeesToPaise(p[id]) + diff) }))}
                          className="text-xs px-2 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">+{formatINR(diff)}</button>
                      )}
                      <button onClick={() => paidAll(id)} disabled={totalPaise <= 0}
                        className="text-xs px-2 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 disabled:opacity-40">Paid all</button>
                      <input inputMode="decimal" placeholder="0" aria-label={`Amount paid by ${byId[id]?.name}`} value={paid[id] ?? ''}
                        onChange={(e) => setPaid((p) => ({ ...p, [id]: e.target.value }))} className={`${input} !w-24 text-right`} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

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
