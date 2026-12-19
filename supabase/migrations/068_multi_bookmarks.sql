-- 068: Bitta kitobda bir nechta xatcho'p (har bir sahifaga bittadan).
alter table public.reading_bookmarks drop constraint if exists uq_reading_bookmarks_user_work;
create unique index if not exists uq_reading_bookmarks_user_page
  on public.reading_bookmarks (user_id, chapter_id, page_number);
create index if not exists idx_annotations_user_work
  on public.reading_annotations (user_id, work_id, updated_at desc);
