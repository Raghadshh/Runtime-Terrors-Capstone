import { useEffect, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { Screen } from '@/components/screen';
import { DashboardTabBar } from '@/components/tab-bar';
import { useAppTheme } from '../themes/ThemeProvider';
import {
  TEXT_SIZE_OPTIONS,
  type AccessibilityPreferences,
  type TextSizeOption,
} from './accessibility';
import { useAccessibility } from './AccessibilityProvider';

export default function AccessibilityScreen() {
  const { preferences, loading, loadError, savePreferences } = useAccessibility();
  const { palette } = useAppTheme();

  const [draft, setDraft] = useState<AccessibilityPreferences>(preferences);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setDraft(preferences);
  }, [preferences]);

  const trackColor = {
    false: '#D6DDD8',
    true: draft.highContrast ? palette.strong : palette.accent,
  };

  function setTextSize(textSize: TextSizeOption) {
    setDraft((prev) => ({ ...prev, textSize }));
    setStatusMessage('');
    setErrorMessage('');
  }

  async function handleSave() {
    if (saving || loading) return;
    setSaving(true);
    setStatusMessage('');
    setErrorMessage('');
    try {
      await savePreferences(draft);
      setStatusMessage('Accessibility preferences saved.');
    } catch {
      setErrorMessage('Could not save preferences. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen
      bottomBar={<DashboardTabBar activeIndex={4} />}
      footer={
        <View>
          {statusMessage ? (
            <AppText accessibilityLiveRegion="polite" className="mb-3 text-center font-body text-[14px] text-sprout">
              {statusMessage}
            </AppText>
          ) : null}
          {errorMessage ? (
            <AppText accessibilityRole="alert" className="mb-3 text-center font-body text-[14px] text-[#A23535]">
              {errorMessage}
            </AppText>
          ) : null}
          <Button
            label={saving ? 'Saving…' : 'Save preferences'}
            onPress={handleSave}
            disabled={loading || saving}
          />
          <AppText className="mt-3 text-center font-body text-[12px] text-mist">
            You can change these anytime.
          </AppText>
        </View>
      }
    >
      <Header title="Accessibility" />
      <AppText className="mb-5 mt-1 font-body text-[14px] text-mist">
        Choose what feels comfortable for you.
      </AppText>

      <View
        className="mb-4 rounded-[20px] bg-white p-4"
        style={{
          borderWidth: draft.highContrast ? 2 : 1,
          borderColor: draft.highContrast ? palette.strong : '#ECEAE2',
        }}
      >
        <AppText className="font-strong text-[16px] leading-[22px] text-ink">
          Text size
        </AppText>
        <AppText className="mt-1 font-body text-[13px] leading-[18px] text-mist">
          Standard · Large · Extra large
        </AppText>

        <View accessibilityRole="radiogroup" accessibilityLabel="Text size" className="mt-3 flex-row gap-2">
          {TEXT_SIZE_OPTIONS.map((option) => {
            const selected = draft.textSize === option.id;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: loading || saving }}
                disabled={loading || saving}
                onPress={() => setTextSize(option.id)}
                className="flex-1 items-center justify-center rounded-[14px] px-2 py-2.5"
                style={{
                  backgroundColor: selected ? palette.soft : '#F7F6F1',
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? palette.strong : '#DCE2DC',
                }}
              >
                <AppText
                  className="font-strong"
                  style={{
                    color: selected ? palette.accentText : '#24302A',
                    fontSize: Math.min(20, Math.round(option.samplePx * 0.9)),
                  }}
                >
                  {option.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ToggleRow
        title="High contrast"
        subtitle="Make text and buttons easier to see"
        value={draft.highContrast}
        disabled={loading || saving}
        strongBorder={draft.highContrast}
        borderColor={palette.strong}
        trackColor={trackColor}
        thumbColor="#FFFFFF"
        onValueChange={(value) => {
          setDraft((prev) => ({ ...prev, highContrast: value }));
          setStatusMessage('');
          setErrorMessage('');
        }}
      />

      <ToggleRow
        title="Reduce motion"
        subtitle="Use fewer animations and celebrations"
        value={draft.reduceMotion}
        disabled={loading || saving}
        strongBorder={draft.highContrast}
        borderColor={palette.strong}
        trackColor={trackColor}
        thumbColor="#FFFFFF"
        onValueChange={(value) => {
          setDraft((prev) => ({ ...prev, reduceMotion: value }));
          setStatusMessage('');
          setErrorMessage('');
        }}
      />

      <ToggleRow
        title="Quiet mode"
        subtitle="Keep encouragement sounds muted"
        value={draft.quietMode}
        disabled={loading || saving}
        strongBorder={draft.highContrast}
        borderColor={palette.strong}
        trackColor={trackColor}
        thumbColor="#FFFFFF"
        onValueChange={(value) => {
          setDraft((prev) => ({ ...prev, quietMode: value }));
          setStatusMessage('');
          setErrorMessage('');
        }}
      />

      {loading ? <AppText className="mt-2 font-body text-[13px] text-mist">Loading preferences…</AppText> : null}
      {loadError ? (
        <AppText accessibilityRole="alert" className="mt-2 font-body text-[13px] text-[#A23535]">
          {loadError}
        </AppText>
      ) : null}
    </Screen>
  );
}

function ToggleRow({
  title,
  subtitle,
  value,
  disabled,
  strongBorder,
  borderColor,
  trackColor,
  thumbColor,
  onValueChange,
}: {
  title: string;
  subtitle: string;
  value: boolean;
  disabled: boolean;
  strongBorder: boolean;
  borderColor: string;
  trackColor: { false: string; true: string };
  thumbColor: string;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View
      className="mb-3 flex-row items-center justify-between gap-3 rounded-[20px] bg-white px-4 py-3.5"
      style={{
        borderWidth: strongBorder ? 2 : 1,
        borderColor: strongBorder ? borderColor : '#ECEAE2',
      }}
    >
      <View className="flex-1">
        <AppText className="font-strong text-[16px] text-ink">{title}</AppText>
        <AppText className="mt-0.5 font-body text-[13px] text-mist">{subtitle}</AppText>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={trackColor}
        thumbColor={thumbColor}
      />
    </View>
  );
}