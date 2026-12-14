import { useEffect, useState } from 'react';

import { supabase } from '../../supabaseClient';
import ProfilePicture from '../ProfilePicture';
import styles from './LobbyRoom.module.css';
import type { Lobby } from './lobbyService';

// Drink types for the game
const DRINK_TYPES = [
  'öl / par: 3',
  'cider / par: 3',
  'vin / par: 4',
  'shot / par: 1',
  'cocktail / par: 4'
];

interface LobbyPlayer {
  user_id: string;
  username: string;
  avatar_url: string | null;
}

interface LobbyRoomProps {
  lobby: Lobby;
  currentUserId: string;
  onGameStart: (updatedLobby: Lobby) => void;
  onLeave: () => void;
}

// Used for shuffling different arrays
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = copy[i];
    const swap = copy[j];
    if (current !== undefined && swap !== undefined) {
      copy[i] = swap;
      copy[j] = current;
    }
  }
  return copy;
}
// Validates the players from the db and returns an array of LobbyPlayer objects
function parsePlayers(data: unknown): LobbyPlayer[] {
  if (!Array.isArray(data)) {
    return [];
  }

  const players: LobbyPlayer[] = [];
  for (const item of data) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const row = item as Record<string, unknown>;
    const userId = row.user_id;
    const userObj =
      typeof row.users === 'object' && row.users !== null
        ? (row.users as Record<string, unknown>)
        : null;

    if (typeof userId !== 'string') {
      continue;
    }

    const username =
      userObj && typeof userObj.username === 'string' && userObj.username.length > 0
        ? userObj.username
        : 'Player';
    const avatarUrl =
      userObj && typeof userObj.avatar_url === 'string' ? userObj.avatar_url : null;

    players.push({ user_id: userId, username, avatar_url: avatarUrl });
  }

  return players;
}
// Displays lobby information and allows the host to start the game
function LobbyRoom({ lobby, currentUserId, onGameStart, onLeave }: LobbyRoomProps) {
  const [players, setPlayers] = useState<LobbyPlayer[]>([]);
  const [roundCount, setRoundCount] = useState(3);
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isHost = lobby.host_id === currentUserId;
  // Fetches players and make them listen for live changes in multiple tables
  useEffect(() => {
    let isCurrent = true;

    async function fetchPlayers() {
      const { data, error } = await supabase
        .from('lobby_players')
        .select('user_id, users(username, avatar_url)')
        .eq('lobby_id', lobby.id)
        .order('joined_at', { ascending: true });

      if (!isCurrent) {
        return;
      }

      if (error) {
        console.error('Misslyckades att ladda rumsspelare:', error.message);
        return;
      }

      setPlayers(parsePlayers(data));
    }

    void fetchPlayers();
    // Makes the players listen to tables in real time
    const channel = supabase
      .channel(`lobby-room-${lobby.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'lobby_players',
          filter: `lobby_id=eq.${lobby.id}`
        },
        () => {
          void fetchPlayers();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'lobbies',
          filter: `id=eq.${lobby.id}`
        },
        (payload) => {
          // Sends all players to the game screen when the host starts the game
          const updated = payload.new as Partial<Lobby>;
          if (updated.status === 'playing') {
            onGameStart({
              ...lobby,
              status: 'playing',
              current_round_index: updated.current_round_index ?? 0
            });
          }
        }
      )
      .subscribe();

    return () => {
      isCurrent = false;
      void supabase.removeChannel(channel);
    };
  }, [lobby, onGameStart]);

  // Randomizes bars drinks and challenges for the round
  async function handleStartGame() {
    setErrorMsg('');
    setStarting(true);

    const [barsRes, challengesRes] = await Promise.all([
      supabase.from('bars').select('id'),
      supabase.from('challenges').select('id')
    ]);

    if (barsRes.error || challengesRes.error) {
      setStarting(false);
      setErrorMsg('Kunde inte ladda barer eller utmaningar.');
      return;
    }

    const barIds = (barsRes.data as { id: string }[]).map((b) => b.id);
    const challengeIds = (challengesRes.data as { id: string }[]).map((c) => c.id);

    if (barIds.length === 0 || challengeIds.length === 0) {
      setStarting(false);
      setErrorMsg('Lägg till minst en bar och utmaning i Supabase först.');
      return;
    }

    const shuffledBars = shuffle(barIds);
    const shuffledChallenges = shuffle(challengeIds);
    const shuffledDrinks = shuffle(DRINK_TYPES);
    const totalRounds = Math.min(roundCount, shuffledBars.length);

    // Prepares all rounds to be inserted into lobby_rounds
    const roundsToInsert = [];
    for (let i = 0; i < totalRounds; i++) {
      const barId = shuffledBars[i];
      const challengeId = shuffledChallenges[i % shuffledChallenges.length];
      const drinkType = shuffledDrinks.at(i % shuffledDrinks.length) ?? 'öl';
      if (barId && challengeId) {
        roundsToInsert.push({
          lobby_id: lobby.id,
          round_index: i,
          bar_id: barId,
          challenge_id: challengeId,
          drink_type: drinkType
        });
      }
    }

    const { error: roundsError } = await supabase
      .from('lobby_rounds')
      .insert(roundsToInsert);

    if (roundsError) {
      setStarting(false);
      setErrorMsg(roundsError.message);
      return;
    }
    // Updates lobby to "playing"
    const { error: updateError } = await supabase
      .from('lobbies')
      .update({ status: 'playing', current_round_index: 0 })
      .eq('id', lobby.id);

    if (updateError) {
      setStarting(false);
      setErrorMsg(updateError.message);
      return;
    }

    setStarting(false);
    onGameStart({ ...lobby, status: 'playing', current_round_index: 0 });
  }

  // Removes player and quits to menu
  async function handleLeave() {
    await supabase
      .from('lobby_players')
      .delete()
      .eq('lobby_id', lobby.id)
      .eq('user_id', currentUserId);
    onLeave();
  }

  return (
    <div className={styles.card}>
      <p className={styles.label}>Rumskod</p>
      <h1 className={styles.code}>{lobby.code}</h1>

      <div className={styles.playerSection}>
        <p className={styles.sectionTitle}>Spelare ({players.length})</p>
        <ul className={styles.playerList}>
          {players.map((player) => (
            <li key={player.user_id} className={styles.playerRow}>
              <div className={styles.playerInfo}>
                <ProfilePicture size={32} user_id={player.user_id} linkToProfile />
                <span>{player.username}</span>
              </div>
              {player.user_id === lobby.host_id && (
                <span className={styles.hostBadge}>Host</span>
              )}
            </li>
          ))}
        </ul>
      </div>

      {isHost ? (
        <>
          <div className={styles.roundPicker}>
            <span className={styles.sectionTitle}>Barer</span>
            <div className={styles.roundButtons}>
              {[3, 4, 5].map((count) => (
                <button
                  key={count}
                  type="button"
                  className={`${styles.roundBtn} ${
                    roundCount === count ? styles.roundBtnActive : ''
                  }`}
                  onClick={() => setRoundCount(count)}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className={styles.startBtn}
            disabled={starting || players.length === 0}
            onClick={() => {
              void handleStartGame();
            }}
          >
            {starting ? 'Startar...' : 'Starta Spel'}
          </button>
        </>
      ) : (
        <p className={styles.waitingText}>Väntar på att värden startar spelet...</p>
      )}

      {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}

      <button
        type="button"
        className={styles.leaveBtn}
        onClick={() => {
          void handleLeave();
        }}
      >
        Lämna Rum
      </button>
    </div>
  );
}

export default LobbyRoom;
