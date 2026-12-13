const ALLOWED = new Map<string, string>([
  ['application/pdf', 'pdf'],
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/gif', 'gif'],
  ['image/webp', 'webp'],
  ['text/plain', 'txt'],
  ['text/csv', 'csv'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx'],
  ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'xlsx'],
]);

export const REFERENCE_FILE_MAX_BYTES = 5_000_000;

export function storedReferencePath(id: string) {
  return `/api/v1/reference-files/${id}`;
}

export function storedReferenceId(url: string) {
  const match = /^\/api\/v1\/reference-files\/([a-z0-9]+)$/i.exec(url.trim());
  return match ? match[1] : null;
}

export function parseReferenceUpload(input: {
  fileName: string;
  dataUrl: string;
}): { ok: true; fileName: string; mimeType: string; fileData: string } | { ok: false; error: string } {
  const match = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(input.dataUrl.trim());
  if (!match) return { ok: false, error: 'Choose a PDF, picture, spreadsheet, or text file' };
  const mimeType = match[1].toLowerCase();
  if (!ALLOWED.has(mimeType)) return { ok: false, error: 'Use a PDF, picture, Word document, spreadsheet, or text file' };
  const fileData = match[2].replace(/\s/g, '');
  const bytes = Math.floor((fileData.length * 3) / 4) - (fileData.endsWith('==') ? 2 : fileData.endsWith('=') ? 1 : 0);
  if (!fileData || bytes <= 0) return { ok: false, error: 'That file is empty' };
  if (bytes > REFERENCE_FILE_MAX_BYTES) return { ok: false, error: 'That file is larger than 5 MB' };
  const cleaned = input.fileName.replace(/[/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  const fileName = cleaned || `reference.${ALLOWED.get(mimeType)}`;
  return { ok: true, fileName, mimeType, fileData };
}
