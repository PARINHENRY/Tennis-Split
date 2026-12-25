import Modal from './Modal.jsx';
import { playerHistory, formatINR } from '../utils/balanceUtils.js';
import { formatShortDate } from '../utils/dateUtils.js';
import FamilyBadge from './FamilyBadge.jsx';

const tone = (v) => (v < 0 ? 'text-red-600 dark:text-red-400' : v > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500');

export default function PlayerHistoryModal({ player, sessions, balance, onClose }) {
  const rows = playerHistory(player.id, sessions);
  return (
    <Modal title={player.name} onClose={onClose}>
      <div className="text-center mb-4">
        {player.familyGroup && <div className="mb-1"><FamilyBadge group={player.familyGroup} /></div>}
        <div className="text-xs text-slate-500">Current balance</div>
        <div className={`text-3xl font-bold ${tone(balance)}`}>{formatINR(balance, { signed: true })}</div>
      </div>
      {rows.length === 0 ? <p className="text-sm text-slate-500 text-center">No sessions yet.</p> : (
        <table className="w-full text-sm">
          <thead className="text-xs text-slate-500">
            <tr><th className="text-left py-1">Date</th><th className="text-right">Share</th><th className="text-right">Paid</th><th className="text-right">Running</th></tr>
          </thead>
          <tbody>
            {[...rows].reverse().map((r) => (
              <tr key={r.session.id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="py-2">{formatShortDate(r.session.date)}</td>
                <td className="text-right tabular-nums">{formatINR(r.share)}</td>
                <td className="text-right tabular-nums">{formatINR(r.paid)}</td>
                <td className={`text-right tabular-nums font-medium ${tone(r.running)}`}>{formatINR(r.running, { signed: true })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  );
}
