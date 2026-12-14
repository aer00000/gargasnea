import { useEffect, useRef, useState } from 'react';
import { MdChevronLeft, MdChevronRight } from 'react-icons/md';
import { Link } from 'react-router';

import placeholderImg from '../../assets/placeholder.jpg';
import { supabase } from '../../supabaseClient';
import Actionbar from '../Actionbar';
import CommentSection from '../CommentSection';
import DividerLine from '../DividerLine';
import ProfilePicture from '../ProfilePicture';
import Subtext from '../Subtext';
import styles from './Post.module.css';

interface AuthorData {
  id: string;
  username: string;
  avatar_url: string | null;
}

export interface PostData {
  id: string;
  user_id: string;
  timestamp: string | number;
  description: string;
  lobby_id: string;
  image_urls: string[] | null;
  route: string | null;
  winning_score: number | null;
  author: AuthorData | null;
}

interface PostProps {
  post: PostData;
}

function Post({ post }: PostProps) {
  const [likeCount, setLikeCount] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [commentCount, setCommentCount] = useState<number>(0);
  const [showComments, setShowComments] = useState(false);
  const [playerCount, setPlayerCount] = useState<number>(0);
  const [copyNotificationId, setCopyNotificationId] = useState<number | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  //Karusell
  const [currentSlide, setCurrentSlide] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  const images =
    post.image_urls && post.image_urls.length > 0 ? post.image_urls : [placeholderImg];
  const hasMultipleImages = images.length > 1;
  const authorName = post.author?.username ?? 'Spelare';
  const profilePath = `/profile/${post.user_id}`;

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
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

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

  useEffect(() => {
    async function fetchPlayerCount() {
      if (!post.lobby_id) {
        return;
      }

      const { count, error } = await supabase
        .from('lobby_players')
        .select('user_id', { count: 'exact', head: true })
        .eq('lobby_id', post.lobby_id);

      if (error) {
        console.error(error);
        return;
      }

      setPlayerCount(count ?? 1);
    }

    void fetchPlayerCount();
  }, [post.lobby_id]);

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

  async function handleShare() {
    const postUrl = `${window.location.origin}/post/${post.id}`;

    try {
      await navigator.clipboard.writeText(postUrl);

      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }

      setCopyNotificationId((prev) => (prev ?? 0) + 1);

      copyTimeoutRef.current = setTimeout(() => {
        setCopyNotificationId(null);
      }, 3000);

    } catch (error) {
      console.error('Could not copy link:', error);
    }
  }

  function handlePrevSlide() {
    setCurrentSlide((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  }

  function handleNextSlide() {
    setCurrentSlide((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  }

  function handleTouchStart(clientX: number) {
    touchStartXRef.current = clientX;
  }

  function handleTouchEnd(clientX: number) {
    if (touchStartXRef.current === null || !hasMultipleImages) {
      return;
    }
    const deltaX = clientX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (deltaX > 40) {
      handlePrevSlide();
    } else if (deltaX < -40) {
      handleNextSlide();
    }
  }

  const activeImage = images.at(currentSlide) ?? placeholderImg;

  return (
    <div className={styles.container}>
      {showComments && (
        <CommentSection
          postId={post.id}
          onOutsideClick={() => setShowComments((prev) => !prev)}
        />
      )}

      {copyNotificationId !== null && (
        <div
          key={copyNotificationId}
          className={styles.copyUrlContainer}
          role="status"
        >
          <p>Länk kopierad!</p>
        </div>
      )}
      
      <div className={styles.postHeaderContainer}>
        <ProfilePicture size={50} user_id={post.user_id} linkToProfile />
        <div className={styles.postNameContainer}>
          <div className={styles.headerTopRow}>
            <Link to={profilePath} className={styles.authorLink}>
              <h5>
                {authorName}
                {playerCount <= 1 ? null : <b> +{playerCount - 1}</b>}
              </h5>
            </Link>
            {post.winning_score !== null && (
              <span className={styles.scoreBadge}>{post.winning_score} sips</span>
            )}
          </div>
          <Subtext>{new Date(post.timestamp).toLocaleString('sv-SE')}</Subtext>
        </div>
      </div>

      <div
        className={styles.imageContainer}
        onTouchStart={(e) => {
          const touch = e.touches.item(0);
          if (e.touches.length > 0) {
            handleTouchStart(touch.clientX);
          }
        }}
        onTouchEnd={(e) => {
          const touch = e.changedTouches.item(0);
          if (e.changedTouches.length > 0) {
            handleTouchEnd(touch.clientX);
          }
        }}
      >
        <img
          className={styles.postImage}
          src={activeImage}
          alt={`${authorName} runda ${String(currentSlide + 1)}`}
        />

        {hasMultipleImages && (
          <>
            <span className={styles.slideCounter}>
              {currentSlide + 1} / {images.length}
            </span>

            <button
              type="button"
              aria-label="Föregående bild"
              className={`${styles.carouselBtn} ${styles.carouselBtnPrev}`}
              onClick={handlePrevSlide}
            >
              <MdChevronLeft />
            </button>

            <button
              type="button"
              aria-label="Nästa bild"
              className={`${styles.carouselBtn} ${styles.carouselBtnNext}`}
              onClick={handleNextSlide}
            >
              <MdChevronRight />
            </button>

            <div className={styles.dotsContainer}>
              {images.map((imgUrl, index) => (
                <button
                  key={`${imgUrl}-${String(index)}`}
                  type="button"
                  aria-label={`Gå till bild ${String(index + 1)}`}
                  className={`${styles.dot} ${
                    index === currentSlide ? styles.dotActive : ''
                  }`}
                  onClick={() => setCurrentSlide(index)}
                />
              ))}
            </div>
          </>
        )}
      </div>
      <div className={styles.postBodyContainer}>
        <Actionbar
          likeCount={likeCount}
          isLiked={isLiked}
          onLike={handleLike}
          commentCount={commentCount}
          onCommentSection={() => setShowComments((prev) => !prev)}
          onShare={() => void handleShare()}
        />
        <DividerLine />
        <p>
          <Link to={profilePath} className={styles.authorLink}>
            <b>{authorName}</b>
          </Link>{' '}
          {post.description}
        </p>
        {post.route && <Subtext>{post.route}</Subtext>}
      </div>
    </div>
  );
}

export default Post;
