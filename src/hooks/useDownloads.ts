import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';

import Ytdl, { type DownloadMode, type SavedFile } from '../../modules/create-ytdl';
import type { HistoryEntry } from '../lib/history';
import { friendlyError, type MediaInfo } from '../lib/info';
import type { SiteId } from '../lib/sites';

export type JobStatus = 'running' | 'done' | 'error' | 'canceled';

export type Job = {
  id: string;
  title: string;
  thumbnail?: string;
  site: SiteId;
  mode: DownloadMode;
  quality: string;
  playlist: boolean;
  status: JobStatus;
  progress: number;
  eta: number;
  phase: string;
  item?: { index: number; total: number };
  error?: string;
  files?: SavedFile[];
  partial?: boolean;
};

export type StartParams = {
  url: string;
  info: MediaInfo;
  mode: DownloadMode;
  maxHeight: number;
  quality: string;
  playlist: boolean;
};

function phaseFromLine(line: string, mode: DownloadMode, current: string): string {
  if (line.startsWith('[Merger]')) return 'Uniendo audio y video…';
  if (line.startsWith('[ExtractAudio]')) return 'Convirtiendo a MP3…';
  if (line.startsWith('[Metadata]')) return 'Añadiendo datos…';
  if (line.startsWith('[download]')) return mode === 'audio' ? 'Descargando audio…' : 'Descargando…';
  return current;
}

async function ensureLegacyStoragePermission(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) >= 29) return true;
  const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE, {
    title: 'Permiso de almacenamiento',
    message: 'Bájalo necesita guardar los videos y audios en tu teléfono.',
    buttonPositive: 'Permitir',
    buttonNegative: 'Ahora no',
  });
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

export function useDownloads(onSaved: (entries: HistoryEntry[]) => void) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;

  const patch = useCallback((id: string, change: Partial<Job> | ((j: Job) => Partial<Job>)) => {
    setJobs((list) =>
      list.map((j) => (j.id === id ? { ...j, ...(typeof change === 'function' ? change(j) : change) } : j)),
    );
  }, []);

  useEffect(() => {
    const sub = Ytdl.addListener('onProgress', (e) => {
      patch(e.id, (j) => {
        let phase = phaseFromLine(e.line, j.mode, j.phase);
        if (phase === 'Preparando…' && e.progress > 0) phase = j.mode === 'audio' ? 'Descargando audio…' : 'Descargando…';
        const next: Partial<Job> = { phase };
        const m = e.line.match(/Downloading item (\d+) of (\d+)/);
        if (m) next.item = { index: Number(m[1]), total: Number(m[2]) };
        if (e.progress >= 0) next.progress = e.progress;
        if (e.eta >= 0) next.eta = e.eta;
        return next;
      });
    });
    return () => sub.remove();
  }, [patch]);

  const start = useCallback(
    async ({ url, info, mode, maxHeight, quality, playlist }: StartParams) => {
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const job: Job = {
        id,
        title: info.title,
        thumbnail: info.thumbnail,
        site: info.site,
        mode,
        quality,
        playlist,
        status: 'running',
        progress: 0,
        eta: 0,
        phase: 'Preparando…',
        item: playlist && info.count ? { index: 1, total: info.count } : undefined,
      };
      setJobs((list) => [job, ...list]);

      if (!(await ensureLegacyStoragePermission())) {
        patch(id, { status: 'error', error: 'Sin permiso de almacenamiento no se puede guardar el archivo.' });
        return;
      }

      activateKeepAwakeAsync(id).catch(() => {});
      try {
        const result = await Ytdl.downloadAsync(id, url, { mode, maxHeight, playlist });
        patch(id, { status: 'done', progress: 100, files: result.files, partial: result.partial, phase: 'Listo' });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        const now = Date.now();
        onSavedRef.current(
          result.files.map((f, i) => ({
            ...f,
            key: `${id}-${i}`,
            site: info.site,
            mode,
            quality,
            createdAt: now,
          })),
        );
      } catch (err) {
        const e = err as { code?: string; message?: string };
        if (e.code === 'E_CANCELED') {
          patch(id, { status: 'canceled', phase: 'Cancelada' });
        } else {
          patch(id, { status: 'error', error: friendlyError(e.message ?? '', info.site) });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        }
      } finally {
        deactivateKeepAwake(id).catch(() => {});
      }
    },
    [patch],
  );

  const cancel = useCallback((id: string) => {
    Ytdl.cancel(id);
  }, []);

  const dismiss = useCallback((id: string) => {
    setJobs((list) => list.filter((j) => j.id !== id));
  }, []);

  return { jobs, start, cancel, dismiss };
}
