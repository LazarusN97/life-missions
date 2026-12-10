import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Body, Button, Chip, ErrorText, Input, Label, SectionTitle, ui } from '@/components/ui';
import { money } from '@/lib/ranks';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import { useCelebration } from '@/providers/celebration-provider';
import { useCrewData } from '@/providers/crew-data-provider';
import { colors, fonts, spacing } from '@/theme';
import type { Reward } from '@/types/database';

const PRICES = [100, 300, 500, 1000];

export default function Rewards() {
  const { profile, crewmates } = useAuth();
  const { rewards, redemptions, statFor, reload } = useCrewData();
  const { celebrate } = useCelebration();
  const me = profile?.id ?? '';
  const partner = crewmates[0];
  const balance = statFor(me)?.balance ?? 0;

  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('300');

  const shop = rewards.filter((r) => r.created_by !== me);
  const mine = rewards.filter((r) => r.created_by === me);
  const rewardById = (id: string) => rewards.find((r) => r.id === id);
  const myRewardIds = new Set(mine.map((r) => r.id));
  const toDeliver = redemptions.filter((d) => d.status === 'requested' && myRewardIds.has(d.reward_id));
  const waiting = redemptions.filter((d) => d.status === 'requested' && d.redeemed_by === me);
  const partnerName = partner?.display_name ?? 'your partner';

  async function call<T>(key: string, fn: () => PromiseLike<{ error: { message: string } | null; data?: T }>) {
    setBusy(key);
    setError(null);
    const { error } = await fn();
    setBusy(null);
    if (error) setError(error.message);
    else await reload();
    return !error;
  }

  async function buy(r: Reward) {
    if (await call(r.id, () => supabase.rpc('redeem_reward', { p_reward_id: r.id }))) {
      setSelected(null);
      celebrate({ kind: 'reward', line: r.title, detail: `${partnerName} owes you one` });
    }
  }

  async function add() {
    const cost = parseInt(price, 10);
    if (!title.trim()) return setError('Give the reward a name.');
    if (!cost || cost <= 0) return setError('Price must be a number above 0.');
    if (!profile?.crew_id) return;
    const ok = await call('add', () =>
      supabase.from('rewards').insert({ crew_id: profile.crew_id!, created_by: me, title: title.trim(), cost }),
    );
    if (ok) setTitle('');
  }

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <ErrorText message={error} />

      {toDeliver.length > 0 && (
        <>
          <SectionTitle count={toDeliver.length}>You owe {partnerName}</SectionTitle>
          {toDeliver.map((d) => (
            <View key={d.id} style={[styles.row, { borderColor: colors.pink }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{rewardById(d.reward_id)?.title ?? 'Reward'}</Text>
                <Text style={styles.sub}>Bought for {money(d.cost)}</Text>
              </View>
              <View style={{ gap: 6, width: 130 }}>
                <Button
                  label="Delivered"
                  variant="success"
                  loading={busy === d.id + 'y'}
                  onPress={() => call(d.id + 'y', () => supabase.rpc('resolve_redemption', { p_redemption_id: d.id, p_fulfilled: true }))}
                />
                <Button
                  label="Refund"
                  variant="ghost"
                  loading={busy === d.id + 'n'}
                  onPress={() => call(d.id + 'n', () => supabase.rpc('resolve_redemption', { p_redemption_id: d.id, p_fulfilled: false }))}
                />
              </View>
            </View>
          ))}
        </>
      )}

      <SectionTitle>{partner ? `${partnerName}'s shop` : 'Shop'}</SectionTitle>
      {shop.length === 0 && (
        <Body style={{ color: colors.muted }}>
          {partner ? `${partnerName} hasn't added any rewards yet.` : 'Your partner adds rewards here once they join.'}
        </Body>
      )}
      {shop.map((r) => {
        const afford = balance >= r.cost;
        const open = selected === r.id;
        return (
          <Pressable key={r.id} onPress={() => setSelected(open ? null : r.id)} style={styles.row}>
            <View style={[styles.blip, { backgroundColor: colors.gold }]}>
              <Text style={styles.blipText}>$</Text>
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.title}>{r.title}</Text>
              <Text style={styles.sub}>{afford ? 'Tap to buy' : `Need ${money(r.cost - balance)} more`}</Text>
              {open && afford && <Button label={`Buy for ${money(r.cost)}`} loading={busy === r.id} onPress={() => buy(r)} />}
            </View>
            <Text style={styles.price}>{money(r.cost)}</Text>
          </Pressable>
        );
      })}

      {waiting.length > 0 && (
        <>
          <SectionTitle count={waiting.length}>Waiting for delivery</SectionTitle>
          {waiting.map((d) => (
            <View key={d.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{rewardById(d.reward_id)?.title ?? 'Reward'}</Text>
                <Text style={styles.sub}>{partnerName} still has to deliver this</Text>
              </View>
            </View>
          ))}
        </>
      )}

      <SectionTitle>Your rewards for {partnerName}</SectionTitle>
      {mine.map((r) => (
        <View key={r.id} style={styles.row}>
          <View style={[styles.blip, { backgroundColor: colors.pink }]}>
            <Text style={styles.blipText}>♥</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{r.title}</Text>
            <Pressable
              hitSlop={8}
              onPress={() => call('rm' + r.id, () => supabase.from('rewards').update({ is_active: false }).eq('id', r.id))}>
              <Text style={[styles.sub, { color: colors.danger }]}>Remove</Text>
            </Pressable>
          </View>
          <Text style={styles.price}>{money(r.cost)}</Text>
        </View>
      ))}

      <Label>Add a reward</Label>
      <Input placeholder="Cute or spicy… you decide" value={title} onChangeText={setTitle} maxLength={120} />
      <View style={ui.chips}>
        {PRICES.map((p) => (
          <Chip key={p} label={money(p)} active={price === String(p)} onPress={() => setPrice(String(p))} />
        ))}
      </View>
      <Input placeholder="Or type a price" keyboardType="number-pad" value={price} onChangeText={setPrice} />
      <Button label="Add to my shop" loading={busy === 'add'} onPress={add} />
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
  price: { fontFamily: fonts.hud, fontSize: 20, color: colors.gold },
});
