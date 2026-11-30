import { fireEvent, render } from '@testing-library/react-native';
import { ProviderGrid } from '@/components/services/ProviderGrid';

const OPTIONS = [
  { id: 'gcash', label: 'GCash', logoId: 'gcash' },
  { id: 'palawan', label: 'Palawan Pera Padala', logoId: 'palawan' },
  { id: 'other', label: 'Other' },
];

// A tile and its logo share a label; the tile is the outer match.
const tile = (screen: Awaited<ReturnType<typeof render>>, label: string) =>
  screen.getAllByLabelText(label)[0];

describe('ProviderGrid', () => {
  it('marks only the selected tile as checked, as a radio', async () => {
    const screen = await render(
      <ProviderGrid options={OPTIONS} selectedId="gcash" onSelect={jest.fn()} />,
    );
    const selected = tile(screen, 'GCash');
    expect(selected?.props['accessibilityRole']).toBe('radio');
    expect(selected?.props['accessibilityState']).toEqual({ checked: true });
    expect(tile(screen, 'Palawan Pera Padala')?.props['accessibilityState']).toEqual({
      checked: false,
    });
  });

  it('reports the tapped option', async () => {
    const onSelect = jest.fn();
    const screen = await render(
      <ProviderGrid options={OPTIONS} selectedId={null} onSelect={onSelect} />,
    );
    await fireEvent.press(tile(screen, 'Other')!);
    expect(onSelect).toHaveBeenCalledWith(OPTIONS[2]);
  });
});
