import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { deadlineText, statusLabel } from '@/lib/missions';
import { colors, spacing } from '@/theme';
import type { Mission } from '@/types/database';

const statusColor: Record<Mission['status'], string> = {
  offered: colors.gold,
  accepted: colors.cyan,
  submitted: colors.pink,
  completed: colors.green,
  failed: colors.danger,
  declined: colors.muted,
  cancelled: colors.muted,
};

export function MissionCard({ mission, subtitle }: { mission: Mission; subtitle: string }) {
  const due = mission.status === 'accepted' || mission.status === 'offered' ? deadlineText(mission.deadline) : null;
  return (
    <Link href={{ pathname: '/mission/[id]', params: { id: mission.id } }} asChild>
      <Pressable style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}>
        <View style={styles.row}>
          <Text style={styles.title} numberOfLines={2}>
            {mission.title}
          </Text>
          <Text style={styles.points}>${mission.points}</Text>
        </View>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.row}>
          <Text style={[styles.status, { color: statusColor[mission.status] }]}>{statusLabel[mission.status]}</Text>
          {due && <Text style={[styles.due, due === 'Overdue' && { color: colors.danger }]}>{due}</Text>}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderLeftColor: colors.pink,
    borderLeftWidth: 3,
    borderWidth: 1,
    borderRadius: 6,
    padding: spacing(4),
    gap: spacing(1),
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing(2) },
  title: { color: colors.text, fontSize: 17, fontWeight: '800', flex: 1 },
  points: { color: colors.green, fontSize: 18, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: 13 },
  status: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  due: { color: colors.gold, fontSize: 12, fontWeight: '700' },
});
