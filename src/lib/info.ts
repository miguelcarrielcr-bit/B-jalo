import { detectSite, type SiteId } from './sites';

export type MediaInfo = {
  kind: 'video' | 'playlist';
  title: string;
  uploader?: string;
  thumbnail?: string;
  duration?: number;
  site: SiteId;
  /** Alturas de video disponibles, de mayor a menor */
  heights: number[];
  /** Número de elementos (solo playlists) */
  count?: number;
  hasAudioOnly: boolean;
};

type RawFormat = { height?: number | null; vcodec?: string | null; acodec?: string | null };
type RawInfo = {
  _type?: string;
  title?: string;
  fulltitle?: string;
  uploader?: string;
  channel?: string;
  thumbnail?: string;
  thumbnails?: { url?: string }[];
  duration?: number;
  extractor_key?: string;
  webpage_url?: string;
  formats?: RawFormat[];
  entries?: unknown[];
  playlist_count?: number;
};

const SITE_BY_EXTRACTOR: Record<string, SiteId> = {
  youtube: 'youtube',
  youtubetab: 'youtube',
  tiktok: 'tiktok',
  instagram: 'instagram',
  facebook: 'facebook',
};

export function parseInfo(json: string, url: string): MediaInfo {
  const raw = JSON.parse(json) as RawInfo;
  const key = (raw.extractor_key ?? '').toLowerCase();
  const site = SITE_BY_EXTRACTOR[key] ?? detectSite(raw.webpage_url ?? url);
  const thumbs = raw.thumbnails?.filter((t) => t.url) ?? [];
  const thumbnail = raw.thumbnail ?? thumbs[thumbs.length - 1]?.url;

  if (raw._type === 'playlist') {
    return {
      kind: 'playlist',
      title: raw.title ?? 'Playlist',
      uploader: raw.uploader ?? raw.channel,
      thumbnail,
      site,
      heights: [2160, 1440, 1080, 720, 480, 360],
      count: raw.entries?.length ?? raw.playlist_count,
      hasAudioOnly: true,
    };
  }

  const formats = raw.formats ?? [];
  const heights = Array.from(
    new Set(
      formats
        .filter((f) => f.vcodec && f.vcodec !== 'none' && typeof f.height === 'number' && f.height >= 144)
        .map((f) => f.height as number),
    ),
  ).sort((a, b) => b - a);

  return {
    kind: 'video',
    title: raw.fulltitle ?? raw.title ?? 'Sin título',
    uploader: raw.uploader ?? raw.channel,
    thumbnail,
    duration: raw.duration,
    site,
    heights,
    hasAudioOnly: formats.some((f) => f.vcodec === 'none' && f.acodec && f.acodec !== 'none'),
  };
}

/** Convierte un error del motor en un mensaje entendible. */
export function friendlyError(message: string, site?: SiteId): string {
  const m = message.toLowerCase();
  if (m.includes('cancel')) return 'Descarga cancelada.';
  if (m.includes('unsupported url')) return 'Ese link no es compatible. Revisa que sea de un video o publicación.';
  if (m.includes('private') || m.includes('login') || m.includes('cookies') || m.includes('sign in'))
    return site === 'instagram' || site === 'facebook'
      ? 'Este contenido es privado o el sitio exige iniciar sesión. Solo se pueden bajar publicaciones públicas.'
      : 'Este video es privado o requiere iniciar sesión.';
  if (m.includes('unable to resolve') || m.includes('network') || m.includes('timed out') || m.includes('connection'))
    return 'Sin conexión o la red falló. Revisa tu internet e inténtalo de nuevo.';
  if (m.includes('http error 403') || m.includes('sign in to confirm') || m.includes('extractor'))
    return 'El sitio cambió algo. Ve a Ajustes → "Actualizar motor" y vuelve a intentarlo.';
  if (m.includes('not available') || m.includes('removed'))
    return 'El contenido ya no está disponible o está bloqueado en tu país.';
  return message.replace(/^ERROR:\s*/i, '').split('\n')[0] || 'Algo salió mal.';
}
