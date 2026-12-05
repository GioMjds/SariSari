import { Pressable, View } from 'react-native';
import { type Control, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { SectionCard } from '@/components/inventory/products/form';
import type { SupplierFormData } from './supplierFormRules';

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

interface SupplierVisitSectionProps {
  control: Control<SupplierFormData>;
}

/** Weekday chips for the days the supplier or agent comes by; Home uses them to time the buy list. */
export function SupplierVisitSection({ control }: SupplierVisitSectionProps) {
  const { t } = useTranslation('inventory');
  return (
    <SectionCard title={t('supplierSectionVisit')} hint={t('supplierSectionVisitHint')}>
      <Controller
        control={control}
        name="visitDays"
        render={({ field: { value, onChange } }) => (
          <View className="flex-row flex-wrap gap-2">
            {WEEKDAYS.map((day) => {
              const on = ((value >> day) & 1) === 1;
              const label = t(`visitDay${day}`);
              return (
                <Pressable
                  key={day}
                  onPress={() => onChange(value ^ (1 << day))}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={label}
                  className={`min-w-[48px] min-h-[44px] px-3 items-center justify-center rounded-xl border active:opacity-70 ${
                    on ? 'bg-persimmon-600 border-persimmon-600' : 'bg-paper-50 border-paper-300'
                  }`}
                >
                  <StyledText
                    variant="semibold"
                    className={on ? 'text-paper-50' : 'text-ink-900'}
                  >
                    {label}
                  </StyledText>
                </Pressable>
              );
            })}
          </View>
        )}
      />
    </SectionCard>
  );
}
