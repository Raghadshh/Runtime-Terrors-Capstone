import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import SettingsScreen from '../../../src/features/accounts/SettingsScreen';
import { ParentProfileScreen } from '../../../src/features/accounts/ProfileScreens';

const mockPush = jest.fn(), mockReplace = jest.fn(), mockBack = jest.fn();
const mockSave = jest.fn(), mockSignOut = jest.fn();
let mockRole = 'parent';

jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args), replace: (...args: unknown[]) => mockReplace(...args), back: () => mockBack() },
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack }),
  useLocalSearchParams: () => ({ edit: '1' }),
}));
jest.mock('../../../src/features/accounts/AccountsContext', () => ({ useAccounts: () => ({
  role: mockRole, fullName: 'Jamie Smith', preferredName: 'Jamie',
  children: [{ id: 'c1', name: 'Alex', age: 8 }], signOut: mockSignOut, saveAdultProfile: mockSave,
}) }));
jest.mock('../../../src/features/accessibility/AccessibilityProvider', () => ({
  useAccessibility: () => ({
    preferences: {
      textSize: 'standard',
      highContrast: false,
      reduceMotion: false,
      quietMode: false,
    },
    textScale: 1.0,
    loading: false,
    loadError: null,
    savePreferences: jest.fn(),
    refreshPreferences: jest.fn(),
  }),
}));
jest.mock('@/lib/dashboard', () => ({ useRemind: () => ({ syncNote: null }) }));

beforeEach(() => {
  jest.clearAllMocks();
  mockRole = 'parent';
  mockSave.mockResolvedValue(undefined);
  mockSignOut.mockResolvedValue(undefined);
});

test('settings shows the profile summary and available settings in Screen 32 sections', async () => {
  await render(<SettingsScreen />);
  expect(screen.getByText('Profile & Settings')).toBeTruthy();
  expect(screen.getByText('Jamie')).toBeTruthy();
  expect(screen.getByText('Parent / Caregiver')).toBeTruthy();
  expect(screen.getByText('Preferences')).toBeTruthy();
  expect(screen.getByText('Accessibility')).toBeTruthy();
  expect(screen.getByText('Standard text')).toBeTruthy();
  expect(screen.getByText('Cream Garden')).toBeTruthy();
  expect(screen.getByText('Family & account')).toBeTruthy();
  expect(screen.getByText('Alex')).toBeTruthy();
  expect(screen.queryByLabelText('Your name')).toBeNull();
  for (const label of ['Notifications', 'Help & support']) expect(screen.queryByText(label)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Manage profile' }));
  expect(mockPush).toHaveBeenCalledWith('/parent-profile?edit=1');
  await fireEvent.press(screen.getByRole('button', { name: 'Accessibility' }));
  expect(mockPush).toHaveBeenCalledWith('/accessibility');
  await fireEvent.press(screen.getByRole('button', { name: 'Theme' }));
  expect(mockPush).toHaveBeenCalledWith('/themes');
  await fireEvent.press(screen.getByRole('button', { name: 'Child profiles' }));
  expect(mockPush).toHaveBeenCalledWith('/children');
});

test('independent settings opens its own profile and hides child management', async () => {
  mockRole = 'independent';
  await render(<SettingsScreen />);
  expect(screen.getByText('Independent User')).toBeTruthy();
  expect(screen.queryByText('Family & account')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Child profiles' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Manage profile' }));
  expect(mockPush).toHaveBeenCalledWith('/independent-profile?edit=1');
});

test('logout redirects only after sign out succeeds and reports failures', async () => {
  mockSignOut.mockRejectedValueOnce(new Error('offline'));
  await render(<SettingsScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Log Out' }));
  await screen.findByText('Could not log out. Please try again.');
  expect(mockReplace).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Log Out' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
});

test('manage profile saves the names and returns to settings', async () => {
  await render(<ParentProfileScreen />);
  expect(screen.getByText('Manage profile')).toBeTruthy();
  expect(screen.queryByText('Theme / Personalization')).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Your name'), 'New Name');
  await fireEvent.press(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() => expect(mockSave).toHaveBeenCalledWith('New Name', 'Jamie'));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/profile'));
});