const PICTURE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

function acceptPicture(value: string): { ok: true } | { ok: false; error: string } {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(value.trim());
  if (!match || !PICTURE_TYPES.has(match[1].toLowerCase())) return { ok: false, error: 'Use a PNG, JPEG, WEBP, or GIF' };
  const fileData = match[2].replace(/\s/g, '');
  const bytes = Math.floor((fileData.length * 3) / 4);
  if (!fileData || bytes > 1_500_000) return { ok: false, error: 'That picture is larger than 1.5 MB' };
  return { ok: true };
}

export const PROCESS_APPLIES_TO = ['TEAM', 'PROJECT'] as const;
export type ProcessAppliesTo = (typeof PROCESS_APPLIES_TO)[number];

export const PROCESS_CADENCES = ['ONCE', 'DAILY', 'WEEKLY', 'BIWEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY', 'CUSTOM'] as const;
export type ProcessCadence = (typeof PROCESS_CADENCES)[number];

export const PROCESS_CUSTOM_UNITS = ['DAY', 'WEEK', 'MONTH'] as const;
export type ProcessCustomUnit = (typeof PROCESS_CUSTOM_UNITS)[number];

export const PROCESS_STATUSES = ['DRAFT', 'PUBLISHED'] as const;
export type ProcessTemplateStatus = (typeof PROCESS_STATUSES)[number];

export const CADENCE_OPTIONS: Array<{ value: ProcessCadence; label: string }> = [
  { value: 'ONCE', label: 'One time' },
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' },
  { value: 'BIWEEKLY', label: 'Every two weeks' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'QUARTERLY', label: 'Quarterly' },
  { value: 'YEARLY', label: 'Yearly' },
  { value: 'CUSTOM', label: 'Custom' },
];

export interface StepImageInput {
  id: string | null;
  dataUrl: string | null;
}

export interface ProcessStepInput {
  title: string;
  detail: string;
  explanation: string | null;
  referenceUrl: string | null;
  referenceLabel: string | null;
  images: StepImageInput[];
}

export interface ProcessTemplateInput {
  name: string;
  purpose: string | null;
  appliesTo: ProcessAppliesTo;
  cadence: ProcessCadence;
  customEvery: number | null;
  customUnit: ProcessCustomUnit | null;
  dueRule: string | null;
  steps: ProcessStepInput[];
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function optionalText(value: unknown): string | null {
  const text = cleanText(value);
  return text || null;
}

function referenceUrl(value: unknown): { ok: true; value: string | null } | { ok: false; error: string } {
  const text = optionalText(value);
  if (!text) return { ok: true, value: null };
  try {
    const url = new URL(text);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { ok: false, error: 'The reference link must be a web address' };
    }
  } catch {
    return { ok: false, error: 'The reference link must be a web address' };
  }
  return { ok: true, value: text };
}

function referenceLabel(value: unknown): { ok: true; value: string | null } | { ok: false; error: string } {
  const text = optionalText(value);
  if (!text) return { ok: true, value: null };
  if (text.length > 80) return { ok: false, error: 'The link text is too long' };
  return { ok: true, value: text };
}

