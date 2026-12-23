import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useI18n } from '@/i18n';
import { c } from '@/theme';

type Weight = 'regular' | 'semibold' | 'bold';
type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'caption' | 'label';

const sizes: Record<Variant, { fontSize: number; lineHeight: number; weight: Weight; color: string }> = {
  display: { fontSize: 30, lineHeight: 36, weight: 'semibold', color: c.title },
  h1: { fontSize: 26, lineHeight: 32, weight: 'semibold', color: c.title },
  h2: { fontSize: 20, lineHeight: 26, weight: 'bold', color: c.title },
  h3: { fontSize: 16, lineHeight: 22, weight: 'bold', color: c.title },
  body: { fontSize: 15, lineHeight: 22, weight: 'regular', color: c.body },
  small: { fontSize: 13, lineHeight: 18, weight: 'regular', color: c.body },
  caption: { fontSize: 12, lineHeight: 16, weight: 'regular', color: c.body },
  label: { fontSize: 14, lineHeight: 20, weight: 'semibold', color: c.title },
};

/** Families loaded in app/_layout.tsx. Noto Sans Devanagari includes Latin glyphs, so mixed text renders in one family. */
export const fontFamily = (lang: 'en' | 'mr', w: Weight) =>
  `${lang === 'mr' ? 'NotoSansDevanagari' : 'NotoSans'}_${w === 'bold' ? '700Bold' : w === 'semibold' ? '600SemiBold' : '400Regular'}`;

export function useFontStyle(w: Weight = 'regular'): TextStyle {
  const { lang } = useI18n();
  return { fontFamily: fontFamily(lang, w) };
}

export function Text({ variant = 'body', weight, color, style, ...rest }: TextProps & { variant?: Variant; weight?: Weight; color?: string }) {
  const { lang } = useI18n();
  const s = sizes[variant];
  // Devanagari needs extra line height for matras above and below the line.
  const lh = lang === 'mr' ? Math.round(s.lineHeight * 1.18) : s.lineHeight;
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      style={[{ fontFamily: fontFamily(lang, weight ?? s.weight), fontSize: s.fontSize, lineHeight: lh, color: color ?? s.color }, style]}
      {...rest}
    />
  );
}
