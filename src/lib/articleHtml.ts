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

/** Нийтлэлийн хураангуй болон эх биеэс хамгийн чухал 3 баримтат өгүүлбэрийг ялгана. */
export function extractKeyTakeaways(summary: string, html: string): string[] {
  const candidates: string[] = [];

  const pushSentence = (s: string) => {
    const clean = s.replace(/\s+/g, ' ').trim();
    if (clean.length < 32 || clean.length > 230) return;
    const prefix = clean.slice(0, 28).toLowerCase();
    if (candidates.some((c) => c.slice(0, 28).toLowerCase() === prefix)) return;
    candidates.push(clean);
  };

  if (summary) {
    for (const s of summary.split(/(?<=[.!?])\s+/)) {
      pushSentence(stripTags(s));
    }
  }

  if (candidates.length < 3 && html) {
    const pMatches = html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi);
    for (const m of pMatches) {
      const pTxt = stripTags(m[1]);
      for (const s of pTxt.split(/(?<=[.!?])\s+/)) {
        pushSentence(s);
        if (candidates.length >= 3) break;
      }
      if (candidates.length >= 3) break;
    }
  }

  return candidates.slice(0, 3);
}

/** Нийтлэлийн бие дэх зураг бүрд хэмжээ нэмж, дэд гарчигт (h2/h3) зангуу id онооно. */
export function prepareArticleContent(html: string, summary = ''): {
  contentHtml: string;
  toc: ArticleTocItem[];
  takeaways: string[];
} {
  const takeaways = extractKeyTakeaways(summary, html);
  if (!html) return { contentHtml: '', toc: [], takeaways };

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

  let imgIdx = 0;
  out = out.replace(/<img\b([^>]*)>/gi, (_tag, rawAttrs: string) => {
    imgIdx += 1;
    let attrs = rawAttrs.replace(/\s*\/\s*$/, '');
    const src = /\bsrc=["']([^"']+)["']/i.exec(attrs)?.[1];
    // Эхний доторх зургийг түрүүлж ачаалж, бусдыг дэлгэц ойртоход татна
    if (!/\bloading=/i.test(attrs)) {
      attrs += imgIdx === 1 ? ' loading="eager"' : ' loading="lazy"';
    }
    if (!/\bdecoding=/i.test(attrs)) attrs += ' decoding="async"';
    if (src && src.startsWith('/')) {
      if (!/\bwidth=/i.test(attrs) && !/\bheight=/i.test(attrs)) {
        const size = publicImageSize(src);
        if (size) attrs += ` width="${size.width}" height="${size.height}"`;
      }
      // Растер зургийг Vercel Edge-ээр AVIF/WebP болон утас/компьютерын өргөнд тааруулж 4-8 дахин хөнгөн татна
      if (!/\.svg$/i.test(src) && !/\bsrcset=/i.test(attrs)) {
        const enc = encodeURIComponent(src);
        const srcset = [
          `/_next/image?url=${enc}&w=384&q=75 384w`,
          `/_next/image?url=${enc}&w=640&q=75 640w`,
          `/_next/image?url=${enc}&w=828&q=76 828w`,
          `/_next/image?url=${enc}&w=1200&q=78 1200w`,
        ].join(', ');
        attrs = attrs.replace(
          /\bsrc=(["'])([^"']+)\1/i,
          `data-full-src="${src}" src="/_next/image?url=${enc}&w=828&q=76"`
        );
        attrs += ` srcset="${srcset}" sizes="(max-width: 768px) 92vw, 760px"`;
      }
    }
    return `<img${attrs.startsWith(' ') ? '' : ' '}${attrs}>`;
  });

  return { contentHtml: out, toc, takeaways };
}

export function enhanceArticleHtml(html: string): string {
  return prepareArticleContent(html).contentHtml;
}
