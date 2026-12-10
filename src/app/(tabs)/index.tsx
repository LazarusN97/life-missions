import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View, Share } from 'react-native';

import { MissionCard } from '@/components/mission-card';
import { Body, Button, SectionTitle } from '@/components/ui';
import { ACTIVE, canConfirm } from '@/lib/missions';
import { useAuth } from '@/providers/auth-provider';
import { useCrewData } from '@/providers/crew-data-provider';
import { colors, fonts, spacing } from '@/theme';
import type { Mission } from '@/types/database';

export default function Board() {
  const { profile, crew, crewmates } = useAuth();
  const { missions, reload } = useCrewData();
  const [refreshing, setRefreshing] = useState(false);
  const me = profile?.id ?? '';
  const partner = crewmates[0];

  const nameOf = (id: string) => (id === me ? 'You' : (crewmates.find((p) => p.id === id)?.display_name ?? '?'));
  const initial = (id: string) =>
    (id === me ? profile?.display_name : crewmates.find((p) => p.id === id)?.display_name)?.[0]?.toUpperCase() ?? '?';

  const toAnswer = missions.filter((m) => m.status === 'offered' && m.assignee_id === me);
  const toConfirm = missions.filter((m) => m.status === 'submitted' && canConfirm(m, me));
  const mine = missions.filter(
    (m) => m.assignee_id === me && (m.status === 'accepted' || (m.status === 'submitted' && !canConfirm(m, me))),
  );
  const given = missions.filter(
    (m) => m.giver_id === me && m.assignee_id !== me && ACTIVE.includes(m.status) && !toConfirm.includes(m),
  );
  const history = missions.filter((m) => !ACTIVE.includes(m.status)).slice(0, 20);

  const card = (m: Mission) => (
    <MissionCard
      key={m.id}
      mission={m}
      blip={m.giver_id === m.assignee_id ? 'S' : initial(m.giver_id)}
      subtitle={m.giver_id === m.assignee_id ? `${nameOf(m.giver_id)} → self` : `${nameOf(m.giver_id)} → ${nameOf(m.assignee_id)}`}
    />
  );
  const section = (title: string, list: Mission[]) =>
    list.length > 0 && (
      <View style={{ gap: spacing(2) }}>
        <SectionTitle count={list.length}>{title}</SectionTitle>
        {list.map(card)}
      </View>
    );

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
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
      {!partner && (
        <View style={styles.invite}>
          <Text style={styles.label}>Waiting for your partner</Text>
          <Text style={styles.code}>{crew?.invite_code}</Text>
          <Body style={{ color: colors.muted }}>Send this code so they can join your crew.</Body>
          <Button
            variant="ghost"
            label="Share code"
            onPress={() => Share.share({ message: `Join my crew in Life Missions with code ${crew?.invite_code}` })}
          />
        </View>
      )}

      <Button label="+ New mission" onPress={() => router.push('/mission/new')} />

      {section('Incoming', toAnswer)}
      {section('Confirm & pay', toConfirm)}
      {section('Your jobs', mine)}
      {section('Given by you', given)}
      {section('History', history)}

      {missions.length === 0 && (
        <Body style={{ color: colors.muted, textAlign: 'center', marginTop: spacing(8) }}>
          No missions yet. Give your partner one, or set one for yourself.
        </Body>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing(4), gap: spacing(2), paddingBottom: spacing(10) },
  invite: {
    backgroundColor: colors.surface,
    borderColor: colors.gold,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing(4),
    gap: spacing(2),
    marginBottom: spacing(2),
  },
  label: { fontFamily: fonts.hud, color: colors.muted, fontSize: 13, textTransform: 'uppercase', letterSpacing: 2 },
  code: { fontFamily: fonts.hud, color: colors.gold, fontSize: 40, letterSpacing: 8 },
});
