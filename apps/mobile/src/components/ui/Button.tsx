import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { c, r, shadow, touch } from '@/theme';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'dark' | 'ghost' | 'danger' | 'light';

const look: Record<Variant, { bg: string; fg: string; border?: string; pressed: string }> = {
  primary: { bg: c.primary, fg: c.white, pressed: c.primaryDark },
  secondary: { bg: c.white, fg: c.title, border: c.primaryLighter, pressed: c.primaryLightest },
  dark: { bg: c.title, fg: c.white, pressed: '#1d2a44' },
  ghost: { bg: 'transparent', fg: c.primaryDark, pressed: c.primaryLighter },
  danger: { bg: c.error, fg: c.white, pressed: c.errorDark },
  light: { bg: c.white, fg: c.title, pressed: c.secondaryLightest },
};

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string; variant?: Variant; icon?: ReactNode; trailingIcon?: ReactNode; loading?: boolean; full?: boolean; size?: 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, variant = 'primary', icon, trailingIcon, loading, full, size = 'md', disabled, style, ...rest }: ButtonProps) {
  const l = look[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      aria-disabled={!!off} aria-busy={!!loading}
      disabled={off}
      hitSlop={4}
      style={({ pressed }) => [
        styles.base,
        { minHeight: size === 'lg' ? 52 : touch, backgroundColor: pressed ? l.pressed : l.bg, borderColor: l.border ?? 'transparent' },
        variant === 'secondary' && shadow,
        full && { alignSelf: 'stretch' },
        off && { opacity: variant === 'ghost' ? 0.5 : 0.55 },
        style,
      ]}
      {...rest}
    >
      {loading ? <ActivityIndicator color={l.fg} size="small" /> : icon}
      <Text variant="label" color={l.fg} numberOfLines={2} style={{ textAlign: 'center', flexShrink: 1 }}>{label}</Text>
      {!loading && trailingIcon}
    </Pressable>
  );
}

/** Round icon button (header actions, bookmarks). Always has an accessible label. */
export function IconButton({ label, children, onPress, size = touch, filled, style, badge, ...rest }: Omit<PressableProps, 'children' | 'style'> & {
  label: string; children: ReactNode; size?: number; filled?: boolean; style?: StyleProp<ViewStyle>; badge?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' },
        filled ? { backgroundColor: pressed ? c.primaryLightest : c.white, ...shadow } : { backgroundColor: pressed ? c.primaryLighter : 'transparent' },
        style,
      ]}
      {...rest}
    >
      {children}
      {badge && <View style={styles.badge} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingHorizontal: 20, paddingVertical: 10, borderRadius: r.pill, borderWidth: 1,
  },
  badge: { position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: c.tertiary, borderWidth: 1.5, borderColor: c.white },
});
