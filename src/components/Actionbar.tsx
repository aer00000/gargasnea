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
  commentCount: number;
  onCommentSection: () => void;
  onShare: () => void;
}

function Actionbar({
  likeCount,
  isLiked,
  onLike,
  commentCount,
  onCommentSection,
  onShare
}: ActionbarProps) {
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
        <button className={styles.action} onClick={onCommentSection}>
          <FaRegComment />
          <p>{commentCount}</p>
        </button>
      </div>
      <div className={styles.action}>
        <button
          className={styles.actionButton}
          onClick={onShare}
          aria-label="Dela inlägg"
        >
          <FaShareFromSquare />
        </button>
      </div>
    </div>
  );
}

export default Actionbar;
