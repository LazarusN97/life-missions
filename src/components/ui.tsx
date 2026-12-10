import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { buttonGradient, colors, fonts, spacing } from '@/theme';

export function Screen({ children }: { children: ReactNode }) {
  return <View style={styles.screen}>{children}</View>;
}

export function ScrollScreen({ children, safeTop = true }: { children: ReactNode; safeTop?: boolean }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={safeTop ? ['top', 'left', 'right'] : ['left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function SectionTitle({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <Text style={styles.section}>
      {children}
      {count !== undefined && <Text style={styles.count}>  {count}</Text>}
    </Text>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Title({ style, ...props }: TextProps) {
  return <Text style={[styles.title, style]} {...props} />;
}

export function Body({ style, ...props }: TextProps) {
  return <Text style={[styles.body, style]} {...props} />;
}

export function Input({ style, ...props }: TextInputProps) {
  return <TextInput placeholderTextColor={colors.muted} style={[styles.input, style]} {...props} />;
}

type Variant = 'primary' | 'ghost' | 'danger' | 'success';

export function Button({
  label,
  onPress,
  loading,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  variant?: Variant;
}) {
  const content = loading ? (
    <ActivityIndicator color={variant === 'ghost' ? colors.text : colors.bg} />
  ) : (
    <Text style={[styles.buttonText, variant === 'ghost' && { color: colors.text }]}>{label}</Text>
  );
  return (
    <Pressable onPress={onPress} disabled={loading} style={({ pressed }) => [pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] }]}>
      {variant === 'primary' ? (
        <LinearGradient colors={buttonGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.button}>
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.button,
            variant === 'ghost' && styles.ghost,
            variant === 'danger' && { backgroundColor: colors.danger },
            variant === 'success' && { backgroundColor: colors.green },
          ]}>
          {content}
        </View>
      )}
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && { color: colors.bg }]}>{label}</Text>
    </Pressable>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return <Text style={styles.error}>{message}</Text>;
}

export const ui = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: spacing(6), justifyContent: 'center', gap: spacing(3) },
  scroll: { padding: spacing(4), gap: spacing(2), paddingBottom: spacing(16) },
  section: {
    fontFamily: fonts.display,
    color: colors.cyan,
    fontSize: 20,
    textTransform: 'uppercase',
    marginTop: spacing(4),
    marginBottom: spacing(1),
  },
  count: { fontFamily: fonts.hud, fontSize: 13, color: colors.muted },
  label: {
    fontFamily: fonts.hud,
    fontSize: 13,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.muted,
    marginTop: spacing(3),
  },
  title: { fontFamily: fonts.display, color: colors.pink, fontSize: 40, textTransform: 'uppercase', lineHeight: 44 },
  body: { color: colors.text, fontSize: 16, lineHeight: 22 },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: spacing(3),
    paddingVertical: spacing(3),
  },
  button: { borderRadius: 12, minHeight: 50, paddingVertical: spacing(3), alignItems: 'center', justifyContent: 'center', marginTop: spacing(1) },
  ghost: { backgroundColor: 'transparent', borderWidth: 2, borderColor: colors.border },
  buttonText: { fontFamily: fonts.display, color: colors.bg, fontSize: 20, textTransform: 'uppercase', letterSpacing: 1 },
  chip: {
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: spacing(4),
    paddingVertical: spacing(2),
    minHeight: 40,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.cyan, borderColor: colors.cyan },
  chipText: { fontFamily: fonts.hud, fontSize: 16, color: colors.text },
  error: { color: colors.danger, fontSize: 14 },
});
