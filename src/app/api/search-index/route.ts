import { NextResponse } from 'next/server';
import { ARTICLES, computeTrendingTags } from '@/data/news';

export function GET() {
  const trends = computeTrendingTags(8);

  // Индексийг хөнгөн (< 60 KB gzip) байлгахын тулд зөвхөн шууд хайлтад хэрэгтэй талбаруудыг илгээнэ
  const items = ARTICLES.slice(0, 220).map((a) => ({
    id: a.id,
    title: a.title,
    subtitle: (a.subtitle || '').slice(0, 110),
    category: a.category,
    categoryName: a.categoryName,
    publishedAt: a.publishedAt,
    coverImage: a.coverImage,
    tags: (a.tags || []).slice(0, 5),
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
