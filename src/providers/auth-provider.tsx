import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { supabase } from '@/lib/supabase';
import type { Crew, Profile } from '@/types/database';

type AuthState = {
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  crew: Crew | null;
  crewmates: Profile[];
  loadError: string | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [crew, setCrew] = useState<Crew | null>(null);
  const [crewmates, setCrewmates] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async (s: Session | null) => {
    if (!s) {
      setProfile(null);
      setCrew(null);
      setCrewmates([]);
      return;
    }
    const { data: me, error } = await supabase.from('profiles').select('*').eq('id', s.user.id).single();
    setLoadError(error ? `Couldn't load your profile: ${error.message}` : null);
    setProfile(me ?? null);
    if (me?.crew_id) {
      const [{ data: c }, { data: mates }] = await Promise.all([
        supabase.from('crews').select('*').eq('id', me.crew_id).single(),
        supabase.from('profiles').select('*').eq('crew_id', me.crew_id).neq('id', s.user.id),
      ]);
      setCrew(c ?? null);
      setCrewmates(mates ?? []);
    } else {
      setCrew(null);
      setCrewmates([]);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await load(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      // Defer so we don't call Supabase inside the auth callback.
      setTimeout(() => load(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  // Pick up a partner joining the crew without restarting the app.
  useEffect(() => {
    if (!profile?.crew_id) return;
    const channel = supabase
      .channel(`crew-${profile.crew_id}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `crew_id=eq.${profile.crew_id}` },
        () => load(session),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.crew_id, session, load]);

  const value: AuthState = {
    loading,
    session,
    profile,
    crew,
    crewmates,
    loadError,
    refresh: () => load(session),
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
