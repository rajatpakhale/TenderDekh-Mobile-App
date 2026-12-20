import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bookmark, BookmarkCheck, CalendarClock, ChevronRight, FileWarning, MapPin } from 'lucide-react-native';
import type { ConfigResponse, PreferenceMatch, TenderStatus, TenderSummary } from '@tenderdekho/shared';
import { formatDate, formatMoney, relativeTime, useI18n, useLabels } from '@/i18n';
import { useConfig, useToggleTrack } from '@/queries';
import { useTourTarget } from '@/tour/Tour';
import { c, r, touch } from '@/theme';
import { useSignInPrompt } from './SignInPrompt';
import { Button, IconButton } from './ui/Button';
import { Badge, Card } from './ui/Primitives';
import { ConfirmSheet, Sheet, useToast } from './ui/Sheet';
import { Text } from './ui/Text';

export function TenderStatusBadge({ status }: { status: TenderStatus }) {
  const { t } = useI18n();
  const tone = status === 'open' ? 'positive' : status === 'closing_soon' ? 'attention' : status === 'cancelled' ? 'danger' : 'muted';
  return <Badge tone={tone} label={t.tender.status[status] ?? status} />;
}

/** Preference match: blue (never green), always labelled, with an explanation that it is not eligibility. */
export function PreferenceMatchIndicator({ match, tourId }: { match: PreferenceMatch; tourId?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const target = useTourTarget(tourId ?? '__none');
  return (
    <View {...(tourId ? target : {})}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.match.label(match.score)} accessibilityHint={t.match.notEligibility}
        onPress={() => setOpen(true)} hitSlop={6} style={({ pressed }) => [styles.match, pressed && { backgroundColor: c.primaryLighter }]}>
        <View style={styles.meter}><View style={[styles.meterFill, { width: `${match.score}%` }]} /></View>
        <Text variant="caption" weight="semibold" color={c.primaryDark}>{t.match.short(match.score)}</Text>
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.match.title} description={t.match.body}>
        <Text variant="display" color={c.primaryDark}>{match.score}%</Text>
        {match.criteria.map((cr) => (
          <View key={cr.key} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={[styles.critDot, { backgroundColor: cr.matched ? c.primary : c.disabled }]} />
            <Text variant="body" style={{ flex: 1 }}>{t.match.criteria[cr.key]?.[cr.matched ? 'yes' : 'no'] ?? cr.label}</Text>
          </View>
        ))}
        <View style={styles.notElig}><Text variant="small" weight="semibold" color={c.tertiaryDark}>{t.match.notEligibility}</Text></View>
      </Sheet>
    </View>
  );
}

/** Bookmark toggle. Guests get the sign-in sheet. Untracking a pipeline tender asks first (it also leaves the pipeline). */
export function TrackButton({ tender, variant = 'icon', tourId }: { tender: Pick<TenderSummary, 'id' | 'title' | 'tracked' | 'inPipeline'>; variant?: 'icon' | 'button'; tourId?: string }) {
  const { t } = useI18n();
  const { requireAuth } = useSignInPrompt();
  const toggle = useToggleTrack();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const target = useTourTarget(tourId ?? '__none');
  const run = () => toggle.mutate(tender.id, {
    onSuccess: (res) => { setConfirm(false); toast(res.tracked ? t.tender.trackedToast : t.tender.untrackedToast); },
    onError: (e) => { setConfirm(false); toast(e.message, 'error'); },
  });
  const onPress = () => requireAuth(t.signIn.track, () => (tender.tracked && tender.inPipeline ? setConfirm(true) : run()));
  const label = tender.tracked ? t.tender.untrackA11y(tender.title) : t.tender.trackA11y(tender.title);
  const Icon = tender.tracked ? BookmarkCheck : Bookmark;
  return (
    <View {...(tourId ? target : {})}>
      {variant === 'icon' ? (
        <IconButton label={label} filled onPress={onPress} aria-selected={tender.tracked} aria-busy={toggle.isPending}
          style={tender.tracked ? { backgroundColor: c.secondaryLighter } : undefined}>
          <Icon size={20} color={tender.tracked ? c.secondaryDark : c.title} />
        </IconButton>
      ) : (
        <Button label={tender.tracked ? t.tender.tracked : t.tender.track} variant="secondary" loading={toggle.isPending} onPress={onPress}
          accessibilityLabel={label} icon={<Icon size={18} color={tender.tracked ? c.secondaryDark : c.title} />} />
      )}
      <ConfirmSheet open={confirm} onClose={() => setConfirm(false)} title={t.tender.untrackConfirmTitle} body={t.tender.untrackConfirmBody}
        confirmLabel={t.tender.untrackConfirm} destructive loading={toggle.isPending} onConfirm={run} />
    </View>
  );
}

