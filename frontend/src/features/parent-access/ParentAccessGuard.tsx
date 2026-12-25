import { AppText } from '@/components/app-text';
import { useEffect, type ReactNode } from 'react';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useMine } from '@/lib/dashboard';
import { useTasks } from '../tasks/TasksContext';
import { useRoutines } from '../routines/RoutinesContext';
import { useAccounts } from '../accounts/AccountsContext';
import { useAppTheme } from '../themes/ThemeProvider';
import { useParentAccess } from './ParentAccessProvider';
import { childRouteAllowed, type ChildRouteParams } from './childAccessRules';
import ParentUnlockScreen from './ParentUnlockScreen';

export function ParentAccessGuard({ children, routeName, params }: { children: ReactNode; routeName: string; params?: ChildRouteParams }) {
  const { ready, locked, childId } = useParentAccess();
  const account = useAccounts();
  const { child, chooseChild } = useMine();
  const tasks = useTasks();
  const routines = useRoutines();
  const { palette } = useAppTheme();
  const validChild = account.children.some(profile => profile.id === childId);
  useEffect(() => {
    if (ready && locked && childId && validChild && child?.id !== childId) chooseChild(childId);
  }, [ready, locked, childId, validChild, child?.id]);
  function waiting() { return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: palette.background }}><ActivityIndicator /><AppText>Loading…</AppText></View>; }
  if (!ready) return waiting();
  if (!locked) return <>{children}</>;
  if (!childId || !validChild) return <ParentUnlockScreen />;
  if (routeName === 'index') return <Redirect href={{ pathname: '/child', params: { id: childId } }} />;
  if (child?.id !== childId) return waiting();
  if ((routeName.startsWith('tasks/') && tasks.loading) || (routeName.startsWith('routines/') && routines.loading)) return waiting();
  if (childRouteAllowed(routeName, params, childId, tasks.tasks, routines.routines)) return <>{children}</>;
  return <ParentUnlockScreen />;
}
