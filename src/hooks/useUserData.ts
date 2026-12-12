import { useEffect, useState } from 'react';

import { supabase } from '../supabaseClient';

interface UserData {
  id: string;
  created_at: string;
  username: string;
  avatar_url: string | null;
  times_won: number;
  games_played: number;
}

export function useUserData() {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchUserData() {
      setLoading(true);

      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (!user) {
        setUserData(null);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error(error);
        return;
      }

      setUserData(data);

      if (error) {
        console.error(error);
      }

      setUserData(data);
      setLoading(false);
    }

    void fetchUserData();
  }, []);

  return { userData, loading };
}
