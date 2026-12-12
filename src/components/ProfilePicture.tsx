import placeholderImg from '../assets/placeholder.jpg';
import styles from './ProfilePicture.module.css';

interface ProfilePictureProps {
  size: number;
  imgSource?: string | null;
}

function ProfilePicture({ size, imgSource }: ProfilePictureProps) {
  const src = imgSource ?? placeholderImg;

  return (
    <img
      className={styles.pic}
      width={size}
      height={size}
      src={src}
      alt="Profile picture"
    />
  );
}

export default ProfilePicture;
