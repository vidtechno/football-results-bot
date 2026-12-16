'use client';

import { useParams } from 'next/navigation';
import { ChapterEditor } from '@/components/studio/ChapterEditor';

export default function EditChapterPage() {
  const { id } = useParams<{ id: string }>();
  return <ChapterEditor chapterId={id} />;
}
