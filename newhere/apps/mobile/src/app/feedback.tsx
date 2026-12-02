import { feedbackSchema } from '@newhere/validation';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banner, Button, Input, Screen, useToast } from '@/components/ui';
import { useAuth } from '@/lib/AuthProvider';
import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase';

export default function Feedback() {
  const { t } = useTranslation();
  const toast = useToast();
  const { session } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = async () => {
    const parsed = feedbackSchema.safeParse({ message });
    if (!parsed.success) return setError(t(parsed.error.issues[0]?.message ?? 'errors.generic'));
    if (!supabase || !session) return setError(t('feedback.accountRequired'));
    setSending(true);
    const { error: e } = await supabase
      .from('user_feedback')
      .insert({ message: parsed.data.message, context: 'mobile', app_version: env.appVersion, user_id: session.user.id });
    setSending(false);
    if (e) return setError(t('errors.generic'));
    toast(t('feedback.thanks'));
    router.back();
  };

  return (
    <Screen edges={['bottom']} footer={<Button label={t('feedback.send')} onPress={send} loading={sending} />}>
      <Input
        label={t('feedback.title')}
        placeholder={t('feedback.placeholder')}
        value={message}
        onChangeText={setMessage}
        multiline
        maxLength={2000}
        style={{ minHeight: 160, textAlignVertical: 'top', paddingTop: 12 }}
      />
      {!session ? <Banner text={t('feedback.accountRequired')} /> : null}
      {error ? <Banner tone="error" text={error} /> : null}
    </Screen>
  );
}
