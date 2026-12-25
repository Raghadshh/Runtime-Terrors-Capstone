/**
 * Page chrome, Screen applies the selected theme and an optional footer, Brand, ChoiceCard, FormError, and EmptyState lives here.
 */
import type { ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { useRemind } from "@/lib/dashboard";
import { useAppTheme } from "../../features/themes/ThemeProvider";

interface ScreenProps {
  children: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  bottomContent?: ReactNode;
  bottomBar?: ReactNode;
  /** Horizontal page gutter in dp. Defaults to the app-wide 28dp gutter. */
  contentPadding?: number;
}

export function Screen({
  children,
  footer,
  bottomContent,
  bottomBar,
  scroll = true,
  contentPadding = 28,
}: ScreenProps) {
  const { syncNote } = useRemind();
  const { palette } = useAppTheme();
  const body = scroll ? (
    <ScrollView
      className="flex-1"
      contentContainerClassName="pb-8"
      contentContainerStyle={{ paddingHorizontal: contentPadding }}
      keyboardShouldPersistTaps="handled"
    >
      {syncNote ? <AppText className="mb-3 font-body text-[13px] text-mist">{syncNote}</AppText> : null}
      {children}
    </ScrollView>
  ) : (
    <View className="flex-1" style={{ paddingHorizontal: contentPadding }}>
      {syncNote ? <AppText className="mb-3 font-body text-[13px] text-mist">{syncNote}</AppText> : null}
      {children}
    </View>
  );
  return (
    <SafeAreaView
      edges={bottomBar ? ["top", "left", "right"] : ["top", "left", "right", "bottom"]}
      className="flex-1"
      style={{ backgroundColor: palette.background }}
    >
      {body}
      {bottomContent}
      {footer ? <View className={`gap-3 px-7 ${bottomBar ? "pb-3" : "pb-6"}`}>{footer}</View> : null}
      {bottomBar ? <SafeAreaView edges={["bottom"]} className="bg-white">{bottomBar}</SafeAreaView> : null}
    </SafeAreaView>
  );
}

interface BrandProps {
  subtitle: string;
}

export function Brand({ subtitle }: BrandProps) {
  return (
    <View className="mb-8 mt-8 items-center gap-2.5">
      <AppText className="font-display text-[42px] text-ink">
        Remind<AppText className="text-leaf">ME</AppText>
      </AppText>
      <AppText className="text-center font-soft text-[17px] text-ink">{subtitle}</AppText>
    </View>
  );
}

interface ChoiceCardProps {
  title: string;
  body: string;
  selected?: boolean;
  onPress: () => void;
}

export function ChoiceCard({ title, body, selected = false, onPress }: ChoiceCardProps) {
  return (
    <ButtonShell selected={selected} onPress={onPress}>
      <AppText className="font-brand text-[13px] leading-[18px] text-muted">{title}</AppText>
      <AppText className="font-soft text-[17px] leading-[23px] text-ink">{body}</AppText>
    </ButtonShell>
  );
}

function ButtonShell({
  children,
  onPress,
  selected,
}: {
  children: ReactNode;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`h-[82px] w-full justify-center gap-1.5 rounded-[20px] bg-white p-[14px] ${selected ? "border-[1.5px] border-leaf" : ""}`}
    >
      {children}
    </Pressable>
  );
}

export function Footnote({ children }: { children: string }) {
  return <AppText className="text-center font-soft text-[14px] text-ink">{children}</AppText>;
}

export function FormError({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }
  return <AppText className="text-center font-body text-[14px] text-[#9C4A4A]">{message}</AppText>;
}

export function EmptyState({
  title,
  body,
  action,
  onAction,
}: {
  title: string;
  body: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View className="items-center gap-3 rounded-[20px] bg-white px-5 py-8">
      <AppText className="text-center font-strong text-[17px] text-ink">{title}</AppText>
      <AppText className="text-center font-body text-[14px] text-mist">{body}</AppText>
      {action && onAction ? <Button label={action} onPress={onAction} /> : null}
    </View>
  );
}