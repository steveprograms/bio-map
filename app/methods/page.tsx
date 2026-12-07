// The /methods page. Reads the measure list at build time, so the data table matches the deployed data.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import MethodsContent from '@/components/methods/MethodsContent';
import type { Measure } from '@/components/map/config';

export const metadata: Metadata = {
  title: 'Methods · Environment–Health Explorer',
  description: 'How the county data were put together, how the statistics work, and their limitations.',
};

export default function MethodsPage() {
  const measures = JSON.parse(readFileSync(join(process.cwd(), 'public/data/measures.json'), 'utf8')) as Measure[];
  return <MethodsContent measures={measures} />;
}
