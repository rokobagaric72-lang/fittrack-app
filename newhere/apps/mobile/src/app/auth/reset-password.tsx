import { zodResolver } from '@hookform/resolvers/zod';
import { newPasswordSchema, type z } from '@newhere/validation';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Banner, Button, Input, Screen, Text, useToast } from '@/components/ui';
import { useAuth } from '@/lib/AuthProvider';
import { authErrorKey } from '@/lib/supabase';

type FormValues = z.infer<typeof newPasswordSchema>;

/** Reached via the password-recovery link (PASSWORD_RECOVERY auth event). */
export default function ResetPassword() {
  const { t } = useTranslation();
  const toast = useToast();
  const auth = useAuth();
  const [error, setError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', passwordConfirm: '' },
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    setError(null);
    try {
      await auth.updatePassword(password);
      toast(t('auth.passwordUpdated'));
      router.replace('/home');
    } catch (e) {
      setError(t(authErrorKey(e)));
    }
  });

  return (
    <Screen edges={['bottom']}>
      <Text variant="title" accessibilityRole="header">
        {t('auth.newPasswordTitle')}
      </Text>
      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <Input
            label={t('auth.password')}
            hint={t('auth.passwordHint')}
            value={field.value}
            onChangeText={field.onChange}
            error={fieldState.error ? t(fieldState.error.message ?? 'errors.generic') : undefined}
            secureTextEntry
            autoComplete="new-password"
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
            error={fieldState.error ? t(fieldState.error.message ?? 'errors.generic') : undefined}
            secureTextEntry
            autoComplete="new-password"
          />
        )}
      />
      {error ? <Banner tone="error" text={error} /> : null}
      <Button label={t('auth.updatePassword')} onPress={() => void onSubmit()} loading={formState.isSubmitting} disabled={!auth.session} />
    </Screen>
  );
}
