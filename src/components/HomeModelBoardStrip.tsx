'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Cpu } from 'lucide-react';

type TabKey = 'text' | 'image' | 'video' | 'audio';

interface QuickModelItem {
  name: string;
  lab: string;
  score: number;
  price: string;
  badge: string;
  open?: boolean;
  articleId: string;
}

const QUICK_MODELS: Record<TabKey, QuickModelItem[]> = {
  text: [
    {
      name: 'GPT-6.3 Astra',
      lab: 'OpenAI',
      score: 97,
      price: 'ChatGPT Pro / API',
      badge: 'Skydive 10× хурдан агент',
      articleId: 'art-20261212-weekly-review',
    },
    {
      name: 'Gemini 4 Neon',
      lab: 'Google DeepMind',
      score: 96,
      price: '$3 / $15 (1M токен)',
      badge: '32% бага даалгаврын зардал',
      articleId: 'art-20261121-weekly-review',
    },
    {
      name: 'Gemini Helium',
      lab: 'Google DeepMind',
      score: 91,
      price: '$1.50 / $7.50 (1M токен)',
      badge: '40% цөөн гаралтын токен',
      articleId: 'art-20261219-weekly-review',
    },
    {
      name: 'Mistral 5 Flash',
      lab: 'Mistral + NVIDIA',
      score: 88,
      price: 'Нээлттэй жин / API',
      badge: '24B идэвхтэй • AA 40.4',
      open: true,
      articleId: 'art-20261219-weekly-review',
    },
  ],
  image: [
    {
      name: 'Nano Banana 3',
      lab: 'Google DeepMind',
      score: 97,
      price: 'Gemini / AI Studio',
      badge: '#1 Text-to-Image сорил',
      articleId: 'art-20261212-weekly-review',
    },
    {
      name: 'Midjourney V9',
      lab: 'Midjourney',
      score: 95,
      price: 'Сарын захиалга ($10+)',
      badge: 'Фото реализм + гэрэл сүүдэр',
      articleId: 'art-20261212-weekly-review',
    },
    {
      name: 'Muse Image 2',
      lab: 'Meta',
      score: 92,
      price: 'Meta AI / Model API',
      badge: '10 хүртэлх лавлах зураг',
      articleId: 'art-20261219-weekly-review',
    },
    {
      name: 'MAI Image 2.7',
      lab: 'Microsoft AI',
      score: 90,
      price: 'Copilot / Azure API',
      badge: 'Дизайн ба хэвлэлийн нарийвчлал',
      articleId: 'art-20261121-weekly-review',
    },
  ],
  video: [
    {
      name: 'Muse Video 2',
      lab: 'Meta',
      score: 97,
      price: 'Meta AI / Model API',
      badge: '#1 Arena • 30 сек синхрон дуу',
      articleId: 'art-20261219-weekly-review',
    },
    {
      name: 'FLUX 3.1 Video',
      lab: 'Black Forest Labs',
      score: 93,
      price: 'BFL API',
      badge: 'Бодит физик хөдөлгөөн',
      articleId: 'art-20261212-weekly-review',
    },
    {
      name: 'Google Flow Agent',
      lab: 'Google Labs',
      score: 92,
      price: 'Google AI Ultra',
      badge: 'Олон зураглалтай 60 сек найруулга',
      articleId: 'art-20261219-weekly-review',
    },
    {
      name: 'HeyGen Avatar 6',
      lab: 'HeyGen',
      score: 90,
      price: 'Студи захиалга / API',
      badge: 'Нүүрний хувирал ба ярианы нийцэл',
      articleId: 'art-20261121-weekly-review',
    },
  ],
  audio: [
    {
      name: 'Gemini Live Duplex 1',
      lab: 'Google DeepMind',
      score: 96,
      price: 'AI Studio / Live API',
      badge: '#1 Speech-to-Speech • 2,000+ хоолой',
      articleId: 'art-20261219-weekly-review',
    },
    {
      name: 'GPT-Live-1.2',
      lab: 'OpenAI',
      score: 95,
      price: 'ChatGPT Plus/Pro + API',
      badge: 'Хоёр урсгалт шууд видео + дэлгэц',
      articleId: 'art-20261219-weekly-review',
    },
    {
      name: 'Lyria 4',
      lab: 'Google Labs',
      score: 94,
      price: 'Google Flow Music',
      badge: '48 kHz стерео • Stem засвар',
      articleId: 'art-20261219-weekly-review',
    },
    {
      name: 'openpilot 1.0',
      lab: 'comma.ai',
      score: 95,
      price: 'Нээлттэй эх (64k★)',
      badge: '335 автомашины нэгдсэн жолоодлого',
      open: true,
      articleId: 'art-20261219-weekly-review',
    },
  ],
};

