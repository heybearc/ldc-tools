import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Field, PrimaryButton } from '@/components/fields';
import { ApiError, apiRequest } from '@/lib/api';
import { presenceColor, type ChatPresence } from '@/lib/presence';

const CHOICES = [
  ['AUTO', 'Automatic'],
  ['AVAILABLE', 'Available'],
  ['AWAY', 'Away'],
  ['BUSY', 'Busy'],
  ['DO_NOT_DISTURB', 'Do not disturb'],
  ['BE_RIGHT_BACK', 'Be right back'],
  ['OFFLINE', 'Appear offline'],
] as const;

export function ChatStatusButton({
  apiBase,
  token,
  self,
  onChange,
  onUnauthorized,
}: {
  apiBase: string;
  token: string | null;
  self: ChatPresence | null;
  onChange: (next: ChatPresence) => void;
  onUnauthorized: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(self?.choice || 'AUTO');
  const [message, setMessage] = useState(self?.message || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const state = self?.state || 'OFFLINE';

  function show() {
    setChoice(self?.choice || 'AUTO');
    setMessage(self?.message || '');
    setError('');
    setOpen(true);
  }

  async function save() {
    if (!token || busy) return;
    setBusy(true);
    setError('');
    try {
      const next = await apiRequest<ChatPresence>(apiBase, '/api/v1/mobile/chat/presence', {
        method: 'POST',
        token,
        action: 'Could not save your status',
        body: { choice, message },
      });
      onChange(next);
      setOpen(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not save your status.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Pressable onPress={show} style={styles.button} accessibilityLabel="Your status">
        <View style={[styles.dot, { backgroundColor: presenceColor(state) }]} />
        <Text style={styles.label} numberOfLines={1}>{self?.label || 'Offline'}</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.title}>Your status</Text>
            <Text style={styles.hint}>Automatic and Available show Working while a task you started is still open. Away starts after you leave, then Offline. Busy, Do not disturb, and Be right back stay until you change them. Do not disturb holds chat alerts.</Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.choices}>
              {CHOICES.map(([id, label]) => (
                <Pressable key={id} onPress={() => setChoice(id)} style={[styles.choice, choice === id && styles.choiceOn]}>
                  <Text style={[styles.choiceText, choice === id && styles.choiceTextOn]}>{label}</Text>
                </Pressable>
              ))}
            </View>
            <Field label="Status note" value={message} onChangeText={setMessage} />
            <PrimaryButton label={busy ? 'Saving…' : 'Save status'} onPress={() => void save()} disabled={busy} />
            <Pressable onPress={() => setOpen(false)} style={styles.close}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingRight: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  label: { color: '#374151', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(17,24,39,0.35)', justifyContent: 'center', padding: 16 },
  sheet: { backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 10 },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },
  hint: { color: '#4b5563', fontSize: 14, lineHeight: 20 },
  error: { color: '#b91c1c' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 40, justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', paddingHorizontal: 10 },
  choiceOn: { backgroundColor: '#1e40af', borderColor: '#1e40af' },
  choiceText: { color: '#111827', fontWeight: '600' },
  choiceTextOn: { color: '#fff' },
  close: { minHeight: 44, justifyContent: 'center' },
  closeText: { color: '#1e40af', fontWeight: '700' },
});
