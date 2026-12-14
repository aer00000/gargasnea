import { useRef, useState } from 'react';
import { MdOutlineAutoGraph, MdOutlineHome } from 'react-icons/md';
import { NavLink } from 'react-router';

import playButtonImg from '../assets/playButton.svg';
import playSound from '../assets/playSound.mp3';
import PlayScreen from '../PlayScreen';
import styles from './BotNav.module.css';

function BotNav() {
  const [isPlayOpen, setIsPlayOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function handleOpenPlay() {
    audioRef.current ??= new Audio(playSound);
    audioRef.current.volume = 0.1;
    audioRef.current.currentTime = 0;
    void audioRef.current.play().catch((err: unknown) => {
      console.error('Kunde inte spela ljud:', err);
    });
    setIsPlayOpen(true);
  }

  function handleClosePlay() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlayOpen(false);
  }

  return (
    <>
      <nav className={styles.navbar}>
        <NavLink className={styles.button} to="/home">
          <MdOutlineHome />
        </NavLink>
        <button
          type="button"
          className={styles.playButton}
          aria-label="Spela"
          onClick={handleOpenPlay}
        >
          <img width={100} height={100} src={playButtonImg} alt="Spela" />
        </button>
        <NavLink className={styles.button} to="/leaderboard">
          <MdOutlineAutoGraph />
        </NavLink>
      </nav>

        {isPlayOpen && <PlayScreen onClose={handleClosePlay} />}
    </>
  );
}

export default BotNav;
