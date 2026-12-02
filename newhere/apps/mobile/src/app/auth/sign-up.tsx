import { zodResolver } from '@hookform/resolvers/zod';
import { signUpSchema, type SignUpInput } from '@newhere/validation';
import { router } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { BackendMissing } from '@/components/BackendMissing';
import { Banner, Button, EmptyState, Input, OptionCard, Screen, Text } from '@/components/ui';
import { useAuth } from '@/lib/AuthProvider';
import { authErrorKey } from '@/lib/supabase';

export default function SignUp() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: '', password: '', passwordConfirm: '', consent: false as unknown as true },
  });
  const message = (m?: string) => (m ? t(m) : undefined);

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError(null);
    try {
      const { needsConfirmation } = await auth.signUp(email, password);
      if (needsConfirmation) setSentTo(email);
      else router.replace('/home');
    } catch (e) {
      setError(t(authErrorKey(e)));
    }
  });

  if (sentTo) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState
          icon={MailCheck}
          title={t('auth.verifyEmailTitle')}
          body={t('auth.verifyEmailBody', { email: sentTo })}
          action={{ label: t('auth.signIn'), onPress: () => router.replace('/auth/sign-in') }}
        />
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']} testID="sign-up-screen">
      <Text variant="title" accessibilityRole="header">
        {t('auth.signUpTitle')}
      </Text>
      {!auth.available ? (
        <BackendMissing />
      ) : (
        <>
          <Text tone="secondary">{t('auth.signUpSubtitle')}</Text>
          <Controller
            control={control}
            name="email"
            render={({ field, fieldState }) => (
              <Input
                label={t('auth.email')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={message(fieldState.error?.message)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <Input
                label={t('auth.password')}
                hint={t('auth.passwordHint')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={message(fieldState.error?.message)}
                secureTextEntry
                autoComplete="new-password"
                textContentType="newPassword"
              />
            )}
          />
          <Controller
            control={control}
            name="passwordConfirm"
            render={({ field, fieldState }) => (
              <Input
                label={t('auth.passwordConfirm')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={message(fieldState.error?.message)}
                secureTextEntry
                autoComplete="new-password"
              />
            )}
          />
          <Controller
            control={control}
            name="consent"
            render={({ field, fieldState }) => (
              <>
                <OptionCard
                  multi
                  label={t('auth.consentTerms')}
                  selected={field.value === true}
                  onPress={() => field.onChange(field.value === true ? false : true)}
                />
                {fieldState.error ? (
                  <Text variant="caption" tone="error">
                    {t('errors.consentRequired')}
                  </Text>
                ) : null}
              </>
            )}
          />
          <Button label={t('auth.privacyNotice')} variant="ghost" compact fullWidth={false} onPress={() => router.push('/privacy')} />
          {error ? <Banner tone="error" text={error} /> : null}
          <Button label={t('auth.signUp')} onPress={() => void onSubmit()} loading={formState.isSubmitting} />
          <Button label={t('auth.haveAccount')} variant="ghost" onPress={() => router.replace('/auth/sign-in')} />
        </>
      )}
    </Screen>
  );
}
