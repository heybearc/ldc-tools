'use client';

import { FormEvent, useEffect, useId, useRef, useState } from 'react';

export interface WorkFormPerson {
  id: string;
  name: string | null;
  email: string;
}

export interface WorkFormValues {
  title: string;
  detail: string;
  explanation: string;
  referenceUrl: string;
  timingKind: string;
  dueOn: string;
  projectId: string;
  claimable: boolean;
  assigneeIds: string[];
  requestorName: string;
  requestorEmail: string;
}

export const EMPTY_WORK_FORM: WorkFormValues = {
  title: '',
  detail: '',
  explanation: '',
  referenceUrl: '',
  timingKind: 'DEADLINE',
  dueOn: '',
  projectId: '',
  claimable: false,
  assigneeIds: [],
  requestorName: '',
  requestorEmail: '',
};

export function formFromWorkItem(item: {
  title: string;
  detail: string;
  explanation: string | null;
  referenceUrl: string | null;
  timingKind: string;
  dueOn: string | null;
  project: { id: string } | null;
  claimable: boolean;
  assignee: { id: string } | null;
  assignees?: { id: string }[];
  requestorName: string | null;
  requestorEmail: string | null;
}): WorkFormValues {
  const people = item.assignees && item.assignees.length > 0
    ? item.assignees
    : (item.assignee ? [item.assignee] : []);
  return {
    title: item.title,
    detail: item.detail,
    explanation: item.explanation || '',
    referenceUrl: item.referenceUrl || '',
    timingKind: item.timingKind,
    dueOn: item.dueOn || '',
    projectId: item.project?.id || '',
    claimable: item.claimable,
    assigneeIds: people.map((person) => person.id),
    requestorName: item.requestorName || '',
    requestorEmail: item.requestorEmail || '',
  };
}

function personName(person: WorkFormPerson | null) {
  if (!person) return 'Unassigned';
  return person.name || person.email;
}

function assigneeLabel(people: WorkFormPerson[], ids: string[], emptyLabel: string) {
  const chosen = people.filter((person) => ids.includes(person.id));
  if (chosen.length === 0) return emptyLabel;
  if (chosen.length === 1) return personName(chosen[0]);
  if (chosen.length === 2) return `${personName(chosen[0])}, ${personName(chosen[1])}`;
  return `${chosen.length} people`;
}

