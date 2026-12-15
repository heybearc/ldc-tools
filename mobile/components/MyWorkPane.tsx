import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Choice, Field, PrimaryButton } from '@/components/fields';
import { useScreenMenu } from '@/components/ScreenMenu';
import { ApiError, apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fetchHome, type Home, type Teammate, type WorkItem } from '@/lib/home';
import { byTime, publishedOn } from '@/lib/published-date';

function stepLine(done?: number, total?: number) {
  if (!total) return '';
  return `${done || 0} of ${total} steps`;
}

function assigneeMatches(people: Teammate[], query: string, selectedId: string) {
  const needle = query.trim().toLowerCase();
  if (!needle || selectedId) return [];
  return people.filter((person) => `${person.name} ${person.email}`.toLowerCase().includes(needle)).slice(0, 8);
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
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [dueOn, setDueOn] = useState('');
  const [claimable, setClaimable] = useState(false);
  const [assigneeQuery, setAssigneeQuery] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [busy, setBusy] = useState(false);
  useScreenMenu(home?.canAssign ? [
    { label: adding ? 'Close add work' : 'Add work', onPress: () => setAdding((open) => !open) },
    { label: 'Add process', onPress: () => router.push('/processes') },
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

  async function addWork() {
    if (!token || busy) return;
    setBusy(true);
    setError('');
    try {
      const date = dueOn.trim();
      await apiRequest(apiBase, '/api/v1/mobile/work', {
        method: 'POST',
        token,
        action: 'Could not add the work',
        body: {
          title,
          detail,
          timingKind: date ? 'DEADLINE' : 'NONE',
          dueOn: date || null,
          claimable,
          assigneeIds: assigneeId ? [assigneeId] : [],
        },
      });
      setTitle('');
      setDetail('');
      setDueOn('');
      setClaimable(false);
      setAssigneeQuery('');
      setAssigneeId('');
      setAdding(false);
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not add the work');
    } finally {
      setBusy(false);
    }
  }

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const openSource = home?.canAssign ? (home.assigned || home.work || []) : (home?.work || []);
  const openItems = byTime(openSource, (item) => item.publishedAt, newestFirst);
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
      <View style={styles.sort}>
        <Choice label="Newest" selected={newestFirst} onPress={() => setNewestFirst(true)} />
        <Choice label="Oldest" selected={!newestFirst} onPress={() => setNewestFirst(false)} />
        {home?.canAssign ? (
          <Choice label="Add work" selected={adding} onPress={() => setAdding((current) => !current)} />
        ) : null}
        {home?.canAssign ? (
          <Choice label="Add process" selected={false} onPress={() => router.push('/processes')} />
        ) : null}
      </View>
      {adding && home?.canAssign ? (
        <View style={styles.card}>
          <Text style={styles.title}>New work</Text>
          <Field label="Title" value={title} onChangeText={setTitle} />
          <Field label="Detail" value={detail} onChangeText={setDetail} multiline />
          <Field label="Date" value={dueOn} onChangeText={setDueOn} />
          <Text style={styles.hint}>Leave the date blank when there is no deadline. Use 2026-12-09 for a deadline.</Text>
          <Choice label="Claimable" selected={claimable} onPress={() => setClaimable((current) => !current)} />
          <Field label="Assign to" value={assigneeQuery} onChangeText={(value) => {
            setAssigneeQuery(value);
            setAssigneeId('');
          }} />
          {assigneeMatches(home.teammates || [], assigneeQuery, assigneeId).map((person) => (
            <Choice
              key={person.id}
              label={person.name}
              selected={assigneeId === person.id}
              onPress={() => {
                setAssigneeId(person.id);
                setAssigneeQuery(person.name);
              }}
            />
          ))}
          <View style={styles.sort}>
            <PrimaryButton label={busy ? 'Saving…' : 'Save work'} onPress={() => void addWork()} disabled={busy} />
            <Pressable onPress={() => setAdding(false)} style={styles.cancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      <Text style={styles.section}>{home?.canAssign ? 'Assigned' : 'Your work'}</Text>
      {openItems.length === 0 && !error ? (
        <Text style={styles.empty}>
          {home?.canAssign ? 'No open work is assigned in this group.' : 'No open work is assigned to you.'}
        </Text>
      ) : null}
      {openItems.map((item) => (
        <WorkCard key={item.id} item={item} onPress={() => router.push(`/work/${item.id}`)} />
      ))}
      <Text style={styles.section}>Finished</Text>
      {closedItems.length === 0 && !error ? (
        <Text style={styles.empty}>
          {home?.canAssign ? 'No finished work in this group.' : 'No finished work is assigned to you.'}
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
