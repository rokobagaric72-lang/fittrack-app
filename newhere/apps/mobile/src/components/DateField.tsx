import { isValidIsoDate } from '@newhere/domain';
import { X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { Input } from './ui';

interface DateFieldProps {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  testID?: string;
}

/**
 * Calendar-date input (YYYY-MM-DD). A plain, accessible text field that works on iOS, Android
 * and web without native date-picker dependencies. Dashes are inserted automatically.
 */
export function DateField({ label, value, onChange, testID }: DateFieldProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [text, setText] = useState(value ?? '');
  useEffect(() => setText(value ?? ''), [value]);

  const format = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    return [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)].filter(Boolean).join('-');
  };
  const invalid = text.length > 0 && !isValidIsoDate(text);

  return (
    <View>
      <Input
        label={label}
        value={text}
        testID={testID}
        placeholder={t('onboarding.dates.placeholder')}
        keyboardType="number-pad"
        maxLength={10}
        error={text.length === 10 && invalid ? t('errors.invalidDate') : undefined}
        onChangeText={(raw) => {
          const next = format(raw);
          setText(next);
          if (next === '') onChange(undefined);
          else if (isValidIsoDate(next)) onChange(next);
        }}
      />
      {text ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('onboarding.dates.clear')}: ${label}`}
          hitSlop={12}
          onPress={() => {
            setText('');
            onChange(undefined);
          }}
          style={{ position: 'absolute', right: 12, top: 38 }}
        >
          <X size={20} color={colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}
