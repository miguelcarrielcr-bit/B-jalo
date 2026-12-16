import { NativeModule, requireNativeModule } from 'expo';

import type {
  CreateYtdlEvents,
  DownloadOptions,
  DownloadResult,
  UpdateResult,
} from './CreateYtdl.types';

declare class CreateYtdlModule extends NativeModule<CreateYtdlEvents> {
  initAsync(): Promise<string>;
  getInfoAsync(url: string, playlist: boolean): Promise<string>;
  downloadAsync(id: string, url: string, options: DownloadOptions): Promise<DownloadResult>;
  cancel(id: string): boolean;
  consumeSharedText(): string | null;
  updateAsync(): Promise<UpdateResult>;
  openFileAsync(uri: string, mime: string): Promise<void>;
  shareFileAsync(uri: string, mime: string): Promise<void>;
}

// Carga el módulo nativo (solo existe en el APK de Android, no en Expo Go ni en web)
export default requireNativeModule<CreateYtdlModule>('CreateYtdl');
