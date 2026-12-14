import { createClient } from '@supabase/supabase-js';
import { requireSupabase } from '../accounts/supabase';

// Check the current parent's password without replacing the app's signed-in session.
export async function verifyParentPassword(userId: string, password: string): Promise<void> {
  if (!password) throw new Error('Enter your parent account password.');
  const current = requireSupabase();
  const { data, error } = await current.auth.getUser();
  if (error || data.user?.id !== userId || !data.user.email) {
    throw new Error('Could not verify your account. Check your connection and try again.');
  }
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Supabase is not configured.');
  const verifier = createClient(url, key, { auth: {
    persistSession: false, autoRefreshToken: false, detectSessionInUrl: false,
    storageKey: 'remindme-parent-password-check',
  } });
  try {
    const result = await verifier.auth.signInWithPassword({ email: data.user.email, password });
    if (result.error) {
      if (result.error.code === 'invalid_credentials') throw new Error('That password is incorrect. Try again.');
      throw new Error('Could not check the password. Check your connection and try again.');
    }
    if (result.data.user?.id !== userId) throw new Error('Could not verify the parent account.');
  } finally {
    // Revoke only the temporary verification session, never the parent's main session.
    await verifier.auth.signOut({ scope: 'local' }).catch(() => undefined);
  }
}
