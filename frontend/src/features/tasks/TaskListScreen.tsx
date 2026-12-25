import { AppText } from '@/components/app-text';
/**
 * F1 task list: today's tasks with a check-off (R9), plus every task with its repeat pattern (R5, R8).
 * Parents see the selected child's tasks; independent users see their own.
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { CheckIcon, ClockIcon, TasksIcon } from "@/components/icons";
import { TaskLandscape } from "./TaskLandscape";
import { TaskNavigation } from "./TaskNavigation";
import { Card } from "@/components/card";
import { Header } from "@/components/header";
import { EmptyState, FormError, Screen } from "@/components/screen";
import { useMine } from "@/lib/dashboard";
import { formatClock, formatLongDate, repeatSummary } from "@/lib/format";
import type { Task } from "@/lib/types";

import { TaskPlayButton } from "../timer/countdownTimer";
import { useTasks } from "./TasksContext";
import { nextOccurrence } from "./taskRules";

export default function TaskListScreen() {
  const router = useRouter();
  const { user, child, tasks: todayTasks } = useMine();
  const { tasks, loading, error, setDone, today } = useTasks();
  const [tab, setTab] = useState<"Today" | "Upcoming" | "Completed" | "All">("Today");
  const [saveError, setSaveError] = useState<string | null>(null);
  
  const isParent = user?.accountType === "parent";
  const ownerId = isParent ? child?.id ?? null : null;
  const allTasks = isParent && !ownerId ? [] : tasks.filter((task) => task.childId === ownerId);

  // Count pending items exclusively for photo-verification tasks requiring review
  const pendingCount = tasks.filter((t) => t.requiresPhoto && t.approvalStatus === "pending").length;

  async function toggle(task: Task) {
    try {
      setSaveError(null);
      await setDone(task.id, today, !task.completed);
      if (!task.completed) router.push({ pathname: "/tasks/complete", params: { id: task.id } });
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "That change was not saved. Try again.");
    }
  }

  const visible = tab === 'Today' ? todayTasks.filter(task => !task.completed)
    : tab === 'Completed' ? todayTasks.filter(task => task.completed)
    : tab === "All" ? allTasks : allTasks.filter(task => { const next = nextOccurrence(task, today); return next !== null && next > today; });
  const groups = [
    { label: 'Morning', start: 0, end: 12, color: '#FFD66B' },
    { label: 'Afternoon', start: 12, end: 18, color: '#F8D8CF' },
    { label: 'Evening', start: 18, end: 24, color: '#DDECF4' },
  ];

  return (
    <Screen bottomBar={<TaskNavigation />} bottomContent={<TaskLandscape />} footer={<Pressable accessibilityRole="button" onPress={() => router.push('/tasks/new')} className="h-[52px] items-center justify-center rounded-[18px] bg-leaf">
      <AppText className="font-strong text-[18px] text-white">+ Add Task</AppText>
    </Pressable>}>
      <Header title="Tasks" />
      <AppText className="mb-3 font-body text-[13px] text-mist">{isParent ? child ? `Assigned to ${child.name}` : 'Parent account' : 'Your personal tasks'}</AppText>
      
      {/* Figma 11A: Parent Approval Queue Banner */}
      {isParent ? (
        <Pressable 
          accessibilityRole="button" 
          onPress={() => router.push('/tasks/approval-queue')} 
          className="mb-4 rounded-[18px] p-4 items-center border border-[#E6DBB2]" 
          style={{ backgroundColor: "#FFF1B8" }}
        >
          <AppText className="font-strong text-[15px] text-ink">
            Review Approval Queue {pendingCount > 0 ? `(${pendingCount})` : ""}
          </AppText>
          <AppText className="font-body text-[12px] text-mist mt-0.5">Check pictures submitted by your children.</AppText>
        </Pressable>
      ) : null}

      {isParent && !child ? <EmptyState title="Add a child first" body="Tasks for children need a child profile." action="Manage children" onAction={() => router.push('/children')} /> : null}
      <View className="mb-4 flex-row rounded-[14px] bg-white p-1">
        {(['Today', 'Upcoming', 'Completed'] as const).map(label => <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected: tab === label }} onPress={() => setTab(label)} className={`flex-1 items-center rounded-[12px] py-3 ${tab === label ? 'bg-leaf' : ''}`}>
          <AppText className={`text-[13px] ${tab === label ? 'font-strong text-white' : 'font-body text-ink'}`}>{label}</AppText>
        </Pressable>)}
      </View>
      <Pressable accessibilityRole="button" onPress={() => setTab("All")} className="mb-3 self-end"><AppText className="font-body text-[13px] text-sprout">{tab === "All" ? "All saved tasks" : "Manage all tasks"}</AppText></Pressable>
      <FormError message={error ?? saveError} />
      {loading && tasks.length === 0 ? <AppText className="font-body text-[14px] text-mist">Loading tasks…</AppText> : null}
      {tab === 'Completed' ? <AppText className="mb-3 font-body text-[13px] text-mist">Tasks completed today</AppText> : null}
      {visible.length === 0 ? <Card><AppText className="font-body text-[14px] text-mist">{tab === 'Today' ? 'Nothing planned for today. Check Upcoming for future tasks.' : tab === 'Upcoming' ? 'No upcoming tasks.' : 'No tasks completed today yet.'}</AppText></Card> : null}
      {groups.map(group => {
        const items = visible.filter(task => { const hour = Number(task.time.slice(0, 2)); return hour >= group.start && hour < group.end; }).sort((a, b) => a.time.localeCompare(b.time));
        if (!items.length) return null;
        return <View key={group.label}>
          <View className="mb-2 mt-3 flex-row items-center gap-2"><View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: group.color }} /><AppText className="font-strong text-[17px] text-ink">{group.label}</AppText></View>
          {items.map(task => <Card key={task.id} className="mb-3 flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-[14px]" style={{ backgroundColor: group.color }}><TasksIcon size={27} /></View>
            <Pressable accessibilityRole="button" onPress={() => router.push(`/tasks/${task.id}`)} className="flex-1">
              <AppText className={`font-strong text-[16px] text-ink ${task.completed ? 'line-through' : ''}`}>{task.title}</AppText>
              
              {/* Approval status indicator strictly restricted to tasks with uploaded review photos */}
              {task.requiresPhoto && task.completionPhotoUrl && task.approvalStatus && task.approvalStatus !== "none" ? (
                <View className="mt-1 self-start rounded-full px-2 py-0.5 bg-[#FFF1B8]">
                  <AppText className="font-strong text-[10px] text-ink uppercase">
                    {task.approvalStatus === "pending" ? "Waiting for review" : task.approvalStatus === "approved" ? "Approved" : "Needs changes"}
                  </AppText>
                </View>
              ) : null}

              <View className="mt-1 flex-row items-center gap-1"><ClockIcon size={13} /><AppText className="font-body text-[12px] text-ink">{formatClock(task.time)} · {task.durationMinutes} min</AppText></View>
              <AppText className="mt-1 font-body text-[11px] text-mist">{(tab === 'Upcoming' || tab === 'All') ? formatLongDate(nextOccurrence(task, today) ?? task.date) : repeatSummary(task.repeatKind, task.repeatDays)}</AppText>
            </Pressable>
            {tab === 'Upcoming' || tab === 'All' ? <Pressable accessibilityRole="button" accessibilityLabel={`Open ${task.title}`} onPress={() => router.push(`/tasks/${task.id}`)} className="h-8 w-8 rounded-full border border-sage" /> : <>
              {!task.completed ? <TaskPlayButton task={task} onOpen={() => router.push(`/tasks/${task.id}`)} /> : null}
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: task.completed }} accessibilityLabel={`${task.completed ? 'Mark not done' : 'Mark done'}: ${task.title}`} hitSlop={8} onPress={() => void toggle(task)} className={`h-8 w-8 items-center justify-center rounded-full border ${task.completed ? 'border-sprout bg-sprout' : 'border-sage bg-white'}`}>
                {task.completed ? <CheckIcon color="white" /> : null}
              </Pressable>
            </>}
          </Card>)}
        </View>;
      })}
    </Screen>
  );
}