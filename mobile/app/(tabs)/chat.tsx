import { StyleSheet, View } from 'react-native';
import { ChatPane } from '@/components/ChatPane';

export default function ChatScreen() {
  return (
    <View style={styles.screen}>
      <ChatPane />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
});
