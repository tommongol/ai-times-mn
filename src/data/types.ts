export type ArticleCategory =
  | 'all'
  | 'review'
  | 'mongolia'
  | 'tech'
  | 'robotics'
  | 'law'
  | 'industry'
  | 'interview'
  | 'opinion';

export interface NewsArticle {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  category: ArticleCategory;
  categoryName: string;
  primarySource: string;
  primarySourceUrl: string;
  publishedAt: string;
  publishedTime: string;
  readTime?: string;
  tags?: string[];
  rank?: number;
  coverImage: string;
  imageCaption?: string;
  isMainLead?: boolean;
  hideFromHomepage?: boolean;
  isHot?: boolean;
  previewImages?: string[];
  summary: string;
  content: string;
  sources: { name: string; url: string }[];
}

export type ArticleCardData = Omit<NewsArticle, 'content' | 'sources'> & {
  content?: string;
  sources?: { name: string; url: string }[];
};

export const NAV_SECTIONS = [
  { id: 'all', name: 'БҮХ МЭДЭЭ' },
  { id: 'review', name: 'ЗУРАГТ ТОЙМ' },
  { id: 'mongolia', name: 'МОНГОЛД' },
  { id: 'tech', name: 'AI ТЕХНОЛОГИ' },
  { id: 'robotics', name: 'РОБОТ' },
  { id: 'law', name: 'ХУУЛЬ & БОДЛОГО' },
  { id: 'industry', name: 'САЛБАР & БИЗНЕС' },
  { id: 'interview', name: 'ЯРИЛЦЛАГА' },
  { id: 'opinion', name: 'СУРВАЛЖЛАГА' },
] as const;

// Нэгтгэсэн хуучин ангиллын холбоос (?section=models г.м.) шинэ ангилал руугаа очно
export const LEGACY_SECTION_ALIASES: Record<string, string> = {
  models: 'tech',
  policy: 'law',
  companies: 'industry',
  people: 'interview',
};
