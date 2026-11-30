import { TextInput, View } from 'react-native';
import { type Control, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  INPUT_TEXT_CLASS,
  PLACEHOLDER_COLOR,
  SectionCard,
  inputClass,
} from '@/components/inventory/products/form';
import { SUPPLIER_NOTES_MAX, type SupplierFormData } from './supplierFormRules';

interface SupplierNotesSectionProps {
  control: Control<SupplierFormData>;
}

/** Free-text delivery schedule and instructions. */
export function SupplierNotesSection({ control }: SupplierNotesSectionProps) {
  const { t } = useTranslation('inventory');
  return (
    <SectionCard title={t('supplierSectionNotes')} hint={t('supplierSectionNotesHint')}>
      <Controller
        control={control}
        name="notes"
        render={({ field: { ref, value, onChange, onBlur } }) => (
          <View className={`${inputClass()} items-start`}>
            <TextInput
              ref={ref}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder={t('supplierNotesPlaceholder')}
              placeholderTextColor={PLACEHOLDER_COLOR}
              accessibilityLabel={t('labelNotes')}
              multiline
              maxLength={SUPPLIER_NOTES_MAX}
              textAlignVertical="top"
              className={`${INPUT_TEXT_CLASS} min-h-[96px]`}
            />
          </View>
        )}
      />
    </SectionCard>
  );
}
