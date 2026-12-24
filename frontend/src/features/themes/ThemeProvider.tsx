import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View } from 'react-native';
import { vars } from 'nativewind';
import type { ThemeId } from '@/lib/types';
import { isThemeId, themes, themeVariables } from './themes';
import { useAccessibility } from '../accessibility/AccessibilityProvider';

type BaseThemePalette = (typeof themes)[ThemeId];
type ThemePalette = Omit<BaseThemePalette, 'border'> & {
  border: string;
  ink?: string;
  muted?: string;
  surface?: string;
};

type ThemeState = {
  themeId: ThemeId;
  palette: ThemePalette;
  highContrast: boolean;
  loading: boolean;
  loadError: string | null;
  applyTheme: (id: ThemeId) => Promise<void>;
};

const ThemeContext = createContext<ThemeState>({
  themeId: 'cream',
  palette: themes.cream,
  highContrast: false,
  loading: false,
  loadError: null,
  applyTheme: async () => {
    throw new Error('ThemeProvider is required.');
  },
});

export const themeStorageKey = (userId: string) => `remindme:theme:${userId}`;

function buildHighContrastPalette(base: BaseThemePalette): ThemePalette {
  return {
    ...base,
    ink: '#0B0F0C',
    muted: '#1F2923',
    surface: '#FFFFFF',
    border: '#0B0F0C',
  };
}

export function ThemeProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  const { highContrast } = useAccessibility();
  const [saved, setSaved] = useState<{ owner: string | null; id: ThemeId }>({
    owner: null,
    id: 'cream',
  });
  const [loadedOwner, setLoadedOwner] = useState<string | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const owner = useRef(userId);
  owner.current = userId;
  const revision = useRef(0);
  const themeId = saved.owner === userId ? saved.id : 'cream';

  useEffect(() => {
    let active = true;
    const version = ++revision.current;
    setLoadError(null);
    if (!userId) {
      setSaved({ owner: null, id: 'cream' });
      setLoadedOwner(null);
      return () => {
        active = false;
      };
    }
    AsyncStorage.getItem(themeStorageKey(userId))
      .then((value) => {
        if (active && version === revision.current) {
          setSaved({ owner: userId, id: isThemeId(value) ? value : 'cream' });
        }
      })
      .catch(() => {
        if (active) setLoadError('Your saved theme could not load. You can choose it again.');
      })
      .finally(() => {
        if (active) setLoadedOwner(userId);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  async function applyTheme(id: ThemeId) {
    if (!userId) throw new Error('Log in to save your theme.');
    if (!isThemeId(id)) throw new Error('Choose one of the available themes.');
    const version = ++revision.current;
    await AsyncStorage.setItem(themeStorageKey(userId), id);
    if (owner.current === userId && version === revision.current) {
      setSaved({ owner: userId, id });
      setLoadError(null);
    }
  }

  const palette = useMemo<ThemePalette>(
    () => (highContrast ? buildHighContrastPalette(themes[themeId]) : themes[themeId]),
    [themeId, highContrast]
  );

  const cssVars = useMemo(() => {
    const baseVars = themeVariables(themeId);
    if (!highContrast) return baseVars;
    return {
      ...baseVars,
      '--color-ink': '11 15 12',
      '--color-muted': '31 41 35',
      '--color-surface': '255 255 255',
      '--color-border': '11 15 12',
    };
  }, [themeId, highContrast]);

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        palette,
        highContrast,
        loading: loadedOwner !== userId,
        loadError,
        applyTheme,
      }}
    >
      <View style={[{ flex: 1 }, vars(cssVars)]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}