import { formatPesos } from '@/lib/money';
import type {
  DigitalTransaction,
  DigitalTransactionType,
} from '@/types/digitalServices.types';
import { format, parseISO } from 'date-fns';
import { File, Paths } from 'expo-file-system';

export const TYPE_LABEL_KEY: Record<DigitalTransactionType, string> = {
  cash_in: 'typeCashIn',
  cash_out: 'typeCashOut',
  eload: 'typeEload',
  replenish: 'typeReplenish',
  adjustment: 'typeAdjustment',
};

export const formatTime = (timestamp: string): string => {
  try {
    return format(parseISO(timestamp.replace(' ', 'T')), 'MMM d, h:mm a');
  } catch {
    return timestamp;
  }
};

export const signedPesos = (value: number): string =>
  `${value >= 0 ? '+' : '-'}${formatPesos(Math.abs(value))}`;

/** Types the owner is expected to keep a screenshot for. */
export const expectsProof = (type: DigitalTransactionType): boolean =>
  type === 'cash_in' || type === 'cash_out' || type === 'eload';

export const proofUri = (item: DigitalTransaction): string | null =>
  item.proofPath ? new File(Paths.document, item.proofPath).uri : null;
