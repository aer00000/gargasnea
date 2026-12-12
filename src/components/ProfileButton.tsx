import ProfilePicture from './ProfilePicture';
import styles from './TopNav.module.css';

function ProfileButton() {
  return (
    <div className={styles.item}>
      <ProfilePicture size={40} imgSource={null} />
    </div>
  );
}

export default ProfileButton;
