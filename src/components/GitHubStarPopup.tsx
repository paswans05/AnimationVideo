'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Star, X } from 'lucide-react';

export type PopupLang = 'en' | 'hi';

export interface StarPopupTranslation {
  label: string;
  flag: string;
  title: string;
  paragraph1: string;
  paragraph2: string;
  starBtn: string;
  laterBtn: string;
}

export const STAR_POPUP_TRANSLATIONS: Record<PopupLang, StarPopupTranslation> = {
  hi: {
    label: 'हिंदी',
    flag: '🇮🇳',
    title: 'कुछ भी सच में मुफ्त नहीं होता! ❤️',
    paragraph1:
      'हमने इस प्रोजेक्ट को बहुत मेहनत और लगन से बनाया है और इसे सभी के लिए मुफ्त और ओपन-सोर्स रखा है।',
    paragraph2:
      'अगर आपको यह प्रोजेक्ट उपयोगी लगता है, तो कृपया हमें GitHub पर एक ⭐ Star जरूर दें। आपका छोटा-सा सहयोग हमें इसे और बेहतर बनाने की प्रेरणा देता है!',
    starBtn: '⭐ GitHub पर Star करें',
    laterBtn: 'बाद में',
  },
  en: {
    label: 'English',
    flag: '🇬🇧',
    title: 'Nothing is truly free! ❤️',
    paragraph1:
      'We built this project with passion and made it free and open-source for everyone.',
    paragraph2:
      'If you find it useful, please consider giving us a ⭐ GitHub Star. Your support motivates us to keep building and improving!',
    starBtn: '⭐ Star on GitHub',
    laterBtn: 'Maybe Later',
  },
};

const STORAGE_LANG_KEY = 'animationvideo_star_popup_lang';
const STORAGE_STARRED_KEY = 'animationvideo_star_popup_starred';
const STORAGE_DISMISSED_KEY = 'animationvideo_star_popup_dismissed_at';
const DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const GITHUB_REPO_URL = 'https://github.com/paswans05/AnimationVideo';

