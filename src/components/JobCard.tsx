import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import Ytdl from '../../modules/create-ytdl';
import { formatEta } from '../lib/format';
import type { Job } from '../hooks/useDownloads';
import { colors, radius, space } from '../theme';
import { IconButton, ProgressBar, SiteIcon } from './ui';

export function JobCard({ job, onCancel, onDismiss }: { job: Job; onCancel: () => void; onDismiss: () => void }) {
  const running = job.status === 'running';
  const pct = Math.round(job.progress);
  const file = job.files?.[0];

  let status: string;
  let statusColor: string = colors.muted;
  if (running) {
    const parts = [job.phase];
    if (job.item) parts.push(`${job.item.index}/${job.item.total}`);
    if (job.progress > 0) parts.push(`${pct}%`);
    const eta = formatEta(job.eta);
    if (eta) parts.push(`quedan ${eta}`);
    status = parts.join(' · ');
  } else if (job.status === 'done') {
    status =
      (job.files && job.files.length > 1 ? `${job.files.length} archivos` : 'Guardado') +
      ` en ${file?.folder ?? 'tu teléfono'}` +
      (job.partial ? ' (algunos fallaron)' : '');
    statusColor = colors.success;
  } else if (job.status === 'canceled') {
    status = 'Cancelada';
  } else {
    status = job.error ?? 'Error';
    statusColor = colors.danger;
  }

  return (
    <View style={s.card}>
      <View style={s.row}>
        <View style={s.thumbWrap}>
          {job.thumbnail ? (
            <Image source={{ uri: job.thumbnail }} style={s.thumb} />
          ) : (
            <View style={[s.thumb, s.center]}>
              <SiteIcon site={job.site} size={18} />
            </View>
          )}
          <View style={s.modeTag}>
            <Ionicons name={job.mode === 'audio' ? 'musical-notes' : 'videocam'} size={10} color="#fff" />
            <Text style={s.modeText}>{job.quality}</Text>
          </View>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={s.title} numberOfLines={2}>
            {job.title}
          </Text>
          <Text style={[s.status, { color: statusColor }]} numberOfLines={3}>
            {status}
          </Text>
        </View>

        {running ? (
          <IconButton icon="close" label="Cancelar descarga" tone="danger" onPress={onCancel} />
        ) : (
          <IconButton icon="close" label="Quitar de la lista" tone="ghost" color={colors.faint} onPress={onDismiss} />
        )}
      </View>

      {running && (
        <View style={{ marginTop: space.md }}>
          <ProgressBar value={job.progress} />
        </View>
      )}

      {job.status === 'done' && file && file.uri ? (
        <View style={s.actions}>
          <IconAction icon="play" label="Abrir" onPress={() => Ytdl.openFileAsync(file.uri, file.mime).catch(() => {})} />
          <IconAction
            icon="share-social"
            label="Compartir"
            onPress={() => Ytdl.shareFileAsync(file.uri, file.mime).catch(() => {})}
          />
        </View>
      ) : null}
    </View>
  );
}

function IconAction({ icon, label, onPress }: { icon: 'play' | 'share-social'; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [s.action, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name={icon} size={14} color={colors.text} />
      <Text style={s.actionText}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    marginBottom: space.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  thumbWrap: { width: 84, height: 54 },
  thumb: { width: 84, height: 54, borderRadius: radius.sm, backgroundColor: colors.surface2 },
  center: { alignItems: 'center', justifyContent: 'center' },
  modeTag: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  modeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  title: { color: colors.text, fontSize: 14, fontWeight: '700', lineHeight: 19 },
  status: { fontSize: 12, marginTop: 4, lineHeight: 17 },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.md, paddingLeft: 84 + space.md },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface2,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    height: 34,
  },
  actionText: { color: colors.text, fontSize: 13, fontWeight: '700' },
});
