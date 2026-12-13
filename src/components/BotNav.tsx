import { MdOutlineAutoGraph, MdOutlineHome } from 'react-icons/md';
import { NavLink } from 'react-router';

import playButtonImg from '../assets/playButton.svg';
import styles from './BotNav.module.css';

function BotNav() {
  return (
    <nav className={styles.navbar}>
      <NavLink className={styles.button} to="/home">
        <MdOutlineHome />
      </NavLink>
      <NavLink className={styles.playButton} to="/playscreen" aria-label="Play">
        <img width={100} height={100} src={playButtonImg} alt="Play" />
      </NavLink>
      <NavLink className={styles.button} to="/leaderboard">
        <MdOutlineAutoGraph />
      </NavLink>
    </nav>
  );
}

export default BotNav;
