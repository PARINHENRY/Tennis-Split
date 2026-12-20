import { useState } from 'react';
import Modal from './Modal.jsx';
import { getScriptUrl, setScriptUrl } from '../api/sheetsApi.js';

export default function SettingsModal({ onClose, onSaved }) {
  const [url, setUrl] = useState(getScriptUrl());
  const save = () => { setScriptUrl(url); onSaved(); onClose(); };
  return (
    <Modal title="Settings" onClose={onClose}
      footer={<button onClick={save} className="w-full py-3 rounded-xl bg-emerald-600 text-white font-medium">Save & sync</button>}>
      <label className="block">
        <span className="text-sm text-slate-500">Google Apps Script Web App URL</span>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" inputMode="url"
          className="w-full mt-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" />
      </label>
      <p className="text-xs text-slate-500 mt-2">Stored only on this device. Anyone with this URL can read and edit the group's data, so share it only with the group.</p>
    </Modal>
  );
}
