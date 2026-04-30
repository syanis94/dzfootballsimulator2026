import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

async function canUseSecureStore() {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

export const secureStorage = {
  async getItem(key: string) {
    return (await canUseSecureStore()) ? SecureStore.getItemAsync(key) : AsyncStorage.getItem(key);
  },
  async removeItem(key: string) {
    return (await canUseSecureStore()) ? SecureStore.deleteItemAsync(key) : AsyncStorage.removeItem(key);
  },
  async setItem(key: string, value: string) {
    return (await canUseSecureStore())
      ? SecureStore.setItemAsync(key, value)
      : AsyncStorage.setItem(key, value);
  },
};
