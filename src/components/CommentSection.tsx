import { useEffect, useState } from 'react';
import { MdSend } from 'react-icons/md';

import { supabase } from '../supabaseClient';
import Comment from './Comment';
import styles from './CommentSection.module.css';
import DividerLine from './DividerLine';

interface CommentSectionProps {
  postId: string;
  onOutsideClick: () => void;
}

interface commentData {
  id: string;
  post_id: string;
  timestamp: string;
  text: string;
  user_id: string;
}

function CommentSection({ postId, onOutsideClick }: CommentSectionProps) {
  const [comments, setComments] = useState<commentData[]>([]);
  const [comment, setComment] = useState<string>('');

  useEffect(() => {
    async function fetchComments() {
      const { data, error } = await supabase
        .from('post_comments')
        .select('*')
        .eq('post_id', postId)
        .order('timestamp', { ascending: false });

      if (error) {
        console.error(error);
        return;
      }

      setComments(data);
    }

    void fetchComments();
  }, [postId]);

  async function sendComment() {
    if (!comment.trim()) {
      return;
    }

    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      return;
    }

    const { data, error } = await supabase
      .from('post_comments')
      .insert({
        post_id: postId,
        user_id: user.id,
        text: comment.trim()
      })
      .select()
      .select()
      .single<commentData>();

    if (error) {
      console.error(error);
      return;
    }

    setComments((prev) => [data, ...prev]);
    setComment('');
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.exitCommentSectionHitbox} onClick={onOutsideClick} />
      <div className={styles.sectionContainer}>
        <div className={styles.sectionHeader}>
          <h5>
            <b>Kommentarer</b>
          </h5>
          <DividerLine />
        </div>
        <div className={styles.commentsListContainer}>
          {comments.length === 0 ? (
            <div className={styles.emptySection}>Här var det tomt.</div>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className={styles.postContainer}>
                <Comment
                  timestamp={comment.timestamp}
                  text={comment.text}
                  user_id={comment.user_id}
                />
              </div>
            ))
          )}
        </div>
        <DividerLine />
        <div className={styles.sectionFooter}>
          <div className={styles.inputContainer}>
            <label>
              <input
                type="text"
                placeholder="Kommentera"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
          </div>

          <button className={styles.sendButton} onClick={() => void sendComment()}>
            <MdSend />
          </button>
        </div>
      </div>
    </div>
  );
}

export default CommentSection;
