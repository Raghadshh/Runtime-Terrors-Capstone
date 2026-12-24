import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useAccounts } from './AccountsContext';
import { useAccessibility } from '../accessibility/AccessibilityProvider';
import { formatAccessibilitySummary } from '../accessibility/accessibility';
import { useAppTheme } from '../themes/ThemeProvider';
import { themes } from '../themes/themes';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { ProfileIcon } from '@/components/icons';
import { Screen } from '@/components/screen';
import { DashboardTabBar } from '@/components/tab-bar';

export default function SettingsScreen() {
  const { fullName, preferredName, role, children, signOut } = useAccounts();
  const { preferences: accessibilityPrefs } = useAccessibility();
  const { palette, themeId } = useAppTheme();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const parent = role === 'parent';

  function manageProfile() {
    router.push(parent ? '/parent-profile?edit=1' : '/independent-profile?edit=1');
  }
  async function logOut() {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await signOut(); router.replace('/'); }
    catch { setError('Could not log out. Please try again.'); }
    finally { setBusy(false); }
  }

  return (
    <Screen
      bottomBar={<DashboardTabBar activeIndex={4} />}
      footer={<Button label={busy ? 'Logging out…' : 'Log Out'} variant="secondary" disabled={busy} onPress={logOut} />}
    >
      <Header title="Profile & Settings" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Manage profile"
        onPress={manageProfile}
        className="mb-6 mt-2 flex-row items-center gap-4 rounded-[20px] p-4"
        style={{ backgroundColor: palette.soft }}
      >
        <View className="h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: palette.accent }}>
          <ProfileIcon color="#FFFFFF" size={36} />
        </View>
        <View className="flex-1">
          <AppText className="font-strong text-[19px] text-ink">{preferredName || fullName}</AppText>
          <AppText className="mt-1 font-body text-[13px] text-ink">{parent ? 'Parent / Caregiver' : 'Independent User'}</AppText>
          <AppText className="mt-1 font-strong text-[12px] text-sprout">Manage profile</AppText>
        </View>
      </Pressable>

      <AppText className="mb-2 font-strong text-[14px] text-ink">Preferences</AppText>
      <SettingsRow
        icon="Aa"
        title="Accessibility"
        detail={formatAccessibilitySummary(accessibilityPrefs)}
        onPress={() => router.push('/accessibility')}
      />
      <SettingsRow icon="◐" title="Theme" detail={themes[themeId].name} onPress={() => router.push('/themes')} />

      {parent ? (
        <>
          <AppText className="mb-2 mt-6 font-strong text-[14px] text-ink">Family & account</AppText>
          <SettingsRow
            icon="P"
            title="Child profiles"
            detail={children.length ? children.map((child) => child.name).join(', ') : 'Add and manage child profiles'}
            onPress={() => router.push('/children')}
          />
        </>
      ) : null}

      {error ? <AppText accessibilityRole="alert" className="mt-4 font-body text-[14px] text-[#A23535]">{error}</AppText> : null}
    </Screen>
  );
}

function SettingsRow({ icon, title, detail, onPress }: { icon: string; title: string; detail: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      className="min-h-[66px] flex-row items-center gap-3 rounded-[16px] bg-white p-3"
    >
      <View className="h-9 w-9 items-center justify-center rounded-full bg-[#DDECF4]">
        <AppText className="font-strong text-[14px] text-ink">{icon}</AppText>
      </View>
      <View className="flex-1">
        <AppText className="font-strong text-[14px] text-ink">{title}</AppText>
        <AppText className="mt-1 font-body text-[12px] text-mist">{detail}</AppText>
      </View>
      <AppText className="font-body text-[24px] text-ink">›</AppText>
    </Pressable>
  );
}