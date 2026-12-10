import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';

import { Body, Button, ErrorText, Input, ScrollScreen, SectionTitle, Title } from '@/components/ui';
import { useCrewData } from '@/hooks/use-crew-data';
import { canConfirm, deadlineText, statusLabel } from '@/lib/missions';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import { colors, spacing } from '@/theme';

type Action = 'accept' | 'decline' | 'submit' | 'approve' | 'reject' | 'fail' | 'cancel';

export default function MissionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, crewmates } = useAuth();
  const { missions, loading } = useCrewData();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);

  const me = profile?.id ?? '';
  const mission = missions.find((m) => m.id === id);
  const nameOf = (pid: string) => (pid === me ? 'You' : (crewmates.find((p) => p.id === pid)?.display_name ?? '?'));

  if (!mission) {
    return (
      <ScrollScreen>
        <Body style={{ color: colors.muted }}>{loading ? 'Loading…' : 'Mission not found.'}</Body>
        <Button variant="ghost" label="Back" onPress={() => router.back()} />
      </ScrollScreen>
    );
  }

  const isAssignee = mission.assignee_id === me;
  const isGiver = mission.giver_id === me;
  const confirmer = canConfirm(mission, me);
  const s = mission.status;

  async function run(action: Action) {
    if (!mission) return;
    setBusy(action);
    setError(null);
    const n = note.trim() || null;
    const id = mission.id;
    const { error } =
      action === 'accept' || action === 'decline'
        ? await supabase.rpc('respond_to_mission', { p_mission_id: id, p_accept: action === 'accept' })
        : action === 'submit'
          ? await supabase.rpc('submit_mission', { p_mission_id: id, p_note: n })
          : action === 'cancel'
            ? await supabase.rpc('cancel_mission', { p_mission_id: id })
            : await supabase.rpc('review_mission', { p_mission_id: id, p_decision: action, p_note: n });
    setBusy(null);
    if (error) setError(error.message);
    else setNote('');
  }

  const showNote = (s === 'accepted' && isAssignee) || (s === 'submitted' && confirmer);
  const due = deadlineText(mission.deadline);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollScreen>
        <Button variant="ghost" label="← Back" onPress={() => router.back()} />
        <Text style={styles.status}>{statusLabel[s]}</Text>
        <Title style={{ color: colors.text }}>{mission.title}</Title>
        <Text style={styles.points}>${mission.points}</Text>

        <View style={styles.meta}>
          <Meta label="From" value={nameOf(mission.giver_id)} />
          <Meta label="For" value={mission.giver_id === mission.assignee_id ? 'Self' : nameOf(mission.assignee_id)} />
          {mission.deadline && (
            <Meta label="Deadline" value={`${new Date(mission.deadline).toLocaleDateString()}${due ? ` · ${due}` : ''}`} />
          )}
        </View>

        {mission.description && <Body>{mission.description}</Body>}

        {mission.submit_note && (
          <>
            <SectionTitle>Report from {nameOf(mission.assignee_id)}</SectionTitle>
            <Body>{mission.submit_note}</Body>
          </>
        )}
        {mission.review_note && (
          <>
            <SectionTitle>Feedback</SectionTitle>
            <Body>{mission.review_note}</Body>
          </>
        )}

        {showNote && (
          <Input
            placeholder={s === 'accepted' ? 'How did it go? (optional)' : 'Feedback (optional)'}
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={2000}
            style={{ minHeight: 80, textAlignVertical: 'top', marginTop: spacing(4) }}
          />
        )}

        <ErrorText message={error} />

        <View style={styles.actions}>
          {s === 'offered' && isAssignee && (
            <>
              <Button label="Accept mission" variant="success" onPress={() => run('accept')} loading={busy === 'accept'} />
              <Button label="Decline" variant="ghost" onPress={() => run('decline')} loading={busy === 'decline'} />
            </>
          )}
          {s === 'accepted' && isAssignee && (
            <Button label="Mission complete" onPress={() => run('submit')} loading={busy === 'submit'} />
          )}
          {s === 'submitted' && confirmer && (
            <>
              <Button
                label={`Confirm · pay $${mission.points}`}
                variant="success"
                onPress={() => run('approve')}
                loading={busy === 'approve'}
              />
              <Button label="Not done yet, send back" variant="ghost" onPress={() => run('reject')} loading={busy === 'reject'} />
              <Button label="Mission failed" variant="danger" onPress={() => run('fail')} loading={busy === 'fail'} />
            </>
          )}
          {s === 'submitted' && !confirmer && (
            <Body style={{ color: colors.muted }}>Waiting for your partner to confirm.</Body>
          )}
          {s === 'offered' && isGiver && !isAssignee && (
            <Body style={{ color: colors.muted }}>Waiting for {nameOf(mission.assignee_id)} to accept.</Body>
          )}
          {(s === 'offered' || s === 'accepted') && isGiver && (
            <Button label="Call off mission" variant="ghost" onPress={() => run('cancel')} loading={busy === 'cancel'} />
          )}
        </View>
      </ScrollScreen>
    </KeyboardAvoidingView>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  status: { color: colors.cyan, fontSize: 13, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase' },
  points: { color: colors.green, fontSize: 32, fontWeight: '900' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(6), marginVertical: spacing(2) },
  metaLabel: { color: colors.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2 },
  metaValue: { color: colors.text, fontSize: 16, fontWeight: '700' },
  actions: { gap: spacing(3), marginTop: spacing(4) },
});
