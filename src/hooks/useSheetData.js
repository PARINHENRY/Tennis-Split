import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api/sheetsApi.js';
import { newId } from '../utils/dateUtils.js';

/** Pure: apply one queued op to a {players, sessions} snapshot. */
export function applyOp(data, op) {
  const { action, payload } = op;
  switch (action) {
    case 'addPlayer':
      return data.players.some((p) => p.id === payload.player.id)
        ? data : { ...data, players: [...data.players, payload.player] };
    case 'updatePlayer':
      return data.players.some((p) => p.id === payload.player.id)
        ? { ...data, players: data.players.map((p) => (p.id === payload.player.id ? { ...p, ...payload.player } : p)) }
        : { ...data, players: [...data.players, payload.player] };
    case 'addSession':
    case 'updateSession': {
      const s = payload.session;
      return data.sessions.some((x) => x.id === s.id)
        ? { ...data, sessions: data.sessions.map((x) => (x.id === s.id ? s : x)) }
        : { ...data, sessions: [...data.sessions, s] };
    }
    case 'deleteSession':
      return { ...data, sessions: data.sessions.filter((s) => s.id !== payload.id) };
    default:
      return data;
  }
}

export function useSheetData() {
  const [base, setBase] = useState(() => api.loadCache());   // last known server state
  const [queue, setQueue] = useState(() => api.loadQueue()); // FIFO pending ops
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const baseRef = useRef(base);
  const queueRef = useRef(queue);
  const flushing = useRef(false);

  const commitBase = useCallback((next) => { baseRef.current = next; setBase(next); api.saveCache(next); }, []);
  const commitQueue = useCallback((next) => { queueRef.current = next; setQueue(next); api.saveQueue(next); }, []);

  // What the UI shows: server snapshot + all not-yet-synced ops replayed on top.
  const view = useMemo(() => queue.reduce(applyOp, base), [base, queue]);
  const pendingSessionIds = useMemo(
    () => new Set(queue.filter((o) => o.payload.session).map((o) => o.payload.session.id)),
    [queue],
  );

  /** Flush FIFO, then pull. Safe to call from any trigger; concurrent calls are ignored. */
  const sync = useCallback(async () => {
    if (flushing.current || !api.isConfigured()) return;
    if (!navigator.onLine) {
      setError(queueRef.current.length ? 'Offline — changes will sync when you reconnect' : 'Offline — showing saved data');
      return;
    }
    flushing.current = true;
    setSyncing(true);
    let failure = '';
    let again = false;
    try {
      while (queueRef.current.length) {
        const op = queueRef.current[0];
        try {
          await api.sendOp(op);
        } catch (e) {
          if (e instanceof api.PermanentError) {
            failure = `Dropped a change the server rejected: ${e.message}`; // would fail forever; don't block the queue
          } else {
            throw e; // network/HTTP problem: keep op, stop, retry later
          }
        }
        commitBase(applyOp(baseRef.current, op)); // keep snapshot consistent until the next pull
        commitQueue(queueRef.current.filter((o) => o.qid !== op.qid));
      }
      const { players, sessions } = await api.fetchAll();
      commitBase({ players, sessions, lastSynced: new Date().toISOString() });
      setError(failure);
      again = queueRef.current.length > 0; // something was queued during the pull
    } catch (e) {
      setError(navigator.onLine
        ? `${e.message}${queueRef.current.length ? ' — will retry' : ''}`
        : 'Offline — changes will sync when you reconnect');
    } finally {
      flushing.current = false;
      setSyncing(false);
    }
    if (again) sync();
  }, [commitBase, commitQueue]);

  useEffect(() => {
    sync();
    const onVisible = () => { if (document.visibilityState === 'visible') sync(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', sync);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', sync);
    };
  }, [sync]);

  /** Always succeeds locally: enqueue (persisted), show immediately, try to flush. */
  const enqueue = useCallback((action, payload) => {
    const op = { qid: newId(), ts: new Date().toISOString(), action, payload };
    commitQueue([...queueRef.current, op]);
    sync();
  }, [commitQueue, sync]);

  const addPlayer = useCallback(async (name, familyGroup = '') => {
    const clean = name.trim();
    const known = baseRef.current.players.concat(queueRef.current.flatMap((o) => (o.payload.player ? [o.payload.player] : [])));
    const dupe = known.find((p) => p.name.toLowerCase() === clean.toLowerCase());
    if (dupe) return dupe;
    const player = { id: newId(), name: clean, familyGroup: familyGroup.trim(), createdAt: new Date().toISOString() };
    enqueue('addPlayer', { player });
    return player;
  }, [enqueue]);

  const updatePlayer = useCallback(async (id, changes) => {
    const current = queueRef.current.reduce(applyOp, baseRef.current).players.find((p) => p.id === id);
    if (!current) return;
    enqueue('updatePlayer', { player: { ...current, ...changes } });
  }, [enqueue]);

  const saveSession = useCallback(async (session, isEdit) => {
    const rec = { ...session, id: session.id || newId(), updatedAt: new Date().toISOString() };
    enqueue(isEdit ? 'updateSession' : 'addSession', { session: rec });
  }, [enqueue]);

  const removeSession = useCallback(async (id) => { enqueue('deleteSession', { id }); }, [enqueue]);

  return {
    players: view.players, sessions: view.sessions, lastSynced: base.lastSynced,
    pendingCount: queue.length, pendingSessionIds,
    syncing, error, refresh: sync, addPlayer, updatePlayer, saveSession, removeSession,
  };
}
