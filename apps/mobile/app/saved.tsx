import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Bookmark, BriefcaseBusiness, Info } from 'lucide-react-native';
import { useSignInPrompt } from '@/components/SignInPrompt';
import { TenderCard } from '@/components/Tender';
import { Button, IconButton } from '@/components/ui/Button';
import { Banner, EmptyState, ErrorState, Loading, Segmented, TenderCardSkeleton } from '@/components/ui/Primitives';
import { Text } from '@/components/ui/Text';
import { formatDate, useI18n } from '@/i18n';
import { useMe, usePipeline, useTracked } from '@/queries';
import { c } from '@/theme';

/** Saved tenders (opened from Profile): Tracked, with a toggle to the Bid Pipeline (only the documented "Shortlisted" stage). */
export default function Saved() {
  const { t, lang } = useI18n();
  const params = useLocalSearchParams<{ view?: string }>();
  const router = useRouter();
  const me = useMe();
  const { openSignIn } = useSignInPrompt();
  const [view, setView] = useState<'tracked' | 'pipeline'>(params.view === 'pipeline' ? 'pipeline' : 'tracked');
  const tracked = useTracked(!!me.data && view === 'tracked');
  const pipeline = usePipeline(!!me.data && view === 'pipeline');
  const q = view === 'tracked' ? tracked : pipeline;

  const discover = <Button label={t.saved.discover} onPress={() => router.navigate('/(tabs)')} />;

  let body: React.ReactNode;
  if (me.isLoading) body = <Loading />;
  else if (!me.data) {
    body = (
      <View style={{ paddingHorizontal: 20 }}>
        <EmptyState icon={<Bookmark size={26} color={c.primaryDark} />} title={t.signIn.signedOutTitle} body={t.signIn.saved}
          action={<Button label={t.signIn.title} onPress={() => openSignIn(t.signIn.saved)} />} />
      </View>
    );
  } else {
    const items = q.data?.items ?? [];
    body = (
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <View style={{ gap: 6 }}>
            <TenderCard tender={item} />
            {view === 'pipeline' && item.pipelineAddedAt && <Text variant="caption" style={{ paddingHorizontal: 6 }}>{t.saved.addedOn(formatDate(item.pipelineAddedAt, lang) ?? '')}</Text>}
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        ListHeaderComponent={
          <View style={{ gap: 12, paddingBottom: 6 }}>
            {view === 'pipeline' && items.length > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', backgroundColor: c.title, borderRadius: 999, paddingLeft: 14, paddingRight: 5, paddingVertical: 5 }}>
                <Text variant="label" color={c.white}>{t.saved.shortlisted}</Text>
                <View style={{ minWidth: 28, height: 28, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="caption" weight="bold">{items.length}</Text>
                </View>
              </View>
            )}
            {view === 'tracked' && items.length > 0 && <Text variant="h3">{t.saved.trackedCount(items.length)}</Text>}
          </View>
        }
        ListEmptyComponent={
          q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
            : q.isPending ? <View style={{ gap: 14 }}><TenderCardSkeleton /><TenderCardSkeleton /></View>
            : view === 'tracked'
              ? <EmptyState icon={<Bookmark size={26} color={c.primaryDark} />} title={t.saved.emptyTrackedTitle} body={t.saved.emptyTrackedBody} action={discover} />
              : <EmptyState icon={<BriefcaseBusiness size={26} color={c.primaryDark} />} title={t.saved.emptyPipelineTitle} body={t.saved.emptyPipelineBody} action={discover} />
        }
        ListFooterComponent={view === 'pipeline' && items.length > 0 ? <View style={{ marginTop: 14 }}><Banner icon={<Info size={18} color={c.primary} />}>{t.saved.pipelineNote}</Banner></View> : undefined}
        refreshing={q.isRefetching}
        onRefresh={() => q.refetch()}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' }}
      />
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <View style={{ paddingHorizontal: 20, gap: 14, paddingBottom: 12, paddingTop: 8, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton label={t.common.back} filled onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'))}><ArrowLeft size={20} color={c.title} /></IconButton>
          <Text variant="h1" accessibilityRole="header" style={{ flex: 1 }}>{t.profile.savedSection}</Text>
        </View>
        <Segmented value={view} onChange={setView} options={[{ value: 'tracked', label: t.saved.tracked }, { value: 'pipeline', label: t.saved.pipeline }]} />
      </View>
      <View style={{ flex: 1 }}>{body}</View>
    </SafeAreaView>
  );
}
