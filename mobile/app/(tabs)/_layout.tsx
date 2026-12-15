import { useCallback, useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { Tabs } from 'expo-router';
import { PhoneAlerts } from '@/components/PhoneAlerts';

export default function TabLayout() {
  const [unread, setUnread] = useState(0);
  const [available, setAvailable] = useState(0);
  const onUnread = useCallback((count: number) => setUnread(count), []);
  const onAvailable = useCallback((count: number) => setAvailable(count), []);

  return (
    <>
    <PhoneAlerts onUnread={onUnread} onAvailable={onAvailable} />
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#1e40af',
        headerShown: true,
        headerStyle: { backgroundColor: '#fff' },
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'My Work',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'list.bullet', android: 'list', web: 'list' }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="available"
        options={{
          title: 'Work',
          tabBarBadge: available > 0 ? available : undefined,
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'tray', android: 'inbox', web: 'inbox' }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarBadge: unread > 0 ? unread : undefined,
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'bubble.left.and.bubble.right', android: 'chat', web: 'chat' }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="directory"
        options={{
          title: 'Directory',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'person.2', android: 'group', web: 'group' }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'Account',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'ellipsis.circle', android: 'more_horiz', web: 'more_horiz' }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="projects"
        options={{
          title: 'Projects',
          href: null,
        }}
      />
    </Tabs>
    </>
  );
}
