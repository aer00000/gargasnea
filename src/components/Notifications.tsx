import styles from './TopNav.module.css';

import { FaBell } from 'react-icons/fa';

function Notifications() {
  return (
    <div className={styles.item}>
      <FaBell />
    </div>
  );
}

export default Notifications;
