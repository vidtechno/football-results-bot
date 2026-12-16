/** Pure, client-safe access helpers. */
export function isWorkFullyFree(work: { access_type?: string | null } | null | undefined): boolean {
  return work?.access_type === 'free';
}
