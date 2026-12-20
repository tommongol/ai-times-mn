'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { ArticleCardData } from '@/data/types';
import { FastImage } from '@/components/FastImage';

interface Props {
  mainLead: ArticleCardData;
  reviewLead?: ArticleCardData | null;
}

function isFreshArticle(publishedAt?: string): boolean {
  if (!publishedAt) return false;
  const pubMs = Date.parse(`${publishedAt}T12:00:00+08:00`);
  if (Number.isNaN(pubMs)) return false;
  return Date.now() - pubMs <= 56 * 3600 * 1000;
}

export const NewspaperLead: React.FC<Props> = ({
  mainLead,
  reviewLead,
}) => {
  const [mounted, setMounted] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const thumbs = useMemo(() => {
    if (!reviewLead) return [];
    const base =
      reviewLead.previewImages && reviewLead.previewImages.length >= 4
        ? reviewLead.previewImages.slice(0, 6)
        : [];
    return [reviewLead.coverImage, ...base.filter((u) => u && u !== reviewLead.coverImage)];
  }, [reviewLead]);

  useEffect(() => {
    if (paused || thumbs.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % thumbs.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [paused, thumbs.length]);

  const activeReviewImg = thumbs[slideIdx] || reviewLead?.coverImage || '';
  const nextReviewImg = thumbs.length > 1 ? thumbs[(slideIdx + 1) % thumbs.length] : '';
  const mainIsFresh = mounted && isFreshArticle(mainLead.publishedAt);
  const reviewIsFresh = mounted && isFreshArticle(reviewLead?.publishedAt);

  return (
    <section className="max-w-7xl mx-auto px-4 py-8 border-b-2 border-black">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Side: Main Lead Story / Хадаас материал (6 cols on lg) */}
        <div className="lg:col-span-6 flex flex-col lg:border-r-2 border-black lg:pr-8">
          <Link
            href={`/article/${mainLead.id}`}
            prefetch={false}
            className="group cursor-pointer flex flex-col h-full justify-between"
          >
            <div>
              {/* Kicker badge */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="bg-black text-[#00FF66] font-mono text-xs font-bold px-2.5 py-1 uppercase tracking-widest">
                    // ХАДААС НИЙТЛЭЛ
                  </span>
                  <span className="font-mono text-xs font-bold text-neutral-600 uppercase tracking-wider">
                    [{mainLead.categoryName}]
                  </span>
                  {mainIsFresh && (
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-600 text-emerald-900 font-mono text-[10px] font-black px-2 py-0.5 uppercase">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                      </span>
                      <span>ШИНЭ</span>
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-neutral-500">
                  {mainLead.publishedAt}
                </span>
              </div>

              {/* Headline */}
              <h2 className="font-black text-2xl sm:text-3xl lg:text-[32px] leading-[1.2] text-black group-hover:text-emerald-700 transition-colors mb-4 tracking-tight">
                {mainLead.title}
              </h2>

              {/* Photo */}
              <div className="relative overflow-hidden img-shimmer mb-4 border-2 border-black aspect-[16/10] sm:aspect-[16/9] w-full shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] group-hover:shadow-[6px_6px_0px_0px_rgba(0,255,102,1)] transition-all duration-300">
                <FastImage
                  src={mainLead.coverImage}
                  alt={mainLead.title}
                  priority
                  quality={78}
                  sizes="(max-width: 1024px) 96vw, 600px"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-2.5 left-2.5 z-10 bg-black text-[#00FF66] font-mono text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider border border-neutral-700">
                  ГОЛ НИЙТЛЭЛ
                </span>
              </div>

              {/* Summary */}
              <p className="text-base sm:text-[17px] text-neutral-800 leading-relaxed font-normal line-clamp-3 mb-4">
                {mainLead.summary}
              </p>
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-neutral-200 flex items-center justify-between font-mono text-xs text-neutral-500 mt-auto">
              <span>
                {mainLead.publishedAt} • {mainLead.readTime || '6 мин'}
              </span>
              <span className="text-emerald-700 font-bold group-hover:translate-x-1 transition-transform flex items-center gap-1">
                ДЭЛГЭРЭНГҮЙ →
              </span>
            </div>
          </Link>
        </div>

        {/* Right Side: Долоо хоногийн зурагт тойм — Interactive Visual Carousel */}
        {reviewLead ? (
          <div
            className="lg:col-span-6 flex flex-col justify-between"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div>
              {/* Kicker badge */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="bg-[#00FF66] text-black font-mono text-xs font-black px-2.5 py-1 border border-black uppercase tracking-widest">
                    // ЗУРАГТ ТОЙМ
                  </span>
                  <span className="font-mono text-xs font-bold text-neutral-600 uppercase tracking-wider">
                    [AI REVIEW]
                  </span>
                  {reviewIsFresh && (
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-600 text-emerald-900 font-mono text-[10px] font-black px-2 py-0.5 uppercase">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                      </span>
                      <span>ШИНЭ</span>
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-neutral-500">
                  {reviewLead.publishedAt}
                </span>
              </div>

              {/* Headline */}
              <Link href={`/article/${reviewLead.id}`} prefetch={false} className="group block">
                <h2 className="font-black text-xl sm:text-2xl lg:text-[26px] leading-[1.25] text-black group-hover:text-emerald-700 transition-colors mb-4 tracking-tight">
                  {reviewLead.title}
                </h2>
              </Link>

              {/* Interactive Main Carousel Stage */}
              <div className="relative overflow-hidden bg-neutral-950 mb-3 border-2 border-black aspect-[16/10] sm:aspect-[16/9] w-full shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <Link href={`/article/${reviewLead.id}`} prefetch={false} className="relative block w-full h-full">
                  <FastImage
                    key={activeReviewImg}
                    src={activeReviewImg}
                    alt={reviewLead.title}
                    priority
                    quality={78}
                    sizes="(max-width: 1024px) 96vw, 600px"
                    className="w-full h-full object-cover object-top animate-fade-slide"
                  />
                </Link>
                {/* Дараагийн зургийг далд урьдчилан татаж 0 мс хүлээлттэй солино */}
                {nextReviewImg && nextReviewImg !== activeReviewImg && (
                  <div className="sr-only pointer-events-none" aria-hidden="true">
                    <FastImage
                      src={nextReviewImg}
                      alt=""
                      priority
                      quality={78}
                      sizes="(max-width: 1024px) 96vw, 600px"
                    />
                  </div>
                )}

                <span className="absolute top-2.5 left-2.5 bg-black/90 text-[#00FF66] font-mono text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider border border-neutral-700 pointer-events-none">
                  ЗУРАГ {String(slideIdx + 1).padStart(2, '0')} / {String(Math.max(1, thumbs.length)).padStart(2, '0')}
                </span>

                {thumbs.length > 1 && (
                  <div className="absolute bottom-2.5 right-2.5 flex items-center bg-black/90 border border-neutral-700 text-white">
                    <button
                      type="button"
                      onClick={() => setSlideIdx((prev) => (prev - 1 + thumbs.length) % thumbs.length)}
                      className="p-1.5 hover:bg-[#00FF66] hover:text-black transition-colors cursor-pointer"
                      aria-label="Өмнөх зураг"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaused((p) => !p)}
                      className="p-1.5 border-x border-neutral-700 hover:bg-[#00FF66] hover:text-black transition-colors cursor-pointer"
                      aria-label={paused ? 'Тоглуулах' : 'Зогсоох'}
                    >
                      {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlideIdx((prev) => (prev + 1) % thumbs.length)}
                      className="p-1.5 hover:bg-[#00FF66] hover:text-black transition-colors cursor-pointer"
                      aria-label="Дараагийн зураг"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Progress indicator segments */}
                {thumbs.length > 1 && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/60 flex gap-0.5 pointer-events-none">
                    {thumbs.map((_, idx) => (
                      <span
                        key={idx}
                        className={`flex-1 h-full transition-colors ${
                          idx === slideIdx ? 'bg-[#00FF66]' : 'bg-white/25'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Summary */}
              <Link href={`/article/${reviewLead.id}`} prefetch={false} className="block">
                <p className="text-sm sm:text-base text-neutral-700 leading-relaxed font-normal line-clamp-2 mb-3">
                  {reviewLead.summary}
                </p>
              </Link>

              {/* Interactive Thumbnail Scrubber Strip */}
              {thumbs.length > 1 && (
                <div className="grid grid-cols-7 gap-1.5 mb-4 pt-1" role="tablist" aria-label="Зурагт тоймын зургууд">
                  {thumbs.slice(0, 7).map((thumb, idx) => {
                    const active = idx === slideIdx;
                    return (
                      <button
                        key={thumb}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={`Зураг ${idx + 1}`}
                        onMouseEnter={() => setSlideIdx(idx)}
                        onClick={() => setSlideIdx(idx)}
                        className={`aspect-[16/10] overflow-hidden img-shimmer relative transition-all cursor-pointer ${
                          active
                            ? 'border-2 border-black ring-2 ring-[#00FF66] scale-[1.04] z-10'
                            : 'border border-neutral-300 opacity-75 hover:opacity-100 hover:border-black'
                        }`}
                      >
                        <FastImage
                          src={thumb}
                          alt=""
                          priority={idx < 3}
                          quality={65}
                          sizes="96px"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <Link
              href={`/article/${reviewLead.id}`}
              prefetch={false}
              className="group pt-3 border-t border-neutral-200 flex items-center justify-between font-mono text-xs text-neutral-500 mt-auto"
            >
              <span>
                {reviewLead.publishedAt} • {reviewLead.readTime || '9 мин'}
              </span>
              <span className="text-emerald-700 font-bold group-hover:translate-x-1 transition-transform flex items-center gap-1">
                БҮТЭН ЗУРАГТ ТОЙМ →
              </span>
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
};
