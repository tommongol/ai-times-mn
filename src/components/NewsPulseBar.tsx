'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play, Radio, Cpu } from 'lucide-react';
import type { ArticleCardData } from '@/data/types';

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
  const [todayStr, setTodayStr] = useState('');

  useEffect(() => {
    setTodayStr(new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10));
  }, []);

  const filtered = useMemo(() => {
    const list = activeTab === 'all'
      ? articles
      : articles.filter((a) => a.category === activeTab);
    return list.slice(0, 12);
  }, [articles, activeTab]);

  useEffect(() => {
    setActiveIdx(0);
  }, [activeTab]);

  useEffect(() => {
    if (paused || filtered.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % filtered.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [paused, filtered.length]);

  if (filtered.length === 0) return null;

  const current = filtered[activeIdx] || filtered[0];

  return (
    <section
      aria-label="Шинэ мэдээний урсгал"
      className="border-b-2 border-black bg-neutral-950 text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-4 py-3 space-y-2.5">
        {/* Top ticker bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 bg-[#00FF66] text-black font-mono text-[11px] font-black px-2.5 py-1 uppercase tracking-wider shrink-0">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-black opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-black" />
              </span>
              <Radio className="w-3.5 h-3.5" />
              <span>ШИНЭ УРСГАЛ</span>
            </span>

            <span className="font-mono text-[11px] text-[#00FF66] font-bold shrink-0 hidden sm:inline">
              [{String(activeIdx + 1).padStart(2, '0')}/{String(filtered.length).padStart(2, '0')}]
            </span>

            <Link
              href={`/article/${current.id}`}
              prefetch={false}
              className="group flex items-center gap-2 min-w-0 flex-1 hover:text-[#00FF66] transition-colors"
            >
              <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 border border-neutral-700 bg-neutral-900 text-neutral-300 shrink-0">
                {current.categoryName}
              </span>
              <span className="font-bold text-xs sm:text-sm truncate">
                {current.title}
              </span>
              <span className="font-mono text-[11px] text-neutral-400 shrink-0 hidden lg:inline">
                • {current.publishedAt} {current.publishedTime}
              </span>
            </Link>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {FILTER_TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-2 py-1 font-mono text-[10px] font-bold uppercase border transition-colors cursor-pointer shrink-0 ${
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

            <div className="flex items-center border border-neutral-800 bg-neutral-900 shrink-0">
              <button
                type="button"
                onClick={() => setActiveIdx((prev) => (prev - 1 + filtered.length) % filtered.length)}
                className="p-1.5 text-neutral-300 hover:text-[#00FF66] transition-colors cursor-pointer"
                aria-label="Өмнөх мэдээ"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="p-1.5 text-neutral-300 hover:text-[#00FF66] transition-colors cursor-pointer border-x border-neutral-800"
                aria-label={paused ? 'Үргэлжлүүлэх' : 'Түр зогсоох'}
              >
                {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={() => setActiveIdx((prev) => (prev + 1) % filtered.length)}
                className="p-1.5 text-neutral-300 hover:text-[#00FF66] transition-colors cursor-pointer"
                aria-label="Дараагийн мэдээ"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal quick-jump strip + AI Models Benchmark link */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 border-t border-neutral-800/80">
          <Link
            href="/zagvaruud"
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-neutral-900 hover:bg-[#00FF66] hover:text-black border border-[#00FF66]/60 text-[#00FF66] font-mono text-[11px] font-black uppercase tracking-wider transition-colors"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>2026 AI ЗАГВАРЫН САМБАР →</span>
          </Link>

          {filtered.slice(0, 6).map((item, idx) => {
            const fresh = isFresh48h(item.publishedAt, todayStr);
            const isCurr = idx === activeIdx;
            return (
              <Link
                key={item.id}
                href={`/article/${item.id}`}
                prefetch={false}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`shrink-0 max-w-[270px] px-2.5 py-1.5 border font-sans text-xs flex items-center gap-2 transition-all ${
                  isCurr
                    ? 'bg-neutral-800 border-[#00FF66] text-white'
                    : 'bg-neutral-900/60 border-neutral-800 text-neutral-300 hover:border-neutral-600 hover:text-white'
                }`}
              >
                {fresh && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#00FF66] shrink-0"
                    title="Сүүлийн 48 цагийн шинэ мэдээ"
                  />
                )}
                <span className="truncate font-semibold">{item.title}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
