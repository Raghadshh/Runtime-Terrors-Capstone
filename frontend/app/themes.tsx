import ThemeScreen from '../src/features/themes/ThemeScreen';
import { SignedInOnly } from '../src/features/tasks/SignedInOnly';
export default function Themes() { return <SignedInOnly><ThemeScreen /></SignedInOnly>; }
