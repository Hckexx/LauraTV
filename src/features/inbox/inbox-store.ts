import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { fetchActiveAnnouncements } from '../announcement/announcement-service';
import type { AppAnnouncement } from '../announcement/types';

const KEY = '@laura_tv:inbox_read';
const MAX_IDS = 200;

type State = { loaded: boolean; ids: ReadonlySet<string> };
let state: State = { loaded: false, ids: new Set() };
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const emit = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

function load(): Promise<void> {
  if (state.loaded) return Promise.resolve();
  if (!loading) {
    loading = (async () => {
      let ids = new Set<string>();
      try {
        const parsed = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
        if (Array.isArray(parsed)) ids = new Set(parsed.filter((v): v is string => typeof v === 'string'));
      } catch {
        // Unreadable storage: treat everything as unread rather than crash.
      }
      emit({ loaded: true, ids });
    })();
  }
  return loading;
}

export async function markInboxRead(announcementIds: string[]): Promise<void> {
  await load();
  const next = new Set(state.ids);
  let changed = false;
  for (const id of announcementIds) {
    if (!next.has(id)) {
      next.add(id);
      changed = true;
    }
  }
  if (!changed) return;
  emit({ loaded: true, ids: next });
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(Array.from(next).slice(-MAX_IDS)));
  } catch {
    // Not remembering "read" must never break the app.
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  void load();
  return () => listeners.delete(l);
};

export function useAnnouncementInbox() {
  const query = useQuery<AppAnnouncement[]>({
    queryKey: ['announcement-inbox'],
    queryFn: fetchActiveAnnouncements,
    staleTime: 2 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
    retry: 1,
  });
  const read = useSyncExternalStore(subscribe, () => state, () => state);
  const items = query.data ?? [];
  // Until read-state has loaded, claim nothing is unread so the dot never flashes.
  const unread = read.loaded ? items.filter((a) => !read.ids.has(a.id)) : [];
  return { query, items, readIds: read.ids, readLoaded: read.loaded, unreadCount: unread.length };
}
