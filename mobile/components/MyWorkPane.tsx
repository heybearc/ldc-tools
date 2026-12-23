import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { AddWorkForm } from '@/components/AddWorkForm';
import { Choice } from '@/components/fields';
import { useScreenMenu } from '@/components/ScreenMenu';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fetchHome, type Home, type WorkItem } from '@/lib/home';
import { byTime, publishedOn } from '@/lib/published-date';

function stepLine(done?: number, total?: number) {
  if (!total) return '';
  return `${done || 0} of ${total} steps`;
}

function WorkCard({ item, finished, onPress }: { item: WorkItem; finished?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <Text style={styles.title}>{item.title}</Text>
      {item.assignee ? <Text style={styles.timing}>{item.assignee}</Text> : null}
      {finished && publishedOn(item.completedAt) ? <Text style={styles.timing}>Finished {publishedOn(item.completedAt)}</Text> : null}
      {!finished && publishedOn(item.publishedAt) ? <Text style={styles.timing}>Published {publishedOn(item.publishedAt)}</Text> : null}
      {!finished && item.timing ? <Text style={styles.timing}>{item.timing}</Text> : null}
      {!finished && stepLine(item.stepsDone, item.stepsTotal) ? <Text style={styles.timing}>{stepLine(item.stepsDone, item.stepsTotal)}</Text> : null}
      {item.detail ? <Text style={styles.detail}>{item.detail}</Text> : null}
    </Pressable>
  );
}

export function MyWorkPane() {
  const { apiBase, token, user, signOut } = useAuth();
  const router = useRouter();
  const [home, setHome] = useState<Home | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [newestFirst, setNewestFirst] = useState(true);
  const [adding, setAdding] = useState(false);
  useScreenMenu(home?.canAssign ? [
    { label: adding ? 'Close add work' : 'Add work', onPress: () => setAdding((open) => !open) },
    { label: 'Add process', onPress: () => router.push('/processes') },
  ] : home?.canRequest ? [
    { label: adding ? 'Close request' : 'Add request', onPress: () => setAdding((open) => !open) },
  ] : []);

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      const body = await fetchHome(apiBase, token);
      setHome(body);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not load your work. Try again in a moment.');
    }
  }, [apiBase, token, signOut]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const openItems = byTime(home?.work || [], (item) => item.publishedAt, newestFirst);
  const closedItems = byTime(home?.closed || [], (item) => item.completedAt || item.publishedAt, newestFirst);

  return (
    <ScrollView
      testID="screen-my-work"
      keyboardShouldPersistTaps="handled"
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
      {!home && !error ? <Text style={styles.empty}>Loading your work…</Text> : null}
      <View style={styles.sort}>
        <Choice label="Newest" selected={newestFirst} onPress={() => setNewestFirst(true)} />
        <Choice label="Oldest" selected={!newestFirst} onPress={() => setNewestFirst(false)} />
        {home?.canAssign ? (
          <Choice label="Add work" selected={adding} onPress={() => setAdding((current) => !current)} />
        ) : null}
        {home?.canRequest && !home?.canAssign ? (
          <Choice label="Add request" selected={adding} onPress={() => setAdding((current) => !current)} />
        ) : null}
        {home?.canAssign ? (
          <Choice label="Add process" selected={false} onPress={() => router.push('/processes')} />
        ) : null}
      </View>
      {adding && (home?.canAssign || home?.canRequest) ? (
        <AddWorkForm
          teammates={home.teammates || []}
          requestOnly={!home.canAssign}
          onCancel={() => setAdding(false)}
          onSaved={async () => {
            setAdding(false);
            await load();
          }}
        />
      ) : null}
      <Text style={styles.section}>Your work</Text>
      {home && openItems.length === 0 && !error ? (
        <Text style={styles.empty}>No open work is assigned to you.</Text>
      ) : null}
      {openItems.map((item) => (
        <WorkCard key={item.id} item={item} onPress={() => router.push(`/work/${item.id}`)} />
      ))}
      <Text style={styles.section}>Finished</Text>
      {home && closedItems.length === 0 && !error ? (
        <Text style={styles.empty}>
          No finished work is assigned to you.
        </Text>
      ) : null}
      {closedItems.map((item) => (
        <WorkCard key={item.id} item={item} finished onPress={() => router.push(`/work/${item.id}`)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, gap: 12 },
  sort: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hello: { fontSize: 16, color: '#374151', marginBottom: 4 },
  section: { fontSize: 13, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase' },
  hint: { color: '#6b7280', fontSize: 13 },
  empty: { color: '#6b7280' },
  cancel: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  cancelText: { color: '#1e40af', fontWeight: '700' },
  error: { color: '#b91c1c' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 4 },
  title: { fontSize: 17, fontWeight: '700', color: '#111827' },
  timing: { color: '#1e40af', fontSize: 13, fontWeight: '600' },
  detail: { color: '#4b5563', fontSize: 15 },
});
