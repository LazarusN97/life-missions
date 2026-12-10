import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { deadlineText, statusColor, statusLabel } from '@/lib/missions';
import { money } from '@/lib/ranks';
import { colors, fonts, spacing } from '@/theme';
import type { Mission } from '@/types/database';

/** A mission row, styled like a contact on an in-game phone with a coloured map blip. */
export function MissionCard({ mission, subtitle, blip }: { mission: Mission; subtitle: string; blip: string }) {
  const c = statusColor[mission.status];
  const due = mission.status === 'accepted' || mission.status === 'offered' ? deadlineText(mission.deadline) : null;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/mission/[id]', params: { id: mission.id } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] }]}>
        <View style={[styles.blip, { backgroundColor: c }]}>
          <Text style={styles.blipText}>{blip}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.title} numberOfLines={2}>
            {mission.title}
          </Text>
          <Text style={styles.subtitle}>
            {subtitle}
            {due ? ` · ${due}` : ''}
          </Text>
          <Text style={[styles.tag, { color: c, backgroundColor: c + '22' }]}>{statusLabel[mission.status]}</Text>
        </View>
        <Text style={styles.points}>{money(mission.points)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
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
  subtitle: { color: colors.muted, fontSize: 13 },
  tag: {
    alignSelf: 'flex-start',
    fontFamily: fonts.hud,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: 'hidden',
    marginTop: 2,
  },
  points: { fontFamily: fonts.hud, fontSize: 20, color: colors.green },
});
