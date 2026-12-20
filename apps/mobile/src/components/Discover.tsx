import { forwardRef } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import {
  Boxes, Building2, ChevronRight, HardHat, Monitor, Search, Shapes, Sprout, Truck, Wrench, X, Zap, type LucideIcon,
} from 'lucide-react-native';
import type { Category } from '@tenderdekho/shared';
import { useI18n, useLabels } from '@/i18n';
import { useConfig } from '@/queries';
import { c, r, shadow, tints, touch } from '@/theme';
import { Text, useFontStyle } from './ui/Text';

/** Icons per API category slug (all verified in lucide-react-native 1.94). Unknown slugs get a generic icon. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  civil: HardHat, transport: Truck, electrical: Zap, plumbing: Wrench, facilities: Building2, agriculture: Sprout, it: Monitor, supply: Boxes,
};

export const SearchBar = forwardRef<TextInputInstance, TextInputProps & { value: string; onChangeText: (v: string) => void }>(function SearchBar({ value, onChangeText, ...rest }, ref) {
  const { t } = useI18n();
  const font = useFontStyle();
  return (
    <View style={styles.search}>
      <Search size={20} color={c.body} />
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        placeholder={t.home.searchPlaceholder}
        placeholderTextColor={c.label}
        accessibilityLabel={t.common.search}
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.searchInput, font]}
        {...rest}
      />
      {!!value && (
        <Pressable accessibilityRole="button" accessibilityLabel={t.common.clear} onPress={() => onChangeText('')} hitSlop={8} style={styles.clear}>
          <X size={18} color={c.title} />
        </Pressable>
      )}
    </View>
  );
});

/**
 * Two-column category tiles from the API taxonomy, labelled in English and Marathi.
 * Each tile opens that category's own page (it is navigation, not a filter).
 */
export function CategoryGrid({ onOpen, categories }: { onOpen: (slug: string) => void; categories?: Category[] }) {
  const { lang, t } = useI18n();
  const { data: cfg } = useConfig();
  const L = useLabels(cfg);
  const list = categories ?? cfg?.categories ?? [];
  return (
    <View style={styles.grid}>
      {list.map((cat, i) => {
        const Icon = CATEGORY_ICONS[cat.slug] ?? Shapes;
        const tint = tints[i % tints.length]!;
        const primary = lang === 'mr' ? L.categoryMr(cat.slug) : cat.name;
        const secondary = lang === 'mr' ? cat.name : L.categoryMr(cat.slug);
        return (
          <Pressable
            key={cat.slug}
            accessibilityRole="link"
            accessibilityLabel={`${primary}, ${secondary}`}
            accessibilityHint={t.category.open(primary)}
            onPress={() => onOpen(cat.slug)}
            style={({ pressed }) => [styles.tile, { backgroundColor: pressed ? c.primaryLightest : c.white }, pressed && { transform: [{ scale: 0.98 }] }]}
          >
            <View style={styles.tileTop}>
              <View style={[styles.tileIcon, { backgroundColor: tint.bg }]}><Icon size={22} color={tint.fg} /></View>
              <ChevronRight size={18} color={c.body} />
            </View>
            <View style={{ gap: 2 }}>
              <Text variant="label" style={styles.word}>{primary}</Text>
              <Text variant="caption" color={c.body} style={styles.word}>{secondary}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.white, borderRadius: r.pill, paddingLeft: 18, paddingRight: 6, minHeight: 56, ...shadow },
  searchInput: { flex: 1, minHeight: 52, fontSize: 15, color: c.title },
  clear: { width: touch, height: touch, borderRadius: touch / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primaryLightest },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  // Two tiles per row. Icon and arrow on top, the name below across the full tile width so words never split.
  tile: { flexBasis: '47%', flexGrow: 1, minHeight: 112, gap: 12, padding: 14, borderRadius: r.tile, ...shadow },
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // Rounded square, matching the app's card and tile corners.
  tileIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  // Wrap only between words (web would otherwise break long words mid-word).
  word: Platform.OS === 'web' ? ({ wordBreak: 'keep-all', overflowWrap: 'normal' } as object) : {},
});
