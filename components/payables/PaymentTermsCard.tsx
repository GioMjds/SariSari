import { Controller } from 'react-hook-form';
import { TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import {
  INPUT_TEXT_CLASS,
  PLACEHOLDER_COLOR,
  SectionCard,
  inputClass,
} from '@/components/inventory/products/form';
import { MAX_TERMS_DAYS, isValidTerms } from './paymentTerms';

/** Optional supplier payment terms in days, shared by the add and edit supplier forms. */
// control stays untyped like the forms' SubcomponentProps, since each form has its own field set.
export function PaymentTermsCard({ control }: { control: any }) {
  const { t } = useTranslation('receiving');
  return (
    <SectionCard title={t('paymentTermsLabel')} hint={t('paymentTermsHint')}>
      <Controller
        control={control}
        name="terms"
        rules={{
          validate: (v: string) =>
            isValidTerms(v) || t('paymentTermsTooLong', { max: MAX_TERMS_DAYS }),
        }}
        render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <View>
            <View className="flex-row items-center gap-x-3">
              <View className={`${inputClass(!!error)} w-24`}>
                <TextInput
                  value={value}
                  onChangeText={(v) => onChange(v.replace(/\D/g, ''))}
                  onBlur={onBlur}
                  keyboardType="number-pad"
                  maxLength={3}
                  placeholder="-"
                  placeholderTextColor={PLACEHOLDER_COLOR}
                  accessibilityLabel={t('paymentTermsLabel')}
                  className={`${INPUT_TEXT_CLASS} text-center`}
                />
              </View>
              <StyledText variant="semibold" className="text-ink-700 text-sm">
                {t('days')}
              </StyledText>
            </View>
            {error ? (
              <StyledText
                variant="medium"
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                className="text-semantic-danger text-xs mt-1.5"
              >
                {error.message}
              </StyledText>
            ) : null}
          </View>
        )}
      />
    </SectionCard>
  );
}
