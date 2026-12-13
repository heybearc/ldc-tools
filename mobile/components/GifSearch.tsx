import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { apiRequest } from '@/lib/api';

type GifChoice = { id: string; title: string; preview: string; file: string };

export function GifSearch({
  apiBase,
  token,
  onPick,
  onClose,
}: {
  apiBase: string;
  token: string;
  onPick: (dataUrl: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [gifs, setGifs] = useState<GifChoice[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setGifs([]);
      setError('');
      return;
    }
    let cancel = false;
    const handle = setTimeout(() => {
      setBusy(true);
      setError('');
      apiRequest<{ gifs?: GifChoice[] }>(apiBase, `/api/v1/chat/gifs?q=${encodeURIComponent(q)}`, {
        token,
        action: 'Could not search GIFs',
      }).then((body) => {
        if (!cancel) setGifs(body.gifs || []);
      }).catch((err: Error) => {
        if (!cancel) {
          setGifs([]);
          setError(err.message);
        }
      }).finally(() => {
        if (!cancel) setBusy(false);
      });
    }, 250);
    return () => {
      cancel = true;
      clearTimeout(handle);
    };
  }, [apiBase, query, token]);

  async function choose(gif: GifChoice) {
    setBusy(true);
    setError('');
    try {
      const body = await apiRequest<{ image?: string }>(apiBase, '/api/v1/chat/gifs', {
        method: 'POST',
        token,
        body: { url: gif.file },
        action: 'Could not load that GIF',
      });
      if (!body.image) throw new Error('Could not load that GIF');
      onPick(body.image);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load that GIF');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.box}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search GIFs"
        style={styles.input}
        autoFocus
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {busy && gifs.length === 0 ? <ActivityIndicator /> : null}
      <View style={styles.grid}>
        {gifs.map((gif) => (
          <Pressable key={gif.id} onPress={() => void choose(gif)} style={styles.cell}>
            <Image source={{ uri: gif.preview }} style={styles.preview} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8, paddingBottom: 8 },
  input: { minHeight: 44, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingHorizontal: 12, backgroundColor: '#fff' },
  error: { color: '#b91c1c' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: 96, height: 72, borderRadius: 8, overflow: 'hidden', backgroundColor: '#e5e7eb' },
  preview: { width: '100%', height: '100%' },
});
