import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
} from 'react-native';

import { colors, spacing } from '@/theme';

export function Screen({ children }: { children: ReactNode }) {
  return <View style={styles.screen}>{children}</View>;
}

export function Title({ style, ...props }: TextProps) {
  return <Text style={[styles.title, style]} {...props} />;
}

export function Body({ style, ...props }: TextProps) {
  return <Text style={[styles.body, style]} {...props} />;
}

export function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor={colors.muted} style={styles.input} {...props} />;
}

export function Button({
  label,
  onPress,
  loading,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'ghost';
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [
        styles.button,
        variant === 'ghost' && styles.ghost,
        pressed && { opacity: 0.7 },
      ]}>
      {loading ? (
        <ActivityIndicator color={colors.bg} />
      ) : (
        <Text style={[styles.buttonText, variant === 'ghost' && { color: colors.cyan }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return <Text style={styles.error}>{message}</Text>;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: spacing(6),
    justifyContent: 'center',
    gap: spacing(3),
  },
  title: {
    color: colors.pink,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  body: { color: colors.text, fontSize: 16 },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 6,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: spacing(4),
    paddingVertical: spacing(3),
  },
  button: {
    backgroundColor: colors.pink,
    borderRadius: 6,
    paddingVertical: spacing(4),
    alignItems: 'center',
  },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.cyan },
  buttonText: { color: colors.bg, fontSize: 16, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  error: { color: colors.danger, fontSize: 14 },
});
