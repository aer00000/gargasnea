import { useEffect, useState } from 'react';

import placeholderImg from '../../assets/placeholder.jpg';
import { supabase } from '../../supabaseClient';
import Actionbar from '../Actionbar';
import CommentSection from '../CommentSection';
import DividerLine from '../DividerLine';
import ProfilePicture from '../ProfilePicture';
import Subtext from '../Subtext';
import styles from './Post.module.css';

export interface PostData {
  id: string;
  user_id: string;
  timestamp: number;
  description: string;
  author: AuthorData;
}

interface AuthorData {
  id: string;
  username: string;
  avatar_url: string | null;
}

interface PostProps {
  post: PostData;
}

function Post({ post }: PostProps) {
  const [likeCount, setLikeCount] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [commentCount, setCommentCount] = useState<number>(0);
  const [showComments, setShowComments] = useState(false);

  useEffect(() => {
    async function fetchLikes() {
      const { count, error } = await supabase
        .from('post_likes')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', post.id);

      if (error) {
        console.error(error);
        return;
      }

      setLikeCount(count ?? 0);

      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (!user) {
        return;
      }

      // Kontrollera om användaren gillat inlägget
      const { data: like, error: likeError } = await supabase
        .from('post_likes')
        .select('post_id')
        .eq('post_id', post.id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (likeError) {
        console.error(likeError);
        return;
      }

      setIsLiked(like !== null);
    }

    void fetchLikes();
  }, [post.id]);

  useEffect(() => {
    async function fetchCommentCount() {
      const { count, error } = await supabase
        .from('post_comments')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', post.id);

      if (error) {
        console.error(error);
        return;
      }

      setCommentCount(count ?? 0);
    }

    void fetchCommentCount();
  }, [post.id]);

  async function handleLike() {
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      return;
    }

    if (isLiked) {
      // Ta bort like

      const { error } = await supabase
        .from('post_likes')
        .delete()
        .eq('post_id', post.id)
        .eq('user_id', user.id);

      if (error) {
        console.error(error);
        return;
      }

      setIsLiked(false);
      setLikeCount((prev) => prev - 1);
    } else {
      // Lägg till like

      const { error } = await supabase.from('post_likes').insert({
        post_id: post.id,
        user_id: user.id
      });

      if (error) {
        console.error(error);
        return;
      }

      setIsLiked(true);
      setLikeCount((prev) => prev + 1);
    }
  }

  return (
    <div className={styles.container}>
      {showComments && (
        <CommentSection
          postId={post.id}
          onOutsideClick={() => setShowComments((prev) => !prev)}
        />
      )}
      <div className={styles.postHeaderContainer}>
        <ProfilePicture size={50} user_id={post.author.id} linkToProfile />
        <div className={styles.postNameContainer}>
          <h5>{post.author.username} +5</h5>
          <Subtext>{new Date(post.timestamp).toLocaleString('sv-SE')}</Subtext>
        </div>
      </div>
      <div className={styles.imageContainer}>
        <img className={styles.postImage} src={placeholderImg} alt="temp" />
      </div>
      <div className={styles.postBodyContainer}>
        <Actionbar
          likeCount={likeCount}
          isLiked={isLiked}
          onLike={handleLike}
          commentCount={commentCount}
          onCommentSection={() => setShowComments((prev) => !prev)}
        />
        <DividerLine />
        <p>
          <span>
            <b>{post.author.username}</b>
          </span>{' '}
          {post.description}
        </p>
        <Subtext>Lion bar -&gt; pigeon street -&gt; diddy bar</Subtext>
      </div>
    </div>
  );
}

export default Post;
