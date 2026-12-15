import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Choice, Field, PrimaryButton } from '@/components/fields';
import { useScreenMenu } from '@/components/ScreenMenu';
import { WorkDetail } from '@/components/WorkDetail';
import { ApiError, apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fetchHome, type Home, type Teammate, type WorkItem } from '@/lib/home';
import { useWideLayout } from '@/lib/useWideLayout';
import { byTime, publishedOn } from '@/lib/published-date';

function assigneeMatches(people: Teammate[], query: string, selectedId: string) {
  const needle = query.trim().toLowerCase();
  if (!needle || selectedId) return [];
  return people.filter((person) => `${person.name} ${person.email}`.toLowerCase().includes(needle)).slice(0, 8);
}

export function WorkPane() {
  const { apiBase, token, signOut } = useAuth();
  const router = useRouter();
  const wide = useWideLayout();
  const [home, setHome] = useState<Home | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [newestFirst, setNewestFirst] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [dueOn, setDueOn] = useState('');
  const [claimable, setClaimable] = useState(false);
  const [assigneeQuery, setAssigneeQuery] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      setHome(await fetchHome(apiBase, token));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not load work. Try again in a moment.');
    }
  }, [apiBase, token, signOut]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const extras = home?.canAssign
    ? [
        { label: adding ? 'Close add work' : 'Add work', onPress: () => setAdding((current) => !current) },
        { label: 'Add process', onPress: () => router.push('/processes') },
      ]
    : [];
  useScreenMenu(extras);

  function openItem(id: string) {
    if (wide) {
      setSelectedId(id);
      return;
    }
    router.push(`/work/${id}`);
  }

  async function claim(id: string) {
    if (!token || busyId) return;
    setBusyId(id);
    setError('');
    try {
      await apiRequest(apiBase, `/api/v1/mobile/work/${id}/claim`, {
        method: 'POST',
        token,
        action: 'Could not claim the work',
      });
      await load();
      openItem(id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not claim the work. Try again in a moment.');
    } finally {
      setBusyId('');
    }
  }

  async function addWork() {
    if (!token || busy) return;
    setBusy(true);
    setError('');
    try {
      const date = dueOn.trim();
      const created = await apiRequest<{ id?: string }>(apiBase, '/api/v1/mobile/work', {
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
      if (created.id) openItem(created.id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not add the work. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  }

  const openItems = byTime(home?.assigned || home?.work || [], (item) => item.publishedAt, newestFirst);
  const waiting = byTime(home?.available || [], (item) => item.publishedAt, newestFirst);

  const list = (
    <ScrollView
      testID="screen-work"
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }} />}
    >
      <Text style={styles.intro}>Tasks for this construction group. Claim work that no one has taken. Personnel can add work here.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.sort}>
        <Choice label="Newest" selected={newestFirst} onPress={() => setNewestFirst(true)} />
        <Choice label="Oldest" selected={!newestFirst} onPress={() => setNewestFirst(false)} />
        {home?.canAssign ? (
          <Choice label="Add work" selected={adding} onPress={() => setAdding((current) => !current)} />
        ) : null}
      </View>
      {adding && home?.canAssign ? (
        <View style={styles.card}>
          <Text style={styles.title}>New work</Text>
          <Field label="Title" value={title} onChangeText={setTitle} />
          <Field label="Detail" value={detail} onChangeText={setDetail} multiline />
          <Field label="Date" value={dueOn} onChangeText={setDueOn} />
          <Text style={styles.hint}>Leave the date blank when there is no deadline. Use 2026-12-15 for a deadline.</Text>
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
          <PrimaryButton label={busy ? 'Saving…' : 'Save work'} onPress={() => void addWork()} disabled={busy || !title.trim()} />
        </View>
      ) : null}
      <Text style={styles.section}>Open</Text>
      {openItems.length === 0 && !error ? <Text style={styles.empty}>No open work is assigned.</Text> : null}
      {openItems.map((item) => (
        <WorkRow key={item.id} item={item} selected={selectedId === item.id} onPress={() => openItem(item.id)} />
      ))}
      <Text style={styles.section}>Waiting to claim</Text>
      {waiting.length === 0 && !error ? <Text style={styles.empty}>No work is waiting to be claimed.</Text> : null}
      {waiting.map((item) => (
        <View key={item.id} style={[styles.card, selectedId === item.id && styles.selected]}>
          <Pressable onPress={() => openItem(item.id)}>
            <Text style={styles.title}>{item.title}</Text>
            {publishedOn(item.publishedAt) ? <Text style={styles.timing}>Published {publishedOn(item.publishedAt)}</Text> : null}
            {item.timing ? <Text style={styles.timing}>{item.timing}</Text> : null}
            {item.detail ? <Text style={styles.detail}>{item.detail}</Text> : null}
          </Pressable>
          <Pressable onPress={() => void claim(item.id)} disabled={Boolean(busyId)} style={styles.claim}>
            {busyId === item.id ? <ActivityIndicator color="#fff" /> : <Text style={styles.claimText}>Claim</Text>}
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );

  if (!wide) return list;

  return (
    <View style={styles.split}>
      <View style={styles.list}>{list}</View>
      <View style={styles.detailPane}>
        {selectedId ? <WorkDetail id={selectedId} /> : <Text style={styles.prompt}>Choose a task.</Text>}
      </View>
    </View>
  );
}

function WorkRow({ item, selected, onPress }: { item: WorkItem; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.card, selected && styles.selected]}>
      <Text style={styles.title}>{item.title}</Text>
      {item.assignee ? <Text style={styles.timing}>{item.assignee}</Text> : null}
      {publishedOn(item.publishedAt) ? <Text style={styles.timing}>Published {publishedOn(item.publishedAt)}</Text> : null}
      {item.timing ? <Text style={styles.timing}>{item.timing}</Text> : null}
      {item.detail ? <Text style={styles.detail}>{item.detail}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, gap: 12 },
  split: { flex: 1, flexDirection: 'row', backgroundColor: '#f9fafb' },
  list: { flex: 1, borderRightWidth: 1, borderRightColor: '#e5e7eb' },
  detailPane: { flex: 1.2 },
  prompt: { color: '#6b7280', padding: 24 },
  sort: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  intro: { color: '#4b5563', lineHeight: 20 },
  section: { fontSize: 13, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase' },
  hint: { color: '#6b7280', fontSize: 13 },
  empty: { color: '#6b7280' },
  error: { color: '#b91c1c' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 4 },
  selected: { borderWidth: 2, borderColor: '#1e40af' },
  title: { fontSize: 17, fontWeight: '700', color: '#111827' },
  timing: { color: '#1e40af', fontSize: 13, fontWeight: '600' },
  detail: { color: '#4b5563', fontSize: 15 },
  claim: {
    marginTop: 8,
    backgroundColor: '#1e40af',
    minHeight: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
