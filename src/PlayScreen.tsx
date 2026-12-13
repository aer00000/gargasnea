import { useState } from 'react';
import { IoMdArrowRoundBack } from 'react-icons/io';

import foam from './assets/foam.svg';
import BackgroundGradient from './components/BackgroundGradient.tsx';
import Bubbles from './components/Bubbles.tsx';
import styles from './PlayScreen.module.css';

interface PlayScreenProps {
  onClose?: () => void;
}

function PlayScreen(_props: PlayScreenProps) {
  const [animationFinished, setAnimationFinished] = useState(false);
  const [gameMode, setGameMode] = useState<'host' | 'join' | null>(null);
  const [showGame, setShowGame] = useState(false);
  const [isReturning, setIsReturning] = useState(false);
  const [menuReturning, setMenuReturning] = useState(false);

  function hostGame() {
    setMenuReturning(false);
    setGameMode('host');
  }

  function joinGame() {
    setMenuReturning(false);
    setGameMode('join');
  }

  function backToMenu() {
    setIsReturning(true);
  }

  let buttonAnimationClass = '';

  if (gameMode !== null) {
    buttonAnimationClass = styles.menuExit;
  } else if (menuReturning) {
    buttonAnimationClass = styles.menuReturn;
  }

  return (
    <div
      className={`${styles.mainScreen} ${
        animationFinished ? styles.animationFinished : ''
      }`}
    >
      <div
        className={`
          ${styles.buttonContainer} 
          ${buttonAnimationClass}`}
        onAnimationEnd={(e) => {
          if (e.target !== e.currentTarget) {
            return;
          }

          if (gameMode !== null && !showGame) {
            setShowGame(true);
          }
        }}
      >
        <button
          className={`${styles.lobbyButton} ${styles.hostButton}`} // Ta bort hostbutton om den inte behövs
          onClick={hostGame}
        >
          Host Game
        </button>
        <button
          className={`${styles.lobbyButton} ${styles.hostButton}`} // Ta bort hostbutton om den inte behövs
          onClick={joinGame}
        >
          Join Lobby
        </button>
      </div>
      <div
        className={styles.liquid}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) {
            setAnimationFinished(true);
          }
        }}
      >
        <img src={foam} className={styles.foam} />
        <BackgroundGradient>
          <div className={styles.beer} />
          <Bubbles />
        </BackgroundGradient>
      </div>

      {showGame && (
        <div
          className={`${styles.gameContainer} ${isReturning ? styles.gameExit : ''}`}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget && isReturning) {
              setShowGame(false);
              setGameMode(null);
              setIsReturning(false);
              setMenuReturning(true);
            }
          }}
        >
          <button
            className={styles.backButton}
            onClick={backToMenu}
            disabled={isReturning}
          >
            <IoMdArrowRoundBack />
          </button>
          {gameMode === 'host' && (
            <div className={styles.centerContainer}>
              <h1>Host Game</h1>
              <p>Create your game here!</p>
            </div>
          )}

          {gameMode === 'join' && (
            <div className={styles.centerContainer}>
              <h1>Join Lobby</h1>
              <input className={styles.lobbyCodeInput} placeholder="Enter lobby code" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PlayScreen;
