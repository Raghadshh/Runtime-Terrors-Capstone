import { AppText } from '@/components/app-text';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { Pip } from '@/components/pip';
import { Screen } from '@/components/screen';
import { DashboardTabBar } from '@/components/tab-bar';
import type { ThemeId } from '@/lib/types';
import { themes, themeIds } from './themes';
import { useAppTheme } from './ThemeProvider';

export default function ThemeScreen() {
  const { themeId, loading, loadError, applyTheme } = useAppTheme();
  const [choice, setChoice] = useState<ThemeId>(themeId);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => { setChoice(themeId); }, [themeId]);

  async function apply() {
    if (saving || loading) return;
    setSaving(true);
    setMessage('');
    try { await applyTheme(choice); setMessage('Theme applied.'); }
    catch { setMessage('Could not save your theme. Please try again.'); }
    finally { setSaving(false); }
  }

  return <Screen bottomBar={<DashboardTabBar activeIndex={4} />}>
    <Header title="Personalize" />
    <AppText className="font-strong text-[20px] text-ink">Choose a theme</AppText>
    <AppText className="mb-6 mt-1 font-body text-[14px] text-mist">Pick colours that feel calm and comfortable.</AppText>
    <View className="flex-row flex-wrap justify-between gap-y-4">
      {themeIds.map(id => <Pressable key={id} accessibilityRole="radio" accessibilityLabel={themes[id].name}
        accessibilityState={{ selected: choice === id, disabled: loading || saving }} disabled={loading || saving}
        onPress={() => { setChoice(id); setMessage(''); }}
        style={{ width: '48%', borderWidth: choice === id ? 2 : 1, borderColor: choice === id ? themes[id].accent : '#CFD8DC', borderRadius: 20, padding: 12, backgroundColor: '#FFFFFF' }}>
        <View style={{ height: 110, alignItems: 'center', justifyContent: 'center', backgroundColor: themes[id].background, borderRadius: 14 }}>
          <Pip variant="home" themeId={id} thumbnail />
        </View>
        <AppText className="mt-3 font-strong text-[15px] text-ink">{themes[id].name}</AppText>
        <AppText className="mt-1 font-body text-[12px] text-mist">{choice === id ? 'Selected ✓' : themes[id].buddy}</AppText>
      </Pressable>)}
    </View>
    <View className="h-6" />
    {loading ? <AppText className="mb-3 font-body text-mist">Loading your theme…</AppText> : null}
    {loadError ? <AppText accessibilityRole="alert" className="mb-3 font-body text-ink">{loadError}</AppText> : null}
    {message ? <AppText accessibilityRole="alert" className="mb-3 text-center font-body text-ink">{message}</AppText> : null}
    <Button label={saving ? 'Applying…' : 'Apply Theme'} onPress={apply} disabled={loading || saving} />
    <AppText className="my-4 text-center font-body text-[12px] text-mist">You can change this anytime in Profile.</AppText>
  </Screen>;
}
