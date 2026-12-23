import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ApiError, apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Choice, Field, PrimaryButton } from '@/components/fields';
import { useScreenMenu } from '@/components/ScreenMenu';
import { byTime, publishedOn } from '@/lib/published-date';

type Step = {
  id?: string;
  title: string;
  detail: string;
  explanation?: string | null;
  referenceUrl?: string | null;
  referenceLabel?: string | null;
  images?: Array<{ id: string }>;
};
type Template = {
  id: string;
  name: string;
  purpose?: string | null;
  appliesTo?: 'TEAM' | 'PROJECT';
  cadence?: string;
  customEvery?: number | null;
  customUnit?: 'DAY' | 'WEEK' | 'MONTH' | null;
  dueRule?: string | null;
  status?: 'DRAFT' | 'PUBLISHED';
  publishedAt?: string | null;
  createdAt?: string;
  steps: Step[];
};
type Project = { id: string; name: string };
type DraftStep = {
  title: string;
  detail: string;
  explanation: string;
  referenceUrl: string;
  referenceLabel: string;
  images: Array<{ id: string }>;
};

function encodeDue(kind: string, day: string, nth: string, weekday: string) {
  if (kind === 'last-day') return 'last-day';
  if (kind === 'day') {
    const number = Number(day);
    return Number.isInteger(number) && number >= 1 && number <= 31 ? `day:${number}` : null;
  }
  if (kind === 'weekday' && ['1', '2', '3', '4', '-1'].includes(nth) && /^[1-7]$/.test(weekday)) {
    return `nth:${nth}:${weekday}`;
  }
  return null;
}

function decodeDue(rule?: string | null) {
  const empty = { kind: 'none' as const, day: '1', nth: '1', weekday: '1' };
  if (!rule) return empty;
  if (rule === 'last-day') return { ...empty, kind: 'last-day' as const };
  const day = /^day:(\d{1,2})$/.exec(rule);
  if (day) return { ...empty, kind: 'day' as const, day: String(Number(day[1])) };
  const nth = /^nth:(-1|[1-4]):([1-7])$/.exec(rule);
  if (nth) return { kind: 'weekday' as const, day: '1', nth: nth[1], weekday: nth[2] };
  return empty;
}

function duePhrase(rule?: string | null) {
  if (!rule) return '';
  if (rule === 'last-day') return ', on the last day of the month';
  const day = /^day:(\d{1,2})$/.exec(rule);
  if (day) {
    const number = Number(day[1]);
    const suffix = number % 100 >= 11 && number % 100 <= 13 ? 'th' : number % 10 === 1 ? 'st' : number % 10 === 2 ? 'nd' : number % 10 === 3 ? 'rd' : 'th';
    return `, on the ${number}${suffix} of the month`;
  }
  const nth = /^nth:(-1|[1-4]):([1-7])$/.exec(rule);
  if (!nth) return '';
  const places = { '1': 'first', '2': 'second', '3': 'third', '4': 'fourth', '-1': 'last' } as Record<string, string>;
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return `, on the ${places[nth[1]]} ${days[Number(nth[2]) - 1]}`;
}

function emptyStep(): DraftStep {
  return { title: '', detail: '', explanation: '', referenceUrl: '', referenceLabel: '', images: [] };
}

function emptySteps(): DraftStep[] {
  return [emptyStep()];
}

