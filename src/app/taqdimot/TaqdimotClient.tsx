'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/** Ko'rinish maydoniga kirganda yumshoq paydo bo'lish. */
export function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`h-full transition-all duration-700 ease-out motion-reduce:transition-none ${
        shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100'
      }`}
    >
      {children}
    </div>
  );
}

/** Slaydlar navigatsiyasi: o'ngdagi nuqtalar, yuqoridagi progress, klaviatura va "keyingi" tugmasi. */
export function SlideNav({ slides }: { slides: { id: string; label: string }[] }) {
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? window.scrollY / h : 0);
      const mid = window.innerHeight / 2;
      let idx = 0;
      slides.forEach((s, i) => {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= mid) idx = i;
      });
      setActive(idx);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [slides]);

  const go = (i: number) => {
    const s = slides[Math.max(0, Math.min(slides.length - 1, i))];
    document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        go(active + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        go(active - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 h-1 bg-transparent">
        <div className="h-full bg-emerald-400 transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
      </div>
      <nav aria-label="Slaydlar" className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => go(i)}
            aria-label={s.label}
            aria-current={i === active ? 'step' : undefined}
            className="group flex items-center justify-end gap-3"
          >
            <span className="rounded-md bg-stone-900/80 px-2 py-0.5 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
              {s.label}
            </span>
            <span
              className={`block rounded-full border transition-all ${
                i === active ? 'h-3 w-3 border-emerald-400 bg-emerald-400' : 'h-2.5 w-2.5 border-stone-400 bg-white/60'
              }`}
            />
          </button>
        ))}
      </nav>
      <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full bg-stone-900/85 py-1.5 pl-4 pr-1.5 text-sm text-white shadow-xl backdrop-blur">
        <span className="font-semibold tabular-nums">
          {active + 1} / {slides.length}
        </span>
        <span className="hidden text-white/60 sm:inline">{slides[active]?.label}</span>
        {active < slides.length - 1 ? (
          <button
            type="button"
            onClick={() => go(active + 1)}
            className="flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1.5 font-bold text-emerald-950 hover:bg-emerald-400"
          >
            Keyingi <ChevronDown className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => go(0)}
            className="rounded-full bg-white/15 px-3 py-1.5 font-bold hover:bg-white/25"
          >
            Boshiga
          </button>
        )}
      </div>
    </>
  );
}
