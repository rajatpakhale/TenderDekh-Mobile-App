import { useState, type ReactNode } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle, ArrowLeft, BriefcaseBusiness, CalendarClock, ExternalLink, FileSearch, FileText, FileWarning, Info, XCircle,
} from 'lucide-react-native';
import type { TenderDetail } from '@tenderdekho/shared';
import { useSignInPrompt } from '@/components/SignInPrompt';
import { PreferenceMatchIndicator, TenderStatusBadge, TrackButton } from '@/components/Tender';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Banner, Card, EmptyState, ErrorState, Segmented, Skeleton } from '@/components/ui/Primitives';
import { useToast } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { ApiError } from '@/api';
import { formatDate, formatDateTime, formatMoney, relativeTime, useI18n, useLabels } from '@/i18n';
import { useAddToPipeline, useConfig, useTender } from '@/queries';
import { c } from '@/theme';

export default function TenderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const q = useTender(id ?? '');
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  let body: ReactNode;
  if (q.isPending) {
    body = (
      <View style={{ padding: 20, gap: 14 }}>
        <Skeleton h={22} w="40%" /><Skeleton h={28} /><Skeleton h={28} w="80%" /><Skeleton h={160} radius={24} /><Skeleton h={220} radius={24} />
      </View>
    );
  } else if (q.isError) {
    body = q.error instanceof ApiError && q.error.status === 404
      ? <View style={{ padding: 20 }}><EmptyState icon={<FileSearch size={26} color={c.primaryDark} />} title={t.tender.notFound} body={t.tender.notFoundBody}
          action={<Button label={t.saved.discover} onPress={() => router.replace('/(tabs)')} />} /></View>
      : <View style={{ padding: 20 }}><ErrorState error={q.error} onRetry={() => q.refetch()} /></View>;
  } else body = <Detail tender={q.data} />;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8 }}>
        <IconButton label={t.common.back} filled onPress={back}><ArrowLeft size={20} color={c.title} /></IconButton>
        <View style={{ flex: 1 }} />
        {q.data && <TrackButton tender={q.data} />}
      </View>
      {body}
    </SafeAreaView>
  );
}

function Row({ label, value, selectable }: { label: string; value: string | null | undefined; selectable?: boolean }) {
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.primaryLightest }}>
      <Text variant="small" style={{ width: 120 }}>{label}</Text>
      <Text variant="small" weight="semibold" color={value ? c.title : c.label} style={{ flex: 1 }} selectable={selectable}>{value || t.common.notProvided}</Text>
    </View>
  );
}

