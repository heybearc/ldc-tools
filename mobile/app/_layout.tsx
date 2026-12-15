import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/lib/auth';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function LockScreen() {
  const { unlock, signOut } = useAuth();
  useEffect(() => {
    void unlock();
  }, [unlock]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
      <Text style={{ fontSize: 22, fontWeight: '700' }}>LDC Tools is locked</Text>
      <Text style={{ textAlign: 'center', color: '#4b5563' }}>
        You stay signed in. Face ID opens the app. Alerts still arrive from Apple or Google while it is locked.
      </Text>
      <Pressable onPress={() => void unlock()} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: '#1e40af', fontWeight: '700' }}>Unlock with Face ID</Text>
      </Pressable>
      <Pressable onPress={() => void signOut()} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: '#6b7280' }}>Sign out</Text>
      </Pressable>
    </View>
  );
}

function RootNavigator() {
  const { ready, token, locked } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!ready || locked) return;
    const onLogin = segments[0] === 'login';
    if (!token && !onLogin) router.replace('/login');
    if (token && onLogin) router.replace('/');
  }, [ready, token, locked, segments, router]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (token && locked) return <LockScreen />;

  return (
    <Stack screenOptions={{ headerBackTitle: 'Back' }}>
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="person" options={{ title: 'Profile', headerBackTitle: 'Directory' }} />
      <Stack.Screen name="work/[id]" options={{ title: 'Work', headerBackTitle: 'Back' }} />
      <Stack.Screen name="projects" options={{ title: 'Projects', headerBackTitle: 'Back' }} />
      <Stack.Screen name="references" options={{ title: 'References', headerBackTitle: 'Back' }} />
      <Stack.Screen name="processes" options={{ title: 'Processes', headerBackTitle: 'Back' }} />
      <Stack.Screen name="trade-teams" options={{ title: 'Trade teams', headerBackTitle: 'Back' }} />
      <Stack.Screen name="feedback" options={{ title: 'Feedback', headerBackTitle: 'Back' }} />
      <Stack.Screen name="help" options={{ title: 'Help', headerBackTitle: 'Back' }} />
      <Stack.Screen name="admin" options={{ title: 'Admin', headerBackTitle: 'Back' }} />
      <Stack.Screen name="accounts" options={{ title: 'Accounts', headerBackTitle: 'Admin' }} />
      <Stack.Screen name="project/[id]" options={{ title: 'Project', headerBackTitle: 'Projects' }} />
    </Stack>
  );
}
