/**
 * Meadow and Pip illustrations downloaded from the Figma file and drawn with the original SVG markup.
 */
import { SvgXml } from "react-native-svg";

import { useAppTheme } from "../../features/themes/ThemeProvider";
import type { ThemeId } from "@/lib/types";
import { themeMascots } from "@assets/themeMascots";
import { illustrationXml } from "@assets/illustration";

export function Meadow() {
  return <SvgXml xml={illustrationXml.meadow} />;
}

export function Pip({ variant = "welcome", themeId, thumbnail = false, height }: { variant?: "welcome" | "home"; themeId?: ThemeId; thumbnail?: boolean; height?: number }) {
  const current = useAppTheme();
  const id = themeId ?? current.themeId;
  const xml = id === 'cream' ? (variant === 'home' ? illustrationXml.pip_home : illustrationXml.pip) : themeMascots[id];
  const imageHeight = height ?? (thumbnail ? 100 : undefined);
  const ratio = id !== 'cream' ? 145 / 163 : variant === 'home' ? 105 / 108.977 : 210 / 236;
  return <SvgXml xml={xml} {...(imageHeight ? { width: imageHeight * ratio, height: imageHeight } : {})} />;
}
