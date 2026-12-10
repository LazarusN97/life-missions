import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { money, rankFor } from '@/lib/ranks';
import { useAuth } from '@/providers/auth-provider';
import { useCrewData } from '@/providers/crew-data-provider';
import { colors, fonts, sunset } from '@/theme';

const SKYLINE =
  'M0 58V40h14V26h10v-8h8v8h10v14h12V30h18V12h6V6h4v6h6v18h14v10h10V22h16v18h8V34h12V16h10v-6h6v6h8v24h14V28h10v12h18V20h8v-8h6v8h8v20h12V32h16v8h10V24h14v16h8V14h12v26h14V30h12v10h20V22h10v18h12V40H390V58z';

/** Sunset skyline with the player's HUD: crew, cash, respect stars and rank progress. */
export function CityHeader() {
  const insets = useSafeAreaInsets();
  const { profile, crew } = useAuth();
  const { statFor } = useCrewData();
  const s = statFor(profile?.id);
  const r = rankFor(s?.lifetime_earned ?? 0);

  return (
    <LinearGradient colors={sunset} locations={[0, 0.45, 0.8, 1]} style={[styles.sky, { paddingTop: insets.top + 14 }]}>
      <View style={styles.hud}>
        <View style={{ flex: 1 }}>
          <Text style={styles.crew} numberOfLines={1}>
            {crew?.name ?? 'Life Missions'}
          </Text>
          <Text style={styles.rank} numberOfLines={1}>
            {r.current.name.toUpperCase()}
            {r.next ? ` · ${money(r.toNext)} to ${r.next.name}` : ' · MAX RANK'}
          </Text>
          <View style={styles.bar}>
            <View style={[styles.fill, { width: `${Math.round(r.progress * 100)}%` }]} />
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.cash}>{money(s?.balance ?? 0)}</Text>
          <Text style={styles.stars}>
            {'★'.repeat(r.stars)}
            <Text style={{ color: '#0007' }}>{'★'.repeat(5 - r.stars)}</Text>
          </Text>
        </View>
      </View>
      <Svg viewBox="0 0 390 58" preserveAspectRatio="none" style={styles.skyline}>
        <Path d={SKYLINE} fill={colors.bg} />
      </Svg>
    </LinearGradient>
  );
}

const shadow = { textShadowColor: '#000A', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 };

const styles = StyleSheet.create({
  sky: { paddingHorizontal: 18, paddingBottom: 66, overflow: 'hidden' },
  hud: { flexDirection: 'row', gap: 12 },
  crew: { fontFamily: fonts.display, fontSize: 28, color: '#fff', textTransform: 'uppercase', ...shadow },
  rank: { fontFamily: fonts.hud, fontSize: 13, letterSpacing: 1, color: '#fff', marginTop: 4 },
  bar: { height: 6, width: '70%', backgroundColor: '#0005', borderRadius: 3, marginTop: 5, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.gold },
  cash: { fontFamily: fonts.hud, fontSize: 32, color: colors.green, ...shadow },
  stars: { fontSize: 16, letterSpacing: 2, color: colors.gold },
  skyline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 58 },
});
