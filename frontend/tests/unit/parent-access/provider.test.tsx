import { act, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ParentAccessProvider, useParentAccess, childModeKey } from '../../../src/features/parent-access/ParentAccessProvider';
const mockVerify = jest.fn();
let mockAccount = { userId: 'p1', role: 'parent', loading: false, children: [{ id: 'c1' }, { id: 'c2' }] };
jest.mock('../../../src/features/accounts/AccountsContext', () => ({ useAccounts: () => mockAccount }));
jest.mock('../../../src/features/parent-access/passwordApi', () => ({ verifyParentPassword: (...args: unknown[]) => mockVerify(...args) }));
const originalRead = (AsyncStorage.getItem as jest.Mock).getMockImplementation();
const originalWrite = (AsyncStorage.setItem as jest.Mock).getMockImplementation();
const originalRemove = (AsyncStorage.removeItem as jest.Mock).getMockImplementation();
beforeEach(async () => {
  jest.clearAllMocks();
  (AsyncStorage.getItem as jest.Mock).mockReset().mockImplementation(originalRead);
  (AsyncStorage.setItem as jest.Mock).mockReset().mockImplementation(originalWrite);
  (AsyncStorage.removeItem as jest.Mock).mockReset().mockImplementation(originalRemove);
  await AsyncStorage.clear(); mockVerify.mockResolvedValue(undefined);
  mockAccount = { userId: 'p1', role: 'parent', loading: false, children: [{ id: 'c1' }, { id: 'c2' }] };
});
async function open() {
  const hook = await renderHook(useParentAccess, { wrapper: ParentAccessProvider });
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  return hook;
}
test('opening a child persists only the child id and reopening keeps the parent locked', async () => {
  const first = await open();
  expect(first.result.current.locked).toBe(false);
  await act(async () => first.result.current.enterChildMode('c1'));
  expect(first.result.current.locked).toBe(true);
  expect(await AsyncStorage.getItem(childModeKey('p1'))).toBe('{"childId":"c1"}');
  await first.unmount();
  const second = await open();
  expect(second.result.current).toMatchObject({ locked: true, childId: 'c1' });
});
test('wrong password leaves child mode locked and persisted', async () => {
  const { result } = await open();
  await act(async () => result.current.enterChildMode('c1'));
  mockVerify.mockRejectedValueOnce(new Error('Incorrect password'));
  await act(async () => { await expect(result.current.unlockParent('wrong')).rejects.toThrow('Incorrect'); });
  expect(result.current.locked).toBe(true);
  expect(await AsyncStorage.getItem(childModeKey('p1'))).not.toBeNull();
});
test('correct password unlocks and clears saved child mode without storing the password', async () => {
  const { result } = await open();
  await act(async () => result.current.enterChildMode('c1'));
  await act(async () => result.current.unlockParent('Secret!123'));
  expect(mockVerify).toHaveBeenCalledWith('p1', 'Secret!123');
  expect(result.current).toMatchObject({ locked: false, childId: null });
  expect(await AsyncStorage.getItem(childModeKey('p1'))).toBeNull();
  expect(JSON.stringify((AsyncStorage.setItem as jest.Mock).mock.calls)).not.toContain('Secret!123');
});
test('cannot open a different child while locked', async () => {
  const { result } = await open();
  await act(async () => result.current.enterChildMode('c1'));
  await expect(result.current.enterChildMode('c2')).rejects.toThrow('Unlock');
  expect(result.current.childId).toBe('c1');
});
test('a failed save prevents handing the device to a child', async () => {
  const { result } = await open();
  (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('disk full'));
  await expect(result.current.enterChildMode('c1')).rejects.toThrow('Could not start child mode');
  expect(result.current.childId).toBeNull();
});
test.each(['read failure', 'corrupt record'])('fails closed on %s', async reason => {
  if (reason === 'read failure') (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('disk'));
  else await AsyncStorage.setItem(childModeKey('p1'), 'not json');
  const { result } = await open();
  expect(result.current.locked).toBe(true);
  expect(result.current.storageError).toBeTruthy();
});
test('does not unlock if clearing persisted child mode fails', async () => {
  const { result } = await open();
  await act(async () => result.current.enterChildMode('c1'));
  (AsyncStorage.removeItem as jest.Mock).mockRejectedValueOnce(new Error('disk full'));
  await act(async () => { await expect(result.current.unlockParent('password')).rejects.toThrow('save the unlocked'); });
  expect(result.current.locked).toBe(true);
});
test('a cancelled check cannot unlock later', async () => {
  let finish!: () => void;
  const { result } = await open();
  await act(async () => result.current.enterChildMode('c1'));
  mockVerify.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
  const controller = new AbortController();
  const request = result.current.unlockParent('password', controller.signal);
  controller.abort();
  await act(async () => { finish(); await expect(request).rejects.toThrow('cancelled'); });
  expect(result.current.locked).toBe(true);
  expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
});
test('late verification cannot unlock a different account', async () => {
  let finish!: () => void;
  const hook = await open();
  await act(async () => hook.result.current.enterChildMode('c1'));
  mockVerify.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
  const request = hook.result.current.unlockParent('password');
  mockAccount = { ...mockAccount, userId: 'p2' };
  await hook.rerender({});
  await act(async () => { finish(); await expect(request).rejects.toThrow('cancelled'); });
  expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(childModeKey('p1'))).not.toBeNull();
});
test('independent users have no parent lock', async () => {
  mockAccount = { ...mockAccount, role: 'independent' };
  const { result } = await open();
  expect(result.current.locked).toBe(false);
  await expect(result.current.enterChildMode('c1')).rejects.toThrow('Choose one');
});

test('a missing role during profile loading does not bypass a saved child lock', async () => {
  await AsyncStorage.setItem(childModeKey('p1'), '{"childId":"c1"}');
  mockAccount = { ...mockAccount, role: '' };
  const { result } = await open();
  expect(result.current.locked).toBe(true);
});

test('cancelling during the storage update restores the restart lock', async () => {
  const { result } = await open();
  await act(async () => result.current.enterChildMode('c1'));
  const controller = new AbortController();
  (AsyncStorage.removeItem as jest.Mock).mockImplementationOnce(async key => {
    await originalRemove!(key); controller.abort();
  });
  await act(async () => { await expect(result.current.unlockParent('password', controller.signal)).rejects.toThrow('cancelled'); });
  expect(result.current.locked).toBe(true);
  expect(await AsyncStorage.getItem(childModeKey('p1'))).toBe('{"childId":"c1"}');
});
