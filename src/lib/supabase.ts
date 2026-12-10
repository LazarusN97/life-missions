import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from '@/types/database';

// Accept common copy-paste variants: trailing slash, /rest/v1 suffix, quotes, spaces.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim()
  .replace(/^["']|["']$/g, '')
  .replace(/\/(rest|auth)\/v1\/?.*$/, '')
  .replace(/\/+$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY?.trim().replace(/^["']|["']$/g, '');

if (!url || !key) {
  throw new Error(
    'Missing Supabase settings. Copy .env.example to .env and fill in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY.',
  );
}

export const supabase = createClient<Database>(url, key, {
  auth: {
    storage: Platform.OS === 'web' && typeof window === 'undefined' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Only refresh the session while the app is in the foreground.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
