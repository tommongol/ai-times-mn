'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Cpu, Mail, Search, TrendingUp, X } from 'lucide-react';
import { NAV_SECTIONS } from '@/data/types';
import { sectionPath, searchPath } from '@/data/sections';
import { FastImage } from '@/components/FastImage';

interface Props {
  /** Идэвхтэй булангийн id; нүүр хуудсанд 'all' */
  activeSection?: string;
  /** Хайлтын хуудсанд одоогийн хайсан үг */
  searchQuery?: string;
  /** Нүүр хуудсанд сайтын нэр нь хуудасны гол гарчиг (h1) болно */
  isHome?: boolean;
  /** Сервер дээр сүүлийн нийтлэлүүдээс тооцоолсон тренд түлхүүр үгс */
  initialTrends?: string[];
}

interface SearchIndexItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  categoryName: string;
  publishedAt: string;
  coverImage: string;
  tags: string[];
}

const FALLBACK_TRENDS = [
  'GPT-6.3 Astra',
  'Gemini Helium',
  'Muse Video 2',
  'Skydive',
  'Mistral 5',
  'Nano Banana 3',
  'OpenAI',
  'Робот',
];

function ulaanbaatarToday(): string {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

export const NewspaperHeader: React.FC<Props> = ({
  activeSection = '',
  searchQuery = '',
  isHome = false,
  initialTrends,
}) => {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  const [localInput, setLocalInput] = useState(searchQuery);
  const [today, setToday] = useState('');
  const [trends, setTrends] = useState<string[]>(
    initialTrends && initialTrends.length >= 4 ? initialTrends : FALLBACK_TRENDS
  );
  const [indexItems, setIndexItems] = useState<SearchIndexItem[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);

  useEffect(() => setToday(ulaanbaatarToday()), []);
  useEffect(() => setLocalInput(searchQuery), [searchQuery]);

  // Хөнгөн хайлтын индекс ба тренд сэдвүүдийг арын горимд татна
  useEffect(() => {
    let cancelled = false;
    fetch('/api/search-index')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.trends) && data.trends.length >= 4) {
          setTrends(data.trends.slice(0, 8));
        }
        if (Array.isArray(data.items)) {
          setIndexItems(data.items);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // ⌘K / Ctrl+K богино холбоос
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setDropdownOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Гадна талд дарахад хайлтын цэсийг хаана
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const instantMatches = useMemo(() => {
    const q = localInput.trim().toLowerCase();
    if (q.length < 2 || indexItems.length === 0) return [];
    const scored: { item: SearchIndexItem; score: number }[] = [];
    for (const item of indexItems) {
      let score = 0;
      if (item.title.toLowerCase().includes(q)) score += 3;
      if (item.tags.some((t) => t.toLowerCase().includes(q))) score += 2;
      if (item.subtitle.toLowerCase().includes(q)) score += 1;
      if (score > 0) scored.push({ item, score });
    }
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((s) => s.item);
  }, [localInput, indexItems]);

  useEffect(() => {
    setHighlightIdx(-1);
  }, [localInput]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dropdownOpen && highlightIdx >= 0 && instantMatches[highlightIdx]) {
      setDropdownOpen(false);
      router.push(`/article/${instantMatches[highlightIdx].id}`);
      return;
    }
    const q = localInput.trim();
    setDropdownOpen(false);
    router.push(q ? searchPath(q) : '/');
  };

  const handleClear = () => {
    setLocalInput('');
    setDropdownOpen(false);
    if (searchQuery) router.push('/');
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setDropdownOpen(false);
      return;
    }
    if (!dropdownOpen || instantMatches.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((prev) => (prev + 1) % instantMatches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((prev) => (prev <= 0 ? instantMatches.length - 1 : prev - 1));
    }
  };

  const masthead = (
    <Link href="/" className="group inline-flex flex-col items-center lg:items-start text-left cursor-pointer">
      <span className="flex items-baseline tracking-tighter">
        <span className="text-[#00FF66] bg-black px-2 py-0.5 mr-2 font-black text-2xl sm:text-3xl lg:text-[34px] font-mono self-center">
          AI
        </span>{' '}
        <span className="font-black text-4xl sm:text-5xl lg:text-[54px] leading-none text-black uppercase tracking-tight group-hover:text-neutral-800 transition-colors">
          MONGOLIA
        </span>
      </span>{' '}
      <span className="flex items-center gap-2 mt-1.5 font-mono text-xs text-neutral-600 uppercase tracking-widest">
        <span className="font-bold text-black">// ХИЙМЭЛ ОЮУНЫ МЭДЭЭ МЭДЭЭЛЭЛ</span>
      </span>
    </Link>
  );

  return (
    <header className="w-full bg-white border-b-2 border-black text-black">
      {/* 1. WIRED Micro Status Bar */}
      <div className="border-b border-neutral-800 bg-neutral-900 text-xs text-neutral-300 py-2 px-4 font-mono">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <span className="text-neutral-200">
              {today && <time dateTime={today}>{today}</time>} ULAANBAATAR
            </span>
            <span className="text-neutral-600">|</span>
            <span className="text-[#00FF66] font-bold tracking-wider uppercase">
              Latest update of AI
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Link
              href="/zagvaruud"
              prefetch={false}
              className={`px-2.5 py-1 flex items-center gap-1.5 border transition-colors uppercase tracking-wider cursor-pointer font-bold ${
                activeSection === 'zagvaruud'
                  ? 'bg-white text-black border-white font-black'
                  : 'bg-neutral-800 text-[#00FF66] border-neutral-700 hover:bg-white hover:text-black'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>AI ЗАГВАРУУД</span>
            </Link>
            <Link
              href="/tovhimol"
              prefetch={false}
              className="bg-[#00FF66] text-black hover:bg-white px-2.5 py-1 flex items-center gap-1.5 transition-colors uppercase tracking-wider cursor-pointer font-black"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>ТОВХИМОЛ ЗАХИАЛАХ</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Main WIRED Masthead */}
      <div className="max-w-7xl mx-auto px-4 py-5">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-5">
          <div className="text-center lg:text-left">
            {isHome ? <h1>{masthead}</h1> : masthead}
          </div>

          {/* Search Box with Instant Dropdown + ⌘K */}
          <div ref={searchBoxRef} className="w-full lg:w-auto flex flex-col items-center lg:items-end gap-2 relative">
            <form
              action="/hailt"
              method="get"
              role="search"
              onSubmit={handleSubmit}
              className="flex items-center w-full max-w-md lg:w-[450px] border-2 border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] focus-within:shadow-[4px_4px_0px_0px_rgba(0,255,102,1)] transition-all"
            >
              <div className="pl-3.5 text-neutral-400 font-mono text-sm font-bold" aria-hidden="true">
                $
              </div>
              <input
                ref={inputRef}
                type="text"
                name="q"
                value={localInput}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setLocalInput(e.target.value);
                  setDropdownOpen(true);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Хайх үг... (GPT-6.3, Gemini, Робот...)"
                aria-label="Мэдээ хайх"
                autoComplete="off"
                className="flex-1 min-w-0 px-3 py-2 text-sm font-mono bg-transparent focus:outline-none text-black placeholder-neutral-500"
              />
              {!localInput && (
                <kbd className="hidden sm:inline-block mr-2 px-1.5 py-0.5 text-[10px] font-mono font-bold text-neutral-500 bg-neutral-100 border border-neutral-300">
                  ⌘K
                </kbd>
              )}
              {localInput && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="p-1.5 text-neutral-500 hover:text-black cursor-pointer"
                  title="Арилгах"
                  aria-label="Хайлтыг арилгах"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                className="bg-black text-white hover:bg-[#00FF66] hover:text-black px-4 py-2 text-xs sm:text-sm font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>SEARCH</span>
              </button>
            </form>

            {/* Instant Search Results Dropdown */}
            {dropdownOpen && localInput.trim().length >= 2 && (
              <div className="absolute top-[46px] left-1/2 -translate-x-1/2 lg:left-auto lg:right-0 lg:translate-x-0 z-40 w-full max-w-md lg:w-[450px] bg-white border-2 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                {instantMatches.length > 0 ? (
                  <>
                    <div className="divide-y divide-neutral-200 max-h-[380px] overflow-y-auto">
                      {instantMatches.map((item, idx) => {
                        const isHi = idx === highlightIdx;
                        return (
                          <Link
                            key={item.id}
                            href={`/article/${item.id}`}
                            prefetch={false}
                            onClick={() => setDropdownOpen(false)}
                            onMouseEnter={() => setHighlightIdx(idx)}
                            className={`flex items-start gap-3 p-3 transition-colors ${
                              isHi ? 'bg-neutral-900 text-white' : 'hover:bg-neutral-100 text-black'
                            }`}
                          >
                            <div className="relative w-16 aspect-[16/10] shrink-0 overflow-hidden img-shimmer border border-neutral-300">
                              <FastImage
                                src={item.coverImage}
                                alt={item.title}
                                quality={65}
                                sizes="96px"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 font-mono text-[10px] mb-0.5">
                                <span className={isHi ? 'text-[#00FF66] font-bold' : 'text-emerald-700 font-bold'}>
                                  {item.categoryName}
                                </span>
                                <span className={isHi ? 'text-neutral-400' : 'text-neutral-500'}>
                                  • {item.publishedAt}
                                </span>
                              </div>
                              <div className="text-xs sm:text-sm font-black leading-snug line-clamp-2">
                                {item.title}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                    <Link
                      href={searchPath(localInput.trim())}
                      prefetch={false}
                      onClick={() => setDropdownOpen(false)}
                      className="block w-full text-center py-2.5 bg-neutral-950 hover:bg-[#00FF66] text-[#00FF66] hover:text-black font-mono text-xs font-black uppercase tracking-wider border-t-2 border-black transition-colors"
                    >
                      БҮХ ҮР ДҮНГ ХАРАХ («{localInput.trim()}») →
                    </Link>
                  </>
                ) : (
                  <div className="p-4 font-mono text-xs text-neutral-600 text-center">
                    «{localInput.trim()}» түлхүүр үгээр шууд илэрц олдсонгүй. Enter дарж бүрэн хайлтаар шалгана уу.
                  </div>
                )}
              </div>
            )}

            {/* Dynamic Trending tags in monospace */}
            <div className="flex items-center gap-1.5 text-xs font-mono text-neutral-600 flex-wrap justify-center lg:justify-end">
              <span className="font-bold text-black uppercase tracking-wider flex items-center gap-1 shrink-0 mr-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                TRENDS:
              </span>
              {trends.map((term) => (
                <Link
                  key={term}
                  href={searchPath(term)}
                  prefetch={false}
                  rel="nofollow"
                  className="px-2 py-0.5 bg-neutral-100 border border-neutral-200 hover:border-black hover:bg-black hover:text-[#00FF66] text-neutral-800 transition-colors cursor-pointer text-[11px] font-bold"
                >
                  #{term}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. WIRED High-Contrast Navigation Grid — булан бүр жинхэнэ холбоос */}
      <nav aria-label="Булангууд" className="bg-black text-white border-t-2 border-black">
        <div className="max-w-7xl mx-auto px-4">
          <ul className="flex items-center overflow-x-auto no-scrollbar font-mono text-xs sm:text-[13px] uppercase tracking-wider divide-x divide-neutral-800 border-x border-neutral-800">
            {NAV_SECTIONS.map((sec, idx) => {
              const isActive = activeSection === sec.id && !searchQuery;
              return (
                <li key={sec.id} className="shrink-0">
                  <Link
                    href={sectionPath(sec.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`px-4 sm:px-5 py-3.5 font-bold transition-all flex items-center gap-2 cursor-pointer ${
                      isActive
                        ? 'bg-[#00FF66] text-black font-black'
                        : 'text-neutral-300 hover:text-[#00FF66] hover:bg-neutral-900'
                    }`}
                  >
                    <span className="text-xs opacity-60" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                    <span>{sec.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </header>
  );
};
