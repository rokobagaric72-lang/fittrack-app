import { emailSchema } from '@newhere/validation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackendMissing } from '@/components/BackendMissing';
import { Banner, Button, Input, Screen, Text } from '@/components/ui';
import { useAuth } from '@/lib/AuthProvider';
import { authErrorKey } from '@/lib/supabase';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setError(t('errors.invalidEmail'));
    setError(null);
    setState('sending');
    try {
      await auth.requestPasswordReset(parsed.data);
    } catch (e) {
      // Do not reveal whether an account exists; only surface rate limits / network problems.
      const key = authErrorKey(e);
      if (key === 'errors.rateLimited' || key === 'errors.network') {
        setError(t(key));
        setState('idle');
        return;
      }
    }
    setState('sent');
  };

  return (
    <Screen edges={['bottom']}>
      <Text variant="title" accessibilityRole="header">
        {t('auth.resetTitle')}
      </Text>
      {!auth.available ? (
        <BackendMissing />
      ) : state === 'sent' ? (
        <Banner text={t('auth.resetSent')} />
      ) : (
        <>
          <Text tone="secondary">{t('auth.resetSubtitle')}</Text>
          <Input
            label={t('auth.email')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          {error ? <Banner tone="error" text={error} /> : null}
          <Button label={t('auth.sendResetLink')} onPress={submit} loading={state === 'sending'} />
        </>
      )}
    </Screen>
  );
}
