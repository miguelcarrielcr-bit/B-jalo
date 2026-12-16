import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Ytdl from '../../modules/create-ytdl';
import { colors, font, radius, space } from '../theme';
import { GradientButton, IconButton } from './ui';

export function SettingsModal({
  visible,
  onClose,
  engineVersion,
  onEngineVersion,
}: {
  visible: boolean;
  onClose: () => void;
  engineVersion: string;
  onEngineVersion: (v: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const update = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await Ytdl.updateAsync();
      onEngineVersion(r.version);
      setMsg({
        ok: true,
        text: r.status === 'ALREADY_UP_TO_DATE' ? 'Ya tienes la última versión.' : `Actualizado a ${r.version}.`,
      });
    } catch (e) {
      setMsg({ ok: false, text: 'No se pudo actualizar. Revisa tu conexión.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Cerrar ajustes" />
      <View style={s.sheet}>
        <View style={s.handle} />
        <View style={s.header}>
          <Text style={s.title}>Ajustes</Text>
          <IconButton icon="close" label="Cerrar" onPress={onClose} />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
          <View style={s.block}>
            <View style={s.row}>
              <Ionicons name="hardware-chip-outline" size={20} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>Motor de descarga (yt-dlp)</Text>
                <Text style={s.rowSub}>Versión {engineVersion || '—'}</Text>
              </View>
            </View>
            <Text style={s.p}>
              YouTube, TikTok, Instagram y Facebook cambian a menudo. Si una descarga empieza a fallar, actualiza el motor.
            </Text>
            <GradientButton label="Actualizar motor" icon="refresh" loading={busy} onPress={update} />
            {msg && <Text style={[s.msg, { color: msg.ok ? colors.success : colors.danger }]}>{msg.text}</Text>}
          </View>

          <View style={s.block}>
            <View style={s.row}>
              <Ionicons name="folder-outline" size={20} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>Dónde se guardan</Text>
                <Text style={s.rowSub}>Videos: Películas/Bajalo · MP3: Música/Bajalo</Text>
              </View>
            </View>
            <View style={s.row}>
              <Ionicons name="share-outline" size={20} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>Atajo</Text>
                <Text style={s.rowSub}>En YouTube o TikTok toca Compartir → Bájalo y el link se pega solo.</Text>
              </View>
            </View>
          </View>

          <View style={s.block}>
            <View style={s.row}>
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.warning} />
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>Uso responsable</Text>
                <Text style={s.rowSub}>
                  Descarga solo contenido propio, con permiso del autor o con licencia libre. Instagram y Facebook solo
                  permiten publicaciones públicas.
                </Text>
              </View>
            </View>
          </View>

          <Text style={s.credits}>Bájalo 1.0 · Hecho con Expo, yt-dlp y FFmpeg (código abierto)</Text>
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.xl,
    maxHeight: '85%',
  },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginTop: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.lg },
  title: { color: colors.text, ...font.h2, fontSize: 20 },
  block: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.md,
    marginBottom: space.md,
  },
  row: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  rowTitle: { color: colors.text, fontWeight: '700', fontSize: 15 },
  rowSub: { color: colors.muted, fontSize: 13, marginTop: 3, lineHeight: 18 },
  p: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  msg: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  credits: { color: colors.faint, fontSize: 12, textAlign: 'center', marginTop: space.md },
});
