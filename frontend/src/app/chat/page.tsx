'use client';

import { ClipboardEvent, FormEvent, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { pastedChatText, splitChatLinks } from '@/lib/chat-links';
import { formatChatWhen } from '@/lib/chat-time';
import { userError } from '@/lib/user-error';
import { currentScrollY, keepScroll } from '@/lib/keep-scroll';
import AnnouncementBanner from '@/components/AnnouncementBanner';
import { ChatComposerTools, readPicture } from '@/components/ChatComposerTools';
import { ChatStatusControl, presenceDotClass, type ChatPresence } from '@/components/ChatStatusControl';

interface Person {
  id: string;
  name: string | null;
  email: string;
  presence?: ChatPresence | null;
}

interface Channel {
  id: string;
  kind: 'TEAM' | 'DIRECT';
  title: string;
  otherUserId: string | null;
  presence?: ChatPresence | null;
  unread: number;
  archived?: boolean;
  latest: { body: string; createdAt: string; authorName: string } | null;
}

interface ManagedArchive {
  channelId: string;
  kind: 'TEAM' | 'DIRECT';
  title: string;
  canOpen: boolean;
  latest: { body: string; createdAt: string; authorName: string } | null;
  archives: Array<{ userId: string; name: string | null; email: string; archivedAt: string }>;
}

interface ChatReceipt {
  deliveredAt: string;
  seenAt: string | null;
  seenCount: number;
  audienceCount: number;
}

interface Message {
  id: string;
  body: string;
  imageId?: string | null;
  createdAt: string;
  mine: boolean;
  author: Person;
  receipt?: ChatReceipt | null;
}

function personName(person: { name: string | null; email: string }) {
  return person.name || person.email;
}

function initials(label: string) {
  const parts = label.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  const letters = parts.map((part) => part[0]?.toUpperCase() || '').join('');
  return letters || '•';
}

function MessageBody({ body, mine }: { body: string; mine: boolean }) {
  return (
    <p className="whitespace-pre-wrap break-words">
      {splitChatLinks(body).map((part, index) => part.href ? (
        <a
          key={index}
          href={part.href}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline break-all ${mine ? 'text-white' : 'text-blue-700'}`}
        >
          {part.text}
        </a>
      ) : (
        <span key={index}>{part.text}</span>
      ))}
    </p>
  );
}

function formatWhen(iso: string) {
  return formatChatWhen(iso);
}

function receiptLine(receipt: ChatReceipt) {
  const delivered = `Delivered ${formatWhen(receipt.deliveredAt)}`;
  if (!receipt.seenAt || receipt.seenCount === 0) return delivered;
  const who = receipt.audienceCount > 1 ? `Seen by ${receipt.seenCount}` : 'Seen';
  return `${delivered} · ${who} ${formatWhen(receipt.seenAt)}`;
}

function mergeReceipts(current: Message[], receipts: Array<{ id: string; receipt: ChatReceipt | null }>) {
  if (receipts.length === 0) return current;
  const map = new Map(receipts.map((item) => [item.id, item.receipt]));
  let changed = false;
  const next = current.map((message) => {
    if (!map.has(message.id)) return message;
    const receipt = map.get(message.id) || null;
    if (message.receipt?.seenAt === receipt?.seenAt && message.receipt?.seenCount === receipt?.seenCount) return message;
    changed = true;
    return { ...message, receipt };
  });
  return changed ? next : current;
}

function publishUnread(channels: Channel[]) {
  const total = channels.reduce((sum, channel) => sum + (channel.archived ? 0 : channel.unread), 0);
  window.dispatchEvent(new CustomEvent('ldc-chat-unread', { detail: total }));
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

export default function ChatPage() {
  return (
    <Suspense fallback={<p className="text-gray-500">Loading chat…</p>}>
      <ChatScreen />
    </Suspense>
  );
}

function ChatScreen() {
  const params = useSearchParams();
  const requested = params.get('channel');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [managed, setManaged] = useState<ManagedArchive[]>([]);
  const [teammates, setTeammates] = useState<Person[]>([]);
  const [self, setSelf] = useState<ChatPresence | null>(null);
  const [vapid, setVapid] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(requested);
  const [rowMenu, setRowMenu] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [picture, setPicture] = useState<string | null>(null);
  const draftBox = useRef<HTMLTextAreaElement>(null);
  const [personQuery, setPersonQuery] = useState('');
  const [listQuery, setListQuery] = useState('');
  const [newChatOpen, setNewChatOpen] = useState(false);
  const peopleBox = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [notificationsOn, setNotificationsOn] = useState(false);
  const [sending, setSending] = useState(false);
  const thread = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const newest = useRef<string | null>(null);
  const messageRequest = useRef(0);
  const holdUnread = useRef<string | null>(null);
  const readGeneration = useRef(0);

  const loadChannels = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/chat', { cache: 'no-store' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not load chat'));
        return;
      }
      const nextChannels: Channel[] = body.channels || [];
      setChannels(nextChannels);
      setCanManage(Boolean(body.canManage));
      publishUnread(nextChannels);
      setTeammates(body.teammates || []);
      setSelf(body.self || null);
      setVapid(body.vapidPublicKey || null);
      const wide = window.matchMedia('(min-width: 768px)').matches;
      setSelectedId((current) => current || (wide ? body.channels?.[0]?.id || null : null));
    } catch {
      setError(userError(0, '', 'Could not load chat'));
    }
  }, []);

  const loadMessages = useCallback(async (channelId: string, after?: string | null) => {
    const requestId = messageRequest.current;
    const place = after ? currentScrollY() : null;
    const query = after ? `?after=${encodeURIComponent(after)}` : '';
    let response: Response;
    try {
      response = await fetch(`/api/v1/chat/channels/${channelId}/messages${query}`, { cache: 'no-store' });
    } catch {
      if (requestId === messageRequest.current) setError(userError(0, '', 'Could not load messages'));
      return;
    }
    const body = await response.json().catch(() => ({}));
    if (requestId !== messageRequest.current) return;
    if (!response.ok) {
      setError(userError(response.status, body.error, 'Could not load messages'));
      return;
    }
    const incoming: Message[] = body.messages || [];
    const receipts: Array<{ id: string; receipt: ChatReceipt | null }> = body.receipts || [];
    setMessages((current) => {
      let next = current;
      if (!after) {
        const same = current.length === incoming.length && current.every((message, index) => (
          message.id === incoming[index]?.id
          && message.receipt?.seenAt === incoming[index]?.receipt?.seenAt
          && message.receipt?.seenCount === incoming[index]?.receipt?.seenCount
        ));
        next = same ? current : incoming;
      } else {
        const seen = new Set(current.map((message) => message.id));
        const added = incoming.filter((message) => !seen.has(message.id));
        next = added.length === 0 ? current : [...current, ...added];
      }
      return mergeReceipts(next, receipts);
    });
    if (requestId !== messageRequest.current) return;
    if (incoming.length > 0) newest.current = incoming[incoming.length - 1].createdAt;
    if (place != null) keepScroll(place);
    if (holdUnread.current === channelId) return;
    const generation = readGeneration.current;
    const readResponse = await fetch(`/api/v1/chat/channels/${channelId}/read`, { method: 'POST' });
    if (holdUnread.current === channelId || generation !== readGeneration.current) {
      if (holdUnread.current === channelId) {
        await fetch(`/api/v1/chat/channels/${channelId}/read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ unread: true }),
        });
      }
      return;
    }
    if (!readResponse.ok || requestId !== messageRequest.current) return;
    setChannels((current) => {
      const channel = current.find((item) => item.id === channelId);
      if (!channel || channel.unread === 0) return current;
      const next = current.map((item) => item.id === channelId ? { ...item, unread: 0 } : item);
      publishUnread(next);
      return next;
    });
  }, []);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  useEffect(() => {
    if (!showArchive || !canManage) return;
    let cancelled = false;
    async function loadArchive() {
      try {
        const response = await fetch('/api/v1/chat/archive', { cache: 'no-store' });
        const body = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok) {
          setError(userError(response.status, body.error, 'Could not load the archive'));
          return;
        }
        setManaged(body.archives || []);
      } catch {
        if (!cancelled) setError(userError(0, '', 'Could not load the archive'));
      }
    }
    void loadArchive();
    return () => {
      cancelled = true;
    };
  }, [showArchive, canManage, channels]);

  useEffect(() => {
    let cancelled = false;
    async function checkSubscription() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
      try {
        const registration = await navigator.serviceWorker.getRegistration('/sw.js');
        const subscription = await registration?.pushManager.getSubscription();
        if (!cancelled && subscription) {
          setNotificationsOn(true);
          setNotice('Notifications are on for this browser.');
        }
      } catch {
        // Leave the button on "Turn on" when the browser cannot report a subscription.
      }
    }
    checkSubscription();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    messageRequest.current += 1;
    newest.current = null;
    stickToBottom.current = true;
    setMessages([]);
    loadMessages(selectedId);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') loadMessages(selectedId, newest.current);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [selectedId, loadMessages]);

  useEffect(() => {
    const pane = thread.current;
    if (!pane || !stickToBottom.current) return;
    pane.scrollTop = pane.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const box = draftBox.current;
    if (!box) return;
    box.style.height = '0px';
    box.style.height = `${Math.min(box.scrollHeight, 128)}px`;
  }, [draft]);

  function insertPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const image = Array.from(event.clipboardData.files).find((file) => file.type.startsWith('image/'));
    if (image) {
      event.preventDefault();
      readPicture(image).then(setPicture).catch((err: Error) => setError(err.message));
      return;
    }
    const next = pastedChatText({
      plain: event.clipboardData.getData('text/plain'),
      html: event.clipboardData.getData('text/html'),
      uriList: event.clipboardData.getData('text/uri-list'),
    });
    if (next == null) return;
    event.preventDefault();
    const box = event.currentTarget;
    const start = box.selectionStart ?? box.value.length;
    const end = box.selectionEnd ?? box.value.length;
    const value = `${box.value.slice(0, start)}${next}${box.value.slice(end)}`;
    setDraft(value);
    requestAnimationFrame(() => {
      const cursor = start + next.length;
      draftBox.current?.setSelectionRange(cursor, cursor);
    });
  }

  function insertEmoji(emoji: string) {
    const box = draftBox.current;
    if (!box) {
      setDraft((current) => `${current}${emoji}`);
      return;
    }
    const start = box.selectionStart ?? box.value.length;
    const end = box.selectionEnd ?? box.value.length;
    const value = `${box.value.slice(0, start)}${emoji}${box.value.slice(end)}`;
    setDraft(value);
    requestAnimationFrame(() => {
      const cursor = start + emoji.length;
      draftBox.current?.focus();
      draftBox.current?.setSelectionRange(cursor, cursor);
    });
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!selectedId || (!draft.trim() && !picture)) return;
    setSending(true);
    setError('');
    try {
      const response = await fetch(`/api/v1/chat/channels/${selectedId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: draft.trim(), image: picture }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not send the message'));
        return;
      }
      setDraft('');
      setPicture(null);
      setMessages((current) => current.some((message) => message.id === body.id) ? current : [...current, body]);
      newest.current = body.createdAt;
      loadChannels();
    } finally {
      setSending(false);
    }
  }

  function openChannel(channelId: string) {
    if (holdUnread.current === channelId) holdUnread.current = null;
    setSelectedId(channelId);
  }

  async function setReadState(channelId: string, unread: boolean) {
    setError('');
    readGeneration.current += 1;
    const previousHold = holdUnread.current;
    holdUnread.current = unread ? channelId : (previousHold === channelId ? null : previousHold);
    try {
      const response = await fetch(`/api/v1/chat/channels/${channelId}/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unread }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        holdUnread.current = previousHold;
        setError(userError(response.status, body.error, 'Could not update the chat'));
        return;
      }
      if (unread && selectedId === channelId) setSelectedId(null);
      setChannels((current) => {
        const next = current.map((channel) => (
          channel.id === channelId ? { ...channel, unread: Number(body.unread) || 0 } : channel
        ));
        publishUnread(next);
        return next;
      });
    } catch {
      holdUnread.current = previousHold;
      setError(userError(0, '', 'Could not update the chat'));
    }
  }

  async function archiveChannel(channelId: string) {
    setError('');
    try {
      const response = await fetch(`/api/v1/chat/channels/${channelId}/archive`, { method: 'POST' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not archive the chat'));
        return;
      }
      if (!showArchive && selectedId === channelId) setSelectedId(null);
      await loadChannels();
    } catch {
      setError(userError(0, '', 'Could not archive the chat'));
    }
  }

  async function restoreChannel(channelId: string, userId?: string) {
    setError('');
    try {
      const response = await fetch(`/api/v1/chat/channels/${channelId}/archive`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userId ? { userId } : {}),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not restore the chat'));
        return;
      }
      await loadChannels();
    } catch {
      setError(userError(0, '', 'Could not restore the chat'));
    }
  }

  async function deleteChannel(channel: { id: string; title: string; kind: string }) {
    const message = channel.kind === 'TEAM'
      ? `Delete ${channel.title} for everyone? The room comes back empty.`
      : `Delete ${channel.title} for everyone? Messages cannot be recovered.`;
    if (!window.confirm(message)) return;
    setError('');
    try {
      const response = await fetch(`/api/v1/chat/channels/${channel.id}`, { method: 'DELETE' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(userError(response.status, body.error, 'Could not delete the chat'));
        return;
      }
      if (selectedId === channel.id) setSelectedId(null);
      await loadChannels();
    } catch {
      setError(userError(0, '', 'Could not delete the chat'));
    }
  }

  async function openDirect(userId: string) {
    setError('');
    const response = await fetch('/api/v1/chat/direct', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(userError(response.status, body.error, 'Could not open the chat'));
      return;
    }
    setPersonQuery('');
    setNewChatOpen(false);
    setShowArchive(false);
    await loadChannels();
    setSelectedId(body.id);
  }

  async function enableNotifications() {
    setNotice('');
    setError('');
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        setError('This browser cannot show notifications.');
        return;
      }
      if (!vapid) {
        setError('Notifications are not ready yet.');
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setError('Notification permission was not granted.');
        return;
      }
      await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      const registration = await navigator.serviceWorker.ready;
      if (!registration.active) {
        setError('Notifications did not start. Refresh the page and try again.');
        return;
      }
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapid) as BufferSource,
      });
      const json = subscription.toJSON();
      const response = await fetch('/api/v1/chat/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(json),
      });
      if (!response.ok) {
        const body = await response.json();
        setError(userError(response.status, body.error, 'Could not turn on notifications'));
        return;
      }
      setNotificationsOn(true);
      setNotice('Notifications are on for this browser.');
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(message.includes('Service Worker') || message.includes('push service')
        ? 'Notifications did not start. Refresh the page and try again.'
        : (message || userError(0, '', 'Could not turn on notifications')));
    }
  }

  async function disableNotifications() {
    setNotice('');
    setError('');
    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw.js');
      const subscription = await registration?.pushManager.getSubscription();
      const endpoint = subscription?.endpoint || '';
      if (subscription) await subscription.unsubscribe();
      if (endpoint) {
        const response = await fetch('/api/v1/chat/push/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint }),
        });
        if (!response.ok) {
          const body = await response.json();
          setError(userError(response.status, body.error, 'Could not turn off notifications'));
          return;
        }
      }
      setNotificationsOn(false);
      setNotice('Notifications are off for this browser.');
    } catch (err) {
      setError(err instanceof Error ? err.message : userError(0, '', 'Could not turn off notifications'));
    }
  }

  useEffect(() => {
    if (!newChatOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setNewChatOpen(false);
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [newChatOpen]);

  const selected = channels.find((channel) => channel.id === selectedId) || null;
  const needle = personQuery.trim().toLowerCase();
  const shownTeammates = needle
    ? teammates.filter((person) => `${personName(person)} ${person.email}`.toLowerCase().includes(needle))
    : [];
  const listNeedle = listQuery.trim().toLowerCase();
  const archivedUnread = channels.reduce((sum, channel) => sum + (channel.archived ? channel.unread : 0), 0);
  const visibleChannels = [...channels]
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'TEAM' ? -1 : 1;
      const at = a.latest?.createdAt || '';
      const bt = b.latest?.createdAt || '';
      return bt.localeCompare(at) || a.title.localeCompare(b.title);
    })
    .filter((channel) => (showArchive ? Boolean(channel.archived) : !channel.archived))
    .filter((channel) => (
      !listNeedle || `${channel.title} ${channel.latest?.body || ''}`.toLowerCase().includes(listNeedle)
    ));
  const manageArchive = showArchive && canManage;
  const shownManaged = managed.filter((item) => (
    !listNeedle || `${item.title} ${item.latest?.body || ''} ${item.archives.map((entry) => entry.name || entry.email).join(' ')}`.toLowerCase().includes(listNeedle)
  ));

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">Chat</h1>
          <p className="truncate text-xs text-slate-500">Personnel team</p>
        </div>
        <ChatStatusControl self={self} onChange={setSelf} />
        <button
          type="button"
          onClick={notificationsOn ? disableNotifications : enableNotifications}
          className="shrink-0 rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px]"
        >
          {notificationsOn ? 'Turn off' : 'Turn on notifications'}
        </button>
      </header>
      {error && <p className="border-b border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p className="border-b border-emerald-100 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{notice}</p>}
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] md:grid-cols-[300px_minmax(0,1fr)]">
        <aside className={`${selectedId ? 'hidden md:flex' : 'flex'} min-h-0 flex-col border-slate-200 bg-slate-50 md:border-r`}>
          <div ref={peopleBox} className="border-b border-slate-200 p-3">
            <div className="flex items-center gap-2">
              <input
                value={listQuery}
                onChange={(event) => setListQuery(event.target.value)}
                placeholder="Search conversations"
                aria-label="Search conversations"
                className="min-h-[44px] w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="button"
                aria-expanded={newChatOpen}
                onClick={() => {
                  setNewChatOpen((open) => !open);
                  setPersonQuery('');
                }}
                className="min-h-[44px] shrink-0 rounded-md bg-slate-900 px-3 text-sm font-medium text-white hover:bg-slate-800"
              >
                New chat
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowArchive((open) => !open)}
              className="mt-2 min-h-[44px] text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              {showArchive ? 'Active chats' : `Archive${archivedUnread > 0 ? ` (${archivedUnread} unread)` : ''}`}
            </button>
            {newChatOpen && (
              <div className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                <label className="block text-xs font-medium text-slate-600">
                  Search
                  <input
                    autoFocus
                    value={personQuery}
                    onChange={(event) => setPersonQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') setNewChatOpen(false);
                      if (event.key === 'Enter' && shownTeammates.length === 1) {
                        event.preventDefault();
                        void openDirect(shownTeammates[0].id);
                      }
                    }}
                    placeholder="Name or email"
                    aria-label="Search people"
                    className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 min-h-[44px]"
                  />
                </label>
                {needle && (
                  <ul className="max-h-48 overflow-y-auto rounded-md border border-slate-200">
                    {shownTeammates.map((person) => (
                      <li key={person.id}>
                        <button
                          type="button"
                          onClick={() => void openDirect(person.id)}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-900 hover:bg-slate-50 min-h-[44px]"
                        >
                          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                            {initials(personName(person))}
                            <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${presenceDotClass(person.presence?.state)}`} />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{personName(person)}</span>
                            {person.name && <span className="block truncate text-xs text-slate-500">{person.email}</span>}
                          </span>
                        </button>
                      </li>
                    ))}
                    {shownTeammates.length === 0 && (
                      <li className="px-3 py-3 text-sm text-slate-500">No one matches.</li>
                    )}
                  </ul>
                )}
                <label className="block text-xs font-medium text-slate-600">
                  Or choose a person
                  <select
                    aria-label="Choose a person"
                    value=""
                    onChange={(event) => {
                      const userId = event.target.value;
                      if (userId) void openDirect(userId);
                    }}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 min-h-[44px]"
                  >
                    <option value="">Select a person</option>
                    {teammates.map((person) => (
                      <option key={person.id} value={person.id}>{personName(person)}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {manageArchive && shownManaged.map((item) => (
              <li key={item.channelId} className="border-b border-slate-100 bg-white px-3 py-2">
                <div className="flex items-start justify-between gap-2">
                  {item.canOpen ? (
                    <button type="button" onClick={() => openChannel(item.channelId)} className="min-w-0 flex-1 py-1 text-left">
                      <span className="block truncate text-sm font-semibold text-slate-900">{item.title}</span>
                      <span className="block truncate text-xs text-slate-500">{item.latest?.body || (item.kind === 'TEAM' ? 'Personnel team' : 'Direct message')}</span>
                    </button>
                  ) : (
                    <div className="min-w-0 flex-1 py-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">{item.title}</span>
                      <span className="block text-xs text-slate-500">Direct message</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => void deleteChannel({ id: item.channelId, title: item.title, kind: item.kind })}
                    className="min-h-[44px] shrink-0 text-[11px] font-medium text-red-700 hover:text-red-900"
                  >
                    Delete
                  </button>
                </div>
                <ul className="mt-1">
                  {item.archives.map((entry) => (
                    <li key={entry.userId} className="flex items-center justify-between gap-2 py-1">
                      <span className="truncate text-xs text-slate-500">
                        Archived by {entry.name || entry.email} · {formatWhen(entry.archivedAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void restoreChannel(item.channelId, entry.userId)}
                        className="min-h-[44px] shrink-0 text-[11px] font-medium text-slate-600 hover:text-slate-900"
                      >
                        Restore
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
            {!manageArchive && visibleChannels.map((channel) => (
              <li key={channel.id} className="border-b border-slate-100">
                <div className="flex items-stretch">
                  <button
                    type="button"
                    onClick={() => openChannel(channel.id)}
                    className={`flex min-h-[64px] flex-1 items-center gap-3 px-3 py-2 text-left ${selectedId === channel.id ? 'bg-white' : 'hover:bg-white/70'}`}
                  >
                    <span className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${channel.kind === 'TEAM' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                      {channel.kind === 'TEAM' ? 'All' : initials(channel.title)}
                      {channel.presence ? <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${presenceDotClass(channel.presence.state)}`} /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-slate-900">{channel.title}</span>
                        {channel.latest && (
                          <span className="shrink-0 text-[11px] text-slate-400">{formatWhen(channel.latest.createdAt)}</span>
                        )}
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-slate-500">
                          {channel.latest?.body || (channel.kind === 'TEAM' ? 'Personnel team' : 'No messages yet')}
                        </span>
                        {channel.unread > 0 && (
                          <span className="inline-flex min-w-[1.25rem] shrink-0 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-semibold text-white">
                            {channel.unread}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                  <div className="relative flex items-center pr-2">
                    <button
                      type="button"
                      aria-label={`Chat actions for ${channel.title}`}
                      onClick={() => setRowMenu((current) => current === channel.id ? null : channel.id)}
                      className="min-h-[44px] min-w-[44px] rounded-md text-lg text-slate-500 hover:bg-white"
                    >
                      ···
                    </button>
                    {rowMenu === channel.id && (
                      <div className="absolute right-2 top-10 z-10 w-36 rounded-md border border-slate-200 bg-white py-1 shadow-lg">
                        <button type="button" onClick={() => { setRowMenu(null); void setReadState(channel.id, channel.unread === 0); }} className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                          {channel.unread > 0 ? 'Mark read' : 'Mark unread'}
                        </button>
                        <button type="button" onClick={() => { setRowMenu(null); void (channel.archived ? restoreChannel(channel.id) : archiveChannel(channel.id)); }} className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                          {channel.archived ? 'Restore' : 'Archive'}
                        </button>
                        {canManage && (
                          <button type="button" onClick={() => { setRowMenu(null); void deleteChannel(channel); }} className="block w-full px-3 py-2 text-left text-sm text-red-700 hover:bg-slate-50">
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
            {((manageArchive && shownManaged.length === 0) || (!manageArchive && visibleChannels.length === 0)) && (
              <li className="px-4 py-8 text-center text-sm text-slate-500">
                {listNeedle ? 'No conversations match.' : showArchive ? 'No archived chats.' : 'No conversations yet.'}
              </li>
            )}
          </ul>
        </aside>
        <section className={`${selectedId ? 'flex' : 'hidden md:flex'} min-h-0 flex-col overflow-hidden bg-white`}>
          <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="min-h-[44px] text-sm font-medium text-blue-700 md:hidden"
            >
              Chats
            </button>
            {selected && (
              <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${selected.kind === 'TEAM' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                {selected.kind === 'TEAM' ? 'All' : initials(selected.title)}
                {selected.presence ? <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${presenceDotClass(selected.presence.state)}`} /> : null}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-900">{selected?.title || 'Chat'}</span>
              <span className="block text-xs font-normal text-slate-500">
                {selected?.kind === 'TEAM' ? 'Personnel team' : selected?.presence ? `${selected.presence.label}${selected.presence.message ? ` · ${selected.presence.message}` : ''}` : selected ? 'Direct message' : 'Choose a conversation'}
              </span>
            </span>
            {selected && (
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => void (selected.archived ? restoreChannel(selected.id) : archiveChannel(selected.id))}
                  className="min-h-[44px] px-2 text-sm font-medium text-slate-700 hover:text-slate-900"
                >
                  {selected.archived ? 'Restore' : 'Archive'}
                </button>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => void deleteChannel(selected)}
                    className="min-h-[44px] px-2 text-sm font-medium text-red-700"
                  >
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>
          <div
            ref={thread}
            onScroll={() => {
              const pane = thread.current;
              if (!pane) return;
              stickToBottom.current = pane.scrollHeight - pane.scrollTop - pane.clientHeight < 80;
            }}
            className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50/60 px-4 py-4"
          >
            <AnnouncementBanner />
            {!selected && (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <p className="text-base font-semibold text-slate-800">Choose a conversation</p>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  Open a chat on the left, or start a new one with someone on the Personnel team.
                </p>
              </div>
            )}
            {selected && messages.length === 0 && (
              <p className="pt-8 text-center text-sm text-slate-400">No messages yet.</p>
            )}
            {messages.map((message) => (
              <article key={message.id} className={`flex max-w-[78%] flex-col ${message.mine ? 'ml-auto items-end' : 'items-start'}`}>
                {!message.mine && <p className="mb-1 px-1 text-xs font-medium text-slate-500">{personName(message.author)}</p>}
                <div className={`rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${message.mine ? 'rounded-br-md bg-blue-600 text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-900'}`}>
                  {message.imageId ? (
                    <img
                      src={`/api/v1/chat-images/${message.imageId}`}
                      alt="GIF"
                      className="mb-1 max-h-48 max-w-full rounded-lg"
                    />
                  ) : null}
                  {message.body ? <MessageBody body={message.body} mine={message.mine} /> : null}
                </div>
                <time className="mt-1 px-1 text-[11px] text-slate-400" dateTime={message.createdAt}>{formatWhen(message.createdAt)}</time>
                {message.mine && message.receipt ? (
                  <p className="mt-0.5 px-1 text-[11px] text-slate-400">{receiptLine(message.receipt)}</p>
                ) : null}
              </article>
            ))}
            <div />
          </div>
          <form onSubmit={send} className="shrink-0 border-t border-slate-200 bg-white p-3">
            {picture && (
              <div className="mb-2 flex items-end gap-2">
                <img src={picture} alt="GIF to send" className="h-16 rounded border border-slate-200" />
                <button type="button" className="text-sm text-slate-600 underline" onClick={() => setPicture(null)}>Remove</button>
              </div>
            )}
            <div className="flex items-end gap-2">
            <ChatComposerTools disabled={!selectedId} onEmoji={insertEmoji} onImage={setPicture} />
            <textarea
              ref={draftBox}
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onPaste={insertPaste}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={selected ? `Message ${selected.title}` : 'Choose a chat'}
              disabled={!selectedId}
              className="max-h-32 min-h-[44px] flex-1 resize-none rounded-3xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !selectedId || (!draft.trim() && !picture)}
              className="min-h-[44px] rounded-full bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Send
            </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
