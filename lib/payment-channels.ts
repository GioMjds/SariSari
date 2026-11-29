/** Banks and e-wallets offered on bank-transfer payments. Add new ones here only. */
export const PAYMENT_CHANNELS = [
  { id: 'gcash', label: 'GCash' },
  { id: 'maya', label: 'Maya' },
  { id: 'gotyme', label: 'GoTyme' },
  { id: 'seabank', label: 'SeaBank' },
  { id: 'bdo', label: 'BDO' },
  { id: 'bpi', label: 'BPI' },
  { id: 'metrobank', label: 'Metrobank' },
  { id: 'unionbank', label: 'UnionBank' },
  { id: 'landbank', label: 'Landbank' },
] as const;

/** Chip id that reveals the free-text field; never stored as a channel value. */
export const CHANNEL_OTHER = 'other';

export const MAX_PAYMENT_PROOFS = 5;

/** Shows a stored channel as its label, or the typed text when it is not in the list. */
export const channelLabel = (channel: string): string =>
  PAYMENT_CHANNELS.find((c) => c.id === channel)?.label ?? channel;
