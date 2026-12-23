import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, CircleAlert, X } from 'lucide-react-native';
import { useI18n } from '@/i18n';
import { c, r } from '@/theme';
import { Button, IconButton } from './Button';
import { Text } from './Text';

/** Native bottom sheet: slides up, dims the screen, closes on backdrop tap or Android back. */
export function Sheet({ open, onClose, title, description, children, scroll = true }: {
  open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; scroll?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [reduced, setReduced] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduced); }, []);
  const Body = scroll ? ScrollView : View;
  return (
    <Modal visible={open} transparent animationType={reduced ? 'fade' : 'slide'} onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable accessibilityLabel={t.common.close} accessibilityRole="button" style={styles.backdrop} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.grabber} />
          <View style={styles.head}>
            <View style={{ flex: 1 }}>
              <Text variant="h2" accessibilityRole="header">{title}</Text>
              {description && <Text variant="small" style={{ marginTop: 4 }}>{description}</Text>}
            </View>
            <IconButton label={t.common.close} onPress={onClose}><X size={22} color={c.title} /></IconButton>
          </View>
          <Body {...(scroll ? { keyboardShouldPersistTaps: 'handled' as const, contentContainerStyle: { paddingHorizontal: 20, paddingBottom: 8, gap: 12 } } : { style: { paddingHorizontal: 20, gap: 12 } })}>
            {children}
          </Body>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Confirmation dialog for destructive or account-level actions. */
export function ConfirmSheet({ open, title, body, confirmLabel, onConfirm, onClose, destructive, loading }: {
  open: boolean; title: string; body: string; confirmLabel: string; onConfirm: () => void; onClose: () => void; destructive?: boolean; loading?: boolean;
}) {
  const { t } = useI18n();
  return (
    <Sheet open={open} onClose={onClose} title={title} description={body} scroll={false}>
      <Button label={confirmLabel} variant={destructive ? 'danger' : 'primary'} full size="lg" loading={loading} onPress={onConfirm} />
      <Button label={t.common.cancel} variant="secondary" full size="lg" onPress={onClose} />
    </Sheet>
  );
}

// ------------------------------------------------------------------ toast
type Toast = { id: number; message: string; tone: 'success' | 'error' };
const ToastCtx = createContext<(message: string, tone?: Toast['tone']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

/** Shown only after the API confirms the action (no optimistic success messages). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const insets = useSafeAreaInsets();
  const show = useCallback((message: string, tone: Toast['tone'] = 'success') => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), message, tone });
    AccessibilityInfo.announceForAccessibility(message);
    timer.current = setTimeout(() => setToast(null), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <Animated.View pointerEvents="box-none" style={[styles.toastWrap, { bottom: insets.bottom + 96 }]}>
          <Pressable onPress={() => setToast(null)} accessibilityRole="alert" style={styles.toast}>
            {toast.tone === 'success' ? <CircleCheck size={20} color={c.secondary} /> : <CircleAlert size={20} color="#F87171" />}
            <Text variant="small" color={c.white} style={{ flex: 1 }}>{toast.message}</Text>
          </Pressable>
        </Animated.View>
      )}
    </ToastCtx.Provider>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: c.scrim },
  sheet: { marginTop: 'auto', maxHeight: '88%', backgroundColor: c.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 8 },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: c.disabled, marginBottom: 6 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingLeft: 20, paddingRight: 10, paddingBottom: 12 },
  toastWrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.title, borderRadius: r.pill, paddingHorizontal: 18, paddingVertical: 12, maxWidth: 520, width: '100%' },
});
