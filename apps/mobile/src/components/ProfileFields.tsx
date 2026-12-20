/** Native versions of the business-profile sections, shared by onboarding and Profile edit screens. */
import { View } from 'react-native';
import type { BForm, ConfigResponse, Errors } from '@tenderdekho/shared';
import { useI18n, useLabels } from '@/i18n';
import { c } from '@/theme';
import { Chip } from './ui/Primitives';
import { CheckRow, FieldError, FieldLabel, PillRadios, SelectField, TextField } from './ui/Field';
import { Banner } from './ui/Primitives';
import { Text } from './ui/Text';
import { Button } from './ui/Button';
import { Info, MessageCircle } from 'lucide-react-native';

export interface SectionProps { f: BForm; set: (p: Partial<BForm>) => void; errors: Errors; cfg: ConfigResponse }

function useErr(errors: Errors) {
  const L = useLabels();
  return (k: string) => L.validation(errors[k]);
}

export function AboutYouFields({ f, set, errors, cfg, email }: SectionProps & { email: string }) {
  const { t } = useI18n();
  const L = useLabels(cfg);
  const e = useErr(errors);
  return (
    <View style={{ gap: 16 }}>
      <TextField label={t.fields.fullName} required value={f.fullName} onChangeText={(v) => set({ fullName: v })} error={e('fullName')} autoComplete="name" textContentType="name" />
      <TextField label={t.fields.email} hint={t.fields.emailHint} required readOnly value={email} />
      <TextField label={t.fields.phone} hint={t.fields.phoneHint} value={f.phone} onChangeText={(v) => set({ phone: v })} error={e('phone')}
        keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholder="98765 43210" />
      <SelectField label={t.fields.district} hint={t.fields.districtHint} required searchable value={f.district} placeholder={t.fields.chooseDistrict}
        options={cfg.districts.map((d) => ({ value: d.slug, label: L.district(d.slug) ?? d.name }))} onChange={(v) => set({ district: v })} error={e('district')} />
      <TextField label={t.fields.taluka} value={f.taluka} onChangeText={(v) => set({ taluka: v })} error={e('taluka')} />
      <PillRadios label={t.fields.experience} hint={t.fields.experienceHint} required value={f.experienceBand}
        options={cfg.experienceBands.map((b) => ({ value: b.value, label: t.experience[b.value] ?? b.label }))} onChange={(v) => set({ experienceBand: v })} error={e('experienceBand')} />
    </View>
  );
}

export function FirmFields({ f, set, errors, cfg }: SectionProps) {
  const { t } = useI18n();
  const e = useErr(errors);
  return (
    <View style={{ gap: 16 }}>
      <TextField label={t.fields.firmName} hint={t.fields.firmNameHint} required value={f.firmName} onChangeText={(v) => set({ firmName: v })} error={e('firmName')} textContentType="organizationName" />
      <SelectField label={t.fields.firmType} required value={f.firmType} placeholder={t.fields.chooseFirmType}
        options={cfg.business.firmTypes.map((o) => ({ value: o.value, label: t.firmTypes[o.value] ?? o.label }))} onChange={(v) => set({ firmType: v })} error={e('firmType')} />
      <TextField label={t.fields.designation} hint={t.fields.designationHint} value={f.designation} onChangeText={(v) => set({ designation: v })} error={e('designation')} textContentType="jobTitle" />
      <TextField label={t.fields.address} value={f.addressLine} onChangeText={(v) => set({ addressLine: v })} error={e('addressLine')} textContentType="fullStreetAddress" multiline />
      <TextField label={t.fields.pincode} hint={t.fields.pincodeHint} value={f.pincode} onChangeText={(v) => set({ pincode: v.replace(/\D/g, '') })} error={e('pincode')}
        keyboardType="number-pad" maxLength={6} textContentType="postalCode" />
    </View>
  );
}

export function RegistrationFields({ f, set, errors }: Omit<SectionProps, 'cfg'>) {
  const { t } = useI18n();
  const e = useErr(errors);
  return (
    <View style={{ gap: 16 }}>
      <TextField label={t.fields.gstin} hint={t.fields.gstinHint} value={f.gstin} onChangeText={(v) => set({ gstin: v.toUpperCase() })} error={e('gstin')}
        autoCapitalize="characters" autoCorrect={false} maxLength={15} />
      <TextField label={t.fields.udyam} hint={t.fields.udyamHint} value={f.udyamNumber} onChangeText={(v) => set({ udyamNumber: v.toUpperCase() })} error={e('udyamNumber')}
        autoCapitalize="characters" autoCorrect={false} maxLength={19} />
      <TextField label={t.fields.contractorReg} hint={t.fields.contractorRegHint} value={f.contractorRegistration} onChangeText={(v) => set({ contractorRegistration: v })} error={e('contractorRegistration')} />
      <PillRadios label={t.fields.dpiit} columns={3} value={f.dpiit} onChange={(v) => set({ dpiit: v })}
        options={[{ value: 'yes', label: t.common.yes }, { value: 'no', label: t.common.no }, { value: 'unsure', label: t.common.notSure }] as const} />
      <Banner icon={<Info size={18} color={c.primary} />}>{t.fields.formatOnly}</Banner>
    </View>
  );
}

