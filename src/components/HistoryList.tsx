import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Ytdl from '../../modules/create-ytdl';
import { formatBytes, formatDate } from '../lib/format';
import type { HistoryEntry } from '../lib/history';
import { colors, radius, space } from '../theme';
import { IconButton, SiteIcon } from './ui';

export function HistoryList({
  items,
  onRemove,
}: {
  items: HistoryEntry[];
  onRemove: (key: string) => void;
}) {
  if (items.length === 0) {
    return (
      <View style={s.empty}>
        <View style={s.emptyIcon}>
          <Ionicons name="folder-open-outline" size={30} color={colors.faint} />
        </View>
        <Text style={s.emptyTitle}>Aún no hay descargas</Text>
        <Text style={s.emptySub}>Lo que descargues aparecerá aquí y en tu galería o app de música.</Text>
      </View>
    );
  }

  return (
    <View>
      {items.map((it) => {
        const audio = it.mode === 'audio';
        const open = () => it.uri && Ytdl.openFileAsync(it.uri, it.mime).catch(() => {});
        return (
          <Pressable key={it.key} onPress={open} style={({ pressed }) => [s.item, pressed && { opacity: 0.8 }]}>
            <View style={[s.typeIcon, { backgroundColor: audio ? 'rgba(255,77,141,0.14)' : 'rgba(139,92,255,0.14)' }]}>
              <Ionicons name={audio ? 'musical-notes' : 'videocam'} size={18} color={audio ? colors.accent2 : colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.name} numberOfLines={1}>
                {it.name.replace(/(\s\[[^\]]+\])?\.\w+$/, '')}
              </Text>
              <View style={s.meta}>
                <SiteIcon site={it.site} size={11} />
                <Text style={s.metaText}>
                  {[it.quality, formatBytes(it.size), formatDate(it.createdAt)].filter(Boolean).join(' · ')}
                </Text>
              </View>
            </View>
            <IconButton
              icon="share-social-outline"
              label="Compartir"
              tone="ghost"
              color={colors.muted}
              onPress={() => it.uri && Ytdl.shareFileAsync(it.uri, it.mime).catch(() => {})}
            />
            <IconButton icon="trash-outline" label="Quitar del historial" tone="ghost" color={colors.faint} onPress={() => onRemove(it.key)} />
          </Pressable>
        );
      })}
      <Text style={s.foot}>
        Quitar del historial no borra el archivo: sigue en Películas/Bajalo o Música/Bajalo.
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: space.md,
    paddingRight: 4,
    paddingVertical: space.sm,
    marginBottom: space.sm,
  },
  typeIcon: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.text, fontSize: 14, fontWeight: '700' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  metaText: { color: colors.muted, fontSize: 12 },
  empty: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: space.xl },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.lg,
  },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  emptySub: { color: colors.muted, fontSize: 14, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  foot: { color: colors.faint, fontSize: 12, textAlign: 'center', marginTop: space.md, lineHeight: 17 },
});
