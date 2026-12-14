import { useEffect, useRef, useState } from 'react';
import { MdCameraAlt } from 'react-icons/md';

import { supabase } from '../../supabaseClient';
import styles from './GameRoom.module.css';
import type { Lobby } from './lobbyService';

interface PlayerRow {
  user_id: string;
  username: string;
  total_sips: number;
}

interface RoundRow {
  id: string;
  round_index: number;
  phase: 'drinking' | 'photo' | 'completed';
  winner_id: string | null;
  photo_url: string | null;
  bar_name: string;
  drink_type: string;
  challenge_title: string;
  challenge_description: string;
}

interface ScoreRow {
  user_id: string;
  sips: number;
}
// Keeps track of the scores for the current round
interface RoundScoresState {
  roundId: string | null;
  items: ScoreRow[];
}

const EMPTY_SCORES: ScoreRow[] = [];

interface GameRoomProps {
  lobby: Lobby;
  currentUserId: string;
  onExit: () => void;
}
// Parses the players from the database
function parsePlayers(data: unknown): PlayerRow[] {
  if (!Array.isArray(data)) {
    return [];
  }
  const list: PlayerRow[] = [];
  for (const item of data) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const row = item as Record<string, unknown>;
    const userObj =
      typeof row.users === 'object' && row.users !== null
        ? (row.users as Record<string, unknown>)
        : null;

    if (typeof row.user_id !== 'string') {
      continue;
    }
    const username =
      userObj && typeof userObj.username === 'string' && userObj.username.length > 0
        ? userObj.username
        : 'Player';
    const totalSips = typeof row.total_sips === 'number' ? row.total_sips : 0;

    list.push({ user_id: row.user_id, username, total_sips: totalSips });
  }
  return list;
}
// Parses and validates round data from the database
function parseRounds(data: unknown): RoundRow[] {
  if (!Array.isArray(data)) {
    return [];
  }
  const list: RoundRow[] = [];
  for (const item of data) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const row = item as Record<string, unknown>;
    const bar =
      typeof row.bars === 'object' && row.bars !== null
        ? (row.bars as Record<string, unknown>)
        : null;
    const challenge =
      typeof row.challenges === 'object' && row.challenges !== null
        ? (row.challenges as Record<string, unknown>)
        : null;

    const {
      id,
      round_index: roundIndex,
      phase,
      winner_id: winnerId,
      photo_url: photoUrl,
      drink_type: drinkType
    } = row;

    if (
      typeof id !== 'string' ||
      typeof roundIndex !== 'number' ||
      (phase !== 'drinking' && phase !== 'photo' && phase !== 'completed')
    ) {
      continue;
    }

    list.push({
      id,
      round_index: roundIndex,
      phase,
      winner_id: typeof winnerId === 'string' ? winnerId : null,
      photo_url: typeof photoUrl === 'string' ? photoUrl : null,
      bar_name: bar && typeof bar.name === 'string' ? bar.name : 'Unknown Bar',
      drink_type: typeof drinkType === 'string' ? drinkType : 'beer',
      challenge_title:
        challenge && typeof challenge.title === 'string' ? challenge.title : 'Challenge',
      challenge_description:
        challenge && typeof challenge.description === 'string'
          ? challenge.description
          : ''
    });
  }
  return list;
}
// Parses and validates score data from the database
function parseScores(data: unknown): ScoreRow[] {
  if (!Array.isArray(data)) {
    return [];
  }
  const list: ScoreRow[] = [];
  for (const item of data) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const row = item as Record<string, unknown>;
    if (typeof row.user_id === 'string' && typeof row.sips === 'number') {
      list.push({ user_id: row.user_id, sips: row.sips });
    }
  }
  return list;
}
// Handles the game logic and keeps track of game state
function GameRoom({ lobby: initialLobby, currentUserId, onExit }: GameRoomProps) {
  const [lobby, setLobby] = useState<Lobby>(initialLobby);
  const [countdown, setCountdown] = useState(3);
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [rounds, setRounds] = useState<RoundRow[]>([]);
  const [scoresState, setScoresState] = useState<RoundScoresState>({
    roundId: null,
    items: []
  });
  
  const [sipInput, setSipInput] = useState(3);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState('');
  const [posting, setPosting] = useState(false);
  const [posted, setPosted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Only one winner per round
  const resolvingRoundRef = useRef<string | null>(null);
  const isHost = lobby.host_id === currentUserId;
  const currentRound = rounds.at(lobby.current_round_index) ?? null;
  const currentRoundId = currentRound?.id ?? null;
  const scores =
  currentRoundId !== null && scoresState.roundId === currentRoundId
    ? scoresState.items
    : EMPTY_SCORES;

  // 3, 2, 1 countdown when entering the game
  useEffect(() => {
    if (countdown <= 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  // Subscribe to lobby, players, and rounds changes
  useEffect(() => {
    let isCurrent = true;

    async function fetchGameData() {
      const [lobbyRes, playersRes, roundsRes] = await Promise.all([
        supabase
          .from('lobbies')
          .select('id, code, host_id, status, current_round_index, winner_id')
          .eq('id', initialLobby.id)
          .single<Lobby>(),
        supabase
          .from('lobby_players')
          .select('user_id, total_sips, users(username)')
          .eq('lobby_id', initialLobby.id)
          .order('joined_at', { ascending: true }),
        supabase
          .from('lobby_rounds')
          .select(
            'id, round_index, phase, winner_id, photo_url, drink_type, bars(name), challenges(title, description)'
          )
          .eq('lobby_id', initialLobby.id)
          .order('round_index', { ascending: true })
      ]);

      if (!isCurrent) {
        return;
      }

      if (!lobbyRes.error) {
        setLobby(lobbyRes.data);
      }
      if (!playersRes.error) {
        setPlayers(parsePlayers(playersRes.data));
      }
      if (!roundsRes.error) {
        setRounds(parseRounds(roundsRes.data));
      }
    }

    void fetchGameData();

    const channel = supabase
      .channel(`game-room-${initialLobby.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'lobbies',
          filter: `id=eq.${initialLobby.id}`
        },
        () => {
          void fetchGameData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'lobby_players',
          filter: `lobby_id=eq.${initialLobby.id}`
        },
        () => {
          void fetchGameData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'lobby_rounds',
          filter: `lobby_id=eq.${initialLobby.id}`
        },
        () => {
          void fetchGameData();
        }
      )
      .subscribe();

    return () => {
      isCurrent = false;
      void supabase.removeChannel(channel);
    };
  }, [initialLobby.id]);

  // Subscribe to scores for the active round
  useEffect(() => {
    if (!currentRoundId) {
      return;
    }

    let isCurrent = true;

    async function loadScores(roundId: string) {
      const { data, error } = await supabase
        .from('round_scores')
        .select('user_id, sips')
        .eq('round_id', roundId);

      if (!isCurrent || error) {
        return;
      }

      setScoresState({ roundId, items: parseScores(data) });
    }

    void loadScores(currentRoundId);

    const scoreChannel = supabase
      .channel(`round-scores-${currentRoundId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'round_scores',
          filter: `round_id=eq.${currentRoundId}`
        },
        () => {
          void loadScores(currentRoundId);
        }
      )
      .subscribe();

    return () => {
      isCurrent = false;
      void supabase.removeChannel(scoreChannel);
    };
  }, [currentRoundId]);

  // After all players submit round winner gets announced and phase changes to photo
  useEffect(() => {
    if (
      !isHost ||
      currentRound?.phase !== 'drinking' ||
      players.length === 0 ||
      scores.length < players.length ||
      resolvingRoundRef.current === currentRound.id
    ) {
      return;
    }

    resolvingRoundRef.current = currentRound.id;

    async function resolveBarWinner(roundId: string, roundScores: ScoreRow[]) {
      const minSips = Math.min(...roundScores.map((s) => s.sips));
      const tied = roundScores.filter((s) => s.sips === minSips);
      const picked = tied.at(Math.floor(Math.random() * tied.length));

      if (!picked) {
        return;
      }
      // round updates to photo phase
      await supabase
        .from('lobby_rounds')
        .update({ winner_id: picked.user_id, phase: 'photo' })
        .eq('id', roundId);
    }

    void resolveBarWinner(currentRound.id, scores);
  }, [currentRound, isHost, players.length, scores]);

  function getUsername(userId: string | null): string {
    if (!userId) {
      return 'Player';
    }
    const found = players.find((p) => p.user_id === userId);
    return found ? found.username : 'Player';
  }
  // Player input
  async function handleSubmitSips() {
    if (!currentRound) {
      return;
    }
    setErrorMsg('');
    setSubmitting(true);

    const { error } = await supabase.from('round_scores').upsert(
      {
        round_id: currentRound.id,
        user_id: currentUserId,
        sips: sipInput
      },
      { onConflict: 'round_id,user_id' }
    );

    if (error) {
      setSubmitting(false);
      setErrorMsg(error.message);
      return;
    }

    // Accumulate all total sips for the entire game
    const roundIds = rounds.map((r) => r.id);
    const { data: myScores } = await supabase
      .from('round_scores')
      .select('sips')
      .eq('user_id', currentUserId)
      .in('round_id', roundIds);

    if (Array.isArray(myScores)) {
      const newTotal = (myScores as { sips: number }[]).reduce(
        (sum, row) => sum + row.sips,
        0
      );
      await supabase
        .from('lobby_players')
        .update({ total_sips: newTotal })
        .eq('lobby_id', lobby.id)
        .eq('user_id', currentUserId);
    }

    const { data: updatedScores } = await supabase
      .from('round_scores')
      .select('user_id, sips')
      .eq('round_id', currentRound.id);

    setScoresState({ roundId: currentRound.id, items: parseScores(updatedScores) });
    setSipInput(3);
    setSubmitting(false);
  }
  // uploads photo to storage and updates the round with the photo url
  async function handlePhotoUpload(file: File) {
    if (!currentRound) {
      return;
    }
    setErrorMsg('');
    setUploading(true);

    const ext = file.name.split('.').pop() ?? 'jpg';
    const filePath = `${lobby.id}/round-${String(currentRound.round_index)}-${String(Date.now())}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('round-photos')
      .upload(filePath, file);

    if (uploadError) {
      setUploading(false);
      setErrorMsg(uploadError.message);
      return;
    }

    const { data: urlData } = supabase.storage
      .from('round-photos')
      .getPublicUrl(filePath);

    const { error: updateError } = await supabase
      .from('lobby_rounds')
      .update({ photo_url: urlData.publicUrl, phase: 'completed' })
      .eq('id', currentRound.id);

    setUploading(false);

    if (updateError) {
      setErrorMsg(updateError.message);
    }
  }
  // Skip photo, round moves on
  async function handleSkipPhoto() {
    if (!currentRound) {
      return;
    }
    await supabase
      .from('lobby_rounds')
      .update({ phase: 'completed' })
      .eq('id', currentRound.id);
  }
  // Checks if this round was last round, moves on or game over
  async function handleNextOrFinish() {
    const nextIndex = lobby.current_round_index + 1;

    if (nextIndex < rounds.length) {
      await supabase
        .from('lobbies')
        .update({ current_round_index: nextIndex })
        .eq('id', lobby.id);
      return;
    }

    // Final bar done, pick lowest total_sips as winner and finish game
    const minTotal = Math.min(...players.map((p) => p.total_sips));
    const tied = players.filter((p) => p.total_sips === minTotal);
    const overallWinner = tied.at(Math.floor(Math.random() * tied.length));

    await supabase
      .from('lobbies')
      .update({
        status: 'finished',
        winner_id: overallWinner ? overallWinner.user_id : currentUserId
      })
      .eq('id', lobby.id);
  }
  // posts game to feed
  async function handlePostRecap() {
    setErrorMsg('');
    setPosting(true);

    const imageUrls = rounds
      .map((r) => r.photo_url)
      .filter((url): url is string => url !== null);
    const route = rounds.map((r) => r.bar_name).join(' -> ');
    const winnerPlayer = players.find((p) => p.user_id === lobby.winner_id);

    const { error } = await supabase.from('posts').insert({
      user_id: currentUserId,
      description: caption.trim() || 'Pub golf complete!',
      lobby_id: lobby.id,
      image_urls: imageUrls,
      route,
      winning_score: winnerPlayer ? winnerPlayer.total_sips : 0
    });

    setPosting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setPosted(true);
    onExit();
  }

  // Countdown view
  if (countdown > 0) {
    return (
      <div className={styles.countdownCard}>
        <p className={styles.label}>Get Ready</p>
        <h1 className={styles.countdownNumber}>{countdown}</h1>
      </div>
    );
  }

  // End of game recap view
  if (lobby.status === 'finished') {
    const sortedPlayers = [...players].sort((a, b) => a.total_sips - b.total_sips);
    const photos = rounds
      .map((r) => ({ id: r.id, bar: r.bar_name, url: r.photo_url }))
      .filter((p): p is { id: string; bar: string; url: string } => p.url !== null);
    const isOverallWinner = lobby.winner_id === currentUserId;

    return (
      <div className={styles.card}>
        <p className={styles.label}>Game Over</p>
        <h1 className={styles.barTitle}>{getUsername(lobby.winner_id)} Wins!</h1>
        <p className={styles.routeText}>{rounds.map((r) => r.bar_name).join(' -> ')}</p>

        <ul className={styles.scoreList}>
          {sortedPlayers.map((player, index) => (
            <li key={player.user_id} className={styles.scoreRow}>
              <span>
                #{index + 1} {player.username}
              </span>
              <strong>{player.total_sips} Poäng</strong>
            </li>
          ))}
        </ul>

        {photos.length > 0 && (
          <div className={styles.photoStrip}>
            {photos.map((photo) => (
              <img
                key={photo.id}
                src={photo.url}
                alt={photo.bar}
                className={styles.thumb}
              />
            ))}
          </div>
        )}

        {isOverallWinner && !posted ? (
          <div className={styles.postForm}>
            <textarea
              className={styles.captionInput}
              rows={2}
              placeholder="Skriv något kul om kvällen..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
            <button
              type="button"
              className={styles.primaryBtn}
              disabled={posting}
              onClick={() => {
                void handlePostRecap();
              }}
            >
              {posting ? 'Publicerar...' : 'Publicera rundan!'}
            </button>
          </div>
        ) : (
          <button type="button" className={styles.primaryBtn} onClick={onExit}>
            Back to Feed
          </button>
        )}

        {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}
      </div>
    );
  }

  if (!currentRound) {
    return (
      <div className={styles.card}>
        <p className={styles.statusText}>Loading round...</p>
      </div>
    );
  }

  const myScore = scores.find((s) => s.user_id === currentUserId);
  const isBarWinner = currentRound.winner_id === currentUserId;
  const isLastRound = lobby.current_round_index + 1 >= rounds.length;
  // Main game view
  return (
    <div className={styles.card}>
      <div className={styles.topRow}>
        <span className={styles.label}>
          Bar {lobby.current_round_index + 1} / {rounds.length}
        </span>
        <span className={styles.drinkBadge}>{currentRound.drink_type}</span>
      </div>

      <h1 className={styles.barTitle}>{currentRound.bar_name}</h1>

      <div className={styles.challengeBox}>
        <p className={styles.challengeTitle}>{currentRound.challenge_title}</p>
        <p className={styles.challengeDesc}>{currentRound.challenge_description}</p>
      </div>

      {currentRound.phase === 'drinking' &&
        (!myScore ? (
          <div className={styles.sipSection}>
            <p className={styles.label}>Hur mycket poäng?</p>
            <div className={styles.stepper}>
              <button
                type="button"
                className={styles.stepBtn}
                onClick={() => setSipInput((prev) => Math.max(1, prev - 1))}
              >
                -
              </button>
              <span className={styles.sipValue}>{sipInput}</span>
              <button
                type="button"
                className={styles.stepBtn}
                onClick={() => setSipInput((prev) => prev + 1)}
              >
                +
              </button>
            </div>
            <button
              type="button"
              className={styles.primaryBtn}
              disabled={submitting}
              onClick={() => {
                void handleSubmitSips();
              }}
            >
              {submitting ? 'Sparar...' : 'Spara och fortsätt'}
            </button>
          </div>
        ) : (
          <p className={styles.statusText}>
            Skickade in {myScore.sips} poäng! Väntar på de andra ({scores.length}/
            {players.length})...
          </p>
        ))}

      {currentRound.phase === 'photo' && (
        <div className={styles.photoSection}>
          <p className={styles.winnerText}>
            {getUsername(currentRound.winner_id)} vann detta hål!
          </p>

          {isBarWinner ? (
            <>
              <label className={styles.cameraBtn}>
                <MdCameraAlt />
                <span>{uploading ? 'Laddar upp...' : 'Ta en bild!'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  disabled={uploading}
                  className={styles.hiddenInput}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      void handlePhotoUpload(file);
                    }
                  }}
                />
              </label>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={uploading}
                onClick={() => {
                  void handleSkipPhoto();
                }}
              >
                Skippa bilden
              </button>
            </>
          ) : (
            <p className={styles.statusText}>
              Väntar på {getUsername(currentRound.winner_id)} att ta en bild...
            </p>
          )}
        </div>
      )}

      {currentRound.phase === 'completed' && (
        <div className={styles.photoSection}>
          {currentRound.photo_url && (
            <img
              src={currentRound.photo_url}
              alt={currentRound.bar_name}
              className={styles.roundPhoto}
            />
          )}

          {isHost ? (
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => {
                void handleNextOrFinish();
              }}
            >
              {isLastRound ? 'Avsluta spel' : 'Nästa bar'}
            </button>
          ) : (
            <p className={styles.statusText}>Waiting for host to continue...</p>
          )}
        </div>
      )}

      {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}
    </div>
  );
}

export default GameRoom;
