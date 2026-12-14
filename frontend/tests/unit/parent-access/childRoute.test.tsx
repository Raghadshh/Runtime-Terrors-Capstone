import { Pressable, Text } from 'react-native';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ChildRoute from '../../../app/child';
import { ParentAccessProvider, useParentAccess } from '../../../src/features/parent-access/ParentAccessProvider';
const mockVerify = jest.fn(), mockChoose = jest.fn();
let mockFocused = true;
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'c1' }),
  useFocusEffect: (callback: () => void) => { require('react').useEffect(() => mockFocused ? callback() : undefined, [callback, mockFocused]); },
  router: { replace: jest.fn() }, Redirect: () => null,
}));
jest.mock('../../../src/features/accounts/AccountsContext', () => ({ useAccounts: () => ({
  userId: 'p1', role: 'parent', loading: false, children: [{ id: 'c1', name: 'Alex' }],
}) }));
jest.mock('../../../src/shared/lib/dashboard', () => ({ useMine: () => ({ child: { id: 'c1' }, children: [{ id: 'c1' }], chooseChild: mockChoose }) }));
jest.mock('../../../src/features/child-dashboard/child', () => () => null);
jest.mock('../../../src/features/parent-access/passwordApi', () => ({ verifyParentPassword: (...args: unknown[]) => mockVerify(...args) }));
function Probe() {
  const access = useParentAccess();
  return <><Text>{access.ready ? access.locked ? 'child locked' : 'parent unlocked' : 'restoring'}</Text>
    <Pressable onPress={() => void access.unlockParent('ParentPassword!')}><Text>Unlock</Text></Pressable></>;
}
test('opening a child route starts child mode, but an old inactive child route does not relock the parent', async () => {
  await AsyncStorage.clear(); mockFocused = true; mockVerify.mockResolvedValue(undefined);
  const view = await render(<ParentAccessProvider><ChildRoute /><Probe /></ParentAccessProvider>);
  await screen.findByText('child locked');
  mockFocused = false;
  await view.rerender(<ParentAccessProvider><ChildRoute /><Probe /></ParentAccessProvider>);
  await fireEvent.press(screen.getByText('Unlock'));
  await screen.findByText('parent unlocked');
  await waitFor(() => expect(mockVerify).toHaveBeenCalledTimes(1));
});
