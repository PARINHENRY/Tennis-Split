import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import Modal from './Modal.jsx';
import FamilyBadge from './FamilyBadge.jsx';
import FamilyPicker from './FamilyPicker.jsx';
import { canonicalFamily, familyNames } from '../utils/familyUtils.js';

export default function ManagePlayersModal({ players, onAdd, onUpdate, onClose }) {
  const [editId, setEditId] = useState(null);
  const [family, setFamily] = useState('');
  const [name, setName] = useState('');
  const [newFamily, setNewFamily] = useState('');
  const families = familyNames(players);
  const sorted = [...players].sort((a, b) => a.name.localeCompare(b.name));

  const startEdit = (p) => { setEditId(p.id); setFamily(p.familyGroup || ''); };
  const saveEdit = async (p) => { await onUpdate(p.id, { familyGroup: canonicalFamily(family, players) }); setEditId(null); };
  const add = async () => {
    if (!name.trim()) return;
    await onAdd(name, canonicalFamily(newFamily, players));
    setName(''); setNewFamily('');
  };

  return (
    <Modal title="Manage players" onClose={onClose}>
      <p className="text-xs text-slate-500 mb-3">Players in the same family group have their balances netted together. Each still counts as a separate player when splitting costs.</p>
      <ul className="space-y-2">
        {sorted.map((p) => (
          <li key={p.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            {editId === p.id ? (
              <div className="space-y-2">
                <div className="font-medium">{p.name}</div>
                <FamilyPicker value={family} onChange={setFamily} families={families} />
                <div className="flex gap-2">
                  <button onClick={() => setEditId(null)} className="flex-1 py-2 rounded-lg bg-slate-100 dark:bg-slate-800">Cancel</button>
                  <button onClick={() => saveEdit(p)} className="flex-1 py-2 rounded-lg bg-emerald-600 text-white">Save</button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span>{p.name}<FamilyBadge group={p.familyGroup} showSolo /></span>
                <button onClick={() => startEdit(p)} aria-label={`Edit ${p.name}`} className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800"><Pencil size={14} /></button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4 space-y-2">
        <span className="text-sm text-slate-500">Add player</span>
        <input value={name} maxLength={40} placeholder="Name" onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-base" />
        <FamilyPicker value={newFamily} onChange={setNewFamily} families={families} />
        <button onClick={add} disabled={!name.trim()} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white disabled:opacity-40 flex items-center justify-center gap-1"><Plus size={16} /> Add player</button>
      </div>
    </Modal>
  );
}
