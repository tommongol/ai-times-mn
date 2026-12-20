import rawArticles from './articles.json';
import { NewsArticle, ArticleCardData, NAV_SECTIONS, LEGACY_SECTION_ALIASES } from './types';

export type { NewsArticle, ArticleCardData };
export { NAV_SECTIONS };

// Мэдээ автоматаар нэмэгдэхэд хуучин ангилал (models, policy, companies) ирсэн ч шинэ булан руугаа орно
function normalizeCategory(art: NewsArticle): NewsArticle {
  const category = (LEGACY_SECTION_ALIASES[art.category] || art.category) as NewsArticle['category'];
  const section = NAV_SECTIONS.find((s) => s.id === category);
  return section ? { ...art, category, categoryName: section.name } : art;
}

function articleTimestamp(art: { publishedAt?: string; publishedTime?: string }): number {
  const dt = `${art.publishedAt || '1970-01-01'}T${art.publishedTime || '00:00'}`;
  const t = Date.parse(dt);
  return Number.isNaN(t) ? 0 : t;
}

function extractContentImages(html?: string): string[] {
  if (!html) return [];
  const matches = html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi);
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const m of matches) {
    const url = m[1]?.trim();
    if (url && !seen.has(url)) {
      seen.add(url);
      urls.push(url);
    }
  }
  return urls;
}

export const ARTICLES: NewsArticle[] = (rawArticles as NewsArticle[])
  .map(normalizeCategory)
  .sort((a, b) => articleTimestamp(b) - articleTimestamp(a));

/**
 * Нүүр хуудасны болон mongol.guru (/api/featured)-ийн хоёр онцлох мэдээг
 * огнооны эрэмбээр автоматаар сонгоно:
 * 1) mainLead — Хамгийн сүүлд орсон Хадаас материал (review бус, isMainLead=true эсвэл хамгийн шинэ нийтлэл)
 * 2) reviewLead — Хамгийн сүүлд орсон Зурагт тойм (category === 'review')
 */
export function selectFeaturedArticles<T extends { id: string; category: string; isMainLead?: boolean }>(
  list: T[]
): { mainLead: T; reviewLead: T | null } {
  const nonReview = list.filter((a) => a.category !== 'review');
  const mainLead = nonReview.find((a) => a.isMainLead) || nonReview[0] || list[0];
  const reviewLead = list.find((a) => a.category === 'review' && a.id !== mainLead?.id) || null;
  return { mainLead, reviewLead };
}

export function toArticleCard(art: NewsArticle): ArticleCardData {
  const autoThumbs =
    art.previewImages && art.previewImages.length > 0
      ? art.previewImages
      : art.category === 'review'
        ? extractContentImages(art.content).slice(0, 6)
        : undefined;

  return {
    id: art.id,
    slug: art.slug,
    title: art.title,
    subtitle: art.subtitle,
    category: art.category,
    categoryName: art.categoryName,
    primarySource: art.primarySource,
    primarySourceUrl: art.primarySourceUrl,
    publishedAt: art.publishedAt,
    publishedTime: art.publishedTime,
    readTime: art.readTime,
    tags: art.tags,
    rank: art.rank,
    coverImage: art.coverImage,
    imageCaption: art.imageCaption,
    isMainLead: art.isMainLead,
    isHot: art.isHot,
    previewImages: autoThumbs,
    summary: art.summary,
  };
}

const STOP_TREND_TAGS = new Set([
  'ai 2026',
  'ai технологи',
  'салбар & бизнес',
  'хууль & бодлого',
  'зурагт тойм',
  'монголд',
  'робот',
  'ярилцлага',
  'сурвалжлага',
  'ai',
  'хиймэл оюун',
]);

/** Сүүлийн нийтлэлүүдийн tags талбараас хамгийн идэвхтэй 8 сэдвийг автоматаар тооцоолно. */
export function computeTrendingTags(limit = 8): string[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const art of ARTICLES.slice(0, 45)) {
    for (const raw of art.tags || []) {
      const clean = raw.trim();
      if (!clean || clean.length > 24) continue;
      const key = clean.toLowerCase();
      if (STOP_TREND_TAGS.has(key)) continue;
      const prev = counts.get(key);
      if (prev) prev.count += 1;
      else counts.set(key, { label: clean, count: 1 });
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((x) => x.label);
}
