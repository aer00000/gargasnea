import { MdOutlineAutoGraph, MdOutlineHome } from 'react-icons/md';
import { Link } from 'react-router';

import playButtonImg from '../assets/playButton.svg';
import styles from './BotNav.module.css';

function BotNav() {
  return (
    <nav className={styles.navbar}>
      <Link className={styles.button} to="/home">
        <MdOutlineHome />
      </Link>
      <div className={styles.playButton}>
        <img
          width={100}
          height={100}
          src={playButtonImg}
          alt="playButton"
        />
      </div>
      <Link className={styles.button} to="/leaderboard">
        <MdOutlineAutoGraph />
      </Link>
    </nav>
  );
}

export default BotNav;