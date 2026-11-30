import { act, renderHook } from '@testing-library/react-native';
import { useRecordEServiceForm } from '@/components/services/useRecordEServiceForm';

const mockMutate = jest.fn(async () => 1);
const mockBack = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack }),
}));
jest.mock('@/components/services/useDiscardGuard', () => ({
  useDiscardGuard: () => jest.fn(),
}));
jest.mock('@/hooks/useDigitalServices', () => ({
  useWallets: () => ({
    data: [{ id: 7, name: 'GCash', provider: 'gcash', walletType: 'gcash' }],
    isLoading: false,
  }),
  useRecordDigitalTransaction: () => ({
    mutateAsync: mockMutate,
    isPending: false,
  }),
}));

describe('useRecordEServiceForm', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reports each missing field in order and names the field', async () => {
    const { result } = await renderHook(() => useRecordEServiceForm('cash_in'));

    await act(async () => result.current.submit());
    expect(result.current.errorField).toBe('amount');
    expect(result.current.error).toBe('modalNeedAmount');

    await act(async () => result.current.changeAmount('500'));
    await act(async () => result.current.submit());
    expect(result.current.errorField).toBe('phone');

    await act(async () => result.current.changePhone('09171234567'));
    expect(result.current.errorField).toBeNull();
    await act(async () => result.current.submit());
    expect(result.current.errorField).toBe('proof');
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('bumps the tick when the same field fails twice', async () => {
    const { result } = await renderHook(() => useRecordEServiceForm('cash_in'));
    await act(async () => result.current.submit());
    const first = result.current.errorTick;
    await act(async () => result.current.submit());
    expect(result.current.errorTick).toBe(first + 1);
  });

  it('saves with the picked wallet and the e-load network', async () => {
    const { result } = await renderHook(() => useRecordEServiceForm('eload'));
    await act(async () => result.current.changeAmount('100'));
    await act(async () => result.current.changePhone('09171234567'));
    await act(async () => result.current.setNetwork('smart'));
    await act(async () => result.current.submit());

    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        walletId: 7,
        transactionType: 'eload',
        network: 'smart',
        customerPhone: '09171234567',
      }),
    );
    expect(mockBack).toHaveBeenCalled();
  });

  it('falls back to cash-in for an unknown route type', async () => {
    const { result } = await renderHook(() =>
      useRecordEServiceForm('nonsense' as never),
    );
    expect(result.current.type).toBe('cash_in');
  });
});
