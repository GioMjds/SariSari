import { StyleSheet, View } from 'react-native';
import { StyledText } from '@/components/elements';

type Tone = 'persimmon' | 'cinnamon' | 'sage';

const TABULAR = StyleSheet.create({ nums: { fontVariant: ['tabular-nums'] } }).nums;

type Props = {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
  headerLabel?: string;
  headerCode?: string;
  perforations?: number;
};

const TONE_HEADER_BG = {
  persimmon: 'bg-persimmon-500',
  cinnamon: 'bg-cinnamon-500',
  sage: 'bg-sage-500',
} satisfies Record<Tone, string>;

const TONE_HEADER_TEXT = {
  persimmon: 'text-paper-50',
  cinnamon: 'text-paper-50',
  sage: 'text-paper-50',
} satisfies Record<Tone, string>;

const TONE_ACCENT = {
  persimmon: 'text-persimmon-600',
  cinnamon: 'text-cinnamon-700',
  sage: 'text-sage-600',
} satisfies Record<Tone, string>;

function Header({ tone, label }: { tone: Tone; label: string }) {
  return (
    <View
      className={`${TONE_HEADER_BG[tone]} px-5 pt-5 pb-4 flex-row items-center justify-between`}
    >
      <View className="flex-row items-center">
        <View className="w-2 h-2 rounded-full bg-paper-50 mr-3" />
        <StyledText
          variant="extrabold"
          className={`label-caps ${TONE_HEADER_TEXT[tone]}`}
        >
          {label}
        </StyledText>
      </View>
    </View>
  );
}

export function ReceiptHero({
  children,
  tone = 'persimmon',
  className = '',
  headerLabel,
  perforations = 22,
}: Props) {
  return (
    <View
      className={`mx-4 rounded-3xl overflow-hidden bg-paper-50 shadow-paper-lift border border-ink-100 ${className}`}
    >
      {/* Top header strip */}
      <Header tone={tone} label={headerLabel || 'OFFICIAL RESIBO'} />
      <View className="relative h-0">
        <View
          className="absolute left-0 right-0 h-3 flex-row justify-between"
          style={{ top: -6 }}
        >
          {Array.from({ length: perforations }).map((_, i) => (
            <View
              key={`top-${i}`}
              className="w-3 h-3 rounded-full bg-paper-200"
            />
          ))}
        </View>
      </View>

      {/* Body — paper-textured, holds the screen's content */}
      <View className="paper-texture">{children}</View>

      {/* Bottom perforation — circles bite up into the body */}
      <View className="relative h-0">
        <View
          className="absolute left-0 right-0 h-3 flex-row justify-between"
          style={{ bottom: -6 }}
        >
          {Array.from({ length: perforations }).map((_, i) => (
            <View
              key={`bot-${i}`}
              className="w-3 h-3 rounded-full bg-paper-200"
            />
          ))}
        </View>
      </View>

      {/* Empty tail strip to give the bottom perforation room */}
      <View className="h-3" />
    </View>
  );
}

export function ReceiptHeroMeta({
  rows,
  caps = true,
}: {
  rows: { label: string; value: string }[];
  /** Sentence-case labels for screens that already carry enough uppercase. */
  caps?: boolean;
}) {
  return (
    <View className="px-5 pt-5 pb-3">
      {rows.map((row, idx) => (
        // One screen-reader stop per row so a value is never heard apart from its label.
        <View
          key={row.label}
          accessible
          accessibilityLabel={`${row.label}, ${row.value}`}
          className={`flex-row items-baseline justify-between py-1.5 ${
            idx < rows.length - 1 ? 'border-b border-dashed border-ink-200' : ''
          }`}
        >
          <StyledText
            variant={caps ? 'extrabold' : 'medium'}
            className={caps ? 'label-caps text-ink-400' : 'text-sm text-ink-500'}
          >
            {row.label}
          </StyledText>
          <StyledText variant="medium" className="text-mono text-ink-700">
            {row.value}
          </StyledText>
        </View>
      ))}
    </View>
  );
}

export function ReceiptHeroTotal({
  label = 'AMOUNT DUE',
  amount,
  currency = '₱',
  struck = false,
}: {
  label?: string;
  amount: number;
  currency?: string;
  struck?: boolean;
}) {
  const formatted = amount.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${currency}${formatted}${struck ? ', cancelled' : ''}`}
      className="px-5 py-5 bg-paper-100 border-y border-dashed border-ink-200"
    >
      <StyledText variant="extrabold" className="label-caps text-ink-400 mb-2">
        {label}
      </StyledText>
      <View className="flex-row items-baseline">
        <StyledText
          variant="medium"
          className="text-mono text-ink-500 mr-2 text-base"
        >
          {currency}
        </StyledText>
        <StyledText
          variant="black"
          className={`text-hero ${struck ? 'text-ink-400 line-through' : 'text-ink-900'}`}
          style={TABULAR}
        >
          {formatted}
        </StyledText>
      </View>
    </View>
  );
}

export function ReceiptHeroDivider({
  label,
  tone = 'persimmon',
}: {
  label?: string;
  tone?: Tone;
}) {
  return (
    <View className="px-5 py-3 flex-row items-center">
      <View className="flex-1 h-px bg-ink-200" />
      {label && (
        <StyledText
          variant="extrabold"
          className={`label-caps ${TONE_ACCENT[tone]} mx-3 opacity-80`}
        >
          {label}
        </StyledText>
      )}
      <View className="flex-1 h-px bg-ink-200" />
    </View>
  );
}
