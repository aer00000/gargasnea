import { Link } from 'react-router';

import { useUserData } from '../hooks/useUserData';
import ProfilePicture from './ProfilePicture';
import styles from './TopNav.module.css';

function ProfileButton() {
  const { userData } = useUserData();

  return (
    <Link to="/profile" className={styles.item} aria-label="Profile">
      <ProfilePicture
        size={40}
        imgSource={userData?.avatar_url ?? null}
      />
    </Link>
  );
}

export default ProfileButton;