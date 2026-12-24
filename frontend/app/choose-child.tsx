import { AppText } from '@/components/app-text';
import { useState } from 'react';
import { useParentAccess } from '../src/features/parent-access/ParentAccessProvider';
import { Redirect, router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AccountScreen } from '../src/features/accounts/AccountScreen';
import { useAccounts } from '../src/features/accounts/AccountsContext';
import { colors, fonts } from '../src/features/accounts/theme';
import { useMine } from '../src/shared/lib/dashboard';

export default function ChooseChild() {
  const { loading, userId, role } = useAccounts();
  const { children, chooseChild } = useMine();
  const { enterChildMode } = useParentAccess();
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function openChild(id: string) {
    if (busy) return;
    setBusy(true); setNotice('');
    try {
      await enterChildMode(id);
      chooseChild(id);
      router.replace({ pathname: '/child', params: { id } });
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : 'Could not open child mode.'); }
    finally { setBusy(false); }
  }
  if (loading) return <AppText>Loading…</AppText>;
  if (!userId) return <Redirect href="/login" />;
  if (role !== 'parent') return <Redirect href="/home" />;
  return <AccountScreen notice={notice} subtitle="Who's using RemindME?" footer="Child profiles use the parent's account."
    primary={{ label: 'Manage Child Profiles', onPress: () => router.push('/children') }}
    secondary={{ label: 'Back to Parent Home', onPress: () => router.replace('/home') }}>
    {children.length === 0 ? <AppText>Add a child profile to get started.</AppText> : children.map(child => (
      <Pressable key={child.id} accessibilityRole="button" accessibilityLabel={`Open ${child.name}'s dashboard`}
        disabled={busy} onPress={() => void openChild(child.id)}
        style={{ backgroundColor: 'white', borderRadius: 20, padding: 20, flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <View style={{ backgroundColor: '#E4F0DE', borderRadius: 28, width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
          <AppText style={{ color: colors.ink, fontFamily: fonts.bold, fontSize: 22 }}>{child.name.slice(0, 1)}</AppText>
        </View>
        <View><AppText style={{ color: colors.ink, fontFamily: fonts.bold, fontSize: 18 }}>{child.name}</AppText>
          <AppText style={{ color: colors.ink, fontFamily: fonts.medium }}>Open my dashboard →</AppText></View>
      </Pressable>
    ))}
  </AccountScreen>;
}
