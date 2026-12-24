import { AppText } from '@/components/app-text';
/**
 * Child dashboard (wireframe 25) which is part of the dashboard (Home). A child's own view of today's tasks, routines, and points.
 */
import { useDashboardNavigation } from "@/lib/dashboardNavigation";
import { Pressable, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { dashboardArt } from "@assets/illustration";
import { useAppTheme } from "../themes/ThemeProvider";
import { Pip } from "@/components/pip";

import { Card } from "@/components/card";
import { Header } from "@/components/header";
import { ProgressBar } from "@/components/progress";
import { Screen } from "@/components/screen";
import { formatClock } from "@/lib/format";
import { useMine } from "@/lib/dashboard";

export default function ChildDashboardScreen() {
  const router = useDashboardNavigation();
  const { palette } = useAppTheme();
  const { child, tasks, routines, user, rewards } = useMine();
  const open = tasks.filter((task) => !task.completed);
  const done = tasks.filter((task) => task.completed).length;
  
  const currentPoints = user?.points ?? 0;
  const nextReward = rewards.find((reward) => reward.points > currentPoints);
  const pointsAway = nextReward ? nextReward.points - currentPoints : 0;
  
  const name = child?.name || user?.preferredName || user?.name || "Friend";
  return (
    <Screen>
      <Header title="Today" right="Parent view" onRight={() => router.push("/home")} />
      <AppText className="mt-2 font-strong text-[24px] text-ink">Good morning, {name}!</AppText>
      <AppText className="font-body text-[14px] text-mist">You have {open.length} small wins waiting.</AppText>
      <View className="mt-3" style={{ height: 182 }}>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}>
          <SvgXml xml={dashboardArt.bighill.replace(/#[A-Fa-f0-9]{6}/g, palette.soft)} width="100%" height={64} preserveAspectRatio="none" />
        </View>
        <View style={{ position: "absolute", top: 38, left: 12, width: "54%" }}>
          <AppText className="font-strong text-[15px] text-ink">Today’s progress</AppText>
          <AppText className="font-display text-[28px] text-ink">{done} of {tasks.length}</AppText>
          <AppText className="font-body text-[13px] text-mist">tasks finished</AppText>
        </View>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ position: "absolute", bottom: 14, right: 10 }}><Pip variant="home" height={163} /></View>
        <View style={{ position: "absolute", bottom: 22, left: 12, width: "48%" }}>
          <ProgressBar trackColor="#FFFFFF" percent={tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100)} />
        </View>
      </View>
      <AppText className="mb-2 mt-4 font-strong text-[16px] text-ink">Up next</AppText>
      {open.slice(0, 2).map((task) => (
        <Card key={task.id} onPress={() => router.push(`/tasks/${task.id}?childView=1`)} className="mb-2">
          <AppText className="font-strong text-[15px] text-ink">{task.title}</AppText>
          <AppText className="font-body text-[12px] text-mist">{formatClock(task.time)} • {task.durationMinutes} min</AppText>
        </Card>
      ))}
      {routines.map(routine => (
        <Card key={routine.id} onPress={() => router.push(`/routines/${routine.id}?childView=1`)} className="mt-2">
          <AppText className="font-body text-[12px] text-mist">Routine</AppText>
          <AppText className="font-strong text-[16px] text-ink">{routine.name}</AppText>
          <AppText className="font-body text-[13px] text-ink">{routine.steps.filter(step => step.completed).length} of {routine.steps.length} steps complete</AppText>
          <AppText className="mt-1 font-strong text-[13px] text-sprout">{routine.steps.length > 0 && routine.steps.every(step => step.completed) ? "Completed today" : "Continue"}</AppText>
        </Card>
      ))}
      <View className="mt-3 flex-row gap-3">
        <View className="flex-1 rounded-[20px] p-4 bg-[#FFF8D6]">
          <AppText className="font-body text-[12px] text-mist">Points</AppText>
          <View className="mt-1 flex-row items-center gap-2">
            <SvgXml xml={dashboardArt.star} width={18} height={18} />
            <AppText className="font-strong text-[20px] text-ink">{currentPoints}</AppText>
          </View>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push("/progress/rewards?childView=1")} className="flex-1 rounded-[20px] p-4 bg-[#FCE4E1]">
          <AppText className="font-body text-[12px] text-mist">Next reward</AppText>
          <AppText className="mt-1 font-strong text-[14px] text-ink">
            {nextReward ? `${pointsAway} points away` : rewards.length ? "All unlocked" : "No rewards yet"}
          </AppText>
        </Pressable>
      </View>
      <View className="mt-4 flex-row items-center justify-between rounded-[20px] p-4" style={{ backgroundColor: "#F8D8CF" }}>
        <AppText className="flex-1 pr-3 font-strong text-[15px] text-ink">Small steps make big days!</AppText>
        <View pointerEvents="none"><SvgXml xml={dashboardArt.star} /></View>
      </View>
    </Screen>
  );
}