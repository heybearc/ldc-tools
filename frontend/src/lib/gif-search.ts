const GIF_HOSTS = new Set(['gifjif.com', 'www.gifjif.com']);

export type GifChoice = {
  id: string;
  title: string;
  preview: string;
  file: string;
};

export function gifFileUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !GIF_HOSTS.has(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function parseGifSearch(payload: unknown): GifChoice[] {
  const items = payload && typeof payload === 'object' && Array.isArray((payload as { items?: unknown }).items)
    ? (payload as { items: unknown[] }).items
    : [];
  const choices: GifChoice[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const row = item as { id?: unknown; title?: unknown; media?: { gif?: unknown; webp?: unknown } };
    const file = typeof row.media?.gif === 'string' ? gifFileUrl(row.media.gif) : null;
    const previewSource = typeof row.media?.webp === 'string' ? row.media.webp : row.media?.gif;
    const preview = typeof previewSource === 'string' ? gifFileUrl(previewSource) : null;
    if (!file || !preview || (typeof row.id !== 'string' && typeof row.id !== 'number')) continue;
    choices.push({
      id: String(row.id),
      title: typeof row.title === 'string' && row.title.trim() ? row.title.trim() : 'GIF',
      preview,
      file,
    });
  }
  return choices.slice(0, 16);
}
