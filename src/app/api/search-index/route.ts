import { NextResponse } from 'next/server';
import { ARTICLES } from '@/data/news';

const STOP_TAGS = new Set([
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

export function GET() {
  const tagCounts = new Map<string, { label: string; count: number }>();

  for (const art of ARTICLES.slice(0, 45)) {
    for (const rawTag of art.tags || []) {
      const clean = rawTag.trim();
      if (!clean || clean.length > 24) continue;
      const key = clean.toLowerCase();
      if (STOP_TAGS.has(key)) continue;
      const prev = tagCounts.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        tagCounts.set(key, { label: clean, count: 1 });
      }
    }
  }

  const trends = Array.from(tagCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((t) => t.label);

  const items = ARTICLES.slice(0, 250).map((a) => ({
    id: a.id,
    title: a.title,
    subtitle: a.subtitle || '',
    category: a.category,
    categoryName: a.categoryName,
    publishedAt: a.publishedAt,
    coverImage: a.coverImage,
    tags: a.tags || [],
  }));

  return NextResponse.json(
    { trends, items },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600',
      },
    }
  );
}
