import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type SettingsState = {
  displayName: string;
  notificationsEnabled: boolean;
  setDisplayName: (displayName: string) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      displayName: 'Equipe mobile',
      notificationsEnabled: true,
      setDisplayName: (displayName) => set({ displayName }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
    }),
    {
      name: 'mobile-settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
