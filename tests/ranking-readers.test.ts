import { describe, expect, it } from 'vitest';
import { sortByReaders } from '@/lib/ranking';

describe('sortByReaders', () => {
  it('orders by readers, then views, then sales, then newest', () => {
    const works = [
      { id: 'yangi-oqilmagan', unique_readers_count: 0, view_count: 0, published_at: '2026-12-17' },
      { id: 'kop-oqilgan', unique_readers_count: 5, view_count: 1, published_at: '2026-01-01' },
      { id: 'kop-korilgan', unique_readers_count: 2, view_count: 9, published_at: '2026-02-01' },
      { id: 'kam-korilgan', unique_readers_count: 2, view_count: 3, published_at: '2026-03-01' },
      { id: 'eski-oqilmagan', unique_readers_count: 0, view_count: 0, published_at: '2026-06-01' },
    ];
    expect(sortByReaders(works).map((w) => w.id)).toEqual([
      'kop-oqilgan',
      'kop-korilgan',
      'kam-korilgan',
      'yangi-oqilmagan',
      'eski-oqilmagan',
    ]);
  });

  it('does not let a brand-new unread book outrank a book people read', () => {
    const works = [
      { id: 'yangi', unique_readers_count: 0, published_at: new Date().toISOString() },
      { id: 'oqilgan', unique_readers_count: 1, published_at: '2025-01-01' },
    ];
    expect(sortByReaders(works)[0].id).toBe('oqilgan');
  });
});
