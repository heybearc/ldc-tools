import { canEmailAddress } from '@/lib/reachable-email';
import { cadenceLabel, type ProcessCadence, type ProcessCustomUnit } from '@/lib/processes';

export const WORK_TIMING_KINDS = ['DEADLINE', 'PROJECT_DATE', 'MONTHLY', 'YEARLY', 'PROCESS', 'CREW_REQUEST', 'NONE'] as const;
export type WorkTimingKind = (typeof WORK_TIMING_KINDS)[number];

export const PERSONNEL_ROLE_CODES = ['PC', 'PCA', 'PC-Support', 'PC_SUPPORT'] as const;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface WorkItemInput {
  title: string;
  detail: string;
  explanation: string | null;
  referenceUrl: string | null;
  timingKind: WorkTimingKind;
  dueOn: string | null;
  projectId: string | null;
  claimable: boolean;
  assigneeId: string | null;
  assigneeIds: string[];
  requestorName: string | null;
  requestorEmail: string | null;
}

export function isPersonnelRole(role: string): boolean {
  return (PERSONNEL_ROLE_CODES as readonly string[]).includes(role);
}

export function formatCalendarDate(value: string | null | undefined): string {
  if (!value) return '';
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return '';
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

export function timingLabel(
  kind: WorkTimingKind,
  dueOn: string | null,
  projectName: string | null,
  cadence?: ProcessCadence | null,
  schedule?: string | null,
  customEvery?: number | null,
  customUnit?: ProcessCustomUnit | null,
): string {
  if (kind === 'MONTHLY') return 'Monthly';
  if (kind === 'YEARLY') return 'Yearly';
  if (kind === 'PROCESS') {
    const base = schedule || (cadence ? cadenceLabel(cadence, customEvery, customUnit) : 'Process');
    return projectName ? `${base} · ${projectName}` : base;
  }
  if (kind === 'CREW_REQUEST') return 'Crew request';
  if (kind === 'NONE') return 'No deadline';
  const date = formatCalendarDate(dueOn);
  if (kind === 'PROJECT_DATE') {
    return [date ? `Due ${date}` : '', projectName].filter(Boolean).join(' · ');
  }
  return date ? `Due ${date}` : '';
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function optionalText(value: unknown): string | null {
  const text = cleanText(value);
  return text || null;
}

export function validateWorkItemInput(body: Record<string, unknown>): { ok: true; value: WorkItemInput } | { ok: false; error: string } {
  const title = cleanText(body.title);
  const detail = cleanText(body.detail);
  if (!title) return { ok: false, error: 'Title is required' };
  if (!detail) return { ok: false, error: 'Detail is required' };
  if (title.length > 200) return { ok: false, error: 'Title is too long' };

  const timingKind = body.timingKind;
  if (typeof timingKind !== 'string' || !(WORK_TIMING_KINDS as readonly string[]).includes(timingKind)) {
    return { ok: false, error: 'Choose a deadline, no deadline, a project date, or a monthly or yearly repeat' };
  }

  const dueOn = optionalText(body.dueOn);
  if ((timingKind === 'DEADLINE' || timingKind === 'PROJECT_DATE') && !dueOn) {
    return { ok: false, error: 'A date is required' };
  }
  if (timingKind === 'PROCESS' && dueOn) {
    return { ok: false, error: 'A process step does not take a date' };
  }
  if (timingKind === 'CREW_REQUEST' && dueOn) {
    return { ok: false, error: 'A crew request does not take a date' };
  }
  if (dueOn && !/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) {
    return { ok: false, error: 'Use a calendar date' };
  }

  const projectId = optionalText(body.projectId);
  if (timingKind === 'PROJECT_DATE' && !projectId) {
    return { ok: false, error: 'A project date needs a project' };
  }

  const referenceUrl = optionalText(body.referenceUrl);
  if (referenceUrl) {
    try {
      const url = new URL(referenceUrl);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return { ok: false, error: 'The reference link must be a web address' };
      }
    } catch {
      return { ok: false, error: 'The reference link must be a web address' };
    }
  }

  const requestorEmail = optionalText(body.requestorEmail);
  if (requestorEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requestorEmail)) {
    return { ok: false, error: 'Requestor email is not valid' };
  }
  if (requestorEmail && !canEmailAddress(requestorEmail)) {
    return { ok: false, error: 'That email address cannot receive mail from here' };
  }

  const fromList = Array.isArray(body.assigneeIds)
    ? body.assigneeIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
    : [];
  const assigneeIds = Array.from(new Set(fromList.length > 0 ? fromList : [optionalText(body.assigneeId)].filter((id): id is string => Boolean(id))));

  return {
    ok: true,
    value: {
      title,
      detail,
      explanation: optionalText(body.explanation),
      referenceUrl,
      timingKind: timingKind as WorkTimingKind,
      dueOn: timingKind === 'MONTHLY' || timingKind === 'YEARLY' || timingKind === 'PROCESS' || timingKind === 'CREW_REQUEST' || timingKind === 'NONE' ? null : dueOn,
      projectId,
      claimable: body.claimable === true,
      assigneeId: assigneeIds[0] || null,
      assigneeIds,
      requestorName: optionalText(body.requestorName),
      requestorEmail,
    },
  };
}

export function dueOnDate(value: string | null): Date | null {
  if (!value) return null;
  return new Date(`${value}T00:00:00.000Z`);
}

export function calendarToday(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isOverdue(dueOn: string | null | undefined, today = calendarToday()): boolean {
  if (!dueOn || !/^\d{4}-\d{2}-\d{2}/.test(dueOn)) return false;
  return dueOn.slice(0, 10) < today;
}

export function completionEmailOff(item: { requestorEmail?: string | null; notifyRequestor?: boolean }): boolean {
  return Boolean(item.requestorEmail) && item.notifyRequestor === false;
}
