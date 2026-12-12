import { FaBell } from 'react-icons/fa';

import styles from './TopNav.module.css';

function Notifications() {
  return (
    <div className={styles.item}>
      <FaBell />
    </div>
  );
}

export default Notifications;
