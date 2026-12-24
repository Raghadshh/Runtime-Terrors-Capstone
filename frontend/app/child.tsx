import { AppText } from '@/components/app-text';
import { useCallback, useState } from 'react';
import { useParentAccess } from '../src/features/parent-access/ParentAccessProvider';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Button } from '../src/shared/components/button';
import ChildDashboardScreen from '../src/features/child-dashboard/child';
import { useAccounts } from '../src/features/accounts/AccountsContext';
import { useMine } from '../src/shared/lib/dashboard';

export default function ChildDashboard() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { loading, userId, role } = useAccounts();
  const { child, children, chooseChild } = useMine();
  const { ready, locked, childId, enterChildMode } = useParentAccess();
  const [error, setError] = useState('');
  const target = children.find(profile => profile.id === id);
  useFocusEffect(useCallback(() => {
    let active = true;
    if (ready && role === 'parent' && target && !locked) {
      void enterChildMode(target.id).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Could not open child mode.'); });
    }
    return () => { active = false; };
  }, [ready, role, target?.id, locked]));
  useFocusEffect(useCallback(() => {
    if (target && child?.id !== target.id) chooseChild(target.id);
  }, [target?.id, child?.id]));
  if (loading) return <AppText>Loading…</AppText>;
  if (!userId) return <Redirect href="/login" />;
  if (role !== 'parent') return <Redirect href="/home" />;
  if (!target) return <Redirect href="/choose-child" />;
  if (error) return <View style={{ padding: 28 }}><AppText>{error}</AppText><Button label="Back" onPress={() => { router.replace('/choose-child'); }} /></View>;
  if (!ready || !locked || childId !== target.id || child?.id !== target.id) return <AppText>Loading child…</AppText>;
  return <ChildDashboardScreen />;
}
