'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cpu,
  ExternalLink,
  Pause,
  Play,
  Radio,
  Zap,
} from 'lucide-react';
import type { ArticleCardData } from '@/data/types';
import { FastImage } from '@/components/FastImage';

interface Props {
  articles: ArticleCardData[];
}

const FILTER_TABS = [
  { id: 'all', label: 'БҮГД' },
  { id: 'tech', label: 'AI ТЕХНОЛОГИ' },
  { id: 'review', label: 'ЗУРАГТ ТОЙМ' },
  { id: 'mongolia', label: 'МОНГОЛД' },
  { id: 'robotics', label: 'РОБОТ' },
  { id: 'industry', label: 'БИЗНЕС' },
  { id: 'law', label: 'БОДЛОГО' },
] as const;

function isFresh48h(publishedAt: string, todayStr: string): boolean {
  if (!publishedAt || !todayStr) return false;
  const pubMs = Date.parse(`${publishedAt}T12:00:00+08:00`);
  const nowMs = Date.parse(`${todayStr}T12:00:00+08:00`);
  if (Number.isNaN(pubMs) || Number.isNaN(nowMs)) return false;
  return nowMs - pubMs <= 2 * 24 * 3600 * 1000;
}

export function NewsPulseBar({ articles }: Props) {
  const [activeTab, setActiveTab] = useState<string>('all');
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [briefOpen, setBriefOpen] = useState(true);
  const [todayStr, setTodayStr] = useState('');

  useEffect(() => {
    setTodayStr(new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10));
  }, []);

  const filtered = useMemo(() => {
    const list =
      activeTab === 'all' ? articles : articles.filter((a) => a.category === activeTab);
    return list.slice(0, 12);
  }, [articles, activeTab]);

  useEffect(() => {
    setActiveIdx(0);
  }, [activeTab]);

  useEffect(() => {
    if (paused || filtered.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % filtered.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, filtered.length]);

  if (filtered.length === 0) return null;

  const current = filtered[activeIdx] || filtered[0];
  const hasCleanSourceUrl =
    Boolean(current.primarySourceUrl) &&
    !/news\.google\.com|youtube\.com|youtu\.be/i.test(current.primarySourceUrl);

  // Marquee list duplicated twice for seamless infinite loop
  const marqueeList = [...filtered.slice(0, 8), ...filtered.slice(0, 8)];

  return (
    <section
      aria-label="Шинэ мэдээний урсгал ба богино тойм"
      className="border-b-2 border-black bg-neutral-950 text-white"
    >
      {/* 1. Continuous Smooth Gliding Marquee Strip */}
      <div className="border-b border-neutral-800 bg-black overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-3 py-2">
          <span className="inline-flex items-center gap-1.5 bg-[#00FF66] text-black font-mono text-[11px] font-black px-2.5 py-0.5 uppercase tracking-wider shrink-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-black opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-black" />
            </span>
            <Radio className="w-3.5 h-3.5" />
            <span>ШИНЭ УРСГАЛ</span>
          </span>

          <div className="relative flex-1 overflow-hidden mask-fade">
            <div
              className="animate-pulse-marquee items-center gap-6"
              style={paused ? { animationPlayState: 'paused' } : undefined}
            >
              {marqueeList.map((item, idx) => {
                const fresh = isFresh48h(item.publishedAt, todayStr);
                return (
                  <Link
                    key={`${item.id}-${idx}`}
                    href={`/article/${item.id}`}
                    prefetch={false}
                    className="inline-flex items-center gap-2 text-xs hover:text-[#00FF66] transition-colors shrink-0"
                  >
                    {fresh && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00FF66] shrink-0" />
                    )}
                    <span className="font-mono text-[10px] text-[#00FF66] uppercase font-bold">
                      [{item.categoryName}]
                    </span>
                    <span className="font-semibold text-neutral-100">{item.title}</span>
                    <span className="font-mono text-[10px] text-neutral-500">
                      {item.publishedTime}
                    </span>
                    <span className="text-neutral-700 pl-2">///</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="p-1 bg-neutral-900 border border-neutral-700 text-neutral-300 hover:text-[#00FF66] hover:border-[#00FF66] transition-colors cursor-pointer"
              aria-label={paused ? 'Урсгал тоглуулах' : 'Урсгал түр зогсоох'}
              title={paused ? 'Тоглуулах' : 'Зогсоох'}
            >
              {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            </button>

            <button
              type="button"
              onClick={() => setBriefOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-neutral-900 border border-neutral-700 hover:border-[#00FF66] text-[#00FF66] font-mono text-[10px] font-bold uppercase transition-colors cursor-pointer"
            >
              <Zap className="w-3 h-3" />
              <span className="hidden sm:inline">БОГИНО МЭДЭЭ</span>
              {briefOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Interactive Quick-Brief Column & Filter Strip (Богино мэдээний самбар) */}
      {briefOpen && (
        <div
          className="max-w-7xl mx-auto px-4 py-3.5 space-y-3"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Category Filter Pills + Benchmark Link */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {FILTER_TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-2.5 py-1 font-mono text-[10px] font-bold uppercase border transition-colors cursor-pointer shrink-0 ${
                      selected
                        ? 'bg-[#00FF66] text-black border-[#00FF66]'
                        : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-500 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/zagvaruud"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-neutral-900 hover:bg-[#00FF66] hover:text-black border border-[#00FF66]/70 text-[#00FF66] font-mono text-[10px] font-black uppercase tracking-wider transition-colors"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>2026 AI ЗАГВАРЫН САМБАР →</span>
              </Link>

              <div className="flex items-center border border-neutral-800 bg-neutral-900">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIdx((prev) => (prev - 1 + filtered.length) % filtered.length)
                  }
                  className="p-1 text-neutral-300 hover:text-[#00FF66] transition-colors cursor-pointer"
                  aria-label="Өмнөх богино мэдээ"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-mono text-[10px] text-[#00FF66] font-bold">
                  {String(activeIdx + 1).padStart(2, '0')}/{String(filtered.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIdx((prev) => (prev + 1) % filtered.length)}
                  className="p-1 text-neutral-300 hover:text-[#00FF66] transition-colors cursor-pointer"
                  aria-label="Дараагийн богино мэдээ"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Split Quick-Brief Reader: Left scrollable headlines list, Right 2-3 sentence live summary card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
              {filtered.slice(0, 4).map((item) => {
                const realIdx = filtered.findIndex((f) => f.id === item.id);
                const isSelected = realIdx === activeIdx;
                const fresh = isFresh48h(item.publishedAt, todayStr);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(realIdx)}
                    onClick={() => setActiveIdx(realIdx)}
                    className={`text-left px-3 py-2 border transition-all flex items-center gap-2.5 cursor-pointer ${
                      isSelected
                        ? 'bg-neutral-800 border-[#00FF66] text-white'
                        : 'bg-neutral-900/70 border-neutral-800 text-neutral-300 hover:border-neutral-600 hover:text-white'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-black text-[#00FF66] shrink-0">
                      0{realIdx + 1}
                    </span>
                    {fresh && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#00FF66] shrink-0"
                        title="Сүүлийн 48 цагийн шинэ мэдээ"
                      />
                    )}
                    <span className="text-xs font-bold truncate flex-1">{item.title}</span>
                    <span className="font-mono text-[10px] text-neutral-400 shrink-0">
                      {item.publishedTime}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              key={current.id}
              className="lg:col-span-7 bg-neutral-900 border border-neutral-700 p-3.5 sm:p-4 flex flex-col sm:flex-row gap-4 items-start animate-fade-slide"
            >
              <Link
                href={`/article/${current.id}`}
                prefetch={false}
                className="relative w-full sm:w-40 aspect-[16/10] shrink-0 overflow-hidden border border-neutral-700 bg-neutral-900 block"
              >
                <FastImage
                  src={current.coverImage}
                  alt={current.title}
                  priority
                  quality={70}
                  sizes="(max-width: 640px) 92vw, 160px"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </Link>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap font-mono text-[10px] mb-1">
                    <span className="bg-[#00FF66] text-black font-black px-1.5 py-0.5 uppercase">
                      {current.categoryName}
                    </span>
                    <span className="text-neutral-400">
                      {current.publishedAt} • {current.publishedTime}
                    </span>
                    {current.primarySource && (
                      <span className="text-neutral-300 font-bold">
                        // {current.primarySource}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/article/${current.id}`}
                    prefetch={false}
                    className="font-black text-sm sm:text-base text-white hover:text-[#00FF66] transition-colors line-clamp-1 block mb-1"
                  >
                    {current.title}
                  </Link>

                  <p className="text-xs text-neutral-300 leading-relaxed line-clamp-3">
                    {current.summary}
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-1 font-mono text-[11px]">
                  <Link
                    href={`/article/${current.id}`}
                    prefetch={false}
                    className="text-[#00FF66] hover:underline font-black uppercase"
                  >
                    ДЭЛГЭРЭНГҮЙ →
                  </Link>
                  {hasCleanSourceUrl && (
                    <a
                      href={current.primarySourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-neutral-400 hover:text-white"
                    >
                      <span>Эх сурвалж</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
