import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import Ytdl from './modules/create-ytdl';
import { HistoryList } from './src/components/HistoryList';
import { JobCard } from './src/components/JobCard';
import { LinkInput } from './src/components/LinkInput';
import { PreviewCard, type Choice } from './src/components/PreviewCard';
import { SettingsModal } from './src/components/SettingsModal';
import { GradientButton, IconButton, SectionTitle } from './src/components/ui';
import { useDownloads } from './src/hooks/useDownloads';
import { loadHistory, saveHistory, type HistoryEntry } from './src/lib/history';
import { friendlyError, parseInfo, type MediaInfo } from './src/lib/info';
import { detectSite, extractUrl, hasPlaylist } from './src/lib/sites';
import { colors, font, gradient, radius, space } from './src/theme';

type Tab = 'download' | 'history';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const [tab, setTab] = useState<Tab>('download');
  const [text, setText] = useState('');
  const [info, setInfo] = useState<MediaInfo | null>(null);
  const [infoUrl, setInfoUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playlistOn, setPlaylistOn] = useState(false);
  const [playlistLoading, setPlaylistLoading] = useState(false);
  const [engine, setEngine] = useState<{ ready: boolean; version: string; error?: string }>({ ready: false, version: '' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const singleInfo = useRef<MediaInfo | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);

  const addToHistory = useCallback((entries: HistoryEntry[]) => {
    setHistory((h) => {
      const next = [...entries, ...h];
      saveHistory(next);
      return next;
    });
  }, []);
  const { jobs, start, cancel, dismiss } = useDownloads(addToHistory);

  const analyze = useCallback(async (raw?: string) => {
    const url = extractUrl(raw ?? text);
    setError(null);
    if (!url) {
      setError('Pega un link válido (empieza por https://).');
      return;
    }
    setAnalyzing(true);
    setInfo(null);
    setPlaylistOn(false);
    try {
      const json = await Ytdl.getInfoAsync(url, false);
      const parsed = parseInfo(json, url);
      singleInfo.current = parsed;
      setInfo(parsed);
      setInfoUrl(url);
      if (parsed.kind === 'playlist') setPlaylistOn(true);
    } catch (e) {
      setError(friendlyError((e as Error).message ?? '', detectSite(url)));
    } finally {
      setAnalyzing(false);
    }
  }, [text]);

  // Arranque: prepara el motor, carga historial y recoge links compartidos
  useEffect(() => {
    Ytdl.initAsync()
      .then((v) => setEngine({ ready: true, version: v }))
      .catch((e: Error) => setEngine({ ready: true, version: '', error: e.message }));
    loadHistory().then(setHistory);

    const shared = Ytdl.consumeSharedText();
    const url = shared ? extractUrl(shared) : null;
    if (url) {
      setText(url);
      analyze(url);
    }
    const sub = Ytdl.addListener('onShared', ({ text: t }) => {
      const u = extractUrl(t);
      if (u) {
        setTab('download');
        setText(u);
        analyze(u);
      }
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const togglePlaylist = async (on: boolean) => {
    if (!on) {
      setPlaylistOn(false);
      if (singleInfo.current?.kind === 'video') setInfo(singleInfo.current);
      return;
    }
    setPlaylistLoading(true);
    try {
      const json = await Ytdl.getInfoAsync(infoUrl, true);
      setInfo(parseInfo(json, infoUrl));
      setPlaylistOn(true);
    } catch (e) {
      setError(friendlyError((e as Error).message ?? '', 'youtube'));
    } finally {
      setPlaylistLoading(false);
    }
  };

  const download = (c: Choice) => {
    if (!info) return;
    start({ url: infoUrl, info, mode: c.mode, maxHeight: c.maxHeight, quality: c.quality, playlist: c.playlist });
    setInfo(null);
    setText('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
  };

  const removeHistory = (key: string) =>
    setHistory((h) => {
      const next = h.filter((x) => x.key !== key);
      saveHistory(next);
      return next;
    });

  const running = jobs.filter((j) => j.status === 'running').length;

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.header}>
          <View style={s.brand}>
            <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.logo}>
              <Ionicons name="arrow-down" size={20} color="#fff" />
            </LinearGradient>
            <View>
              <Text style={s.appName}>Bájalo</Text>
              <Text style={s.tagline}>Videos y MP3 desde un link</Text>
            </View>
          </View>
          <IconButton icon="settings-outline" label="Ajustes" onPress={() => setSettingsOpen(true)} />
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
        >
          {tab === 'download' ? (
            <>
              {!engine.ready && (
                <View style={s.notice}>
                  <ActivityIndicator size="small" color={colors.accent} />
                  <Text style={s.noticeText}>Preparando el motor… (solo tarda la primera vez)</Text>
                </View>
              )}
              {engine.error ? (
                <View style={[s.notice, { borderColor: colors.danger }]}>
                  <Ionicons name="warning" size={18} color={colors.danger} />
                  <Text style={s.noticeText}>No se pudo iniciar el motor: {engine.error}</Text>
                </View>
              ) : null}

              <LinkInput
                value={text}
                onChange={(v) => {
                  setText(v);
                  setError(null);
                }}
                onSubmit={() => analyze()}
              />
              <GradientButton
                label={analyzing ? 'Analizando…' : 'Analizar link'}
                icon="search"
                loading={analyzing}
                disabled={!text.trim() || !engine.ready}
                onPress={() => analyze()}
                style={{ marginTop: space.lg }}
              />

              {error && (
                <View style={s.error}>
                  <Ionicons name="alert-circle" size={18} color={colors.danger} />
                  <Text style={s.errorText}>{error}</Text>
                </View>
              )}

              {info && (
                <View style={{ marginTop: space.xl }}>
                  <PreviewCard
                    info={info}
                    canPlaylist={hasPlaylist(infoUrl)}
                    playlistOn={playlistOn}
                    playlistLoading={playlistLoading}
                    onTogglePlaylist={togglePlaylist}
                    onDownload={download}
                  />
                </View>
              )}

              {jobs.length > 0 && (
                <>
                  <SectionTitle
                    right={running ? <Text style={s.running}>{running} en curso</Text> : undefined}
                  >
                    Descargas
                  </SectionTitle>
                  {jobs.map((j) => (
                    <JobCard key={j.id} job={j} onCancel={() => cancel(j.id)} onDismiss={() => dismiss(j.id)} />
                  ))}
                </>
              )}

              {!info && jobs.length === 0 && !analyzing && (
                <View style={s.howto}>
                  <Step n={1} text="Copia el link del video en YouTube, TikTok, Instagram o Facebook." />
                  <Step n={2} text="Pégalo arriba y toca «Analizar link»." />
                  <Step n={3} text="Elige video (con resolución) o MP3 y descarga." />
                </View>
              )}
            </>
          ) : (
            <>
              <SectionTitle>{`Historial (${history.length})`}</SectionTitle>
              <HistoryList items={history} onRemove={removeHistory} />
            </>
          )}
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={s.tabbar}>
          <TabButton icon="arrow-down-circle" label="Descargar" active={tab === 'download'} badge={running} onPress={() => setTab('download')} />
          <TabButton icon="time" label="Historial" active={tab === 'history'} onPress={() => setTab('history')} />
        </SafeAreaView>
      </KeyboardAvoidingView>

      <SettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        engineVersion={engine.version}
        onEngineVersion={(v) => setEngine((e) => ({ ...e, version: v }))}
      />
    </SafeAreaView>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <View style={s.step}>
      <View style={s.stepNum}>
        <Text style={s.stepNumText}>{n}</Text>
      </View>
      <Text style={s.stepText}>{text}</Text>
    </View>
  );
}

function TabButton({
  icon,
  label,
  active,
  badge,
  onPress,
}: {
  icon: 'arrow-down-circle' | 'time';
  label: string;
  active: boolean;
  badge?: number;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={s.tab} accessibilityRole="tab" accessibilityState={{ selected: active }}>
      <View>
        <Ionicons name={active ? icon : (`${icon}-outline` as const)} size={24} color={active ? colors.text : colors.faint} />
        {badge ? (
          <View style={s.badge}>
            <Text style={s.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[s.tabLabel, active && { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    paddingBottom: space.lg,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  logo: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  appName: { color: colors.text, ...font.title, fontSize: 22 },
  tagline: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  content: { paddingHorizontal: space.xl, paddingBottom: space.xxl },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: space.lg,
  },
  noticeText: { color: colors.muted, fontSize: 13, flex: 1 },
  error: {
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'flex-start',
    marginTop: space.lg,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,92,108,0.1)',
  },
  errorText: { color: colors.danger, fontSize: 14, flex: 1, lineHeight: 20 },
  running: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  howto: { marginTop: space.xxl, gap: space.md },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  stepText: { color: colors.muted, fontSize: 14, flex: 1, lineHeight: 20 },
  tabbar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  tab: { flex: 1, alignItems: 'center', paddingTop: 10, paddingBottom: 8, gap: 3 },
  tabLabel: { color: colors.faint, fontSize: 11, fontWeight: '700' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.accent2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
});
