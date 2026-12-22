'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronUp, ListChecks } from 'lucide-react';
import { CADENCE_OPTIONS, cadenceLabel, decodeDueRule, encodeDueRule, referenceLinkText, scheduleLabel, taskInstructions, type ProcessAppliesTo, type ProcessCadence, type ProcessCustomUnit, type ProcessTemplateStatus } from '@/lib/processes';
import { byTime, publishedOn } from '@/lib/published-date';
import { userError } from '@/lib/user-error';
import { PictureFrame, readPicture } from '@/components/ChatComposerTools';

interface TaskImage {
  key: string;
  id: string | null;
  dataUrl: string | null;
  preview: string;
}

interface Task {
  key: string;
  title: string;
  instructions: string;
  referenceUrl: string;
  referenceLabel: string;
  images: TaskImage[];
}

interface Template {
  id: string;
  name: string;
  purpose: string | null;
  appliesTo: ProcessAppliesTo;
  cadence: ProcessCadence;
  customEvery: number | null;
  customUnit: ProcessCustomUnit | null;
  dueRule?: string | null;
  status: ProcessTemplateStatus;
  publishedAt: string | null;
  createdAt: string;
  steps: Array<{
    id: string;
    title: string;
    detail: string;
    explanation: string | null;
    referenceUrl: string | null;
    referenceLabel: string | null;
    images?: Array<{ id: string }>;
  }>;
}

