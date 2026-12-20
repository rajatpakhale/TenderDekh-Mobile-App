import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowUpRight, Shapes } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { CATEGORY_ICONS } from '@/components/Discover';
import { Card, ErrorState, IconCircle, Loading } from '@/components/ui/Primitives';
import { Text } from '@/components/ui/Text';
import { useI18n, useLabels } from '@/i18n';
import { useConfig } from '@/queries';
import { c, r, tints, touch, TAB_BAR_SPACE } from '@/theme';

/** Services = the supported work categories from the API taxonomy, each opening its category page. No marketplace. */
export default function Services() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const cfg = useConfig();
  const L = useLabels(cfg.data);
  // Same destination as the Home category tiles: the category's own page (optionally opened on one sub-trade).
  const open = (category: string, subTrade?: string) => router.push({ pathname: '/category/[slug]', params: { slug: category, ...(subTrade ? { subTrade } : {}) } });

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <AppHeader />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 14, paddingBottom: TAB_BAR_SPACE + 40, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
        <Text variant="h1" accessibilityRole="header">{t.services.title}</Text>
        <Text variant="body">{t.services.sub}</Text>
        {cfg.isError ? <ErrorState error={cfg.error} onRetry={() => cfg.refetch()} /> : !cfg.data ? <Loading /> : cfg.data.categories.map((cat, i) => {
          const Icon = CATEGORY_ICONS[cat.slug] ?? Shapes;
          const tint = tints[i % tints.length]!;
          const name = L.category(cat.slug) ?? cat.name;
          const other = lang === 'mr' ? cat.name : L.categoryMr(cat.slug);
          return (
            <Card key={cat.slug} padded={false}>
              <Pressable accessibilityRole="link" accessibilityLabel={t.services.allIn(name)} onPress={() => open(cat.slug)}
                style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: r.card }, pressed && { backgroundColor: c.primaryLightest }]}>
                <IconCircle bg={tint.bg} size={48}><Icon size={24} color={tint.fg} /></IconCircle>
                <View style={{ flex: 1 }}>
                  <Text variant="h3">{name}</Text>
                  <Text variant="caption">{other}</Text>
                </View>
                <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: c.primaryLighter, alignItems: 'center', justifyContent: 'center' }}>
                  <ArrowUpRight size={20} color={c.title} />
                </View>
              </Pressable>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingBottom: 14 }}>
                {cat.subTrades.length === 0 ? <Text variant="caption">{t.services.noSubTrades}</Text> : cat.subTrades.map((s) => (
                  <Pressable key={s.slug} accessibilityRole="link" onPress={() => open(cat.slug, s.slug)}
                    style={({ pressed }) => [{ minHeight: touch - 4, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 999, backgroundColor: pressed ? c.primaryLighter : c.primaryLightest }]}>
                    <Text variant="small" weight="semibold" color={c.primaryDark}>{L.subTrade(s.slug)}</Text>
                  </Pressable>
                ))}
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
