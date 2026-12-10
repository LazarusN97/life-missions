import { useCallback, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import type { Mission, ProfileStats } from '@/types/database';

/** All missions and point totals for the crew, kept live with Supabase Realtime. */
export function useCrewData() {
  const { profile } = useAuth();
  const crewId = profile?.crew_id;
  const [missions, setMissions] = useState<Mission[]>([]);
  const [stats, setStats] = useState<ProfileStats[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!crewId) return;
    const [m, s] = await Promise.all([
      supabase.from('missions').select('*').eq('crew_id', crewId).order('created_at', { ascending: false }).limit(200),
      supabase.from('profile_stats').select('*').eq('crew_id', crewId),
    ]);
    setMissions(m.data ?? []);
    setStats(s.data ?? []);
    setLoading(false);
  }, [crewId]);

  useEffect(() => {
    if (!crewId) return;
    reload();
    const channel = supabase
      .channel(`crew-data-${crewId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'missions', filter: `crew_id=eq.${crewId}` }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'point_ledger', filter: `crew_id=eq.${crewId}` }, reload)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [crewId, reload]);

  return { missions, stats, loading, reload };
}
