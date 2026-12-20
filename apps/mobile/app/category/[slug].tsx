import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, FlaskConical, SearchX, Shapes, SlidersHorizontal } from 'lucide-react-native';
import { CATEGORY_ICONS } from '@/components/Discover';
import { TenderCard } from '@/components/Tender';
import { Button, IconButton } from '@/components/ui/Button';
import { Banner, EmptyState, ErrorState, TenderCardSkeleton } from '@/components/ui/Primitives';
import { Text } from '@/components/ui/Text';
import { useI18n, useLabels } from '@/i18n';
import { useConfig, useTenderPages } from '@/queries';
import { c, r, tints, touch } from '@/theme';

/**
 * One work category's own page, opened from the Home category tiles or from Services:
 * its name in both languages, how many tenders are open, its sub-trades, and the newest open tenders in it.
 */
export default function CategoryScreen() {
  const { slug, subTrade: initialSub } = useLocalSearchParams<{ slug: string; subTrade?: string }>();
  const router = useRouter();
  const { t, lang } = useI18n();
  const cfg = useConfig();
  const L = useLabels(cfg.data);
  const index = cfg.data?.categories.findIndex((x) => x.slug === slug) ?? -1;
  const cat = index >= 0 ? cfg.data!.categories[index] : undefined;
  const [sub, setSub] = useState(initialSub && cat?.subTrades.some((s) => s.slug === initialSub) ? initialSub : '');
  const list = useTenderPages({ category: slug, subTrades: sub ? [sub] : [], sort: 'newest' }, 10);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const total = list.data?.pages[0]?.total;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  const top = (
    <View style={styles.bar}>
      <IconButton label={t.common.back} filled onPress={back}><ArrowLeft size={20} color={c.title} /></IconButton>
    </View>
  );
  if (cfg.isError) return <SafeAreaView style={{ flex: 1 }} edges={['top']}>{top}<View style={{ padding: 20 }}><ErrorState error={cfg.error} onRetry={() => cfg.refetch()} /></View></SafeAreaView>;
  if (!cfg.data) return <SafeAreaView style={{ flex: 1 }} edges={['top']}>{top}<View style={{ padding: 20, gap: 14 }}><TenderCardSkeleton /><TenderCardSkeleton /></View></SafeAreaView>;
  if (!cat) {
    return (
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>{top}
        <View style={{ padding: 20 }}>
          <EmptyState icon={<Shapes size={26} color={c.primaryDark} />} title={t.category.notFound} action={<Button label={t.nav.home} onPress={() => router.replace('/(tabs)')} />} />
        </View>
      </SafeAreaView>
    );
  }

  const Icon = CATEGORY_ICONS[cat.slug] ?? Shapes;
  const tint = tints[index % tints.length]!;
  const name = L.category(cat.slug) ?? cat.name;
  const other = lang === 'mr' ? cat.name : L.categoryMr(cat.slug);
  const sample = items.some((i) => i.isDevFixture);
  const toSearch = () => router.navigate({ pathname: '/(tabs)/search', params: { category: cat.slug, subTrades: sub, q: '' } });

  const header = (
    <View style={{ gap: 16, paddingBottom: 14 }}>
      <View style={[styles.hero, { backgroundColor: tint.bg }]}>
        <View style={styles.heroIcon}><Icon size={30} color={tint.fg} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="h1" accessibilityRole="header">{name}</Text>
          <Text variant="body" color={c.body}>{other}</Text>
          <Text variant="label" color={tint.fg} style={{ marginTop: 6 }} accessibilityLiveRegion="polite">
            {total == null ? t.common.loading : t.category.count(total)}
          </Text>
        </View>
      </View>

      {cat.subTrades.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text variant="label">{t.category.subTrades}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 20 }} accessibilityRole="radiogroup">
            {[{ slug: '', label: t.category.all }, ...cat.subTrades.map((s) => ({ slug: s.slug, label: L.subTrade(s.slug) }))].map((o) => {
              const on = sub === o.slug;
              return (
                <Pressable key={o.slug || 'all'} accessibilityRole="radio" aria-checked={on} accessibilityLabel={o.label} onPress={() => setSub(o.slug)}
                  style={({ pressed }) => [styles.pill, on ? styles.pillOn : { backgroundColor: pressed ? c.primaryLightest : c.white }]}>
                  <Text variant="small" weight="semibold" color={on ? c.white : c.title}>{o.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text variant="h2" accessibilityRole="header" style={{ flex: 1 }}>{t.category.newTenders}</Text>
        <Button label={t.search.filters} variant="ghost" icon={<SlidersHorizontal size={16} color={c.primary} />} onPress={toSearch} accessibilityLabel={t.category.searchIn} />
      </View>
      {sample && <Banner tone="attention" icon={<FlaskConical size={18} color={c.tertiaryDark} />}>{t.common.sampleBanner}</Banner>}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      {top}
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <TenderCard tender={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
          : list.isPending ? <View style={{ gap: 14 }}><TenderCardSkeleton /><TenderCardSkeleton /></View>
          : <EmptyState icon={<SearchX size={26} color={c.primaryDark} />} title={t.category.emptyTitle(name)} body={sub ? t.category.emptySubTradeBody : t.category.emptyBody}
              action={sub ? <Button label={t.category.all} variant="secondary" onPress={() => setSub('')} /> : undefined} />}
        ListFooterComponent={items.length ? (
          <View style={{ paddingVertical: 18, alignItems: 'center', gap: 12 }}>
            {list.isFetchingNextPage ? <ActivityIndicator color={c.primary} accessibilityLabel={t.search.loadingMore} />
              : !list.hasNextPage ? <Text variant="caption">{t.search.end}</Text> : null}
            <Button label={t.category.searchIn} variant="secondary" icon={<SlidersHorizontal size={16} color={c.title} />} onPress={toSearch} />
          </View>
        ) : undefined}
        onEndReached={() => { if (list.hasNextPage && !list.isFetchingNextPage) list.fetchNextPage(); }}
        onEndReachedThreshold={0.4}
        refreshing={list.isRefetching && !list.isFetchingNextPage}
        onRefresh={() => { void list.refetch(); }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' }}
        style={{ opacity: list.isPlaceholderData ? 0.7 : 1 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: r.card, padding: 18 },
  heroIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  pill: { minHeight: touch, paddingHorizontal: 16, borderRadius: r.pill, justifyContent: 'center', borderWidth: 1.5, borderColor: c.primaryLighter },
  pillOn: { backgroundColor: c.title, borderColor: c.title },
});
