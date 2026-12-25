import Modal from './Modal.jsx';
import { isConfigured } from '../api/sheetsApi.js';

export default function SettingsModal({ onClose }) {
  return (
    <Modal title="Settings" onClose={onClose}
      footer={<button onClick={onClose} className="w-full py-3 rounded-xl bg-emerald-600 text-white font-medium">Done</button>}>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        {isConfigured() ? "Connected to the group's Google Sheet." : 'Google Sheet URL is not set up (see src/config.js).'}
      </p>
    </Modal>
  );
}
