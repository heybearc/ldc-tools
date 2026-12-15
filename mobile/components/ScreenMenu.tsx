import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRouter } from 'expo-router';
import { ApiError, apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const PLACES = [
  { title: 'Projects', href: '/projects', testID: 'link-projects' },
  { title: 'References', href: '/references', testID: 'link-references' },
  { title: 'Processes', href: '/processes', testID: 'link-processes' },
  { title: 'Trade teams', href: '/trade-teams', testID: 'link-trade-teams' },
  { title: 'Feedback', href: '/feedback', testID: 'link-feedback' },
  { title: 'Help', href: '/help', testID: 'link-help' },
] as const;

export type MenuExtra = { label: string; onPress: () => void; testID?: string };

export function useScreenMenu(extras: MenuExtra[] = []) {
  const navigation = useNavigation();
  const extrasRef = useRef(extras);
  extrasRef.current = extras;
  const extraKey = extras.map((item) => item.label).join('|');
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => <ScreenMenu extras={extrasRef.current} />,
    });
  }, [navigation, extraKey]);
}

function ScreenMenu({ extras }: { extras: MenuExtra[] }) {
  const router = useRouter();
  const { apiBase, token } = useAuth();
  const [open, setOpen] = useState(false);
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    if (!open || !token) return;
    let cancel = false;
    apiRequest<{ admin?: boolean }>(apiBase, '/api/v1/mobile/announcements', {
      token,
      action: 'Could not load the menu',
    }).then((body) => {
      if (!cancel) setAdmin(Boolean(body.admin));
    }).catch((err) => {
      if (err instanceof ApiError && err.status === 401) return;
    });
    return () => {
      cancel = true;
    };
  }, [open, apiBase, token]);

  function go(href: '/projects' | '/references' | '/processes' | '/trade-teams' | '/feedback' | '/help' | '/admin') {
    setOpen(false);
    router.push(href);
  }

  return (
    <>
      <Pressable testID="screen-menu" onPress={() => setOpen(true)} style={styles.button} hitSlop={8}>
        <Text style={styles.buttonText}>Menu</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.heading}>This screen</Text>
            {extras.length === 0 ? <Text style={styles.quiet}>No extra actions on this screen.</Text> : null}
            {extras.map((item) => (
              <Pressable
                key={item.label}
                testID={item.testID}
                style={styles.row}
                onPress={() => {
                  setOpen(false);
                  item.onPress();
                }}
              >
                <Text style={styles.rowText}>{item.label}</Text>
              </Pressable>
            ))}
            <Text style={styles.heading}>Places</Text>
            {PLACES.map((place) => (
              <Pressable key={place.href} testID={place.testID} style={styles.row} onPress={() => go(place.href)}>
                <Text style={styles.rowText}>{place.title}</Text>
              </Pressable>
            ))}
            {admin ? (
              <Pressable testID="link-admin" style={styles.row} onPress={() => go('/admin')}>
                <Text style={styles.rowText}>Admin</Text>
              </Pressable>
            ) : null}
            <Pressable style={styles.row} onPress={() => setOpen(false)}>
              <Text style={styles.close}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  buttonText: { color: '#1e40af', fontWeight: '700', fontSize: 16 },
  backdrop: { flex: 1, backgroundColor: 'rgba(17,24,39,0.35)', justifyContent: 'flex-start', alignItems: 'flex-end' },
  sheet: { width: 280, maxWidth: '86%', backgroundColor: '#fff', marginTop: 64, marginRight: 8, borderRadius: 12, paddingVertical: 8 },
  heading: { fontSize: 12, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 4 },
  quiet: { color: '#6b7280', paddingHorizontal: 16, paddingVertical: 8 },
  row: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  rowText: { fontSize: 17, color: '#111827', fontWeight: '600' },
  close: { fontSize: 17, color: '#1e40af', fontWeight: '700' },
});
