import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ApiError, apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';

type Step = {
  id: string;
  title: string;
  detail: string;
  explanation: string | null;
  referenceUrl: string | null;
  done: boolean;
  images?: Array<{ id: string }>;
};

type WorkDetail = {
  id: string;
  title: string;
  detail: string;
  explanation: string | null;
  referenceUrl: string | null;
  timing: string;
  status: 'OPEN' | 'DONE';
  startedAt: string | null;
  canRun?: boolean;
  claimable: boolean;
  available: boolean;
  mine: boolean;
  steps: Step[];
};

function StepPicture({ apiBase, token, imageId }: { apiBase: string; token: string | null; imageId: string }) {
  const [uri, setUri] = useState('');
  useEffect(() => {
    if (!token) return;
    let cancel = false;
    apiRequest<{ dataUrl: string }>(apiBase, `/api/v1/mobile/work-step-images/${imageId}`, { token, action: 'Could not load the picture' })
      .then((body) => {
        if (!cancel) setUri(body.dataUrl);
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, [apiBase, token, imageId]);
  if (!uri) return null;
  return <Image source={{ uri }} style={styles.shot} resizeMode="cover" />;
}

export function WorkDetail({ id }: { id: string }) {
  const { apiBase, token, signOut } = useAuth();
  const router = useRouter();
  const [item, setItem] = useState<WorkDetail | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      const body = await apiRequest<WorkDetail>(apiBase, `/api/v1/mobile/work/${id}`, {
        token,
        action: 'Could not open the work',
      });
      setItem(body);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not open the work. Try again in a moment.');
    }
  }, [apiBase, id, token, signOut]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  async function run(action: string, path: string, options: { method: string; body?: unknown }) {
    if (!token || busy) return;
    setBusy(action);
    setError('');
    try {
      await apiRequest(apiBase, path, { ...options, token, action });
      if (action === 'Could not return the work to the pool' || action === 'Could not finish the work') {
        router.back();
        return;
      }
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : `${action}. Try again in a moment.`);
    } finally {
      setBusy('');
    }
  }

  if (!item && !error) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  const open = item?.status === 'OPEN' && item.mine;
  const doneCount = item?.status === 'DONE'
    ? item.steps.length
    : (item?.steps.filter((step) => step.done).length || 0);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {item ? (
        <View style={styles.card}>
          <Text style={styles.title}>{item.title}</Text>
          {item.status !== 'DONE' && item.timing ? <Text style={styles.timing}>{item.timing}</Text> : null}
          {item.detail ? <Text style={styles.detail}>{item.detail}</Text> : null}
          {item.explanation ? <Text style={styles.detail}>{item.explanation}</Text> : null}
          {item.referenceUrl ? (
            <Pressable onPress={() => Linking.openURL(item.referenceUrl || '')}>
              <Text style={styles.link}>Reference</Text>
            </Pressable>
          ) : null}
          {item.steps.length > 0 ? (
            <View style={styles.steps}>
              <Text style={styles.stepHeading}>Steps ({doneCount} of {item.steps.length})</Text>
              {item.steps.map((step) => (
                <View key={step.id} style={styles.step}>
                  <Pressable
                    disabled={item.status === 'DONE' || !open || Boolean(busy)}
                    onPress={() => void run('Could not update the step', `/api/v1/mobile/work/${id}/steps/${step.id}`, {
                      method: 'PATCH',
                      body: { done: !step.done },
                    })}
                    style={styles.stepToggle}
                  >
                    <View style={[styles.box, (item.status === 'DONE' || step.done) && styles.boxOn]}>
                      {item.status === 'DONE' || step.done ? <Text style={styles.check}>✓</Text> : null}
                    </View>
                    <View style={styles.stepBody}>
                      <Text style={[styles.stepTitle, (item.status === 'DONE' || step.done) && styles.doneText]}>{step.title}</Text>
                      {step.detail ? <Text style={styles.detail}>{step.detail}</Text> : null}
                      {step.explanation ? <Text style={styles.detail}>{step.explanation}</Text> : null}
                      {(step.images || []).map((image) => (
                        <StepPicture key={image.id} apiBase={apiBase} token={token} imageId={image.id} />
                      ))}
                    </View>
                  </Pressable>
                  {step.referenceUrl ? (
                    <Pressable onPress={() => Linking.openURL(step.referenceUrl || '')} style={styles.reference}>
                      <Text style={styles.link}>Reference</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}
          {item.available ? (
            <Pressable
              disabled={Boolean(busy)}
              onPress={() => void run('Could not claim the work', `/api/v1/mobile/work/${id}/claim`, { method: 'POST' })}
              style={styles.primary}
            >
              {busy.startsWith('Could not claim') ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Claim</Text>}
            </Pressable>
          ) : open && (item.mine || item.canRun) ? (
            <View style={styles.actions}>
              <Pressable
                disabled={Boolean(busy)}
                onPress={() => void run(
                  item.startedAt ? 'Could not finish the work' : 'Could not start the work',
                  `/api/v1/mobile/work/${id}`,
                  {
                    method: 'PATCH',
                    body: item.startedAt ? { status: 'DONE' } : { start: true },
                  },
                )}
                style={styles.primary}
              >
                {busy === 'Could not start the work' || busy === 'Could not finish the work' ? <ActivityIndicator color="#fff" /> : (
                  <Text style={styles.primaryText}>{item.startedAt ? 'Finished' : 'Start'}</Text>
                )}
              </Pressable>
              <Pressable
                disabled={Boolean(busy)}
                onPress={() => void run('Could not return the work to the pool', `/api/v1/mobile/work/${id}/release`, {
                  method: 'POST',
                })}
                style={styles.secondary}
              >
                <Text style={styles.secondaryText}>Return to pool</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.detail}>{item.status === 'DONE' ? 'This work is finished.' : 'This work is not assigned to you.'}</Text>
          )}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 8 },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  timing: { color: '#1e40af', fontSize: 13, fontWeight: '600' },
  detail: { color: '#4b5563', fontSize: 15, lineHeight: 21 },
  error: { color: '#b91c1c', marginBottom: 8 },
  link: { color: '#1e40af', fontWeight: '600' },
  steps: { gap: 10, marginTop: 8 },
  stepHeading: { fontSize: 15, fontWeight: '700', color: '#111827' },
  step: { gap: 2, minHeight: 44 },
  stepToggle: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  stepBody: { flex: 1, gap: 2 },
  reference: { marginLeft: 34, minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  stepTitle: { fontSize: 16, fontWeight: '600', color: '#111827' },
  shot: { width: 160, height: 96, borderRadius: 8, marginTop: 6, backgroundColor: '#e5e7eb' },
  doneText: { color: '#6b7280', textDecorationLine: 'line-through' },
  box: {
    width: 24,
    height: 24,
    marginTop: 2,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#1e40af',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: '#1e40af' },
  check: { color: '#fff', fontWeight: '700' },
  actions: { gap: 8, marginTop: 8 },
  primary: {
    backgroundColor: '#1e40af',
    minHeight: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  secondary: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { color: '#111827', fontWeight: '600', fontSize: 16 },
});
