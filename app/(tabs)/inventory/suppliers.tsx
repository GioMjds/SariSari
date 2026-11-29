import { withProf } from '@/utils/perf';
import { useScreenGuide } from '@/components/guides';
import { SuppliersTab } from '@/components/inventory/suppliers';

function SuppliersScreen() {
  useScreenGuide('inventory.suppliers');
  return <SuppliersTab />;
}

export default withProf(SuppliersScreen, 'inventory/suppliers');
