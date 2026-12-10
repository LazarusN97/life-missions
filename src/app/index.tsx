import { useCallback, useEffect, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';

import { Body, Button, Screen, Title } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import { colors, spacing } from '@/theme';
import type { ProfileStats } from '@/types/database';

// Home screen placeholder. Step 2 adds the mission board here.
export default function Home() {
  const { profile, crew, crewmates, signOut } = useAuth();
  const [stats, setStats] = useState<ProfileStats[]>([]);

  const loadStats = useCallback(async () => {
    const { data } = await supabase.from('profile_stats').select('*');
    setStats(data ?? []);
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats, crewmates.length]);

  const statFor = (id?: string) => stats.find((s) => s.profile_id === id);
  const partner = crewmates[0];

  return (
    <Screen>
      <Title>{crew?.name}</Title>

      <View style={styles.card}>
        <Text style={styles.label}>You</Text>
        <Text style={styles.name}>{profile?.display_name}</Text>
        <Text style={styles.money}>${statFor(profile?.id)?.balance ?? 0}</Text>
      </View>

      {partner ? (
        <View style={styles.card}>
          <Text style={styles.label}>Partner</Text>
          <Text style={styles.name}>{partner.display_name}</Text>
          <Text style={styles.money}>${statFor(partner.id)?.balance ?? 0}</Text>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.label}>Waiting for your partner</Text>
          <Text style={styles.code}>{crew?.invite_code}</Text>
          <Body style={{ color: colors.muted }}>Send them this code so they can join your crew.</Body>
          <Button
            variant="ghost"
            label="Share code"
            onPress={() => Share.share({ message: `Join my crew in Life Missions with code ${crew?.invite_code}` })}
          />
        </View>
      )}

      <Body style={{ color: colors.muted, textAlign: 'center' }}>Missions are coming in the next update.</Body>
      <Button variant="ghost" label="Sign out" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing(4),
    gap: spacing(1),
  },
  label: { color: colors.muted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 2 },
  name: { color: colors.text, fontSize: 22, fontWeight: '800' },
  money: { color: colors.green, fontSize: 28, fontWeight: '900' },
  code: { color: colors.gold, fontSize: 36, fontWeight: '900', letterSpacing: 6 },
});
