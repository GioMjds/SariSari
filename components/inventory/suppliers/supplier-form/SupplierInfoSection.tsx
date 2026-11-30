import { TextInput, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { ICON_COLOR } from '@/lib/theme';
import { type Control, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  Field,
  INPUT_TEXT_CLASS,
  PLACEHOLDER_COLOR,
  SectionCard,
  inputClass,
} from '@/components/inventory/products/form';
import { SUPPLIER_NAME_MAX, type SupplierFormData } from './supplierFormRules';

interface SupplierInfoSectionProps {
  control: Control<SupplierFormData>;
  validateName: (v: string) => string | true;
  validatePhone: (v: string) => string | true;
  validateEmail: (v: string) => string | true;
  /** Soft warning shown under the phone field; never blocks saving. */
  phoneWarning?: string | undefined;
}

/** Supplier name (required, unique), phone number and email. */
export function SupplierInfoSection({
  control,
  validateName,
  validatePhone,
  validateEmail,
  phoneWarning,
}: SupplierInfoSectionProps) {
  const { t } = useTranslation('inventory');
  return (
    <SectionCard title={t('supplierSectionInfo')} hint={t('supplierSectionInfoHint')}>
      <Controller
        control={control}
        name="name"
        rules={{ validate: validateName }}
        render={({ field: { ref, value, onChange, onBlur }, fieldState: { error } }) => (
          <Field label={t('labelName')} required error={error?.message}>
            <View className={inputClass(!!error)}>
              <TextInput
                ref={ref}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder={t('supplierNamePlaceholder')}
                placeholderTextColor={PLACEHOLDER_COLOR}
                accessibilityLabel={t('labelName')}
                autoCapitalize="words"
                maxLength={SUPPLIER_NAME_MAX}
                returnKeyType="next"
                className={INPUT_TEXT_CLASS}
              />
            </View>
          </Field>
        )}
      />
      <Controller
        control={control}
        name="contact"
        rules={{ validate: validatePhone }}
        render={({ field: { ref, value, onChange, onBlur }, fieldState: { error } }) => (
          <Field label={t('supplierPhoneLabel')} error={error?.message} hint={phoneWarning}>
            <View className={inputClass(!!error)}>
              <FontAwesome name="phone" size={15} color={ICON_COLOR.inkMuted} />
              <TextInput
                ref={ref}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder={t('supplierPhonePlaceholder')}
                placeholderTextColor={PLACEHOLDER_COLOR}
                accessibilityLabel={t('supplierPhoneLabel')}
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel"
                returnKeyType="next"
                className={`${INPUT_TEXT_CLASS} ml-2.5`}
              />
            </View>
          </Field>
        )}
      />
      <Controller
        control={control}
        name="email"
        rules={{ validate: validateEmail }}
        render={({ field: { ref, value, onChange, onBlur }, fieldState: { error } }) => (
          <Field label={t('supplierEmailLabel')} error={error?.message}>
            <View className={inputClass(!!error)}>
              <FontAwesome name="envelope" size={14} color={ICON_COLOR.inkMuted} />
              <TextInput
                ref={ref}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder={t('supplierEmailPlaceholder')}
                placeholderTextColor={PLACEHOLDER_COLOR}
                accessibilityLabel={t('supplierEmailLabel')}
                keyboardType="email-address"
                textContentType="emailAddress"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect={false}
                className={`${INPUT_TEXT_CLASS} ml-2.5`}
              />
            </View>
          </Field>
        )}
      />
    </SectionCard>
  );
}
