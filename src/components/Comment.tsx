import { useEffect, useState } from 'react';

//import placeholderImg from '../assets/placeholderProfilePicture.svg';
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
}

function Comment({ timestamp, text, user_id }: commentProps) {
  const [userData, setUserData] = useState<userData | null>(null);

  useEffect(() => {
    async function fetchUserData() {
      const { data, error } = await supabase
        .from('users')
        .select('username')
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
        <ProfilePicture size={35} user_id={user_id} linkToProfile />
      </div>
      <div className={styles.commentBody}>
        <div>
          <span>
            <b>{userData.username}</b>
            <span> • {new Date(timestamp).toLocaleString()}</span>
          </span>
        </div>
        {text}
      </div>
    </div>
  );
}

export default Comment;