function Detail({ tender: d }: { tender: TenderDetail }) {
  const { t, lang } = useI18n();
  const { data: cfg } = useConfig();
  const L = useLabels(cfg);
  const toast = useToast();
  const { requireAuth } = useSignInPrompt();
  const add = useAddToPipeline();
  const [tab, setTab] = useState<'overview' | 'documents' | 'boq'>('overview');
  const closed = d.status === 'closed' || d.status === 'cancelled';

  const openPortal = async () => {
    if (!d.sourceUrl) return;
    try { await Linking.openURL(d.sourceUrl); } catch (e) { toast((e as Error).message, 'error'); }
  };
  const addToPipeline = () => requireAuth(t.signIn.pipeline, () => add.mutate(d.id, {
    onSuccess: () => toast(t.tender.pipelineToast),
    onError: (e) => toast(e.message, 'error'),
  }));
  const location = [d.location, L.district(d.district)].filter(Boolean).join(', ');

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 14, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <TenderStatusBadge status={d.status} />
        {d.corrigendumCount > 0 && <Badge tone="attention" label={t.alerts.corrigendum} icon={<FileWarning size={12} color={c.tertiaryDark} />} />}
        {d.isDevFixture && <Badge tone="muted" label={t.common.sampleData} />}
        {!d.isDevFixture && <Badge tone="primary" label={L.portal(d.sourcePortal)} />}
      </View>
      <Text variant="h1" selectable accessibilityRole="header">{d.title}</Text>
      <Text variant="small" selectable>{t.tender.id}: <Text variant="small" weight="semibold" color={c.title}>{d.nitNumber ?? d.sourceId}</Text></Text>

      {d.status === 'closed' && <Banner tone="danger" icon={<XCircle size={18} color={c.errorDark} />}>{t.tender.closedBanner(formatDate(d.closingAt, lang) ?? '')}</Banner>}
      {d.status === 'cancelled' && <Banner tone="danger" icon={<XCircle size={18} color={c.errorDark} />}>{t.tender.cancelledBanner}</Banner>}
      {d.status === 'closing_soon' && d.closingAt && <Banner tone="attention" icon={<CalendarClock size={18} color={c.tertiaryDark} />}>{t.tender.closingBanner(relativeTime(d.closingAt, lang))}</Banner>}
      {d.corrigendumCount > 0 && (
        <Banner tone="attention" icon={<AlertTriangle size={18} color={c.tertiaryDark} />}>
          <Text variant="small">{t.tender.corrigendumBanner}</Text>
          {!!d.latestCorrigendumNote && <Text variant="small" weight="semibold" color={c.title} style={{ marginTop: 4 }}>{d.latestCorrigendumNote}</Text>}
        </Banner>
      )}
      {d.isDevFixture && <Banner icon={<Info size={18} color={c.primary} />}>{t.common.sampleBanner}</Banner>}

      <Card style={{ gap: 0 }}>
        {d.closingAt && (
          <View style={{ backgroundColor: d.status === 'closing_soon' ? c.tertiaryLightest : c.canvas, borderRadius: 18, padding: 14, marginBottom: 6 }}>
            <Text variant="caption">{t.tender.closes}</Text>
            <Text variant="h3" color={d.status === 'closing_soon' ? c.tertiaryDark : c.title}>{formatDateTime(d.closingAt, lang)}</Text>
            {!closed && <Text variant="caption">{relativeTime(d.closingAt, lang)}</Text>}
          </View>
        )}
        <Row label={t.tender.department} value={d.department ?? d.authority} />
        {d.department && d.authority && d.authority !== d.department && <Row label={t.tender.authority} value={d.authority} />}
        <Row label={t.tender.location} value={location} />
        <Row label={t.tender.value} value={formatMoney(d.estimatedValue, lang) ?? t.tender.valueNotStated} />
        <Row label={t.tender.emd} value={formatMoney(d.emd, lang) ?? t.tender.valueNotStated} />
        <Row label={t.tender.fee} value={formatMoney(d.tenderFee, lang) ?? t.tender.valueNotStated} />
        {d.match && <View style={{ paddingTop: 12 }}><PreferenceMatchIndicator match={d.match} /></View>}
      </Card>

      <View style={{ gap: 10 }}>
        {d.inPipeline
          ? <Button label={t.tender.inPipeline} variant="secondary" full disabled icon={<BriefcaseBusiness size={18} color={c.secondaryDark} />} />
          : <Button label={t.tender.addPipeline} variant="dark" full size="lg" disabled={closed} loading={add.isPending} onPress={addToPipeline}
              icon={<BriefcaseBusiness size={18} color={closed ? c.label : c.white} />} />}
        {closed && !d.inPipeline && <Text variant="caption" style={{ textAlign: 'center' }}>{t.tender.closedNoPipeline}</Text>}
        <Button label={t.tender.openPortal} variant="secondary" full size="lg" disabled={!d.sourceUrl} onPress={openPortal}
          accessibilityRole="link" icon={<ExternalLink size={18} color={d.sourceUrl ? c.title : c.label} />} />
        <Text variant="caption" style={{ textAlign: 'center' }}>{d.sourceUrl ? t.tender.officialNote : t.tender.noPortalLink}</Text>
      </View>

      <Segmented value={tab} onChange={setTab} options={[
        { value: 'overview', label: t.tender.tabs.overview }, { value: 'documents', label: t.tender.tabs.documents }, { value: 'boq', label: t.tender.tabs.boq },
      ]} />

      {tab === 'overview' && (
        <View style={{ gap: 14 }}>
          {!!d.description && <Card><Text variant="body" selectable>{d.description}</Text></Card>}
          <Card style={{ gap: 4 }}>
            <Text variant="h3" accessibilityRole="header">{t.tender.milestones}</Text>
            {d.milestones.length === 0
              ? <Text variant="small">{t.common.notProvided}</Text>
              : d.milestones.map((m) => <Row key={`${m.label}-${m.at}`} label={L.milestone(m.label)} value={formatDateTime(m.at, lang)} />)}
          </Card>
          <Card style={{ gap: 8 }}>
            <Text variant="h3" accessibilityRole="header">{t.tender.eligibility}</Text>
            <Text variant="small" selectable color={d.eligibilitySummary ? c.title : c.body}>{d.eligibilitySummary ?? t.tender.eligibilityNone}</Text>
            <Row label={t.tender.msme} value={d.msmeExemption == null ? null : d.msmeExemption ? t.tender.msmeYes : t.tender.msmeNo} />
          </Card>
        </View>
      )}
      {tab === 'documents' && (
        <Card style={{ gap: 4 }}>
          {d.documents.length === 0 ? <Text variant="small">{t.tender.docsNone}</Text> : d.documents.map((doc) => (
            <View key={doc.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.primaryLightest }}>
              <FileText size={20} color={c.primary} />
              <Text variant="small" weight="semibold" color={c.title} style={{ flex: 1 }} selectable>{doc.name}</Text>
              {doc.isMandatory && <Badge tone="attention" label={t.tender.mandatory} />}
            </View>
          ))}
        </Card>
      )}
      {tab === 'boq' && (
        <Card style={{ gap: 4 }}>
          {d.items.length === 0 ? <Text variant="small">{t.tender.boqNone}</Text> : d.items.map((it) => (
            <View key={it.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.primaryLightest, gap: 2 }}>
              <Text variant="small" color={c.title} selectable>{it.lineNo}. {it.description}</Text>
              {it.quantity != null && <Text variant="caption">{t.tender.qty}: {it.quantity.toLocaleString('en-IN')} {it.unit ?? ''}</Text>}
            </View>
          ))}
        </Card>
      )}
    </ScrollView>
  );
}
