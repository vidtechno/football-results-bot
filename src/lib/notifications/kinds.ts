/**
 * Adminlarga yuboriladigan xizmat xabarlari (moderatsiya, pul yechish, murojaatlar).
 * Ular shaxsiy qo‘ng‘iroqchada ko‘rinmaydi — faqat admin panelda chiqadi.
 */
export const ADMIN_NOTIFICATION_TYPE = 'moderation';

export function isAdminNotification(item: { type?: string | null } | null | undefined): boolean {
  return item?.type === ADMIN_NOTIFICATION_TYPE;
}
