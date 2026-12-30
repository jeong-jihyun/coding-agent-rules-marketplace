import type { Metadata } from 'next';
import { EditView } from './view';
export const metadata: Metadata = { title: '편집' };
export default function Page() { return <main><EditView /></main>; }
