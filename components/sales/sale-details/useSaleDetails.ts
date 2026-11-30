import { useDeleteSale, useGetSale, useSaleCorrections } from '@/hooks';
import { useAppSetting } from '@/hooks/useAppSetting';
import { useOwnerPinGuard } from '@/hooks/useOwnerPinGuard';
import { useProfile } from '@/hooks/useProfile';
import { buildSaleReceiptText, shareSaleReceiptPdf } from '@/lib/saleReceipt';
import { useToastStore } from '@/stores/ToastStore';
import type { SaleWithItems } from '@/types/sales.types';
import {
  Alert,
  formatReceiptRef,
  getSaleKind,
  parseStoredTimestamp,
  type SaleKind,
} from '@/utils';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Href, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActionSheetIOS, Platform, Share } from 'react-native';

const DEFAULT_VOID_WINDOW_HOURS = 24;
const MS_PER_HOUR = 36e5;

export type SaleTone = 'cinnamon' | 'persimmon' | 'sage';
type CorrectionMode = 'void' | 'refund';

const tap = () => Haptics.selectionAsync().catch(() => {});

// Route params can arrive as string, string[] or undefined; only a positive integer is a valid sale id.
export function parseSaleId(raw: string | string[] | undefined): number | null {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

const TONE = {
  cancelled: 'cinnamon',
  credit: 'persimmon',
  cash: 'sage',
} satisfies Record<SaleKind, SaleTone>;

// Owns data, derived values and actions for the sale details screen so the route only renders.
export function useSaleDetails(rawId: string | string[] | undefined) {
  const router = useRouter();
  const parsedId = parseSaleId(rawId);
  // Id 0 matches no row, so an invalid param resolves to "not found" without a branch around the hooks.
  const saleId = parsedId ?? 0;

  const { data: sale, isLoading, isError, refetch } = useGetSale(saleId);
  const { data: corrections } = useSaleCorrections(parsedId);
  const { value: windowSetting } = useAppSetting('void_window_hours');
  const { profile } = useProfile();
  const { runWithPinGuard } = useOwnerPinGuard();
  const addToast = useToastStore((s) => s.addToast);
  const deleteSaleMutation = useDeleteSale();

  const [fixOpen, setFixOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  // Set when Delete is confirmed; the PIN prompt opens only after the More sheet has left, so iOS never stacks two modals.
  const deleteQueued = useRef(false);

  const refLabel = formatReceiptRef(saleId);
  const storeName = profile?.storeName?.trim() || 'Sari-sari store';
  const latestCorrection = corrections?.at(-1);
  const windowHours = Number(windowSetting) || DEFAULT_VOID_WINDOW_HOURS;

  // An unreadable timestamp closes the window, so a void or refund is never allowed on a sale of unknown age.
  const saleTime = parseStoredTimestamp(sale?.timestamp)?.getTime();
  const windowOpen =
    saleTime !== undefined &&
    (Date.now() - saleTime) / MS_PER_HOUR <= windowHours;

  // First recorded old price per line, so a line fixed twice still shows the original.
  const oldPrices = useMemo(() => {
    const map = new Map<number, number>();
    for (const c of corrections ?? []) {
      if (c.kind !== 'price_correction') continue;
      for (const line of c.lines)
        if (!map.has(line.saleItemId)) map.set(line.saleItemId, line.oldPrice);
    }
    return map;
  }, [corrections]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/sales/receipts' as Href);
  };

  const handleBack = () => {
    tap();
    goBack();
  };

  const openFix = () => {
    tap();
    setFixOpen(true);
  };

  const openMore = () => {
    tap();
    setMoreOpen(true);
  };

  const openCorrection = (href: Href) => {
    tap();
    console.log('[FIXDBG] openCorrection push', JSON.stringify(href));
    setFixOpen(false);
    router.push(href);
  };

  const startCorrection = (mode: CorrectionMode) =>
    openCorrection({
      pathname: '/sale-correction/[id]',
      params: { id: String(saleId), mode },
    });

  const startPriceCorrection = () =>
    openCorrection({
      pathname: '/price-correction/[id]',
      params: { id: String(saleId) },
    });

  const handleCopyRef = async () => {
    try {
      await Clipboard.setStringAsync(refLabel);
    } catch {
      Alert.alert('Could not copy', 'Try again.');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
    setMoreOpen(false);
    addToast({
      message: `Copied ${refLabel}`,
      variant: 'success',
      duration: 2500,
    });
  };

  const handleDeleteSale = async () => {
    await runWithPinGuard({
      actionId: 'sale_delete',
      title: 'Delete sale',
      actionDescription: `Delete resibo ${refLabel} and return its stock to inventory.`,
      onApproved: async () => {
        try {
          await deleteSaleMutation.mutateAsync(saleId);
          addToast({
            message: `Deleted resibo ${refLabel}`,
            variant: 'success',
            duration: 3000,
          });
          goBack();
        } catch {
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Error,
          ).catch(() => {});
          Alert.alert('Error', 'Failed to delete sale. Try again.');
        }
      },
    });
  };

  const queueDelete = () => {
    deleteQueued.current = true;
    setMoreOpen(false);
  };

  const handleMoreClosed = () => {
    if (!deleteQueued.current) return;
    deleteQueued.current = false;
    void handleDeleteSale();
  };

  const shareText = async (target: SaleWithItems) => {
    const text = buildSaleReceiptText(target, storeName);
    try {
      await Share.share({ message: text, title: `Resibo ${refLabel}` });
    } catch {
      await Clipboard.setStringAsync(text);
      addToast({
        message: 'Resibo copied. Paste it in your chat app.',
        variant: 'default',
        duration: 3500,
      });
    }
  };

  const sharePdf = async (target: SaleWithItems) => {
    setSharing(true);
    try {
      if (!(await shareSaleReceiptPdf(target, storeName)))
        throw new Error('share failed');
    } catch {
      Alert.alert('Could not share PDF', 'Try sharing as text instead.');
    } finally {
      setSharing(false);
    }
  };

  // iOS expects an action sheet for a choice of actions; Android keeps its native dialog.
  const handleShare = () => {
    if (!sale) return;
    tap();
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: 'Share resibo',
          options: ['As text (SMS or chat)', 'As PDF', 'Cancel'],
          cancelButtonIndex: 2,
        },
        (index) => {
          if (index === 0) void shareText(sale);
          if (index === 1) void sharePdf(sale);
        },
      );
      return;
    }
    Alert.alert('Share resibo', 'How do you want to send this resibo?', [
      { text: 'As text (SMS or chat)', onPress: () => shareText(sale) },
      { text: 'As PDF', onPress: () => sharePdf(sale) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const customerId = sale?.customer_credit_id;
  const openCustomer = customerId
    ? () => {
        tap();
        router.push({
          pathname: '/credit-details/[id]',
          params: { id: String(customerId) },
        });
      }
    : undefined;

  return {
    sale,
    isLoading,
    isError,
    refetch,
    refLabel,
    hasValidId: parsedId !== null,
    tone: sale ? TONE[getSaleKind(sale)] : 'sage',
    oldPrices,
    latestCorrection,
    windowOpen,
    windowHours,
    canFix: !!sale && !sale.cancelled_at,
    canDelete: !!sale && !sale.cancelled_at && (corrections?.length ?? 0) === 0,
    deleting: deleteSaleMutation.isPending,
    sharing,
    fixOpen,
    moreOpen,
    closeFix: () => setFixOpen(false),
    closeMore: () => setMoreOpen(false),
    openFix,
    openMore,
    startCorrection,
    startPriceCorrection,
    openCustomer,
    handleBack,
    handleShare,
    handleCopyRef,
    queueDelete,
    handleMoreClosed,
  };
}