const TABS: { id: TabKey; label: string }[] = [
  { id: 'text', label: 'ХЭЛ & КОД' },
  { id: 'image', label: 'ЗУРАГ' },
  { id: 'video', label: 'ВИДЕО' },
  { id: 'audio', label: 'ЯРИА & ЖОЛООДЛОГО' },
];

export function HomeModelBoardStrip() {
  const [tab, setTab] = useState<TabKey>('text');
  const items = QUICK_MODELS[tab];

  return (
    <section
      aria-label="Тэргүүлэх AI загваруудын шуурхай индекс"
      className="max-w-7xl mx-auto px-4 pt-8"
    >
      <div className="bg-white border-2 border-black p-5 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 mb-4 border-b-2 border-black">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-black text-[#00FF66] font-mono text-xs font-black px-2.5 py-1 uppercase">
              <Cpu className="w-3.5 h-3.5" />
              <span>AI ИНДЕКС 2026</span>
            </span>
            <h2 className="font-mono text-sm sm:text-base font-black uppercase tracking-wider text-black">
              /// ТЭРГҮҮЛЭХ ЗАГВАРУУД БА ҮНЭ
            </h2>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-2.5 py-1 font-mono text-[11px] font-black uppercase border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#00FF66] text-black border-black'
                      : 'bg-neutral-100 text-neutral-700 border-neutral-300 hover:border-black hover:text-black'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}

            <Link
              href="/zagvaruud"
              className="ml-1 inline-flex items-center gap-1 px-3 py-1 bg-black text-white hover:bg-[#00FF66] hover:text-black border border-black font-mono text-[11px] font-black uppercase transition-colors"
            >
              <span>БҮХ 18 ЗАГВАР</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div key={tab} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-slide">
          {items.map((m) => (
            <Link
              key={m.name}
              href={`/article/${m.articleId}`}
              prefetch={false}
              className="group border border-neutral-300 hover:border-black bg-neutral-50 hover:bg-white p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between gap-2.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div>
                    <span className="font-mono text-[10px] font-bold text-neutral-500 uppercase block">
                      {m.lab}
                    </span>
                    <h3 className="font-black text-base text-black group-hover:text-emerald-700 transition-colors leading-tight">
                      {m.name}
                    </h3>
                  </div>
                  <span className="bg-black text-[#00FF66] font-mono text-xs font-black px-1.5 py-0.5 shrink-0">
                    {m.score}
                  </span>
                </div>

                <div className="w-full h-1.5 bg-neutral-200 border border-black/80 overflow-hidden my-2">
                  <div
                    className="h-full bg-[#00FF66] transition-all duration-500"
                    style={{ width: `${m.score}%` }}
                  />
                </div>

                <p className="font-mono text-[11px] font-bold text-emerald-800 line-clamp-1">
                  ★ {m.badge}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-neutral-200 font-mono text-[11px]">
                <span className="font-black text-neutral-800 truncate">{m.price}</span>
                {m.open ? (
                  <span className="bg-emerald-100 text-emerald-900 border border-emerald-700 px-1.5 py-0.2 text-[9px] font-bold uppercase shrink-0">
                    НЭЭЛТТЭЙ
                  </span>
                ) : (
                  <span className="text-neutral-500 group-hover:text-black font-bold shrink-0">
                    ТОЙМ →
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
