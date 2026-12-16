/**
 * Design tokens transcribed from docs/DESIGN.md §3–4.
 * Values marked TBD in DESIGN.md are intentionally absent.
 */
export const colors = {
  primary: { dark: '#0B41A8', default: '#1B60E0', highlight: '#4685FB', light: '#C6D9FA', lighter: '#E3ECFD', lightest: '#F1F6FE' },
  secondary: { dark: '#335F1B', default: '#66BF36', highlight: '#7CCC50', light: '#DBF1CF', lighter: '#EDF8E7', lightest: '#F6FDF3' },
  tertiary: { dark: '#963216', default: '#E45412', highlight: '#F68D41', light: '#F9B678', lighter: '#FCD5AC', lightest: '#FFF6ED' },
  error: { dark: '#991B1B', default: '#B91C1C', highlight: '#EF4444', light: '#F87171', lighter: '#FECACA', lightest: '#FEF2F2' },
  neutral: { titleActive: '#0B1528', body: '#2B3E64', labelPlaceholder: '#8A9ABF', disabled: '#D4DCED' },
} as const;

export const spacing = {
  minTouchTarget: 40,
  deviceBalance: 20,
  withinGroup: 10,
  betweenGroups: 40,
} as const;

export const iconSizes = { compact: 16, default: 20, prominent: 24 } as const;
