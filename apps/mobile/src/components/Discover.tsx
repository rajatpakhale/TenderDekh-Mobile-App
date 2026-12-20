import { forwardRef } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import {
  Boxes, Building2, Check, HardHat, Monitor, Search, Shapes, Sprout, Truck, Wrench, X, Zap, type LucideIcon,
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

/** Two-column category tiles from the API taxonomy; shows the label in both English and Marathi. */
export function CategoryGrid({ selected, onSelect, categories }: { selected: string; onSelect: (slug: string) => void; categories?: Category[] }) {
  const { lang } = useI18n();
  const { data: cfg } = useConfig();
  const L = useLabels(cfg);
  const list = categories ?? cfg?.categories ?? [];
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {list.map((cat, i) => {
        const Icon = CATEGORY_ICONS[cat.slug] ?? Shapes;
        const tint = tints[i % tints.length]!;
        const on = selected === cat.slug;
        const primary = lang === 'mr' ? L.categoryMr(cat.slug) : cat.name;
        const secondary = lang === 'mr' ? cat.name : L.categoryMr(cat.slug);
        return (
          <Pressable
            key={cat.slug}
            accessibilityRole="radio"
            aria-checked={on}
            accessibilityLabel={`${primary}, ${secondary}`}
            onPress={() => onSelect(on ? '' : cat.slug)}
            style={({ pressed }) => [styles.tile, on ? styles.tileOn : { backgroundColor: pressed ? c.primaryLightest : c.white }, pressed && { transform: [{ scale: 0.98 }] }]}
          >
            <View style={[styles.tileIcon, { backgroundColor: on ? c.title : tint.bg }]}>
              {on ? <Check size={22} color={c.white} /> : <Icon size={22} color={tint.fg} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="label" numberOfLines={2}>{primary}</Text>
              <Text variant="caption" numberOfLines={2} color={c.body}>{secondary}</Text>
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
  tile: { flexBasis: '47%', flexGrow: 1, minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: r.tile, borderWidth: 1.5, borderColor: 'transparent', ...shadow },
  tileOn: { backgroundColor: c.primaryLighter, borderColor: c.primary },
  tileIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
