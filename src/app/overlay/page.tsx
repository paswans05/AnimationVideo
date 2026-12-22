import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Film, Layers, Sparkles } from 'lucide-react';

export default function OverlayPage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#FFFDF7] text-zinc-950">
      {/* Header (Fixed at top) */}
      <header className="fixed inset-x-0 top-0 z-40 border-b-2 border-zinc-900 bg-[#FFFDF7]/95 backdrop-blur">
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <div className="flex items-center">
            <Link href="/" className="inline-flex items-center text-xl font-extrabold tracking-tight text-zinc-950 sm:text-2xl">
              <span>
                Animation<span className="text-amber-500">Video</span>
              </span>
            </Link>
          </div>

          <nav className="order-3 flex w-full items-center justify-center gap-2 md:order-2 md:w-auto lg:absolute lg:left-1/2 lg:-translate-x-1/2">
            <Link
              href="/"
              className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-white px-3 font-mono text-xs font-bold uppercase text-zinc-950 shadow-[2px_2px_0px_0px_#18181B] transition hover:bg-amber-100 sm:h-9 sm:flex-none sm:px-3.5"
            >
              Studio
            </Link>
            <Link
              href="/clips"
              className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-white px-3 font-mono text-xs font-bold uppercase text-zinc-950 shadow-[2px_2px_0px_0px_#18181B] transition hover:bg-amber-100 sm:h-9 sm:flex-none sm:px-3.5"
            >
              Clips
            </Link>
            <Link
              href="/overlay"
              className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-amber-300 px-3 font-mono text-xs font-bold uppercase text-zinc-950 shadow-[2px_2px_0px_0px_#18181B] sm:h-9 sm:flex-none sm:px-3.5"
            >
              OBS Overlay
            </Link>
          </nav>

          <div className="order-2 flex items-center justify-end md:order-3">
            <a
              href="https://github.com/paswans05/AnimationVideo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-white px-2.5 font-mono text-[11px] font-bold text-zinc-900 shadow-[2px_2px_0px_0px_#18181B] transition hover:bg-amber-100 sm:h-9 sm:px-3 sm:text-xs"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <span>GitHub</span>
              <span className="text-amber-500">★</span>
            </a>
          </div>
        </div>
      </header>

      {/* Coming Soon Card */}
      <main className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center px-4 pb-20 pt-36 text-center sm:px-6 md:pt-32">
        <div className="w-full rounded-xl border-2 border-zinc-900 bg-white p-8 shadow-[6px_6px_0px_0px_#18181B] sm:p-12">
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-lg border-2 border-zinc-900 bg-amber-300 px-3 py-1 font-mono text-xs font-bold uppercase text-zinc-950">
            <Sparkles className="h-3.5 w-3.5" />
            Coming Soon
          </div>

          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border-2 border-zinc-900 bg-amber-100 shadow-[3px_3px_0px_0px_#18181B]">
            <Layers className="h-7 w-7 text-zinc-950" />
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl">
            OBS Overlay Studio
          </h1>
          <p className="mx-auto mt-3 max-w-md font-mono text-sm text-zinc-600">
            Custom captions, kinetic text overlays, HUD badges, and transparent motion graphics layers — launching soon.
          </p>

          <div className="mt-8 flex justify-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg border-2 border-zinc-900 bg-amber-400 px-5 py-2.5 text-sm font-bold text-zinc-950 shadow-[3px_3px_0px_0px_#18181B] transition hover:-translate-x-[1px] hover:-translate-y-[1px] hover:bg-amber-300 hover:shadow-[4px_4px_0px_0px_#18181B]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Studio
            </Link>
          </div>
        </div>
      </main>
      {/* Footer */}
      <footer className="mt-auto border-t-2 border-zinc-900 bg-[#FFFDF7]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 font-mono text-xs font-bold text-zinc-800 sm:px-6">
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/" className="inline-flex items-center gap-1.5 transition hover:text-amber-600">
              <Film className="h-4 w-4" />
              <span>Studio</span>
            </Link>
            <Link href="/overlay" className="inline-flex items-center gap-1.5 transition hover:text-amber-600">
              <Sparkles className="h-4 w-4" />
              <span>OBS Overlay</span>
            </Link>
            <a
              href="https://github.com/paswans05/AnimationVideo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition hover:text-amber-600"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <span>GitHub</span>
            </a>
            <a
              href="https://github.com/paswans05/AnimationVideo/blob/main/CHANGELOG.md"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition hover:text-amber-600"
            >
              <Clock className="h-4 w-4" />
              <span>Changelog</span>
            </a>
          </div>
          <span className="text-[11px] font-medium text-zinc-600">
            © 2026 AnimationVideo · MIT License (Sanjay Paswan)
          </span>
        </div>
      </footer>
    </div>
  );
}
