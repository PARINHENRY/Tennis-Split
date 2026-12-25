// Pure money math. ALL amounts are integer paise. No I/O, no Date.now().

/** Parse user text like "12", "12.5", "1,200.75" into integer paise. Returns 0 for empty/invalid. */
export function rupeesToPaise(input) {
  if (input === null || input === undefined) return 0;
  const s = String(input).replace(/[₹,\s]/g, '');
  if (!/^\d*(\.\d*)?$/.test(s) || s === '' || s === '.') return 0;
  const [whole, frac = ''] = s.split('.');
  return parseInt(whole || '0', 10) * 100 + parseInt((frac + '00').slice(0, 2), 10);
}

/** Integer paise -> editable input string ("500" or "500.5"). */
export function paiseToInput(paise) {
  if (!paise) return '';
  const r = Math.floor(paise / 100);
  const p = paise % 100;
  return p === 0 ? String(r) : `${r}.${String(p).padStart(2, '0').replace(/0$/, '')}`;
}

const inr0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Format paise as ₹1,234 (decimals only when needed). `signed` adds +/− prefix. */
export function formatINR(paise, { signed = false } = {}) {
  const abs = Math.abs(paise);
  const body = abs % 100 === 0 ? inr0.format(abs / 100) : inr2.format(abs / 100);
  const sign = paise < 0 ? '-' : signed && paise > 0 ? '+' : '';
  return `${sign}₹${body}`;
}

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Split totalPaise among playerIds. Returns { [playerId]: sharePaise } with sum === totalPaise exactly.
 * The remainder paise go one each to a deterministic, per-session rotating subset so
 * the same person is not always charged the extra paisa.
 */
export function splitShares(totalPaise, playerIds, seed = '') {
  const ids = [...new Set(playerIds)].sort();
  const n = ids.length;
  const out = {};
  if (n === 0) return out;
  const base = Math.floor(totalPaise / n);
  const rem = totalPaise - base * n;
  const start = hashString(String(seed)) % n;
  ids.forEach((id) => { out[id] = base; });
  for (let k = 0; k < rem; k++) out[ids[(start + k) % n]] += 1;
  return out;
}

/** Per-player net for one session: paid - share. Sums to 0 when paid sums to total. */
export function sessionNets(session) {
  const entries = session.entries || [];
  const shares = splitShares(session.totalCostPaise, entries.map((e) => e.playerId), session.id);
  const nets = {};
  for (const e of entries) {
    nets[e.playerId] = (nets[e.playerId] || 0) + e.amountPaidPaise - shares[e.playerId];
  }
  return nets;
}

/** Derive every player's running balance from sessions. Never persisted. */
export function computeBalances(players, sessions) {
  const bal = {};
  players.forEach((p) => { bal[p.id] = 0; });
  for (const s of sessions) {
    const nets = sessionNets(s);
    for (const [pid, net] of Object.entries(nets)) bal[pid] = (bal[pid] || 0) + net;
  }
  return bal;
}

/** Sum of all balances; must be 0 whenever every session is balanced. */
export function sumBalances(balances) {
  return Object.values(balances).reduce((a, b) => a + b, 0);
}

export function sumPaid(entries) {
  return (entries || []).reduce((a, e) => a + (e.amountPaidPaise || 0), 0);
}

/** Players ordered most negative first (owes most → should pay next). */
export function rankPlayers(players, balances) {
  return [...players]
    .map((p) => ({ ...p, balance: balances[p.id] || 0 }))
    .sort((a, b) => a.balance - b.balance || a.name.localeCompare(b.name));
}

export function compareSessions(a, b) {
  return a.date.localeCompare(b.date) || (a.updatedAt || '').localeCompare(b.updatedAt || '') || a.id.localeCompare(b.id);
}

/** Chronological history for a player incl. running balance. */
export function playerHistory(playerId, sessions) {
  let running = 0;
  const rows = [];
  for (const s of [...sessions].sort(compareSessions)) {
    const entry = (s.entries || []).find((e) => e.playerId === playerId);
    if (!entry) continue;
    const shares = splitShares(s.totalCostPaise, s.entries.map((e) => e.playerId), s.id);
    const share = shares[playerId];
    const net = entry.amountPaidPaise - share;
    running += net;
    rows.push({ session: s, share, paid: entry.amountPaidPaise, net, running });
  }
  return rows;
}

/* ---------- Family / shared-pocket netting (display & recommendation only) ---------- */

/** Case-insensitive grouping key; '' means solo. */
export const familyKey = (g) => (g || '').trim().toLowerCase();

/**
 * Merge players with the same non-empty familyGroup into one entry whose balance is the SUM of
 * members' balances. Solo players stay individual. Sorted most negative first.
 * Session cost splitting is unaffected (still per individual).
 */
export function groupBalances(players, balances) {
  const map = new Map();
  for (const p of players) {
    const fk = familyKey(p.familyGroup);
    const key = fk ? `f:${fk}` : `p:${p.id}`;
    let e = map.get(key);
    if (!e) {
      e = { key, family: fk ? p.familyGroup.trim() : '', familyKey: fk, members: [], balance: 0 };
      map.set(key, e);
    }
    const b = balances[p.id] || 0;
    e.members.push({ id: p.id, name: p.name, balance: b });
    e.balance += b;
  }
  return [...map.values()]
    .map((e) => {
      const members = [...e.members].sort((a, b) => a.name.localeCompare(b.name));
      const label = e.family ? `${members.map((m) => m.name).join(' + ')} (${e.family})` : members[0].name;
      return { ...e, members, label };
    })
    .sort((a, b) => a.balance - b.balance || a.label.localeCompare(b.label));
}

/**
 * Who should pay today among the players present? Compares netted (family) balances; returns the
 * tied lowest groups, each with only the members who are actually present.
 */
export function whoPaysToday(selectedIds, players, balances) {
  const present = new Set(selectedIds);
  const groups = groupBalances(players, balances)
    .map((g) => ({ ...g, present: g.members.filter((m) => present.has(m.id)) }))
    .filter((g) => g.present.length > 0);
  if (!groups.length) return [];
  const min = Math.min(...groups.map((g) => g.balance));
  return groups.filter((g) => g.balance === min).map((g) => ({
    key: g.key,
    family: g.family,
    balance: g.balance,
    memberIds: g.present.map((m) => m.id),
    label: g.family ? `${g.present.map((m) => m.name).join(' + ')} (${g.family})` : g.present[0].name,
  }));
}
