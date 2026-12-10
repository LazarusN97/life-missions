import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MissionCard } from '@/components/mission-card';
import { Body, Button, SectionTitle } from '@/components/ui';
import { useCrewData } from '@/hooks/use-crew-data';
import { ACTIVE, canConfirm } from '@/lib/missions';
import { useAuth } from '@/providers/auth-provider';
import { colors, spacing } from '@/theme';
import type { Mission } from '@/types/database';

export default function Board() {
  const { profile, crew, crewmates, signOut } = useAuth();
  const { missions, stats, reload } = useCrewData();
  const [refreshing, setRefreshing] = useState(false);
  const me = profile?.id ?? '';
  const partner = crewmates[0];

  const nameOf = (id: string) => (id === me ? 'You' : (crewmates.find((p) => p.id === id)?.display_name ?? '?'));
  const statFor = (id?: string) => stats.find((s) => s.profile_id === id);

  const toAnswer = missions.filter((m) => m.status === 'offered' && m.assignee_id === me);
  const toConfirm = missions.filter((m) => m.status === 'submitted' && canConfirm(m, me));
  const mine = missions.filter(
    (m) => m.assignee_id === me && (m.status === 'accepted' || (m.status === 'submitted' && !canConfirm(m, me))),
  );
  const given = missions.filter(
    (m) => m.giver_id === me && m.assignee_id !== me && ACTIVE.includes(m.status) && !toConfirm.includes(m),
  );
  const history = missions.filter((m) => !ACTIVE.includes(m.status)).slice(0, 15);

  const subtitle = (m: Mission) =>
    m.giver_id === m.assignee_id
      ? `${nameOf(m.giver_id)} → self`
      : `${nameOf(m.giver_id)} → ${nameOf(m.assignee_id)}`;

  const section = (title: string, list: Mission[]) =>
    list.length > 0 && (
      <>
        <SectionTitle>
          {title} ({list.length})
        </SectionTitle>
        {list.map((m) => (
          <MissionCard key={m.id} mission={m} subtitle={subtitle(m)} />
        ))}
      </>
    );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            tintColor={colors.pink}
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await reload();
              setRefreshing(false);
            }}
          />
        }>
        <View style={styles.header}>
          <Text style={styles.crew}>{crew?.name}</Text>
          <Pressable onPress={signOut} hitSlop={12}>
            <Text style={styles.signOut}>Sign out</Text>
          </Pressable>
        </View>

        <View style={styles.hud}>
          <PlayerStat label="You" name={profile?.display_name} stats={statFor(me)} />
          {partner && <PlayerStat label="Partner" name={partner.display_name} stats={statFor(partner.id)} />}
        </View>

        {!partner && (
          <View style={styles.invite}>
            <Text style={styles.label}>Waiting for your partner</Text>
            <Text style={styles.code}>{crew?.invite_code}</Text>
            <Button
              variant="ghost"
              label="Share code"
              onPress={() => Share.share({ message: `Join my crew in Life Missions with code ${crew?.invite_code}` })}
            />
          </View>
        )}

        <Button label="+ New mission" onPress={() => router.push('/mission/new')} />

        {section('Needs your answer', toAnswer)}
        {section('Needs your confirmation', toConfirm)}
        {section('Your missions', mine)}
        {section('Given by you', given)}
        {section('History', history)}

        {missions.length === 0 && (
          <Body style={{ color: colors.muted, textAlign: 'center', marginTop: spacing(8) }}>
            No missions yet. Give your partner one, or set one for yourself.
          </Body>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function PlayerStat({
  label,
  name,
  stats,
}: {
  label: string;
  name?: string;
  stats?: { balance: number; lifetime_earned: number; missions_completed: number };
}) {
  return (
    <View style={styles.player}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
      <Text style={styles.money}>${stats?.balance ?? 0}</Text>
      <Text style={styles.small}>
        {stats?.missions_completed ?? 0} passed · ${stats?.lifetime_earned ?? 0} earned
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing(5), gap: spacing(3), paddingBottom: spacing(16) },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  crew: { color: colors.pink, fontSize: 30, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1, flex: 1 },
  signOut: { color: colors.muted, fontSize: 13 },
  hud: { flexDirection: 'row', gap: spacing(3) },
  player: {
    flex: 1,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing(3),
    gap: 2,
  },
  invite: {
    backgroundColor: colors.surface,
    borderColor: colors.gold,
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing(4),
    gap: spacing(2),
  },
  label: { color: colors.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2 },
  name: { color: colors.text, fontSize: 18, fontWeight: '800' },
  money: { color: colors.green, fontSize: 26, fontWeight: '900' },
  small: { color: colors.muted, fontSize: 11 },
  code: { color: colors.gold, fontSize: 36, fontWeight: '900', letterSpacing: 6 },
});
