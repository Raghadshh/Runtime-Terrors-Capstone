import { AppState, Text } from 'react-native';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ParentAccessGuard } from '../../../src/features/parent-access/ParentAccessGuard';
import { ParentAccessProvider, childModeKey } from '../../../src/features/parent-access/ParentAccessProvider';
const mockVerify = jest.fn(), mockReplace = jest.fn(), mockChoose = jest.fn(), mockMounted = jest.fn();
function mockRedirect({ href }: any) { return <Text>{JSON.stringify(href)}</Text>; }
jest.mock('expo-router', () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
  Redirect: (props: any) => mockRedirect(props),
}));
jest.mock('../../../src/features/accounts/AccountsContext', () => ({ useAccounts: () => ({
  userId: 'p1', role: 'parent', loading: false, children: [{ id: 'c1', name: 'Alex' }],
}) }));
jest.mock('../../../src/features/parent-access/passwordApi', () => ({ verifyParentPassword: (...args: unknown[]) => mockVerify(...args) }));
jest.mock('@/lib/dashboard', () => ({ useMine: () => ({ child: { id: 'c1' }, chooseChild: mockChoose }), useRemind: () => ({ syncNote: null }) }));
jest.mock('../../../src/features/tasks/TasksContext', () => ({ useTasks: () => ({ loading: false, tasks: [{ id: 't1', childId: 'c1' }, { id: 't2', childId: 'c2' }] }) }));
jest.mock('../../../src/features/routines/RoutinesContext', () => ({ useRoutines: () => ({ loading: false, routines: [] }) }));

function ProtectedPage() { mockMounted(); return <Text>Parent controls</Text>; }
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  await AsyncStorage.setItem(childModeKey('p1'), '{"childId":"c1"}');
  mockVerify.mockResolvedValue(undefined);
});
async function open(name: string, params?: Record<string, unknown>) {
  return render(<ParentAccessProvider><ParentAccessGuard routeName={name} params={params}><ProtectedPage /></ParentAccessGuard></ParentAccessProvider>);
}
test.each(['home', 'profile', 'children', 'choose-child', 'themes', 'tasks/edit/[id]', 'tasks/approval-queue'])('does not mount parent controls on %s until verified', async route => {
  await open(route);
  await screen.findByText('Parent access');
  expect(screen.queryByText('Parent controls')).toBeNull();
  expect(mockMounted).not.toHaveBeenCalled();
});
test('wrong password stays locked; the existing correct login password opens the parent page', async () => {
  mockVerify.mockRejectedValueOnce(new Error('That password is incorrect. Try again.'));
  await open('home');
  await screen.findByText('Parent access');
  await fireEvent.changeText(screen.getByLabelText('Parent password'), 'wrong');
  await fireEvent.press(screen.getByRole('button', { name: 'Unlock Parent View' }));
  await screen.findByText('That password is incorrect. Try again.');
  expect(mockMounted).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Parent password')).toHaveProp('value', '');
  await fireEvent.changeText(screen.getByLabelText('Parent password'), 'Correct!123');
  await fireEvent.press(screen.getByRole('button', { name: 'Unlock Parent View' }));
  await screen.findByText('Parent controls');
  expect(mockVerify).toHaveBeenLastCalledWith('p1', 'Correct!123');
});
test('cancel returns to the same child without clearing the lock', async () => {
  await open('profile'); await screen.findByText('Parent access');
  await fireEvent.press(screen.getByRole('button', { name: 'Back to Child View' }));
  expect(mockReplace).toHaveBeenCalledWith({ pathname: '/child', params: { id: 'c1' } });
  expect(await AsyncStorage.getItem(childModeKey('p1'))).not.toBeNull();
  expect(mockVerify).not.toHaveBeenCalled();
});
test('empty passwords are rejected before any network request', async () => {
  await open('home'); await screen.findByText('Parent access');
  await fireEvent.press(screen.getByRole('button', { name: 'Unlock Parent View' }));
  await screen.findByText('Enter your parent account password.');
  expect(mockVerify).not.toHaveBeenCalled();
});
test('child task execution remains available', async () => {
  await open('tasks/[id]', { id: 't1', childView: '1' });
  await screen.findByText('Parent controls');
  expect(screen.queryByText('Parent access')).toBeNull();
});
test('a task link without child mode or assigned to another child stays protected', async () => {
  await open('tasks/[id]', { id: 't2', childView: '1' });
  await screen.findByText('Parent access');
  expect(mockMounted).not.toHaveBeenCalled();
});
test('restart at the initial route goes back to the child', async () => {
  await open('index');
  await waitFor(() => expect(screen.getByText(JSON.stringify({ pathname: '/child', params: { id: 'c1' } }))).toBeTruthy());
  expect(mockMounted).not.toHaveBeenCalled();
});

test('clears the entered password when the app goes into the background', async () => {
  const subscription = jest.spyOn(AppState, 'addEventListener');
  await open('home'); await screen.findByText('Parent access');
  await fireEvent.changeText(screen.getByLabelText('Parent password'), 'Do not keep this');
  const callback = subscription.mock.calls.find(call => call[0] === 'change')![1];
  await act(() => callback('background'));
  expect(screen.getByLabelText('Parent password')).toHaveProp('value', '');
  expect(mockVerify).not.toHaveBeenCalled();
  subscription.mockRestore();
});
