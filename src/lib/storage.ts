import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AppData } from './types';

const DATA_KEY = 'liftlog.data.v1';
const HEVY_KEY = 'liftlog.hevyApiKey';

export async function loadData(): Promise<AppData | null> {
  const raw = await AsyncStorage.getItem(DATA_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as AppData;
    return data.version === 1 ? data : null;
  } catch {
    return null;
  }
}

export const saveData = (data: AppData) => AsyncStorage.setItem(DATA_KEY, JSON.stringify(data));
export const clearData = () => AsyncStorage.removeItem(DATA_KEY);

// The Hevy key lives in the OS keychain / keystore. The web preview has no secure store,
// so it keeps the key in memory only for that session.
let webKey: string | null = null;

export async function getHevyKey(): Promise<string | null> {
  if (Platform.OS === 'web') return webKey;
  return SecureStore.getItemAsync(HEVY_KEY);
}

export async function setHevyKey(key: string | null): Promise<void> {
  if (Platform.OS === 'web') {
    webKey = key;
    return;
  }
  if (key) await SecureStore.setItemAsync(HEVY_KEY, key);
  else await SecureStore.deleteItemAsync(HEVY_KEY);
}
