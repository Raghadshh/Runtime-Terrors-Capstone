import { AppText } from '@/components/app-text';
﻿/**
 * F5 progress dashboard cards (R19, R20), shared by the parent's Child Progress screen
 * and the independent user's My Progress screen.
 */
import { View } from "react-native";

import { Card } from "@/components/card";
import { ProgressBar } from "@/components/progress";
import { formatLongDate } from "@/lib/format";

import { consistencyMessage } from "./progressRules";
import { useProgress } from "./useProgress";

export function ProgressOverview({ ownerId }: { ownerId: string | null }) {
  const { summary, loading, error } = useProgress(ownerId);
  const { week } = summary;
  const taskPercent = week.tasksScheduled === 0 ? 0 : Math.round((week.tasksDone / week.tasksScheduled) * 100);
  const tallest = Math.max(1, ...summary.weekBars.map((bar) => bar.count));

  return (
    <View>
      {loading ? <AppText className="mb-2 font-body text-[12px] text-mist">Loading progress...</AppText> : null}
      {error ? <AppText className="mb-2 font-body text-[12px] text-[#9C3D48]">{error}</AppText> : null}

      {/* R19: consistency over time instead of a streak that resets. */}
      <Card className="mb-4">
        <AppText className="font-strong text-[11px] text-mist">CONSISTENCY - LAST 4 WEEKS</AppText>
        <AppText className="my-1 font-strong text-[26px] text-ink">{summary.consistencyPercent}%</AppText>
        <ProgressBar percent={summary.consistencyPercent} />
        <AppText className="mt-2 font-body text-[12px] text-ink">
          Active on {summary.activeDays} of {summary.windowDays} days
        </AppText>
        <AppText className="mt-1 font-strong text-[13px] text-sprout">{consistencyMessage(summary)}</AppText>
        <AppText className="mt-1 font-body text-[11px] text-mist">A missed day never resets your progress.</AppText>
      </Card>

      <AppText className="mb-2 font-strong text-[14px] text-ink">This week</AppText>
      <View className="mb-4 flex-row gap-3">
        <Card className="flex-1">
          <AppText className="font-strong text-[11px] text-mist">TASKS COMPLETE</AppText>
          <AppText className="my-1 font-strong text-[22px] text-ink">
            {week.tasksDone} / {week.tasksScheduled}
          </AppText>
          <AppText className="font-body text-[11px] text-sprout">{taskPercent}% completed</AppText>
        </Card>
        <Card className="flex-1">
          <AppText className="font-strong text-[11px] text-mist">ROUTINES</AppText>
          <AppText className="my-1 font-strong text-[22px] text-ink">
            {week.routinesDone} / {week.routinesScheduled}
          </AppText>
          <AppText className="font-body text-[11px] text-mist">finished this week</AppText>
        </Card>
      </View>

      <Card className="mb-4">
        <AppText className="font-strong text-[13px] text-ink">All-time progress</AppText>
        <AppText className="mt-1 font-body text-[13px] text-ink">
          {summary.totalTasksDone} tasks and {summary.totalRoutinesDone} routines completed
        </AppText>
        <AppText className="mt-1 font-body text-[11px] text-mist">This total only goes up.</AppText>
      </Card>

      <Card className="mb-4">
        <AppText className="mb-4 font-strong text-[13px] text-ink">Weekly activity</AppText>
        <View className="flex-row items-end justify-between px-2 pt-4" style={{ height: 120 }}>
          {summary.weekBars.map((bar) => (
            <View key={bar.date} className="items-center" accessibilityLabel={`${bar.label}: ${bar.count} completed`}>
              <AppText className="mb-1 font-body text-[10px] text-mist">{bar.count}</AppText>
              <View
                className="w-7 rounded-t-[6px]"
                style={{ height: Math.max(6, Math.round((bar.count / tallest) * 80)), backgroundColor: "#6A9A78" }}
              />
              <AppText className="mt-2 font-strong text-[11px] text-mist">{bar.label}</AppText>
            </View>
          ))}
        </View>
      </Card>

      <Card className="mb-4">
        <AppText className="mb-2 font-strong text-[13px] text-ink">Recently completed</AppText>
        {summary.recent.length === 0 ? (
          <AppText className="font-body text-[12px] text-mist">Nothing completed yet.</AppText>
        ) : (
          summary.recent.map((item, index) => (
            <View key={`${item.kind}-${item.title}-${item.date}-${index}`} className="flex-row justify-between py-1">
              <AppText className="flex-1 font-body text-[13px] text-ink">
                {item.kind === "routine" ? "Routine: " : ""}
                {item.title}
              </AppText>
              <AppText className="font-body text-[11px] text-mist">{formatLongDate(item.date)}</AppText>
            </View>
          ))
        )}
      </Card>
    </View>
  );
}
