import { FaRegComment } from 'react-icons/fa';
import { FaShareFromSquare } from 'react-icons/fa6';
import { IoBeerOutline } from 'react-icons/io5';
// import { IoBeer } from 'react-icons/io5';

import styles from './Actionbar.module.css';

function Actionbar() {
  return (
    <div className={styles.actionBar}>
      <div className={styles.left}>
        <div className={styles.action}>
          <IoBeerOutline />
          <p>67,5 t</p>
        </div>
        <div className={styles.action}>
          <FaRegComment />
          <p>225</p>
        </div>
      </div>
      <div className={styles.action}>
        <FaShareFromSquare />
      </div>
    </div>
  );
}

export default Actionbar;
