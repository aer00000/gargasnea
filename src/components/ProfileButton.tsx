import { Link } from 'react-router';

import ProfilePicture from './ProfilePicture';
import styles from './TopNav.module.css';

function ProfileButton() {
  return (
    <Link to="/profile" className={styles.item} aria-label="Profile">
      <ProfilePicture size={40} imgSource={null} />
    </Link>
  );
}

export default ProfileButton;
