import { useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Building2, FlaskConical, SearchX } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { CategoryGrid, SearchBar } from '@/components/Discover';
import { TenderCard } from '@/components/Tender';
import { Button } from '@/components/ui/Button';
import { Banner, EmptyState, ErrorState, IconCircle, TenderCardSkeleton } from '@/components/ui/Primitives';
import { Text } from '@/components/ui/Text';
import { useI18n, useLabels } from '@/i18n';
import { useConfig, useMe, useTenderPages } from '@/queries';
import { useTour, useTourTarget } from '@/tour/Tour';
import { c, TAB_BAR_SPACE } from '@/theme';

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => { const id = setTimeout(() => setV(value), ms); return () => clearTimeout(id); }, [value, ms]);
  return v;
}

/** Category-first Discover home: search, category tiles directly below it, then newest matching tenders. */
export default function Home() {
  const { t } = useI18n();
  const router = useRouter();
  const me = useMe();
  const { data: cfg } = useConfig();
  const L = useLabels(cfg);
  const tour = useTour();
  const scroll = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const dq = useDebounced(q, 350);
  const list = useTenderPages({ q: dq, category, sort: 'newest' }, 8);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const total = list.data?.pages[0]?.total ?? 0;

  const searchTarget = useTourTarget('home-search');
  const catTarget = useTourTarget('home-categories');
  const { registerScroller, maybeAutostart } = tour;
  useEffect(() => registerScroller(scroll, () => scrollY.current), [registerScroller]);
  // Start the first-run tour once the signed-in Home has real content to point at.
  useEffect(() => { if (me.data && items.length > 0) maybeAutostart(); }, [me.data, items.length, maybeAutostart]);

  const firstName = me.data?.user.fullName?.split(/\s+/)[0];
  const skipped = me.data && !me.data.user.onboardingComplete;
  const sample = items.some((i) => i.isDevFixture);
  const heading = dq.trim() ? t.home.showingFor(dq.trim()) : category ? t.home.newTendersIn(L.category(category) ?? category) : t.home.newTenders;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <AppHeader />
      <ScrollView
        ref={scroll}
        onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={32}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.page, { paddingBottom: TAB_BAR_SPACE + 40 }]}
        refreshControl={<RefreshControl refreshing={list.isRefetching && !list.isFetchingNextPage} onRefresh={() => { void list.refetch(); }} tintColor={c.primary} />}
      >
        <View style={{ gap: 4 }}>
          <Text variant="h1" accessibilityRole="header">{firstName && me.data ? t.home.helloName(firstName) : t.home.hello}</Text>
          <Text variant="body">{t.home.sub}</Text>
        </View>

        <View {...searchTarget}>
          <SearchBar value={q} onChangeText={setQ} onSubmitEditing={() => router.navigate({ pathname: '/(tabs)/search', params: { q } })} />
        </View>

        <View {...catTarget} style={{ gap: 12 }}>
          <View style={styles.row}>
            <Text variant="h2" accessibilityRole="header" style={{ flex: 1 }}>{t.home.exploreCategories}</Text>
            {!!category && <Button label={t.home.clearCategory} variant="ghost" onPress={() => setCategory('')} />}
          </View>
          <CategoryGrid selected={category} onSelect={setCategory} />
        </View>

        {skipped && (
          <View style={styles.highlight}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <IconCircle bg="rgba(255,255,255,0.6)"><Building2 size={22} color={c.secondaryDark} /></IconCircle>
              <View style={{ flex: 1 }}>
                <Text variant="h3">{t.home.completeProfile}</Text>
                <Text variant="small" color={c.title}>{t.home.completeProfileBody}</Text>
              </View>
            </View>
            <Button label={t.home.completeProfileCta} variant="light" full onPress={() => router.push('/onboarding')} trailingIcon={<ArrowRight size={18} color={c.title} />} />
          </View>
        )}

        <View style={{ gap: 12 }}>
          <View style={styles.row}>
            <Text variant="h2" accessibilityRole="header" style={{ flex: 1 }}>{heading}</Text>
            {total > items.length && (
              <Button label={t.common.seeAll} variant="ghost" onPress={() => router.navigate({ pathname: '/(tabs)/search', params: { q: dq, category } })} />
            )}
          </View>
          {sample && <Banner tone="attention" icon={<FlaskConical size={18} color={c.tertiaryDark} />}>{t.common.sampleBanner}</Banner>}

          {list.isError && !items.length ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
            : list.isPending ? <><TenderCardSkeleton /><TenderCardSkeleton /></>
            : items.length === 0 ? (
              <EmptyState icon={<SearchX size={26} color={c.primaryDark} />} title={t.home.noneTitle} body={t.home.noneBody}
                action={<Button label={t.common.clearAll} variant="secondary" onPress={() => { setQ(''); setCategory(''); }} />} />
            ) : (
              <View style={{ gap: 14, opacity: list.isPlaceholderData ? 0.6 : 1 }}>
                {items.map((tender, i) => <TenderCard key={tender.id} tender={tender} first={i === 0} />)}
                {list.hasNextPage && (
                  <Button label={list.isFetchingNextPage ? t.search.loadingMore : t.common.seeAll} variant="secondary" loading={list.isFetchingNextPage}
                    onPress={() => router.navigate({ pathname: '/(tabs)/search', params: { q: dq, category } })} />
                )}
              </View>
            )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, gap: 22, maxWidth: 720, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  highlight: { backgroundColor: c.secondaryLighter, borderRadius: 24, padding: 16, gap: 14, borderWidth: 1, borderColor: '#DBF1CF' },
});
