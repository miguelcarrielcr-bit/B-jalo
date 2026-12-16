export type SiteId = 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'other';

export type Site = {
  id: SiteId;
  name: string;
  color: string;
  icon: 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'link';
};

export const SITES: Record<SiteId, Site> = {
  youtube: { id: 'youtube', name: 'YouTube', color: '#FF3B3B', icon: 'youtube' },
  tiktok: { id: 'tiktok', name: 'TikTok', color: '#25F4EE', icon: 'tiktok' },
  instagram: { id: 'instagram', name: 'Instagram', color: '#E1306C', icon: 'instagram' },
  facebook: { id: 'facebook', name: 'Facebook', color: '#1877F2', icon: 'facebook' },
  other: { id: 'other', name: 'Otro sitio', color: '#9A9AB2', icon: 'link' },
};

export const MAIN_SITES: Site[] = [SITES.youtube, SITES.tiktok, SITES.instagram, SITES.facebook];

/** Saca el primer link de un texto (TikTok e Instagram comparten texto + link). */
export function extractUrl(text: string): string | null {
  const m = text.match(/https?:\/\/[^\s<>"']+/i);
  return m ? m[0].replace(/[),.;!?]+$/, '') : null;
}

export function detectSite(url: string): SiteId {
  const u = url.toLowerCase();
  if (/(^|\.|\/)(youtube\.com|youtu\.be|music\.youtube\.com)/.test(u)) return 'youtube';
  if (/(^|\.|\/)(tiktok\.com|vm\.tiktok\.com|vt\.tiktok\.com)/.test(u)) return 'tiktok';
  if (/(^|\.|\/)(instagram\.com|instagr\.am)/.test(u)) return 'instagram';
  if (/(^|\.|\/)(facebook\.com|fb\.watch|fb\.com)/.test(u)) return 'facebook';
  return 'other';
}

/** ¿El link apunta (también) a una playlist de YouTube? */
export function hasPlaylist(url: string): boolean {
  return /[?&]list=/.test(url) || /\/playlist\b/.test(url);
}
