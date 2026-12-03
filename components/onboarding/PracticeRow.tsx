import { View } from 'react-native';
import { ProductRow } from '@/components/sales/pos';
import {
  cartQty,
  type Sandbox,
  type SandboxProduct,
} from '@/lib/onboardingSandbox';
import { toCartLine, toProduct } from './practiceAdapters';

interface PracticeRowProps {
  product: SandboxProduct;
  sandbox: Sandbox;
  tapTile: (productId: number, delta: 1 | -1) => void;
}

const noop = () => {};

/** The production POS row for a sandbox product; taps go to the practice flow. */
export function PracticeRow({ product, sandbox, tapTile }: PracticeRowProps) {
  const inCart = cartQty(sandbox.cart, product.id);
  return (
    <View className="-mx-4">
      <ProductRow
        variant="list"
        product={toProduct(product)}
        {...(inCart > 0 ? { cartLine: toCartLine(product, inCart) } : {})}
        onAdd={() => tapTile(product.id, 1)}
        onUpdateQuantity={(_id, delta) =>
          tapTile(product.id, delta > 0 ? 1 : -1)
        }
        onToggleFavorite={noop}
      />
    </View>
  );
}
