'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { GenreOnboardingModal } from '@/components/onboarding/GenreOnboardingModal';

export function PublicAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // 1. Reader layout: keep desktop navigation and mobile bottom navigation visible.
  const segments = pathname.split('/').filter(Boolean);
  const isReaderPage = segments[0] === 'asarlar' && segments.length >= 3;

  if (isReaderPage) {
    return (
      <div className="min-h-screen w-full bg-[#FAFAFA]">
        <div className="min-w-0 pb-20 lg:pb-0">{children}</div>
        <MobileBottomNav />
      </div>
    );
  }

  // Taqdimot sahifasi: o'zining to'liq ekranli dizayni bor
  if (pathname === '/taqdimot') {
    return <>{children}</>;
  }

  // 2. Admin Panel: /diyoration/* has its own dedicated AdminLayout
  const isAdminPage = pathname.startsWith('/diyoration');
  if (isAdminPage) {
    return <>{children}</>;
  }

  // 3. Author Studio: /muallif/* retains studio-focused navigation
  const isAuthorStudio = pathname === '/muallif' || pathname.startsWith('/muallif/');
  if (isAuthorStudio) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFAFA]">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-12">
          {children}
        </main>
        <MobileBottomNav />
      </div>
    );
  }

  // 4. Standard public shell: top bar, centred content, footer, mobile tab bar.
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA]">
      <Navbar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">{children}</main>
      <Footer />
      <MobileBottomNav />
      <GenreOnboardingModal />
    </div>
  );
}
