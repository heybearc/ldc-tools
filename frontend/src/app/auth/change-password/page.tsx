'use client';

import { FormEvent, useState } from 'react';
import { signIn, signOut, useSession } from 'next-auth/react';

export default function ChangePasswordPage() {
  const { data: session } = useSession();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/v1/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || 'Could not save that password');
        setSaving(false);
        return;
      }
      const signedIn = await signIn('credentials', {
        email: session?.user?.email,
        password,
        redirect: false,
      });
      if (signedIn?.error) {
        window.location.href = '/auth/signin';
        return;
      }
      window.location.href = '/';
    } catch {
      setError('Could not save that password');
      setSaving(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-xl">
      <div className="bg-[#1e3a8a] px-8 pb-6 pt-8 text-center text-white">
        <h1 className="text-3xl font-bold">Choose a password</h1>
        <p className="mt-2 text-sm text-blue-100">
          The password you were given is temporary. Choose a new one to continue.
        </p>
      </div>
      <form onSubmit={submit} className="space-y-4 px-8 py-8">
        <label className="block text-sm font-medium text-gray-700">
          New password
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Confirm password
          <input
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-md bg-blue-700 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save password'}
        </button>
        <button
          type="button"
          className="w-full text-sm text-gray-600 underline"
          onClick={() => void signOut({ callbackUrl: '/auth/signin' })}
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
