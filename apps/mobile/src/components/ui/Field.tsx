import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Check, ChevronDown, CircleAlert, Search } from 'lucide-react-native';
import { useI18n } from '@/i18n';
import { c, r, touch } from '@/theme';
import { Sheet } from './Sheet';
import { Text, useFontStyle } from './Text';

export function FieldLabel({ label, required, hideOptional, nativeID }: { label: string; required?: boolean; hideOptional?: boolean; nativeID?: string }) {
  const { t } = useI18n();
  return (
    <Text variant="label" nativeID={nativeID}>
      {label}
      {required ? <Text variant="label" color={c.error}> *</Text> : hideOptional ? null : <Text variant="small" color={c.body}> ({t.common.optional})</Text>}
    </Text>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
      <CircleAlert size={16} color={c.error} style={{ marginTop: 2 }} />
      <Text variant="small" color={c.error} style={{ flex: 1 }}>{message}</Text>
    </View>
  );
}

interface FieldProps { label: string; hint?: string; error?: string; required?: boolean; hideOptional?: boolean; children: ReactNode }
export function Field({ label, hint, error, required, hideOptional, children }: FieldProps) {
  return (
    <View style={{ gap: 6 }}>
      <FieldLabel label={label} required={required} hideOptional={hideOptional} />
      {hint && <Text variant="caption">{hint}</Text>}
      {children}
      <FieldError message={error} />
    </View>
  );
}

export function TextField({ label, hint, error, required, invalid, readOnly, ...rest }: Omit<FieldProps, 'children'> & TextInputProps & { invalid?: boolean; readOnly?: boolean }) {
  const font = useFontStyle();
  const [focus, setFocus] = useState(false);
  const bad = invalid ?? !!error;
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={[hint, error].filter(Boolean).join('. ') || undefined}
        editable={!readOnly}
        placeholderTextColor={c.label}
        onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
        style={[styles.input, font, readOnly && styles.readOnly, { borderColor: bad ? c.error : focus ? c.primary : c.primaryLighter }]}
        {...rest}
      />
    </Field>
  );
}

/** Native picker: a button showing the value; opens a bottom sheet list (with search for long lists). */
export function SelectField<T extends string>({ label, hint, error, required, value, options, placeholder, onChange, searchable, hideOptional }: Omit<FieldProps, 'children'> & {
  value: T | ''; options: { value: T; label: string }[]; placeholder: string; onChange: (v: T | '') => void; searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <Field label={label} hint={hint} error={error} required={required} hideOptional={hideOptional}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? placeholder}`}
        accessibilityHint={error}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.input, styles.select, { borderColor: error ? c.error : c.primaryLighter, backgroundColor: pressed ? c.primaryLightest : c.white }]}
      >
        <Text variant="body" color={current ? c.title : c.label} numberOfLines={1} style={{ flex: 1 }}>{current?.label ?? placeholder}</Text>
        <ChevronDown size={20} color={c.body} />
      </Pressable>
      <OptionSheet open={open} onClose={() => setOpen(false)} title={label} value={value} searchable={searchable}
        options={required ? options : [{ value: '' as T, label: placeholder }, ...options]}
        onChange={(v) => { onChange(v); setOpen(false); }} />
    </Field>
  );
}

export function OptionSheet<T extends string>({ open, onClose, title, value, options, onChange, searchable }: {
  open: boolean; onClose: () => void; title: string; value: string; options: { value: T; label: string }[]; onChange: (v: T) => void; searchable?: boolean;
}) {
  const { t } = useI18n();
  const font = useFontStyle();
  const [q, setQ] = useState('');
  const shown = useMemo(() => (q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options), [q, options]);
  return (
    <Sheet open={open} onClose={() => { setQ(''); onClose(); }} title={title} scroll={false}>
      {searchable && (
        <View style={[styles.input, styles.select, { borderColor: c.primaryLighter }]}>
          <Search size={18} color={c.body} />
          <TextInput value={q} onChangeText={setQ} placeholder={t.fields.searchDistricts} placeholderTextColor={c.label} accessibilityLabel={t.fields.searchDistricts}
            style={[{ flex: 1, minHeight: touch, color: c.title, fontSize: 15 }, font]} />
        </View>
      )}
      <FlatList
        data={shown}
        keyExtractor={(o) => o.value || '__none'}
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: 420 }}
        renderItem={({ item }) => {
          const on = item.value === value;
          return (
            <Pressable accessibilityRole="radio" aria-checked={on} onPress={() => { setQ(''); onChange(item.value); }}
              style={({ pressed }) => [styles.option, (pressed || on) && { backgroundColor: on ? c.primaryLighter : c.primaryLightest }]}>
              <Text variant="body" color={c.title} weight={on ? 'semibold' : 'regular'} style={{ flex: 1 }}>{item.label}</Text>
              {on && <Check size={20} color={c.primaryDark} />}
            </Pressable>
          );
        }}
      />
    </Sheet>
  );
}

/** Single choice as pills (radio semantics). */
export function PillRadios<T extends string>({ label, hint, value, options, onChange, error, required, columns = 2 }: {
  label: string; hint?: string; value: string; options: readonly { value: T; label: string }[]; onChange: (v: T) => void; error?: string; required?: boolean; columns?: number;
}) {
  return (
    <View style={{ gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <FieldLabel label={label} required={required} />
      {hint && <Text variant="caption">{hint}</Text>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => {
          const on = value === o.value;
          return (
            <Pressable key={o.value} accessibilityRole="radio" aria-checked={on} accessibilityLabel={o.label} onPress={() => onChange(o.value)}
              style={({ pressed }) => [styles.pill, { flexBasis: `${100 / columns - 3}%` },
                on ? { backgroundColor: c.title, borderColor: c.title } : { backgroundColor: pressed ? c.primaryLightest : c.white, borderColor: error ? c.error : c.primaryLighter }]}>
              <Text variant="small" weight="semibold" color={on ? c.white : c.title} style={{ textAlign: 'center' }}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <FieldError message={error} />
    </View>
  );
}

/** Checkbox row (consent, alert toggles). */
export function CheckRow({ label, sub, checked, onChange, disabled, error }: { label: string; sub?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; error?: boolean }) {
  return (
    <Pressable accessibilityRole="checkbox" aria-checked={checked} aria-disabled={disabled} accessibilityLabel={label} accessibilityHint={sub}
      disabled={disabled} onPress={() => onChange(!checked)} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: touch, paddingVertical: 6, opacity: disabled ? 0.5 : 1 }}>
      <View style={[styles.box, checked && { backgroundColor: c.primary, borderColor: c.primary }, error && !checked && { borderColor: c.error }]}>
        {checked && <Check size={16} color={c.white} strokeWidth={3} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label">{label}</Text>
        {sub && <Text variant="caption">{sub}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 50, borderWidth: 1.5, borderRadius: r.control, paddingHorizontal: 14, fontSize: 16, color: c.title, backgroundColor: c.white },
  readOnly: { backgroundColor: c.primaryLightest, color: c.body },
  select: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  option: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderRadius: 14 },
  pill: { minHeight: touch, borderWidth: 1.5, borderRadius: r.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, flexGrow: 1 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: c.primaryLight, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
});
