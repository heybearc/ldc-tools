const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_BYTES = 1_500_000;

export interface StoredImage {
  mimeType: string;
  fileData: string;
}

export function parseImageDataUrl(value: string): { ok: true; image: StoredImage } | { ok: false; error: string } {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(value.trim());
  if (!match) return { ok: false, error: 'Use a PNG, JPEG, WEBP, or GIF' };
  const mimeType = match[1].toLowerCase();
  if (!ALLOWED.has(mimeType)) return { ok: false, error: 'Use a PNG, JPEG, WEBP, or GIF' };
  const fileData = match[2].replace(/\s/g, '');
  const bytes = Math.floor((fileData.length * 3) / 4) - (fileData.endsWith('==') ? 2 : fileData.endsWith('=') ? 1 : 0);
  if (bytes > MAX_BYTES) return { ok: false, error: 'That picture is larger than 1.5 MB' };
  if (!fileData) return { ok: false, error: 'That picture is empty' };
  return { ok: true, image: { mimeType, fileData } };
}

export function imageDataUrl(image: StoredImage) {
  return `data:${image.mimeType};base64,${image.fileData}`;
}
