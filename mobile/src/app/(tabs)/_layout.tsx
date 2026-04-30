import { Tabs } from 'expo-router';

import { GameTabBar } from '@/shared/navigation/game-tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <GameTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: {
          backgroundColor: 'transparent',
        },
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
          position: 'absolute',
          shadowOpacity: 0,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
        }}
      />
      <Tabs.Screen
        name="match"
        options={{
          title: 'Match',
        }}
      />
      <Tabs.Screen
        name="squad"
        options={{
          title: 'Effectif',
        }}
      />
      <Tabs.Screen
        name="squad-overview"
        options={{
          href: null,
          title: 'Effectif',
        }}
      />
      <Tabs.Screen
        name="tactics"
        options={{
          href: null,
          title: 'Tactique',
        }}
      />
      <Tabs.Screen
        name="standings"
        options={{
          title: 'Classements',
        }}
      />
      <Tabs.Screen
        name="club"
        options={{
          title: 'Club',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          href: null,
          title: 'Réglages',
        }}
      />
    </Tabs>
  );
}
