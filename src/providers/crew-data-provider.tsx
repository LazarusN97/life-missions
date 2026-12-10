import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { money } from '@/lib/ranks';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import { useCelebration } from '@/providers/celebration-provider';
import type { Mission, ProfileStats, Reward, RewardRedemption } from '@/types/database';

type CrewData = {
  missions: Mission[];
  stats: ProfileStats[];
  rewards: Reward[];
  redemptions: RewardRedemption[];
  loading: boolean;
  reload: () => Promise<void>;
  statFor: (profileId?: string) => ProfileStats | undefined;
};

const Ctx = createContext<CrewData | null>(null);

/** All crew data in one place, kept live with Supabase Realtime. */
export function CrewDataProvider({ children }: { children: ReactNode }) {
  const { profile, crewmates } = useAuth();
  const { celebrate } = useCelebration();
  const crewId = profile?.crew_id;
  const me = profile?.id;
  const [missions, setMissions] = useState<Mission[]>([]);
  const [stats, setStats] = useState<ProfileStats[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [redemptions, setRedemptions] = useState<RewardRedemption[]>([]);
  const [loading, setLoading] = useState(true);
  const seen = useRef<Map<string, Mission['status']> | null>(null);

  const reload = useCallback(async () => {
    if (!crewId) return;
    const [m, s, r, rd] = await Promise.all([
      supabase.from('missions').select('*').eq('crew_id', crewId).order('created_at', { ascending: false }).limit(300),
      supabase.from('profile_stats').select('*').eq('crew_id', crewId),
      supabase.from('rewards').select('*').eq('crew_id', crewId).eq('is_active', true).order('cost'),
      supabase
        .from('reward_redemptions')
        .select('*')
        .eq('crew_id', crewId)
        .order('created_at', { ascending: false })
        .limit(100),
    ]);
    const list = m.data ?? [];

    // When my partner confirms or fails one of my missions, celebrate on my phone too.
    if (seen.current && me) {
      for (const x of list) {
        const before = seen.current.get(x.id);
        if (x.assignee_id !== me || !before || before === x.status) continue;
        if (x.status === 'completed') celebrate({ kind: 'passed', line: `+${money(x.points)}`, detail: x.title });
        if (x.status === 'failed') celebrate({ kind: 'failed', line: x.title });
      }
    }
    seen.current = new Map(list.map((x) => [x.id, x.status]));

    setMissions(list);
    setStats(s.data ?? []);
    setRewards(r.data ?? []);
    setRedemptions(rd.data ?? []);
    setLoading(false);
  }, [crewId, me, celebrate]);

  useEffect(() => {
    if (!crewId) return;
    seen.current = null;
    reload();
    const filter = `crew_id=eq.${crewId}`;
    const channel = supabase
      .channel(`crew-data-${crewId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'missions', filter }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'point_ledger', filter }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rewards', filter }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reward_redemptions', filter }, reload)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // reload changes when crew or identity changes; crewmates.length picks up a partner joining
  }, [crewId, reload, crewmates.length]);

  const value: CrewData = {
    missions,
    stats,
    rewards,
    redemptions,
    loading,
    reload,
    statFor: (id) => stats.find((s) => s.profile_id === id),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCrewData() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCrewData must be used inside CrewDataProvider');
  return ctx;
}
