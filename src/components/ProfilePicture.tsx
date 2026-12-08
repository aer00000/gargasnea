import styles from './ProfilePicture.module.css';

interface ProfilePictureProps {
  size: number;
  imgSource: string | null;
}

function ProfilePicture({ size, imgSource }: ProfilePictureProps) {
  imgSource ??= 'src\\assets\\placeholder.jpg';

  return (
    <img
      className={styles.pic}
      width={`${size.toString()}rem`}
      height={`${size.toString()}rem`}
      src={imgSource}
      alt="temp"
    />
  );
}

export default ProfilePicture;
