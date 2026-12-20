'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ListTree,
  Maximize2,
  Sparkles,
  X,
} from 'lucide-react';
import type { ArticleTocItem } from '@/lib/articleHtml';
import { FastImage } from '@/components/FastImage';

interface LightboxSlide {
  src: string;
  caption: string;
}

export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 560);
      const articleEl = document.getElementById('main-article-card');
      if (!articleEl) return;
      const rect = articleEl.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const total = Math.max(1, articleEl.offsetHeight - viewportH * 0.65);
      const passed = Math.min(total, Math.max(0, -rect.top + viewportH * 0.15));
      setProgress(Math.round((passed / total) * 100));
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-50 h-1 bg-black/20 pointer-events-none print:hidden"
      >
        <div
          className="h-full bg-[#00FF66] shadow-[0_0_8px_rgba(0,255,102,0.8)] transition-[width] duration-100 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Хуудасны эхлэл рүү буцах"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-1.5 bg-black hover:bg-[#00FF66] text-[#00FF66] hover:text-black border-2 border-black px-3 py-2 font-mono text-xs font-black uppercase shadow-[4px_4px_0px_0px_rgba(0,255,102,1)] transition-all cursor-pointer print:hidden animate-fade-slide"
        >
          <ArrowUp className="w-3.5 h-3.5" />
          <span>{progress}%</span>
        </button>
      )}
    </>
  );
}