export function AssigneeField({
  people,
  value,
  onChange,
  emptyLabel,
}: {
  people: WorkFormPerson[];
  value: string[];
  onChange: (ids: string[]) => void;
  emptyLabel: string;
}) {
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? people.filter((person) => `${personName(person)} ${person.email}`.toLowerCase().includes(needle))
    : people;

  useEffect(() => {
    function close(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  function toggle(id: string) {
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  }

  return (
    <div className="relative mt-1" ref={box}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-left text-sm min-h-[44px]"
      >
        <span>{assigneeLabel(people, value, emptyLabel)}</span>
        <span aria-hidden className="text-gray-400">▾</span>
      </button>
      {open && (
        <div className="absolute z-20 mt-1 w-full rounded-md border border-gray-200 bg-white shadow-lg">
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a person"
            className="w-full border-b border-gray-200 px-3 py-2 text-sm min-h-[44px]"
          />
          <ul id={listId} role="listbox" aria-multiselectable="true" className="max-h-60 overflow-y-auto py-1">
            <li role="option" aria-selected={value.length === 0}>
              <button
                type="button"
                onClick={() => {
                  onChange([]);
                  setOpen(false);
                }}
                className="w-full px-3 py-2 min-h-[44px] text-left text-sm text-gray-900 hover:bg-gray-50"
              >
                {emptyLabel}
              </button>
            </li>
            {shown.map((person) => {
              const on = value.includes(person.id);
              return (
                <li key={person.id} role="option" aria-selected={on}>
                  <button
                    type="button"
                    onClick={() => toggle(person.id)}
                    className="flex w-full items-center gap-2 px-3 py-2 min-h-[44px] text-left text-sm text-gray-900 hover:bg-gray-50"
                  >
                    <input type="checkbox" readOnly checked={on} tabIndex={-1} className="h-4 w-4 rounded border-gray-300" />
                    {personName(person)}
                  </button>
                </li>
              );
            })}
            {shown.length === 0 && (
              <li className="px-3 py-3 text-sm text-gray-500">No one matches.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export function WorkItemForm({
  editing,
  form,
  onChange,
  saving,
  onSubmit,
  onCancel,
  projects,
  teammates,
  requestOnly = false,
}: {
  editing: boolean;
  form: WorkFormValues;
  onChange: (form: WorkFormValues) => void;
  saving: boolean;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
  projects: { id: string; name: string }[];
  teammates: WorkFormPerson[];
  requestOnly?: boolean;
}) {
  const needsDate = form.timingKind === 'DEADLINE' || form.timingKind === 'PROJECT_DATE';

  return (
    <form id="work-form" onSubmit={onSubmit} className="bg-white rounded-lg shadow p-6 space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">{editing ? 'Edit work' : requestOnly ? 'Add request' : 'Add work'}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block md:col-span-2">
          <span className="text-sm font-medium text-gray-700">Title</span>
          <input
            required
            value={form.title}
            onChange={(event) => onChange({ ...form, title: event.target.value })}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="block md:col-span-2">
          <span className="text-sm font-medium text-gray-700">Detail</span>
          <textarea
            required
            rows={3}
            value={form.detail}
            onChange={(event) => onChange({ ...form, detail: event.target.value })}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="block md:col-span-2">
          <span className="text-sm font-medium text-gray-700">Explanation</span>
          <textarea
            rows={2}
            value={form.explanation}
            onChange={(event) => onChange({ ...form, explanation: event.target.value })}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Reference link</span>
          <input
            type="url"
            value={form.referenceUrl}
            onChange={(event) => onChange({ ...form, referenceUrl: event.target.value })}
            placeholder="https://"
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Timing</span>
          <select
            value={form.timingKind}
            disabled={form.timingKind === 'PROCESS' || form.timingKind === 'CREW_REQUEST'}
            onChange={(event) => onChange({ ...form, timingKind: event.target.value })}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white disabled:bg-gray-100"
          >
            <option value="DEADLINE">Deadline</option>
            <option value="NONE">No deadline</option>
            <option value="PROJECT_DATE">Date on a project</option>
            <option value="MONTHLY">Monthly</option>
            <option value="YEARLY">Yearly</option>
            {form.timingKind === 'CREW_REQUEST' && <option value="CREW_REQUEST">Crew request</option>}
            {form.timingKind === 'PROCESS' && <option value="PROCESS">Process</option>}
          </select>
        </label>
        {needsDate && (
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Date</span>
            <input
              required
              type="date"
              value={form.dueOn}
              onChange={(event) => onChange({ ...form, dueOn: event.target.value })}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
            />
          </label>
        )}
        <label className="block">
          <span className="text-sm font-medium text-gray-700">
            Project{form.timingKind === 'PROJECT_DATE' ? '' : ' (optional)'}
          </span>
          <select
            required={form.timingKind === 'PROJECT_DATE'}
            value={form.projectId}
            onChange={(event) => onChange({ ...form, projectId: event.target.value })}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white"
          >
            <option value="">None</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </label>
        {requestOnly ? null : (
          <>
        <div className="block">
          <span className="text-sm font-medium text-gray-700">Assign to</span>
          <AssigneeField
            people={teammates}
            value={form.assigneeIds}
            onChange={(assigneeIds) => onChange({ ...form, assigneeIds })}
            emptyLabel="Unassigned"
          />
        </div>
        <label className="flex items-center gap-2 min-h-[44px] text-sm text-gray-800">
          <input
            type="checkbox"
            checked={form.claimable}
            onChange={(event) => onChange({ ...form, claimable: event.target.checked })}
          />
          Claimable by anyone in this construction group
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Requestor name</span>
          <input
            value={form.requestorName}
            onChange={(event) => onChange({ ...form, requestorName: event.target.value })}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Requestor email</span>
          <input
            type="email"
            value={form.requestorEmail}
            onChange={(event) => onChange({ ...form, requestorEmail: event.target.value })}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
          </>
        )}
      </div>
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 min-h-[44px] rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? 'Saving…' : editing ? 'Save changes' : requestOnly ? 'Send request' : 'Save work'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 min-h-[44px] rounded-md border border-gray-300 text-sm font-medium text-gray-700"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
