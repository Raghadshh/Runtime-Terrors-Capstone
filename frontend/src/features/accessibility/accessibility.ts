export type TextSizeOption = 'standard' | 'large' | 'extra_large';

export interface AccessibilityPreferences {
  textSize: TextSizeOption;
  highContrast: boolean;
  reduceMotion: boolean;
  quietMode: boolean;
}

export const DEFAULT_ACCESSIBILITY_PREFERENCES: AccessibilityPreferences = {
  textSize: 'standard',
  highContrast: false,
  reduceMotion: false,
  quietMode: false,
};

export const TEXT_SIZE_OPTIONS: ReadonlyArray<{
  id: TextSizeOption;
  label: string;
  scale: number;
  maxFontSizeMultiplier: number;
  samplePx: number;
}> = [
  { id: 'standard', label: 'Standard', scale: 1.0, maxFontSizeMultiplier: 1.35, samplePx: 16 },
  { id: 'large', label: 'Large', scale: 1.15, maxFontSizeMultiplier: 1.5, samplePx: 18 },
  { id: 'extra_large', label: 'Extra large', scale: 1.3, maxFontSizeMultiplier: 1.65, samplePx: 21 },
];

export function isTextSizeOption(value: unknown): value is TextSizeOption {
  return value === 'standard' || value === 'large' || value === 'extra_large';
}

export function getTextSizeMeta(option: TextSizeOption) {
  return TEXT_SIZE_OPTIONS.find((item) => item.id === option) ?? TEXT_SIZE_OPTIONS[0];
}

export function accessibilityStorageKey(userId: string) {
  return `remindme:accessibility:${userId}`;
}

export function formatAccessibilitySummary(prefs: AccessibilityPreferences): string {
  const sizeLabel = getTextSizeMeta(prefs.textSize).label;
  const extras: string[] = [];
  if (prefs.highContrast) extras.push('High contrast');
  if (prefs.reduceMotion) extras.push('Reduced motion');
  if (prefs.quietMode) extras.push('Quiet mode');
  return extras.length ? `${sizeLabel} text • ${extras.join(' • ')}` : `${sizeLabel} text`;
}