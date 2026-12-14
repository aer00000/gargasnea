import { useEffect, useState } from 'react';

import { supabase } from '../../supabaseClient';
import DividerLine from '../DividerLine';
import styles from './Feed.module.css';
import type { PostData } from './Post.tsx';
import Post from './Post.tsx';

function Feed() {
  const [posts, setPosts] = useState<PostData[]>([]);

  useEffect(() => {
    let isCurrent = true;

    async function fetchPosts() {
      const { data, error } = await supabase
        .from('posts')
        .select(
          `
          id,
          user_id,
          timestamp,
          description,
          lobby_id,
          image_urls,
          route,
          winning_score,
        author:users!posts_user_id_fkey (
          username,
          avatar_url
        )
      `
        )
        .order('timestamp', { ascending: false })
        .overrideTypes<PostData[]>();

      if (!isCurrent) {
        return;
      }

      if (error) {
        console.error(error);
        return;
      }

      setPosts(data);
    }

    void fetchPosts();

    return () => {
      isCurrent = false;
    };
  }, []);

  return (
    <div className={styles.page}>
      {posts.length === 0 && <p className={styles.emptyText}>Inga inlägg funna</p>}
      {posts.map((post) => (
        <div key={post.id} className={styles.postContainer}>
          <DividerLine />
          <Post post={post} />
        </div>
      ))}
    </div>
  );
}

export default Feed;
