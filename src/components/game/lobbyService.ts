import { supabase } from '../../supabaseClient';

export interface Lobby {
  id: string;
  code: string;
  host_id: string;
  status: 'waiting' | 'playing' | 'finished';
  current_round_index: number;
  winner_id: string | null;
}

interface LobbyResult {
  lobby: Lobby | null;
  error: string | null;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

// Generates room code
function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    const index = Math.floor(Math.random() * CODE_CHARS.length);
    code += CODE_CHARS.charAt(index);
  }
  return code;
}
// Creates lobby object from database
function parseLobby(data: unknown): Lobby | null {
  if (typeof data !== 'object' || data === null) {
    return null;
  }
  const row = data as Record<string, unknown>;
  const {
    id,
    code,
    host_id: hostId,
    status,
    current_round_index: currentRoundIndex,
    winner_id: winnerId
  } = row;

  if (
    typeof id !== 'string' ||
    typeof code !== 'string' ||
    typeof hostId !== 'string' ||
    (status !== 'waiting' && status !== 'playing' && status !== 'finished') ||
    typeof currentRoundIndex !== 'number'
  ) {
    return null;
  }

  return {
    id,
    code,
    host_id: hostId,
    status,
    current_round_index: currentRoundIndex,
    winner_id: typeof winnerId === 'string' ? winnerId : null
  };
}

// Creates lobby in database and adds host as player
export async function createLobby(): Promise<LobbyResult> {
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return { lobby: null, error: 'You must be logged in to host a game.' };
  }

  let createdLobby: Lobby | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = generateRoomCode();
    const { data, error } = await supabase
      .from('lobbies')
      .insert({ code, host_id: user.id })
      .select('id, code, host_id, status, current_round_index, winner_id')
      .single();

    if (!error) {
      createdLobby = parseLobby(data);
      if (createdLobby) {
        break;
      }
    }

    if (error && error.code !== '23505') {
      return { lobby: null, error: error.message };
    }
  }

  if (!createdLobby) {
    return { lobby: null, error: 'Could not create a room. Please try again.' };
  }
  // Add host as player in lobby_players table
  const { error: playerError } = await supabase.from('lobby_players').insert({
    lobby_id: createdLobby.id,
    user_id: user.id
  });

  if (playerError) {
    return { lobby: null, error: playerError.message };
  }

  return { lobby: createdLobby, error: null };
}
// Join lobby function, adds user to lobby if it exists
export async function joinLobby(rawCode: string): Promise<LobbyResult> {
  const normalizedCode = rawCode.trim().toUpperCase();

  if (normalizedCode.length !== 4) {
    return { lobby: null, error: 'Enter a 4-letter room code.' };
  }

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return { lobby: null, error: 'You must be logged in to join a game.' };
  }

  const { data, error: fetchError } = await supabase
    .from('lobbies')
    .select('id, code, host_id, status, current_round_index, winner_id')
    .eq('code', normalizedCode)
    .maybeSingle();

  if (fetchError) {
    return { lobby: null, error: fetchError.message };
  }

  const lobby = parseLobby(data);

  if (!lobby) {
    return { lobby: null, error: 'Room not found.' };
  }

  if (lobby.status === 'finished') {
    return { lobby: null, error: 'This game has already finished.' };
  }
  // Checks if the game is already playing and only lets existing players join, otherwise returns an error
  if (lobby.status === 'playing') {
    const { data: existingPlayer } = await supabase
      .from('lobby_players')
      .select('user_id')
      .eq('lobby_id', lobby.id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!existingPlayer) {
      return { lobby: null, error: 'This game has already started.' };
    }

    return { lobby, error: null };
  }
  // Adds the user to the lobby_players table if the game is still in lobby
  const { error: joinError } = await supabase
    .from('lobby_players')
    .upsert({ lobby_id: lobby.id, user_id: user.id }, { onConflict: 'lobby_id,user_id' });

  if (joinError) {
    return { lobby: null, error: joinError.message };
  }

  return { lobby, error: null };
}
