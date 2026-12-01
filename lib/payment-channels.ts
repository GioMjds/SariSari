import type { ImageSourcePropType } from 'react-native';

/** Banks and e-wallets offered on bank-transfer payments. Add new ones here only. */
export const PAYMENT_CHANNELS: {
  id: string;
  label: string;
  logo?: ImageSourcePropType;
}[] = [
  { id: 'gcash', label: 'GCash', logo: require('@/assets/images/bank-transfer/bank-1.png') },
  { id: 'maya', label: 'Maya', logo: require('@/assets/images/bank-transfer/bank-2.webp') },
  { id: 'gotyme', label: 'GoTyme', logo: require('@/assets/images/bank-transfer/bank-3.jpeg') },
  { id: 'maribank', label: 'MariBank', logo: require('@/assets/images/bank-transfer/bank-4.jpg') },
  { id: 'bdo', label: 'BDO', logo: require('@/assets/images/bank-transfer/bank-5.png') },
  { id: 'bpi', label: 'BPI', logo: require('@/assets/images/bank-transfer/bank-6.webp') },
  { id: 'metrobank', label: 'Metrobank', logo: require('@/assets/images/bank-transfer/bank-7.png') },
  { id: 'unionbank', label: 'UnionBank', logo: require('@/assets/images/bank-transfer/bank-8.webp') },
  { id: 'landbank', label: 'Landbank', logo: require('@/assets/images/bank-transfer/bank-9.webp') },
  { id: 'shopeepay', label: 'ShopeePay', logo: require('@/assets/images/bank-transfer/bank-10.png') },
  { id: 'securitybank', label: 'Security Bank', logo: require('@/assets/images/bank-transfer/bank-11.png') },
  { id: 'pnb', label: 'PNB', logo: require('@/assets/images/bank-transfer/bank-12.png') },
  { id: 'rcbc', label: 'RCBC', logo: require('@/assets/images/bank-transfer/bank-13.png') },
  { id: 'chinabank', label: 'China Bank', logo: require('@/assets/images/bank-transfer/bank-14.png') },
  { id: 'palawan', label: 'Palawan Pera Padala', logo: require('@/assets/images/bank-transfer/bank-15.jpeg') },
];

/** Chip id that reveals the free-text field; never stored as a channel value. */
export const CHANNEL_OTHER = 'other';

export const MAX_PAYMENT_PROOFS = 5;

/** Shows a stored channel as its label, or the typed text when it is not in the list. */
export const channelLabel = (channel: string): string =>
  PAYMENT_CHANNELS.find((c) => c.id === channel)?.label ?? channel;
