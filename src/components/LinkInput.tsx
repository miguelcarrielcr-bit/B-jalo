import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { detectSite, extractUrl, MAIN_SITES } from '../lib/sites';
import { colors, radius, space } from '../theme';
import { SiteIcon } from './ui';

export function LinkInput({
  value,
  onChange,
  onSubmit,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
}) {
  const url = extractUrl(value);
  const site = url ? detectSite(url) : null;

  const paste = async () => {
    const text = await Clipboard.getStringAsync();
    if (text) onChange(extractUrl(text) ?? text.trim());
  };

  return (
    <View>
      <View style={[s.box, url && s.boxActive]}>
        <Ionicons name="link" size={20} color={url ? colors.accent : colors.faint} />
        <TextInput
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
          placeholder="Pega aquí el link del video"
          placeholderTextColor={colors.faint}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="search"
          style={s.input}
          accessibilityLabel="Link del video"
        />
        {value ? (
          <Pressable onPress={() => onChange('')} hitSlop={10} accessibilityLabel="Borrar link">
            <Ionicons name="close-circle" size={20} color={colors.faint} />
          </Pressable>
        ) : (
          <Pressable onPress={paste} style={s.paste} accessibilityRole="button" accessibilityLabel="Pegar">
            <Ionicons name="clipboard-outline" size={16} color={colors.text} />
            <Text style={s.pasteText}>Pegar</Text>
          </Pressable>
        )}
      </View>

      <View style={s.sites}>
        {MAIN_SITES.map((x) => {
          const on = site === x.id;
          return (
            <View
              key={x.id}
              style={[s.site, on && { borderColor: x.color, backgroundColor: x.color + '1A' }]}
            >
              <SiteIcon site={x.id} size={13} color={on ? x.color : colors.muted} />
              <Text style={[s.siteText, on && { color: x.color }]}>{x.name}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    height: 58,
  },
  boxActive: { borderColor: colors.accent },
  input: { flex: 1, minWidth: 0, color: colors.text, fontSize: 15, height: '100%' },
  paste: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface2,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    height: 40,
  },
  pasteText: { color: colors.text, fontWeight: '700', fontSize: 14 },
  sites: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.md },
  site: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  siteText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
});
