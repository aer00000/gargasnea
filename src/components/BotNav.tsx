import { useState } from 'react';
import { MdOutlineAutoGraph, MdOutlineHome } from 'react-icons/md';
import { NavLink } from 'react-router';

import playButtonImg from '../assets/playButton.svg';
import PlayScreen from '../PlayScreen';
import styles from './BotNav.module.css';

function BotNav() {
  const [isPlayOpen, setIsPlayOpen] = useState(false);

  return (
    <>
      <nav className={styles.navbar}>
        <NavLink className={styles.button} to="/home">
          <MdOutlineHome />
        </NavLink>
        <button
          type="button"
          className={styles.playButton}
          aria-label="Play"
          onClick={() => setIsPlayOpen(true)}
        >
          <img width={100} height={100} src={playButtonImg} alt="Play" />
        </button>
        <NavLink className={styles.button} to="/leaderboard">
          <MdOutlineAutoGraph />
        </NavLink>
      </nav>

      {isPlayOpen && (
        <PlayScreen
          onClose={() => {
            setIsPlayOpen(false);
          }}
        />
      )}
    </>
  );
}

export default BotNav;
