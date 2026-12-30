import type { Metadata } from 'next';
import { ConvertView } from './view';
export const metadata: Metadata = { title: '변환' };
export default function Page() { return <main><ConvertView /></main>; }
