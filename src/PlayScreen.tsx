import { useState } from 'react';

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
  
  function hostGame() {
    setGameMode('host');
    // return (
    //   <div>

    //   </div>
    // )
  }

  function joinGame() {
    setGameMode('join');
  }

  return (
    <div className={`${styles.mainScreen} ${
      animationFinished ? styles.animationFinished : ''
    }`}>
      <div
      className={`${styles.buttonContainer} ${gameMode ? styles.buttonExit : ''}`}
      onAnimationEnd={(e) => {
        if (
          e.target === e.currentTarget &&
          gameMode !== null
        ) {
          setShowGame(true);
        }
      }}
      >
        <button 
        className={`${styles.lobbyButton} ${styles.hostButton}`}  // Ta bort hostbutton om den inte behövs
        onClick={hostGame}
        >
          Host Game
        </button>
        <button 
        className={`${styles.lobbyButton} ${styles.hostButton}`}  // Ta bort hostbutton om den inte behövs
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
        <div className={styles.gameContainer}>
          {gameMode === 'host' && (
            <div>
              <h1>Host Game</h1>
              <p>Create your game here!</p>
            </div>
          )}

          {gameMode === 'join' && (
            <div>
              <h1>Join Lobby</h1>
              <input placeholder="Enter lobby code" />
            </div>
          )}
        </div>
      )}
    </div>
  );
  

  
}



export default PlayScreen;