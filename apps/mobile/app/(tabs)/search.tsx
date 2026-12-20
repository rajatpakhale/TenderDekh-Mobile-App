import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SearchX, SlidersHorizontal } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { SearchBar } from '@/components/Discover';
import { TenderCard } from '@/components/Tender';
import { Button } from '@/components/ui/Button';
import { PillRadios, SelectField } from '@/components/ui/Field';
import { Banner, Chip, EmptyState, ErrorState, TenderCardSkeleton } from '@/components/ui/Primitives';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { formatMoney, useI18n, useLabels } from '@/i18n';
import { useConfig, useMe, useTenderPages, type TenderFilters } from '@/queries';
import { c, TAB_BAR_SPACE } from '@/theme';

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default function SearchScreen() {
  const { t, lang } = useI18n();
  const params = useLocalSearchParams<{ q?: string; category?: string; subTrades?: string }>();
  const { data: cfg } = useConfig();
  const { data: me } = useMe();
  const L = useLabels(cfg);
  const [q, setQ] = useState(one(params.q));
  const [dq, setDq] = useState(q);
  const [f, setF] = useState<Omit<TenderFilters, 'q'> & { value?: '' | 'mine' }>({
    category: one(params.category), subTrades: one(params.subTrades) ? one(params.subTrades).split(',') : [], sort: 'newest',
  });
  const [sheet, setSheet] = useState(false);

  // Arriving from Home or Services with new params replaces those filters, keeping the others.
  useEffect(() => {
    if (params.q !== undefined) { setQ(one(params.q)); setDq(one(params.q)); }
    if (params.category !== undefined || params.subTrades !== undefined) {
      setF((x) => ({ ...x, category: one(params.category), subTrades: one(params.subTrades) ? one(params.subTrades).split(',') : [] }));
    }
  }, [params.q, params.category, params.subTrades]);
  useEffect(() => { const id = setTimeout(() => setDq(q), 350); return () => clearTimeout(id); }, [q]);

  const b = me?.business;
  const myRange = b && (b.preferredValueMin != null || b.preferredValueMax != null) ? { min: b.preferredValueMin, max: b.preferredValueMax } : null;
  const rangeLabel = myRange ? `${myRange.min != null ? formatMoney(myRange.min, lang) : '₹0'} – ${myRange.max != null ? formatMoney(myRange.max, lang) : '∞'}` : '';
  const hasPrefs = !!me && (me.preferences.categories.length > 0 || !!me.user.district);

  const query: TenderFilters = useMemo(() => ({
    q: dq, quick: f.quick, district: f.district, category: f.category, subTrades: f.subTrades, sort: f.sort === 'fit' && !hasPrefs ? 'newest' : f.sort,
    ...(f.value === 'mine' && myRange ? { minValue: myRange.min ?? undefined, maxValue: myRange.max ?? undefined } : {}),
  }), [dq, f, hasPrefs, myRange?.min, myRange?.max]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = useTenderPages(query, 10);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const total = list.data?.pages[0]?.total ?? 0;
  const activeCount = [f.district, f.category, f.subTrades?.length ? 'x' : '', f.value, f.sort && f.sort !== 'newest' ? 'x' : ''].filter(Boolean).length;
  const subOptions = cfg?.categories.find((x) => x.slug === f.category)?.subTrades ?? [];
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const clearAll = () => { setQ(''); setDq(''); setF({ sort: 'newest', subTrades: [] }); };

  const header = (
    <View style={{ gap: 14, paddingBottom: 6 }}>
      <Text variant="h1" accessibilityRole="header">{t.search.title}</Text>
      <SearchBar value={q} onChangeText={setQ} placeholder={t.search.placeholder} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 8 }} style={{ marginHorizontal: -20 }}>
        <View style={{ width: 12 }} />
        <Button label={activeCount ? t.search.filterCount(activeCount) : t.search.filters} variant={activeCount ? 'dark' : 'secondary'}
          icon={<SlidersHorizontal size={18} color={activeCount ? c.white : c.title} />} onPress={() => setSheet(true)} />
        {(cfg?.quickFilters ?? []).map((qf) => (
          <Chip key={qf.value} label={t.search.quick[qf.value] ?? qf.label} selected={f.quick === qf.value} onPress={() => set({ quick: f.quick === qf.value ? undefined : qf.value })} />
        ))}
      </ScrollView>
      {(f.category || f.district) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {f.category && <Chip removable label={L.category(f.category) ?? f.category} selected onPress={() => set({ category: '', subTrades: [] })} accessibilityLabel={`${t.common.clear} ${L.category(f.category)}`} />}
          {f.subTrades?.map((s) => <Chip removable key={s} label={L.subTrade(s)} accessibilityLabel={`${t.common.clear} ${L.subTrade(s)}`} selected onPress={() => set({ subTrades: f.subTrades!.filter((x) => x !== s) })} />)}
          {f.district && <Chip removable label={L.district(f.district) ?? f.district} selected onPress={() => set({ district: '' })} accessibilityLabel={`${t.common.clear} ${L.district(f.district)}`} />}
        </View>
      )}
      {f.value === 'mine' && myRange && <Text variant="caption">{t.search.valueHidden}</Text>}
      {list.data && <Text variant="h3" accessibilityLiveRegion="polite">{t.search.results(total)}</Text>}
      {items.some((i) => i.isDevFixture) && <Banner tone="attention">{t.common.sampleBanner}</Banner>}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <AppHeader />
      <FlatList
        data={list.isPending || (list.isError && !items.length) ? [] : items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <TenderCard tender={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
            : list.isPending ? <View style={{ gap: 14 }}><TenderCardSkeleton /><TenderCardSkeleton /></View>
            : <EmptyState icon={<SearchX size={26} color={c.primaryDark} />} title={t.search.noResultsTitle} body={t.search.noResultsBody}
                action={<Button label={t.common.clearAll} variant="secondary" onPress={clearAll} />} />
        }
        ListFooterComponent={items.length ? (
          <View style={{ paddingVertical: 18, alignItems: 'center' }}>
            {list.isFetchingNextPage ? <ActivityIndicator color={c.primary} accessibilityLabel={t.search.loadingMore} />
              : !list.hasNextPage ? <Text variant="caption">{t.search.end}</Text> : null}
          </View>
        ) : undefined}
        onEndReached={() => { if (list.hasNextPage && !list.isFetchingNextPage) list.fetchNextPage(); }}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.page, { paddingBottom: TAB_BAR_SPACE + 40 }]}
        style={{ opacity: list.isPlaceholderData ? 0.7 : 1 }}
      />

      <Sheet open={sheet} onClose={() => setSheet(false)} title={t.search.filters}>
        {cfg && (
          <>
            <SelectField label={t.search.district} hideOptional searchable value={f.district ?? ''} placeholder={t.search.anyDistrict}
              options={cfg.districts.map((d) => ({ value: d.slug, label: L.district(d.slug) ?? d.name }))} onChange={(v) => set({ district: v })} />
            <SelectField label={t.search.category} hideOptional value={f.category ?? ''} placeholder={t.search.anyCategory}
              options={cfg.categories.map((x) => ({ value: x.slug, label: L.category(x.slug) ?? x.name }))} onChange={(v) => set({ category: v, subTrades: [] })} />
            {subOptions.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text variant="label">{t.search.subTrade}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {subOptions.map((s) => {
                    const on = !!f.subTrades?.includes(s.slug);
                    return <Chip key={s.slug} label={L.subTrade(s.slug)} selected={on} onPress={() => set({ subTrades: on ? f.subTrades!.filter((x) => x !== s.slug) : [...(f.subTrades ?? []), s.slug] })} />;
                  })}
                </View>
              </View>
            )}
            <SelectField label={t.search.value} hideOptional value={f.value === 'mine' && myRange ? 'mine' : ''} placeholder={t.search.anyValue}
              options={myRange ? [{ value: 'mine' as const, label: t.search.myRange(rangeLabel) }] : []} onChange={(v) => set({ value: v })}
              hint={myRange ? undefined : t.search.myRangeUnset} />
            <PillRadios label={t.search.sort} required columns={2} value={f.sort ?? 'newest'}
              options={(cfg.sortOptions ?? []).map((o) => ({ value: o.value, label: t.search.sorts[o.value] ?? o.label }))
                .filter((o) => o.value !== 'fit' || hasPrefs)}
              onChange={(v) => set({ sort: v })} />
            {!hasPrefs && <Text variant="caption">{t.search.fitNeedsPrefs}</Text>}
            <View style={{ gap: 10, marginTop: 6 }}>
              <Button label={list.data ? `${t.common.apply} · ${total}` : t.common.apply} size="lg" full onPress={() => setSheet(false)} />
              <Button label={t.common.clearAll} variant="ghost" full onPress={() => setF((x) => ({ quick: x.quick, sort: 'newest', subTrades: [] }))} />
            </View>
          </>
        )}
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, maxWidth: 720, width: '100%', alignSelf: 'center' },
});
