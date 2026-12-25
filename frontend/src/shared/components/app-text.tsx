import { Text, StyleSheet, type TextProps, type TextStyle } from 'react-native';
import { useAccessibility } from '../../features/accessibility/AccessibilityProvider';

const TAILWIND_TEXT_SIZES: Record<string, number> = {
  'text-xs': 12,
  'text-sm': 14,
  'text-base': 16,
  'text-lg': 18,
  'text-xl': 20,
  'text-2xl': 24,
  'text-3xl': 30,
  'text-4xl': 36,
};

function getClassFontSize(className?: string): number | undefined {
  if (!className) return undefined;
  const arbitraryMatch = className.match(/\btext-\[(\d+(?:\.\d+)?)px\]/);
  if (arbitraryMatch) return Number(arbitraryMatch[1]);
  for (const token of className.split(/\s+/)) {
    if (token in TAILWIND_TEXT_SIZES) return TAILWIND_TEXT_SIZES[token];
  }
  return undefined;
}

function stripFontSizeClasses(className?: string): string | undefined {
  if (!className) return undefined;
  const filtered = className
    .split(/\s+/)
    .filter(
      (token) =>
        !(token in TAILWIND_TEXT_SIZES) && !/^text-\[\d+(?:\.\d+)?px\]$/.test(token)
    );
  return filtered.length > 0 ? filtered.join(' ') : undefined;
}

export type AppTextProps = TextProps & {
  className?: string;
};

export function AppText({
  style,
  className,
  allowFontScaling,
  maxFontSizeMultiplier,
  ...props
}: AppTextProps) {
  const { textScale } = useAccessibility();

  if (allowFontScaling === false || textScale === 1) {
    return (
      <Text
        allowFontScaling={allowFontScaling}
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        className={className}
        style={style}
        {...props}
      />
    );
  }

  const flattened = StyleSheet.flatten(style) as TextStyle | undefined;
  const baseFontSize =
    typeof flattened?.fontSize === 'number' ? flattened.fontSize : getClassFontSize(className);

  const scaledStyle: TextStyle = {};
  let hasFontScale = false;

  if (typeof baseFontSize === 'number') {
    scaledStyle.fontSize = Math.round(baseFontSize * textScale);
    hasFontScale = true;
  }
  if (typeof flattened?.lineHeight === 'number') {
    scaledStyle.lineHeight = Math.round(flattened.lineHeight * textScale);
  }

  const effectiveClassName = hasFontScale ? stripFontSizeClasses(className) : className;

  return (
    <Text
      allowFontScaling={allowFontScaling}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      className={effectiveClassName}
      style={hasFontScale ? [style, scaledStyle] : style}
      {...props}
    />
  );
}