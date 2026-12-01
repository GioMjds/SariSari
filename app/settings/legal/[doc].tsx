import { useLocalSearchParams } from 'expo-router';
import { LegalDocScreen } from '@/components/settings/legal';
import { withProf } from '@/utils/perf';

function LegalDoc() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  return <LegalDocScreen docId={doc} />;
}

export default withProf(LegalDoc, 'settings/legal');