function Meta({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <View style={{ flexBasis: wide ? '100%' : '30%', flexGrow: 1, minWidth: 90 }}>
      <Text variant="caption">{label}</Text>
      <Text variant="small" weight="semibold" color={c.title}>{value}</Text>
    </View>
  );
}

/** Native tender card. Missing optional fields are omitted or shown as "Not stated", never invented. */
export function TenderCard({ tender, first, onOpen }: { tender: TenderSummary; first?: boolean; onOpen?: () => void }) {
  const { t, lang } = useI18n();
  const { data: cfg } = useConfig();
  const L = useLabels(cfg as ConfigResponse | undefined);
  const router = useRouter();
  const target = useTourTarget(first ? 'home-first-card' : '__none');
  const closed = tender.status === 'closed' || tender.status === 'cancelled';
  const open = onOpen ?? (() => router.push(`/tender/${tender.id}`));
  const where = [tender.department ?? tender.authority, L.district(tender.district)].filter(Boolean).join(' · ');
  return (
    <View {...(first ? target : {})}>
      <Card style={[{ gap: 12 }, closed && { opacity: 0.92 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <TenderStatusBadge status={tender.status} />
            {tender.corrigendumCount > 0 && <Badge tone="attention" label={t.alerts.corrigendum} icon={<FileWarning size={12} color={c.tertiaryDark} />} />}
            {tender.isDevFixture && <Badge tone="muted" label={t.common.sampleData} />}
          </View>
          <TrackButton tender={tender} tourId={first ? 'home-first-bookmark' : undefined} />
        </View>

        <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={`${tender.title}. ${t.tender.viewDetails}`}>
          <Text variant="h3" numberOfLines={3}>{tender.title}</Text>
          <Text variant="caption" style={{ marginTop: 4 }} selectable>{t.tender.id}: {tender.nitNumber ?? tender.sourceId}</Text>
          {!!where && (
            <View style={{ flexDirection: 'row', gap: 4, marginTop: 4, alignItems: 'center' }}>
              <MapPin size={14} color={c.body} />
              <Text variant="small" numberOfLines={2} style={{ flex: 1 }}>{where}</Text>
            </View>
          )}
        </Pressable>

        <View style={styles.metaBox}>
          <Meta label={t.tender.value} value={formatMoney(tender.estimatedValue, lang) ?? t.tender.valueNotStated} />
          <Meta label={t.tender.emd} value={formatMoney(tender.emd, lang) ?? t.tender.valueNotStated} />
          <Meta label={t.tender.portal} value={L.portal(tender.sourcePortal)} />
          {tender.closingAt && (
            <View style={{ flexBasis: '100%', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <CalendarClock size={16} color={tender.status === 'closing_soon' ? c.tertiaryDark : c.body} />
              <Text variant="small" color={tender.status === 'closing_soon' ? c.tertiaryDark : c.title} weight="semibold" style={{ flex: 1 }}>
                {t.tender.closes}: {formatDate(tender.closingAt, lang)} · {relativeTime(tender.closingAt, lang)}
              </Text>
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {tender.match ? <PreferenceMatchIndicator match={tender.match} tourId={first ? 'home-first-match' : undefined} /> : <View />}
          <View style={{ flex: 1 }} />
          <Button label={t.tender.viewDetails} onPress={open} trailingIcon={<ChevronRight size={18} color={c.white} />} />
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  metaBox: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, backgroundColor: c.primaryLightest, borderRadius: 18, padding: 12 },
  match: { minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, borderRadius: r.pill, backgroundColor: c.primaryLightest },
  meter: { width: 44, height: 6, borderRadius: 3, backgroundColor: c.primaryLighter, overflow: 'hidden' },
  meterFill: { height: 6, backgroundColor: c.primary },
  critDot: { width: 12, height: 12, borderRadius: 6 },
  notElig: { backgroundColor: c.tertiaryLightest, borderRadius: 16, padding: 12, marginBottom: 6 },
});
