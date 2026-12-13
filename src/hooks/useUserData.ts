import type { User } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import { supabase } from '../supabaseClient';

interface UserData {
  id: string;
  created_at: string;
  username: string;
  avatar_url: string | null;
  times_won: number;
  games_played: number;
  bio: string | null;
  location: string | null;
}

export function useUserData(targetUserId?: string) {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isCurrent = true;

    async function fetchUserData() {
      setLoading(true);

      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (!isCurrent) {
        return;
      }
      setAuthUser(user);

      if (!user) {
        setUserData(null);
        setLoading(false);
        return;
      }

      const idToFetch = targetUserId ?? user.id;

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', idToFetch)
        .single<UserData>();

      if (!isCurrent) {
        return;
      }

      if (error) {
        console.error(error);
        setUserData(null);
      } else {
        setUserData(data);
      }

      setLoading(false);
    }

    void fetchUserData();

    return () => {
      isCurrent = false;
    };
  }, [targetUserId]);

  return { userData, loading, setUserData, authUser };
}
