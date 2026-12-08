import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatPane } from '@/components/ChatPane';
import { useWideLayout } from '@/lib/useWideLayout';

export default function ChatScreen() {
  const wide = useWideLayout();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, wide ? { paddingTop: insets.top } : null]}>
      <ChatPane />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
});
