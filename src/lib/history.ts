import AsyncStorage from '@react-native-async-storage/async-storage';

import type { SavedFile } from '../../modules/create-ytdl';
import type { SiteId } from './sites';

export type HistoryEntry = SavedFile & {
  key: string;
  site: SiteId;
  mode: 'video' | 'audio';
  quality?: string;
  createdAt: number;
};

const KEY = 'bajalo.history.v1';
const MAX = 200;

export async function loadHistory(): Promise<HistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export async function saveHistory(list: HistoryEntry[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    // Si falla el guardado del historial, el archivo sigue en el teléfono.
  }
}
