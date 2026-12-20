import { FlatList, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, BellOff, CalendarClock, ChevronRight, FileWarning, Info } from 'lucide-react-native';
import type { AlertItem } from '@tenderdekho/shared';
import { IconButton } from '@/components/ui/Button';
import { Badge, Banner, EmptyState, ErrorState, IconCircle, TenderCardSkeleton } from '@/components/ui/Primitives';
import { Text } from '@/components/ui/Text';
import { formatDate, relativeTime, useI18n, useLabels } from '@/i18n';
import { useAlerts, useConfig } from '@/queries';
import { c, r, shadow } from '@/theme';

const API_DEFAULT_CORRIGENDUM = 'A corrigendum was issued for this tender.';

/** In-app alerts from GET /api/alerts: closing-soon reminders and corrigenda. No push delivery exists yet. */
export default function AlertsScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const q = useAlerts();
  const { data: cfg } = useConfig();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 }}>
        <IconButton label={t.common.back} filled onPress={back}><ArrowLeft size={20} color={c.title} /></IconButton>
        <Text variant="h1" accessibilityRole="header" style={{ flex: 1 }}>{t.alerts.title}</Text>
      </View>
      <FlatList
        data={q.data?.items ?? []}
        keyExtractor={(a) => a.id}
        renderItem={({ item }) => <AlertRow a={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={
          <View style={{ gap: 10, paddingBottom: 14 }}>
            {cfg && <Text variant="small">{t.alerts.sub(cfg.alertWindows.closingSoonDays, cfg.alertWindows.corrigendumLookbackDays)}</Text>}
            <Banner icon={<Info size={18} color={c.primary} />}>{t.alerts.deliveryNote}</Banner>
          </View>
        }
        ListEmptyComponent={q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
          : q.isPending ? <View style={{ gap: 10 }}><TenderCardSkeleton /><TenderCardSkeleton /></View>
          : <EmptyState icon={<BellOff size={26} color={c.primaryDark} />} title={t.alerts.emptyTitle} body={t.alerts.emptyBody} />}
        refreshing={q.isRefetching}
        onRefresh={() => q.refetch()}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, maxWidth: 720, width: '100%', alignSelf: 'center' }}
      />
    </SafeAreaView>
  );
}

function AlertRow({ a }: { a: AlertItem }) {
  const { t, lang } = useI18n();
  const { data: cfg } = useConfig();
  const L = useLabels(cfg);
  const router = useRouter();
  const closing = a.type === 'closing_soon';
  const when = closing ? t.alerts.closes(relativeTime(a.at, lang)) : t.alerts.issued(relativeTime(a.at, lang));
  const where = [a.tender.authority, L.district(a.tender.district)].filter(Boolean).join(' · ');
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${closing ? t.alerts.closingSoon : t.alerts.corrigendum}. ${a.tender.title}. ${when}`}
      onPress={() => router.push(`/tender/${a.tender.id}`)}
      style={({ pressed }) => [{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: r.card, backgroundColor: pressed ? c.primaryLightest : c.white, ...shadow }]}>
      <IconCircle bg={closing ? c.tertiaryLightest : c.primaryLightest} size={44}>
        {closing ? <CalendarClock size={20} color={c.tertiaryDark} /> : <FileWarning size={20} color={c.primaryDark} />}
      </IconCircle>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Badge tone={closing ? 'attention' : 'primary'} label={closing ? t.alerts.closingSoon : t.alerts.corrigendum} />
          {a.tracked && <Badge tone="positive" label={t.tender.tracked} />}
          {a.tender.isDevFixture && <Badge tone="muted" label={t.common.sampleData} />}
        </View>
        <Text variant="body" weight="semibold" color={c.title} numberOfLines={3}>{a.tender.title}</Text>
        {!!where && <Text variant="caption" numberOfLines={1}>{where}</Text>}
        {/* The corrigendum note is source text (shown as-is); the API's default sentence is replaced by the translated one. */}
        {!closing && <Text variant="small" selectable>{!a.message || a.message === API_DEFAULT_CORRIGENDUM ? t.alerts.corrigendumDefault : a.message}</Text>}
        <Text variant="caption" weight="semibold" color={closing ? c.tertiaryDark : c.body}>{when} · {formatDate(a.at, lang)}</Text>
      </View>
      <ChevronRight size={20} color={c.body} style={{ alignSelf: 'center' }} />
    </Pressable>
  );
}
