import { AppText } from '@/components/app-text';
/**
- Parent Approval Queue (Figma Screen 40)
- Allows parents to review tasks submitted by children that require photo verification.
 */
import { useRouter } from "expo-router";
import { View, Pressable, ScrollView } from "react-native";
import { Header } from "@/components/header";
import { Screen } from "@/components/screen";
import { Card } from "@/components/card";
import { useTasks } from "./TasksContext";

export default function ParentApprovalQueueScreen() {
  const router = useRouter();
  const { tasks } = useTasks();
  
  // Only consider tasks that actually require photo verification for the queue
  const photoTasks = tasks.filter((t) => t.requiresPhoto);

  const pendingTasks = photoTasks.filter((t) => t.approvalStatus === "pending");
  const recentlyReviewed = photoTasks.filter(
    (t) => t.approvalStatus === "approved" || t.approvalStatus === "changes"
  );

  return (
    <Screen>
      <Header title="Approval Queue" />
      
      <View className="mb-4 rounded-[16px] bg-[#FFF1B8] p-4">
        <AppText className="font-strong text-[16px] text-ink">
          {pendingTasks.length} {pendingTasks.length === 1 ? "task" : "tasks"} waiting for review
        </AppText>
      </View>

      <AppText className="mb-2 font-strong text-[14px] text-ink">Pending</AppText>
      <ScrollView showsVerticalScrollIndicator={false}>
        {pendingTasks.map((task) => (
          <Card key={task.id} className="mb-3 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <AppText className="font-strong text-[15px] text-ink">{task.title}</AppText>
              <AppText className="font-body text-[12px] text-mist">Pending review • {task.points} pts</AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/tasks/review/${task.id}`)}
              className="rounded-[12px] bg-[#FFF1B8] px-4 py-2"
            >
              <AppText className="font-strong text-[13px] text-ink">Review</AppText>
            </Pressable>
          </Card>
        ))}
        {pendingTasks.length === 0 ? (
          <Card className="mb-4">
            <AppText className="font-body text-[14px] text-mist">No tasks waiting for approval right now.</AppText>
          </Card>
        ) : null}

        {recentlyReviewed.length > 0 ? (
          <>
            <AppText className="mb-2 mt-4 font-strong text-[14px] text-ink">Recently reviewed</AppText>
            {recentlyReviewed.map((task) => (
              <Card key={task.id} className="mb-3 flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <AppText className="font-strong text-[15px] text-ink">{task.title}</AppText>
                  <AppText className="font-body text-[12px] text-mist">
                    {task.approvalStatus === "approved" ? "Approved" : "Needs changes"} • {task.points} pts
                  </AppText>
                </View>
                <View className="h-7 w-7 items-center justify-center rounded-full bg-[#E7F6EC]">
                  <AppText className="text-sprout font-strong">✓</AppText>
                </View>
              </Card>
            ))}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}