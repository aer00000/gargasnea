import { useState } from 'react';
import {
  MdClose,
  MdLogout,
  MdNotificationsNone,
  MdOutlineInfo,
  MdPublic
} from 'react-icons/md';
import styles from './Settings.module.css';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  onLogout: () => void;
}

export default function SettingsModal({
  isOpen,
  onClose,
  email,
  onLogout
}: SettingsModalProps) {
  const [notifications, setNotifications] = useState(true);
  const [publicLeaderboard, setPublicLeaderboard] = useState(true);

  if (!isOpen) return null;

  return (
    <div
      className={styles.backdrop}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Inställningar"
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Inställningar</h2>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Stäng inställningar"
          >
            <MdClose />
          </button>
        </div>

        <div className={styles.section}>
          <p className={styles.sectionTitle}>Konto</p>
          <div className={styles.infoRow}>
            <span>Inloggad som</span>
            <strong>{email || 'Okänd'}</strong>
          </div>
        </div>

        <div className={styles.section}>
          <p className={styles.sectionTitle}>Preferenser</p>

          <label className={styles.toggleRow}>
            <span className={styles.rowLabel}>
              <MdNotificationsNone className={styles.icon} />
              Notiser vid nya rundor
            </span>
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
            />
          </label>
        </div>

        <div className={styles.section}>
          <p className={styles.sectionTitle}>Om appen</p>
          <div className={styles.infoRow}>
            <span className={styles.rowLabel}>
              <MdOutlineInfo className={styles.icon} />
              Jag älskar öl
            </span>
          </div>
          <p className={styles.version}>Gargasnea v1.0 • Campus Norrköping 🍻</p>
        </div>

        <button type="button" className={styles.logoutBtn} onClick={onLogout}>
          <MdLogout />
          Logga ut
        </button>
      </div>
    </div>
  );
}
