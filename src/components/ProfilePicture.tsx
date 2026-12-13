import { useEffect, useState } from 'react';

import placeholderImg from '../assets/placeholder.jpg';
import { supabase } from '../supabaseClient';
import styles from './ProfilePicture.module.css';

interface ProfilePictureProps {
  size: number;
  user_id?: string | null;
}

function ProfilePicture({ size, user_id }: ProfilePictureProps) {
  const [imgSrc, setImgSrc] = useState<string>(placeholderImg);

  useEffect(() => {
    let isCurrent = true;

    async function fetchProfilePicture() {
      if (!user_id) {
        setImgSrc(placeholderImg);
        return;
      }

      const { data, error } = await supabase
        .from('users')
        .select('avatar_url')
        .eq('id', user_id)
        .maybeSingle();

      if (!isCurrent) return;

      if (error) {
        console.error(error);
        setImgSrc(placeholderImg);
        return;
      }

      setImgSrc(data?.avatar_url || placeholderImg);
    }

    void fetchProfilePicture();

    return () => {
      isCurrent = false;
    };
  }, [user_id]);

  return (
    <img
      className={styles.pic}
      width={size}
      height={size}
      src={imgSrc}
      alt="Profile picture"
      onError={(e) => {
        e.currentTarget.src = placeholderImg;
      }}
    />
  );
}

export default ProfilePicture;
