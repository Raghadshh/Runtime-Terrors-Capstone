import { AppText } from '@/components/app-text';
/**
 * Home tab. Parents see the selected child, today's progress, and shortcuts (frame 09). Independent users see their own day (frame 10).
 */
import type { ReactNode } from "react";
import { useDashboardNavigation } from "@/lib/dashboardNavigation";
import { Pressable, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { dashboardArt } from "@assets/illustration";

import { Card } from "@/components/card";
import { CheckIcon } from "@/components/icons";
import { useAppTheme } from "../themes/ThemeProvider";
import { Pip } from "@/components/pip";
import { ProgressBar, ProgressRing } from "@/components/progress";
import { Screen } from "@/components/screen";
import { formatClock, greeting, initials } from "@/lib/format";
import { useMine } from "@/lib/dashboard";
import type { Task } from "@/lib/types";

export default function HomeScreen({ bottomBar }: { bottomBar?: ReactNode }) {
  const { user } = useMine();
  // One home route serves both dashboard frames. The account type picks the layout.
  if (user?.accountType === "independent") {
    return <IndependentHome bottomBar={bottomBar} />;
  }
  return <ParentHome bottomBar={bottomBar} />;
}

function ParentHome({ bottomBar }: { bottomBar?: ReactNode }) {
  const router = useDashboardNavigation();
  const { palette, themeId } = useAppTheme();
  const { user, child, tasks, routines, rewards } = useMine();
  const today = tasks.filter((task) => isToday(task));
  const done = today.filter((task) => task.completed).length;
  const total = today.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const preview = [...today].sort((a, b) => Number(a.completed) - Number(b.completed)).slice(0, 3);
  const routineDone = routines.reduce((sum, routine) => sum + routine.steps.filter((step) => step.completed).length, 0);
  const routineTotal = routines.reduce((sum, routine) => sum + routine.steps.length, 0);
  const stars = rewards.reduce((max, reward) => Math.max(max, reward.points), 15);
  const earned = user?.points ?? 0;
  const name = user?.preferredName || user?.name || "Jamie";

  return (
    <Screen bottomBar={bottomBar}>
      <View className="mt-2 flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <AppText className="font-body text-[14px] text-ink">{greeting()}</AppText>
          <AppText className="font-strong text-[28px] text-ink">{name}</AppText>
          <AppText className="mt-1 font-body text-[13px] text-mist">Here is how everyone is doing today.</AppText>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push("/profile")} className="h-11 w-11 items-center justify-center rounded-full bg-[#E7F0E4]">
          <AppText className="font-strong text-[14px] text-ink">{initials(name)}</AppText>
        </Pressable>
      </View>

      <AppText className="mb-2 mt-6 font-strong text-[13px] tracking-wide text-ink">SELECTED CHILD</AppText>
      <Card onPress={() => router.push("/choose-child")} className="flex-row items-center">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-[#E7F0E4]">
          <AppText className="font-strong text-ink">{initials(child?.name ?? "Child")}</AppText>
        </View>
        <View className="ml-3 flex-1">
          <AppText className="font-strong text-[17px] text-ink">{child?.name ?? "Add a child"}</AppText>
          <AppText className="font-body text-[12px] text-ink">{child ? `${child.age} years old` : "Profiles live in settings"}</AppText>
        </View>
        <AppText className="font-strong text-[18px] text-mist">⌄</AppText>
      </Card>

      <View className="mt-4 overflow-hidden rounded-[20px] p-4" style={{ backgroundColor: themeId === "cream" ? "#DDECF4" : palette.soft }}>
        <View pointerEvents="none" style={{ position: "absolute", bottom: 0, left: 0 }}><SvgXml xml={themeId === "cream" ? dashboardArt.smallhill : dashboardArt.smallhill.replace(/#[A-Fa-f0-9]{6}/g, palette.soft)} /></View>
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-3">
            <AppText className="font-strong text-[16px] text-ink">TODAY'S PROGRESS</AppText>
            <AppText className="mt-2 font-body text-[14px] text-ink">
              {total === 0 ? "No tasks scheduled today" : `${done} of ${total} tasks complete`}
            </AppText>
          </View>
          <ProgressRing percent={percent} />
        </View>
        <View className="mt-2 flex-row items-end justify-between">
          <Pip variant="home" />
          <AppText className="mb-4 font-body text-[13px] text-sprout">Small steps, brighter days.</AppText>
        </View>
      </View>

      <View className="mb-2 mt-5 flex-row items-end justify-between">
        <AppText className="font-strong text-[17px] text-ink">Today's Tasks</AppText>
        <AppText className="font-body text-[12px] text-ink">{Math.max(total - done, 0)} left</AppText>
      </View>
      <Card>
        {preview.length === 0 ? (
          <AppText className="font-body text-[14px] text-mist">Nothing on the list yet. Add one small task.</AppText>
        ) : (
          preview.map((task) => <TaskLine key={task.id} task={task} onPress={() => router.push(`/tasks/${task.id}`)} />)
        )}
        <Pressable accessibilityRole="button" onPress={() => router.push("/tasks")} className="mt-2">
          <AppText className="font-body text-[13px] text-sprout">View all tasks</AppText>
        </Pressable>
      </Card>

      <View className="mt-4 flex-row gap-3">
        <Pressable accessibilityRole="button" onPress={() => router.push("/routines")} className="flex-1 rounded-[20px] p-4" style={{ backgroundColor: themeId === "cream" ? "#DDECF4" : palette.soft }}>
          <AppText className="font-strong text-[15px] text-ink">Routines</AppText>
          <AppText className="mt-1 font-body text-[12px] text-ink">
            {routineTotal === 0 ? "None yet" : `${routineDone} of ${routineTotal} complete`}
          </AppText>
          <View className="mt-3">
            <ProgressBar percent={routineTotal === 0 ? 0 : Math.round((routineDone / routineTotal) * 100)} />
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push("/progress/rewards")} className="flex-1 rounded-[20px] p-4" style={{ backgroundColor: "#F8D8CF" }}>
          <View className="flex-row items-center gap-2"><SvgXml xml={dashboardArt.star} /><AppText className="font-strong text-[15px] text-ink">Rewards</AppText></View>
          <AppText className="mt-1 font-body text-[12px] text-ink">{earned} points earned</AppText>
          <View className="mt-3">
            <ProgressBar percent={stars === 0 ? 0 : Math.min(100, Math.round((earned / stars) * 100))} fillClassName="bg-[#FFD66B]" />
          </View>
        </Pressable>
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.push("/tasks/new")} className="mt-4 h-[52px] flex-row items-center justify-center gap-2 rounded-[18px] bg-leaf">
        <AppText className="font-strong text-[18px] text-white">+  Add Task</AppText>
      </Pressable>
    </Screen>
  );
}

function IndependentHome({ bottomBar }: { bottomBar?: ReactNode }) {
  const router = useDashboardNavigation();
  const { palette, themeId } = useAppTheme();
  const { user, tasks, routines } = useMine();
  const today = tasks.filter((task) => isToday(task));
  const done = today.filter((task) => task.completed).length;
  const total = today.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const upcoming = today.filter((task) => !task.completed).slice(0, 2);
  const routineDone = routines.filter((routine) => routine.steps.every((step) => step.completed) && routine.steps.length > 0).length;
  const name = user?.preferredName || user?.name || "Alex";
  const buckets = ["Morning", "School", "Evening"] as const;

  return (
    <Screen bottomBar={bottomBar}>
      <View className="mt-2 flex-row items-start justify-between">
        <View>
          <AppText className="font-body text-[14px] text-ink">{greeting()}</AppText>
          <AppText className="font-strong text-[29px] text-ink">{name}</AppText>
          <AppText className="mt-1 font-body text-[13px] text-mist">You've got this!</AppText>
        </View>
        <View className="h-11 w-11 items-center justify-center rounded-full bg-[#E7F0E4]">
          <AppText className="font-strong text-ink">{initials(name)}</AppText>
        </View>
      </View>

      <View className="mt-5 overflow-hidden rounded-[20px] p-4" style={{ backgroundColor: themeId === "cream" ? "#DDECF4" : palette.soft, minHeight: 250 }}>
        <View pointerEvents="none" style={{ position: "absolute", bottom: 0, left: 0 }}><SvgXml xml={themeId === "cream" ? dashboardArt.bighill : dashboardArt.bighill.replace(/#[A-Fa-f0-9]{6}/g, palette.soft)} /></View>
        <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 16 }}><SvgXml xml={dashboardArt.cloud} /></View>
        <View style={{ width: "58%" }}>
          <AppText className="font-strong text-[20px] text-ink">Today</AppText>
          <AppText className="mt-1 font-body text-[14px] text-ink">
            {total === 0 ? "Your list is clear" : `${done} of ${total} tasks complete`}
          </AppText>
          <View className="mt-3 flex-row items-center gap-2">
            <View className="flex-1"><ProgressBar percent={percent} /></View>
            <AppText className="font-strong text-[14px] text-ink">{percent}%</AppText>
          </View>
        </View>
        <View pointerEvents="none" style={{ position: "absolute", top: 50, right: 30, transform: [{ scale: 1.3 }] }}>
          <Pip variant="home" />
        </View>
        <View className="mt-5 self-start rounded-[16px] bg-white px-3 py-2">
          <AppText className="text-center font-strong text-[13px] text-ink">Small steps</AppText>
          <AppText className="text-center font-strong text-[13px] text-ink">make big days!</AppText>
        </View>
        <View pointerEvents="none" style={{ position: "absolute", top: 130, left: "45%" }}><SvgXml xml={dashboardArt.star} /></View>
        <View pointerEvents="none" style={{ position: "absolute", bottom: 0, left: 12 }}><SvgXml xml={dashboardArt.leaf} /></View>
        <View pointerEvents="none" style={{ position: "absolute", bottom: 0, right: 12 }}><SvgXml xml={dashboardArt.leaf2} /></View>
      </View>

      <View className="mb-2 mt-5 flex-row items-end justify-between">
        <AppText className="font-strong text-[18px] text-ink">Up Next</AppText>
        <Pressable accessibilityRole="button" onPress={() => router.push("/tasks")}>
          <AppText className="font-body text-[12px] text-ink">View all</AppText>
        </Pressable>
      </View>
      {upcoming.length === 0 ? (
        <Card>
          <AppText className="font-body text-[14px] text-mist">You are caught up for now.</AppText>
        </Card>
      ) : (
        upcoming.map((task) => (
          <Card key={task.id} onPress={() => router.push(`/tasks/${task.id}`)} className="mb-3">
            <AppText className="font-strong text-[15px] text-ink">{task.title}</AppText>
            <AppText className="mt-1 font-body text-[12px] text-ink">
              {formatClock(task.time)} • {task.durationMinutes} min
            </AppText>
          </Card>
        ))
      )}

      <View className="mb-2 mt-2 flex-row items-end justify-between">
        <AppText className="font-strong text-[18px] text-ink">My Routines</AppText>
        <AppText className="font-body text-[12px] text-ink">{routineDone} of {routines.length} complete</AppText>
      </View>
      <Card className="flex-row justify-between">
        {buckets.map((label) => (
          <Pressable key={label} accessibilityRole="button" onPress={() => router.push("/routines")} className="flex-1 items-center rounded-[16px] py-3 mx-1" style={{ backgroundColor: label === "Morning" ? "#FFF1C5" : label === "School" ? "#E3F0DD" : "#DDECF4" }}>
            <View className="h-10 w-10 items-center justify-center">
              <AppText className="font-strong text-[12px] text-ink">{label.slice(0, 1)}</AppText>
            </View>
            <AppText className="mt-2 font-body text-[11px] text-ink">{label}</AppText>
          </Pressable>
        ))}
      </Card>
      <View className="mt-4 flex-row items-center justify-between rounded-[20px] p-4" style={{ backgroundColor: "#F8D8CF" }}>
        <AppText className="font-strong text-[15px] text-ink">Small steps make big days!</AppText>
        <SvgXml xml={dashboardArt.star} />
      </View>
    </Screen>
  );
}

function TaskLine({ task, onPress }: { task: Task; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="flex-row items-center py-2">
      <View className={`mr-3 h-[22px] w-[22px] items-center justify-center rounded-full border ${task.completed ? "border-sprout bg-[#E7F6EC]" : "border-sage bg-white"}`}>
        {task.completed ? <CheckIcon /> : null}
      </View>
      <AppText className={`flex-1 font-body text-[14px] text-ink ${task.completed ? "line-through" : ""}`}>{task.title}</AppText>
      <AppText className="font-body text-[12px] text-ink">{formatClock(task.time)}</AppText>
    </Pressable>
  );
}

function isToday(task: Task): boolean {
  const now = new Date();
  const iso = `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, "0")}-${`${now.getDate()}`.padStart(2, "0")}`;
  return task.date === iso;
}