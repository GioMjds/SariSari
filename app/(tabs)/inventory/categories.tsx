import { withProf } from '@/utils/perf';
import { useScreenGuide } from '@/components/guides';
import { CategoriesTab } from '@/components/inventory/category';

function CategoriesScreen() {
  useScreenGuide('inventory.categories');
  return <CategoriesTab />;
}

export default withProf(CategoriesScreen, 'inventory/categories');
