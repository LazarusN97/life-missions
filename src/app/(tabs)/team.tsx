import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { Button, SectionTitle } from '@/components/ui';
import { money, RANKS, rankFor } from '@/lib/ranks';
import { useAuth } from '@/providers/auth-provider';
import { useCrewData } from '@/providers/crew-data-provider';
import { colors, fonts, spacing } from '@/theme';
import type { Profile } from '@/types/database';

export default function Team() {
  const { profile, crew, crewmates, signOut } = useAuth();
  const { statFor } = useCrewData();
  const players = [profile, ...crewmates].filter(Boolean) as Profile[];
  const myLifetime = statFor(profile?.id)?.lifetime_earned ?? 0;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.scroll}>
      <SectionTitle>Your crew</SectionTitle>
      {players.map((p) => {
        const s = statFor(p.id);
        const r = rankFor(s?.lifetime_earned ?? 0);
        const isMe = p.id === profile?.id;
        return (
          <View key={p.id} style={styles.row}>
            <View style={[styles.blip, { backgroundColor: isMe ? colors.pink : colors.cyan }]}>
              <Text style={styles.blipText}>{p.display_name[0]?.toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {p.display_name}
                {isMe ? ' (you)' : ''}
              </Text>
              <Text style={styles.sub}>
                {r.current.name} · {money(s?.lifetime_earned ?? 0)} earned · {s?.missions_completed ?? 0} passed
              </Text>
            </View>
            <Text style={styles.cash}>{money(s?.balance ?? 0)}</Text>
          </View>
        );
      })}

      <View style={styles.codeBox}>
        <Text style={styles.sub}>Crew code</Text>
        <Text style={styles.code}>{crew?.invite_code}</Text>
        {crewmates.length === 0 && (
          <Button
            variant="ghost"
            label="Share code"
            onPress={() => Share.share({ message: `Join my crew in Life Missions with code ${crew?.invite_code}` })}
          />
        )}
      </View>

      <SectionTitle>Ranks</SectionTitle>
      {RANKS.map((r, i) => {
        const reached = myLifetime >= r.min;
        return (
          <View key={r.name} style={[styles.row, !reached && { opacity: 0.55 }]}>
            <View style={[styles.blip, { backgroundColor: reached ? colors.gold : colors.border }]}>
              <Text style={styles.blipText}>{i}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{r.name}</Text>
              <Text style={styles.sub}>{money(r.min)} lifetime · {'★'.repeat(i) || 'no stars'}</Text>
            </View>
          </View>
        );
      })}

      <Button variant="ghost" label="Sign out" onPress={signOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing(4), gap: spacing(2), paddingBottom: spacing(10) },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(3),
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing(3),
  },
  blip: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  blipText: { fontFamily: fonts.display, fontSize: 20, color: colors.bg },
  title: { color: colors.text, fontSize: 16, fontWeight: '800' },
  sub: { color: colors.muted, fontSize: 13 },
  cash: { fontFamily: fonts.hud, fontSize: 20, color: colors.green },
  codeBox: { alignItems: 'center', padding: spacing(4), gap: spacing(1) },
  code: { fontFamily: fonts.hud, fontSize: 36, letterSpacing: 8, color: colors.gold },
});
