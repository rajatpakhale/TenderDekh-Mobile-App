import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useI18n } from '@/i18n';
import { c } from '@/theme';
import { Button } from './ui/Button';
import { Text } from './ui/Text';

/**
 * "Continue with Google" is shown but disabled: native Google sign-in needs an API change
 * (a mobile session) and Google client IDs, neither of which exists yet. See IMPLEMENTATION_NOTES.md §11.
 */
export function GoogleUnavailable() {
  const { t } = useI18n();
  return (
    <View style={{ gap: 6 }}>
      <Button label={t.welcome.google} variant="secondary" full size="lg" disabled icon={<GoogleG />} accessibilityHint={t.welcome.googleUnavailable} />
      <Text variant="caption" style={{ textAlign: 'center' }}>{t.welcome.googleUnavailable}</Text>
    </View>
  );
}

function GoogleG() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48" accessibilityElementsHidden>
      <Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 38.2 44 33 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </Svg>
  );
}

export const brandBlue = c.primary;
