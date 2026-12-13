import { useEffect, useState } from 'react';

//import placeholderImg from '../assets/placeholder.jpg';
import { supabase } from '../supabaseClient';
import styles from './Comment.module.css';
import ProfilePicture from './ProfilePicture';

interface commentProps {
  timestamp: string;
  text: string;
  user_id: string;
}

interface userData {
  username: string;
  avatar_url: string | null;
}

function Comment({ timestamp, text, user_id }: commentProps) {
  const [userData, setUserData] = useState<userData | null>(null);

  useEffect(() => {
    async function fetchUserData() {
      const { data, error } = await supabase
        .from('users')
        .select('username, avatar_url')
        .eq('id', user_id)
        .single();

      if (error) {
        console.error(error);
        return;
      }

      setUserData(data);
    }

    void fetchUserData();
  }, [user_id]);

  return !userData ? null : (
    <div className={styles.container}>
      <div>
        <ProfilePicture size={35} imgSource={userData.avatar_url} />
      </div>
      <div className={styles.commentBody}>
        <div>
          <span>
            <b>{userData.username}</b>
            <span> • {new Date(timestamp).toLocaleDateString()}</span>
          </span>
        </div>
        {text}
      </div>
    </div>
  );
}

export default Comment;
