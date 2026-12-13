import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@laura_tv:display_name';
export const MAX_NAME_LENGTH = 24;

export async function getDisplayName(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(KEY)) ?? '';
  } catch {
    return '';
  }
}

export async function saveDisplayName(name: string): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, name.trim().slice(0, MAX_NAME_LENGTH));
  } catch {
    // Not being able to remember the name is harmless.
  }
}
