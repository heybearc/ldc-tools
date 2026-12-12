'use client';

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ClipboardList } from 'lucide-react';
import { WorkRow, type WorkItem } from '@/app/work/page';
import { EMPTY_WORK_FORM, WorkItemForm, formFromWorkItem, type WorkFormValues } from '@/components/WorkItemForm';
import { userError } from '@/lib/user-error';
import { currentScrollY, keepScroll } from '@/lib/keep-scroll';

interface WorkResponse {
  canAssign: boolean;
  canRun?: boolean;
  currentUserId: string;
  items: WorkItem[];
  teammates?: { id: string; name: string | null; email: string }[];
  projects?: { id: string; name: string }[];
}

export default function MyWorkPage() {
  const [data, setData] = useState<WorkResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<WorkFormValues>(EMPTY_WORK_FORM);
  const [saving, setSaving] = useState(false);
  const loadGeneration = useRef(0);

  const load = useCallback(async (options?: { keepPlace?: boolean }) => {
    const generation = ++loadGeneration.current;
    const place = options?.keepPlace ? currentScrollY() : null;
    setError('');
    try {
      const response = await fetch('/api/v1/work-items', { cache: 'no-store' });
      if (generation !== loadGeneration.current) return;
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not load your work'));
        return;
      }
      setData(body);
      if (place != null) keepScroll(place);
    } catch {
      if (generation !== loadGeneration.current) return;
      setError(userError(0, '', 'Could not load your work'));
    } finally {
      if (generation === loadGeneration.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onGroupChange = () => {
      setLoading(true);
      load();
    };
    window.addEventListener('cg-filter-changed', onGroupChange);
    const refresh = window.setInterval(() => {
      if (document.visibilityState === 'visible') load({ keepPlace: true });
    }, 20000);
    return () => {
      window.removeEventListener('cg-filter-changed', onGroupChange);
      window.clearInterval(refresh);
    };
  }, [load]);

  async function startWorkItem(id: string) {
    setBusyId(id);
    setError('');
    try {
      const response = await fetch(`/api/v1/work-items/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start: true }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not start the work'));
        return;
      }
      await load({ keepPlace: true });
    } finally {
      setBusyId(null);
    }
  }

  async function setStatus(id: string, status: 'OPEN' | 'DONE') {
    setBusyId(id);
    setError('');
    try {
      const response = await fetch(`/api/v1/work-items/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not update the work'));
        return;
      }
      await load({ keepPlace: true });
    } finally {
      setBusyId(null);
    }
  }

  function beginEdit(item: WorkItem) {
    setForm(formFromWorkItem(item));
    setEditingId(item.id);
    setError('');
    window.setTimeout(() => {
      document.getElementById('work-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  }

  function closeEdit() {
    setEditingId(null);
    setForm(EMPTY_WORK_FORM);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!editingId) return;
    setSaving(true);
    setError('');
    const needsDate = form.timingKind === 'DEADLINE' || form.timingKind === 'PROJECT_DATE';
    try {
      const response = await fetch(`/api/v1/work-items/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          dueOn: needsDate ? form.dueOn : null,
          projectId: form.projectId || null,
          assigneeIds: form.assigneeIds,
          claimable: form.claimable,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not save the work'));
        return;
      }
      closeEdit();
      await load({ keepPlace: true });
    } finally {
      setSaving(false);
    }
  }

  const currentUserId = data?.currentUserId || '';
  const mine = (data?.items || []).filter((item) => {
    const people = item.assignees && item.assignees.length > 0 ? item.assignees : (item.assignee ? [item.assignee] : []);
    return people.some((person) => person.id === currentUserId);
  });
  const openItems = mine.filter((item) => item.status === 'OPEN');
  const doneItems = mine.filter((item) => item.status === 'DONE');
  const canAssign = Boolean(data?.canAssign);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">My Work</h1>
        <p className="mt-2 text-gray-600 max-w-3xl">
          Work assigned to you in this construction group. Claim something new from <Link href="/work" className="text-blue-600 hover:underline">Work</Link>.
        </p>
      </div>

      {error && <p className="rounded-md bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</p>}

      {editingId && (
        <WorkItemForm
          editing
          form={form}
          onChange={setForm}
          saving={saving}
          onSubmit={onSubmit}
          onCancel={closeEdit}
          projects={data?.projects || []}
          teammates={data?.teammates || []}
        />
      )}

      {loading ? (
        <p className="text-gray-500">Loading your work…</p>
      ) : openItems.length === 0 && doneItems.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-600">
          <ClipboardList className="h-8 w-8 mx-auto text-gray-400 mb-3" />
          Nothing is assigned to you.
          <p className="mt-2">
            <Link href="/work" className="text-blue-600 hover:underline">See available work</Link>
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {openItems.map((item) => (
            <WorkRow
              key={item.id}
              item={item}
              currentUserId={currentUserId}
              canAssign={canAssign}
              canRun={Boolean(data?.canRun)}
              busy={busyId === item.id}
              onClaim={() => undefined}
              onStart={() => startWorkItem(item.id)}
              onDone={() => setStatus(item.id, 'DONE')}
              onChanged={() => load({ keepPlace: true })}
              onEdit={beginEdit}
            />
          ))}
          {doneItems.length > 0 && (
            <details className="bg-white rounded-lg shadow">
              <summary className="cursor-pointer px-5 py-4 text-sm font-semibold uppercase tracking-wide text-gray-500">
                Finished ({doneItems.length})
              </summary>
              <div className="space-y-3 px-3 pb-4">
                {doneItems.map((item) => (
                  <WorkRow
                    key={item.id}
                    item={item}
                    currentUserId={currentUserId}
                    canAssign={canAssign}
                    canRun={Boolean(data?.canRun)}
                    busy={busyId === item.id}
                    onClaim={() => undefined}
                    onStart={() => startWorkItem(item.id)}
                    onDone={() => setStatus(item.id, 'OPEN')}
                    onChanged={() => load({ keepPlace: true })}
                    onEdit={beginEdit}
                  />
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
