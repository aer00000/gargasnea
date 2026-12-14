import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import placeholderImg from '../assets/placeholderProfilePicture.svg';
import { supabase } from '../supabaseClient';
import styles from './ProfilePicture.module.css';

interface ProfilePictureProps {
  size: number;
  user_id?: string | null;
  linkToProfile?: boolean;
}

function ProfilePicture({ size, user_id, linkToProfile = false }: ProfilePictureProps) {
  const [imgSrc, setImgSrc] = useState<string>(placeholderImg);

  useEffect(() => {
    let isCurrent = true;

    async function fetchProfilePicture() {
      setImgSrc(placeholderImg);

      if (!user_id) {
        return;
      }

      const { data, error } = await supabase
        .from('users')
        .select('avatar_url')
        .eq('id', user_id)
        .maybeSingle<{ avatar_url: string | null }>();

      if (!isCurrent) {
        return;
      }

      if (error) {
        console.error(error);
        return;
      }

      setImgSrc(data?.avatar_url ?? placeholderImg);
    }

    void fetchProfilePicture();

    return () => {
      isCurrent = false;
    };
  }, [user_id]);

  const image = (
    <img
      className={styles.pic}
      width={size}
      height={size}
      src={imgSrc}
      alt="Profile picture"
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = placeholderImg;
      }}
    />
  );

  if (linkToProfile && user_id) {
    return (
      <Link to={`/profile/${user_id}`} aria-label="View profile">
        {image}
      </Link>
    );
  }

  return image;
}

export default ProfilePicture;
