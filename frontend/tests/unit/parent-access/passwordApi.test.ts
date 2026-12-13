import { verifyParentPassword } from '../../../src/features/parent-access/passwordApi';
import { createClient } from '@supabase/supabase-js';
const mockUser = jest.fn(), mockPassword = jest.fn(), mockSignOut = jest.fn();
jest.mock('../../../src/features/accounts/supabase', () => ({ requireSupabase: () => ({ auth: { getUser: (...args: unknown[]) => mockUser(...args) } }) }));
jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn(() => ({ auth: {
  signInWithPassword: (...args: unknown[]) => mockPassword(...args), signOut: (...args: unknown[]) => mockSignOut(...args),
} })) }));
const oldUrl = process.env.EXPO_PUBLIC_SUPABASE_URL, oldKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
beforeEach(() => {
  jest.clearAllMocks();
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'test-key';
  mockUser.mockResolvedValue({ data: { user: { id: 'p1', email: 'parent@example.com' } }, error: null });
  mockPassword.mockResolvedValue({ data: { user: { id: 'p1' } }, error: null });
  mockSignOut.mockResolvedValue({ error: null });
});
afterAll(() => {
  if (oldUrl === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_URL; else process.env.EXPO_PUBLIC_SUPABASE_URL = oldUrl;
  if (oldKey === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY; else process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = oldKey;
});
test('checks the current account password using a separate nonpersistent auth client', async () => {
  await verifyParentPassword('p1', 'Actual password!');
  expect(mockPassword).toHaveBeenCalledWith({ email: 'parent@example.com', password: 'Actual password!' });
  expect(createClient).toHaveBeenCalledWith('https://example.supabase.co', 'test-key', expect.objectContaining({
    auth: expect.objectContaining({ persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }),
  }));
  expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
});
test('rejects a wrong password and cleans up only the verification session', async () => {
  mockPassword.mockResolvedValue({ data: { user: null }, error: { code: 'invalid_credentials' } });
  await expect(verifyParentPassword('p1', 'wrong')).rejects.toThrow('incorrect');
  expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
});
test('requires a verified matching signed-in user before checking a password', async () => {
  mockUser.mockResolvedValue({ data: { user: { id: 'other', email: 'other@example.com' } }, error: null });
  await expect(verifyParentPassword('p1', 'password')).rejects.toThrow('verify your account');
  expect(mockPassword).not.toHaveBeenCalled();
});
test('fails closed on network failure', async () => {
  mockPassword.mockResolvedValue({ data: { user: null }, error: { code: 'network_error' } });
  await expect(verifyParentPassword('p1', 'password')).rejects.toThrow('connection');
});
test('rejects an unexpected identity from password verification', async () => {
  mockPassword.mockResolvedValue({ data: { user: { id: 'other' } }, error: null });
  await expect(verifyParentPassword('p1', 'password')).rejects.toThrow('verify the parent');
});
test('does not send an empty password', async () => {
  await expect(verifyParentPassword('p1', '')).rejects.toThrow('Enter your parent');
  expect(mockPassword).not.toHaveBeenCalled();
});
