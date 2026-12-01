import { canEmailAddress } from '@/lib/reachable-email';

export interface CrewRequestRow {
  importKey: string | null;
  importStamp: string | null;
  title: string;
  detail: string;
  requestorName: string | null;
  requestorEmail: string | null;
}

export function canonicalCompletionTime(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return excelSerialToStamp(value);
  const text = String(value ?? '').trim();
  if (!text) return null;
  if (/^\d+(?:\.\d+)?$/.test(text) && Number(text) > 20000) return excelSerialToStamp(Number(text));
  const us = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([AaPp][Mm]))?)?$/);
  if (us) {
    let year = Number(us[3]);
    if (year < 100) year += 2000;
    let hour = us[4] ? Number(us[4]) : 0;
    const ampm = us[7]?.toLowerCase();
    if (ampm === 'pm' && hour < 12) hour += 12;
    if (ampm === 'am' && hour === 12) hour = 0;
    const month = String(us[1]).padStart(2, '0');
    const day = String(us[2]).padStart(2, '0');
    const minute = us[5] || '00';
    const second = String(us[6] || '00').padStart(2, '0');
    return `${year}-${month}-${day}T${String(hour).padStart(2, '0')}:${minute}:${second}`;
  }
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!iso) return null;
  return `${iso[1]}-${iso[2]}-${iso[3]}T${iso[4]}:${iso[5]}:${iso[6] || '00'}`;
}

function excelSerialToStamp(serial: number): string {
  const utc = new Date(Date.UTC(1899, 11, 30) + Math.round(serial * 86400000));
  const part = (value: number) => String(value).padStart(2, '0');
  return `${utc.getUTCFullYear()}-${part(utc.getUTCMonth() + 1)}-${part(utc.getUTCDate())}T${part(utc.getUTCHours())}:${part(utc.getUTCMinutes())}:${part(utc.getUTCSeconds())}`;
}

export interface CrewRequestParseResult {
  rows: CrewRequestRow[];
  skipped: number;
  error: string | null;
}

const REQUIRED_HEADERS = ['choose an action', 'volunteer name', 'your name', 'your email'];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function rawCell(row: Record<string, unknown>, header: string): unknown {
  const key = Object.keys(row).find((item) => item.trim().toLowerCase() === header);
  if (!key) return '';
  return row[key];
}

function cell(row: Record<string, unknown>, header: string): string {
  const value = rawCell(row, header);
  if (value == null) return '';
  return String(value).trim();
}

function hasFormHeaders(row: Record<string, unknown>): boolean {
  const keys = new Set(Object.keys(row).map((item) => item.trim().toLowerCase()));
  return REQUIRED_HEADERS.every((header) => keys.has(header));
}

export function parseCrewRequestRows(rows: Record<string, unknown>[]): CrewRequestParseResult {
  if (rows.length === 0) {
    return { rows: [], skipped: 0, error: 'The spreadsheet has no responses' };
  }
  if (!hasFormHeaders(rows[0])) {
    return {
      rows: [],
      skipped: 0,
      error: 'This file is not the crew update form. It needs Choose an Action, Volunteer Name, Your Name, and Your Email.',
    };
  }

  const seen = new Set<string>();
  const parsed: CrewRequestRow[] = [];
  let skipped = 0;

  for (const row of rows) {
    const action = cell(row, 'choose an action');
    const volunteer = cell(row, 'volunteer name');
    if (!action && !volunteer) {
      skipped += 1;
      continue;
    }

    const id = cell(row, 'id');
    const importStamp = canonicalCompletionTime(rawCell(row, 'completion time'));
    const importKey = importStamp ? `crew-form-time:${importStamp}` : (id ? `crew-form:${id}` : null);
    if (importKey && seen.has(importKey)) {
      skipped += 1;
      continue;
    }
    if (importKey) seen.add(importKey);

    const requestorName = cell(row, 'your name') || null;
    const rawEmail = cell(row, 'your email');
    const requestorEmail = EMAIL.test(rawEmail) && canEmailAddress(rawEmail) ? rawEmail : null;
    const baId = cell(row, 'volunteer ba id (if known)');
    const crew = cell(row, 'crew name');
    const project = cell(row, 'project roster name');
    const comments = cell(row, 'questions or comments');
    const titleSource = volunteer ? `${action || 'Crew request'}: ${volunteer}` : action;
    const title = titleSource.slice(0, 200);
    const lines = [
      volunteer ? `Volunteer: ${volunteer}` : '',
      baId ? `BA ID: ${baId}` : '',
      crew ? `Crew: ${crew}` : '',
      project ? `Project roster: ${project}` : '',
      !requestorEmail && rawEmail ? `Requestor email: ${rawEmail}` : '',
      comments ? `Comments: ${comments}` : '',
    ].filter(Boolean);

    parsed.push({
      importKey,
      importStamp,
      title,
      detail: lines.join('\n') || title,
      requestorName,
      requestorEmail,
    });
  }

  if (parsed.length === 0) {
    return { rows: [], skipped, error: 'No crew requests were found in that spreadsheet' };
  }

  return { rows: parsed, skipped, error: null };
}