export function ArticleKeyFactsBox({ takeaways }: { takeaways: string[] }) {
  const [open, setOpen] = useState(true);
  if (!takeaways || takeaways.length < 2) return null;

  return (
    <div className="mb-8 border-2 border-black bg-[#F5FFF9] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] print:shadow-none">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 bg-black text-white font-mono text-xs font-black uppercase tracking-wider cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 text-[#00FF66]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>/// ГОЛ {takeaways.length} БАРИМТ</span>
        </span>
        <span className="inline-flex items-center gap-1 text-neutral-300 text-[11px]">
          <span>{open ? 'ХУРААХ' : 'ДЭЛГЭХ'}</span>
          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {open && (
        <ol className="p-4 sm:p-5 space-y-2.5 animate-fade-slide">
          {takeaways.map((fact, idx) => (
            <li key={idx} className="flex items-start gap-3 text-sm sm:text-[15px] text-neutral-900 leading-relaxed">
              <span className="bg-[#00FF66] text-black border border-black font-mono text-[11px] font-black px-1.5 py-0.5 shrink-0 mt-0.5">
                0{idx + 1}
              </span>
              <span className="font-medium">{fact}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function ArticleTocBox({ toc }: { toc: ArticleTocItem[] }) {
  const [activeId, setActiveId] = useState<string>(toc[0]?.id || '');

  useEffect(() => {
    if (toc.length < 2) return;
    const headings = toc
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-10% 0px -72% 0px', threshold: [0, 1] }
    );

    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [toc]);

  if (toc.length < 2) return null;

  return (
    <div className="bg-white border-2 border-black p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
      <div className="flex items-center justify-between pb-3 mb-3 border-b-2 border-black">
        <div className="flex items-center gap-2">
          <ListTree className="w-4 h-4 text-emerald-700" />
          <h2 className="font-mono text-xs sm:text-sm font-black uppercase tracking-wider">
            /// АГУУЛГЫН ГАРЧИГ
          </h2>
        </div>
        <span className="font-mono text-[10px] font-bold bg-black text-[#00FF66] px-1.5 py-0.5">
          {toc.length} ХЭСЭГ
        </span>
      </div>

      <nav aria-label="Нийтлэлийн дэд гарчгууд">
        <ol className="space-y-1.5 text-xs">
          {toc.map((item, idx) => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    const el = document.getElementById(item.id);
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      setActiveId(item.id);
                      window.history.replaceState(null, '', `#${item.id}`);
                    }
                  }}
                  className={`flex items-start gap-2 px-2.5 py-1.5 border transition-colors ${
                    isActive
                      ? 'bg-black text-[#00FF66] border-black font-bold'
                      : 'bg-neutral-50 text-neutral-800 border-transparent hover:border-black hover:bg-neutral-100 font-semibold'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-75 pt-0.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="leading-snug line-clamp-2">{item.text}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}

interface BodyProps {
  coverImage: string;
  title: string;
  imageCaption?: string;
  coverSize: { width: number; height: number } | null;
  summary: string;
  takeaways?: string[];
  contentHtml: string;
}

export function ArticleBodyWithLightbox({
  coverImage,
  title,
  imageCaption,
  coverSize,
  summary,
  takeaways = [],
  contentHtml,
}: BodyProps) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [slides, setSlides] = useState<LightboxSlide[]>([]);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const collectSlides = useCallback((): LightboxSlide[] => {
    const list: LightboxSlide[] = [];
    if (coverImage) {
      list.push({ src: coverImage, caption: imageCaption || title });
    }
    const container = bodyRef.current;
    if (container) {
      const imgs = Array.from(container.querySelectorAll('img'));
      for (const img of imgs) {
        const src = img.getAttribute('data-full-src') || img.getAttribute('src') || '';
        if (!src || list.some((s) => s.src === src)) continue;
        const fig = img.closest('figure');
        const cap =
          fig?.querySelector('figcaption')?.textContent?.trim() ||
          img.getAttribute('alt') ||
          title;
        list.push({ src, caption: cap });
      }
    }
    return list;
  }, [coverImage, imageCaption, title]);

  const handleOpenBySrc = useCallback(
    (targetSrc: string) => {
      const currentSlides = collectSlides();
      setSlides(currentSlides);
      const idx = currentSlides.findIndex((s) => s.src === targetSrc);
      setOpenIndex(idx >= 0 ? idx : 0);
    },
    [collectSlides]
  );

  useEffect(() => {
    const container = bodyRef.current;
    if (!container) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'IMG') {
        const src = target.getAttribute('data-full-src') || target.getAttribute('src');
        if (src) {
          e.preventDefault();
          handleOpenBySrc(src);
        }
      }
    };
    container.addEventListener('click', onClick);
    return () => container.removeEventListener('click', onClick);
  }, [handleOpenBySrc]);

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenIndex(null);
      if (e.key === 'ArrowRight' && slides.length > 1) {
        setOpenIndex((prev) => (prev === null ? 0 : (prev + 1) % slides.length));
      }
      if (e.key === 'ArrowLeft' && slides.length > 1) {
        setOpenIndex((prev) => (prev === null ? 0 : (prev - 1 + slides.length) % slides.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openIndex, slides.length]);

  const activeSlide = openIndex !== null ? slides[openIndex] : null;

  return (
    <>
      <div className="mb-6 space-y-2">
        <div
          onClick={() => handleOpenBySrc(coverImage)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpenBySrc(coverImage);
            }
          }}
          aria-label="Зургийг томруулж харах"
          className="group relative w-full aspect-[16/9] overflow-hidden border-2 border-black img-shimmer cursor-zoom-in"
        >
          <FastImage
            src={coverImage}
            alt={title}
            priority
            quality={80}
            sizes="(max-width: 1024px) 96vw, 780px"
            width={coverSize?.width}
            height={coverSize?.height}
            className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-300"
          />
          <span className="absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1 bg-black/85 text-[#00FF66] border border-neutral-700 px-2 py-1 font-mono text-[10px] font-bold uppercase opacity-85 group-hover:opacity-100 transition-opacity">
            <Maximize2 className="w-3 h-3" />
            <span>ТОМРУУЛАХ</span>
          </span>
        </div>
        {imageCaption && (
          <p className="text-xs font-sans text-neutral-500 mt-2">
            // {imageCaption}
          </p>
        )}
      </div>

      {takeaways.length >= 2 ? (
        <ArticleKeyFactsBox takeaways={takeaways} />
      ) : (
        <div className="text-base sm:text-lg text-neutral-800 leading-relaxed font-serif mb-8 border-l-2 border-emerald-600 pl-4 py-1 italic">
          {summary}
        </div>
      )}

      <div
        ref={bodyRef}
        className="article-body"
        dangerouslySetInnerHTML={{ __html: contentHtml }}
      />

      {activeSlide && openIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Зураг томруулж харах цонх"
          className="fixed inset-0 z-50 bg-black/92 flex flex-col items-center justify-center p-4 sm:p-8 animate-fade-slide"
          onClick={() => setOpenIndex(null)}
        >
          <div className="w-full max-w-5xl flex items-center justify-between text-white font-mono text-xs mb-3">
            <span className="bg-neutral-900 border border-neutral-700 text-[#00FF66] px-2.5 py-1 font-bold">
              ЗУРАГ {openIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => setOpenIndex(null)}
              className="inline-flex items-center gap-1 bg-neutral-900 hover:bg-[#00FF66] hover:text-black border border-neutral-700 px-3 py-1.5 font-bold uppercase transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>ХААХ [ESC]</span>
            </button>
          </div>

          <div
            className="relative max-w-5xl w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {slides.length > 1 && (
              <button
                type="button"
                onClick={() => setOpenIndex((openIndex - 1 + slides.length) % slides.length)}
                className="absolute left-2 z-10 p-2.5 bg-black/80 hover:bg-[#00FF66] hover:text-black text-white border border-neutral-700 transition-colors cursor-pointer"
                aria-label="Өмнөх зураг"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <img
              src={activeSlide.src}
              alt={activeSlide.caption}
              className="max-h-[76vh] max-w-full w-auto h-auto object-contain border border-neutral-800 shadow-2xl"
            />

            {slides.length > 1 && (
              <button
                type="button"
                onClick={() => setOpenIndex((openIndex + 1) % slides.length)}
                className="absolute right-2 z-10 p-2.5 bg-black/80 hover:bg-[#00FF66] hover:text-black text-white border border-neutral-700 transition-colors cursor-pointer"
                aria-label="Дараагийн зураг"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {activeSlide.caption && (
            <p
              onClick={(e) => e.stopPropagation()}
              className="mt-3 max-w-3xl text-center text-xs sm:text-sm text-neutral-300 font-sans leading-relaxed"
            >
              {activeSlide.caption}
            </p>
          )}
        </div>
      )}
    </>
  );
}
