import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View } from 'react-native';
import { vars } from 'nativewind';
import { requireSupabase } from '../accounts/supabase';
import {
  accessibilityStorageKey,
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  getTextSizeMeta,
  isTextSizeOption,
  type AccessibilityPreferences,
} from './accessibility';

type AccessibilityContextValue = {
  preferences: AccessibilityPreferences;
  textScale: number;
  highContrast: boolean;
  reduceMotion: boolean;
  quietMode: boolean;
  loading: boolean;
  loadError: string | null;
  savePreferences: (next: AccessibilityPreferences) => Promise<void>;
  refreshPreferences: () => Promise<void>;
};

const AccessibilityContext = createContext<AccessibilityContextValue>({
  preferences: DEFAULT_ACCESSIBILITY_PREFERENCES,
  textScale: 1.0,
  highContrast: false,
  reduceMotion: false,
  quietMode: false,
  loading: false,
  loadError: null,
  savePreferences: async () => {
    throw new Error('AccessibilityProvider is required.');
  },
  refreshPreferences: async () => {},
});

function normalizePreferences(
  input: Partial<AccessibilityPreferences> | null | undefined
): AccessibilityPreferences {
  return {
    textSize: isTextSizeOption(input?.textSize) ? input.textSize : 'standard',
    highContrast: Boolean(input?.highContrast),
    reduceMotion: Boolean(input?.reduceMotion),
    quietMode: Boolean(input?.quietMode),
  };
}

export function AccessibilityProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(
    DEFAULT_ACCESSIBILITY_PREFERENCES
  );
  const [loadedOwner, setLoadedOwner] = useState<string | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const ownerRef = useRef(userId);
  ownerRef.current = userId;
  const revisionRef = useRef(0);
  const preferencesRef = useRef<AccessibilityPreferences>(preferences);
  preferencesRef.current = preferences;

  const syncPrefs = useCallback(async (uid: string | null, version: number) => {
    if (!uid) {
      setPreferences(DEFAULT_ACCESSIBILITY_PREFERENCES);
      setLoadError(null);
      setLoadedOwner(null);
      return;
    }

    let nextPrefs = DEFAULT_ACCESSIBILITY_PREFERENCES;

    try {
      const cachedRaw = await AsyncStorage.getItem(accessibilityStorageKey(uid));
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as Record<string, unknown>;
        nextPrefs = normalizePreferences({
          textSize: isTextSizeOption(parsed.textSize)
            ? parsed.textSize
            : isTextSizeOption(parsed.text_size)
              ? parsed.text_size
              : 'standard',
          highContrast: Boolean(parsed.highContrast ?? parsed.high_contrast),
          reduceMotion: Boolean(parsed.reduceMotion ?? parsed.reduce_motion),
          quietMode: Boolean(parsed.quietMode ?? parsed.quiet_mode),
        });
      }
    } catch {
      // Ignore corrupt local cache; Supabase reconciles below.
    }

    try {
      const supabase = requireSupabase();
      const { data, error } = await supabase
        .from('accessibility_preferences')
        .select('text_size, high_contrast, reduce_motion, quiet_mode')
        .eq('user_id', uid)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        nextPrefs = normalizePreferences({
          textSize: isTextSizeOption(data.text_size) ? data.text_size : 'standard',
          highContrast: data.high_contrast,
          reduceMotion: data.reduce_motion,
          quietMode: data.quiet_mode,
        });
        await AsyncStorage.setItem(
          accessibilityStorageKey(uid),
          JSON.stringify(nextPrefs)
        ).catch(() => {});
      }

      if (ownerRef.current === uid && version === revisionRef.current) {
        setLoadError(null);
      }
    } catch {
      if (ownerRef.current === uid && version === revisionRef.current) {
        setLoadError(
          'Could not sync accessibility preferences from Supabase. Showing saved local values.'
        );
      }
    }

    if (ownerRef.current === uid && version === revisionRef.current) {
      setPreferences(nextPrefs);
      setLoadedOwner(uid);
    }
  }, []);

  useEffect(() => {
    const version = ++revisionRef.current;
    void syncPrefs(userId, version);
  }, [userId, syncPrefs]);

  const refreshPreferences = useCallback(async () => {
    const version = ++revisionRef.current;
    await syncPrefs(ownerRef.current, version);
  }, [syncPrefs]);

  const savePreferences = useCallback(async (next: AccessibilityPreferences) => {
    const uid = ownerRef.current;
    if (!uid) throw new Error('Log in to save accessibility preferences.');

    const normalized = normalizePreferences(next);
    const previous = preferencesRef.current;
    const version = ++revisionRef.current;

    setPreferences(normalized);
    setLoadError(null);
    await AsyncStorage.setItem(
      accessibilityStorageKey(uid),
      JSON.stringify(normalized)
    ).catch(() => {});

    try {
      const supabase = requireSupabase();
      const { error } = await supabase
        .from('accessibility_preferences')
        .upsert(
          {
            user_id: uid,
            text_size: normalized.textSize,
            high_contrast: normalized.highContrast,
            reduce_motion: normalized.reduceMotion,
            quiet_mode: normalized.quietMode,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );

      if (error) throw error;
    } catch (err) {
      if (ownerRef.current === uid && version === revisionRef.current) {
        setPreferences(previous);
        await AsyncStorage.setItem(
          accessibilityStorageKey(uid),
          JSON.stringify(previous)
        ).catch(() => {});
      }
      throw err;
    }
  }, []);

  const textScale = getTextSizeMeta(preferences.textSize).scale;
  const rootVars = vars({
    '--accessibility-text-scale': String(textScale),
    '--accessibility-high-contrast': preferences.highContrast ? '1' : '0',
  });

  return (
    <AccessibilityContext.Provider
      value={{
        preferences,
        textScale,
        highContrast: preferences.highContrast,
        reduceMotion: preferences.reduceMotion,
        quietMode: preferences.quietMode,
        loading: loadedOwner !== userId,
        loadError,
        savePreferences,
        refreshPreferences,
      }}
    >
      <View style={[{ flex: 1 }, rootVars]}>{children}</View>
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  return useContext(AccessibilityContext);
}