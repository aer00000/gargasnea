import DividerLine from '../DividerLine';
import styles from './Feed.module.css';
import Post from './Post.tsx';

function Feed() {
  return (
    <div className={styles.page}>
      <DividerLine />
      <Post />
      <DividerLine />
      <Post />
      <DividerLine />
      <Post />
    </div>
  );
}

export default Feed;
