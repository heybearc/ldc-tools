import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  Image,
  Keyboard,
  type KeyboardEvent,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { ChatStatusButton } from '@/components/ChatStatusButton';
import { GifSearch } from '@/components/GifSearch';
import { useScreenMenu } from '@/components/ScreenMenu';
import { ApiError, apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { publishChatUnread, unreadTotal } from '@/lib/chat-badge';
import { splitChatLinks } from '@/lib/chat-links';
import { formatChatWhen, receiptLine } from '@/lib/chat-time';
import { presenceColor, type ChatPresence } from '@/lib/presence';
import { setAppBadge } from '@/lib/push';
import { useWideLayout } from '@/lib/useWideLayout';

type Person = { id: string; name: string | null; email: string; presence?: ChatPresence | null };
type Channel = {
  id: string;
  kind?: 'TEAM' | 'DIRECT';
  title: string;
  unread: number;
  archived?: boolean;
  presence?: ChatPresence | null;
  latest: { body: string; createdAt?: string } | null;
};
type ManagedArchive = {
  channelId: string;
  kind: 'TEAM' | 'DIRECT';
  title: string;
  canOpen: boolean;
  latest: { body: string } | null;
  archives: Array<{ userId: string; name: string | null; email: string; archivedAt: string }>;
};
type ChatReceipt = {
  deliveredAt: string;
  seenAt: string | null;
  seenCount: number;
  audienceCount: number;
};
type Message = {
  id: string;
  body: string;
  imageId?: string | null;
  createdAt?: string;
  mine: boolean;
  author: Person;
  receipt?: ChatReceipt | null;
};

const EMOJI = ['😀', '😂', '👍', '👏', '🙏', '✅', '🔥', '🎉', '👀', '🛠️', '🏗️', '📷'];

function personName(person: Person) {
  return person.name || person.email;
}

function ChatPicture({ apiBase, token, imageId }: { apiBase: string; token: string | null; imageId: string }) {
  const [uri, setUri] = useState('');
  useEffect(() => {
    if (!token) return;
    let cancel = false;
    apiRequest<{ dataUrl: string }>(apiBase, `/api/v1/mobile/chat-images/${imageId}`, { token, action: 'Could not load the picture' })
      .then((body) => {
        if (!cancel) setUri(body.dataUrl);
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, [apiBase, token, imageId]);
  if (!uri) return null;
  return <Image source={{ uri }} style={styles.chatImage} resizeMode="cover" />;
}

export function ChatPane() {
  const { apiBase, token, signOut } = useAuth();
  const wide = useWideLayout();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [self, setSelf] = useState<ChatPresence | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [managed, setManaged] = useState<ManagedArchive[]>([]);
  const [teammates, setTeammates] = useState<Person[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [blocked, setBlocked] = useState<Person[]>([]);
  const [draft, setDraft] = useState('');
  const [picture, setPicture] = useState<string | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [personQuery, setPersonQuery] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [keyboardInset, setKeyboardInset] = useState(0);
  const newest = useRef<string | null>(null);
  const messageRequest = useRef(0);
  const holdUnread = useRef<string | null>(null);
  const readGeneration = useRef(0);
  const listRef = useRef<FlatList<Message>>(null);
  const stickToEnd = useRef(true);
  const screenRef = useRef<View>(null);
  const keyboardInsetRef = useRef(0);
  useScreenMenu([
    { label: 'New chat', onPress: () => setPickerOpen(true) },
    { label: showArchive ? 'Active chats' : 'Archive', onPress: () => setShowArchive((open) => !open) },
  ]);

  const fail = useCallback(async (err: unknown, fallback: string) => {
    if (err instanceof ApiError && err.status === 401) {
      await signOut();
      return;
    }
    setError(err instanceof Error ? err.message : fallback);
  }, [signOut]);

  const loadChannels = useCallback(async () => {
    if (!token) return;
    try {
      const body = await apiRequest<{ channels: Channel[]; teammates: Person[]; canManage?: boolean; self?: ChatPresence | null }>(apiBase, '/api/v1/mobile/chat', {
        token,
        action: 'Could not load chat',
      });
      const nextChannels = body.channels || [];
      setChannels(nextChannels);
      setSelf(body.self || null);
      setCanManage(Boolean(body.canManage));
      const total = unreadTotal(nextChannels.filter((channel) => !channel.archived));
      publishChatUnread(total);
      void setAppBadge(total);
      setTeammates(body.teammates || []);
      const blocks = await apiRequest<{ blocks: Person[] }>(apiBase, '/api/v1/mobile/chat/blocks', {
        token,
        action: 'Could not load blocked people',
      });
      setBlocked(blocks.blocks || []);
    } catch (err) {
      await fail(err, 'Could not load chat. Try again in a moment.');
    }
  }, [apiBase, token, fail]);

  const loadMessages = useCallback(async (channelId: string, after?: string | null) => {
    if (!token) return;
    const requestId = messageRequest.current;
    const query = after ? `?after=${encodeURIComponent(after)}` : '';
    try {
      const body = await apiRequest<{ messages: Message[]; receipts?: Array<{ id: string; receipt: ChatReceipt | null }> }>(
        apiBase,
        `/api/v1/mobile/chat/channels/${channelId}/messages${query}`,
        { token, action: 'Could not load messages' },
      );
      if (requestId !== messageRequest.current) return;
      const incoming = body.messages || [];
      const receipts = (body as { receipts?: Array<{ id: string; receipt: ChatReceipt | null }> }).receipts || [];
      setMessages((current) => {
        let next = current;
        if (!after) {
          const same = current.length === incoming.length && current.every((message, index) => (
            message.id === incoming[index]?.id
            && message.receipt?.seenAt === incoming[index]?.receipt?.seenAt
          ));
          next = same ? current : incoming;
        } else {
          const seen = new Set(current.map((message) => message.id));
          const added = incoming.filter((message) => !seen.has(message.id));
          next = added.length === 0 ? current : [...current, ...added];
        }
        if (receipts.length === 0) return next;
        const map = new Map(receipts.map((item) => [item.id, item.receipt]));
        let changed = false;
        const merged = next.map((message) => {
          if (!map.has(message.id)) return message;
          const receipt = map.get(message.id) || null;
          if (message.receipt?.seenAt === receipt?.seenAt && message.receipt?.seenCount === receipt?.seenCount) return message;
          changed = true;
          return { ...message, receipt };
        });
        return changed ? merged : next;
      });
      if (requestId !== messageRequest.current) return;
      if (incoming.length > 0) newest.current = incoming[incoming.length - 1].createdAt || null;
      if (holdUnread.current === channelId) return;
      const generation = readGeneration.current;
      await apiRequest(apiBase, `/api/v1/mobile/chat/channels/${channelId}/read`, {
        method: 'POST',
        token,
        action: 'Could not update the chat',
      });
      if (holdUnread.current === channelId || generation !== readGeneration.current) {
        if (holdUnread.current === channelId) {
          await apiRequest(apiBase, `/api/v1/mobile/chat/channels/${channelId}/read`, {
            method: 'POST',
            token,
            body: { unread: true },
            action: 'Could not update the chat',
          });
        }
        return;
      }
      if (requestId !== messageRequest.current) return;
      setChannels((current) => {
        const next = current.map((channel) => channel.id === channelId ? { ...channel, unread: 0 } : channel);
        const total = unreadTotal(next.filter((channel) => !channel.archived));
        publishChatUnread(total);
        void setAppBadge(total);
        return next;
      });
    } catch (err) {
      if (requestId !== messageRequest.current) return;
      await fail(err, 'Could not load messages. Try again in a moment.');
    }
  }, [apiBase, token, fail]);

  useFocusEffect(useCallback(() => {
    void loadChannels();
  }, [loadChannels]));

  useEffect(() => {
    if (!appActive) return;
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void loadChannels();
    }, 20000);
    return () => clearInterval(timer);
  }, [appActive, loadChannels]);

  useEffect(() => {
    if (!showArchive || !canManage || !token) return;
    let cancelled = false;
    apiRequest<{ archives: ManagedArchive[] }>(apiBase, '/api/v1/mobile/chat/archive', {
      token,
      action: 'Could not load the archive',
    }).then((body) => {
      if (!cancelled) setManaged(body.archives || []);
    }).catch((err) => {
      if (!cancelled) void fail(err, 'Could not load the archive. Try again in a moment.');
    });
    return () => {
      cancelled = true;
    };
  }, [showArchive, canManage, token, apiBase, channels, fail]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      setAppActive(next === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const liftAboveKeyboard = (event: KeyboardEvent) => {
      const keyboardTop = event.endCoordinates.screenY;
      screenRef.current?.measureInWindow((_x, y, _width, height) => {
        const unpaddedBottom = y + height - keyboardInsetRef.current;
        const lift = Math.max(0, Math.round(unpaddedBottom - keyboardTop));
        keyboardInsetRef.current = lift;
        setKeyboardInset(lift);
      });
    };
    const lower = () => {
      keyboardInsetRef.current = 0;
      setKeyboardInset(0);
    };
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, liftAboveKeyboard);
    const hideSub = Keyboard.addListener(hideEvent, lower);
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    messageRequest.current += 1;
    newest.current = null;
    stickToEnd.current = true;
    setMessages([]);
    void loadMessages(selectedId);
  }, [selectedId, loadMessages]);

  useEffect(() => {
    if (!selectedId || !appActive) return;
    const timer = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      void loadMessages(selectedId, newest.current);
    }, 4000);
    return () => clearInterval(timer);
  }, [selectedId, loadMessages, appActive]);

  useEffect(() => {
    if (messages.length === 0 || !stickToEnd.current) return;
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: false }));
  }, [messages, keyboardInset]);

  async function send() {
    const text = draft.trim();
    if (!token || !selectedId || (!text && !picture) || sending) return;
    setSending(true);
    setError('');
    try {
      const body = await apiRequest<Message & { createdAt: string }>(
        apiBase,
        `/api/v1/mobile/chat/channels/${selectedId}/messages`,
        { method: 'POST', token, body: { body: text, image: picture }, action: 'Could not send the message' },
      );
      setDraft('');
      setPicture(null);
      setEmojiOpen(false);
      setMessages((current) => (current.some((message) => message.id === body.id) ? current : [...current, body]));
      newest.current = body.createdAt;
      void loadChannels();
    } catch (err) {
      await fail(err, 'Could not send the message. Try again in a moment.');
    } finally {
      setSending(false);
    }
  }

  async function reportMessage(message: Message) {
    if (!token || !selectedId) return;
    Alert.alert('Report this message?', 'An administrator will review it.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Report',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await apiRequest(apiBase, `/api/v1/mobile/chat/channels/${selectedId}/messages/${message.id}/report`, {
                method: 'POST',
                token,
                action: 'Could not send the report',
              });
              Alert.alert('Report sent', 'An administrator will review this message.');
            } catch (err) {
              await fail(err, 'Could not send the report. Try again in a moment.');
            }
          })();
        },
      },
    ]);
  }

  async function blockPerson(person: Person) {
    if (!token) return;
    Alert.alert(`Block ${personName(person)}?`, 'Their messages will be hidden, and you will not get their chat notifications.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await apiRequest(apiBase, '/api/v1/mobile/chat/blocks', {
                method: 'POST',
                token,
                body: { userId: person.id },
                action: 'Could not block that person',
              });
              await loadChannels();
              if (selectedId) await loadMessages(selectedId);
            } catch (err) {
              await fail(err, 'Could not block that person. Try again in a moment.');
            }
          })();
        },
      },
    ]);
  }

  async function unblockPerson(person: Person) {
    if (!token) return;
    try {
      await apiRequest(apiBase, '/api/v1/mobile/chat/blocks', {
        method: 'DELETE',
        token,
        body: { userId: person.id },
        action: 'Could not unblock that person',
      });
      await loadChannels();
    } catch (err) {
      await fail(err, 'Could not unblock that person. Try again in a moment.');
    }
  }

  function openChannel(channelId: string) {
    if (holdUnread.current === channelId) holdUnread.current = null;
    setSelectedId(channelId);
  }

  async function setReadState(channelId: string, unread: boolean) {
    if (!token) return;
    setError('');
    readGeneration.current += 1;
    const previousHold = holdUnread.current;
    holdUnread.current = unread ? channelId : (previousHold === channelId ? null : previousHold);
    try {
      const body = await apiRequest<{ unread?: number }>(apiBase, `/api/v1/mobile/chat/channels/${channelId}/read`, {
        method: 'POST',
        token,
        body: { unread },
        action: 'Could not update the chat',
      });
      if (unread) setSelectedId((current) => current === channelId ? null : current);
      setChannels((current) => {
        const next = current.map((channel) => (
          channel.id === channelId ? { ...channel, unread: body.unread || 0 } : channel
        ));
        const total = unreadTotal(next.filter((channel) => !channel.archived));
        publishChatUnread(total);
        void setAppBadge(total);
        return next;
      });
    } catch (err) {
      holdUnread.current = previousHold;
      await fail(err, 'Could not update the chat. Try again in a moment.');
    }
  }

  async function archiveChannel(channelId: string) {
    if (!token) return;
    setError('');
    try {
      await apiRequest(apiBase, `/api/v1/mobile/chat/channels/${channelId}/archive`, {
        method: 'POST',
        token,
        action: 'Could not archive the chat',
      });
      if (!showArchive && selectedId === channelId) setSelectedId(null);
      await loadChannels();
    } catch (err) {
      await fail(err, 'Could not archive the chat. Try again in a moment.');
    }
  }

  async function restoreChannel(channelId: string, userId?: string) {
    if (!token) return;
    setError('');
    try {
      await apiRequest(apiBase, `/api/v1/mobile/chat/channels/${channelId}/archive`, {
        method: 'DELETE',
        token,
        body: userId ? { userId } : {},
        action: 'Could not restore the chat',
      });
      await loadChannels();
    } catch (err) {
      await fail(err, 'Could not restore the chat. Try again in a moment.');
    }
  }

  function deleteChannel(channel: { id: string; title: string; kind?: string }) {
    const message = channel.kind === 'TEAM'
      ? 'The room comes back empty. Messages are removed for everyone.'
      : 'Messages are removed for everyone.';
    Alert.alert(`Delete ${channel.title}?`, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void confirmDelete(channel.id) },
    ]);
  }

  async function confirmDelete(channelId: string) {
    if (!token) return;
    setError('');
    try {
      await apiRequest(apiBase, `/api/v1/mobile/chat/channels/${channelId}`, {
        method: 'DELETE',
        token,
        action: 'Could not delete the chat',
      });
      if (selectedId === channelId) setSelectedId(null);
      await loadChannels();
    } catch (err) {
      await fail(err, 'Could not delete the chat. Try again in a moment.');
    }
  }

  async function openDirect(userId: string) {
    if (!token) return;
    setError('');
    try {
      const body = await apiRequest<{ id: string }>(apiBase, '/api/v1/mobile/chat/direct', {
        method: 'POST',
        token,
        body: { userId },
        action: 'Could not open the chat',
      });
      setPersonQuery('');
      setPickerOpen(false);
      setShowArchive(false);
      await loadChannels();
      setSelectedId(body.id);
    } catch (err) {
      await fail(err, 'Could not open the chat. Try again in a moment.');
    }
  }

  const selected = channels.find((channel) => channel.id === selectedId) || null;
  const manageArchive = showArchive && canManage;
  const listed = channels
    .filter((channel) => (showArchive ? Boolean(channel.archived) : !channel.archived))
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'TEAM' ? -1 : 1;
      const at = a.latest?.createdAt || '';
      const bt = b.latest?.createdAt || '';
      return bt.localeCompare(at) || a.title.localeCompare(b.title);
    });
  const showList = wide || !selectedId;
  const showThread = wide || Boolean(selectedId);
  const archivedUnread = channels.reduce((sum, channel) => sum + (channel.archived ? channel.unread : 0), 0);
  const needle = personQuery.trim().toLowerCase();
  const shownTeammates = needle
    ? teammates.filter((person) => `${personName(person)} ${person.email}`.toLowerCase().includes(needle))
    : teammates;

  return (
    <View ref={screenRef} testID="screen-chat" style={[styles.screen, { paddingBottom: keyboardInset }]}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.split}>
      {showList ? (
      <View style={[styles.listColumn, wide ? styles.listColumnWide : styles.listColumnPhone]}>
        <FlatList
          style={styles.channelList}
          data={manageArchive ? [] : listed}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={(
            <View>
              <View style={styles.archiveBar}>
                <View style={styles.statusRow}>
                  <Text style={styles.listTitle}>{showArchive ? 'Archive' : 'Chats'}</Text>
                  <ChatStatusButton
                    apiBase={apiBase}
                    token={token}
                    self={self}
                    onChange={setSelf}
                    onUnauthorized={() => { void signOut(); }}
                  />
                </View>
                {!wide ? (
                  <Pressable
                    testID="new-chat"
                    onPress={() => {
                      setPersonQuery('');
                      setPickerOpen(true);
                    }}
                    style={styles.newChat}
                  >
                    <Text style={styles.newChatText}>New chat</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => setShowArchive((open) => !open)} style={styles.readToggle}>
                  <Text style={styles.readToggleText}>
                    {showArchive ? 'Active chats' : `Archive${archivedUnread > 0 ? ` (${archivedUnread})` : ''}`}
                  </Text>
                </Pressable>
              </View>
              {manageArchive && managed.map((item) => (
                <View key={item.channelId} style={styles.channel}>
                  <Pressable
                    disabled={!item.canOpen}
                    onPress={() => item.canOpen && openChannel(item.channelId)}
                    style={styles.channelMain}
                  >
                    <Text style={styles.channelTitle}>{item.title}</Text>
                    <Text style={styles.preview} numberOfLines={1}>
                      {item.canOpen ? (item.latest?.body || 'No messages yet') : 'Direct message'}
                    </Text>
                    {item.archives.map((entry) => (
                      <View key={entry.userId} style={styles.archivePerson}>
                        <Text style={styles.preview}>Archived by {entry.name || entry.email}</Text>
                        <Pressable onPress={() => void restoreChannel(item.channelId, entry.userId)}>
                          <Text style={styles.readToggleText}>Restore</Text>
                        </Pressable>
                      </View>
                    ))}
                  </Pressable>
                  <Pressable onPress={() => deleteChannel({ id: item.channelId, title: item.title, kind: item.kind })} style={styles.readToggle}>
                    <Text style={styles.deleteText}>Delete</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}
          renderItem={({ item }) => (
            <View style={[styles.channel, item.id === selectedId && styles.channelSelected]}>
              <Pressable onPress={() => openChannel(item.id)} style={styles.channelMain}>
                <View style={styles.channelRow}>
                  {item.presence ? <View style={[styles.presenceDot, { backgroundColor: presenceColor(item.presence.state) }]} /> : null}
                  <Text style={styles.channelTitle} numberOfLines={1}>{item.title}</Text>
                  {item.unread > 0 ? <Text style={styles.unread}>{item.unread}</Text> : null}
                </View>
                {item.latest?.body ? <Text style={styles.preview} numberOfLines={1}>{item.latest.body}</Text> : null}
              </Pressable>
              {wide ? <View>
                <Pressable onPress={() => void setReadState(item.id, item.unread === 0)} style={styles.readToggle}>
                  <Text style={styles.readToggleText}>{item.unread > 0 ? 'Mark read' : 'Mark unread'}</Text>
                </Pressable>
                <Pressable onPress={() => void (item.archived ? restoreChannel(item.id) : archiveChannel(item.id))} style={styles.readToggle}>
                  <Text style={styles.readToggleText}>{item.archived ? 'Restore' : 'Archive'}</Text>
                </Pressable>
                {canManage ? (
                  <Pressable onPress={() => deleteChannel(item)} style={styles.readToggle}>
                    <Text style={styles.deleteText}>Delete</Text>
                  </Pressable>
                ) : null}
              </View> : null}
            </View>
          )}
          ListEmptyComponent={manageArchive && managed.length > 0 ? undefined : (
            <Text style={styles.empty}>{showArchive ? 'No archived chats.' : 'No chats yet.'}</Text>
          )}
          ListFooterComponent={(
            <View style={styles.people}>
              {wide ? (
              <Pressable onPress={() => setPickerOpen((open) => !open)} style={styles.newChat}>
                <Text style={styles.newChatText}>{pickerOpen ? 'Close' : 'New chat'}</Text>
              </Pressable>
              ) : null}
              {wide && pickerOpen ? (
                <View style={styles.picker}>
                  <TextInput
                    value={personQuery}
                    onChangeText={setPersonQuery}
                    placeholder="Search the Personnel team"
                    style={styles.search}
                    autoCapitalize="none"
                  />
                  <ScrollView style={styles.pickerList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                    {shownTeammates.map((person) => (
                      <Pressable key={person.id} onPress={() => void openDirect(person.id)} style={styles.person}>
                        <View style={styles.personLine}>
                          {person.presence ? <View style={[styles.presenceDot, { backgroundColor: presenceColor(person.presence.state) }]} /> : null}
                          <Text style={styles.personText}>{personName(person)}</Text>
                        </View>
                      </Pressable>
                    ))}
                    {shownTeammates.length === 0 ? <Text style={styles.empty}>{needle ? 'No one matches.' : 'No one on the Personnel team.'}</Text> : null}
                  </ScrollView>
                </View>
              ) : null}
              {blocked.length > 0 ? <Text style={styles.heading}>Blocked</Text> : null}
              {blocked.map((person) => (
                <Pressable key={person.id} onPress={() => void unblockPerson(person)} style={styles.person}>
                  <Text style={styles.personText}>{personName(person)}</Text>
                  <Text style={styles.unblock}>Unblock</Text>
                </Pressable>
              ))}
            </View>
          )}
        />
      </View>
      ) : null}
      {showThread ? (
        <View style={styles.thread}>
          {selected ? (
          <View style={styles.backBar}>
            <View style={styles.threadTitleRow}>
              {!wide ? (
                <Pressable onPress={() => setSelectedId(null)} style={styles.readToggle}>
                  <Text style={styles.backText}>Chats</Text>
                </Pressable>
              ) : null}
              <View style={styles.threadName}>
                <Text style={styles.channelTitle} numberOfLines={1}>{selected?.title || 'Chat'}</Text>
                {selected.presence ? (
                  <Text style={styles.statusLine} numberOfLines={1}>
                    {selected.presence.label}{selected.presence.message ? ` · ${selected.presence.message}` : ''}
                  </Text>
                ) : null}
              </View>
              <Pressable onPress={() => void setReadState(selected.id, selected.unread === 0)}>
                <Text style={styles.readToggleText}>{selected.unread > 0 ? 'Mark read' : 'Mark unread'}</Text>
              </Pressable>
              {selected ? (
                <Pressable onPress={() => void (selected.archived ? restoreChannel(selected.id) : archiveChannel(selected.id))}>
                  <Text style={styles.readToggleText}>{selected.archived ? 'Restore' : 'Archive'}</Text>
                </Pressable>
              ) : null}
              {selected && canManage ? (
                <Pressable onPress={() => deleteChannel(selected)}>
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
          ) : <Text style={styles.empty}>Choose a chat.</Text>}
          {selected ? (
          <View style={styles.threadBody}>
          <FlatList
            ref={listRef}
            style={styles.messageList}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={messages.length === 0 ? styles.messagesEmpty : styles.messages}
            ListEmptyComponent={<Text style={styles.empty}>No messages yet.</Text>}
            onScroll={(event) => {
              const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
              stickToEnd.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 80;
            }}
            scrollEventThrottle={16}
            onContentSizeChange={() => {
              if (stickToEnd.current) listRef.current?.scrollToEnd({ animated: false });
            }}
            renderItem={({ item }) => (
              <View style={[styles.bubble, item.mine ? styles.mine : styles.theirs]}>
                {!item.mine ? <Text style={styles.author}>{personName(item.author)}</Text> : null}
                {item.imageId ? <ChatPicture apiBase={apiBase} token={token} imageId={item.imageId} /> : null}
                {item.body ? (
                <Text style={[styles.body, item.mine && styles.mineText]}>
                  {splitChatLinks(item.body).map((part, index) => part.href ? (
                    <Text
                      key={index}
                      style={[styles.link, item.mine && styles.mineLink]}
                      onPress={() => { void Linking.openURL(part.href as string); }}
                    >
                      {part.text}
                    </Text>
                  ) : (
                    <Text key={index}>{part.text}</Text>
                  ))}
                </Text>
                ) : null}
                {item.createdAt ? <Text style={styles.stamp}>{formatChatWhen(item.createdAt)}</Text> : null}
                {item.mine && item.receipt ? <Text style={styles.stamp}>{receiptLine(item.receipt)}</Text> : null}
                {!item.mine ? (
                  <View style={styles.actions}>
                    <Pressable onPress={() => void reportMessage(item)}>
                      <Text style={styles.action}>Report</Text>
                    </Pressable>
                    <Pressable onPress={() => void blockPerson(item.author)}>
                      <Text style={styles.action}>Block</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            )}
          />
          <View style={styles.composer}>
            {picture ? (
              <View style={styles.previewRow}>
                <Image source={{ uri: picture }} style={styles.previewImage} />
                <Pressable onPress={() => setPicture(null)}><Text style={styles.unblock}>Remove</Text></Pressable>
              </View>
            ) : null}
            {gifOpen && token ? (
              <GifSearch
                apiBase={apiBase}
                token={token}
                onPick={setPicture}
                onClose={() => setGifOpen(false)}
              />
            ) : null}
            {emojiOpen ? (
              <View style={styles.emojiRow}>
                {EMOJI.map((emoji) => (
                  <Pressable key={emoji} onPress={() => setDraft((current) => `${current}${emoji}`)} style={styles.emoji}>
                    <Text style={styles.emojiText}>{emoji}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={selected ? `Message ${selected.title}` : 'Message'}
              style={styles.input}
            />
            <View style={styles.composerRow}>
            <Pressable onPress={() => setEmojiOpen((open) => !open)} style={styles.tool}><Text style={styles.emojiText}>😀</Text></Pressable>
            <Pressable
              onPress={() => {
                setEmojiOpen(false);
                setGifOpen((open) => !open);
              }}
              style={styles.tool}
            >
              <Text style={styles.toolText}>GIF</Text>
            </Pressable>
            <View style={styles.composerSpacer} />
            <Pressable onPress={() => void send()} disabled={sending || (!draft.trim() && !picture)} style={styles.send}>
              {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.sendText}>Send</Text>}
            </Pressable>
            </View>
          </View>
          </View>
          ) : null}
        </View>
      ) : null}
      </View>
      <Modal visible={!wide && pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPickerOpen(false)}>
          <Pressable style={styles.pickerSheet} onPress={() => undefined}>
            <Text style={styles.channelTitle}>New chat</Text>
            <TextInput
              value={personQuery}
              onChangeText={setPersonQuery}
              placeholder="Search the Personnel team"
              style={styles.search}
              autoCapitalize="none"
            />
            <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
              {shownTeammates.map((person) => (
                <Pressable key={person.id} onPress={() => void openDirect(person.id)} style={styles.person}>
                  <View style={styles.personLine}>
                    {person.presence ? <View style={[styles.presenceDot, { backgroundColor: presenceColor(person.presence.state) }]} /> : null}
                    <Text style={styles.personText}>{personName(person)}</Text>
                  </View>
                </Pressable>
              ))}
              {shownTeammates.length === 0 ? <Text style={styles.empty}>{needle ? 'No one matches.' : 'No one on the Personnel team.'}</Text> : null}
            </ScrollView>
            <Pressable onPress={() => setPickerOpen(false)} style={styles.readToggle}>
              <Text style={styles.readToggleText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
  split: { flex: 1, flexDirection: 'row' },
  listColumn: { borderRightWidth: 1, borderRightColor: '#e5e7eb', backgroundColor: '#fff' },
  listColumnWide: { width: 300 },
  listColumnPhone: { flex: 1, borderRightWidth: 0 },
  channelList: { flex: 1 },
  threadBody: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(17,24,39,0.35)', justifyContent: 'flex-end' },
  pickerSheet: { maxHeight: '80%', backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, gap: 8 },
  channelSelected: { backgroundColor: '#dbeafe' },
  error: { color: '#b91c1c', padding: 12 },
  empty: { color: '#6b7280', padding: 16 },
  listTitle: { fontSize: 13, fontWeight: '700', color: '#6b7280' },
  archiveBar: { paddingHorizontal: 12, paddingTop: 12, gap: 8 },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  presenceDot: { width: 8, height: 8, borderRadius: 4 },
  statusLine: { color: '#4b5563', fontSize: 12, fontWeight: '600' },
  threadName: { flex: 1 },
  personLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  archivePerson: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  deleteText: { color: '#b91c1c', fontSize: 12, fontWeight: '700' },
  threadTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  heading: { fontSize: 13, fontWeight: '700', color: '#6b7280', marginBottom: 8 },
  people: { padding: 16, gap: 8 },
  newChat: { backgroundColor: '#0f172a', borderRadius: 10, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  newChatText: { color: '#fff', fontWeight: '700' },
  picker: { gap: 8 },
  pickerList: { maxHeight: 240, gap: 8 },
  search: { minHeight: 44, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingHorizontal: 12, backgroundColor: '#fff' },
  person: { backgroundColor: '#fff', borderRadius: 10, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  personText: { color: '#111827', fontWeight: '600' },
  unblock: { color: '#1e40af', fontWeight: '600', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 6 },
  action: { color: '#1e3a8a', fontSize: 12, fontWeight: '700' },
  channel: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f3f4f6', flexDirection: 'row', alignItems: 'center', gap: 8 },
  channelMain: { flex: 1, paddingVertical: 4 },
  readToggle: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  readToggleText: { color: '#1e40af', fontSize: 12, fontWeight: '700' },
  channelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  channelTitle: { fontSize: 16, fontWeight: '700', color: '#111827', flex: 1 },
  unread: { backgroundColor: '#fef3c7', color: '#92400e', overflow: 'hidden', borderRadius: 10, paddingHorizontal: 8, fontWeight: '700' },
  preview: { color: '#6b7280', marginTop: 2 },
  thread: { flex: 1 },
  messageList: { flex: 1 },
  backBar: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', gap: 2 },
  backText: { color: '#1e40af', fontWeight: '700', fontSize: 17 },
  messages: { padding: 12 },
  messagesEmpty: { flexGrow: 1 },
  bubble: { maxWidth: '80%', borderRadius: 12, padding: 10, marginBottom: 8 },
  stamp: { color: '#6b7280', fontSize: 11, marginTop: 2 },
  mine: { alignSelf: 'flex-end', backgroundColor: '#1e40af' },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#e5e7eb' },
  author: { fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 2 },
  body: { color: '#111827', fontSize: 15 },
  mineText: { color: '#fff' },
  link: { color: '#1e3a8a', textDecorationLine: 'underline' },
  mineLink: { color: '#fff' },
  composer: { gap: 8, padding: 12, backgroundColor: '#fff' },
  composerRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  composerSpacer: { flex: 1 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  previewImage: { width: 72, height: 72, borderRadius: 8 },
  emojiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  emoji: { minHeight: 36, minWidth: 36, alignItems: 'center', justifyContent: 'center' },
  emojiText: { fontSize: 20 },
  tool: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  toolText: { color: '#1e40af', fontWeight: '700' },
  chatImage: { width: '100%', maxWidth: 180, aspectRatio: 1.5, borderRadius: 8, marginBottom: 6 },
  input: { flex: 1, minHeight: 44, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingHorizontal: 12, backgroundColor: '#fff' },
  send: { minHeight: 44, minWidth: 72, borderRadius: 8, backgroundColor: '#1e40af', alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#fff', fontWeight: '700' },
});
