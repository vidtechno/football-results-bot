import { redirect } from 'next/navigation';

/** Eski admin sahifa manzillari yagona panelga yo'naltiriladi. */
export default function LegacyAdminRoute() {
  redirect('/diyoration');
}
