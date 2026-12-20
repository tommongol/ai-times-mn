'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Cpu, ExternalLink, Filter, Search, Sparkles } from 'lucide-react';

type Modality = 'text' | 'image' | 'video' | 'audio' | 'embodied';

interface FrontierModel {
  id: string;
  name: string;
  lab: string;
  releasedAt: string;
  modality: Modality;
  modalityLabel: string;
  openWeights: boolean;
  contextOrSpec: string;
  pricingDisplay: string;
  inputPriceSort: number;
  highlightBadge: string;
  strengthScore: number;
  summary: string;
  articleId: string;
  officialUrl: string;
}

const MODELS_2026: FrontierModel[] = [
  {
    id: 'gpt-6-3-astra',
    name: 'GPT-6.3 Astra',
    lab: 'OpenAI',
    releasedAt: '2026-12-10',
    modality: 'text',
    modalityLabel: 'ХЭЛ & КОД',
    openWeights: false,
    contextOrSpec: 'Гүн бодолт + Skydive агент',
    pricingDisplay: 'ChatGPT Pro / API',
    inputPriceSort: 5.0,
    highlightBadge: 'Тэргүүлэх агент & код',
    strengthScore: 97,
    summary: 'Компьютер удирдах Skydive горимыг 10 дахин хурдасгаж, урт хугацааны бие даасан судалгаа, програмчлалын сорилд өндөр нарийвчлал үзүүлсэн OpenAI-ийн гол загвар.',
    articleId: 'art-20261212-weekly-review',
    officialUrl: 'https://openai.com/index/introducing-gpt-6-3-astra/',
  },
  {
    id: 'gemini-4-neon',
    name: 'Gemini 4 Neon',
    lab: 'Google DeepMind',
    releasedAt: '2026-11-18',
    modality: 'text',
    modalityLabel: 'ХЭЛ & КОД',
    openWeights: false,
    contextOrSpec: '1M+ токен контекст',
    pricingDisplay: '$3.00 / $15.00 (1M токен)',
    inputPriceSort: 3.0,
    highlightBadge: '32% бага даалгаврын зардал',
    strengthScore: 96,
    summary: 'High тохиргоонд сорилын нэг даалгаврыг Gemini 4 Carbon-оос 32% бага зардлаар гүйцэтгэдэг Google-ийн тэргүүлэх мультимодал загвар.',
    articleId: 'art-20261121-weekly-review',
    officialUrl: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/',
  },
  {
    id: 'claude-fable-5-2',
    name: 'Claude Fable 5.2',
    lab: 'Anthropic',
    releasedAt: '2026-11-10',
    modality: 'text',
    modalityLabel: 'ХЭЛ & КОД',
    openWeights: false,
    contextOrSpec: 'Mythos бүл • Код & Агент',
    pricingDisplay: 'Claude Pro / Max / API',
    inputPriceSort: 3.5,
    highlightBadge: 'Програм хангамжийн инженерчлэл',
    strengthScore: 96,
    summary: 'Том кодын санг задлан шинжлэх, Claude Code болон Duet орчинд олон файлын засварыг алдаа багатай гүйцэтгэдэг Anthropic-ийн ахлах загвар.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://claude.com/',
  },
  {
    id: 'gemini-helium',
    name: 'Gemini Helium',
    lab: 'Google DeepMind',
    releasedAt: '2026-12-18',
    modality: 'text',
    modalityLabel: 'ХЭЛ & КОД',
    openWeights: false,
    contextOrSpec: '1M токен • AA Index 55',
    pricingDisplay: '$1.50 / $7.50 (1M токен)',
    inputPriceSort: 1.5,
    highlightBadge: '40% цөөн гаралтын токен',
    strengthScore: 91,
    summary: 'Зэрэгцээ дэд агентууд болон их ачаалалд зориулсан хурдны загвар. AutomationBench v1.5 сорилд 52.0% авч, код бичих зардлыг 20–30% бууруулна.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/',
  },
  {
    id: 'muse-wonder-1',
    name: 'Muse Wonder 1.0',
    lab: 'Meta',
    releasedAt: '2026-12-16',
    modality: 'text',
    modalityLabel: 'ХЭЛ & КОД',
    openWeights: false,
    contextOrSpec: 'Урт контекст нэмэгдэлгүй',
    pricingDisplay: '$4.00 / $20.00 (1M токен)',
    inputPriceSort: 4.0,
    highlightBadge: 'Meta-гийн ахлах бодогч',
    strengthScore: 92,
    summary: 'Код ажиллуулах, веб хайлттай холбогдох, нарийн эргэцүүлэл шаардсан даалгаварт зориулсан Meta Model API-ийн дээд шатны загвар.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://dev.meta.ai/docs/pricing-rate-limits',
  },
  {
    id: 'mistral-5-flash',
    name: 'Mistral 5 Flash',
    lab: 'Mistral AI + NVIDIA',
    releasedAt: '2026-12-17',
    modality: 'text',
    modalityLabel: 'ХЭЛ & КОД',
    openWeights: true,
    contextOrSpec: '422B (24B идэвхтэй) • AA 40.4',
    pricingDisplay: 'Нээлттэй жин / API',
    inputPriceSort: 0.3,
    highlightBadge: 'Европын тэргүүлэх нээлттэй загвар',
    strengthScore: 88,
    summary: 'NVIDIA Nemotron эвсэлтэй хамтран хөгжүүлсэн MoE загвар. Зөвхөн 24B идэвхтэй параметрээр аварга нээлттэй загваруудтай эн зэрэгцэнэ.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://mistral.ai/news/mistral-5/',
  },
  {
    id: 'mistral-5-nano',
    name: 'Mistral 5 Nano',
    lab: 'Mistral AI + NVIDIA',
    releasedAt: '2026-12-17',
    modality: 'text',
    modalityLabel: 'ХЭЛ & КОД',
    openWeights: true,
    contextOrSpec: '95B (7B идэвхтэй) • 1× Hopper GPU',
    pricingDisplay: 'Нээлттэй жин / 1 GPU',
    inputPriceSort: 0.1,
    highlightBadge: 'Кибер хамгаалалтын агент',
    strengthScore: 83,
    summary: 'Ганц NVIDIA Hopper карт дээр шууд ажилладаг авсаархан MoE загвар. Эмзэг байдал нөхөх болон хортой хүсэлтээс татгалзах сорилд тэргүүлсэн.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://mistral.ai/news/mistral-5/',
  },
  {
    id: 'deepseek-v4-1-flash',
    name: 'DeepSeek-V4.1-Flash',
    lab: 'DeepSeek',
    releasedAt: '2026-12-14',
    modality: 'text',
    modalityLabel: 'ХЭЛ & КОД',
    openWeights: true,
    contextOrSpec: '1214 хувилбар • Зэрэгцээ tool call',
    pricingDisplay: 'Хямд API / Нээлттэй экосистем',
    inputPriceSort: 0.14,
    highlightBadge: 'Олон алхамт бие даасан агент',
    strengthScore: 89,
    summary: 'Урт хугацааны нарийн төвөгтэй даалгаварт олон хэрэгслийг зэрэг дуудаж, агентын нийт гүйцэтгэлийн хугацааг богиносгосон шинэчлэл.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://api-docs.deepseek.com/news/news261214/',
  },
  {
    id: 'muse-ember-1-1',
    name: 'Muse Ember 1.1',
    lab: 'Meta',
    releasedAt: '2026-12-16',
    modality: 'text',
    modalityLabel: 'ХЭЛ & КОД',
    openWeights: false,
    contextOrSpec: 'Бүх контекстэд ижил тариф',
    pricingDisplay: '$0.07 / $0.35 (1M токен)',
    inputPriceSort: 0.07,
    highlightBadge: 'Хамгийн хямд API өртөг',
    strengthScore: 81,
    summary: 'Сая оролтын токен тутамд ердөө $0.07, кэш оролт $0.002 үнэтэй бөгөөд 200K-аас дээш урт контекстэд нэмэлт төлбөр тооцдоггүй.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://dev.meta.ai/docs/pricing-rate-limits',
  },
  {
    id: 'nano-banana-3',
    name: 'Nano Banana 3',
    lab: 'Google DeepMind',
    releasedAt: '2026-12-09',
    modality: 'image',
    modalityLabel: 'ЗУРАГ',
    openWeights: false,
    contextOrSpec: '4K + Тунгалаг давхарга + Текст',
    pricingDisplay: 'Gemini App / AI Studio API',
    inputPriceSort: 1.0,
    highlightBadge: '#1 Text-to-Image сорил',
    strengthScore: 97,
    summary: 'Зураг доторх бичвэр, олон давхаргат тунгалаг фон болон дүрийн тогтвортой засвараар Artificial Analysis зургийн жагсаалтыг тэргүүлэгч.',
    articleId: 'art-20261212-weekly-review',
    officialUrl: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/',
  },
  {
    id: 'midjourney-v9',
    name: 'Midjourney V9',
    lab: 'Midjourney',
    releasedAt: '2026-12-10',
    modality: 'image',
    modalityLabel: 'ЗУРАГ',
    openWeights: false,
    contextOrSpec: 'Фото реализм + Гэрэл сүүдэр',
    pricingDisplay: 'Сарын захиалга ($10+)',
    inputPriceSort: 1.2,
    highlightBadge: 'Уран сайхны найруулга',
    strengthScore: 95,
    summary: 'Кино гэрэлтүүлэг, материалын нарийн бүтэц, найруулгын мэдрэмжээрээ дизайнер, уран бүтээлчдийн гол сонголт хэвээр буй 9 дүгээр үеийн загвар.',
    articleId: 'art-20261212-weekly-review',
    officialUrl: 'https://www.midjourney.com/updates/version-9',
  },
  {
    id: 'muse-image-2',
    name: 'Muse Image 2',
    lab: 'Meta',
    releasedAt: '2026-12-16',
    modality: 'image',
    modalityLabel: 'ЗУРАГ',
    openWeights: false,
    contextOrSpec: '10 хүртэлх лавлах зураг',
    pricingDisplay: 'Meta AI / Model API',
    inputPriceSort: 0.9,
    highlightBadge: 'Олон зураг нэгтгэн засварлах',
    strengthScore: 92,
    summary: 'Хэрэглэгчийн таалагдсан нарийн ширийн хэсгийг алдалгүйгээр харилцан яриагаар шат дараалан зураг зохиох, засварлах чадвартай.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://about.fb.com/news/2026/12/introducing-muse-image-2-muse-video-2-new-ai-features/',
  },
  {
    id: 'muse-video-2',
    name: 'Muse Video 2',
    lab: 'Meta',
    releasedAt: '2026-12-16',
    modality: 'video',
    modalityLabel: 'ВИДЕО',
    openWeights: false,
    contextOrSpec: '30 сек • Дуу + Яриа + Сунгалт',
    pricingDisplay: 'Meta AI / Model API',
    inputPriceSort: 2.0,
    highlightBadge: '#1 Arena Text & Image-to-Video',
    strengthScore: 97,
    summary: 'Гучин секундийн синхрон дуу, харилцан яриатай видео бүтээж, өмнөх планыг таслалгүй сунган Arena-гийн видео жагсаалтын оргилд гарсан загвар.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://about.fb.com/news/2026/12/introducing-muse-image-2-muse-video-2-new-ai-features/',
  },
  {
    id: 'flux-3-1-video',
    name: 'FLUX 3.1 Video',
    lab: 'Black Forest Labs',
    releasedAt: '2026-12-11',
    modality: 'video',
    modalityLabel: 'ВИДЕО',
    openWeights: false,
    contextOrSpec: 'Физик хөдөлгөөн + Камер удирдлага',
    pricingDisplay: 'BFL API',
    inputPriceSort: 1.8,
    highlightBadge: 'Бодит физик хөдөлгөөн',
    strengthScore: 93,
    summary: 'FLUX дүрслэлийн суурь дээр камерын шилжилт, бодит гэрэл болон биетийн хөдөлгөөний тууштай байдлыг өндөр түвшинд хадгалдаг видео загвар.',
    articleId: 'art-20261212-weekly-review',
    officialUrl: 'https://bfl.ai/blog/flux-3-1-video',
  },
  {
    id: 'gemini-live-duplex-1',
    name: 'Gemini Live Duplex 1',
    lab: 'Google DeepMind',
    releasedAt: '2026-12-16',
    modality: 'audio',
    modalityLabel: 'ЯРИА & ХӨГЖИМ',
    openWeights: false,
    contextOrSpec: 'Хоёр урсгалт • 2,000+ хоолой',
    pricingDisplay: 'Google AI Studio / Live API',
    inputPriceSort: 1.6,
    highlightBadge: '#1 Speech-to-Speech сорил',
    strengthScore: 96,
    summary: 'Камераар харж, хэрэглэгчийг сонсох зуураа ээлж хүлээлгүй зэрэг ярилцдаг Google-ийн анхны бүрэн хоёр урсгалт ярианы загвар.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-live-duplex-1/',
  },
  {
    id: 'gpt-live-1-2',
    name: 'GPT-Live-1.2',
    lab: 'OpenAI',
    releasedAt: '2026-12-18',
    modality: 'audio',
    modalityLabel: 'ЯРИА & ХӨГЖИМ',
    openWeights: false,
    contextOrSpec: 'Хоёр урсгалт видео + Дэлгэц хуваалцах',
    pricingDisplay: 'ChatGPT Plus/Pro + Live API',
    inputPriceSort: 1.7,
    highlightBadge: 'Шууд видео + Codex дуун команд',
    strengthScore: 95,
    summary: 'Утасны камер болон дэлгэцийг шууд харж харилцах чадвартай OpenAI-ийн үндсэн ярианы загвар.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://openai.com/index/introducing-gpt-live-1-2/',
  },
  {
    id: 'lyria-4',
    name: 'Lyria 4',
    lab: 'Google Labs',
    releasedAt: '2026-12-15',
    modality: 'audio',
    modalityLabel: 'ЯРИА & ХӨГЖИМ',
    openWeights: false,
    contextOrSpec: '48 kHz стерео • Stem засвар',
    pricingDisplay: 'Google Flow Music',
    inputPriceSort: 1.1,
    highlightBadge: 'Аялгуу хадгалсан үгийн орчуулга',
    strengthScore: 94,
    summary: 'Хөгжмийн зэмсгийн суваг тус бүрийг салгаж засах, лавлах ая оруулах болон дууны үгийг аялгууг нь эвдэлгүй өөр хэлээр дуулуулдаг загвар.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/introducing-lyria-4/',
  },
  {
    id: 'openpilot-1-0',
    name: 'openpilot 1.0',
    lab: 'comma.ai',
    releasedAt: '2026-12-18',
    modality: 'embodied',
    modalityLabel: 'ЖОЛООДЛОГО & РОБОТ',
    openWeights: true,
    contextOrSpec: '10M мин бичлэг • 335 автомашин',
    pricingDisplay: 'Нээлттэй эх (GitHub 64k★)',
    inputPriceSort: 0.0,
    highlightBadge: 'Төгсгөл хүртэлх нэг жолоодлогын загвар',
    strengthScore: 95,
    summary: 'Хүрд, хааз, тоормос гурвыг гараар бичсэн дүрэмгүйгээр 10 сая минутын бодит жолоодлогын бичлэгээс суралцсан ганц нейроны загвараар удирдана.',
    articleId: 'art-20261219-weekly-review',
    officialUrl: 'https://blog.comma.ai/openpilot1.0/',
  },
];

