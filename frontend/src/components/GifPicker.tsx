'use client';

import { useEffect, useState } from 'react';

type GifChoice = { id: string; title: string; preview: string; file: string };

export function GifPicker({
  onPick,
  onClose,
}: {
  onPick: (dataUrl: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [gifs, setGifs] = useState<GifChoice[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const q = query.trim();
      if (!q) {
        setGifs([]);
        setError('');
        return;
      }
      setBusy(true);
      setError('');
      fetch(`/api/v1/chat/gifs?q=${encodeURIComponent(q)}`, { cache: 'no-store' })
        .then(async (response) => {
          const body = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(body.error || 'GIF search is unavailable');
          setGifs(body.gifs || []);
        })
        .catch((err: Error) => {
          setGifs([]);
          setError(err.message || 'GIF search is unavailable');
        })
        .finally(() => setBusy(false));
    }, 250);
    return () => window.clearTimeout(handle);
  }, [query]);

  async function choose(gif: GifChoice) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/v1/chat/gifs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: gif.file }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || typeof body.image !== 'string') {
        setError(body.error || 'That GIF could not be loaded');
        return;
      }
      onPick(body.image);
      onClose();
    } catch {
      setError('That GIF could not be loaded');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="absolute bottom-12 left-0 z-20 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <label className="block text-xs font-medium text-slate-600">
        Search GIFs
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="thanks, welcome, applause"
          className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900"
        />
      </label>
      {error ? <p className="mt-2 text-xs text-red-700">{error}</p> : null}
      {busy && gifs.length === 0 ? <p className="mt-2 text-xs text-slate-500">Searching…</p> : null}
      {!busy && query.trim() && gifs.length === 0 && !error ? (
        <p className="mt-2 text-xs text-slate-500">No GIFs match.</p>
      ) : null}
      <div className="mt-2 grid max-h-64 grid-cols-3 gap-2 overflow-y-auto">
        {gifs.map((gif) => (
          <button key={gif.id} type="button" onClick={() => void choose(gif)} className="overflow-hidden rounded-md border border-slate-200" title={gif.title}>
            <img src={gif.preview} alt={gif.title} className="h-20 w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