export function CapacityFields({ f, set, errors, cfg }: SectionProps) {
  const { t } = useI18n();
  const e = useErr(errors);
  const steps = cfg.business.valueSteps.map((s) => ({ value: String(s.value), label: s.label }));
  return (
    <View style={{ gap: 16 }}>
      <SelectField label={t.fields.turnover} hint={t.fields.turnoverHint} value={f.turnoverBand} placeholder={t.fields.preferNot}
        options={cfg.business.turnoverBands.map((o) => ({ value: o.value, label: t.turnoverBands[o.value] ?? o.label }))} onChange={(v) => set({ turnoverBand: v })} error={e('turnoverBand')} />
      <SelectField label={t.fields.largestContract} value={f.largestContractBand} placeholder={t.fields.preferNot}
        options={cfg.business.contractBands.map((o) => ({ value: o.value, label: t.contractBands[o.value] ?? o.label }))} onChange={(v) => set({ largestContractBand: v })} error={e('largestContractBand')} />
      <View style={{ gap: 6 }}>
        <FieldLabel label={t.fields.valueRange} />
        <Text variant="caption">{t.fields.valueRangeHint}</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <SelectField label={t.fields.from} hideOptional value={f.valueMin} placeholder={t.fields.noMin} options={steps} onChange={(v) => set({ valueMin: v })} error={e('preferredValueMin')} />
          </View>
          <View style={{ flex: 1 }}>
            <SelectField label={t.fields.upTo} hideOptional value={f.valueMax} placeholder={t.fields.noMax} options={steps} onChange={(v) => set({ valueMax: v })} error={e('preferredValueMax')} />
          </View>
        </View>
      </View>
    </View>
  );
}

export function PreferenceFields({ f, set, errors, cfg }: SectionProps) {
  const { t } = useI18n();
  const L = useLabels(cfg);
  const toggle = (k: 'categories' | 'subTrades', slug: string) => set({ [k]: f[k].includes(slug) ? f[k].filter((s) => s !== slug) : [...f[k], slug] });
  const chosen = cfg.categories.filter((cat) => f.categories.includes(cat.slug) && cat.subTrades.length);
  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 8 }}>
        <FieldLabel label={t.fields.categories} required />
        <Text variant="caption">{t.fields.categoriesHint}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {cfg.categories.map((cat) => <Chip key={cat.slug} label={L.category(cat.slug) ?? cat.name} selected={f.categories.includes(cat.slug)} onPress={() => toggle('categories', cat.slug)} />)}
        </View>
        <FieldError message={L.validation(errors.categories)} />
      </View>
      {chosen.length > 0 && (
        <View style={{ gap: 10, backgroundColor: c.primaryLightest, borderRadius: 22, padding: 14 }}>
          <FieldLabel label={t.fields.subTrades} />
          <Text variant="caption">{t.fields.subTradesHint}</Text>
          {chosen.map((cat) => (
            <View key={cat.slug} style={{ gap: 8 }}>
              <Text variant="caption" weight="semibold">{L.category(cat.slug)}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {cat.subTrades.map((s) => <Chip key={s.slug} label={L.subTrade(s.slug)} selected={f.subTrades.includes(s.slug)} onPress={() => toggle('subTrades', s.slug)} />)}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function NotificationFields({ f, set, errors, cfg, onAddPhone, showAlerts }: SectionProps & { onAddPhone?: () => void; showAlerts?: boolean }) {
  const { t } = useI18n();
  const L = useLabels(cfg);
  const phone = f.phone.trim();
  // The app UI supports English and Marathi; the API also stores Hindi for future messages.
  const langs = cfg.business.languages.filter((l) => l.value === 'en' || l.value === 'mr');
  return (
    <View style={{ gap: 16 }}>
      <View style={{ borderWidth: 1.5, borderColor: errors.whatsappConsent ? c.error : c.primaryLighter, borderRadius: 22, padding: 12, gap: 8 }}>
        <CheckRow label={t.fields.whatsapp} checked={f.whatsappConsent} onChange={(v) => set({ whatsappConsent: v })} error={!!errors.whatsappConsent}
          sub={`${phone ? t.fields.whatsappTo(phone) : t.fields.whatsappNeedsPhone} ${t.fields.whatsappNote}`} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 36 }}>
          <MessageCircle size={14} color={c.secondaryDark} />
          <Text variant="caption" color={c.secondaryDark}>WhatsApp</Text>
        </View>
        {errors.whatsappConsent && (
          <View style={{ gap: 8 }}>
            <FieldError message={L.validation(errors.whatsappConsent)} />
            {onAddPhone && <Button label={t.fields.addPhone} variant="secondary" onPress={onAddPhone} />}
          </View>
        )}
      </View>
      {showAlerts && (
        <View style={{ gap: 4 }}>
          <FieldLabel label={t.fields.alerts} hideOptional />
          <Text variant="caption">{t.fields.alertsHint}</Text>
          <CheckRow label={t.fields.alertClosing} checked={f.alerts.closingSoon} onChange={(v) => set({ alerts: { ...f.alerts, closingSoon: v } })} />
          <CheckRow label={t.fields.alertCorrigendum} checked={f.alerts.corrigendum} onChange={(v) => set({ alerts: { ...f.alerts, corrigendum: v } })} />
        </View>
      )}
      <PillRadios label={t.fields.language} hint={t.fields.languageHint} required columns={2} value={f.preferredLanguage}
        options={langs.map((l) => ({ value: l.value, label: l.value === 'mr' ? 'मराठी' : 'English' }))} onChange={(v) => set({ preferredLanguage: v as BForm['preferredLanguage'] })} />
    </View>
  );
}
