'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArticleCardData } from '@/data/types';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { FastImage } from '@/components/FastImage';

interface Props {
  title: string;
  articles: ArticleCardData[];
  /** Булангийн бүх нийтлэлийн хуудас */
  href?: string;
}

const PAGE_SIZE = 4;

function isFreshArticle(publishedAt?: string): boolean {
  if (!publishedAt) return false;
  const pubMs = Date.parse(`${publishedAt}T12:00:00+08:00`);
  if (Number.isNaN(pubMs)) return false;
  return Date.now() - pubMs <= 56 * 3600 * 1000;
}

export const SectionBlock: React.FC<Props> = ({
  title,
  articles,
  href,
}) => {
  const [page, setPage] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!articles.length) return null;

  const pool = articles.slice(0, 12);
  const totalPages = Math.max(1, Math.ceil(pool.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visible = pool.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <section className="py-8 border-b-2 border-black">
      {/* WIRED Section Header + Interactive Carousel Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-6 border-b-2 border-black">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 bg-[#00FF66] inline-block border border-black" />
          <h2 className="font-mono text-sm sm:text-base font-black text-black tracking-wider uppercase">
            /// {title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {totalPages > 1 && (
            <div className="inline-flex items-center border border-black bg-white font-mono text-xs">
              <button
                type="button"
                onClick={() => setPage((p) => (p - 1 + totalPages) % totalPages)}
                className="p-1.5 hover:bg-black hover:text-[#00FF66] transition-colors cursor-pointer"
                aria-label={`${title} өмнөх хуудас`}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 font-bold text-[11px] border-x border-black select-none">
                {safePage + 1}/{totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => (p + 1) % totalPages)}
                className="p-1.5 hover:bg-black hover:text-[#00FF66] transition-colors cursor-pointer"
                aria-label={`${title} дараагийн хуудас`}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {href && (
            <Link
              href={href}
              aria-label={`${title} булангийн бүх нийтлэл`}
              className="font-mono text-xs font-bold text-black hover:text-[#00FF66] hover:bg-black px-2.5 py-1.5 border border-black flex items-center gap-1 transition-colors cursor-pointer uppercase tracking-wider"
            >
              <span>БҮГД</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          )}
        </div>
      </div>

      {/* 4-Item Animated Grid */}
      <div
        key={safePage}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch animate-fade-slide"
      >
        {visible.map((art, idx) => {
          const globalNum = safePage * PAGE_SIZE + idx + 1;
          const fresh = mounted && isFreshArticle(art.publishedAt);
          return (
            <Link
              key={art.id}
              href={`/article/${art.id}`}
              prefetch={false}
              className="group cursor-pointer h-full flex flex-col justify-between bg-white border border-neutral-300 hover:border-black p-4 transition-all duration-200 hover:-translate-y-0.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,0.06)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]"
            >
              <div>
                <div className="w-full overflow-hidden img-shimmer mb-3 border border-neutral-300 relative aspect-[16/10]">
                  <FastImage
                    src={art.coverImage}
                    alt={art.title}
                    quality={74}
                    sizes="(max-width: 640px) 94vw, (max-width: 1024px) 46vw, 290px"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                  />
                  {fresh && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-black/90 text-[#00FF66] border border-[#00FF66]/60 font-mono text-[9px] font-black px-1.5 py-0.5 uppercase">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00FF66] animate-pulse" />
                      <span>ШИНЭ</span>
                    </span>
                  )}
                  <span className="absolute top-2 right-2 bg-black text-[#00FF66] font-mono text-[10px] font-bold px-1.5 py-0.5">
                    {String(globalNum).padStart(2, '0')}
                  </span>
                </div>

                <span className="font-mono text-[11px] font-bold text-neutral-500 uppercase tracking-wider block mb-1">
                  // {art.categoryName}
                </span>

                <h3 className="text-sm sm:text-base font-black text-black group-hover:text-emerald-600 transition-colors line-clamp-2 leading-snug mb-2">
                  {art.title}
                </h3>

                <p className="text-xs sm:text-sm text-neutral-600 line-clamp-2 leading-relaxed font-normal">
                  {art.summary}
                </p>
              </div>

              <div className="flex items-center justify-between font-mono text-xs text-neutral-500 pt-3 mt-4 border-t border-neutral-200">
                <time dateTime={art.publishedAt}>{art.publishedAt}</time>
                <span className="text-black group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all font-bold">
                  УНШИХ →
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