export function referenceLinkText(label: string | null | undefined): string {
  const text = typeof label === 'string' ? label.trim() : '';
  return text || 'Reference';
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
const ORDINALS: Record<string, string> = {
  '1': 'first',
  '2': 'second',
  '3': 'third',
  '4': 'fourth',
  '-1': 'last',
};

function dayOrdinal(day: number) {
  const mod = day % 100;
  if (mod >= 11 && mod <= 13) return `${day}th`;
  if (day % 10 === 1) return `${day}st`;
  if (day % 10 === 2) return `${day}nd`;
  if (day % 10 === 3) return `${day}rd`;
  return `${day}th`;
}

export function encodeDueRule(input: {
  kind: 'none' | 'day' | 'last-day' | 'weekday';
  day: string;
  nth: string;
  weekday: string;
}): string | null {
  if (input.kind === 'none') return null;
  if (input.kind === 'last-day') return 'last-day';
  if (input.kind === 'day') {
    const day = Number(input.day);
    if (!Number.isInteger(day) || day < 1 || day > 31) return null;
    return `day:${day}`;
  }
  if (!['1', '2', '3', '4', '-1'].includes(input.nth) || !/^[1-7]$/.test(input.weekday)) return null;
  return `nth:${input.nth}:${input.weekday}`;
}

export function decodeDueRule(rule: string | null | undefined) {
  const empty = { kind: 'none' as const, day: '1', nth: '1', weekday: '1' };
  if (!rule) return empty;
  if (rule === 'last-day') return { ...empty, kind: 'last-day' as const };
  const day = /^day:(\d{1,2})$/.exec(rule);
  if (day) return { ...empty, kind: 'day' as const, day: String(Number(day[1])) };
  const nth = /^nth:(-1|[1-4]):([1-7])$/.exec(rule);
  if (nth) return { kind: 'weekday' as const, day: '1', nth: nth[1], weekday: nth[2] };
  return empty;
}

export function dueOnLabel(rule: string | null | undefined): string {
  if (!rule) return '';
  if (rule === 'last-day') return 'the last day of the month';
  const day = /^day:(\d{1,2})$/.exec(rule);
  if (day) {
    const number = Number(day[1]);
    if (!Number.isInteger(number) || number < 1 || number > 31) return '';
    return `the ${dayOrdinal(number)} of the month`;
  }
  const nth = /^nth:(-1|[1-4]):([1-7])$/.exec(rule);
  if (!nth) return '';
  const place = ORDINALS[nth[1]];
  const weekday = WEEKDAYS[Number(nth[2]) - 1];
  if (!place || !weekday) return '';
  return `the ${place} ${weekday}`;
}

export function cadenceLabel(
  cadence: ProcessCadence,
  customEvery?: number | null,
  customUnit?: ProcessCustomUnit | null,
  dueRule?: string | null,
): string {
  let base = 'Custom';
  if (cadence === 'ONCE') base = 'One time';
  else if (cadence === 'DAILY') base = 'Daily';
  else if (cadence === 'WEEKLY') base = 'Weekly';
  else if (cadence === 'BIWEEKLY') base = 'Every two weeks';
  else if (cadence === 'MONTHLY') base = 'Monthly';
  else if (cadence === 'QUARTERLY') base = 'Quarterly';
  else if (cadence === 'YEARLY') base = 'Yearly';
  else if (customEvery && customUnit) {
    const names = customEvery === 1
      ? { DAY: 'day', WEEK: 'week', MONTH: 'month' }
      : { DAY: 'days', WEEK: 'weeks', MONTH: 'months' };
    base = `Every ${customEvery} ${names[customUnit]}`;
  }
  const when = dueOnLabel(dueRule);
  return when ? `${base}, on ${when}` : base;
}

export function scheduleLabel(
  appliesTo: ProcessAppliesTo,
  cadence: ProcessCadence,
  customEvery?: number | null,
  customUnit?: ProcessCustomUnit | null,
  dueRule?: string | null,
): string {
  const place = appliesTo === 'PROJECT' ? 'Project' : 'Standalone';
  return `${place} · ${cadenceLabel(cadence, customEvery, customUnit, dueRule)}`;
}

export function taskInstructions(detail: string, explanation: string | null): string {
  const primary = detail.trim();
  const extra = (explanation || '').trim();
  if (!extra || extra === primary) return primary;
  return primary ? `${primary}\n${extra}` : extra;
}

export function placementForTemplate(
  template: { appliesTo: ProcessAppliesTo; cadence: ProcessCadence; status?: ProcessTemplateStatus },
  projectId: string | null,
): { ok: true; projectId: string | null; cadence: ProcessCadence } | { ok: false; error: string } {
  if (template.status && template.status !== 'PUBLISHED') {
    return { ok: false, error: 'Publish this process before using it' };
  }
  if (template.appliesTo === 'TEAM') {
    if (projectId) return { ok: false, error: 'A standalone process is not tied to a project' };
    return { ok: true, projectId: null, cadence: template.cadence };
  }
  if (!projectId) return { ok: false, error: 'Choose a project for this process' };
  return { ok: true, projectId, cadence: template.cadence };
}

export function validateProcessTemplate(body: Record<string, unknown>): { ok: true; value: ProcessTemplateInput } | { ok: false; error: string } {
  const name = cleanText(body.name);
  if (!name) return { ok: false, error: 'Name is required' };
  if (name.length > 200) return { ok: false, error: 'Name is too long' };

  const purpose = optionalText(body.purpose);
  if (purpose && purpose.length > 2000) return { ok: false, error: 'Purpose is too long' };

  const appliesRaw = cleanText(body.appliesTo) || 'TEAM';
  if (!PROCESS_APPLIES_TO.includes(appliesRaw as ProcessAppliesTo)) {
    return { ok: false, error: 'Choose standalone or project' };
  }
  const appliesTo = appliesRaw as ProcessAppliesTo;

  const cadenceRaw = cleanText(body.cadence) || 'ONCE';
  if (!PROCESS_CADENCES.includes(cadenceRaw as ProcessCadence)) {
    return { ok: false, error: 'Choose how often this process runs' };
  }
  const cadence = cadenceRaw as ProcessCadence;

  let customEvery: number | null = null;
  let customUnit: ProcessCustomUnit | null = null;
  if (cadence === 'CUSTOM') {
    const every = typeof body.customEvery === 'number' ? body.customEvery : Number(cleanText(body.customEvery));
    if (!Number.isInteger(every) || every < 1 || every > 365) {
      return { ok: false, error: 'A custom repeat is a whole number from 1 to 365' };
    }
    const unit = cleanText(body.customUnit);
    if (!PROCESS_CUSTOM_UNITS.includes(unit as ProcessCustomUnit)) {
      return { ok: false, error: 'Choose days, weeks, or months for a custom repeat' };
    }
    customEvery = every;
    customUnit = unit as ProcessCustomUnit;
  }

  let dueRule: string | null = null;
  if (cadence === 'CUSTOM' && customUnit === 'MONTH') {
    const rule = cleanText(body.dueRule);
    if (rule && !dueOnLabel(rule)) {
      return { ok: false, error: 'Choose the first of the month, the last day, or a weekday such as the first Monday' };
    }
    dueRule = rule || null;
  }

  if (!Array.isArray(body.steps) || body.steps.length === 0) {
    return { ok: false, error: 'Add at least one task' };
  }

  const steps: ProcessStepInput[] = [];
  for (const raw of body.steps) {
    if (!raw || typeof raw !== 'object') return { ok: false, error: 'Each task needs a title' };
    const step = raw as Record<string, unknown>;
    const title = cleanText(step.title);
    const detail = cleanText(step.detail) || cleanText(step.instructions);
    if (!title) return { ok: false, error: 'Each task needs a title' };
    if (title.length > 200) return { ok: false, error: 'A task title is too long' };
    if (detail.length > 4000) return { ok: false, error: 'Task instructions are too long' };
    const link = referenceUrl(step.referenceUrl);
    if (!link.ok) return link;
    const label = referenceLabel(step.referenceLabel);
    if (!label.ok) return label;
    const images = step.images == null ? [] : step.images;
    if (!Array.isArray(images)) return { ok: false, error: 'A screenshot on a task could not be read' };
    if (images.length > 4) return { ok: false, error: 'A task can have up to 4 screenshots' };
    const pictureRefs: StepImageInput[] = [];
    for (const picture of images) {
      if (!picture || typeof picture !== 'object') return { ok: false, error: 'A screenshot on a task could not be read' };
      const record = picture as Record<string, unknown>;
      const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim() : null;
      const dataUrl = typeof record.dataUrl === 'string' && record.dataUrl.trim() ? record.dataUrl.trim() : null;
      if (!id && !dataUrl) return { ok: false, error: 'A screenshot on a task could not be read' };
      if (dataUrl) {
        const parsed = acceptPicture(dataUrl);
        if (!parsed.ok) return parsed;
      }
      pictureRefs.push({ id, dataUrl });
    }
    steps.push({
      title,
      detail,
      explanation: optionalText(step.explanation),
      referenceUrl: link.value,
      referenceLabel: link.value ? label.value : null,
      images: pictureRefs,
    });
  }

  return { ok: true, value: { name, purpose, appliesTo, cadence, customEvery, customUnit, dueRule, steps } };
}

export function processTemplateJson(template: {
  id: string;
  name: string;
  purpose: string | null;
  appliesTo: ProcessAppliesTo;
  cadence: ProcessCadence;
  customEvery: number | null;
  customUnit: ProcessCustomUnit | null;
  dueRule?: string | null;
  status: ProcessTemplateStatus;
  publishedAt: Date | null;
  createdAt: Date;
  steps: Array<{
    id: string;
    title: string;
    detail: string;
    explanation: string | null;
    referenceUrl: string | null;
    referenceLabel?: string | null;
    images?: Array<{ id: string }>;
  }>;
}) {
  return {
    id: template.id,
    name: template.name,
    purpose: template.purpose,
    appliesTo: template.appliesTo,
    cadence: template.cadence,
    customEvery: template.customEvery,
    customUnit: template.customUnit,
    dueRule: template.dueRule || null,
    status: template.status,
    publishedAt: template.publishedAt ? template.publishedAt.toISOString() : null,
    createdAt: template.createdAt.toISOString(),
    steps: template.steps.map((step) => ({
      id: step.id,
      title: step.title,
      detail: step.detail,
      explanation: step.explanation,
      referenceUrl: step.referenceUrl,
      referenceLabel: step.referenceLabel || null,
      images: (step.images || []).map((image) => ({ id: image.id })),
    })),
  };
}
