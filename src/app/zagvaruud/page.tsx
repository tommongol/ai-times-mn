import React from 'react';
import type { Metadata } from 'next';
import { NewspaperHeader } from '@/components/NewspaperHeader';
import { NewspaperFooter } from '@/components/NewspaperFooter';
import { ModelLeaderboardClient } from '@/components/ModelLeaderboardClient';
import {
  DEFAULT_OG_IMAGE,
  JsonLd,
  PUBLISHER,
  SITE_NAME,
  SITE_URL,
  breadcrumbJsonLd,
  pageAlternates,
} from '@/lib/seo';

const TITLE = `2026 оны тэргүүлэх AI загваруудын самбар ба API үнэ — ${SITE_NAME}`;
const DESCRIPTION =
  'GPT-6.3 Astra, Gemini 4 Neon, Claude Fable 5.2, Gemini Helium, Mistral 5, Muse Video 2, Nano Banana 3, openpilot 1.0 зэрэг 2026 оны гол AI загваруудын сорилын оноо, API үнийн интерактив харьцуулалт.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: pageAlternates('/zagvaruud'),
  openGraph: {
    type: 'website',
    url: '/zagvaruud',
    title: TITLE,
    description: DESCRIPTION,
    siteName: SITE_NAME,
    locale: 'mn_MN',
    images: [DEFAULT_OG_IMAGE],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': `${SITE_URL}/zagvaruud#page`,
      url: `${SITE_URL}/zagvaruud`,
      name: TITLE,
      description: DESCRIPTION,
      inLanguage: 'mn',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      publisher: PUBLISHER,
    },
    breadcrumbJsonLd([
      { name: 'Нүүр', path: '/' },
      { name: 'AI загварын самбар', path: '/zagvaruud' },
    ]),
  ],
};

export default function ModelsBoardPage() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <div className="min-h-screen flex flex-col bg-[#FAFAF7] text-black font-sans selection:bg-[#00FF66] selection:text-black">
        <NewspaperHeader activeSection="zagvaruud" />
        <main className="flex-1">
          <ModelLeaderboardClient />
        </main>
        <NewspaperFooter />
      </div>
    </>
  );
}
