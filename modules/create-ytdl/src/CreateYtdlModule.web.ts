import { NativeModule, registerWebModule } from 'expo';

import type {
  CreateYtdlEvents,
  DownloadOptions,
  DownloadResult,
  UpdateResult,
} from './CreateYtdl.types';

/**
 * Simulación para la vista previa web: imita al motor nativo con datos de ejemplo
 * para poder revisar el diseño sin un teléfono. No descarga nada real.
 */
class CreateYtdlWeb extends NativeModule<CreateYtdlEvents> {
  private timers = new Map<string, ReturnType<typeof setInterval>>();
  private rejects = new Map<string, (e: Error) => void>();

  async initAsync(): Promise<string> {
    await wait(400);
    return '2026.12.01 (demo)';
  }

  async getInfoAsync(url: string, playlist: boolean): Promise<string> {
    await wait(700);
    if (!/^https?:\/\//.test(url)) throw new Error('ERROR: URL no válida');
    if (playlist) {
      return JSON.stringify({
        _type: 'playlist',
        title: 'Mix para estudiar (demo)',
        uploader: 'Canal de ejemplo',
        extractor_key: 'YoutubeTab',
        entries: Array.from({ length: 12 }, (_, i) => ({ id: `v${i}`, title: `Pista ${i + 1}` })),
      });
    }
    const site = url.includes('tiktok')
      ? 'TikTok'
      : url.includes('instagram')
        ? 'Instagram'
        : url.includes('facebook') || url.includes('fb.watch')
          ? 'Facebook'
          : 'Youtube';
    return JSON.stringify({
      id: 'demo123',
      title: 'Atardecer en Montañita — timelapse 4K (demo)',
      uploader: 'Viajes Ecuador',
      duration: 263,
      thumbnail: 'data:image/jpeg;base64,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',
      extractor_key: site,
      formats: [144, 240, 360, 480, 720, 1080, 1440, 2160].map((h) => ({
        format_id: String(h),
        height: h,
        vcodec: 'avc1',
      })),
    });
  }

  downloadAsync(id: string, _url: string, options: DownloadOptions): Promise<DownloadResult> {
    return new Promise((resolve, reject) => {
      let p = 0;
      let item = 1;
      const total = options.playlist ? 3 : 1;
      this.rejects.set(id, reject);
      const t = setInterval(() => {
        p += 4 + Math.random() * 6;
        if (p >= 100) {
          this.emit('onProgress', { id, progress: 100, eta: 0, line: '' });
          if (item < total) {
            item++;
            p = 0;
            this.emit('onProgress', {
              id,
              progress: 0,
              eta: 0,
              line: `[download] Downloading item ${item} of ${total}`,
            });
            return;
          }
          clearInterval(t);
          this.timers.delete(id);
          this.rejects.delete(id);
          const ext = options.mode === 'audio' ? 'mp3' : 'mp4';
          resolve({
            partial: false,
            files: Array.from({ length: total }, (_, i) => ({
              name: `Archivo de ejemplo ${i + 1}.${ext}`,
              uri: '',
              mime: options.mode === 'audio' ? 'audio/mpeg' : 'video/mp4',
              size: 18_400_000,
              folder: options.mode === 'audio' ? 'Music/Bajalo' : 'Movies/Bajalo',
            })),
          });
          return;
        }
        this.emit('onProgress', { id, progress: p, eta: Math.round((100 - p) / 5), line: '' });
      }, 220);
      this.timers.set(id, t);
    });
  }

  cancel(id: string): boolean {
    const t = this.timers.get(id);
    if (t) clearInterval(t);
    this.rejects.get(id)?.(Object.assign(new Error('Descarga cancelada'), { code: 'E_CANCELED' }));
    this.timers.delete(id);
    this.rejects.delete(id);
    return true;
  }

  consumeSharedText(): string | null {
    return null;
  }

  async updateAsync(): Promise<UpdateResult> {
    await wait(900);
    return { status: 'ALREADY_UP_TO_DATE', version: '2026.12.01 (demo)' };
  }

  async openFileAsync(): Promise<void> {}
  async shareFileAsync(): Promise<void> {}
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export default registerWebModule(CreateYtdlWeb, 'CreateYtdl');
