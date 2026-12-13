import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAccounts } from '../accounts/AccountsContext';
import { verifyParentPassword } from './passwordApi';

export const childModeKey = (userId: string) => `remindme:child-mode:${userId}`;
type SavedMode = { owner: string; locked: boolean; childId: string | null; error: string | null };
type AccessState = {
  ready: boolean; locked: boolean; childId: string | null; storageError: string | null;
  enterChildMode: (childId: string) => Promise<void>;
  unlockParent: (password: string, signal?: AbortSignal) => Promise<void>;
};
const ParentAccessContext = createContext<AccessState | null>(null);

export function ParentAccessProvider({ children }: { children: ReactNode }) {
  const account = useAccounts();
  const owner = account.userId;
  const [saved, setSaved] = useState<SavedMode | null>(null);
  const currentOwner = useRef(owner);
  currentOwner.current = owner;
  const revision = useRef(0);
  const parent = !!owner && account.role !== 'independent';
  const ready = !account.loading && (!parent || saved?.owner === owner);
  const locked = parent && (!ready || saved?.locked !== false);
  const childId = parent && saved?.owner === owner ? saved.childId : null;

  useEffect(() => {
    let active = true;
    ++revision.current;
    if (!owner || account.role === 'independent') { setSaved(null); return; }
    AsyncStorage.getItem(childModeKey(owner)).then(value => {
      if (!active) return;
      // Store only a child id. Never store a password or an unlock flag.
      if (value === null) setSaved({ owner, locked: false, childId: null, error: null });
      else {
        const record: unknown = JSON.parse(value);
        if (!record || typeof record !== 'object' || !('childId' in record) || typeof record.childId !== 'string' || !record.childId) throw new Error('Invalid child mode');
        setSaved({ owner, locked: true, childId: record.childId, error: null });
      }
    }).catch(() => {
      if (active) setSaved({ owner, locked: true, childId: null, error: 'Saved child mode could not load. Enter the parent password to continue.' });
    });
    return () => { active = false; ++revision.current; };
  }, [owner, account.role]);

  async function enterChildMode(id: string) {
    if (!ready || !owner || account.role !== 'parent' || !account.children.some(child => child.id === id)) {
      throw new Error('Choose one of your child profiles.');
    }
    if (locked) {
      if (childId === id) return;
      throw new Error('Unlock the parent view before switching children.');
    }
    const version = ++revision.current;
    try { await AsyncStorage.setItem(childModeKey(owner), JSON.stringify({ childId: id })); }
    catch { throw new Error('Could not start child mode. Please try again.'); }
    if (currentOwner.current !== owner || version !== revision.current) throw new Error('The account changed. Please try again.');
    setSaved({ owner, locked: true, childId: id, error: null });
  }

  async function unlockParent(password: string, signal?: AbortSignal) {
    if (!ready || !locked || !owner || account.role !== 'parent') throw new Error('The parent account is not ready.');
    const version = ++revision.current;
    await verifyParentPassword(owner, password);
    if (signal?.aborted || currentOwner.current !== owner || version !== revision.current) throw new Error('Unlock cancelled.');
    try { await AsyncStorage.removeItem(childModeKey(owner)); }
    catch { throw new Error('Could not save the unlocked view. Please try again.'); }
    if (signal?.aborted || currentOwner.current !== owner || version !== revision.current) {
      // If navigation cancelled while storage was updating, keep the restart lock too.
      await AsyncStorage.setItem(childModeKey(owner), JSON.stringify({ childId: childId ?? '' }));
      throw new Error('Unlock cancelled.');
    }
    setSaved({ owner, locked: false, childId: null, error: null });
  }

  return <ParentAccessContext.Provider value={{ ready, locked, childId,
    storageError: saved?.owner === owner ? saved.error : null, enterChildMode, unlockParent }}>{children}</ParentAccessContext.Provider>;
}
export function useParentAccess() {
  const state = useContext(ParentAccessContext);
  if (!state) throw new Error('ParentAccessProvider is required.');
  return state;
}
