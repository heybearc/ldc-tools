import { useLocalSearchParams } from 'expo-router';
import { useScreenMenu } from '@/components/ScreenMenu';
import { WorkDetail } from '@/components/WorkDetail';

export default function WorkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useScreenMenu();
  return <WorkDetail id={id || ''} />;
}
