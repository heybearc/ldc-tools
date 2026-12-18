'use client';

import React, { useEffect, useState } from 'react';
import { Mail, CheckCircle, AlertCircle, Send } from 'lucide-react';

type MailStatus = {
  configured: boolean;
  gatewayUrl: string;
  fromEmail: string;
  fromName: string;
  replyTo: string;
};

export default function EmailConfigurationPage() {
  const [config, setConfig] = useState<MailStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [testEmail, setTestEmail] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch('/api/v1/admin/email/config');
        const data = await response.json();
        if (data.success) setConfig(data.config);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const sendTest = async () => {
    setTesting(true);
    setStatus(null);
    try {
      const response = await fetch('/api/v1/admin/email/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testEmail }),
      });
      const data = await response.json();
      setStatus({
        type: data.success ? 'success' : 'error',
        message: data.message || 'Test email failed',
      });
    } catch (error) {
      setStatus({ type: 'error', message: 'Failed to send test email' });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return <div className="p-6">Loading email configuration...</div>;
  }

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Mail className="h-6 w-6 text-blue-600" />
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Email Configuration</h1>
          <p className="text-gray-600">LDC Tools sends mail through Cloudigan Mail.</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 space-y-2">
        <p className="flex items-center gap-2 text-sm">
          {config?.configured ? <CheckCircle className="h-4 w-4 text-green-600" /> : <AlertCircle className="h-4 w-4 text-amber-600" />}
          {config?.configured ? 'Cloudigan Mail is ready' : 'Cloudigan Mail is not configured on this server'}
        </p>
        <p className="text-sm text-gray-600">Gateway: {config?.gatewayUrl}</p>
        <p className="text-sm text-gray-600">From: {config?.fromName} &lt;{config?.fromEmail}&gt;</p>
        <p className="text-sm text-gray-600">Reply-To: {config?.replyTo}</p>
        <p className="text-sm text-gray-500">Replies go to the LDC Tools shared mailbox. Gmail app passwords are no longer used.</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6 space-y-3">
        <label className="block text-sm font-medium text-gray-700">Send a test email</label>
        <input
          type="email"
          value={testEmail}
          onChange={(event) => setTestEmail(event.target.value)}
          className="w-full border rounded-md px-3 py-2"
          placeholder="you@example.com"
        />
        <button
          onClick={sendTest}
          disabled={testing || !testEmail || !config?.configured}
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md disabled:bg-gray-400"
        >
          <Send className="h-4 w-4" />
          {testing ? 'Sending...' : 'Send Test Email'}
        </button>
        {status && (
          <p className={status.type === 'success' ? 'text-green-700 text-sm' : 'text-red-700 text-sm'}>
            {status.message}
          </p>
        )}
      </div>
    </div>
  );
}
