import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, ErrorText, Input, ScrollScreen, SectionTitle, Title } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import { colors, spacing } from '@/theme';

const DEADLINES = [
  { label: 'None', days: null },
  { label: 'Today', days: 0 },
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
  { label: '1 month', days: 30 },
] as const;

const QUICK_POINTS = [50, 100, 250, 500, 1000];

function deadlineFrom(days: number | null) {
  if (days === null) return null;
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 0, 0);
  return d.toISOString();
}

export default function NewMission() {
  const { profile, crewmates } = useAuth();
  const partner = crewmates[0];
  const [assignee, setAssignee] = useState<string | undefined>(partner?.id ?? profile?.id);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [points, setPoints] = useState('100');
  const [deadlineDays, setDeadlineDays] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    const pts = parseInt(points, 10);
    if (!title.trim()) return setError('Give the mission a name.');
    if (!pts || pts <= 0) return setError('Points must be a number above 0.');
    if (!assignee) return setError('Pick who the mission is for.');
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc('create_mission', {
      p_assignee_id: assignee,
      p_title: title.trim(),
      p_description: description.trim() || null,
      p_points: pts,
      p_deadline: deadlineFrom(deadlineDays),
    });
    setBusy(false);
    if (error) setError(error.message);
    else router.back();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollScreen>
        <Title>New mission</Title>

        <SectionTitle>For</SectionTitle>
        <View style={styles.chips}>
          {partner && (
            <Chip label={partner.display_name} active={assignee === partner.id} onPress={() => setAssignee(partner.id)} />
          )}
          <Chip label="Myself" active={assignee === profile?.id} onPress={() => setAssignee(profile?.id)} />
        </View>
        {assignee === profile?.id && partner && (
          <Text style={styles.hint}>{partner.display_name} will confirm when you finish it.</Text>
        )}

        <SectionTitle>Mission</SectionTitle>
        <Input placeholder="e.g. Go to the gym 3 times this week" value={title} onChangeText={setTitle} maxLength={120} />
        <Input
          placeholder="Details (optional)"
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={2000}
          style={{ minHeight: 90, textAlignVertical: 'top' }}
        />

        <SectionTitle>Reward</SectionTitle>
        <Input placeholder="Points" keyboardType="number-pad" value={points} onChangeText={setPoints} />
        <View style={styles.chips}>
          {QUICK_POINTS.map((p) => (
            <Chip key={p} label={`$${p}`} active={points === String(p)} onPress={() => setPoints(String(p))} />
          ))}
        </View>

        <SectionTitle>Deadline</SectionTitle>
        <View style={styles.chips}>
          {DEADLINES.map((d) => (
            <Chip key={d.label} label={d.label} active={deadlineDays === d.days} onPress={() => setDeadlineDays(d.days)} />
          ))}
        </View>

        <ErrorText message={error} />
        <Button label={assignee === profile?.id ? 'Start mission' : 'Send mission'} onPress={create} loading={busy} />
        <Button variant="ghost" label="Cancel" onPress={() => router.back()} />
      </ScrollScreen>
    </KeyboardAvoidingView>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && { color: colors.bg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) },
  chip: {
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: spacing(4),
    paddingVertical: spacing(2),
  },
  chipActive: { backgroundColor: colors.cyan, borderColor: colors.cyan },
  chipText: { color: colors.text, fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 13 },
});
