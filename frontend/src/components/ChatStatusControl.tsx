'use client';

import { useState } from 'react';

export type ChatPresence = {
  choice: string;
  choiceLabel?: string;
  state: string;
  label: string;
  message: string | null;
};

const CHOICES = [
  ['AUTO', 'Automatic'],
  ['AVAILABLE', 'Available'],
  ['AWAY', 'Away'],
  ['BUSY', 'Busy'],
  ['DO_NOT_DISTURB', 'Do not disturb'],
  ['BE_RIGHT_BACK', 'Be right back'],
  ['OFFLINE', 'Appear offline'],
] as const;

export function presenceDotClass(state: string | undefined) {
  if (state === 'AVAILABLE') return 'bg-green-500';
  if (state === 'WORKING') return 'bg-teal-700';
  if (state === 'AWAY' || state === 'BE_RIGHT_BACK') return 'bg-amber-500';
  if (state === 'BUSY' || state === 'DO_NOT_DISTURB') return 'bg-red-600';
  return 'bg-slate-300';
}

export function ChatStatusControl({
  self,
  onChange,
}: {
  self: ChatPresence | null;
  onChange: (next: ChatPresence) => void;
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(self?.choice || 'AUTO');
  const [message, setMessage] = useState(self?.message || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function show() {
    setChoice(self?.choice || 'AUTO');
    setMessage(self?.message || '');
    setError('');
    setOpen(true);
  }

  async function save() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/v1/chat/presence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choice, message }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof body.error === 'string' ? body.error : 'Could not save your status');
        return;
      }
      onChange(body as ChatPresence);
      setOpen(false);
    } catch {
      setError('Could not save your status');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={show}
        className="flex min-h-[44px] items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        <span className={`inline-block h-2.5 w-2.5 rounded-full ${presenceDotClass(self?.state)}`} />
        {self?.label || 'Offline'}
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-2 w-80 rounded-lg border border-slate-200 bg-white p-4 shadow-lg">
          <p className="text-sm font-semibold text-slate-900">Your status</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Automatic and Available show Working while a task you started is still open. Away starts after you leave, then Offline. Busy, Do not disturb, and Be right back stay until you change them. Do not disturb holds chat alerts.
          </p>
          {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {CHOICES.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setChoice(id)}
                className={`min-h-[36px] rounded-md border px-2 text-sm ${choice === id ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-200 text-slate-800'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="mt-3 block text-xs font-medium text-slate-600">
            Status note
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={80}
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 min-h-[44px]"
            />
          </label>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => void save()} disabled={busy} className="min-h-[44px] rounded-md bg-blue-800 px-3 text-sm font-medium text-white">
              {busy ? 'Saving…' : 'Save status'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] px-3 text-sm font-medium text-blue-800">
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
