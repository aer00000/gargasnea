import { useEffect, useState } from 'react';
import { IoMdArrowRoundBack } from 'react-icons/io';
import { MdClose } from 'react-icons/md';

import foam from './assets/foam.svg';
import BackgroundGradient from './components/BackgroundGradient.tsx';
import Bubbles from './components/Bubbles.tsx';
import GameRoom from './components/game/GameRoom.tsx';
import LobbyRoom from './components/game/LobbyRoom.tsx';
import { createLobby, joinLobby, type Lobby } from './components/game/lobbyService.ts';
import styles from './PlayScreen.module.css';
import { supabase } from './supabaseClient';

interface PlayScreenProps {
  onClose?: () => void;
}

function PlayScreen({ onClose }: PlayScreenProps) {
  const [animationFinished, setAnimationFinished] = useState(false);
  const [gameMode, setGameMode] = useState<'host' | 'join' | null>(null);
  const [showGame, setShowGame] = useState(false);
  const [isReturning, setIsReturning] = useState(false);
  const [menuReturning, setMenuReturning] = useState(false);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activeLobby, setActiveLobby] = useState<Lobby | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let isCurrent = true;

    async function loadUser() {
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (isCurrent && user) {
        setCurrentUserId(user.id);
      }
    }

    void loadUser();

    return () => {
      isCurrent = false;
    };
  }, []);

  async function hostGame() {
    setMenuReturning(false);
    setErrorMsg('');
    setGameMode('host');
    setLoading(true);

    const { lobby, error } = await createLobby();
    setLoading(false);

    if (error || !lobby) {
      setErrorMsg(error ?? 'Kunde inte skapa rum.');
      return;
    }

    setActiveLobby(lobby);
  }

  function joinGame() {
    setMenuReturning(false);
    setErrorMsg('');
    setJoinCode('');
    setGameMode('join');
  }

  async function handleJoinSubmit() {
    setErrorMsg('');
    setLoading(true);

    const { lobby, error } = await joinLobby(joinCode);
    setLoading(false);

    if (error || !lobby) {
      setErrorMsg(error ?? 'Kunde inte gå med i rum.');
      return;
    }

    setActiveLobby(lobby);
  }

  function backToMenu() {
    setErrorMsg('');
    setIsReturning(true);
  }

  function handleLeaveLobby() {
    setActiveLobby(null);
    setShowGame(false);
    setGameMode(null);
    setMenuReturning(true);
    setErrorMsg('');
  }

  function handleExitGame() {
    setActiveLobby(null);
    if (onClose) {
      onClose();
      return;
    }
    setShowGame(false);
    setGameMode(null);
    setMenuReturning(true);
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
      {!showGame && onClose && (
        <button
          type="button"
          className={styles.closeButton}
          aria-label="Stäng"
          onClick={onClose}
        >
          <MdClose />
        </button>
      )}

      <div
        className={`${styles.buttonContainer} ${buttonAnimationClass}`}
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
          type="button"
          className={styles.lobbyButton}
          disabled={loading}
          onClick={() => {
            void hostGame();
          }}
        >
          Starta ett Rum
        </button>
        <button
          type="button"
          className={styles.lobbyButton}
          disabled={loading}
          onClick={joinGame}
        >
          Gå med i Rum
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
        <img src={foam} alt="" className={styles.foam} />
        <BackgroundGradient>
          <div className={styles.beer} />
          <Bubbles />
        </BackgroundGradient>
      </div>

      {showGame && activeLobby && currentUserId && (
        <div className={styles.activeOverlay}>
          {activeLobby.status === 'waiting' ? (
            <LobbyRoom
              lobby={activeLobby}
              currentUserId={currentUserId}
              onGameStart={setActiveLobby}
              onLeave={handleLeaveLobby}
            />
          ) : (
            <GameRoom
              lobby={activeLobby}
              currentUserId={currentUserId}
              onExit={handleExitGame}
            />
          )}
        </div>
      )}

      {showGame && !activeLobby && (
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
            type="button"
            className={styles.backButton}
            onClick={backToMenu}
            disabled={isReturning}
            aria-label="Tillbaka till menyn"
          >
            <IoMdArrowRoundBack />
          </button>

          {gameMode === 'host' && (
            <div className={styles.centerContainer}>
              <h1>Starta ett Rum</h1>
              {loading && <p>Skapar rum...</p>}
              {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}
            </div>
          )}

          {gameMode === 'join' && (
            <div className={styles.centerContainer}>
              <h1 className={styles.lobbyTitle}>Gå med i Rum</h1>
              <input
                type="text"
                maxLength={4}
                value={joinCode}
                className={styles.lobbyCodeInput}
                placeholder="KOD"
                aria-label="Rumskod"
                onChange={(e) => {
                  setJoinCode(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase());
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    void handleJoinSubmit();
                  }
                }}
              />
              <button
                type="button"
                className={styles.joinSubmitButton}
                disabled={loading}
                onClick={() => {
                  void handleJoinSubmit();
                }}
              >
                {loading ? 'Går med...' : 'Gå med'}
              </button>
              {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PlayScreen;
