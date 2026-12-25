import '../global.css';
import { useFonts, Nunito_500Medium, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { Stack } from 'expo-router';
import { ParentAccessProvider, useParentAccess } from '../src/features/parent-access/ParentAccessProvider';
import { ParentAccessGuard } from '../src/features/parent-access/ParentAccessGuard';
import { DashboardProvider } from '../src/shared/lib/dashboard';
import { ThemeProvider } from '../src/features/themes/ThemeProvider';
import { AccountsProvider, useAccounts } from '../src/features/accounts/AccountsContext';
import { RoutinesProvider } from '../src/features/routines/RoutinesContext';
import { TasksProvider } from '../src/features/tasks/TasksContext';
import { ReminderSync } from '../src/features/tasks/ReminderSync';
import { AccessibilityProvider } from '../src/features/accessibility/AccessibilityProvider';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Nunito_500Medium, Nunito_700Bold, Nunito_800ExtraBold });
  if (!fontsLoaded) return null;

  return (
    <AccountsProvider>
      <AccountTheme>
        <TasksProvider>
          <RoutinesProvider>
            <DashboardProvider>
              <ReminderSync />
              <AppStack />
            </DashboardProvider>
          </RoutinesProvider>
        </TasksProvider>
      </AccountTheme>
    </AccountsProvider>
  );
}

function AccountTheme({ children }: { children: React.ReactNode }) {
  const { userId } = useAccounts();
  return (
    <AccessibilityProvider userId={userId}>
      <ThemeProvider userId={userId}>
        <ParentAccessProvider>{children}</ParentAccessProvider>
      </ThemeProvider>
    </AccessibilityProvider>
  );
}

function AppStack() {
  const { locked } = useParentAccess();
  return (
    <Stack
      screenOptions={{ headerShown: false, gestureEnabled: !locked }}
      screenLayout={({ children, route }) => (
        <ParentAccessGuard routeName={route.name} params={route.params as Record<string, unknown> | undefined}>
          {children}
        </ParentAccessGuard>
      )}
    />
  );
}