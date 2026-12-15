import { useCallback, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { AccountFooter } from '@/components/AccountFooter';
import { useScreenMenu } from '@/components/ScreenMenu';
import { ApiError, apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';

type Notice = { id: string; title: string; message: string; type: string; linkUrl?: string | null };

export default function MoreScreen() {
  const { apiBase, token, user, signOut } = useAuth();
  useScreenMenu();
  const [admin, setAdmin] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      const body = await apiRequest<{ announcements: Notice[]; admin: boolean }>(apiBase, '/api/v1/mobile/announcements', {
        token,
        action: 'Could not load announcements',
      });
      setNotices(body.announcements || []);
      setAdmin(Boolean(body.admin));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not load this section');
    }
  }, [apiBase, token, signOut]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  return (
    <ScrollView
      testID="screen-more"
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }} />}
    >
      <Text style={styles.hello}>{user?.name || user?.email}</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notices.map((notice) => (
        <View key={notice.id} style={styles.card}>
          <Text style={styles.kicker}>{notice.type === 'URGENT' ? 'Urgent' : notice.type === 'WARNING' ? 'Warning' : 'Announcement'}</Text>
          <Text style={styles.title}>{notice.title}</Text>
          <Text style={styles.detail}>{notice.message}</Text>
          {notice.linkUrl ? (
            <Pressable onPress={() => void Linking.openURL(notice.linkUrl!)}>
              <Text style={styles.link}>Open link</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
      <Text style={styles.detail}>Projects, references, processes, trade teams, feedback, and help are in Menu on each screen.</Text>
      {admin ? <Text style={styles.detail}>Admin is in that menu too.</Text> : null}
      <AccountFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, gap: 12 },
  hello: { fontSize: 16, color: '#374151' },
  error: { color: '#b91c1c' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 4 },
  kicker: { color: '#1e40af', fontSize: 12, fontWeight: '700' },
  title: { fontSize: 17, fontWeight: '700', color: '#111827' },
  detail: { color: '#4b5563', fontSize: 15 },
  link: { color: '#1e40af', fontWeight: '700', marginTop: 6 },
});
