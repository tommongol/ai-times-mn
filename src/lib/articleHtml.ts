import { publicImageSize } from '@/lib/imageSize';

export interface ArticleTocItem {
  id: string;
  text: string;
}

function stripTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** Нийтлэлийн бие дэх зураг бүрд хэмжээ нэмж, дэд гарчигт (h2/h3) зангуу id онооно. */
export function prepareArticleContent(html: string): {
  contentHtml: string;
  toc: ArticleTocItem[];
} {
  if (!html) return { contentHtml: '', toc: [] };

  const toc: ArticleTocItem[] = [];
  let secIndex = 0;

  let out = html.replace(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi, (full, level: string, rawAttrs: string, inner: string) => {
    const label = stripTags(inner);
    if (!label) return full;
    secIndex += 1;
    const existingId = /\bid=["']([^"']+)["']/i.exec(rawAttrs)?.[1];
    const id = existingId || `sec-${secIndex}`;
    toc.push({ id, text: label });
    const attrs = existingId ? rawAttrs : `${rawAttrs} id="${id}"`;
    return `<h${level}${attrs}>${inner}</h${level}>`;
  });

  out = out.replace(/<img\b([^>]*)>/gi, (_tag, rawAttrs: string) => {
    let attrs = rawAttrs.replace(/\s*\/\s*$/, '');
    const src = /\bsrc=["']([^"']+)["']/i.exec(attrs)?.[1];
    if (!/\bloading=/i.test(attrs)) attrs += ' loading="lazy"';
    if (!/\bdecoding=/i.test(attrs)) attrs += ' decoding="async"';
    if (src && src.startsWith('/') && !/\bwidth=/i.test(attrs) && !/\bheight=/i.test(attrs)) {
      const size = publicImageSize(src);
      if (size) attrs += ` width="${size.width}" height="${size.height}"`;
    }
    return `<img${attrs.startsWith(' ') ? '' : ' '}${attrs}>`;
  });

  return { contentHtml: out, toc };
}

export function enhanceArticleHtml(html: string): string {
  return prepareArticleContent(html).contentHtml;
}
