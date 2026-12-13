import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@laura_tv_recent_searches_v1';
const MAX = 8;

export async function getRecentSearches(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export async function addRecentSearch(query: string): Promise<string[]> {
  const term = query.trim();
  if (term.length < 2) return getRecentSearches();
  const current = await getRecentSearches();
  const next = [term, ...current.filter((q) => q.toLowerCase() !== term.toLowerCase())].slice(0, MAX);
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Recent searches are a convenience only.
  }
  return next;
}

export async function removeRecentSearch(query: string): Promise<string[]> {
  const next = (await getRecentSearches()).filter((q) => q !== query);
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export async function clearRecentSearches(): Promise<string[]> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  return [];
}
