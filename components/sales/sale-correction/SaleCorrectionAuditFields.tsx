import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import { FontAwesome } from '@expo/vector-icons';
import { memo, useRef } from 'react';
import { Controller, useWatch, type Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';
import type { SaleCorrectionFormData } from './useSaleCorrection';

interface SaleCorrectionAuditFieldsProps {
  control: Control<SaleCorrectionFormData>;
}

const FIELD_BASE = 'bg-paper-100 rounded-xl border px-3';
const fieldClass = (hasError: boolean) =>
  `${FIELD_BASE} ${hasError ? 'border-semantic-danger bg-semantic-danger-50' : 'border-ink-200 focus-within:border-persimmon-500'}`;

// Witness and note. Each field is a Controller, so typing re-renders only that field.
export const SaleCorrectionAuditFields = memo(function SaleCorrectionAuditFields({
  control,
}: SaleCorrectionAuditFieldsProps) {
  const { t } = useTranslation('corrections');
  const reason = useWatch({ control, name: 'reason' });
  const noteRequired = reason === 'other';
  const noteRef = useRef<TextInput>(null);

  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 shadow-paper p-4 gap-4">
      <View>
        <StyledText variant="extrabold" className="text-cinnamon-500 label-caps">
          {t('sc_audit_title')}
        </StyledText>
        <StyledText variant="regular" className="text-ink-500 text-xs mt-0.5">
          {t('sc_audit_hint')}
        </StyledText>
      </View>

      <Controller
        control={control}
        name="witness"
        rules={{
          validate: (v) => v.trim().length > 0 || t('witness_required'),
        }}
        render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
          <View>
            <StyledText variant="semibold" className="text-ink-800 text-sm mb-1.5">
              {t('witness_label')} *
            </StyledText>
            <View className={`${fieldClass(!!error)} flex-row items-center`}>
              <FontAwesome name="user" size={14} color={ICON_COLOR.inkMuted} />
              <TextInput
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder={t('sc_witness_placeholder')}
                placeholderTextColor={ICON_COLOR.inkFaint}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                onSubmitEditing={() => noteRef.current?.focus()}
                accessibilityLabel={t('witness_label')}
                className="flex-1 min-h-12 px-2.5 text-ink-900 text-base"
              />
            </View>
            {error && (
              <StyledText
                variant="medium"
                className="text-semantic-danger text-xs mt-1.5 px-1"
                accessibilityRole="alert"
              >
                {error.message}
              </StyledText>
            )}
          </View>
        )}
      />

      <Controller
        control={control}
        name="note"
        rules={{
          validate: (v, form) =>
            form.reason !== 'other' ||
            v.trim().length > 0 ||
            t('sc_note_required'),
        }}
        render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => {
          // A stale error is hidden once another reason is picked.
          const shown = noteRequired ? error : undefined;
          return (
            <View>
              <StyledText variant="semibold" className="text-ink-800 text-sm mb-1.5">
                {noteRequired ? `${t('sc_note_label')} *` : t('sc_note_label_optional')}
              </StyledText>
              <View className={`${fieldClass(!!shown)} py-2`}>
                <TextInput
                  ref={noteRef}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder={t('sc_note_placeholder')}
                  placeholderTextColor={ICON_COLOR.inkFaint}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  accessibilityLabel={t('sc_note_label')}
                  className="text-ink-900 text-base min-h-[72px]"
                />
              </View>
              {shown && (
                <StyledText
                  variant="medium"
                  className="text-semantic-danger text-xs mt-1.5 px-1"
                  accessibilityRole="alert"
                >
                  {shown.message}
                </StyledText>
              )}
            </View>
          );
        }}
      />
    </View>
  );
});