function emptyTask(): Task {
  return { key: `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title: '', instructions: '', referenceUrl: '', referenceLabel: '', images: [] };
}

export default function ProcessesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([]);
  const [canPost, setCanPost] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [appliesTo, setAppliesTo] = useState<ProcessAppliesTo>('TEAM');
  const [cadence, setCadence] = useState<ProcessCadence>('ONCE');
  const [customEvery, setCustomEvery] = useState('2');
  const [customUnit, setCustomUnit] = useState<ProcessCustomUnit>('WEEK');
  const [dueKind, setDueKind] = useState<'none' | 'day' | 'last-day' | 'weekday'>('none');
  const [dueDay, setDueDay] = useState('1');
  const [dueNth, setDueNth] = useState('1');
  const [dueWeekday, setDueWeekday] = useState('1');
  const [tasks, setTasks] = useState<Task[]>([emptyTask()]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [projectChoice, setProjectChoice] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [newestFirst, setNewestFirst] = useState(true);

  const load = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/v1/processes', { cache: 'no-store' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not load processes'));
        return;
      }
      setTemplates(body.templates || []);
      setProjects(body.projects || []);
      setCanPost(Boolean(body.canPost));
    } catch {
      setError(userError(0, '', 'Could not load processes'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onGroupChange = () => {
      setLoading(true);
      load();
    };
    window.addEventListener('cg-filter-changed', onGroupChange);
    return () => window.removeEventListener('cg-filter-changed', onGroupChange);
  }, [load]);

  function updateTask(index: number, patch: Partial<Task>) {
    setTasks((current) => current.map((task, i) => (i === index ? { ...task, ...patch } : task)));
  }

  function moveTask(index: number, direction: -1 | 1) {
    setTasks((current) => {
      const next = index + direction;
      if (next < 0 || next >= current.length) return current;
      const copy = [...current];
      const [task] = copy.splice(index, 1);
      copy.splice(next, 0, task);
      return copy;
    });
  }

  async function addPictures(index: number, files: File[]) {
    const next: Task['images'] = [];
    for (const file of files) {
      try {
        const dataUrl = await readPicture(file);
        next.push({ key: `${Date.now()}-${next.length}-${file.name}`, id: null, dataUrl, preview: dataUrl });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not read that picture');
        return;
      }
    }
    setTasks((current) => current.map((task, i) => {
      if (i !== index) return task;
      const images = [...task.images, ...next].slice(0, 4);
      return { ...task, images };
    }));
  }

  function closeForm() {
    resetForm();
    setShowForm(false);
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setPurpose('');
    setAppliesTo('TEAM');
    setCadence('ONCE');
    setCustomEvery('2');
    setCustomUnit('WEEK');
    setDueKind('none');
    setDueDay('1');
    setDueNth('1');
    setDueWeekday('1');
    setTasks([emptyTask()]);
  }

  function editTemplate(template: Template) {
    setEditingId(template.id);
    setName(template.name);
    setPurpose(template.purpose || '');
    setAppliesTo(template.appliesTo);
    setCadence(template.cadence);
    setCustomEvery(String(template.customEvery || 2));
    setCustomUnit(template.customUnit || 'WEEK');
    const due = decodeDueRule(template.dueRule);
    setDueKind(due.kind);
    setDueDay(due.day);
    setDueNth(due.nth);
    setDueWeekday(due.weekday);
    setTasks(template.steps.map((step) => ({
      key: step.id,
      title: step.title,
      instructions: taskInstructions(step.detail, step.explanation),
      referenceUrl: step.referenceUrl || '',
      referenceLabel: step.referenceLabel || '',
      images: (step.images || []).map((image) => ({
        key: image.id,
        id: image.id,
        dataUrl: null,
        preview: `/api/v1/process-images/${image.id}`,
      })),
    })));
    setShowForm(true);
    setError('');
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name,
        purpose,
        appliesTo,
        cadence,
        customEvery: cadence === 'CUSTOM' ? Number(customEvery) : null,
        customUnit: cadence === 'CUSTOM' ? customUnit : null,
        dueRule: cadence === 'CUSTOM' && customUnit === 'MONTH'
          ? dueKind === 'none'
            ? null
            : encodeDueRule({ kind: dueKind, day: dueDay, nth: dueNth, weekday: dueWeekday }) || 'invalid'
          : null,
        steps: tasks.map((task) => ({
          title: task.title,
          detail: task.instructions,
          referenceUrl: task.referenceUrl || null,
          referenceLabel: task.referenceLabel || null,
          images: task.images.map((image) => (image.dataUrl ? { dataUrl: image.dataUrl } : { id: image.id })),
        })),
      };
      const response = await fetch(editingId ? `/api/v1/processes/${editingId}` : '/api/v1/processes', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(userError(response.status, body.error, editingId ? 'Could not update the process' : 'Could not add the process'));
        return;
      }
      resetForm();
      setShowForm(false);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function start(template: Template) {
    setBusyId(template.id);
    setError('');
    setNotice('');
    const projectId = projectChoice[template.id] || '';
    if (template.appliesTo === 'PROJECT' && !projectId) {
      setError('Choose a project for this process');
      setBusyId(null);
      return;
    }
    try {
      const response = await fetch(`/api/v1/processes/${template.id}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: template.appliesTo === 'PROJECT' ? projectId : null }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not start the process'));
        return;
      }
      const projectName = projects.find((project) => project.id === projectId)?.name;
      const rhythm = cadenceLabel(template.cadence, template.customEvery, template.customUnit, template.dueRule);
      const assigned = Number(body.item?.assigneeCount || 0);
      const assignedLine = assigned === 1
        ? 'It is assigned to 1 person on that project.'
        : assigned > 1
          ? `It is assigned to ${assigned} people on that project.`
          : 'Nobody is on that project yet, so it can be claimed.';
      setNotice(
        template.appliesTo === 'PROJECT' && projectName
          ? `Added to ${projectName}. ${rhythm}. ${assignedLine}`
          : `Added to Work. ${rhythm}, and not tied to a project. It can be claimed.`,
      );
    } catch {
      setError(userError(0, '', 'Could not start the process'));
    } finally {
      setBusyId(null);
    }
  }

  async function setPublished(template: Template, publish: boolean) {
    setBusyId(template.id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/v1/processes/${template.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publish }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(userError(response.status, body.error, publish ? 'Could not publish the process' : 'Could not return the process to draft'));
        return;
      }
      setNotice(publish ? `${template.name} is published and can be used.` : `${template.name} is a draft again.`);
      await load();
    } catch {
      setError(userError(0, '', publish ? 'Could not publish the process' : 'Could not return the process to draft'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Processes</h1>
          <p className="mt-2 text-gray-600 max-w-3xl">
            Templates for this construction group. A draft stays here until you publish it. A published template creates one work item, either on its own or on a project you choose. The cadence is the repeat rule for that template: one time, daily, weekly, every two weeks, monthly, quarterly, yearly, or a custom interval. Start it again when the next one is due. The tasks stay on that work item.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2">
        {canPost && (
          <button
            type="button"
            onClick={() => {
              if (showForm) resetForm();
              setShowForm((open) => !open);
            }}
            className="px-4 py-2 min-h-[44px] rounded-md bg-blue-600 text-white text-sm font-medium"
          >
            Add process
          </button>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setNewestFirst(true)}
            className={`px-3 py-2 min-h-[44px] rounded-md text-sm font-medium ${newestFirst ? 'bg-blue-600 text-white' : 'border border-gray-300 text-gray-700'}`}
          >
            Newest
          </button>
          <button
            type="button"
            onClick={() => setNewestFirst(false)}
            className={`px-3 py-2 min-h-[44px] rounded-md text-sm font-medium ${newestFirst ? 'border border-gray-300 text-gray-700' : 'bg-blue-600 text-white'}`}
          >
            Oldest
          </button>
        </div>
        </div>
      </div>

      {error && <p className="rounded-md bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</p>}
      {notice && (
        <p className="rounded-md bg-green-50 text-green-800 px-4 py-3 text-sm">
          {notice}{' '}
          <Link href="/work" className="font-medium underline">Open Work</Link>
        </p>
      )}

      {showForm && canPost && (
        <form onSubmit={onSubmit} className="bg-white rounded-lg shadow p-6 space-y-4">
          <p className="text-sm text-gray-600">
            {editingId
              ? 'Editing this template. Work already started keeps its copied tasks. Saving does not change draft or published.'
              : 'Saving keeps this as a draft. Publish it when the team should use it.'}
          </p>
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Name</span>
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Monthly safety walk"
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Purpose</span>
            <textarea
              rows={2}
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
              placeholder="Why the team runs this, and when it is finished"
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
            />
          </label>
          <fieldset>
            <legend className="text-sm font-medium text-gray-700">Where it applies</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {([
                ['TEAM', 'Standalone'],
                ['PROJECT', 'Project'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAppliesTo(value)}
                  className={`px-4 py-2 min-h-[44px] rounded-md border text-sm font-medium ${
                    appliesTo === value ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-gray-300 text-gray-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-gray-600">
              {appliesTo === 'TEAM'
                ? 'Creates a work item for the construction group. It is not tied to a project.'
                : 'Creates a work item on the project you choose when you start it.'}
            </p>
          </fieldset>
          <label className="block max-w-sm">
            <span className="text-sm font-medium text-gray-700">How often</span>
            <select
              value={cadence}
              onChange={(event) => setCadence(event.target.value as ProcessCadence)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white min-h-[44px]"
            >
              {CADENCE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          {cadence === 'CUSTOM' && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Every</span>
                <input
                  required
                  type="number"
                  min={1}
                  max={365}
                  value={customEvery}
                  onChange={(event) => setCustomEvery(event.target.value)}
                  className="mt-1 w-28 rounded-md border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Unit</span>
                <select
                  value={customUnit}
                  onChange={(event) => setCustomUnit(event.target.value as ProcessCustomUnit)}
                  className="mt-1 rounded-md border border-gray-300 px-3 py-2 bg-white min-h-[44px]"
                >
                  <option value="DAY">Days</option>
                  <option value="WEEK">Weeks</option>
                  <option value="MONTH">Months</option>
                </select>
              </label>
            </div>
          )}
          {cadence === 'CUSTOM' && customUnit === 'MONTH' && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Due on</span>
                <select
                  value={dueKind}
                  onChange={(event) => setDueKind(event.target.value as typeof dueKind)}
                  className="mt-1 rounded-md border border-gray-300 px-3 py-2 bg-white min-h-[44px]"
                >
                  <option value="none">No set day</option>
                  <option value="day">A day of the month</option>
                  <option value="last-day">The last day of the month</option>
                  <option value="weekday">A weekday</option>
                </select>
              </label>
              {dueKind === 'day' && (
                <label className="block">
                  <span className="text-sm font-medium text-gray-700">Day</span>
                  <input
                    required
                    type="number"
                    min={1}
                    max={31}
                    value={dueDay}
                    onChange={(event) => setDueDay(event.target.value)}
                    className="mt-1 w-24 rounded-md border border-gray-300 px-3 py-2"
                  />
                  <span className="mt-1 block text-sm text-gray-500">1 is the first of the month.</span>
                </label>
              )}
              {dueKind === 'weekday' && (
                <>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Which</span>
                    <select
                      value={dueNth}
                      onChange={(event) => setDueNth(event.target.value)}
                      className="mt-1 rounded-md border border-gray-300 px-3 py-2 bg-white min-h-[44px]"
                    >
                      <option value="1">First</option>
                      <option value="2">Second</option>
                      <option value="3">Third</option>
                      <option value="4">Fourth</option>
                      <option value="-1">Last</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Weekday</span>
                    <select
                      value={dueWeekday}
                      onChange={(event) => setDueWeekday(event.target.value)}
                      className="mt-1 rounded-md border border-gray-300 px-3 py-2 bg-white min-h-[44px]"
                    >
                      <option value="1">Monday</option>
                      <option value="2">Tuesday</option>
                      <option value="3">Wednesday</option>
                      <option value="4">Thursday</option>
                      <option value="5">Friday</option>
                      <option value="6">Saturday</option>
                      <option value="7">Sunday</option>
                    </select>
                  </label>
                </>
              )}
            </div>
          )}
          {tasks.map((task, index) => (
            <div key={task.key}
              className="space-y-3 rounded-md border border-gray-200 p-4"
              onPaste={(event) => {
                const files = Array.from(event.clipboardData.files).filter((file) => file.type.startsWith('image/'));
                if (files.length === 0) return;
                event.preventDefault();
                void addPictures(index, files);
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-medium text-gray-700">Task {index + 1}</span>
                {tasks.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => moveTask(index, -1)}
                      disabled={index === 0}
                      aria-label={`Move task ${index + 1} up`}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
                    >
                      <ChevronUp className="h-4 w-4" />
                      Move up
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTask(index, 1)}
                      disabled={index === tasks.length - 1}
                      aria-label={`Move task ${index + 1} down`}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
                    >
                      <ChevronDown className="h-4 w-4" />
                      Move down
                    </button>
                    <button
                      type="button"
                      onClick={() => setTasks((current) => current.filter((_, i) => i !== index))}
                      className="text-sm text-gray-600 underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
              <label className="block">
                <span className="text-sm font-medium text-gray-700">What to do</span>
                <input
                  required
                  value={task.title}
                  onChange={(event) => updateTask(index, { title: event.target.value })}
                  placeholder="Open the project roster"
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Note</span>
                <textarea
                  rows={2}
                  value={task.instructions}
                  onChange={(event) => updateTask(index, { instructions: event.target.value })}
                  placeholder="What done looks like, or one warning"
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="block max-w-xl">
                <span className="text-sm font-medium text-gray-700">Reference link</span>
                <input
                  type="url"
                  value={task.referenceUrl}
                  onChange={(event) => updateTask(index, { referenceUrl: event.target.value })}
                  placeholder="https://"
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="block max-w-xl">
                <span className="text-sm font-medium text-gray-700">Text to display</span>
                <input
                  value={task.referenceLabel}
                  onChange={(event) => updateTask(index, { referenceLabel: event.target.value })}
                  placeholder="Personnel Project"
                  maxLength={80}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
                />
              </label>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-gray-700">Screenshots</span>
                  <label className="cursor-pointer rounded-md border border-gray-300 px-3 py-2 text-sm">
                    Choose a picture
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      multiple
                      className="hidden"
                      onChange={(event) => {
                        const files = Array.from(event.target.files || []);
                        event.target.value = '';
                        if (files.length) void addPictures(index, files);
                      }}
                    />
                  </label>
                  <span className="text-sm text-gray-500">Or paste one into this task.</span>
                </div>
                {task.images.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {task.images.map((image) => (
                      <div key={image.key} className="space-y-1">
                        <PictureFrame src={image.preview} alt="" />
                        <button
                          type="button"
                          className="text-xs text-gray-600 underline"
                          onClick={() => updateTask(index, { images: task.images.filter((item) => item.key !== image.key) })}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTasks((current) => [...current, emptyTask()])}
              className="px-4 py-2 min-h-[44px] rounded-md border border-gray-300 text-sm"
            >
              Add task
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="px-4 py-2 min-h-[44px] rounded-md border border-gray-300 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 min-h-[44px] rounded-md bg-blue-600 text-white text-sm font-medium disabled:opacity-60"
            >
              {editingId ? 'Save changes' : 'Save draft'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-gray-500">Loading processes…</p>
      ) : templates.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-600">
          <ListChecks className="h-8 w-8 mx-auto text-gray-400 mb-3" />
          No processes for this construction group.
        </div>
      ) : (
        <div className="space-y-8">
          {(['DRAFT', 'PUBLISHED'] as const).map((status) => {
            const group = byTime(
              templates.filter((template) => template.status === status),
              (template) => (status === 'PUBLISHED' ? template.publishedAt : template.createdAt),
              newestFirst,
            );
            if (group.length === 0) return null;
            return (
              <section key={status} className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                  {status === 'DRAFT' ? 'Drafts' : 'Published'}
                </h2>
                {group.map((template) => (
            <article key={template.id} className="bg-white rounded-lg shadow p-5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-gray-900">{template.name}</h2>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  template.status === 'PUBLISHED' ? 'bg-green-50 text-green-800' : 'bg-amber-50 text-amber-800'
                }`}>
                  {template.status === 'PUBLISHED' ? 'Published' : 'Draft'}
                </span>
                <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                  {scheduleLabel(template.appliesTo, template.cadence, template.customEvery, template.customUnit, template.dueRule)}
                </span>
                {publishedOn(template.status === 'PUBLISHED' ? template.publishedAt : template.createdAt) && (
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                    {template.status === 'PUBLISHED' ? 'Published' : 'Saved'} {publishedOn(template.status === 'PUBLISHED' ? template.publishedAt : template.createdAt)}
                  </span>
                )}
              </div>
              {template.purpose && <p className="mt-2 text-sm text-gray-700">{template.purpose}</p>}
              <ul className="mt-3 space-y-3">
                {template.steps.map((step, index) => {
                  const instructions = taskInstructions(step.detail, step.explanation);
                  return (
                    <li key={step.id} className="text-sm text-gray-800">
                      <span className="font-medium">{index + 1}. {step.title}</span>
                      {instructions && <p className="text-gray-600 whitespace-pre-wrap">{instructions}</p>}
                      {(step.images || []).length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {step.images?.map((image) => (
                            <PictureFrame key={image.id} src={`/api/v1/process-images/${image.id}`} alt={step.title} />
                          ))}
                        </div>
                      )}
                      {step.referenceUrl && (
                        <a href={step.referenceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-blue-600 hover:underline">
                          {referenceLinkText(step.referenceLabel)}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
              {canPost && (
                <div className="mt-4 flex flex-col sm:flex-row flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => editTemplate(template)}
                    className="px-4 py-2 min-h-[44px] rounded-md border border-gray-300 text-sm font-medium"
                  >
                    Edit
                  </button>
                  {template.status === 'PUBLISHED' ? (
                    <button
                      type="button"
                      disabled={busyId === template.id}
                      onClick={() => setPublished(template, false)}
                      className="px-4 py-2 min-h-[44px] rounded-md border border-gray-300 text-sm font-medium disabled:opacity-60"
                    >
                      Return to draft
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === template.id}
                      onClick={() => setPublished(template, true)}
                      className="px-4 py-2 min-h-[44px] rounded-md bg-gray-900 text-white text-sm font-medium disabled:opacity-60"
                    >
                      Publish
                    </button>
                  )}
                  {template.status === 'PUBLISHED' && template.appliesTo === 'PROJECT' && (
                    <select
                      value={projectChoice[template.id] || ''}
                      onChange={(event) => setProjectChoice({ ...projectChoice, [template.id]: event.target.value })}
                      className="rounded-md border border-gray-300 px-3 py-2 bg-white text-sm min-h-[44px]"
                      aria-label={`Project for ${template.name}`}
                    >
                      <option value="">Choose a project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>{project.name}</option>
                      ))}
                    </select>
                  )}
                  {template.status === 'PUBLISHED' && (
                    <button
                      type="button"
                      disabled={busyId === template.id}
                      onClick={() => start(template)}
                      className="px-4 py-2 min-h-[44px] rounded-md bg-blue-600 text-white text-sm font-medium disabled:opacity-60"
                    >
                      {template.appliesTo === 'PROJECT' ? 'Add to project' : 'Add to work'}
                    </button>
                  )}
                </div>
              )}
            </article>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
