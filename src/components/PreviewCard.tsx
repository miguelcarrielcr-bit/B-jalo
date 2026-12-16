import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import type { DownloadMode } from '../../modules/create-ytdl';
import { formatDuration, qualityLabel } from '../lib/format';
import type { MediaInfo } from '../lib/info';
import { colors, font, radius, space } from '../theme';
import { Card, Chip, GradientButton, SiteBadge } from './ui';

export type Choice = { mode: DownloadMode; maxHeight: number; quality: string; playlist: boolean };

export function PreviewCard({
  info,
  canPlaylist,
  playlistOn,
  playlistLoading,
  onTogglePlaylist,
  onDownload,
}: {
  info: MediaInfo;
  canPlaylist: boolean;
  playlistOn: boolean;
  playlistLoading: boolean;
  onTogglePlaylist: (v: boolean) => void;
  onDownload: (c: Choice) => void;
}) {
  const [mode, setMode] = useState<DownloadMode>('video');
  const [height, setHeight] = useState(0); // 0 = mejor

  const heights = useMemo(() => info.heights.slice(0, 7), [info.heights]);
  useEffect(() => setHeight(0), [info]);

  const best = heights[0];
  const quality = mode === 'audio' ? 'MP3' : height === 0 ? (best ? qualityLabel(best) : 'MP4') : qualityLabel(height);
  const label =
    mode === 'audio'
      ? playlistOn
        ? `Descargar ${info.count ?? ''} MP3`.replace('  ', ' ')
        : 'Descargar MP3'
      : `Descargar MP4 · ${height === 0 ? (best ? qualityLabel(best) : 'mejor calidad') : qualityLabel(height)}`;

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View>
        {info.thumbnail ? (
          <Image source={{ uri: info.thumbnail }} style={s.thumb} resizeMode="cover" />
        ) : (
          <View style={[s.thumb, s.thumbEmpty]}>
            <Ionicons name={info.kind === 'playlist' ? 'list' : 'film-outline'} size={40} color={colors.faint} />
          </View>
        )}
        {info.duration ? (
          <View style={s.duration}>
            <Text style={s.durationText}>{formatDuration(info.duration)}</Text>
          </View>
        ) : null}
        {info.kind === 'playlist' && (
          <View style={s.duration}>
            <Text style={s.durationText}>{info.count ?? '?'} videos</Text>
          </View>
        )}
      </View>

      <View style={{ padding: space.lg }}>
        <SiteBadge site={info.site} />
        <Text style={s.title} numberOfLines={2}>
          {info.title}
        </Text>
        {info.uploader ? <Text style={s.uploader}>{info.uploader}</Text> : null}

        {canPlaylist && (
          <View style={s.playlistRow}>
            <Ionicons name="list" size={18} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>Playlist completa</Text>
              <Text style={s.rowSub}>
                {playlistOn && info.kind === 'playlist'
                  ? `${info.count ?? '?'} elementos`
                  : 'Este link pertenece a una lista'}
              </Text>
            </View>
            {playlistLoading ? (
              <ActivityIndicator color={colors.accent} />
            ) : (
              <Switch
                value={playlistOn}
                onValueChange={onTogglePlaylist}
                trackColor={{ true: colors.accent, false: colors.border }}
                thumbColor="#fff"
                accessibilityLabel="Descargar playlist completa"
              />
            )}
          </View>
        )}

        <View style={s.segment}>
          {(['video', 'audio'] as const).map((m) => {
            const on = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                style={[s.segBtn, on && s.segOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <Ionicons
                  name={m === 'video' ? 'videocam' : 'musical-notes'}
                  size={16}
                  color={on ? colors.text : colors.muted}
                />
                <Text style={[s.segText, on && { color: colors.text }]}>{m === 'video' ? 'Video MP4' : 'Audio MP3'}</Text>
              </Pressable>
            );
          })}
        </View>

        {mode === 'video' && (
          <>
            <Text style={s.label}>Resolución</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Chip label="Mejor" icon="sparkles" active={height === 0} onPress={() => setHeight(0)} />
              {heights.map((h) => (
                <Chip key={h} label={qualityLabel(h)} active={height === h} onPress={() => setHeight(h)} />
              ))}
            </ScrollView>
          </>
        )}
        {mode === 'audio' && (
          <Text style={s.hint}>Se extrae el audio en la mejor calidad disponible y se convierte a MP3 de máxima calidad.</Text>
        )}

        <GradientButton
          label={label}
          icon="arrow-down-circle"
          style={{ marginTop: space.lg }}
          onPress={() => onDownload({ mode, maxHeight: mode === 'audio' ? 0 : height, quality, playlist: playlistOn })}
        />
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  thumb: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.surface2 },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  duration: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  durationText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  title: { color: colors.text, ...font.h2, marginTop: space.sm, lineHeight: 23 },
  uploader: { color: colors.muted, ...font.small, marginTop: 4 },
  playlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginTop: space.lg,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface2,
  },
  rowTitle: { color: colors.text, fontWeight: '700', fontSize: 14 },
  rowSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  segment: {
    flexDirection: 'row',
    marginTop: space.lg,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segBtn: {
    flex: 1,
    height: 42,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segOn: { backgroundColor: colors.surface2 },
  segText: { color: colors.muted, fontWeight: '700', fontSize: 14 },
  label: { color: colors.muted, ...font.tiny, textTransform: 'uppercase', marginTop: space.lg, marginBottom: space.sm },
  hint: { color: colors.muted, fontSize: 13, marginTop: space.md, lineHeight: 19 },
});
