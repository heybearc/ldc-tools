import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Choice, Field, PrimaryButton } from '@/components/fields';
import { ApiError, apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Teammate } from '@/lib/home';
import { fetchProjects, type Project } from '@/lib/projects';

const TIMING = [
  { id: 'NONE', label: 'No deadline' },
  { id: 'DEADLINE', label: 'Deadline' },
  { id: 'PROJECT_DATE', label: 'Project date' },
  { id: 'MONTHLY', label: 'Monthly' },
  { id: 'YEARLY', label: 'Yearly' },
] as const;

type Timing = (typeof TIMING)[number]['id'];

function matches(people: Teammate[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return people.filter((person) => `${person.name} ${person.email}`.toLowerCase().includes(needle)).slice(0, 8);
}

export function AddWorkForm({
  teammates,
  onSaved,
  onCancel,
  requestOnly = false,
}: {
  teammates: Teammate[];
  onSaved: (id?: string) => void;
  onCancel: () => void;
  requestOnly?: boolean;
}) {
  const { apiBase, token, signOut } = useAuth();
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [timing, setTiming] = useState<Timing>('NONE');
  const [dueOn, setDueOn] = useState('');
  const [projectId, setProjectId] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [claimable, setClaimable] = useState(false);
  const [assigneeQuery, setAssigneeQuery] = useState('');
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [requestorName, setRequestorName] = useState('');
  const [requestorEmail, setRequestorEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    let cancel = false;
    fetchProjects(apiBase, token).then((body) => {
      if (!cancel) setProjects(body.projects || []);
    }).catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, [apiBase, token]);

  const needsDate = timing === 'DEADLINE' || timing === 'PROJECT_DATE';
  const canSave = Boolean(title.trim()) && (!needsDate || /^\d{4}-\d{2}-\d{2}$/.test(dueOn.trim())) && (timing !== 'PROJECT_DATE' || Boolean(projectId));

  async function save() {
    if (!token || busy || !canSave) return;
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
          timingKind: timing,
          dueOn: needsDate ? date : null,
          projectId: projectId || null,
          claimable: requestOnly ? false : claimable,
          assigneeIds: requestOnly ? [] : assigneeIds,
          requestorName: requestOnly ? '' : requestorName,
          requestorEmail: requestOnly ? '' : requestorEmail,
        },
      });
      onSaved(created.id);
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

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{requestOnly ? 'New request' : 'New work'}</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Field label="Title" value={title} onChangeText={setTitle} />
      <Field label="Detail" value={detail} onChangeText={setDetail} multiline />
      <Text style={styles.label}>Timing</Text>
      <View style={styles.row}>
        {TIMING.map((option) => (
          <Choice key={option.id} label={option.label} selected={timing === option.id} onPress={() => setTiming(option.id)} />
        ))}
      </View>
      {needsDate ? (
        <>
          <Field label="Date" value={dueOn} onChangeText={setDueOn} />
          <Text style={styles.hint}>Use 2026-12-15.</Text>
        </>
      ) : null}
      {projects.length > 0 ? (
        <>
          <Text style={styles.label}>{timing === 'PROJECT_DATE' ? 'Project' : 'Project, if this belongs to one'}</Text>
          <View style={styles.row}>
            <Choice label="No project" selected={!projectId} onPress={() => setProjectId('')} />
            {projects.map((project) => (
              <Choice key={project.id} label={project.name} selected={projectId === project.id} onPress={() => setProjectId(project.id)} />
            ))}
          </View>
        </>
      ) : null}
      {requestOnly ? null : (
        <>
      <Choice label="Claimable" selected={claimable} onPress={() => setClaimable((current) => !current)} />
      <Text style={styles.label}>Assign to</Text>
      <View style={styles.row}>
        {assigneeIds.map((id) => {
          const person = teammates.find((item) => item.id === id);
          return (
            <Choice
              key={id}
              label={person?.name || 'Person'}
              selected
              onPress={() => setAssigneeIds((current) => current.filter((item) => item !== id))}
            />
          );
        })}
      </View>
      <Field label="Search people" value={assigneeQuery} onChangeText={setAssigneeQuery} />
      {matches(teammates, assigneeQuery).map((person) => (
        <Choice
          key={person.id}
          label={person.name}
          selected={assigneeIds.includes(person.id)}
          onPress={() => setAssigneeIds((current) => current.includes(person.id) ? current : [...current, person.id])}
        />
      ))}
      <Field label="Requestor name" value={requestorName} onChangeText={setRequestorName} />
      <Field label="Requestor email" value={requestorEmail} onChangeText={setRequestorEmail} />
        </>
      )}
      <View style={styles.row}>
        <PrimaryButton label={busy ? 'Saving…' : requestOnly ? 'Send request' : 'Save work'} onPress={() => void save()} disabled={busy || !canSave} />
        <Pressable onPress={onCancel} style={styles.cancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 8 },
  title: { fontSize: 17, fontWeight: '700', color: '#111827' },
  label: { color: '#374151', fontWeight: '600' },
  hint: { color: '#6b7280', fontSize: 13 },
  error: { color: '#b91c1c' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cancel: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  cancelText: { color: '#1e40af', fontWeight: '700' },
});
