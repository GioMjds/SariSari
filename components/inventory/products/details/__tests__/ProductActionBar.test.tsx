// While a stocktake is open, Adjust and Damaged are blocked but Restock still records deliveries.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ProductActionBar } from '../ProductActionBar';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const setup = async (paused: boolean) => {
  const onRestock = jest.fn();
  const onAdjust = jest.fn();
  const onDamaged = jest.fn();
  await render(
    <ProductActionBar
      onRestock={onRestock}
      onAdjust={onAdjust}
      onDamaged={onDamaged}
      paused={paused}
    />,
  );
  return { onRestock, onAdjust, onDamaged };
};

it('paused: Restock works, Adjust and Damaged do not, banner shows', async () => {
  const { onRestock } = await setup(true);
  await fireEvent.press(screen.getByText('logTitle_restock'));
  expect(onRestock).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('adjustStock')).toBeDisabled();
  expect(screen.getByLabelText('movementFilterDamaged')).toBeDisabled();
  expect(screen.getByText('correctionsPausedBanner')).toBeTruthy();
});

it('not paused: all three work, no banner', async () => {
  const { onRestock, onAdjust, onDamaged } = await setup(false);
  await fireEvent.press(screen.getByText('logTitle_restock'));
  await fireEvent.press(screen.getByText('adjustStock'));
  await fireEvent.press(screen.getByText('movementFilterDamaged'));
  expect(onRestock).toHaveBeenCalledTimes(1);
  expect(onAdjust).toHaveBeenCalledTimes(1);
  expect(onDamaged).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('correctionsPausedBanner')).toBeNull();
});
