import { FaRegComment } from 'react-icons/fa';
import { FaShareFromSquare } from 'react-icons/fa6';
import { IoBeerOutline } from 'react-icons/io5';
import { IoBeer } from 'react-icons/io5';

import styles from './Actionbar.module.css';

export interface ActionbarData {
  likes_count: number;
}

interface ActionbarProps {
  likeCount: number;
  isLiked: boolean;
  onLike: () => Promise<void>;
}

function Actionbar({ likeCount, isLiked, onLike }: ActionbarProps) {
  return (
    <div className={styles.actionBar}>
      <div className={styles.left}>
        <button
          className={styles.action}
          onClick={() => void onLike()}
          aria-pressed={isLiked}
        >
          {isLiked ? <IoBeer /> : <IoBeerOutline />}
          <p>{likeCount}</p>
        </button>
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
