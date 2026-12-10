import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { Body, Button, ErrorText, Input, Screen, Title } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme';

export default function SignIn() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    setInfo(null);
    const { data, error } =
      mode === 'sign-in'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: { data: { display_name: name.trim() } },
          });
    setBusy(false);
    if (error) setError(error.message);
    else if (mode === 'sign-up' && !data.session) setInfo('Check your email to confirm your account, then sign in.');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <Title>Life Missions</Title>
        <Body style={{ color: colors.muted }}>
          {mode === 'sign-in' ? 'Welcome back. Your crew is waiting.' : 'New in town? Make a name for yourself.'}
        </Body>
        {mode === 'sign-up' && <Input placeholder="Your name" value={name} onChangeText={setName} />}
        <Input
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
        />
        <Input placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
        <ErrorText message={error} />
        {info && <Body style={{ color: colors.green }}>{info}</Body>}
        <Button label={mode === 'sign-in' ? 'Sign in' : 'Create account'} onPress={submit} loading={busy} />
        <Button
          variant="ghost"
          label={mode === 'sign-in' ? 'I need an account' : 'I already have an account'}
          onPress={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
