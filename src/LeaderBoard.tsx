import { type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';

import NavbarWrapper from './components/NavbarWrapper.tsx';
import ProfilePicture from './components/ProfilePicture.tsx';
import styles from './Leaderboard.module.css';
import { supabase } from './supabaseClient';

// Datan som används i leaderboard
export interface LeaderboardUser {
  id: string;
  username: string;
  times_won: number;
}

// users kan skickas in från en annan komponent. tableName anger vilken tabell i Supabase som ska läsas.
interface LeaderBoardProps {
  users?: LeaderboardUser[];
  tableName?: string;
}

interface LeaderboardFetchState {
  tableName: string | null;
  users: LeaderboardUser[];
  error: boolean;
}

export default function LeaderBoard({ users, tableName = 'users' }: LeaderBoardProps) {
  // Sparar användare och status från Supabase när ingen egen users-lista skickas in.
  const [fetchState, setFetchState] = useState<LeaderboardFetchState>({
    tableName: null,
    users: [],
    error: false
  });

  useEffect(() => {
    // Om en färdig users-lista skickas in behövs ingen hämtning från databasen.
    if (users) {
      return;
    }

    // Förhindrar att en äldre hämtning uppdaterar state efter att komponenten eller parametrarna har bytts.
    let isCurrent = true;

    async function fetchLeaderboard() {
      // Hämtar top 10 användare
      const { data, error } = await supabase
        .from(tableName)
        .select('id, username, times_won')
        .order('times_won', { ascending: false })
        .limit(10);

      if (!isCurrent) {
        return;
      }

      if (error) {
        // error handling
        console.error('Leaderboard error:', error.message);
        setFetchState({ tableName, users: [], error: true });
      } else {
        setFetchState({ tableName, users: data, error: false });
      }
    }

    void fetchLeaderboard();

    return () => {
      isCurrent = false;
    };
  }, [users, tableName]);

  const isLoading = !users && fetchState.tableName !== tableName;
  const loadError = !users && fetchState.tableName === tableName && fetchState.error;

  // Använder inkommande users före hämtade användare, sorterar på vinster och begränsar listan till topp 10.
  const topUsers = [...(users ?? fetchState.users)]
    .sort((a, b) => b.times_won - a.times_won)
    .slice(0, 10);

  let tableRows: ReactNode;
  if (isLoading) {
    // Laddar text
    tableRows = (
      <tr>
        <td colSpan={3} className={styles.empty}>
          Laddar...
        </td>
      </tr>
    );
  } else if (topUsers.length === 0) {
    // Ifall den inte hittar användare
    tableRows = (
      <tr>
        <td colSpan={3} className={styles.empty}>
          Inga spelare att visa ännu.
        </td>
      </tr>
    );
  } else {
    // Index för placering
    tableRows = topUsers.map((user, index) => (
      <tr key={user.id}>
        <td>{index + 1}</td>
        <td>
          {user.username ? (
            <Link to={`/profile/${user.id}`} className={styles.rowLink}>
              <ProfilePicture size={36} user_id={user.id} />
              <span>{user.username}</span>
            </Link>
          ) : (
            'Player'
          )}
        </td>
        <td>{user.times_won}</td>
      </tr>
    ));
  }

  return (
    <NavbarWrapper>
      <main className={styles.page}>
        <header className={styles.header}>
          <h1>Topplista</h1>
        </header>

        {/* Error grajer */}
        {loadError && (
          <p role="alert" className={styles.error}>
            Det gick inte att ladda topplistan.
          </p>
        )}

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                {/* Kolumninfo */}
                <th scope="col">#</th>
                <th scope="col">Spelare</th>
                <th scope="col">Vinster</th>
              </tr>
            </thead>
            <tbody>{tableRows}</tbody>
          </table>
        </div>
      </main>
    </NavbarWrapper>
  );
}
