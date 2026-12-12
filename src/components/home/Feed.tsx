import { useEffect, useState } from 'react';

import { supabase } from '../../supabaseClient';
import DividerLine from '../DividerLine';
import styles from './Feed.module.css';
import type { PostData } from './Post.tsx';
import Post from './Post.tsx';

function Feed() {
  const [posts, setPosts] = useState<PostData[]>([]);

  useEffect(() => {
    async function fetchPosts() {
      const { data, error } = await supabase.from('posts').select('*');

      if (error) {
        console.error(error);
        return;
      }

      setPosts(data);
    }

    void fetchPosts();
  }, []);

  return (
    <div className={styles.page}>
      {posts.map((post) => (
        <>
          <Post post={post} />
          <DividerLine />
        </>
      ))}
    </div>
  );
}

export default Feed;
