import { AppText } from '@/components/app-text';
/**
 * F1 task details: what, when, repeat and reminder info, mark done for today (R9), edit and delete (R5).
 * Shows F14's countdown timer for the task's F15 duration.
 * F9 adds a saved checklist that parents and children can complete.
 * F7 adds a "Just Start" button for a 5-minute session (R12).
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Platform, Pressable, View } from "react-native";

import { Button } from "@/components/button";
import {
  BellIcon,
  CalendarIcon,
  ClockIcon,
  RoutinesIcon,
  TasksIcon,
} from "@/components/icons";
import { Card } from "@/components/card";
import { Header } from "@/components/header";
import { FormError, Screen } from "@/components/screen";
import { useMine } from "@/lib/dashboard";
import {
  formatClock,
  formatLongDate,
  reminderSummary,
  repeatSummary,
} from "@/lib/format";
import type { TaskStep } from "@/lib/types";

import {
  CircularTimer,
  getTaskTimer,
  removeTaskTimer,
  TimerControls,
} from "../timer/countdownTimer";
import { useTasks } from "./TasksContext";
import { completionKey, nextOccurrence, occursOn } from "./taskRules";
import { formatDurationLong } from "./timeDuration";
import { TaskNavigation } from "./TaskNavigation";

function confirmDelete(title: string): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(
      globalThis.confirm?.(`Delete "${title}"?`) ?? true,
    );
  }

  return new Promise((resolve) =>
    Alert.alert(
      "Delete task?",
      `"${title}" and its reminders will be removed.`,
      [
        {
          text: "Cancel",
          style: "cancel",
          onPress: () => resolve(false),
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => resolve(true),
        },
      ],
    ),
  );
}

export default function TaskDetailScreen({
  taskId,
  childView = false,
}: {
  taskId: string;
  childView?: boolean;
}) {
  const router = useRouter();
  const { children } = useMine();

  const {
    tasks,
    done,
    today,
    setDone,
    removeTask,
    updateStepCompletion,
  } = useTasks();

  const [error, setError] = useState<string | null>(null);
  const [savingStepId, setSavingStepId] = useState<string | null>(null);

  const task = tasks.find((item) => item.id === taskId);

  if (!task) {
    return (
      <Screen>
        <Header title="Task" />
        <AppText className="font-body text-[15px] text-ink">
          This task was not found. It may have been deleted.
        </AppText>
      </Screen>
    );
  }

  const happensToday = occursOn(task, today);
  const finishedToday = done.has(completionKey(task.id, today));
  const next = nextOccurrence(task, today);

  const childName = task.childId
    ? children.find((profile) => profile.id === task.childId)?.name
    : undefined;

  const timer = getTaskTimer(task);

  const steps = [...(task.steps ?? [])].sort(
    (a, b) => a.position - b.position,
  );

  async function toggleDone() {
    try {
      setError(null);
      await setDone(task!.id, today, !finishedToday);

      if (!finishedToday) {
        router.push({
          pathname: "/tasks/complete",
          params: childView ? { id: task!.id, childView: "1" } : { id: task!.id },
        });
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "That change was not saved. Try again.",
      );
    }
  }

  async function toggleStep(step: TaskStep) {
    if (savingStepId) return;

    setSavingStepId(step.id);
    setError(null);

    try {
      await updateStepCompletion(
        task!.id,
        step.id,
        !step.completed,
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The checklist change was not saved. Try again.",
      );
    } finally {
      setSavingStepId(null);
    }
  }

  async function remove() {
    if (!(await confirmDelete(task!.title))) return;

    try {
      await removeTask(task!.id);
      removeTaskTimer(task!.id);
      router.back();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The task was not deleted. Try again.",
      );
    }
  }

  return (
    <Screen bottomBar={childView ? undefined : <TaskNavigation />}>
      <Header title="Task Details" />

      <View
        className="flex-row items-center gap-3 rounded-[20px] p-4"
        style={{ backgroundColor: "#FFF1B8" }}
      >
        <View
          className="h-14 w-14 items-center justify-center rounded-[16px]"
          style={{ backgroundColor: "#FFD66B" }}
        >
          <TasksIcon size={30} />
        </View>

        <View className="flex-1">
          <AppText className="font-strong text-[11px] uppercase text-mist">
            {task.category || "Task"}
          </AppText>

          <AppText className="font-strong text-[22px] text-ink">
            {task.title}
          </AppText>

          {task.description ? (
            <AppText className="mt-1 font-body text-[14px] text-ink">
              {task.description}
            </AppText>
          ) : null}

          <AppText className="mt-1 font-strong text-[12px] text-ink">
            {childName ? `Assigned to ${childName}` : "For you"}
          </AppText>
        </View>
      </View>

      <AppText className="mb-2 mt-4 font-strong text-[16px] text-ink">
        Task information
      </AppText>

      <Card>
        <InfoRow
          label="Category"
          value={task.category || "General"}
          icon={<TasksIcon size={18} />}
        />
        <InfoRow
          label="Date"
          value={task.date === today ? "Today" : formatLongDate(task.date)}
          icon={<CalendarIcon size={18} />}
        />
        <InfoRow
          label="Time"
          value={formatClock(task.time)}
          icon={<ClockIcon size={18} />}
        />
        <InfoRow
          label="Duration"
          value={formatDurationLong(task.durationMinutes)}
          icon={<ClockIcon size={18} />}
        />
        <InfoRow
          label="Repeat"
          value={repeatSummary(task.repeatKind, task.repeatDays)}
          icon={<RoutinesIcon size={18} />}
        />
        <InfoRow
          label="Points"
          value={String(task.points)}
          icon={<TasksIcon size={18} />}
        />
      </Card>

      <AppText className="mb-2 mt-4 font-strong text-[16px] text-ink">
        Reminder
      </AppText>

      <View
        className="flex-row items-center gap-3 rounded-[18px] p-3"
        style={{ backgroundColor: "#DDECF4" }}
      >
        <BellIcon />
        <AppText className="flex-1 font-body text-[14px] text-ink">
          {reminderSummary(
            task.reminderEnabled,
            task.reminderOffset,
            task.time,
          )}
        </AppText>
      </View>

      {/* F9 checklist: both parents and children can toggle steps. */}
      {steps.length > 0 ? (
        <View className="mt-4">
          <AppText className="mb-2 font-strong text-[12px] text-[#40566B]">
            Steps
          </AppText>

          <View
            className="rounded-[14px] px-3 py-2"
            style={{ backgroundColor: "#FFFFFF" }}
          >
            {steps.map((step) => {
              const isSaving = savingStepId === step.id;

              return (
                <Pressable
                  key={step.id}
                  accessibilityRole="checkbox"
                  accessibilityLabel={step.title}
                  accessibilityState={{
                    checked: step.completed,
                    disabled: Boolean(savingStepId),
                  }}
                  disabled={Boolean(savingStepId)}
                  onPress={() => void toggleStep(step)}
                  className="min-h-[28px] flex-row items-center gap-2 py-1"
                  style={{ opacity: isSaving ? 0.6 : 1 }}
                >
                  <View
                    className="h-4 w-4 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: step.completed
                        ? "#66A97B"
                        : "#FFFFFF",
                      borderWidth: step.completed ? 0 : 1,
                      borderColor: "#68849A",
                    }}
                  >
                    {step.completed ? (
                      <AppText
                        style={{
                          color: "#FFFFFF",
                          fontSize: 11,
                          lineHeight: 15,
                          fontWeight: "700",
                        }}
                      >
                        ✓
                      </AppText>
                    ) : null}
                  </View>

                  <AppText
                    className="flex-1 font-body text-[12px] text-[#40566B]"
                    style={{
                      textDecorationLine: step.completed
                        ? "line-through"
                        : "none",
                    }}
                  >
                    {step.title}
                  </AppText>

                  {isSaving ? (
                    <AppText className="font-body text-[10px] text-mist">
                      Saving...
                    </AppText>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : !childView ? (
        <View className="mt-4">
          <AppText className="mb-2 font-strong text-[12px] text-[#40566B]">
            Steps
          </AppText>
          <AppText className="font-body text-[12px] text-mist">
            Add steps using Break Down Task.
          </AppText>
        </View>
      ) : null}

      <View className="mt-2">
        {/* F7 Just Start (R12): a 5-minute session to get going, with no pressure to finish. */}
        {happensToday && !finishedToday ? (
          <View className="mb-3">
            <Button
              label="Just Start · 5 min"
              variant="secondary"
              onPress={() =>
                router.push(
                  childView
                    ? `/tasks/just-start/${task.id}?childView=1`
                    : `/tasks/just-start/${task.id}`,
                )
              }
            />
          </View>
        ) : null}

        <Button
          label={finishedToday ? "Completed today — Undo" : "Mark Complete"}
          disabled={!happensToday}
          variant={finishedToday ? "secondary" : "primary"}
          onPress={() => void toggleDone()}
        />

        {!happensToday ? (
          <AppText className="mt-2 text-center font-body text-[13px] text-mist">
            {next
              ? `Available to complete on ${formatLongDate(next)}.`
              : "This task has no upcoming scheduled days."}
          </AppText>
        ) : null}
      </View>

      {!childView ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/tasks/breakdown/${task.id}`)}
          className="mt-3 items-center rounded-[14px] py-3"
          style={{ backgroundColor: "#DDECF4" }}
        >
          <AppText className="font-strong text-[14px] text-ink">
            Break Down Task
          </AppText>
        </Pressable>
      ) : null}

      {!childView ? (
        <View className="mt-3 flex-row gap-3">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/tasks/edit/${task.id}`)}
            className="flex-1 items-center rounded-[12px] py-3"
            style={{ backgroundColor: "#FFF1B8" }}
          >
            <AppText className="font-strong text-[14px] text-ink">
              Edit Task
            </AppText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => void remove()}
            className="flex-1 items-center rounded-[12px] py-3"
            style={{ backgroundColor: "#FFF1B8" }}
          >
            <AppText className="font-strong text-[14px] text-[#9C3D48]">
              Delete Task
            </AppText>
          </Pressable>
        </View>
      ) : null}

      <FormError message={error} />

      <AppText className="mb-3 mt-6 font-strong text-[17px] text-ink">
        Timer
      </AppText>

      <CircularTimer timer={timer} size={180} />

      <View className="mt-4">
        <TimerControls timer={timer} mode="active" />
      </View>
    </Screen>
  );
}

function InfoRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <View className="flex-row items-center gap-2 py-2">
      {icon}
      <AppText className="flex-1 font-strong text-[13px] text-ink">
        {label}
      </AppText>
      <AppText className="max-w-[55%] text-right font-body text-[13px] text-ink">
        {value}
      </AppText>
    </View>
  );
}