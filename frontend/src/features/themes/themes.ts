import type { ThemeId } from '@/lib/types';

export const themes = {
  cream: { name: 'Cream Garden', buddy: 'Original buddy', background: '#FFF9F0', accent: '#65A878', accentText: '#173F30', strong: '#2C7A4B', soft: '#E4F0DF', border: '#A9C5A9' },
  sky: { name: 'Sky Calm', buddy: 'Bunny', background: '#F3F8FC', accent: '#4C7FA0', accentText: '#FFFFFF', strong: '#366683', soft: '#E2EFF8', border: '#9CBFD4' },
  blush: { name: 'Blush Warm', buddy: 'Cat', background: '#FFF5F7', accent: '#B26277', accentText: '#FFFFFF', strong: '#91465B', soft: '#F6E1E6', border: '#D9A8B5' },
  sage: { name: 'Soft Sage', buddy: 'Bear', background: '#F5F7F0', accent: '#5E7963', accentText: '#FFFFFF', strong: '#4A654E', soft: '#E5EDDD', border: '#AABA9F' },
} as const;

export const themeIds = Object.keys(themes) as ThemeId[];
export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(themes, value);
}

// Shared Tailwind colours inherit these variables from ThemeProvider.
export function themeVariables(id: ThemeId) {
  const theme = themes[id];
  return Object.fromEntries(Object.entries({
    cream: theme.background, leaf: theme.accent, forest: theme.accentText,
    sprout: theme.strong, sage: theme.border,
  }).map(([name, hex]) => [`--theme-${name}`, [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16)).join(' ')]));
}
