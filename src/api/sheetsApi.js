const CACHE_KEY = 'ttx.cache.v1';

import { DEFAULT_APPS_SCRIPT_URL } from '../config.js';

// Any URL saved by an older version's Settings override is discarded.
try { localStorage.removeItem('ttx.appsScriptUrl'); } catch { /* ignore */ }

export function getScriptUrl() {
  return (import.meta.env.VITE_APPS_SCRIPT_URL || DEFAULT_APPS_SCRIPT_URL || '').trim();
}

/** False while the URL is empty or still the YOUR_SCRIPT_ID placeholder. */
export function isConfigured() {
  const u = getScriptUrl();
  return !!u && !u.includes('YOUR_SCRIPT_ID');
}

export function loadCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (c && Array.isArray(c.players) && Array.isArray(c.sessions)) return c;
  } catch { /* ignore corrupt cache */ }
  return { players: [], sessions: [], lastSynced: null };
}

export function saveCache(data) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch { /* quota */ }
}

const QUEUE_KEY = 'ttx.pendingSyncQueue.v1';

export function loadQueue() {
  try {
    const q = JSON.parse(localStorage.getItem(QUEUE_KEY));
    if (Array.isArray(q)) return q;
  } catch { /* corrupt queue → start empty */ }
  return [];
}

export function saveQueue(queue) {
  try { localStorage.setItem(QUEUE_KEY, JSON.stringify(queue)); } catch { /* quota */ }
}

/** Server rejected the request (ok:false). Retrying will not help. */
export class PermanentError extends Error {}

async function parse(res) {
  if (!res.ok) throw new Error(`Server error ${res.status}`); // retryable
  let json;
  try { json = await res.json(); } catch { throw new Error('Unexpected response. Is the Web App deployed for "Anyone"?'); }
  if (!json.ok) throw new PermanentError(json.error || 'Request failed');
  return json;
}

function requireUrl() {
  const url = getScriptUrl();
  if (!url) throw new Error('No Google Apps Script URL set. Open Settings to add it.');
  return url;
}

/** GET → { players, sessions } */
export async function fetchAll() {
  const json = await parse(await fetch(requireUrl(), { method: 'GET', redirect: 'follow' }));
  return { players: json.players || [], sessions: json.sessions || [] };
}

/**
 * Send one queued operation. POST as text/plain to avoid CORS preflight on Apps Script.
 * Idempotent server-side: addPlayer/addSession/updateSession upsert by client id, deleteSession of a missing id succeeds.
 * Network/HTTP failures throw a plain Error (retry later); server validation failures throw PermanentError.
 */
export async function sendOp(op) {
  const res = await fetch(requireUrl(), {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: op.action, ...op.payload, opId: op.qid, clientTs: op.ts }),
  });
  return parse(res);
}
