import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const GUEST_KEY = 'td_guest_v1';
let cached: boolean | null = null;
const listeners = new Set<(v: boolean) => void>();

/** Whether this device chose "Explore as Guest", so returning guests go straight to Home. */
export function useGuestChoice() {
  const [value, setValue] = useState<boolean | null>(cached);
  useEffect(() => {
    listeners.add(setValue);
    if (cached === null) AsyncStorage.getItem(GUEST_KEY).then((v) => { cached = v === '1'; listeners.forEach((l) => l(cached!)); }).catch(() => { cached = false; setValue(false); });
    return () => { listeners.delete(setValue); };
  }, []);
  return value;
}

export function setGuestChoice(v: boolean) {
  cached = v;
  listeners.forEach((l) => l(v));
  (v ? AsyncStorage.setItem(GUEST_KEY, '1') : AsyncStorage.removeItem(GUEST_KEY)).catch(() => {});
}
