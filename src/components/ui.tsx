import { FontAwesome6, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { SITES, type SiteId } from '../lib/sites';
import { colors, font, gradient, radius, space } from '../theme';

type IonName = ComponentProps<typeof Ionicons>['name'];

export function GradientButton({
  label,
  icon,
  onPress,
  disabled,
  loading,
  style,
}: {
  label: string;
  icon?: IonName;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}) {
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [{ opacity: off ? 0.5 : pressed ? 0.85 : 1 }, style]}
    >
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.gradBtn}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            {icon && <Ionicons name={icon} size={20} color="#fff" />}
            <Text style={s.gradLabel}>{label}</Text>
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  color = colors.text,
  size = 20,
  tone = 'surface',
}: {
  icon: IonName;
  onPress: () => void;
  label: string;
  color?: string;
  size?: number;
  tone?: 'surface' | 'ghost' | 'danger';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [
        s.iconBtn,
        tone === 'ghost' && { backgroundColor: 'transparent', borderColor: 'transparent' },
        tone === 'danger' && { backgroundColor: 'rgba(255,92,108,0.12)', borderColor: 'transparent' },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Ionicons name={icon} size={size} color={tone === 'danger' ? colors.danger : color} />
    </Pressable>
  );
}

export function SiteIcon({ site, size = 16, color }: { site: SiteId; size?: number; color?: string }) {
  const s0 = SITES[site];
  if (s0.icon === 'link') return <Ionicons name="link" size={size} color={color ?? s0.color} />;
  return <FontAwesome6 name={s0.icon} brand size={size} color={color ?? s0.color} />;
}

export function SiteBadge({ site }: { site: SiteId }) {
  const s0 = SITES[site];
  return (
    <View style={[s.badge, { backgroundColor: s0.color + '22' }]}>
      <SiteIcon site={site} size={12} />
      <Text style={[s.badgeText, { color: s0.color }]}>{s0.name}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Chip({
  label,
  active,
  onPress,
  icon,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  icon?: IonName;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [s.chip, active && s.chipActive, pressed && { opacity: 0.8 }]}
    >
      {icon && <Ionicons name={icon} size={14} color={active ? '#fff' : colors.muted} />}
      <Text style={[s.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function ProgressBar({ value, tone = 'accent' }: { value: number; tone?: 'accent' | 'success' | 'danger' | 'muted' }) {
  const pct = Math.max(2, Math.min(100, value));
  const solid = tone === 'success' ? colors.success : tone === 'danger' ? colors.danger : colors.faint;
  return (
    <View style={s.track}>
      {tone === 'accent' ? (
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[s.fill, { width: `${pct}%` }]} />
      ) : (
        <View style={[s.fill, { width: `${pct}%`, backgroundColor: solid }]} />
      )}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={s.sectionRow}>
      <Text style={s.section}>{children}</Text>
      {right}
    </View>
  );
}

const s = StyleSheet.create({
  gradBtn: {
    height: 54,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
  gradLabel: { color: '#fff', fontSize: 16, fontWeight: '700' },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  badgeText: { ...font.tiny },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surface2, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.xl,
    marginBottom: space.md,
  },
  section: { color: colors.muted, ...font.tiny, textTransform: 'uppercase' },
});
