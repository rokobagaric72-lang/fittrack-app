import { zodResolver } from '@hookform/resolvers/zod';
import { signInSchema, type SignInInput } from '@newhere/validation';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { BackendMissing } from '@/components/BackendMissing';
import { Banner, Button, Input, Screen, Text } from '@/components/ui';
import { useAuth } from '@/lib/AuthProvider';
import { authErrorKey } from '@/lib/supabase';

export default function SignIn() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [error, setError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError(null);
    try {
      await auth.signIn(email, password);
      router.replace('/home');
    } catch (e) {
      setError(t(authErrorKey(e)));
    }
  });

  return (
    <Screen edges={['bottom']} testID="sign-in-screen">
      <Text variant="title" accessibilityRole="header">
        {t('auth.signInTitle')}
      </Text>
      {!auth.available ? (
        <BackendMissing />
      ) : (
        <>
          <Controller
            control={control}
            name="email"
            render={({ field, fieldState }) => (
              <Input
                label={t('auth.email')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error ? t(fieldState.error.message ?? 'errors.generic') : undefined}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                testID="sign-in-email"
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <Input
                label={t('auth.password')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error ? t(fieldState.error.message ?? 'errors.generic') : undefined}
                secureTextEntry
                autoComplete="current-password"
                textContentType="password"
                testID="sign-in-password"
              />
            )}
          />
          {error ? <Banner tone="error" text={error} /> : null}
          <Button label={t('auth.signIn')} onPress={() => void onSubmit()} loading={formState.isSubmitting} testID="sign-in-submit" />
          <Button label={t('auth.forgotPassword')} variant="ghost" onPress={() => router.push('/auth/forgot-password')} />
          <Button label={t('auth.noAccount')} variant="ghost" onPress={() => router.replace('/auth/sign-up')} />
          <Text variant="caption" tone="secondary" center>
            {t('auth.socialPlanned')}
          </Text>
        </>
      )}
    </Screen>
  );
}
