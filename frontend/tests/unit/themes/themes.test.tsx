import { Pressable, Text, View } from 'react-native';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider, useAppTheme, themeStorageKey } from '../../../src/features/themes/ThemeProvider';
import ThemeScreen from '../../../src/features/themes/ThemeScreen';
import { themes, themeIds, isThemeId } from '../../../src/features/themes/themes';
import { Pip } from '@/components/pip';
import { themeMascots } from '@assets/themeMascots';
import { illustrationXml } from '@assets/illustration';
import { TaskLandscape } from '../../../src/features/tasks/TaskLandscape';
import { SvgXml } from 'react-native-svg';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), back: jest.fn() }) }));
jest.mock('@/lib/dashboard', () => ({ useRemind: () => ({ syncNote: null }) }));
jest.mock('react-native-svg', () => ({
  ...jest.requireActual('react-native-svg'),
  __esModule: true,
  SvgXml: jest.fn(() => null),
}));

function Probe() {
  const { themeId, loading, palette, applyTheme } = useAppTheme();
  return <View>
    <Text testID="current-theme">{loading ? 'loading' : themeId}</Text>
    <View testID="accent" style={{ backgroundColor: palette.accent }} />
    <Pressable onPress={() => void applyTheme('sky')}><Text>Save sky</Text></Pressable>
    <Pip variant="home" />
  </View>;
}
const originalRead = (AsyncStorage.getItem as jest.Mock).getMockImplementation();
const originalWrite = (AsyncStorage.setItem as jest.Mock).getMockImplementation();
beforeEach(async () => {
  jest.clearAllMocks();
  (AsyncStorage.getItem as jest.Mock).mockReset().mockImplementation(originalRead);
  (AsyncStorage.setItem as jest.Mock).mockReset().mockImplementation(originalWrite);
  await AsyncStorage.clear();
});

test('uses Cream Garden for a new account and ignores invalid saved values', async () => {
  await AsyncStorage.setItem(themeStorageKey('a'), 'not-a-theme');
  await render(<ThemeProvider userId="a"><Probe /></ThemeProvider>);
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent('cream'));
  expect(SvgXml).toHaveBeenLastCalledWith(expect.objectContaining({ xml: illustrationXml.pip_home }), undefined);
});

test.each(themeIds)('restores the saved %s palette', async id => {
  await AsyncStorage.setItem(themeStorageKey('a'), id);
  await render(<ThemeProvider userId="a"><Probe /></ThemeProvider>);
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent(id));
  expect(screen.getByTestId('accent')).toHaveStyle({ backgroundColor: themes[id].accent });
  if (id !== 'cream') expect(SvgXml).toHaveBeenLastCalledWith(expect.objectContaining({ xml: themeMascots[id] }), undefined);
});

test('saves a choice and restores it after remounting', async () => {
  const view = await render(<ThemeProvider userId="a"><Probe /></ThemeProvider>);
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent('cream'));
  await fireEvent.press(screen.getByText('Save sky'));
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent('sky'));
  expect(await AsyncStorage.getItem(themeStorageKey('a'))).toBe('sky');
  await view.unmount();
  await render(<ThemeProvider userId="a"><Probe /></ThemeProvider>);
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent('sky'));
});

test('keeps different accounts separate and resets on logout', async () => {
  await AsyncStorage.setItem(themeStorageKey('a'), 'blush');
  await AsyncStorage.setItem(themeStorageKey('b'), 'sage');
  const view = await render(<ThemeProvider userId="a"><Probe /></ThemeProvider>);
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent('blush'));
  await view.rerender(<ThemeProvider userId="b"><Probe /></ThemeProvider>);
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent('sage'));
  await view.rerender(<ThemeProvider userId={null}><Probe /></ThemeProvider>);
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent('cream'));
});

test('ignores a late theme load from the previous account', async () => {
  let finish!: (value: string) => void;
  const read = jest.spyOn(AsyncStorage, 'getItem');
  read.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await AsyncStorage.setItem(themeStorageKey('b'), 'sage');
  const view = await render(<ThemeProvider userId="a"><Probe /></ThemeProvider>);
  await view.rerender(<ThemeProvider userId="b"><Probe /></ThemeProvider>);
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent('sage'));
  await act(async () => { finish('blush'); });
  expect(screen.getByTestId('current-theme')).toHaveTextContent('sage');

});

test('selecting a card previews it without changing the saved theme until Apply', async () => {
  await render(<ThemeProvider userId="a"><ThemeScreen /><Probe /></ThemeProvider>);
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent('cream'));
  await fireEvent.press(screen.getByRole('radio', { name: 'Blush Warm' }));
  expect(screen.getByRole('radio', { name: 'Blush Warm' })).toHaveProp('accessibilityState', { selected: true, disabled: false });
  expect(screen.queryByText('Theme preview')).toBeNull();
  expect(screen.queryByText('One small step at a time!')).toBeNull();
  expect(screen.getByTestId('current-theme')).toHaveTextContent('cream');
  expect(await AsyncStorage.getItem(themeStorageKey('a'))).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Apply Theme' }));
  await screen.findByText('Theme applied.');
  expect(screen.getByTestId('current-theme')).toHaveTextContent('blush');
  expect(await AsyncStorage.getItem(themeStorageKey('a'))).toBe('blush');
});

test('failed save keeps the applied theme and allows a retry', async () => {
  await render(<ThemeProvider userId="a"><ThemeScreen /><Probe /></ThemeProvider>);
  await waitFor(() => expect(screen.getByTestId('current-theme')).toHaveTextContent('cream'));
  const save = jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
  await fireEvent.press(screen.getByRole('radio', { name: 'Sky Calm' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Apply Theme' }));
  await screen.findByText('Could not save your theme. Please try again.');
  expect(screen.getByTestId('current-theme')).toHaveTextContent('cream');
  await fireEvent.press(screen.getByRole('button', { name: 'Apply Theme' }));
  await screen.findByText('Theme applied.');
  expect(screen.getByTestId('current-theme')).toHaveTextContent('sky');

});

test('failed load shows a message and still lets the user save a theme', async () => {
  const read = jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('unavailable'));
  await render(<ThemeProvider userId="a"><ThemeScreen /></ThemeProvider>);
  await screen.findByText('Your saved theme could not load. You can choose it again.');
  await fireEvent.press(screen.getByRole('radio', { name: 'Soft Sage' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Apply Theme' }));
  await screen.findByText('Theme applied.');
  expect(await AsyncStorage.getItem(themeStorageKey('a'))).toBe('sage');

});

test('unknown storage values cannot become theme ids', () => {
  for (const value of ['toString', '__proto__', 'blue', '', null, 1]) expect(isThemeId(value)).toBe(false);
});

test.each(themeIds)('the %s task mascot fits fully inside the scenery', async id => {
  await AsyncStorage.setItem(themeStorageKey('a'), id);
  await render(<ThemeProvider userId="a"><TaskLandscape /></ThemeProvider>);
  const xml = id === 'cream' ? illustrationXml.pip_home : themeMascots[id];
  await waitFor(() => expect(SvgXml).toHaveBeenLastCalledWith(expect.objectContaining({
    xml, height: 121, width: 121 * (id === 'cream' ? 105 / 108.977 : 145 / 163),
  }), undefined));
});