export default function ProcessesScreen() {
  const { apiBase, token, signOut } = useAuth();
  const router = useRouter();
  useScreenMenu();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [appliesTo, setAppliesTo] = useState<'TEAM' | 'PROJECT'>('TEAM');
  const [cadence, setCadence] = useState('ONCE');
  const [customEvery, setCustomEvery] = useState('2');
  const [customUnit, setCustomUnit] = useState<'DAY' | 'WEEK' | 'MONTH'>('WEEK');
  const [dueKind, setDueKind] = useState<'none' | 'day' | 'last-day' | 'weekday'>('none');
  const [dueDay, setDueDay] = useState('1');
  const [dueNth, setDueNth] = useState('1');
  const [dueWeekday, setDueWeekday] = useState('1');
  const [steps, setSteps] = useState<DraftStep[]>(emptySteps());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [newestFirst, setNewestFirst] = useState(true);

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      const body = await apiRequest<{ canManage: boolean; projects: Project[]; templates: Template[] }>(
        apiBase,
        '/api/v1/mobile/processes',
        { token, action: 'Could not load processes' },
      );
      setCanManage(body.canManage);
      setProjects(body.projects || []);
      setTemplates(body.templates || []);
      setProjectId((current) => current || body.projects?.[0]?.id || '');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not load processes');
    }
  }, [apiBase, token, signOut]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  function resetForm() {
    setEditingId(null);
    setName('');
    setAppliesTo('TEAM');
    setCadence('ONCE');
    setCustomEvery('2');
    setCustomUnit('WEEK');
    setDueKind('none');
    setDueDay('1');
    setDueNth('1');
    setDueWeekday('1');
    setSteps(emptySteps());
    setError('');
  }

  function openNew() {
    resetForm();
    setShowForm(true);
  }

  function openEdit(template: Template) {
    const due = decodeDue(template.dueRule);
    setEditingId(template.id);
    setName(template.name);
    setAppliesTo(template.appliesTo === 'PROJECT' ? 'PROJECT' : 'TEAM');
    setCadence(template.cadence || 'ONCE');
    setCustomEvery(String(template.customEvery || 2));
    setCustomUnit(template.customUnit || 'WEEK');
    setDueKind(due.kind);
    setDueDay(due.day);
    setDueNth(due.nth);
    setDueWeekday(due.weekday);
    setSteps((template.steps || []).length > 0
      ? template.steps.map((step) => ({
        title: step.title,
        detail: step.detail || '',
        explanation: step.explanation || '',
        referenceUrl: step.referenceUrl || '',
        referenceLabel: step.referenceLabel || '',
        images: step.images || [],
      }))
      : emptySteps());
    setShowForm(true);
    setError('');
  }

  async function start(id: string) {
    if (!token || busy) return;
    setBusy(id);
    setError('');
    try {
      const template = templates.find((item) => item.id === id);
      const forProject = template?.appliesTo === 'PROJECT';
      if (forProject && !projectId) {
        setError('Choose a project for this process');
        setBusy('');
        return;
      }
      const body = await apiRequest<{ id: string }>(apiBase, `/api/v1/mobile/processes/${id}/start`, {
        method: 'POST',
        token,
        body: { projectId: forProject ? projectId : null },
        action: 'Could not start the process',
      });
      router.push(`/work/${body.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not start the process');
    } finally {
      setBusy('');
    }
  }

  async function publish(id: string) {
    if (!token || busy) return;
    setBusy(id);
    setError('');
    try {
      await apiRequest(apiBase, `/api/v1/mobile/processes/${id}/publish`, {
        method: 'POST',
        token,
        body: { publish: true },
        action: 'Could not publish the process',
      });
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not publish the process');
    } finally {
      setBusy('');
    }
  }

  async function save() {
    if (!token || busy) return;
    setBusy('save');
    setError('');
    const payload = {
      name,
      appliesTo,
      cadence,
      customEvery: cadence === 'CUSTOM' ? Number(customEvery) : null,
      customUnit: cadence === 'CUSTOM' ? customUnit : null,
      dueRule: cadence === 'CUSTOM' && customUnit === 'MONTH'
        ? dueKind === 'none' ? null : encodeDue(dueKind, dueDay, dueNth, dueWeekday) || 'invalid'
        : null,
      steps: steps.map((step) => ({
        title: step.title,
        detail: step.detail,
        explanation: step.explanation,
        referenceUrl: step.referenceUrl || null,
        referenceLabel: step.referenceLabel || null,
        images: step.images.map((image) => ({ id: image.id })),
      })),
    };
    try {
      await apiRequest(apiBase, editingId ? `/api/v1/mobile/processes/${editingId}` : '/api/v1/mobile/processes', {
        method: editingId ? 'PATCH' : 'POST',
        token,
        action: editingId ? 'Could not update the process' : 'Could not add the process',
        body: payload,
      });
      resetForm();
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : editingId ? 'Could not update the process' : 'Could not add the process');
    } finally {
      setBusy('');
    }
  }

  return (
    <ScrollView testID="screen-processes" style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {canManage ? (
        <PrimaryButton
          label={showForm && !editingId ? 'Close new process' : 'New process'}
          onPress={() => {
            if (showForm && !editingId) {
              resetForm();
              setShowForm(false);
              return;
            }
            openNew();
          }}
        />
      ) : null}
      {canManage && showForm ? (
        <View testID="add-process" style={styles.card}>
          <Text style={styles.title}>{editingId ? 'Edit process' : 'New process'}</Text>
          <Field label="Name" value={name} onChangeText={setName} />
          <View style={styles.row}>
            <Choice label="Standalone" selected={appliesTo === 'TEAM'} onPress={() => setAppliesTo('TEAM')} />
            <Choice label="Project" selected={appliesTo === 'PROJECT'} onPress={() => setAppliesTo('PROJECT')} />
          </View>
          <View style={styles.row}>
            {[
              ['ONCE', 'One time'],
              ['DAILY', 'Daily'],
              ['WEEKLY', 'Weekly'],
              ['BIWEEKLY', '2 weeks'],
              ['MONTHLY', 'Monthly'],
              ['QUARTERLY', 'Quarterly'],
              ['YEARLY', 'Yearly'],
              ['CUSTOM', 'Custom'],
            ].map(([value, label]) => (
              <Choice key={value} label={label} selected={cadence === value} onPress={() => setCadence(value)} />
            ))}
          </View>
          {cadence === 'CUSTOM' ? (
            <View style={styles.row}>
              <Field label="Every" value={customEvery} onChangeText={setCustomEvery} />
              <Choice label="Days" selected={customUnit === 'DAY'} onPress={() => setCustomUnit('DAY')} />
              <Choice label="Weeks" selected={customUnit === 'WEEK'} onPress={() => setCustomUnit('WEEK')} />
              <Choice label="Months" selected={customUnit === 'MONTH'} onPress={() => setCustomUnit('MONTH')} />
            </View>
          ) : null}
          {cadence === 'CUSTOM' && customUnit === 'MONTH' ? (
            <View style={styles.row}>
              <Choice label="No set day" selected={dueKind === 'none'} onPress={() => setDueKind('none')} />
              <Choice label="Day of month" selected={dueKind === 'day'} onPress={() => setDueKind('day')} />
              <Choice label="Last day" selected={dueKind === 'last-day'} onPress={() => setDueKind('last-day')} />
              <Choice label="Weekday" selected={dueKind === 'weekday'} onPress={() => setDueKind('weekday')} />
              {dueKind === 'day' ? <Field label="Day (1 is the first)" value={dueDay} onChangeText={setDueDay} /> : null}
              {dueKind === 'weekday' ? (
                <>
                  <Choice label="First" selected={dueNth === '1'} onPress={() => setDueNth('1')} />
                  <Choice label="Second" selected={dueNth === '2'} onPress={() => setDueNth('2')} />
                  <Choice label="Third" selected={dueNth === '3'} onPress={() => setDueNth('3')} />
                  <Choice label="Fourth" selected={dueNth === '4'} onPress={() => setDueNth('4')} />
                  <Choice label="Last" selected={dueNth === '-1'} onPress={() => setDueNth('-1')} />
                  <Choice label="Monday" selected={dueWeekday === '1'} onPress={() => setDueWeekday('1')} />
                  <Choice label="Tuesday" selected={dueWeekday === '2'} onPress={() => setDueWeekday('2')} />
                  <Choice label="Wednesday" selected={dueWeekday === '3'} onPress={() => setDueWeekday('3')} />
                  <Choice label="Thursday" selected={dueWeekday === '4'} onPress={() => setDueWeekday('4')} />
                  <Choice label="Friday" selected={dueWeekday === '5'} onPress={() => setDueWeekday('5')} />
                  <Choice label="Saturday" selected={dueWeekday === '6'} onPress={() => setDueWeekday('6')} />
                  <Choice label="Sunday" selected={dueWeekday === '7'} onPress={() => setDueWeekday('7')} />
                </>
              ) : null}
            </View>
          ) : null}
          {steps.map((step, index) => (
            <View key={`step-${index}`} style={styles.step}>
              <Field
                label={`Task ${index + 1}`}
                value={step.title}
                onChangeText={(title) => setSteps((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, title } : item))}
              />
              <Field
                label="Note"
                value={step.detail}
                onChangeText={(detail) => setSteps((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, detail } : item))}
                multiline
              />
              {steps.length > 1 ? (
                <Pressable
                  onPress={() => setSteps((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  style={styles.cancel}
                >
                  <Text style={styles.cancelText}>Remove task</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
          <Pressable onPress={() => setSteps((current) => [...current, emptyStep()])} style={styles.cancel}>
            <Text style={styles.cancelText}>Add task</Text>
          </Pressable>
          <View style={styles.row}>
            <PrimaryButton
              label={busy === 'save' ? 'Saving…' : editingId ? 'Save changes' : 'Save draft'}
              onPress={() => void save()}
              disabled={Boolean(busy)}
            />
            <Pressable
              onPress={() => {
                resetForm();
                setShowForm(false);
              }}
              style={styles.cancel}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {templates.length === 0 && !error ? <Text style={styles.empty}>No processes yet.</Text> : null}
      {templates.length > 0 ? (
        <View style={styles.row}>
          <Choice label="Newest" selected={newestFirst} onPress={() => setNewestFirst(true)} />
          <Choice label="Oldest" selected={!newestFirst} onPress={() => setNewestFirst(false)} />
        </View>
      ) : null}
      {canManage && projects.length > 0 && templates.some((template) => template.appliesTo === 'PROJECT') ? (
        <View style={styles.row}>
          {projects.map((project) => (
            <Choice key={project.id} label={project.name} selected={projectId === project.id} onPress={() => setProjectId(project.id)} />
          ))}
        </View>
      ) : null}
      {byTime(
        templates,
        (template) => (template.status === 'PUBLISHED' ? template.publishedAt : template.createdAt),
        newestFirst,
      ).map((template) => (
        <View key={template.id} style={styles.card}>
          <Text style={styles.title}>{template.name}</Text>
          <Text style={styles.detail}>
            {template.status === 'PUBLISHED' ? 'Published' : 'Draft'}
            {publishedOn(template.status === 'PUBLISHED' ? template.publishedAt : template.createdAt)
              ? ` ${publishedOn(template.status === 'PUBLISHED' ? template.publishedAt : template.createdAt)}`
              : ''}
            {' · '}
            {template.appliesTo === 'PROJECT' ? 'Project' : 'Standalone'}
            {' · '}
            {template.cadence === 'CUSTOM' && template.customEvery && template.customUnit
              ? `Every ${template.customEvery} ${template.customUnit.toLowerCase()}${template.customEvery === 1 ? '' : 's'}${duePhrase(template.dueRule)}`
              : (template.cadence || 'One time').toLowerCase()}
          </Text>
          {template.steps.map((step, index) => (
            <Text key={step.id || `${template.id}-${index}`} style={styles.detail}>{index + 1}. {step.title}{step.detail ? ` — ${step.detail}` : ''}</Text>
          ))}
          {canManage ? (
            <View style={styles.row}>
              <PrimaryButton
                label="Edit"
                onPress={() => openEdit(template)}
                disabled={Boolean(busy)}
              />
              <PrimaryButton
                label={busy === template.id ? 'Working…' : template.status === 'PUBLISHED'
                  ? (template.appliesTo === 'PROJECT' ? 'Add to project' : 'Add to work')
                  : 'Publish'}
                onPress={() => void (template.status === 'PUBLISHED' ? start(template.id) : publish(template.id))}
                disabled={Boolean(busy)}
              />
            </View>
          ) : null}
        </View>
      ))}
      </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, gap: 12 },
  empty: { color: '#6b7280' },
  error: { color: '#b91c1c' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 8 },
  step: { gap: 8 },
  title: { fontSize: 17, fontWeight: '700', color: '#111827' },
  detail: { color: '#374151' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  cancel: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  cancelText: { color: '#1e40af', fontWeight: '700' },
});
