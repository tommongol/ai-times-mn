'use client';

import React, { useState } from 'react';
import { Check, Link2, Printer, Share2 } from 'lucide-react';

interface Props {
  title?: string;
}

/** Нийтлэлийн дээд мөрний «Хэвлэх», «Холбоос хуулах», Facebook ба X хуваалцах товчууд. */
export function ArticleActions({ title = '' }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Мэдээний холбоос:', window.location.href);
    }
  };

  const openSocialShare = (platform: 'facebook' | 'x') => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(title || document.title);
    const shareUrl =
      platform === 'facebook'
        ? `https://www.facebook.com/sharer/sharer.php?u=${url}`
        : `https://x.com/intent/tweet?url=${url}&text=${text}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer,width=640,height=520');
  };

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        onClick={() => openSocialShare('facebook')}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-neutral-800 hover:bg-[#1877F2] hover:text-white text-neutral-200 border border-neutral-700 transition-colors cursor-pointer uppercase font-bold"
        title="Facebook-т хуваалцах"
        aria-label="Facebook-т хуваалцах"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span>FB</span>
      </button>

      <button
        type="button"
        onClick={() => openSocialShare('x')}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-neutral-800 hover:bg-white hover:text-black text-neutral-200 border border-neutral-700 transition-colors cursor-pointer uppercase font-bold"
        title="X дээр хуваалцах"
        aria-label="X дээр хуваалцах"
      >
        <span>𝕏</span>
      </button>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-800 hover:bg-[#00FF66] hover:text-black text-neutral-200 border border-neutral-700 transition-colors cursor-pointer uppercase font-bold"
        title="Холбоос хуулах"
        aria-label="Холбоос хуулах"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-[#00FF66]" /> : <Link2 className="w-3.5 h-3.5" />}
        <span className="hidden sm:inline" aria-live="polite">
          {copied ? 'ХУУЛЛАА' : 'ХОЛБООС'}
        </span>
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-800 hover:bg-white hover:text-black text-neutral-200 border border-neutral-700 transition-colors cursor-pointer uppercase font-bold"
        title="Хэвлэх"
        aria-label="Хэвлэх"
      >
        <Printer className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">ХЭВЛЭХ</span>
      </button>
    </div>
  );
}
