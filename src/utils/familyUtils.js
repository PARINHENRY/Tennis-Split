import { createContext, useContext, useMemo } from 'react';
import { familyKey } from './balanceUtils.js';

// Static class strings so Tailwind keeps them. 10 distinct high-contrast colors.
export const FAMILY_PALETTE = [
  { name: 'purple', hex: '#7c3aed', bg: 'bg-purple-50 dark:bg-purple-950/30', border: 'border-l-purple-600', borderAll: 'border-purple-600', text: 'text-purple-700 dark:text-purple-300', dot: 'bg-purple-600', badge: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200' },
  { name: 'teal', hex: '#0d9488', bg: 'bg-teal-50 dark:bg-teal-950/30', border: 'border-l-teal-600', borderAll: 'border-teal-600', text: 'text-teal-700 dark:text-teal-300', dot: 'bg-teal-600', badge: 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-200' },
  { name: 'amber', hex: '#d97706', bg: 'bg-amber-50 dark:bg-amber-950/30', border: 'border-l-amber-600', borderAll: 'border-amber-600', text: 'text-amber-700 dark:text-amber-300', dot: 'bg-amber-600', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200' },
  { name: 'rose', hex: '#e11d48', bg: 'bg-rose-50 dark:bg-rose-950/30', border: 'border-l-rose-600', borderAll: 'border-rose-600', text: 'text-rose-700 dark:text-rose-300', dot: 'bg-rose-600', badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200' },
  { name: 'blue', hex: '#2563eb', bg: 'bg-blue-50 dark:bg-blue-950/30', border: 'border-l-blue-600', borderAll: 'border-blue-600', text: 'text-blue-700 dark:text-blue-300', dot: 'bg-blue-600', badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200' },
  { name: 'emerald', hex: '#059669', bg: 'bg-emerald-50 dark:bg-emerald-950/30', border: 'border-l-emerald-600', borderAll: 'border-emerald-600', text: 'text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-600', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200' },
  { name: 'indigo', hex: '#4f46e5', bg: 'bg-indigo-50 dark:bg-indigo-950/30', border: 'border-l-indigo-600', borderAll: 'border-indigo-600', text: 'text-indigo-700 dark:text-indigo-300', dot: 'bg-indigo-600', badge: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200' },
  { name: 'cyan', hex: '#0891b2', bg: 'bg-cyan-50 dark:bg-cyan-950/30', border: 'border-l-cyan-600', borderAll: 'border-cyan-600', text: 'text-cyan-700 dark:text-cyan-300', dot: 'bg-cyan-600', badge: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-200' },
  { name: 'orange', hex: '#ea580c', bg: 'bg-orange-50 dark:bg-orange-950/30', border: 'border-l-orange-600', borderAll: 'border-orange-600', text: 'text-orange-700 dark:text-orange-300', dot: 'bg-orange-600', badge: 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-200' },
  { name: 'pink', hex: '#db2777', bg: 'bg-pink-50 dark:bg-pink-950/30', border: 'border-l-pink-600', borderAll: 'border-pink-600', text: 'text-pink-700 dark:text-pink-300', dot: 'bg-pink-600', badge: 'bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-200' },
];

/** Sorted unique normalized family keys across all players. */
function sortedFamilyKeys(allPlayers) {
  return [...new Set((allPlayers || []).map((p) => familyKey(p.familyGroup)).filter(Boolean))].sort();
}

/**
 * Unique, deterministic color per family: index in the alphabetically sorted list of all family names.
 * Up to 10 families never collide, and every device computes the same result. null for solo/empty.
 */
export function getFamilyColor(familyGroup, allPlayers) {
  const k = familyKey(familyGroup);
  if (!k) return null;
  const keys = sortedFamilyKeys(allPlayers);
  let i = keys.indexOf(k);
  if (i < 0) i = keys.length; // not (yet) in the list, e.g. being typed
  return FAMILY_PALETTE[i % FAMILY_PALETTE.length];
}

/** Provide players once at the top (App) so any component can color a family consistently. */
export const FamilyPlayersContext = createContext([]);

export function useFamilyColor() {
  const players = useContext(FamilyPlayersContext);
  return useMemo(() => (group) => getFamilyColor(group, players), [players]);
}

/** Distinct existing family names (first-seen casing), sorted. */
export function familyNames(players) {
  const seen = new Map();
  players.forEach((p) => { const k = familyKey(p.familyGroup); if (k && !seen.has(k)) seen.set(k, p.familyGroup.trim()); });
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

/** Reuse the existing casing if the typed family already exists. */
export function canonicalFamily(input, players) {
  const v = (input || '').trim();
  if (!v) return '';
  return familyNames(players).find((n) => familyKey(n) === familyKey(v)) || v;
}
