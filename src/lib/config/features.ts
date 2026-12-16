/**
 * Central Feature Flags configuration for Manbora Platform.
 * All feature flags are strictly typed.
 */

// In-site notifications (new chapters, purchases, payouts, moderation results) are on by
// default. Set NEXT_PUBLIC_NOTIFICATIONS_ENABLED=false to switch them off.
export const NOTIFICATIONS_ENABLED =
  process.env.NEXT_PUBLIC_NOTIFICATIONS_ENABLED !== 'false';

export function areNotificationsEnabled(): boolean {
  return NOTIFICATIONS_ENABLED;
}
