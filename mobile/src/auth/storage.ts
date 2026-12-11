import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export async function readSessionItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') throw new Error('El almacenamiento local no está disponible.');
    return localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

export async function writeSessionItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') throw new Error('El almacenamiento local no está disponible.');
    localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function removeSessionItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') throw new Error('El almacenamiento local no está disponible.');
    localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
