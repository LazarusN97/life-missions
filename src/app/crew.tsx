import { router } from 'expo-router';
import { useState } from 'react';

import { Body, Button, ErrorText, Input, Screen, Title } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import { colors } from '@/theme';

export default function CrewSetup() {
  const { profile, loadError, refresh, signOut } = useAuth();
  const [crewName, setCrewName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Once in a crew (or if we already were), reload the profile and go to the board.
  async function enter(error: { message: string } | null) {
    if (error && !error.message.includes('already in a crew')) return setError(error.message);
    await refresh();
    router.replace('/');
  }

  async function create() {
    setBusy('create');
    setError(null);
    const { error } = await supabase.rpc('create_crew', { crew_name: crewName.trim() || 'Our Crew' });
    await enter(error);
    setBusy(null);
  }

  async function join() {
    setBusy('join');
    setError(null);
    const { error } = await supabase.rpc('join_crew', { code });
    await enter(error);
    setBusy(null);
  }

  return (
    <Screen>
      <Title>Form a crew</Title>
      <Body style={{ color: colors.muted }}>
        Hey {profile?.display_name}. Start a crew and send the code to your partner, or join theirs.
      </Body>

      <Input placeholder="Crew name" value={crewName} onChangeText={setCrewName} />
      <Button label="Start a crew" onPress={create} loading={busy === 'create'} />

      <Body style={{ color: colors.muted, textAlign: 'center', marginVertical: 8 }}>or</Body>

      <Input placeholder="Invite code" autoCapitalize="characters" value={code} onChangeText={setCode} />
      <Button variant="ghost" label="Join crew" onPress={join} loading={busy === 'join'} />

      <ErrorText message={error ?? loadError} />
      <Button variant="ghost" label="Sign out" onPress={signOut} />
    </Screen>
  );
}
