'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const SESSION_KEY = 'manbora_analytics_session';
const PING_MS = 60_000;
const AUTH_EVERY_MS = 5 * 60_000;

function sessionIdOf(): string {
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

/** Bitta brauzer = bitta tashrifchi (bir nechta tab ochilsa ham ikki marta sanalmaydi). */
function visitorIdOf(): string {
  try {
    let id = localStorage.getItem('manbora_visitor');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('manbora_visitor', id);
    }
    return id;
  } catch {
    return sessionIdOf();
  }
}

/** Jonli onlayn hisoblagich uchun: tab ko'rinib turganda daqiqada bir ping. */
function usePresence(pathname: string) {
  const lastAuth = useRef(0);
  const pathRef = useRef(pathname);
  pathRef.current = pathname;

  useEffect(() => {
    const ping = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      const auth = now - lastAuth.current > AUTH_EVERY_MS;
      if (auth) lastAuth.current = now;
      let referrerHost: string | null = null;
      try { referrerHost = document.referrer ? new URL(document.referrer).hostname : null; } catch { /* noop */ }
      fetch('/api/analytics/ping', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ sessionId: visitorIdOf(), path: pathRef.current, auth, referrerHost, deviceType: innerWidth < 640 ? 'mobile' : innerWidth < 1024 ? 'tablet' : 'desktop' }),
      }).catch(() => {});
    };
    const t = setInterval(ping, PING_MS);
    const onVis = () => { if (document.visibilityState === 'visible') ping(); };
    document.addEventListener('visibilitychange', onVis);
    (window as any).__manboraPing = ping;
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  // Sahifa almashganda darhol yangilaymiz (qaysi sahifada ekani ko'rinsin)
  useEffect(() => {
    const t = setTimeout(() => (window as any).__manboraPing?.(), 800);
    return () => clearTimeout(t);
  }, [pathname]);
}

export function AnalyticsTracker() {
  const pathname = usePathname();
  usePresence(pathname);
  useEffect(() => {
    const sessionId = sessionIdOf();
    const key = `manbora_viewed:${pathname}`;
    const SEEN_KEY = 'manbora_seen_ts';
    const shouldTouch = () => {
      try {
        const last = Number(localStorage.getItem(SEEN_KEY) || 0);
        if (Date.now() - last < 3 * 60 * 1000) return false;
        localStorage.setItem(SEEN_KEY, String(Date.now()));
        return true;
      } catch {
        return false;
      }
    };
    const send = (eventType: string) => fetch('/api/analytics/track', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ sessionId, eventType, touch: eventType === 'page_view' && shouldTouch(), path: pathname, referrerHost: document.referrer ? new URL(document.referrer).hostname : null, deviceType: innerWidth < 640 ? 'mobile' : innerWidth < 1024 ? 'tablet' : 'desktop' }),
    }).catch(() => {});
    const scheduleTracking = () => {
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        void send('page_view');
      }
    };

    let idleHandle: any;
    let timerHandle: any;
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      idleHandle = (window as any).requestIdleCallback(scheduleTracking, { timeout: 1500 });
    } else {
      timerHandle = setTimeout(scheduleTracking, 300);
    }

    return () => {
      if (idleHandle && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
        (window as any).cancelIdleCallback(idleHandle);
      }
      if (timerHandle) clearTimeout(timerHandle);
    };
  }, [pathname]);
  return null;
}
