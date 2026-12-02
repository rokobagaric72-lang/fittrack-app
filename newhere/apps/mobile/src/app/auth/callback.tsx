import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { supabase } from '@/lib/supabase';

/** Deep-link target for e-mail confirmation and password recovery (PKCE code exchange). */
export default function AuthCallback() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!supabase || !code) {
      setDone(true);
      return;
    }
    supabase.auth.exchangeCodeForSession(code).finally(() => setDone(true));
  }, [code]);
  if (done) return <Redirect href="/home" />;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator />
    </View>
  );
}
