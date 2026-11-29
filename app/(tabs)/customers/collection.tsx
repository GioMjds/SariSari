import { withProf } from '@/utils/perf';
import { View } from 'react-native';
import { CollectionTab } from '@/components/customers';
import { useScreenGuide } from '@/components/guides';
import { useTabBarBottomOffset } from '@/components/layout';

function CollectionScreen() {
  useScreenGuide('customers.collection');
  const tabBarBottomOffset = useTabBarBottomOffset();

  return (
    <View
      className="flex-1 bg-paper-200"
      style={{ paddingBottom: tabBarBottomOffset }}
    >
      <CollectionTab />
    </View>
  );
}

export default withProf(CollectionScreen, 'customers/collection');
