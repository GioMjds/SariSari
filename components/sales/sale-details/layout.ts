import { StyleSheet } from 'react-native';

// Receipt and footer stop growing here so tablets get a readable ticket, not a stretched phone one.
export const TICKET_MAX_WIDTH = 480;

// Shared card look for the notices that sit under the hero amount.
export const NOTICE_CARD_CLASS =
  'mx-5 mb-3 rounded-xl bg-paper-100 border border-ink-200 px-4 py-3 flex-row items-start';

// Equal-width digits so amounts line up down the receipt.
export const TABULAR = StyleSheet.create({ nums: { fontVariant: ['tabular-nums'] } }).nums;
