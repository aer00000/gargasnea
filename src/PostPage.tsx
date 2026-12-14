import { useEffect, useState } from 'react';
import { MdArrowBack } from 'react-icons/md';
import { useNavigate, useParams } from 'react-router';

import Post from './components/home/Post';
import type { PostData } from './components/home/Post.tsx';
import NavbarWrapper from './components/NavbarWrapper';
import styles from './components/TopNav.module.css';
import { supabase } from './supabaseClient';

function PostPage() {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();

  const [postData, setPostData] = useState<PostData>();

  useEffect(() => {
    if (!postId) {
      return;
    }

    async function fetchPostData() {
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
        .eq('id', postId)
        .single()
        .overrideTypes<PostData>();

      if (error) {
        console.error(error);
        return;
      }

      setPostData(data);
    }

    void fetchPostData();
  }, [postId]);

  return (
    <NavbarWrapper
      topLeft={
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Tillbaka"
          onClick={() => void navigate(-1)}
        >
          <MdArrowBack />
        </button>
      }
    >
      {postData ? (
        <Post post={postData} />
      ) : (
        <div>
          <p>Inlägget hittades inte.</p>
        </div>
      )}
    </NavbarWrapper>
  );
}

export default PostPage;
