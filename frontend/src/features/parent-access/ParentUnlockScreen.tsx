import { AppText } from '@/components/app-text';
import { useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { AppState, BackHandler, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Button } from '@/components/button';
import { FormField } from '../accounts/FormField';
import { useAccounts } from '../accounts/AccountsContext';
import { useParentAccess } from './ParentAccessProvider';

export default function ParentUnlockScreen() {
  const { childId, unlockParent, storageError } = useParentAccess();
  const { children } = useAccounts();
  const canReturn = children.some(child => child.id === childId);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const checking = useRef(false);
  const request = useRef<AbortController | null>(null);

  function cancel() {
    if (checking.current || !canReturn || !childId) return;
    request.current?.abort();
    setPassword(''); setError('');
    router.replace({ pathname: '/child', params: { id: childId } });
  }
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => { cancel(); return true; });
    return () => back.remove();
  }, [childId, canReturn]);
  useEffect(() => {
    const appState = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        setPassword(''); request.current?.abort(); request.current = null;
        checking.current = false; setBusy(false);
      }
    });
    return () => { request.current?.abort(); request.current = null; appState.remove(); };
  }, []);

  async function unlock() {
    if (checking.current) return;
    if (!password) { setError('Enter your parent account password.'); return; }
    checking.current = true; setBusy(true); setError('');
    const controller = new AbortController();
    request.current = controller;
    const entered = password;
    setPassword('');
    try { await unlockParent(entered, controller.signal); }
    catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not unlock. Please try again.');
    } finally {
      if (request.current === controller) { checking.current = false; request.current = null; setBusy(false); }
    }
  }

  return <Screen footer={<>
    <Button label={busy ? 'Checking…' : 'Unlock Parent View'} onPress={unlock} disabled={busy} />
    {canReturn ? <Button label="Back to Child View" variant="secondary" onPress={cancel} disabled={busy} /> : null}
  </>}>
    <AppText accessibilityRole="header" className="mb-4 mt-8 text-center font-strong text-[24px] text-ink">Parent access</AppText>
    <AppText className="mb-7 text-center font-body text-[16px] text-ink">Enter your login password to return to the parent view.</AppText>
    <FormField label="Parent password" placeholder="Enter your account password" value={password}
      onChangeText={value => { setPassword(value); setError(''); }} secureTextEntry autoCapitalize="none" autoCorrect={false}
      autoComplete="off" textContentType="none" editable={!busy} onSubmitEditing={unlock} />
    <AppText className="mt-3 font-body text-[13px] text-mist">An internet connection is needed to check your password.</AppText>
    {storageError ? <AppText className="mt-3 font-body text-[13px] text-ink">{storageError}</AppText> : null}
    {error ? <View className="mt-4"><AppText accessibilityRole="alert" className="font-body text-[14px] text-[#A23535]">{error}</AppText></View> : null}
  </Screen>;
}
