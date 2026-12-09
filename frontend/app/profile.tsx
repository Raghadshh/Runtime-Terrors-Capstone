import SettingsScreen from '../src/features/accounts/SettingsScreen';
import { SignedInOnly } from '../src/features/tasks/SignedInOnly';

export default function Profile() {
  return <SignedInOnly><SettingsScreen /></SignedInOnly>;
}
