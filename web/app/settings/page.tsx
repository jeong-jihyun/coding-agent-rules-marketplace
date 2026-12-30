import type { Metadata } from 'next';
import { SettingsView } from './view';
export const metadata: Metadata = { title: '설정' };
export default function Page() { return <main><SettingsView /></main>; }
