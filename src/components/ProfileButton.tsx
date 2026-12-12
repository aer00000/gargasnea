import styles from './TopNav.module.css';

import ProfilePicture from './ProfilePicture';

function ProfileButton() {
  return (
    <div className={styles.item}>
      <ProfilePicture size={40} imgSource={null} />
    </div>
  );
}

export default ProfileButton;
