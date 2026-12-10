import { LinearGradient } from 'expo-linear-gradient';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts } from '@/theme';

type Celebration = {
  kind: 'passed' | 'failed' | 'reward' | 'rankup';
  line?: string;
  detail?: string;
};

const TITLES: Record<Celebration['kind'], string> = {
  passed: 'Mission passed!',
  failed: 'Mission failed',
  reward: 'Reward unlocked!',
  rankup: 'Rank up!',
};

const Ctx = createContext<{ celebrate: (c: Celebration) => void } | null>(null);

/** Full-screen "MISSION PASSED" style moments. Queues them if several arrive at once. */
export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Celebration[]>([]);
  const current = queue[0];
  const scale = useRef(new Animated.Value(0)).current;

  const celebrate = useCallback((c: Celebration) => setQueue((q) => [...q, c]), []);
  const dismiss = () => setQueue((q) => q.slice(1));

  useEffect(() => {
    if (!current) return;
    scale.setValue(0);
    Animated.timing(scale, {
      toValue: 1,
      duration: 450,
      easing: Easing.out(Easing.back(1.4)),
      useNativeDriver: true,
    }).start();
    const t = setTimeout(dismiss, 4000);
    return () => clearTimeout(t);
  }, [current, scale]);

  const color = current?.kind === 'failed' ? colors.danger : colors.gold;

  return (
    <Ctx.Provider value={{ celebrate }}>
      {children}
      <Modal visible={!!current} transparent animationType="fade" onRequestClose={dismiss}>
        <Pressable style={styles.backdrop} onPress={dismiss}>
          <Animated.View style={{ width: '100%', transform: [{ scaleX: scale }] }}>
            <LinearGradient
              colors={['transparent', '#000', '#000', 'transparent']}
              locations={[0, 0.15, 0.85, 1]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.band}>
              <Text style={[styles.title, { color, textShadowColor: color }]}>
                {current ? TITLES[current.kind] : ''}
              </Text>
              {current?.line && <Text style={styles.line}>{current.line}</Text>}
              {current?.detail && <Text style={styles.detail}>{current.detail}</Text>}
            </LinearGradient>
          </Animated.View>
          <Text style={styles.hint}>Tap to continue</Text>
        </Pressable>
      </Modal>
    </Ctx.Provider>
  );
}

export function useCelebration() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCelebration must be used inside CelebrationProvider');
  return ctx;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000B', alignItems: 'center', justifyContent: 'center' },
  band: { paddingVertical: 26, alignItems: 'center', paddingHorizontal: 24 },
  title: {
    fontFamily: fonts.display,
    fontSize: 52,
    textTransform: 'uppercase',
    textAlign: 'center',
    textShadowRadius: 16,
    textShadowOffset: { width: 0, height: 0 },
  },
  line: { fontFamily: fonts.hud, fontSize: 30, color: colors.green, marginTop: 6 },
  detail: { fontFamily: fonts.hudSemi, fontSize: 18, color: colors.text, marginTop: 4, textAlign: 'center' },
  hint: { color: colors.muted, fontSize: 13, marginTop: 28 },
});
