import type { Metadata } from 'next';
import { CheckView } from './view';
export const metadata: Metadata = { title: '점검' };
export default function Page() { return <main><CheckView /></main>; }