const MODALITY_FILTERS: { id: 'all' | Modality; label: string }[] = [
  { id: 'all', label: 'БҮГД (18)' },
  { id: 'text', label: 'ХЭЛ & КОД' },
  { id: 'image', label: 'ЗУРАГ' },
  { id: 'video', label: 'ВИДЕО' },
  { id: 'audio', label: 'ЯРИА & ХӨГЖИМ' },
  { id: 'embodied', label: 'ЖОЛООДЛОГО' },
];

export function ModelLeaderboardClient() {
  const [modality, setModality] = useState<'all' | Modality>('all');
  const [onlyOpenWeights, setOnlyOpenWeights] = useState(false);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'score' | 'newest' | 'cheapest'>('score');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MODELS_2026.filter((m) => {
      if (modality !== 'all' && m.modality !== modality) return false;
      if (onlyOpenWeights && !m.openWeights) return false;
      if (q) {
        const hay = `${m.name} ${m.lab} ${m.summary} ${m.highlightBadge} ${m.contextOrSpec}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'newest') return b.releasedAt.localeCompare(a.releasedAt);
      if (sortBy === 'cheapest') return a.inputPriceSort - b.inputPriceSort;
      return b.strengthScore - a.strengthScore;
    });
  }, [modality, onlyOpenWeights, query, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-black text-white border-2 border-black p-6 sm:p-8 shadow-[6px_6px_0px_0px_rgba(0,255,102,1)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-[#00FF66] text-black font-mono text-xs font-black px-2.5 py-1 uppercase tracking-wider">
              <Cpu className="w-3.5 h-3.5" />
              <span>AI MONGOLIA // ЖИШИГ САМБАР (2026.12)</span>
            </div>
            <h1 className="font-black text-2xl sm:text-4xl tracking-tight leading-tight">
              2026 оны тэргүүлэх AI загваруудын харьцуулалт ба API үнэ
            </h1>
            <p className="text-sm sm:text-base text-neutral-300 max-w-3xl leading-relaxed">
              Албан ёсны эх сурвалж, Artificial Analysis болон Arena сорилын баталгаажсан үзүүлэлтэд тулгуурлан их хэлний, зураг, видео, хоёр урсгалт яриа болон бодит жолоодлогын 18 загварыг нэг дор шүүж харьцуулна уу.
            </p>
          </div>

          <Link
            href="/article/art-20261219-weekly-review"
            className="shrink-0 inline-flex items-center gap-2 bg-neutral-900 hover:bg-[#00FF66] text-[#00FF66] hover:text-black border border-[#00FF66] px-4 py-2.5 font-mono text-xs font-black uppercase tracking-wider transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>СҮҮЛИЙН ЗУРАГТ ТОЙМ →</span>
          </Link>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white border-2 border-black p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {MODALITY_FILTERS.map((tab) => {
              const active = modality === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModality(tab.id)}
                  className={`px-3 py-1.5 font-mono text-xs font-black uppercase border transition-colors cursor-pointer ${
                    active
                      ? 'bg-black text-[#00FF66] border-black'
                      : 'bg-neutral-100 text-neutral-800 border-neutral-300 hover:border-black'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setOnlyOpenWeights((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold uppercase border transition-colors cursor-pointer ${
              onlyOpenWeights
                ? 'bg-[#00FF66] text-black border-black font-black'
                : 'bg-white text-neutral-800 border-black hover:bg-neutral-100'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>ЗӨВХӨН НЭЭЛТТЭЙ ЖИНТЭЙ</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-neutral-200">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Загвар эсвэл компани хайх (Gemini, Meta, Mistral...)"
              aria-label="Загвар хайх"
              className="w-full pl-9 pr-3 py-2 border border-black font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#00FF66]"
            />
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="font-bold text-neutral-600 uppercase">ЭРЭМБЭ:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'score' | 'newest' | 'cheapest')}
              aria-label="Эрэмбэлэх"
              className="border border-black bg-white px-3 py-2 font-bold cursor-pointer focus:outline-none"
            >
              <option value="score">Чадамжийн индексээр</option>
              <option value="newest">Шинэ гарсан огноогоор</option>
              <option value="cheapest">Өртөг багаас их рүү</option>
            </select>
          </div>
        </div>
      </div>

      {/* Model Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((m) => (
          <div
            key={m.id}
            className="bg-white border-2 border-black p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="bg-black text-[#00FF66] font-mono text-[10px] font-black px-2 py-0.5 uppercase">
                      {m.modalityLabel}
                    </span>
                    {m.openWeights && (
                      <span className="bg-emerald-100 text-emerald-900 border border-emerald-700 font-mono text-[10px] font-bold px-2 py-0.5 uppercase">
                        НЭЭЛТТЭЙ ЖИН
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-neutral-500">
                      {m.releasedAt}
                    </span>
                  </div>
                  <h2 className="font-black text-xl text-black tracking-tight">
                    {m.name}
                  </h2>
                  <p className="font-mono text-xs font-bold text-neutral-600">
                    {m.lab} • {m.contextOrSpec}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono text-[10px] font-bold text-neutral-500 uppercase">
                    ИНДЕКС
                  </div>
                  <div className="font-mono text-xl font-black text-black">
                    {m.strengthScore}
                    <span className="text-xs text-neutral-400">/100</span>
                  </div>
                </div>
              </div>

              {/* Capability bar */}
              <div className="w-full h-2 bg-neutral-200 border border-black overflow-hidden">
                <div
                  className="h-full bg-[#00FF66]"
                  style={{ width: `${m.strengthScore}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-100 border border-neutral-300 px-3 py-2 font-mono text-xs">
                <span className="font-bold text-emerald-800">★ {m.highlightBadge}</span>
                <span className="font-black text-black">{m.pricingDisplay}</span>
              </div>

              <p className="text-sm text-neutral-700 leading-relaxed">
                {m.summary}
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-neutral-200 font-mono text-xs">
              <Link
                href={`/article/${m.articleId}`}
                prefetch={false}
                className="inline-flex items-center gap-1 font-black text-black hover:text-emerald-700 uppercase"
              >
                <span>ДЭЛГЭРЭНГҮЙ ТОЙМ</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>

              <a
                href={m.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-neutral-600 hover:text-black underline underline-offset-2"
              >
                <span>Албан ёсны эх</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white border-2 border-black p-8 text-center font-mono text-sm text-neutral-600">
          Таны шүүлтүүрт тохирох AI загвар олдсонгүй. Хайлтын үгээ цэвэрлэж дахин оролдоно уу.
        </div>
      )}
    </div>
  );
}
