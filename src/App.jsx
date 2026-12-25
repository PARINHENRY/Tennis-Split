import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Settings, Sun, Moon, HandCoins, WifiOff, Users } from 'lucide-react';
import { useSheetData } from './hooks/useSheetData.js';
import { computeBalances } from './utils/balanceUtils.js';
import { toISODate } from './utils/dateUtils.js';
import CalendarGrid from './components/CalendarGrid.jsx';
import DayDrawer from './components/DayDrawer.jsx';
import SessionModal from './components/SessionModal.jsx';
import WhoPaysTodayModal from './components/WhoPaysTodayModal.jsx';
import PlayerLeaderboard from './components/PlayerLeaderboard.jsx';
import PlayerHistoryModal from './components/PlayerHistoryModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import ManagePlayersModal from './components/ManagePlayersModal.jsx';
import RecentGames from './components/RecentGames.jsx';
import { FamilyPlayersContext } from './utils/familyUtils.js';

const firstOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);

export default function App() {
  const { players, sessions, lastSynced, pendingCount, pendingSessionIds, syncing, error, refresh, addPlayer, updatePlayer, saveSession, removeSession } = useSheetData();
  const [month, setMonth] = useState(() => firstOfMonth(new Date()));
  const [dayDate, setDayDate] = useState(null);       // day drawer
  const [sessionUi, setSessionUi] = useState(null);   // { date, session? }
  const [whoPays, setWhoPays] = useState(false);
  const [managePlayers, setManagePlayers] = useState(false);
  const [historyId, setHistoryId] = useState(null);
  const [settings, setSettings] = useState(false);
  const [dark, setDark] = useState(() => {
    const s = localStorage.getItem('ttx.theme');
    return s ? s === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('ttx.theme', dark ? 'dark' : 'light');
  }, [dark]);

  const balances = useMemo(() => computeBalances(players, sessions), [players, sessions]);
  const playersById = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p])), [players]);
  const sessionsByDate = useMemo(() => {
    const m = {};
    sessions.forEach((s) => { (m[s.date] ||= []).push(s); });
    return m;
  }, [sessions]);
  const todayISO = toISODate(new Date());

  const onSelectDate = (iso) => {
    if ((sessionsByDate[iso] || []).length) setDayDate(iso);
    else setSessionUi({ date: iso });
  };

  const shift = (n) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const syncedLabel = lastSynced
    ? new Date(lastSynced).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : 'never';
  const historyPlayer = historyId && playersById[historyId];

  return (
    <FamilyPlayersContext.Provider value={players}>
    <div className="min-h-dvh pb-[env(safe-area-inset-bottom)]">
      <header className="sticky top-0 z-30 bg-emerald-600 text-white pt-[env(safe-area-inset-top)]">
        <div className="max-w-5xl mx-auto px-3 py-2 flex items-center justify-between">
          <div>
            <h1 className="font-bold leading-tight">🏓 Tennis Split</h1>
            <p className="text-[11px] opacity-90">Last synced: {syncedLabel}</p>
          </div>
          <div className="flex items-center">
            {pendingCount > 0 && <span className="mr-1 px-2 py-0.5 rounded-full bg-white/20 text-xs font-medium" aria-live="polite">{pendingCount} pending</span>}
            <button onClick={refresh} aria-label="Refresh / Sync" className="p-2 rounded-full hover:bg-white/15"><RefreshCw size={20} className={syncing ? 'animate-spin' : ''} /></button>
            <button onClick={() => setManagePlayers(true)} aria-label="Manage players" className="p-2 rounded-full hover:bg-white/15"><Users size={20} /></button>
            <button onClick={() => setDark((d) => !d)} aria-label="Toggle theme" className="p-2 rounded-full hover:bg-white/15">{dark ? <Sun size={20} /> : <Moon size={20} />}</button>
            <button onClick={() => setSettings(true)} aria-label="Settings" className="p-2 rounded-full hover:bg-white/15"><Settings size={20} /></button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-3 space-y-3">
        {error && (
          <div role="status" className="flex items-center gap-2 text-sm rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 px-3 py-2">
            <WifiOff size={16} /> {error}
          </div>
        )}

        <button onClick={() => setWhoPays(true)}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-lg font-semibold shadow">
          <HandCoins size={24} /> Who pays today?
        </button>

        <div className="grid gap-3 lg:grid-cols-[1fr_340px] items-start">
          <CalendarGrid pendingSessionIds={pendingSessionIds} month={month} sessionsByDate={sessionsByDate} todayISO={todayISO}
            onPrev={() => shift(-1)} onNext={() => shift(1)} onToday={() => setMonth(firstOfMonth(new Date()))} onSelectDate={onSelectDate} />
          <div className="lg:sticky lg:top-20">
            <PlayerLeaderboard players={players} balances={balances} onSelect={setHistoryId} />
          </div>
        </div>

        <RecentGames sessions={sessions} playersById={playersById} pendingSessionIds={pendingSessionIds}
          onSelect={(s) => setSessionUi({ date: s.date, session: s })} />
      </main>

      {dayDate && !sessionUi && (
        <DayDrawer pendingSessionIds={pendingSessionIds} date={dayDate} sessions={sessionsByDate[dayDate] || []} playersById={playersById}
          onClose={() => setDayDate(null)}
          onAdd={() => setSessionUi({ date: dayDate })}
          onEdit={(s) => setSessionUi({ date: s.date, session: s })} />
      )}
      {sessionUi && (
        <SessionModal key={sessionUi.session?.id || 'new'} date={sessionUi.date} session={sessionUi.session} players={players}
          onAddPlayer={addPlayer}
          onSave={async (s, isEdit) => { await saveSession(s, isEdit); setSessionUi(null); setDayDate(null); }}
          onDelete={async (id) => { await removeSession(id); setSessionUi(null); setDayDate(null); }}
          onClose={() => setSessionUi(null)} />
      )}
      {whoPays && <WhoPaysTodayModal players={players} balances={balances} onClose={() => setWhoPays(false)} />}
      {historyPlayer && <PlayerHistoryModal player={historyPlayer} sessions={sessions} balance={balances[historyPlayer.id] || 0} onClose={() => setHistoryId(null)} />}
      {managePlayers && <ManagePlayersModal players={players} onAdd={addPlayer} onUpdate={updatePlayer} onClose={() => setManagePlayers(false)} />}
      {settings && <SettingsModal onClose={() => setSettings(false)} />}
    </div>
    </FamilyPlayersContext.Provider>
  );
}
