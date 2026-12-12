import placeholderImg from '../../assets/placeholder.jpg';
import Actionbar from '../Actionbar';
// import DividerLine from '../DividerLine';
import ProfilePicture from '../ProfilePicture';
import Subtext from '../Subtext';
import styles from './Post.module.css';

interface Post {
  id: string;
  image_url: string;
  likes_count: number;
  comments_count: number;
}

function Post() {
  return (
    <div className={styles.container}>
      <div className={styles.postHeaderContainer}>
        <ProfilePicture size={50} imgSource={null} />
        <div className={styles.postNameContainer}>
          <h5>John smitty +5</h5>
          <Subtext>För 2 veckor sedan • 9 Nov 03:42</Subtext>
        </div>
      </div>
      <div className={styles.imageContainer}>
        <img className={styles.postImage} src={placeholderImg} alt="temp" />
      </div>
      <div className={styles.postBodyContainer}>
        <Actionbar />
        <p>hello my name john</p>
        <Subtext>Lion bar -&gt; pigeon street -&gt; diddy bar</Subtext>
      </div>
    </div>
  );
}

export default Post;