export default function GitHubStarPopup() {
  const [visible, setVisible] = useState(false);
  const [lang, setLang] = useState<PopupLang>('hi');

  const backdropRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const starsRef = useRef<HTMLDivElement | null>(null);
  const isClosingRef = useRef(false);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(STORAGE_LANG_KEY);
      if (savedLang === 'en' || savedLang === 'hi') {
        setLang(savedLang);
      }

      if (localStorage.getItem(STORAGE_STARRED_KEY) === '1') {
        return;
      }

      const dismissedAt = Number(localStorage.getItem(STORAGE_DISMISSED_KEY) || '0');
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_COOLDOWN_MS) {
        return;
      }

      const timer = window.setTimeout(() => {
        setVisible(true);
      }, 2800);

      return () => window.clearTimeout(timer);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    isClosingRef.current = false;

    const ctx = gsap.context(() => {
      if (backdropRef.current) {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.28, ease: 'power2.out' }
        );
      }
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0, y: 28, scale: 0.94 },
          { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.4)' }
        );
      }
      if (starsRef.current) {
        const items = starsRef.current.querySelectorAll('.floating-star');
        items.forEach((el, idx) => {
          gsap.to(el, {
            y: -6 - (idx % 2) * 3,
            rotation: idx % 2 === 0 ? 12 : -12,
            scale: 1.12,
            duration: 1.4 + idx * 0.25,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: idx * 0.2,
          });
        });
      }
    });

    return () => ctx.revert();
  }, [visible]);

  const handleLanguageChange = (nextLang: PopupLang) => {
    setLang(nextLang);
    try {
      localStorage.setItem(STORAGE_LANG_KEY, nextLang);
    } catch {
      // ignore
    }
  };

  const closeWithAnimation = (onDone?: () => void) => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    const tl = gsap.timeline({
      onComplete: () => {
        setVisible(false);
        onDone?.();
      },
    });

    if (cardRef.current) {
      tl.to(cardRef.current, {
        opacity: 0,
        y: 18,
        scale: 0.95,
        duration: 0.22,
        ease: 'power2.in',
      });
    }
    if (backdropRef.current) {
      tl.to(backdropRef.current, { opacity: 0, duration: 0.2, ease: 'power2.in' }, '<');
    }
  };

  const handleMaybeLater = () => {
    try {
      localStorage.setItem(STORAGE_DISMISSED_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    closeWithAnimation();
  };

  const handleStarClick = () => {
    try {
      localStorage.setItem(STORAGE_STARRED_KEY, '1');
    } catch {
      // ignore
    }
    window.open(GITHUB_REPO_URL, '_blank', 'noopener,noreferrer');
    closeWithAnimation();
  };

  if (!visible) return null;

  const t = STAR_POPUP_TRANSLATIONS[lang];

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="github-star-popup-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
    >
      <div
        ref={cardRef}
        className="relative w-full max-w-md overflow-hidden rounded-xl border-2 border-zinc-900 bg-[#FFFDF7] p-5 text-zinc-950 shadow-[6px_6px_0px_0px_#18181B] sm:p-6"
      >
        {/* Top Row: Language Switcher (Hindi first) + Close */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <div
            className="inline-flex items-center rounded-lg border-2 border-zinc-900 bg-white p-1 shadow-[2px_2px_0px_0px_#18181B]"
            role="group"
            aria-label="Language selector"
          >
            {(['hi', 'en'] as PopupLang[]).map((code) => {
              const active = lang === code;
              const item = STAR_POPUP_TRANSLATIONS[code];
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLanguageChange(code)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-xs font-bold transition ${
                    active
                      ? 'border border-zinc-900 bg-amber-300 text-zinc-950'
                      : 'border border-transparent text-zinc-700 hover:bg-amber-100'
                  }`}
                >
                  <span aria-hidden="true">{item.flag}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleMaybeLater}
            aria-label="Close popup"
            className="rounded-md border-2 border-zinc-900 bg-white p-1 text-zinc-900 transition hover:bg-amber-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* GitHub Star Hero Badge with Subtle Animated Stars */}
        <div ref={starsRef} className="relative mb-4 flex items-center justify-center py-2">
          <Star className="floating-star absolute left-10 top-1 h-4 w-4 fill-amber-300 text-zinc-900 opacity-85" />
          <Star className="floating-star absolute right-12 top-2 h-3.5 w-3.5 fill-amber-400 text-zinc-900 opacity-80" />
          <Star className="floating-star absolute bottom-0 left-16 h-3 w-3 fill-amber-200 text-zinc-900 opacity-75" />

          <div className="relative flex h-14 w-14 items-center justify-center rounded-xl border-2 border-zinc-900 bg-amber-300 shadow-[3px_3px_0px_0px_#18181B]">
            <svg
              viewBox="0 0 24 24"
              className="h-7 w-7 fill-zinc-950"
              aria-hidden="true"
            >
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
            <span className="floating-star absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-zinc-900 bg-white text-amber-500 shadow-[1px_1px_0px_0px_#18181B]">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
            </span>
          </div>
        </div>

        {/* Title & Body */}
        <div
          lang={lang}
          className={`text-center ${lang === 'hi' ? 'leading-relaxed' : 'leading-normal'}`}
        >
          <h3
            id="github-star-popup-title"
            className="mb-3 text-lg font-extrabold tracking-tight text-zinc-950 sm:text-xl"
          >
            {t.title}
          </h3>
          <p className="mb-2.5 text-sm font-medium text-zinc-700">
            {t.paragraph1}
          </p>
          <p className="mb-6 text-sm text-zinc-600">
            {t.paragraph2}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5 sm:flex-row-reverse">
          <button
            type="button"
            onClick={handleStarClick}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-zinc-900 bg-amber-400 px-4 py-2.5 font-mono text-xs font-extrabold text-zinc-950 shadow-[3px_3px_0px_0px_#18181B] transition hover:bg-amber-300 active:translate-x-[1px] active:translate-y-[1px]"
          >
            <span>{t.starBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleMaybeLater}
            className="inline-flex items-center justify-center rounded-lg border-2 border-zinc-900 bg-white px-4 py-2.5 font-mono text-xs font-bold text-zinc-900 shadow-[3px_3px_0px_0px_#18181B] transition hover:bg-amber-100 active:translate-x-[1px] active:translate-y-[1px]"
          >
            {t.laterBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
