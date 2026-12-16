'use client';

import { useParams } from 'next/navigation';
import { ChapterEditor } from '@/components/studio/ChapterEditor';

export default function NewChapterPage() {
  const { id } = useParams<{ id: string }>();
  return <ChapterEditor workId={id} />;
}
