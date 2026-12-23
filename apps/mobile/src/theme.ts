/** Mobile design tokens, built on the shared DESIGN.md colours (packages/shared/src/tokens.ts). */
import { colors } from '@tenderdekho/shared/tokens';

export const c = {
  primary: colors.primary.default,
  primaryDark: colors.primary.dark,
  primaryLight: colors.primary.light,
  primaryLighter: colors.primary.lighter,
  primaryLightest: colors.primary.lightest,
  secondary: colors.secondary.default,
  secondaryDark: colors.secondary.dark,
  secondaryLighter: colors.secondary.lighter,
  secondaryLightest: colors.secondary.lightest,
  tertiary: colors.tertiary.default,
  tertiaryDark: colors.tertiary.dark,
  tertiaryLightest: colors.tertiary.lightest,
  error: colors.error.default,
  errorDark: colors.error.dark,
  errorLightest: colors.error.lightest,
  title: colors.neutral.titleActive,
  body: colors.neutral.body,
  label: colors.neutral.labelPlaceholder,
  disabled: colors.neutral.disabled,
  white: '#FFFFFF',
  canvas: colors.primary.lightest,
  // Stand-in for the TBD "Border & Line" neutral (see IMPLEMENTATION_NOTES.md §4).
  line: colors.primary.lighter,
  scrim: 'rgba(11, 21, 40, 0.62)',
} as const;

/** Layout-language radii (DESIGN.md §13a). */
export const r = { card: 24, tile: 20, control: 16, pill: 999 } as const;
export const space = { page: 20, group: 10, section: 28 } as const;
/** Minimum touch target (DESIGN.md §4 says 40; 44 matches platform guidance). */
export const touch = 44;

export const shadow = {
  shadowColor: '#0B1528',
  shadowOpacity: 0.07,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
} as const;

/** Tints used for tiles and icon circles; status text always uses the Dark shades for contrast. */
export const tints = [
  { bg: c.primaryLightest, fg: c.primaryDark },
  { bg: c.secondaryLightest, fg: c.secondaryDark },
  { bg: c.tertiaryLightest, fg: c.tertiaryDark },
] as const;

/** Height the floating tab bar takes above the safe area; tab screens pad their scroll content by this. */
export const TAB_BAR_SPACE = 92;
