export type DownloadMode = 'video' | 'audio';

export type DownloadOptions = {
  mode: DownloadMode;
  /** Altura máxima (p. ej. 720). 0 = la mejor disponible */
  maxHeight: number;
  playlist: boolean;
};

export type SavedFile = {
  name: string;
  uri: string;
  mime: string;
  size: number;
  folder: string;
};

export type DownloadResult = {
  files: SavedFile[];
  /** true si una playlist terminó con algunos elementos fallidos */
  partial: boolean;
};

export type ProgressEvent = {
  id: string;
  /** 0–100, o -1 si aún no se conoce */
  progress: number;
  eta: number;
  line: string;
};

export type UpdateResult = {
  status: 'DONE' | 'ALREADY_UP_TO_DATE' | string;
  version: string;
};

export type CreateYtdlEvents = {
  onProgress: (event: ProgressEvent) => void;
  onShared: (event: { text: string }) => void;
};
